// StellaPayrollPeoplePage - Ledger & Reporting > Payroll > People (/app/services/stella_payroll_runs?view=people).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html (approved 7 Dec 2026): screen 5 (People: everyone on
// OLIVER > Team > Workers with Check's status words) and screen 15 (a person's record window: Pay stubs, Tax forms,
// Payroll details). Payroll details collects what Check must have and OLIVER workers lack: date of birth and
// start date (employees), and the home or mailing address (the same address as Team > the person).
// IDA never stores Social Security or bank numbers: each person enters those in Check's own setup (screen 6).
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { stellaPayrollChanged } from "../../../hooks/useStellaPayroll";
import { StellaShell } from "../StellaShell";
import { IadmModal } from "../../../components/IadmModal";
import {
  PAYROLL_WORDS as W, splitPeople, personLine, statusTone, type PayrollPerson, type PersonDetails,
} from "../../../lib/stellaPayroll";
import { P, card, h3, faint, btn, pill, Notice, PayrollFooter, GetPayrollHelp, CheckComponentFrame } from "./PayrollParts";

interface PeopleData { viewer: { can_write: boolean; pay_hidden: boolean }; people: PayrollPerson[]; needs_reminder: number }
interface PersonData { viewer: { can_write: boolean }; person: PayrollPerson; details: PersonDetails | null; pay_stubs: unknown[] | null; tax_forms: unknown[] | null; provider_note: string | null }

export function StellaPayrollPeoplePage() {
  const { get, post, ready } = useStellaApi();
  const [params, setParams] = useSearchParams();
  const open = params.get("person");
  const [data, setData] = useState<PeopleData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(null);
  const [help, setHelp] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<PeopleData>("/ledger/payroll/stella/people")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const remind = async () => {
    setNotice(null);
    try { await post("/ledger/payroll/stella/people/reminders", {}); }
    catch (e) { setNotice({ tone: "stella", text: apiErrorMessage(e) }); }
  };
  const lists = splitPeople(data?.people || []);
  const canWrite = !!data?.viewer.can_write;

  return (
    <StellaShell title={W.peopleTitle} subtitle={W.peopleSub} error={error} loading={!data && !error}
      actions={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {canWrite && data && data.needs_reminder > 0 && <button type="button" style={btn()} onClick={remind} data-tour="payroll-people-remind">{W.sendReminders(data.needs_reminder)}</button>}
          <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
        </div>
      )}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-people">
          {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
          {data.people.length === 0 && <div style={{ ...card, fontSize: 12 }}>Nobody on your team yet. <Link to="/app/services/oliver_workers" style={{ color: P.stella }}>Add people on OLIVER &gt; Team &gt; Workers</Link>.</div>}
          {([["employee", W.employees, lists.employees], ["contractor", W.contractors, lists.contractors]] as const).map(([k, title, list]) => list.length > 0 && (
            <div key={k} style={card} data-tour={`payroll-people-${k}s`}>
              <div style={{ ...h3, display: "flex", justifyContent: "space-between" }}><span>{title}</span><span style={faint}>Payroll</span></div>
              {list.map((p) => (
                <button key={p.worker_id} type="button" onClick={() => setParams({ view: "people", person: p.worker_id })} data-person={p.worker_id}
                  style={{ display: "flex", width: "100%", textAlign: "left", gap: 10, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", background: "#fff", border: 0, borderTop: `1px solid ${P.line}`, padding: "9px 0", cursor: "pointer" }}>
                  <span style={{ minWidth: 0, flex: "1 1 220px" }}>
                    <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: P.ink }}>{p.name}</span>
                    <span style={{ display: "block", fontSize: 11, color: P.muted }}>{personLine(p)}</span>
                  </span>
                  <span style={pill(statusTone(p.status))}>{p.words}</span>
                </button>
              ))}
            </div>
          ))}
          <div style={faint}>{W.peopleFoot}</div>
          <div style={faint}>{W.neverStored}</div>
          <PayrollFooter />
        </div>
      )}
      {open && <PersonWindow workerId={open} onClose={() => setParams({ view: "people" })} onSaved={() => { void load(); stellaPayrollChanged(); }} />}
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 32, width: "100%", boxSizing: "border-box" };
const label: CSSProperties = { fontSize: 11, color: P.muted, fontWeight: 600 };

/** Screen 15: the person's record window with three tabs. */
function PersonWindow({ workerId, onClose, onSaved }: { workerId: string; onClose: () => void; onSaved: () => void }) {
  const { get, put, ready } = useStellaApi();
  const [data, setData] = useState<PersonData | null>(null);
  const [tab, setTab] = useState<(typeof W.personTabs)[number]>("Pay stubs");
  const [form, setForm] = useState<Partial<PersonDetails>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await get<PersonData>(`/ledger/payroll/stella/people/${encodeURIComponent(workerId)}`);
      setData(d);
      if (d.details) setForm(d.details);
      if (d.person.status === "blocked") setTab("Payroll details");
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
  }, [get, workerId]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const save = async () => {
    setBusy(true); setNote(null);
    try {
      const body: Record<string, unknown> = {
        home_address_line1: form.home_address_line1 ?? "", home_city: form.home_city ?? "", home_state: form.home_state ?? "", home_postal_code: form.home_postal_code ?? "",
      };
      if (data?.person.type === "employee") { body.birth_date = form.birth_date || null; body.start_date = form.start_date || null; }
      await put(`/ledger/payroll/stella/people/${encodeURIComponent(workerId)}`, body);
      setNote({ tone: "ok", text: "Saved. Payroll details are kept for Check and never shown in a list." });
      await load(); onSaved();
    } catch (e) { setNote({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };

  const p = data?.person;
  const employee = p?.type === "employee";
  return (
    <IadmModal open onClose={onClose} product="stella" size="lg" eyebrow="PEOPLE" title={p?.name || "Person"}
      subtitle={p ? `${employee ? "Employee (W-2)" : "Contractor (1099)"} · ${personLine({ ...p, status: "blocked", needs_words: null })} · ${p.words}` : undefined}
      footer={tab === "Payroll details" && data?.details ? (
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" style={btn("primary", busy)} disabled={busy} onClick={save} data-tour="payroll-person-save">Save</button>
          <button type="button" style={btn()} onClick={onClose}>Close</button>
        </div>
      ) : <button type="button" style={btn()} onClick={onClose}>Close</button>}>
      <div style={{ padding: "12px 20px 16px", display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-person-window">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {W.personTabs.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} data-tour={`payroll-person-tab-${t.toLowerCase().replace(/ /g, "-")}`}
              style={{ fontSize: 12, padding: "5px 12px", borderRadius: 999, cursor: "pointer", border: `1px solid ${tab === t ? P.stella : P.petal}`, background: tab === t ? P.stella : "#fff", color: tab === t ? "#fff" : P.ink }}>{t}</button>
          ))}
        </div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
        {p && tab === "Pay stubs" && (
          <CheckComponentFrame name={employee ? "Employee Paystubs" : "Contractor Paystubs"} note={data?.provider_note || undefined}>
            <div style={faint}>{p.first_name} gets their own copy each payday, by text and email to "Your pay".</div>
          </CheckComponentFrame>
        )}
        {p && tab === "Tax forms" && (
          <CheckComponentFrame name="Employee Tax Documents" note={data?.provider_note || undefined}>
            <div style={faint}>{employee ? "W-2 each January." : "1099-NEC each January, filed by Check."}</div>
          </CheckComponentFrame>
        )}
        {p && tab === "Payroll details" && (
          data?.details ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-person-details">
              {p.status === "blocked" && <Notice tone="bad">{p.name} can't be paid yet: {p.needs_words?.replace(/^needs /, "")} needed.</Notice>}
              {employee && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,180px),1fr))", gap: 8 }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Date of birth</span>
                    <input type="date" style={input} value={form.birth_date || ""} onChange={(e) => setForm((f) => ({ ...f, birth_date: e.target.value }))} data-tour="payroll-person-birth" /></label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}><span style={label}>Start date</span>
                    <input type="date" style={input} value={form.start_date || ""} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} data-tour="payroll-person-start" /></label>
                </div>
              )}
              <div style={label}>{employee ? "Home address" : "Mailing address"}</div>
              <input aria-label="Street address" placeholder="Street address" style={input} value={form.home_address_line1 || ""} onChange={(e) => setForm((f) => ({ ...f, home_address_line1: e.target.value }))} data-tour="payroll-person-street" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,120px),1fr))", gap: 8 }}>
                <input aria-label="City" placeholder="City" style={input} value={form.home_city || ""} onChange={(e) => setForm((f) => ({ ...f, home_city: e.target.value }))} />
                <input aria-label="State" placeholder="State" style={input} value={form.home_state || ""} onChange={(e) => setForm((f) => ({ ...f, home_state: e.target.value }))} />
                <input aria-label="ZIP" placeholder="ZIP" inputMode="numeric" style={input} value={form.home_postal_code || ""} onChange={(e) => setForm((f) => ({ ...f, home_postal_code: e.target.value }))} />
              </div>
              <div style={faint}>The address is the same one on Team &gt; {p.first_name} (Home address). {employee ? "Date of birth and start date are kept for Check only, never shown in a list." : ""}</div>
              <div style={faint}>{W.neverStored} {p.first_name} enters their Social Security number, {employee ? "W-4" : "W-9"} and bank in Check's own setup.</div>
            </div>
          ) : <div style={faint}>Only the owner and admins can see and change payroll details.</div>
        )}
      </div>
    </IadmModal>
  );
}

export default StellaPayrollPeoplePage;
