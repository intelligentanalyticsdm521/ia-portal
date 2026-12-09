// PayrollExtraCheck - an extra check: pay outside the regular payroll (missed or short pay, a final pay).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 7 screen 1 (approved by Brandon 7 Dec 2026, D14):
//   the record window from Run payroll > Extra check: Who, Why, For the payroll of, hours and rate or an amount, the
//   worked-out lines, the two ways to pay (direct deposit, or a paper check handed over now with its number),
//   Cancel / Review the extra check, then one look before it is recorded.
//   Payroll runs lists them as "Extra check" or "Final pay" rows with Print the stub. A paper check posts to the books
//   like any payroll (it lands as a payroll run on the server): each row says so and opens that run (books and bank).
// Every plan. The server works the taxes out as on the regular payroll (GET /ledger/payroll/stella/extra-checks/new
// as the fields change) and sends the words.
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { IadmModal } from "../../../components/IadmModal";
import { PAYROLL_WORDS as W, money, dayNoYear } from "../../../lib/stellaPayroll";
import { PLAN_WORDS as PW, extraCheckQuery, extraCheckBody, extraCheckLeft, extraCheckChecklist, type ExtraCheck, type ExtraCheckForm, type ExtraCheckNew } from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, pill, Notice, Row } from "./PayrollParts";

const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 32, width: "100%", boxSizing: "border-box" };
const label: CSSProperties = { fontSize: 11, color: P.muted, fontWeight: 600 };
const BLANK: ExtraCheckForm = { worker_id: "", reason: "", for_pay_date: "", hours: "", rate: "", amount: "", method: "", check_number: "" };

/** The record window. `prefill`: what a final pay (or a link) already knows. */
export function ExtraCheckWindow({ open, onClose, prefill, onRecorded }: {
  open: boolean; onClose: () => void; prefill?: Partial<ExtraCheckForm>; onRecorded?: (message: string) => void;
}) {
  const { get, ready } = useStellaApi();
  const { send, openPdf } = usePayrollApi();
  const [form, setForm] = useState<ExtraCheckForm>({ ...BLANK, ...prefill });
  const [info, setInfo] = useState<ExtraCheckNew | null>(null);
  const [pane, setPane] = useState<"form" | "review" | "done">("form");
  const [made, setMade] = useState<ExtraCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(null);
  const asked = useRef(0);
  const set = (k: keyof ExtraCheckForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => { if (open) { setForm({ ...BLANK, ...prefill }); setPane("form"); setMade(null); setNote(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // The worked-out lines follow the fields, a moment after the owner stops typing.
  const query = extraCheckQuery(form);
  useEffect(() => {
    if (!open || !ready) return;
    const mine = ++asked.current;
    const t = window.setTimeout(() => {
      get<ExtraCheckNew>(query).then((d) => { if (asked.current === mine) setInfo(d); }).catch((e) => { if (asked.current === mine) setNote({ tone: "bad", text: apiErrorMessage(e) }); });
    }, info ? 400 : 0);
    return () => window.clearTimeout(t);
  }, [open, ready, get, query]); // eslint-disable-line react-hooks/exhaustive-deps

  // A person's own rate fills the rate once, when they are picked.
  const person = info?.people.find((p) => p.worker_id === form.worker_id) || null;
  const pickPerson = (id: string) => {
    const p = info?.people.find((x) => x.worker_id === id);
    setForm((f) => ({ ...f, worker_id: id, rate: p?.pay_type === "hourly" && p.rate != null ? String(p.rate) : "" }));
  };

  if (!open) return null;
  const pv = info?.preview || null;
  const method = pv?.methods.find((m) => m.key === form.method) || null;
  const left = extraCheckLeft(form);
  const ready2 = !!pv && !!method && left.length === 0;
  const hourly = !person || person.pay_type === "hourly";

  const record = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await send<{ extra_check?: ExtraCheck }>("POST", "/ledger/payroll/stella/extra-checks", extraCheckBody(form));
      setMade(r.data?.extra_check || null);
      setNote({ tone: "ok", text: r.message || "Extra check recorded." });
      setPane("done");
      onRecorded?.(r.message || "Extra check recorded.");
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const approve = async () => {
    if (!made) return;
    setBusy(true); setNote(null);
    try {
      const r = await send<{ extra_check?: ExtraCheck }>("POST", `/ledger/payroll/stella/extra-checks/${encodeURIComponent(made.extra_check_id)}/approve`, {});
      if (r.data?.extra_check) setMade(r.data.extra_check);
      setNote({ tone: "ok", text: r.message || "Approved." });
    } catch (e) { setNote({ tone: "stella", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const stub = async (x: ExtraCheck) => {
    try { await openPdf(x.stub_path || `/ledger/payroll/stella/extra-checks/${encodeURIComponent(x.extra_check_id)}/stub.pdf`); }
    catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
  };

  const lines = pv && (
    <div style={card} data-tour="payroll-extra-lines">
      <Row k={pv.line_words} v={money(pv.gross)} testId="extra-gross" />
      <Row k={pv.taxes_words} v={pv.taxes == null ? "Worked out by IDA" : `−${money(pv.taxes)}`} testId="extra-taxes" />
      {/\$/.test(pv.net_words)
        ? <div style={{ fontSize: 13, fontWeight: 700, color: P.ink, padding: "6px 0", textAlign: "right" }} data-row="extra-net">{pv.net_words}</div>
        : <Row k={pv.net_words} v={money(pv.net)} strong testId="extra-net" />}
      {pv.taxes_note && <div style={{ ...faint, marginTop: 4 }}>{pv.taxes_note}</div>}
    </div>
  );

  const footer = pane === "form" ? (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <button type="button" style={btn()} onClick={onClose} data-tour="payroll-extra-cancel">{W.cancel}</button>
      <button type="button" style={btn("primary", !ready2)} disabled={!ready2} onClick={() => { setNote(null); setPane("review"); }} data-tour="payroll-extra-review">{PW.extraCheckReview}</button>
      {!ready2 && (
        <ul style={{ ...faint, listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: "2px 12px", alignSelf: "center", width: "100%" }} data-extra-checklist>
          {extraCheckChecklist(form).map((c) => (
            <li key={c.key} data-extra-need={c.key} data-done={c.done ? "1" : "0"} style={{ color: c.done ? "#047857" : undefined }}><span aria-hidden="true">{c.done ? "✓" : "○"}</span> {c.label}</li>
          ))}
        </ul>
      )}
    </div>
  ) : pane === "review" ? (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <button type="button" style={btn()} onClick={() => setPane("form")} data-tour="payroll-extra-back">{PW.back}</button>
      <button type="button" style={btn("primary", busy)} disabled={busy} onClick={record} data-tour="payroll-extra-record">Record the extra check</button>
    </div>
  ) : <button type="button" style={btn()} onClick={onClose}>Close</button>;

  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="RUN PAYROLL" title={info?.title || PW.extraCheck} subtitle={info?.sub} footer={footer}>
      <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-extra-window" data-extra-pane={pane}>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
        {!info && !note && <div style={faint}>Loading…</div>}
        {info && pane === "form" && (
          <>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Who</span>
              <select style={input} value={form.worker_id} onChange={(e) => pickPerson(e.target.value)} data-tour="payroll-extra-who">
                <option value="">Pick a person</option>
                {info.people.map((p) => <option key={p.worker_id} value={p.worker_id}>{p.name}</option>)}
              </select></label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Why</span>
              <select style={input} value={form.reason} onChange={(e) => set("reason", e.target.value)} data-tour="payroll-extra-why">
                <option value="">Pick a reason</option>
                {info.reasons.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
              </select></label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>For the payroll of</span>
              <select style={input} value={form.for_pay_date} onChange={(e) => set("for_pay_date", e.target.value)} data-tour="payroll-extra-payday">
                <option value="">None: only a correction names the payroll it fixes</option>
                {info.paydays.map((x) => <option key={x.pay_date} value={x.pay_date}>{x.label}</option>)}
              </select></label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,120px),1fr))", gap: 8 }} data-tour="payroll-extra-amounts">
              {hourly && <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Hours</span>
                <input style={input} inputMode="decimal" value={form.hours} onChange={(e) => set("hours", e.target.value)} data-extra-field="hours" /></label>}
              {hourly && <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Rate ($ an hour)</span>
                <input style={input} inputMode="decimal" value={form.rate} onChange={(e) => set("rate", e.target.value)} data-extra-field="rate" /></label>}
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>{hourly ? "Or an amount ($)" : "Amount ($)"}</span>
                <input style={input} inputMode="decimal" value={form.amount} onChange={(e) => set("amount", e.target.value)} data-extra-field="amount" /></label>
            </div>
            {lines}
            {pv && <div style={{ fontSize: 12, fontWeight: 600, color: P.ink }} data-extra-stage>{PW.notPaidYet}</div>}
            {pv && (
              <div role="radiogroup" aria-label="How it is paid" style={{ display: "flex", flexDirection: "column", gap: 8 }} data-tour="payroll-extra-methods">
                {pv.methods.map((m) => (
                  <label key={m.key} style={{ ...card, display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", borderColor: form.method === m.key ? P.stella : P.petal }} data-extra-method={m.key}>
                    <input type="radio" name="extra-method" checked={form.method === m.key} onChange={() => set("method", m.key)} style={{ marginTop: 3 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: "block", fontSize: 13, color: P.ink }}>{m.title}</b>
                      <span style={{ display: "block", fontSize: 12, color: P.muted }}>{m.words}</span>
                      {m.needs_check_number && form.method === m.key && (
                        <input style={{ ...input, marginTop: 6, maxWidth: 200 }} placeholder="Check number" aria-label="Check number" value={form.check_number} onChange={(e) => set("check_number", e.target.value)} data-tour="payroll-extra-check-number" />
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </>
        )}
        {info && pane === "review" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-extra-confirm">
            <div style={card}>
              <Row k="Who" v={person?.name || ""} />
              <Row k="Why" v={info.reasons.find((x) => x.key === form.reason)?.label || ""} />
              <Row k="For the payroll of" v={info.paydays.find((x) => x.pay_date === form.for_pay_date)?.label || ""} />
            </div>
            {lines}
            {method && <div style={card}><b style={{ fontSize: 13, color: P.ink }}>{method.title}</b><div style={{ fontSize: 12, color: P.muted }}>{method.words}</div>
              {method.needs_check_number && <div style={{ fontSize: 12, color: P.ink, marginTop: 4 }}>Check number {form.check_number}</div>}</div>}
            <div style={faint}>Nothing is recorded until you press Record the extra check.</div>
          </div>
        )}
        {pane === "done" && made && (
          <div style={{ ...card, display: "flex", flexDirection: "column", gap: 6 }} data-tour="payroll-extra-done">
            <div style={h3}>{made.name}: {made.reason_words}</div>
            <div><span style={pill(made.status === "paid" ? "ok" : "stella")}>{made.status_words}</span></div>
            {made.words && <div style={{ fontSize: 12, color: P.ink }}>{made.words}</div>}
            {made.books_words && <div style={{ fontSize: 12, color: P.muted }} data-tour="payroll-extra-books">{made.books_words}</div>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {made.status === "draft" && made.method === "direct_deposit" && <button type="button" style={btn("primary", busy)} disabled={busy} onClick={approve} data-tour="payroll-extra-approve">Approve</button>}
              <button type="button" style={btn()} onClick={() => stub(made)} data-tour="payroll-extra-stub">{PW.printStub}</button>
            </div>
          </div>
        )}
      </div>
    </IadmModal>
  );
}

/** Payroll runs: the extra checks and final pays, each with its stub. Nothing is drawn when there are none. */
export function ExtraChecksList({ refreshKey, onOpenRun }: { refreshKey?: number; onOpenRun?: (runId: string) => void }) {
  const { get, ready } = useStellaApi();
  const { openPdf } = usePayrollApi();
  const [rows, setRows] = useState<ExtraCheck[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(() => {
    get<{ rows: ExtraCheck[] }>("/ledger/payroll/stella/extra-checks").then((d) => setRows(d?.rows || [])).catch(() => setRows([]));
  }, [get]);
  useEffect(() => { if (ready) load(); }, [ready, load, refreshKey]);
  if (!rows.length) return null;
  const stub = async (x: ExtraCheck) => {
    setNote(null);
    try { await openPdf(x.stub_path || `/ledger/payroll/stella/extra-checks/${encodeURIComponent(x.extra_check_id)}/stub.pdf`); }
    catch (e) { setNote(apiErrorMessage(e)); }
  };
  return (
    <div style={card} data-tour="payroll-extra-checks">
      <div style={h3}>Extra checks and final pay</div>
      {note && <Notice tone="bad">{note}</Notice>}
      {rows.map((x) => (
        <div key={x.extra_check_id} style={{ display: "flex", gap: 10, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", padding: "9px 0", borderTop: `1px solid ${P.line}` }} data-extra-check={x.extra_check_id} data-final-pay={x.is_final_pay ? "1" : "0"}>
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <span style={{ ...pill(x.is_final_pay ? "warn" : "stella"), marginRight: 6 }}>{x.is_final_pay ? PW.finalPay : PW.extraCheck}</span>
            <b style={{ fontSize: 13, color: P.ink }}>{x.name}</b>
            <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{[x.reason_words, x.line_words, x.method_words, x.pay_date ? `paid ${dayNoYear(x.pay_date)}` : null].filter(Boolean).join(" · ")}</div>
            {x.books_words && <div style={{ fontSize: 12, color: x.books_status === "posted" ? P.ok : P.muted, marginTop: 2 }} data-extra-books={x.books_status || "none"}>{x.books_words}</div>}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: P.ink, fontVariantNumeric: "tabular-nums" }}>{money(x.net)}</span>
            <span style={pill(x.status === "paid" ? "ok" : "plain")}>{x.status_words}</span>
            <button type="button" style={btn()} onClick={() => stub(x)} data-tour="payroll-extra-print-stub">{PW.printStub}</button>
            {x.payroll_run_id && onOpenRun && <button type="button" style={btn()} onClick={() => onOpenRun(x.payroll_run_id as string)} data-tour="payroll-extra-open-run">{PW.booksAndBank}</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
