// PayrollSwitchPage - Run payroll > Set up payroll > 5. Pay earlier this year > Yes, on the Authority plan
// (/app/services/stella_payroll_runs?view=run&step=switch; what IDA found with &pane=found).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 6 (approved by Brandon 7 Dec 2026), row for row:
//   screen 1  Bring in your old payroll: the provider, the file drop STELLA's Import a report uses (PDF or CSV),
//             "What IDA needs from <provider>" with Read / Still needed and How, See what IDA found
//   screen 2  What IDA found: each person's year so far matched to People, the tax history, Answer N questions
//   screen 3  One question at a time, with what IDA saw and the choices, Back / Next question; then Save your year so far
// Essentials and Growth keep the built way (each person's totals typed on People > the person > Payroll details > Pay
// earlier this year): for them the server says locked, with its words.
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { stellaPayrollChanged } from "../../../hooks/useStellaPayroll";
import { StellaShell } from "../StellaShell";
import { EarlierPayDrawer } from "./EarlierPayDrawer";
import { IadmModal } from "../../../components/IadmModal";
import { PAYROLL_WORDS as W, PAYROLL_ROUTES, NEED_LEGEND, NEED_NEXT, NEED_NEXT_FALLBACK, needStatusWord, firstMissingTotals } from "../../../lib/stellaPayroll";
import { PLAN_WORDS as PW, type SwitchData, type SwitchPerson } from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, pill, Notice, PayrollFooter, GetPayrollHelp, PlanPill } from "./PayrollParts";

const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: P.muted, padding: "6px 8px", borderBottom: `1px solid ${P.petal}` };
const personTone = (s: SwitchPerson["status"]) => (s === "matched" ? "ok" : s === "not_in_old" ? "plain" : "warn");

export function PayrollSwitchPage() {
  const { get, ready } = useStellaApi();
  const { send, upload } = usePayrollApi();
  const [params, setParams] = useSearchParams();
  const found = params.get("pane") === "found";
  const [data, setData] = useState<SwitchData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [how, setHow] = useState<string | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  /** The person whose totals are open in the window, in place (no trip to People). */
  const [totalsFor, setTotalsFor] = useState<{ id: string; name: string } | null>(null);
  const picker = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<SwitchData>("/ledger/payroll/stella/switch")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  /** Every write answers with the same payload: take it, and say the server's sentence. */
  const run = async (work: () => Promise<{ data: SwitchData; message: string | null }>, after?: (d: SwitchData) => void) => {
    setBusy(true); setNote(null);
    try {
      const r = await work();
      if (r.data && typeof r.data === "object" && "needs" in r.data) setData(r.data); else await load();
      if (r.message) setNote({ tone: "ok", text: r.message });
      if (r.data) after?.(r.data);
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const addFiles = (list: FileList | File[] | null) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    const fd = new FormData();
    for (const f of files) fd.append("files", f);
    void run(() => upload<SwitchData>("/ledger/payroll/stella/switch/files", fd));
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer?.files || null); };
  const go = (pane?: "found") => setParams(pane ? { view: "run", step: "switch", pane } : { view: "run", step: "switch" });

  // "Enter last year's totals" on the Payroll card lands here with totals=first: show the results, then open the first person missing totals.
  const wantTotals = params.get("totals") === "first";
  useEffect(() => {
    if (!wantTotals || !data || data.locked) return;
    if (!found) { if (data.can_see_found) setParams({ view: "run", step: "switch", pane: "found", totals: "first" }); return; }
    if (!data.found) return;
    const p = firstMissingTotals(data.found.people);
    setParams({ view: "run", step: "switch", pane: "found" }, { replace: true });
    if (p?.worker_id) setTotalsFor({ id: p.worker_id, name: p.name });
    else setNote({ tone: "ok", text: "Everyone matched to People already has totals. Press Enter totals on a person to change theirs." });
  }, [wantTotals, data, found]); // eslint-disable-line react-hooks/exhaustive-deps

  const questions = data?.questions || [];
  const q = asking != null ? questions[asking] || null : null;
  useEffect(() => { setChoice(q?.answer ?? null); }, [q?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = async () => {
    if (!q || asking == null || !choice) return;
    const at = asking;
    await run(() => send<SwitchData>("POST", "/ledger/payroll/stella/switch/answers", { key: q.key, answer: choice }), () => setAsking(at + 1 < questions.length ? at + 1 : null));
  };
  const save = () => run(() => send<SwitchData>("POST", "/ledger/payroll/stella/switch/save", {}), () => stellaPayrollChanged());

  const header = (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <PlanPill name={data && !data.locked ? "Authority" : null} />
      <button type="button" style={btn()} onClick={() => { setNote(null); if (found) go(); else setParams({ view: "run" }); }} data-tour="payroll-switch-back">{found ? PW.back : W.backToSetup}</button>
      <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
    </div>
  );

  return (
    <StellaShell title={found && data?.found ? data.found.title : data?.title || "Bring in your old payroll"} subtitle={found && data?.found ? data.found.sub : data?.sub}
      error={error} loading={!data && !error} actions={header}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-switch" data-switch-pane={found ? "found" : "reports"}>
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
          {/* Payroll r17: the summary line and the next action sit first on the page (Codex r16 layout). */}
          {!data.locked && data.year_so_far?.summary && (
            <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }} data-switch-summary>
              <b style={{ fontSize: 14, color: P.ink }} data-switch-summary-line>{data.year_so_far.summary}</b>
              {data.year_so_far.next && <button type="button" style={btn("primary")} onClick={() => setTotalsFor({ id: data.year_so_far!.next!.worker_id, name: data.year_so_far!.next!.name })} data-switch-next-totals>Enter totals for {data.year_so_far.next.name}</button>}
            </div>
          )}
          {data.locked ? (
            <div style={{ ...card, background: P.tint, display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }} data-tour="payroll-switch-locked">
              <div style={{ fontSize: 12, color: P.stellaInk }}>{data.locked_words}</div>
              <Link to={PAYROLL_ROUTES.people} style={{ ...btn("primary"), textDecoration: "none" }}>Open People</Link>
            </div>
          ) : !found ? (
            <>
              <label style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12, color: P.ink }}>
                <span style={{ fontWeight: 600 }}>Your old payroll</span>
                <select value={data.provider || ""} disabled={busy} onChange={(e) => run(() => send<SwitchData>("PUT", "/ledger/payroll/stella/switch", { provider: e.target.value }))} data-tour="payroll-switch-provider"
                  style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", fontSize: 13, maxWidth: "100%" }}>
                  {!data.provider && <option value="">Pick one</option>}
                  {data.providers.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
                </select>
                {data.provider && data.provider_why && <span style={{ color: P.muted, fontSize: 12 }} data-switch-provider-why>{data.provider_why}</span>}
              </label>
              <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop} data-tour="payroll-switch-drop"
                style={{ border: `2px dashed ${over ? P.stella : P.petal}`, borderRadius: 10, background: over ? P.tint : "#fff", padding: "22px 14px", textAlign: "center", display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
                <b style={{ fontSize: 14, color: P.ink }}>{data.drop.title}</b>
                <span style={faint}>{data.drop.words}</span>
                <button type="button" style={btn("primary", busy)} disabled={busy} onClick={() => picker.current?.click()} data-tour="payroll-switch-choose">{busy ? "Reading…" : data.drop.button}</button>
                <input ref={picker} type="file" multiple accept=".csv,.pdf,text/csv,application/pdf" style={{ display: "none" }} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              </div>
              <div style={card} data-tour="payroll-switch-needs">
                <div style={h3}>{data.needs_title}</div>
                <div style={faint} data-need-legend>{NEED_LEGEND}</div>
                {data.needs.map((n, i) => (
                  <Fragment key={n.key}>
                  {n.group_words && n.group_words !== data.needs[i - 1]?.group_words && <div style={{ fontSize: 11, fontWeight: 700, color: P.muted, textTransform: "uppercase", letterSpacing: 0.4, padding: "10px 0 2px" }} data-switch-need-group={n.group}>{n.group_words}</div>}
                  <div style={{ padding: "9px 0", borderTop: `1px solid ${P.line}` }} data-switch-need={n.key} data-status={n.status} data-group={n.group}>
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}>
                      <b style={{ fontSize: 13, color: P.ink, flex: "1 1 220px" }}>{n.title}{n.group_words && <span style={{ fontWeight: 400, color: P.muted }} data-switch-need-tag> · {n.group_words}</span>}</b>
                      <span style={pill(n.status === "read" ? "ok" : needStatusWord(n) === "Optional" ? "plain" : "warn")} data-need-word={needStatusWord(n)}>{needStatusWord(n)}</span>
                    </div>
                    {needStatusWord(n) === "Need it" && <div style={{ fontSize: 12, color: P.ink, fontWeight: 600, marginTop: 2 }} data-need-next>{NEED_NEXT[n.key] || NEED_NEXT_FALLBACK}</div>}
                    <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>
                      {n.words}{" "}
                      {n.how && <button type="button" onClick={() => setHow(how === n.key ? null : n.key)} style={{ background: "none", border: 0, padding: 0, color: P.stella, fontWeight: 600, textDecoration: "underline", cursor: "pointer", fontSize: 12 }} data-tour="payroll-switch-how">How</button>}
                      {n.replace_csv && <button type="button" disabled={busy} onClick={() => picker.current?.click()} style={{ ...btn("primary", busy), marginLeft: 8, padding: "3px 10px", fontSize: 12 }} data-switch-upload-csv>{n.blocks_save ? "Upload CSV" : "Replace with a CSV (optional)"}</button>}
                      {n.file && <button type="button" disabled={busy} onClick={() => run(() => send<SwitchData>("DELETE", `/ledger/payroll/stella/switch/files/${encodeURIComponent(n.file!.file_id)}`))}
                        style={{ background: "none", border: 0, padding: 0, marginLeft: 8, color: P.muted, textDecoration: "underline", cursor: "pointer", fontSize: 12 }} data-switch-remove>Remove</button>}
                    </div>
                    {n.replace_csv && n.blocks_words && <div style={{ fontSize: 12, marginTop: 4, color: n.blocks_save ? "#B45309" : P.muted, fontWeight: 600 }} data-switch-blocks data-blocks-save={n.blocks_save ? "yes" : "no"}>{n.blocks_words}</div>}
                    {how === n.key && n.how && <div style={{ marginTop: 6 }}><Notice>{n.how}</Notice></div>}
                  </div>
                  </Fragment>
                ))}
                {data.other_files.map((f) => (
                  <div key={f.file_id} style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap", padding: "9px 0", borderTop: `1px solid ${P.line}`, fontSize: 12 }} data-switch-other-file={f.file_id}>
                    <span style={{ color: P.ink }}>{f.name}</span>
                    <span style={{ display: "inline-flex", gap: 8 }}><span style={faint}>{f.status_words}</span>
                      <button type="button" disabled={busy} onClick={() => run(() => send<SwitchData>("DELETE", `/ledger/payroll/stella/switch/files/${encodeURIComponent(f.file_id)}`))}
                        style={{ background: "none", border: 0, padding: 0, color: P.muted, textDecoration: "underline", cursor: "pointer", fontSize: 12 }}>Remove</button></span>
                  </div>
                ))}
              </div>
              {!!data.year_so_far?.people.length && (
                <div style={card} data-switch-year-so-far>
                  <div style={h3}>{data.year_so_far.title}</div>
                  <div style={{ ...faint, marginBottom: 6 }}>{data.year_so_far.words}</div>
                  {data.year_so_far.people.map((p) => (
                    <div key={p.worker_id} onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) setTotalsFor({ id: p.worker_id, name: p.name }); }}
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, borderTop: `1px solid ${P.line}`, padding: "6px 0", fontSize: 13, color: P.ink, cursor: "pointer" }} data-year-so-far-row={p.worker_id}>
                      <b>{p.name}</b>
                      <button type="button" style={btn()} onClick={() => setTotalsFor({ id: p.worker_id, name: p.name })} data-switch-enter-totals data-year-so-far-enter>Enter totals</button>
                    </div>
                  ))}
                </div>
              )}
              <div><button type="button" style={btn("primary", !data.can_see_found)} disabled={!data.can_see_found} onClick={() => go("found")} data-tour="payroll-switch-see-found">{data.found_label}</button></div>
            </>
          ) : data.found ? (
            <>
              {data.found.need_words && <div><span style={pill(data.found.need_count > 0 ? "warn" : "ok")} data-switch-need-count>{data.found.need_words}</span></div>}
              <details style={card} data-tour="payroll-switch-found" data-switch-found-fold>
                <summary style={{ ...h3, cursor: "pointer", margin: 0 }}>Found totals · {data.found.people.length} {data.found.people.length === 1 ? "row" : "rows"}</summary>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr><th style={th}>Person</th><th style={{ ...th, textAlign: "right" }}>Gross · federal tax</th></tr></thead>
                  <tbody>
                    {data.found.people.map((p) => (
                      <tr key={p.key} data-switch-person={p.key} data-status={p.status}
                        style={p.worker_id ? { cursor: "pointer" } : undefined}
                        onClick={(e) => { if (p.worker_id && !(e.target as HTMLElement).closest("button,a,input,select,textarea")) setTotalsFor({ id: p.worker_id, name: p.name }); }}>
                        <td style={{ padding: "8px", borderBottom: `1px solid ${P.line}`, color: P.ink }}>
                          <b>{p.name}</b>{p.tag && <span style={{ ...pill("plain"), marginLeft: 6 }}>{p.tag}</span>}
                          <span style={{ ...pill(personTone(p.status)), marginLeft: 6 }}>{p.status_words}</span>
                          {p.words && <div style={{ color: P.muted, marginTop: 2 }}>{p.words}</div>}
                          {!!p.totals_lines?.length && (
                            <dl style={{ margin: "6px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "2px 14px" }} data-switch-person-totals={p.key}>
                              {p.totals_lines.map((l) => (
                                <div key={l.label} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><dt style={{ color: P.muted }}>{l.label}</dt><dd style={{ margin: 0, fontVariantNumeric: "tabular-nums" }}>{l.value}</dd></div>
                              ))}
                            </dl>
                          )}
                          {/* Codex payroll r6 (9 Dec 2026): every row has Enter totals straight away, with no selecting first. */}
                          {!p.worker_id && p.status !== "not_in_old" && <div style={{ marginTop: 4, ...faint }} data-switch-enter-totals-wait>Answer "Who is this?" to enter this person's totals.</div>}
                          {!p.worker_id && p.status === "not_in_old" && <div style={{ marginTop: 4 }}><button type="button" style={btn("plain", true)} disabled data-switch-enter-totals-disabled>Enter totals</button> <span style={faint} data-switch-enter-totals-why>Not in your old payroll and not matched to People yet.</span></div>}
                          {p.worker_id && (
                            <div style={{ marginTop: 4 }}>
                              <button type="button" style={btn()} onClick={() => setTotalsFor({ id: p.worker_id!, name: p.name })} data-switch-person-link={p.key} data-switch-enter-totals>Enter totals</button>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "8px", borderBottom: `1px solid ${P.line}`, color: P.ink, textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{p.amounts_words}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
              <details style={card} data-tour="payroll-switch-tax-history" data-switch-tax-fold>
                <summary style={{ ...h3, cursor: "pointer", margin: 0 }}>{data.found.tax_history.title}</summary>
                <div style={{ fontSize: 12, color: P.ink, marginTop: 6 }}>{data.found.tax_history.words}</div>
              </details>
              {data.time_off && (
                <div style={card} data-tour="payroll-switch-time-off" data-switch-time-off>
                  <div style={h3}>{data.time_off.title}</div>
                  <div style={{ ...faint, marginBottom: 6 }}>{data.time_off.words}</div>
                  {data.time_off.rows.map((r) => (
                    <div key={r.name} style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", borderTop: `1px solid ${P.line}`, padding: "6px 0", fontSize: 12 }} data-switch-time-off-row={r.matched ? "matched" : "not_matched"}>
                      <span style={{ color: P.ink }}><b>{r.name}</b>{r.note ? <span style={{ color: P.muted }}> · {r.note}</span> : null}{r.done ? <span style={{ ...pill("ok"), marginLeft: 6 }}>Started</span> : null}</span>
                      <span style={{ color: P.ink, fontVariantNumeric: "tabular-nums" }}>{r.words}</span>
                    </div>
                  ))}
                  {data.time_off.can_use && (
                    <button type="button" style={{ ...btn(), marginTop: 8 }} disabled={busy}
                      onClick={() => run(async () => { const r = await send<unknown>("POST", "/ledger/payroll/stella/time-off/opening-from-switch", {}); const d = await get<SwitchData>("/ledger/payroll/stella/switch"); return { data: d, message: r.message }; })}
                      data-tour="payroll-switch-time-off-use">{data.time_off.use_label}</button>
                  )}
                </div>
              )}
              {data.saved && data.saved_words && <Notice tone="ok">{data.saved_words}</Notice>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {questions.length > 0 && data.answer_label && <button type="button" style={btn(data.can_save ? "plain" : "primary")} onClick={() => setAsking(Math.max(0, questions.findIndex((x) => x.answer == null)))} data-tour="payroll-switch-answer">{data.answer_label}</button>}
                <button type="button" style={btn("primary", busy || !data.can_save)} disabled={busy || !data.can_save} onClick={save} data-tour="payroll-switch-save">{data.save_label}</button>
              </div>
            </>
          ) : <Notice tone="stella">Add your reports first, then press {data.found_label}.</Notice>}
          <PayrollFooter />
        </div>
      )}
      {q && (
        <IadmModal open onClose={() => setAsking(null)} product="stella" size="md" eyebrow={`QUESTION ${q.n} OF ${q.total}`} title={q.title}
          footer={(
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" style={btn()} onClick={() => setAsking(asking != null && asking > 0 ? asking - 1 : null)} data-tour="payroll-switch-question-back">{PW.back}</button>
              <button type="button" style={btn("primary", busy || !choice)} disabled={busy || !choice} onClick={next} data-tour="payroll-switch-question-next">{PW.nextQuestion}</button>
            </div>
          )}>
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-switch-question" data-question={q.key}>
            <div style={{ fontSize: 13, color: P.ink }}>{q.saw_words}</div>
            <div role="radiogroup" aria-label={q.title} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {q.options.map((o) => (
                <label key={o.value} style={{ ...card, display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", borderColor: choice === o.value ? P.stella : P.petal }} data-question-option={o.value}>
                  <input type="radio" name={`switch-${q.key}`} checked={choice === o.value} onChange={() => setChoice(o.value)} style={{ marginTop: 3 }} />
                  <span><b style={{ display: "block", fontSize: 13, color: P.ink }}>{o.title}</b><span style={{ display: "block", fontSize: 12, color: P.muted }}>{o.words}</span></span>
                </label>
              ))}
            </div>
            {q.next_words && <div style={faint}>{q.next_words}</div>}
          </div>
        </IadmModal>
      )}
      {totalsFor && <EarlierPayDrawer workerId={totalsFor.id} name={totalsFor.name} onClose={() => setTotalsFor(null)} onSaved={() => { void load(); stellaPayrollChanged(); }} />}
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

export default PayrollSwitchPage;
