// PayrollBankAndTaxes - Run payroll > Set up payroll > 2. Bank and payroll taxes
// (/app/services/stella_payroll_runs?view=run&step=bank, each row's own pane with &item=).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 2 (approved by Brandon 7 Dec 2026), row for row:
//   screen 2  the six items, each Done / Waiting / Needs you / Done by IDA, each with its button
//   screen 3  Link the business bank (&item=bank): the account STELLA already syncs first, Another account, Plaid's
//             own window (the same loader STELLA bank sync uses), the statement line
//   screen 4  Sign Form 8655 and the agreement (&item=sign): the form's rows, View the form, the key terms, Read the
//             whole agreement, name + title, the signature checkbox (IRS Pub 1474), the record line, Sign
//   screen 5  Iowa withholding (&item=iowa_withholding): GovConnectIowa steps, Copy on IDA's logon, I did it, paper form
//   screen 6  Iowa unemployment AND the Iowa numbers on one screen (&item=iowa_unemployment): Assign Agent steps with
//             Copy on the Agent ID, then the three Iowa fields with Save. The Iowa unemployment rate field that step 2
//             had before lives here (same hook, payroll-iowa-ui-rate).
// Every word is the server's (GET /ledger/payroll/stella, /bank, /authorization, /iowa).
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import type { PlaidLinkOnSuccessMetadata } from "react-plaid-link";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { stellaPayrollChanged } from "../../../hooks/useStellaPayroll";
import { StellaShell } from "../StellaShell";
import { PlaidLinkLauncher } from "../StellaBankPage";
import { IadmModal } from "../../../components/IadmModal";
import { PAYROLL_WORDS as W, type PayrollOverviewData } from "../../../lib/stellaPayroll";
import {
  PLAN_WORDS as PW, bankItemFrom, itemTone, checkboxWords,
  type AuthorizationData, type BankData, type BankItem, type BankSynced, type BankTaxItem, type IowaAccess, type IowaData, type IowaNumberField,
} from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, pill, Notice, PayrollFooter, GetPayrollHelp, PlanPill } from "./PayrollParts";

type Note = { tone: "ok" | "bad" | "stella"; text: string } | null;
const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 32, width: "100%", boxSizing: "border-box" };
const label: CSSProperties = { fontSize: 11, color: P.muted, fontWeight: 600 };
const col: CSSProperties = { display: "flex", flexDirection: "column", gap: 12 };

export function BankAndTaxesPage() {
  const [params, setParams] = useSearchParams();
  const item = bankItemFrom(params.get("item"));
  const back = useCallback(() => setParams({ view: "run", step: "bank" }), [setParams]);
  if (item === "bank") return <BankPane onBack={back} />;
  if (item === "sign") return <SignPane onBack={back} />;
  if (item === "iowa_withholding") return <IowaPane which="withholding" onBack={back} />;
  if (item === "iowa_unemployment") return <IowaPane which="unemployment" onBack={back} />;
  return <SixItems onOpen={(k) => setParams({ view: "run", step: "bank", item: k })} onBack={() => setParams({ view: "run" })} />;
}

// ── screen 2: the six items ──────────────────────────────────────────────────────────────────
function SixItems({ onOpen, onBack }: { onOpen: (item: BankItem) => void; onBack: () => void }) {
  const { get, ready } = useStellaApi();
  const [data, setData] = useState<PayrollOverviewData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    if (!ready) return;
    get<PayrollOverviewData>("/ledger/payroll/stella").then(setData).catch((e) => setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))));
  }, [ready, get]);
  const bt = data?.bank_and_taxes || null;
  const act = (it: BankTaxItem) => {
    if (it.key === "eftps") { if (bt?.eftps_url) window.open(bt.eftps_url, "_blank", "noopener,noreferrer"); return; }
    const pane = bankItemFrom(it.key);
    if (pane) onOpen(pane);
  };
  return (
    <StellaShell title={PW.bankTitle} subtitle={PW.bankSub} error={error} loading={!data && !error}
      actions={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <PlanPill name={data?.plan?.name} />
          <button type="button" style={btn()} onClick={onBack} data-tour="payroll-back-to-setup">{W.backToSetup}</button>
          <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
        </div>
      )}>
      {data && (
        <div style={col} data-tour="payroll-bank-and-taxes">
          {bt ? (
            <>
              <div style={faint} data-bank-summary>{bt.summary}</div>
              <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }} data-tour="payroll-bank-items">
                {bt.items.map((it) => {
                  const done = it.status === "done" || it.status === "done_by_ida";
                  return (
                    <li key={it.key} style={{ ...card, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap", borderColor: it.status === "needs_you" ? P.stella : P.petal }} data-bank-item={it.key} data-status={it.status}>
                      <span aria-hidden style={{ flex: "0 0 26px", height: 26, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700,
                        background: done ? P.ok : P.petal, color: done ? "#fff" : P.stellaInk }}>{done ? "✓" : it.n}</span>
                      <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: P.ink }}>{it.title}</div>
                        <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{it.words}</div>
                      </div>
                      <span style={pill(itemTone(it.status))} data-bank-item-status>{it.status_words}</span>
                      {it.action && <button type="button" style={btn(it.status === "needs_you" ? "primary" : "plain")} onClick={() => act(it)} data-tour={`payroll-bank-item-${it.key}`}>{it.action}</button>}
                    </li>
                  );
                })}
              </ol>
              <div style={faint}>{bt.unlock_words}</div>
            </>
          ) : <Notice tone="stella">Add STELLA Payroll on Plan &amp; Pricing first; these six items open then.</Notice>}
          <PayrollFooter />
        </div>
      )}
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return <button type="button" style={btn()} onClick={onBack} data-tour="payroll-bank-back">{PW.back}</button>;
}

// ── screen 3: link the business bank ─────────────────────────────────────────────────────────
function BankPane({ onBack }: { onBack: () => void }) {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const [data, setData] = useState<BankData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  // The Plaid window that is open: for a synced account (Plaid adds the permission to the same connection) or another bank.
  const [link, setLink] = useState<null | { token: string; synced: BankSynced | null }>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<BankData>("/ledger/payroll/stella/bank")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const start = async (synced: BankSynced | null) => {
    setBusy(true); setNote(null);
    try {
      const r = await send<{ link_token: string }>("POST", "/ledger/payroll/stella/bank/link-token", synced ? { raw_plaid_item_id: synced.raw_plaid_item_id } : {});
      if (!r.data?.link_token) throw new Error("Plaid's window could not be opened. Try again.");
      setLink({ token: r.data.link_token, synced });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); setBusy(false); }
  };
  const onSuccess = useCallback(async (publicToken: string | null, metadata: PlaidLinkOnSuccessMetadata) => {
    const synced = link?.synced || null;
    setLink(null);
    try {
      const body = synced
        ? { raw_plaid_item_id: synced.raw_plaid_item_id, account_id: synced.account_id }
        : { public_token: publicToken, account_id: metadata.accounts?.[0]?.id || null, institution_name: metadata.institution?.name || null };
      if (!synced && !publicToken) throw new Error("Plaid's window closed before the bank was linked. Nothing changed.");
      const r = await send("POST", "/ledger/payroll/stella/bank/exchange", body);
      stellaPayrollChanged();
      await load();
      setNote({ tone: "ok", text: r.message || "Bank linked." });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  }, [link, send, load]);
  const onExit = useCallback((message?: string) => { setLink(null); setBusy(false); if (message) setNote({ tone: "bad", text: message }); }, []);
  const change = async () => {
    setBusy(true); setNote(null);
    try { await send("DELETE", "/ledger/payroll/stella/bank"); stellaPayrollChanged(); await load(); }
    catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const here = data?.plaid !== "not_here";
  const choice: CSSProperties = { ...card, display: "flex", gap: 10, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", textAlign: "left", cursor: here && !busy ? "pointer" : "not-allowed", opacity: here ? 1 : 0.6, width: "100%" };
  return (
    <StellaShell title={data?.title || "Which account pays payroll?"} subtitle={data?.sub} error={error} loading={!data && !error} actions={<BackButton onBack={onBack} />}>
      {data && (
        <div style={col} data-tour="payroll-bank-link">
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
          {!here && data.not_here_words && <Notice tone="stella">{data.not_here_words}</Notice>}
          {data.linked ? (
            <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }} data-bank-linked>
              <div style={{ fontSize: 13, color: P.ink, flex: "1 1 240px" }}><span style={{ ...pill("ok"), marginRight: 8 }}>✓ Done</span>{data.linked.words}</div>
              <button type="button" style={btn("plain", busy)} disabled={busy} onClick={change} data-tour="payroll-bank-change">Change</button>
            </div>
          ) : (
            <>
              {data.synced.map((s) => (
                <button key={`${s.raw_plaid_item_id}|${s.account_id}`} type="button" style={choice} disabled={!here || busy} onClick={() => start(s)} data-tour="payroll-bank-synced" data-bank-synced={s.account_id}>
                  <span style={{ flex: "1 1 240px", minWidth: 0 }}>
                    <b style={{ display: "block", fontSize: 13, color: P.ink }}>{s.name} {s.mask ? `••${s.mask}` : ""}{s.institution ? `, ${s.institution}` : ""}</b>
                    <span style={{ display: "block", fontSize: 12, color: P.muted }}>{s.words}</span>
                  </span>
                </button>
              ))}
              <button type="button" style={choice} disabled={!here || busy} onClick={() => start(null)} data-tour="payroll-bank-another">
                <span style={{ flex: "1 1 240px", minWidth: 0 }}>
                  <b style={{ display: "block", fontSize: 13, color: P.ink }}>{data.another.title}</b>
                  <span style={{ display: "block", fontSize: 12, color: P.muted }}>{data.another.words}</span>
                </span>
              </button>
              <div style={{ ...card, borderStyle: "dashed", background: "#F8FAFC" }} data-bank-plaid-window>
                <div style={{ ...faint, fontWeight: 700, marginBottom: 2 }}>Plaid's window</div>
                <div style={{ fontSize: 12, color: P.ink }}>{data.consent_words}</div>
              </div>
            </>
          )}
          <div style={faint} data-bank-statement>{data.statement_words}</div>
          <PayrollFooter />
        </div>
      )}
      {link && <PlaidLinkLauncher token={link.token} onSuccess={onSuccess} onExit={onExit} />}
    </StellaShell>
  );
}

// ── screen 4: sign Form 8655 and the agreement ───────────────────────────────────────────────
function SignPane({ onBack }: { onBack: () => void }) {
  const { get, ready } = useStellaApi();
  const { send, openPdf } = usePayrollApi();
  const [data, setData] = useState<AuthorizationData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [agree, setAgree] = useState(false);
  const [reading, setReading] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const d = await get<AuthorizationData>("/ledger/payroll/stella/authorization");
      setData(d); setName(d.signer?.name || ""); setTitle(d.signer?.title || "");
    } catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const view = async () => {
    if (!data) return;
    setNote(null);
    try { await openPdf(data.form_path); } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
  };
  const sign = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await send("POST", "/ledger/payroll/stella/authorization/sign", { signer_name: name.trim(), signer_title: title.trim(), agree: true });
      stellaPayrollChanged();
      await load();
      setNote({ tone: "ok", text: r.message || "Signed." });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const signed = data?.signed || null;
  const canPress = !!data?.can_sign && agree && name.trim() !== "" && title.trim() !== "" && !busy;
  return (
    <StellaShell title={data?.title || "Sign Form 8655 and the agreement"} subtitle={data?.sub} error={error} loading={!data && !error} actions={<BackButton onBack={onBack} />}>
      {data && (
        <div style={col} data-tour="payroll-sign">
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
          <div style={card} data-tour="payroll-sign-form">
            {data.rows.map((x) => (
              <div key={x.k} style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: "6px 0", borderBottom: `1px dashed ${P.line}`, fontSize: 12 }}>
                <span style={{ flex: "0 0 120px", color: P.muted, fontWeight: 600 }}>{x.k}</span><span style={{ flex: "1 1 200px", color: P.ink }}>{x.v}</span>
              </div>
            ))}
            <div style={{ marginTop: 10 }}><button type="button" style={btn()} onClick={view} data-tour="payroll-sign-view-form">{data.view_form_label}</button></div>
          </div>
          <div style={card} data-tour="payroll-sign-terms">
            <div style={h3}>{data.terms_title}</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: P.ink }}>
              {data.terms.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <div style={{ marginTop: 10 }}><button type="button" style={btn()} onClick={() => setReading(true)} data-tour="payroll-sign-read-agreement">{data.agreement.read_label}</button></div>
          </div>
          {signed ? (
            <div style={{ ...card, background: P.okSoft, borderColor: "#A7F3D0" }} data-tour="payroll-signed" data-signed="1">
              <div style={{ fontSize: 13, fontWeight: 700, color: P.ok }}>✓ {signed.signed_words}</div>
              {signed.fax_words && <div style={{ fontSize: 12, color: P.ink, marginTop: 4 }} data-sign-fax>{signed.fax_words}</div>}
            </div>
          ) : (
            <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-sign-box">
              {!data.can_sign && data.cannot_words && <Notice tone="stella">{data.cannot_words}</Notice>}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: 8 }}>
                <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Your name</span>
                  <input style={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" data-tour="payroll-sign-name" /></label>
                <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Your title</span>
                  <input style={input} value={title} onChange={(e) => setTitle(e.target.value)} list="payroll-sign-titles" data-tour="payroll-sign-title" />
                  <datalist id="payroll-sign-titles">{data.title_options.map((t) => <option key={t} value={t} />)}</datalist></label>
              </div>
              <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: P.ink }}>
                <input type="checkbox" checked={agree} disabled={!data.can_sign} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 2 }} data-tour="payroll-sign-agree" />
                <span>{checkboxWords(data.checkbox_words, { name, title, business: data.business_name })}</span>
              </label>
              <div style={faint}>{data.record_words}</div>
              <div><button type="button" style={btn("primary", !canPress)} disabled={!canPress} onClick={sign} data-tour="payroll-sign-button">{PW.sign}</button></div>
            </div>
          )}
          <PayrollFooter />
        </div>
      )}
      {reading && data && (
        <IadmModal open onClose={() => setReading(false)} product="stella" size="lg" eyebrow="STELLA PAYROLL" title={data.agreement.title}
          subtitle={data.agreement.version ? `Version ${data.agreement.version}` : undefined}
          footer={<button type="button" style={btn()} onClick={() => setReading(false)}>Close</button>}>
          <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-agreement-window">
            {data.agreement.sections.map((sec) => (
              <div key={sec.title}>
                <div style={h3}>{sec.title}</div>
                <div style={{ fontSize: 12, color: P.ink, whiteSpace: "pre-wrap" }}>{sec.body}</div>
              </div>
            ))}
          </div>
        </IadmModal>
      )}
    </StellaShell>
  );
}

// ── screens 5 and 6: Iowa ────────────────────────────────────────────────────────────────────
function CopyButton({ value, hook }: { value: string; hook: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); window.setTimeout(() => setDone(false), 2000); } catch { setDone(false); }
  };
  return <button type="button" style={{ ...btn(), padding: "4px 10px" }} onClick={copy} data-tour={hook}>{done ? PW.copied : PW.copy}</button>;
}

/** The numbered steps of one Iowa site, IDA's logon or Agent ID to copy, Open, I did it, and the paper way. */
function AccessSteps({ a, which, busy, onDone }: { a: IowaAccess; which: "withholding" | "unemployment"; busy: boolean; onDone: (undo: boolean) => void }) {
  const [how, setHow] = useState(false);
  // "I did it" was pressed only when the server says when (a step that waits on IDA's own Iowa ID is not the owner's doing).
  const did = !!a.did_words;
  return (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }} data-tour={`payroll-iowa-${which}-steps`} data-status={a.status}>
      <div><span style={pill(itemTone(a.status))}>{a.status_words}</span></div>
      <ol style={{ margin: 0, paddingLeft: 22, listStyle: "decimal", display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: P.ink }}>
        {a.steps.map((s) => (
          <li key={s.n}>
            <span>{s.text}</span>
            {s.copy && (
              <span style={{ display: "inline-flex", gap: 6, alignItems: "center", marginLeft: 6, flexWrap: "wrap" }}>
                <code style={{ background: "#F1F5F9", borderRadius: 4, padding: "2px 6px", fontSize: 12 }} data-iowa-copy-value>{s.copy.value}</code>
                {s.copy.sample && <span style={pill("plain")}>sample</span>}
                <CopyButton value={s.copy.value} hook={`payroll-iowa-${which}-copy`} />
              </span>
            )}
          </li>
        ))}
      </ol>
      {a.not_ready_words && <Notice tone="stella">{a.not_ready_words}</Notice>}
      {a.did_words && <div style={{ fontSize: 12, color: P.ink }} data-iowa-did>{a.did_words}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <a href={a.open.url} target="_blank" rel="noreferrer noopener" style={{ ...btn(), textDecoration: "none" }} data-tour={`payroll-iowa-${which}-open`}>{a.open.label}</a>
        {did
          ? (a.status === "waiting" && <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => onDone(true)} data-tour={`payroll-iowa-${which}-undo`}>{a.undo_label}</button>)
          // Off while Iowa has not issued IDA's logon (mockup: "I did it (off while not ready)"), and it LOOKS off: grey, not a
          // faded raspberry that reads as live beside "Nothing to do today" (D-PAYROLL-IOWA-DID-IT-SHOWN, 8 Dec 2026).
          : <button type="button" style={btn(a.not_ready_words ? "plain" : "primary", busy || !!a.not_ready_words)} disabled={busy || !!a.not_ready_words} onClick={() => onDone(false)} data-tour={`payroll-iowa-${which}-did`}>{a.did_label}</button>}
      </div>
      <div style={faint}>
        {a.paper.words}{" "}
        <button type="button" onClick={() => setHow((v) => !v)} style={{ background: "none", border: 0, padding: 0, color: P.stella, fontWeight: 600, textDecoration: "underline", cursor: "pointer", fontSize: 11 }} data-tour={`payroll-iowa-${which}-how`}>{a.paper.how_label}</button>
      </div>
      {how && <Notice>{a.paper.how_words}</Notice>}
    </div>
  );
}

function IowaPane({ which, onBack }: { which: "withholding" | "unemployment"; onBack: () => void }) {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const [data, setData] = useState<IowaData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  // Only what the owner typed is sent: a masked number left alone is not touched.
  const [typed, setTyped] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<IowaData>("/ledger/payroll/stella/iowa")); setTyped({}); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const done = async (undo: boolean) => {
    setBusy(true); setNote(null);
    try {
      const r = await send<{ iowa?: IowaData }>("POST", `/ledger/payroll/stella/iowa/${which}/done`, undo ? { undo: true } : {});
      stellaPayrollChanged();
      if (r.data?.iowa) setData(r.data.iowa); else await load();
      if (r.message) setNote({ tone: "ok", text: r.message });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const saveNumbers = async () => {
    setBusy(true); setNote(null);
    try {
      const body: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(typed)) body[k] = k === "rate_percent" ? (v.trim() === "" ? "" : v.trim()) : v.trim();
      const r = await send<{ iowa?: IowaData }>("PUT", "/ledger/payroll/stella/iowa/numbers", body);
      stellaPayrollChanged();
      if (r.data?.iowa) { setData(r.data.iowa); setTyped({}); } else await load();
      setNote({ tone: "ok", text: r.message || "Saved." });
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const a = data ? data[which] : null;
  const shown = (f: IowaNumberField) => (f.key in typed ? typed[f.key] : f.key === "rate_percent" ? (f.value == null ? "" : String(f.value)) : "");
  const extra: ReactNode = which === "unemployment" && data ? (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-iowa-numbers" data-status={data.numbers.status}>
      <div><span style={pill(itemTone(data.numbers.status))}>{data.numbers.status_words}</span></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 10 }}>
        {data.numbers.fields.map((f) => (
          <label key={f.key} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <span style={label}>{f.label}</span>
            <input style={input} value={shown(f)} placeholder={f.key === "rate_percent" ? "" : f.masked || ""} inputMode={f.key === "rate_percent" ? "decimal" : "text"} autoComplete="off"
              aria-label={f.label} onChange={(e) => setTyped((t) => ({ ...t, [f.key]: e.target.value }))}
              data-tour={f.key === "rate_percent" ? "payroll-iowa-ui-rate" : `payroll-iowa-${f.key}`} data-iowa-field={f.key} />
            <span style={faint}>{f.hint}</span>
          </label>
        ))}
      </div>
      <div><button type="button" style={btn("primary", busy || Object.keys(typed).length === 0)} disabled={busy || Object.keys(typed).length === 0} onClick={saveNumbers} data-tour="payroll-iowa-ui-save">{PW.save}</button></div>
    </div>
  ) : null;

  return (
    <StellaShell title={a?.title || (which === "withholding" ? "Give IDA access to Iowa withholding" : "Iowa unemployment")} subtitle={a?.sub} error={error} loading={!data && !error} actions={<BackButton onBack={onBack} />}>
      {data && a && (
        <div style={col} data-tour={`payroll-iowa-${which}`}>
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
          <AccessSteps a={a} which={which} busy={busy} onDone={done} />
          {extra}
          <PayrollFooter />
        </div>
      )}
    </StellaShell>
  );
}

export default BankAndTaxesPage;
