// ArgusPayrollPage - ARGUS > Connections > Integrations > Payroll (/app/services/argus/payroll).
//
// ARGUS payroll connections, approved by Brandon 16 Nov 2026 (all 14 Recommended answers;
// walks/MOCKUP_ARGUS_PAYROLL_CONNECTIONS_2026-11-16.html screens 2 and 3). The owner keeps the payroll
// service they already pay for; IDA reads each run into STELLA (STELLA > Payroll > Payroll runs).
// Read only: IDA never pays anyone and never writes to the payroll service.
//
// Four states, as the QuickBooks card (lib/quickbooksConnection.ts): not set up yet (IDA waits on
// Gusto's approval: Connect greyed with the reason; this is phase 1, so it is what everyone sees),
// not connected, connected (screen 3), needs reconnect (amber, Reconnect Gusto, never a green tick).
// "Import a report" works for every service, on every STELLA plan, Free included (question 6); the
// automatic Gusto connection is STELLA Standard and up (catalog stella_payroll_connection).
//
// Recommended choice (listed in the build report): "Where each run posts" and "People" also show under
// the service chooser once a report has been imported, because an import needs the same accounts and
// links (question 7: "each changeable on the Payroll page"); the mockup drew them on the connected
// page only.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../hooks/useStellaApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useFeatureGate } from "../../hooks/useFeatureGate";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PayrollImportModal } from "../stella/PayrollImportModal";
import {
  PAYROLL_PAGE, SLOT_ORDER, SLOT_LABEL, PAYROLL_RUNS_ROUTE, PAYROLL_CONNECTION_FEATURE, PAYROLL_RUNS_FEATURE,
  readsList, reconnectWords, linkWords, checkedWords, OWNER_VIEWER, PAY_HIDDEN_NOTE, CONSULTANT_READ_ONLY_NOTE,
  type PayrollOverview, type PayrollPerson, type PayrollConnection, type AccountSlot,
} from "../../lib/payrollRuns";

interface CoaAccount { coa_account_id: string; code: string | null; name: string; type?: string | null }
interface Worker { worker_id: string; name: string; email: string | null }

const INK = "#0B1C24", MUTED = "#5A7A8A", OK = "#047857", WARN = "#B45309", LINE = "#E2E8F0";
const card: React.CSSProperties = { border: `1px solid ${LINE}`, borderRadius: 10, background: "#fff", padding: "14px 16px" };
const btn = (kind: "primary" | "plain" | "ghost" = "plain", disabled = false): React.CSSProperties => ({
  fontSize: 12, fontWeight: 600, padding: "8px 14px", borderRadius: 6, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
  border: kind === "ghost" ? "1px solid transparent" : `1px solid ${kind === "primary" ? "#1F2937" : "#CBD5E1"}`,
  background: kind === "primary" ? "#1F2937" : "#fff", color: kind === "primary" ? "#fff" : kind === "ghost" ? MUTED : INK,
});
const sel: React.CSSProperties = { padding: "6px 8px", fontSize: 12, border: `1px solid #CBD5E1`, borderRadius: 6, background: "#fff", maxWidth: 260 };
const logo = (bg: string, fg = "#fff"): React.CSSProperties => ({ width: 32, height: 32, borderRadius: 8, background: bg, color: fg, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, marginRight: 10, flexShrink: 0 });

export function ArgusPayrollPage() {
  const stella = useStellaApi();
  const oliver = useOliverApi();
  const gate = useFeatureGate();
  const [o, setO] = useState<PayrollOverview | null>(null);
  const [people, setPeople] = useState<PayrollPerson[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [coa, setCoa] = useState<CoaAccount[]>([]);
  const [noStella, setNoStella] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [showReads, setShowReads] = useState(true);
  const [other, setOther] = useState("adp_run");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [ov, pp, chart] = await Promise.all([
        stella.get<PayrollOverview>("/ledger/payroll/overview"),
        stella.get<{ people: PayrollPerson[]; workers: Worker[] }>("/ledger/payroll/people"),
        stella.get<CoaAccount[]>("/ledger/coa"),
      ]);
      setO(ov); setPeople(pp?.people || []); setWorkers(pp?.workers || []); setCoa(chart || []);
    } catch (e) {
      if (isTierGateError(e)) setNoStella(true);
      else setError(apiErrorMessage(e));
    }
  }, [stella]);
  useEffect(() => { if (stella.ready) void load(); }, [stella.ready, load]);

  async function run(fn: () => Promise<{ message?: string } | undefined | null>) {
    setBusy(true); setNotice(null);
    try { const out = await fn(); setNotice(out?.message || "Saved."); await load(); }
    catch (e) { setNotice(apiErrorMessage(e)); }
    finally { setBusy(false); }
  }

  const viewer = o?.viewer || OWNER_VIEWER;
  const ro = !viewer.can_write;
  const gusto: PayrollConnection | undefined = o?.connections.find((c) => c.provider === "gusto");
  const live = gusto && (gusto.state === "connected" || gusto.state === "needs_reconnect") ? gusto : null;
  const connectLocked = gate.ready && gate.locked(PAYROLL_CONNECTION_FEATURE);
  const hasRuns = (o?.totals.runs_this_year || 0) > 0 || people.length > 0;
  const label = live?.label || "your payroll";
  const accountOptions = coa.filter((a) => a.code);
  const bankOptions = coa.filter((a) => String(a.type || "").toLowerCase() === "asset");

  const header = (
    <>
      <Link to="/app/services/forge_integrations" style={{ fontSize: 12, color: MUTED, textDecoration: "none" }} data-tour="argus-payroll-back">{"‹"} {PAYROLL_PAGE.back}</Link>
      {!live && (
        <section style={{ ...card, padding: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>{PAYROLL_PAGE.title}</h1>
          <p style={{ fontSize: 14, color: "#6B7280", margin: "4px 0 0" }}>{PAYROLL_PAGE.intro}</p>
        </section>
      )}
    </>
  );

  if (noStella || (gate.ready && gate.locked(PAYROLL_RUNS_FEATURE) && !o)) {
    return (
      <div style={{ maxWidth: 896, margin: "0 auto", padding: 24, display: "flex", flexDirection: "column", gap: 16 }} data-argus-payroll>
        {header}
        <div style={{ ...card, fontSize: 13, color: INK }}>{PAYROLL_PAGE.noStella}</div>
      </div>
    );
  }

  const accountsCard = o && (
    <div style={card} data-tour="argus-payroll-accounts">
      <div style={{ fontSize: 14, fontWeight: 700 }}>{PAYROLL_PAGE.accountsTitle}</div>
      <div style={{ fontSize: 12, color: MUTED, margin: "2px 0 10px" }}>{PAYROLL_PAGE.accountsSub}</div>
      {SLOT_ORDER.map((slot: AccountSlot) => {
        const pick = o.accounts[slot];
        return (
          <div key={slot} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "5px 0", fontSize: 12 }}>
            <span style={{ color: MUTED }}>{SLOT_LABEL[slot]}</span>
            <select style={sel} value={pick.coa_account_id || ""} disabled={busy || ro}
              onChange={(e) => run(() => stella.put<{ message?: string }>("/ledger/payroll/settings", { [slot]: e.target.value || null }))}>
              {!pick.coa_account_id && <option value="">{`Pick an account (${pick.default_code})`}</option>}
              {accountOptions.map((a) => <option key={a.coa_account_id} value={a.coa_account_id}>{a.code} {a.name}</option>)}
            </select>
          </div>
        );
      })}
    </div>
  );

  const peopleCard = o && people.length > 0 && (
    <div style={card} data-tour="argus-payroll-people">
      <div style={{ fontSize: 14, fontWeight: 700 }}>{PAYROLL_PAGE.peopleTitle}</div>
      <div style={{ fontSize: 12, color: MUTED, margin: "2px 0 10px" }}>{PAYROLL_PAGE.peopleSub}</div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", tableLayout: "fixed" }}>
          <thead><tr>
            <th style={{ textAlign: "left", fontSize: 11, color: MUTED, padding: "6px 4px", borderBottom: `1px solid ${LINE}` }}>{PAYROLL_PAGE.peopleIn(label)}</th>
            <th style={{ textAlign: "left", fontSize: 11, color: MUTED, padding: "6px 4px", borderBottom: `1px solid ${LINE}` }}>{PAYROLL_PAGE.oliverWorker}</th>
          </tr></thead>
          <tbody>
            {people.map((p) => {
              const linked = linkWords(p);
              return (
                <tr key={p.payroll_person_id}>
                  <td style={{ padding: "8px 4px", borderBottom: `1px solid ${LINE}`, fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>{p.display_name}</div>
                    {p.email && <div style={{ fontSize: 11, color: MUTED, overflowWrap: "anywhere" }}>{p.email}</div>}
                  </td>
                  <td style={{ padding: "8px 4px", borderBottom: `1px solid ${LINE}`, fontSize: 12 }}>
                    {linked ? (
                      <span><span style={{ color: OK, fontWeight: 600 }}>{"✓"} {linked.name}</span>{linked.how && <span style={{ fontSize: 11, color: MUTED }}> {linked.how}</span>}</span>
                    ) : ro ? (
                      <span style={{ fontSize: 11, color: MUTED }}>{PAYROLL_PAGE.officeStaff}</span>
                    ) : (
                      <>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <select style={sel} value="" disabled={busy} aria-label={PAYROLL_PAGE.linkToWorker}
                            onChange={(e) => e.target.value && run(() => stella.post<{ message?: string }>(`/ledger/payroll/people/${p.payroll_person_id}/link`, { worker_id: e.target.value }))}>
                            <option value="">{PAYROLL_PAGE.linkToWorker}</option>
                            {workers.map((w) => <option key={w.worker_id} value={w.worker_id}>{w.name}</option>)}
                          </select>
                          <AddToTeam person={p} busy={busy} onAdd={(first, last, email) => run(async () => {
                            // The owner's click: OLIVER's own Team add (seat cap and locations apply), then the link.
                            const w = await oliver.post<{ worker_id: string }>("/workers", { first_name: first, last_name: last, email, type: "employee" });
                            await stella.post(`/ledger/payroll/people/${p.payroll_person_id}/link`, { worker_id: w.worker_id });
                            return { message: `${p.display_name} is on your OLIVER Team and linked.` };
                          })} />
                        </div>
                        <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>{PAYROLL_PAGE.officeStaff}</div>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const reads = readsList(live?.label || "Gusto");

  return (
    <div style={{ maxWidth: 896, margin: "0 auto", padding: 24, display: "flex", flexDirection: "column", gap: 16, color: INK }} data-argus-payroll>
      {header}
      {error && <div style={{ fontSize: 12, color: "#B91C1C" }}>{error}</div>}
      {notice && <div style={{ fontSize: 12, color: INK, background: "#F1F5F9", borderRadius: 6, padding: "8px 10px" }}>{notice}</div>}
      {viewer.consultant && <div data-testid="payroll-consultant-note" style={{ fontSize: 12, color: INK, background: "#F1F5F9", borderRadius: 8, padding: "10px 12px" }}>{viewer.pay_hidden ? PAY_HIDDEN_NOTE : CONSULTANT_READ_ONLY_NOTE}</div>}

      {o && !live && (
        <div style={card} data-tour="argus-payroll-services">
          <div style={{ fontSize: 14, fontWeight: 700 }}>{PAYROLL_PAGE.chooseTitle}</div>
          <div style={{ fontSize: 12, color: MUTED, margin: "2px 0 10px" }}>{PAYROLL_PAGE.chooseSub}</div>
          {gusto && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderTop: `1px solid ${LINE}`, flexWrap: "wrap" }} data-tour="argus-payroll-gusto">
              <div style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 220 }}>
                <span style={logo("#F45D48")}>G</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{gusto.label}</div>
                  <div style={{ fontSize: 12, color: MUTED }}>
                    {gusto.state === "not_set_up" ? (gusto.not_set_up_reason || PAYROLL_PAGE.notSetUpFallback)
                      : connectLocked ? PAYROLL_PAGE.connectNeeds(gate.needs(PAYROLL_CONNECTION_FEATURE)) : PAYROLL_PAGE.gustoSentence}
                  </div>
                </div>
              </div>
              <button type="button" style={btn("primary", gusto.state === "not_set_up" || connectLocked || busy || ro)} disabled={gusto.state === "not_set_up" || connectLocked || busy || ro}
                title={gusto.state === "not_set_up" ? (gusto.not_set_up_reason || PAYROLL_PAGE.notSetUpFallback) : undefined}
                onClick={() => run(() => stella.post<{ message?: string }>("/ledger/payroll/connection/gusto/start", {}))}>
                {PAYROLL_PAGE.connect(gusto.label)}
              </button>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderTop: `1px solid ${LINE}`, flexWrap: "wrap" }} data-tour="argus-payroll-import">
            <div style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 220 }}>
              <span style={logo("#64748B")}>{"⇡"}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{PAYROLL_PAGE.importTitle}</div>
                <div style={{ fontSize: 12, color: MUTED }}>{PAYROLL_PAGE.importSentence}</div>
              </div>
            </div>
            {!ro && <button type="button" style={btn()} onClick={() => setImporting(true)}>{PAYROLL_PAGE.importButton}</button>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderTop: `1px solid ${LINE}`, flexWrap: "wrap" }} data-tour="argus-payroll-others">
            <div style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 220 }}>
              <span style={logo("#CBD5E1", "#334155")}>+</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{PAYROLL_PAGE.othersTitle}</div>
                <div style={{ fontSize: 12, color: MUTED }}>{PAYROLL_PAGE.othersSentence}</div>
              </div>
            </div>
            <select style={sel} value={other} onChange={(e) => setOther(e.target.value)}>
              {o.other_services.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, alignItems: "center" }}>
            {o.other_services.find((s) => s.key === other)?.asked
              ? <span style={{ fontSize: 12, color: OK }}>{PAYROLL_PAGE.told(o.other_services.find((s) => s.key === other)!.label)}</span>
              : !ro && <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => run(() => stella.post<{ message?: string }>("/ledger/payroll/interest", { service: other }))}>{PAYROLL_PAGE.tellUs}</button>}
          </div>
        </div>
      )}

      {o && live && (
        <div style={card} data-tour="argus-payroll-connected">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{PAYROLL_PAGE.connectedTitle(live.label)}</div>
              <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{PAYROLL_PAGE.connectedSub(live.label)}</div>
            </div>
            <span style={{ alignSelf: "flex-start", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: live.state === "connected" ? "#ECFDF5" : "#FFFBEB", color: live.state === "connected" ? OK : WARN }}>
              {live.state === "connected" ? PAYROLL_PAGE.connectedPill : PAYROLL_PAGE.reconnectPill}
            </span>
          </div>
          {live.state === "needs_reconnect" && (
            <div style={{ marginTop: 10, fontSize: 12, color: "#92400E", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px" }}>
              {reconnectWords(live)}{" "}
              <button type="button" style={btn("primary", busy)} disabled={busy} onClick={() => run(() => stella.post<{ message?: string }>("/ledger/payroll/connection/gusto/start", {}))}>{PAYROLL_PAGE.reconnect(live.label)}</button>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 14, flexWrap: "wrap", marginTop: 12 }}>
            <div style={{ flex: 1, minWidth: 220, fontSize: 12 }}>
              {[
                [PAYROLL_PAGE.companyLabel(live.label), live.company_name || ""],
                [PAYROLL_PAGE.runsRead, PAYROLL_PAGE.runsReadWords(o.totals.runs_this_year)],
                [PAYROLL_PAGE.lastChecked, checkedWords(live.last_sync_at)],
              ].map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}><span style={{ color: MUTED }}>{k}</span><b>{v}</b></div>)}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
                <span style={{ color: MUTED }}>{PAYROLL_PAGE.paidFrom}</span>
                <select style={sel} value={o.bank?.coa_account_id || ""} disabled={busy || ro}
                  onChange={(e) => run(() => stella.put<{ message?: string }>("/ledger/payroll/settings", { bank: e.target.value || null }))}>
                  <option value="">Cash: Operating (1000)</option>
                  {bankOptions.map((a) => <option key={a.coa_account_id} value={a.coa_account_id}>{a.code} {a.name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => run(() => stella.post<{ message?: string }>("/ledger/payroll/connection/gusto/check", {}))}>{PAYROLL_PAGE.checkNow}</button>
              <button type="button" style={btn("ghost", busy)} disabled={busy} onClick={() => run(() => stella.post<{ message?: string }>("/ledger/payroll/connection/gusto/disconnect", {}))}>{PAYROLL_PAGE.disconnect}</button>
            </div>
          </div>
        </div>
      )}

      {o && (live || hasRuns) && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
          {accountsCard}
          {peopleCard}
        </div>
      )}

      {o && live && (
        <div style={card} data-tour="argus-payroll-reads">
          <button type="button" onClick={() => setShowReads(!showReads)} style={{ background: "none", border: 0, padding: 0, fontSize: 12, fontWeight: 600, color: INK, cursor: "pointer", textDecoration: "underline" }}>
            {showReads ? PAYROLL_PAGE.hideReads : PAYROLL_PAGE.showReads}
          </button>
          {showReads && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12, marginTop: 8 }}>
              <div><div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{PAYROLL_PAGE.readFrom(live.label)}</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: MUTED, lineHeight: 1.6 }}>{reads.reads.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{PAYROLL_PAGE.neverRead}</div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: MUTED, lineHeight: 1.6 }}>{reads.never.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          )}
        </div>
      )}

      {o && hasRuns && <div style={{ fontSize: 12 }}><Link to={PAYROLL_RUNS_ROUTE} style={{ color: "#C2367F", textDecoration: "underline" }} data-tour="argus-payroll-runs-link">STELLA {"›"} Payroll {"›"} Payroll runs</Link></div>}
      {importing && <PayrollImportModal onClose={() => setImporting(false)} onImported={(m) => { setNotice(m); void load(); }} />}
    </div>
  );
}

/** "Add to OLIVER Team": a click that asks first, never automatic (question 11). */
function AddToTeam({ person, busy, onAdd }: { person: PayrollPerson; busy: boolean; onAdd: (first: string, last: string, email: string) => void }) {
  const [open, setOpen] = useState(false);
  const parts = person.display_name.includes(",")
    ? person.display_name.split(",").map((x) => x.trim()).reverse()
    : [person.display_name.split(" ").slice(0, -1).join(" ") || person.display_name, person.display_name.split(" ").slice(-1)[0]];
  const [first, setFirst] = useState(parts[0] || "");
  const [last, setLast] = useState(parts[1] || "");
  const [email, setEmail] = useState(person.email || "");
  if (!open) return <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => setOpen(true)}>{PAYROLL_PAGE.addToTeam}</button>;
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", background: "#F8FAFC", padding: 8, borderRadius: 6 }}>
      <input value={first} onChange={(e) => setFirst(e.target.value)} placeholder="First name" style={{ ...sel, width: 110 }} />
      <input value={last} onChange={(e) => setLast(e.target.value)} placeholder="Last name" style={{ ...sel, width: 110 }} />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work email" style={{ ...sel, width: 180 }} />
      <button type="button" style={btn("primary", busy || !first || !last || !email)} disabled={busy || !first || !last || !email} onClick={() => { setOpen(false); onAdd(first.trim(), last.trim(), email.trim()); }}>Add as an employee</button>
      <button type="button" style={btn("ghost")} onClick={() => setOpen(false)}>Cancel</button>
    </div>
  );
}

export default ArgusPayrollPage;
