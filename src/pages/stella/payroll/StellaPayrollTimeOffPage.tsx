// StellaPayrollTimeOffPage - Ledger & Reporting > Payroll > Time off (/app/services/stella_payroll_runs?view=time_off).
//
// STELLA Payroll paid time off, mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 1 (approved by Brandon 7 Dec 2026
// with the recommended answer on all 5 cards, D17), built row for row:
//   screen 1.1  Time off: the business's rules in one place (tabs Rules | Paid holidays | Balances | Requests)
//   screen 1.2  Add or change a rule (the window: four ways to earn, cap, carry-over, new-hire wait, final-pay switch)
//   screen 1.3  Paid holidays (ticked list from the US federal holidays with observed dates; Add a day)
//   screen 1.4  Everyone's balances (earned, used, left; Adjust a balance with a reason; the person's history)
// Decision 3: while no rule is saved the Rules tab offers the suggested set; nothing counts until it is saved.
// Requests are answered on OLIVER > Team > Time off requests (decision 2); this tab lists them read-only.
// The data and words are oliver-api routes/payrollTimeOff.js.
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { StellaShell } from "../StellaShell";
import { IadmModal } from "../../../components/IadmModal";
import { P, card, h3, faint, btn, pill, Notice, PayrollFooter, GetPayrollHelp } from "./PayrollParts";
import {
  TIME_OFF_API as API, TIME_OFF_TABS, TIME_OFF_WORDS as W, METHOD_CHOICES, WHO_CHOICES, timeOffTabFrom, ruleForm, ruleBody, whoCount,
  type TimeOffData, type TimeOffRule, type RuleForm, type HolidayDay, type PersonHistory, type TimeOffTab,
} from "../../../lib/stellaPayrollTimeOff";

const input: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", background: "#fff", fontSize: 13, minHeight: 34, boxSizing: "border-box" };
const label: CSSProperties = { fontSize: 11, color: P.muted, fontWeight: 600 };
const row: CSSProperties = { display: "flex", gap: 10, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", borderTop: `1px solid ${P.line}`, padding: "10px 0" };

export function StellaPayrollTimeOffPage() {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const [params, setParams] = useSearchParams();
  const tab = timeOffTabFrom(params.get("tab"));
  const [year, setYear] = useState<number | null>(null);
  const [data, setData] = useState<TimeOffData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(null);
  const [help, setHelp] = useState(false);
  const [editing, setEditing] = useState<TimeOffRule | "new" | null>(null);
  const [blank, setBlank] = useState(false);
  const [person, setPerson] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState<string | "pick" | null>(null);
  const [addingDay, setAddingDay] = useState(false);

  const load = useCallback(async (y: number | null = year) => {
    setError(null);
    try { setData(await get<TimeOffData>(`${API.page}${y ? `?year=${y}` : ""}`)); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get, year]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const go = (t: TimeOffTab) => { setNotice(null); setParams({ view: "time_off", tab: t }); };
  const saved = (r: { data: TimeOffData; message: string | null }) => { if (r.data) setData(r.data); setNotice({ tone: "ok", text: r.message || "Saved." }); };
  const canWrite = !!data?.viewer.can_write;

  return (
    <StellaShell title={W.title} subtitle={W.sub} error={error} loading={!data && !error}
      actions={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {canWrite && tab === "rules" && !data?.suggested && <button type="button" style={btn("primary")} onClick={() => setEditing("new")} data-tour="time-off-add-rule">{W.addRule}</button>}
          {canWrite && tab === "rules" && data?.suggested && blank && <button type="button" style={btn("primary")} onClick={() => setEditing("new")} data-tour="time-off-add-rule">{W.addRule}</button>}
          {tab === "holidays" && <span style={{ ...faint, alignSelf: "center" }} data-holidays-title>{W.holidaysTitle(data?.holidays.year || new Date().getFullYear())}</span>}
          {canWrite && tab === "holidays" && <button type="button" style={btn("primary")} onClick={() => setAddingDay(true)} data-tour="time-off-add-day">{W.addDay}</button>}
          <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">Get payroll help</button>
        </div>
      )}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="time-off-page">
          <div role="tablist" aria-label="Time off" style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: `1px solid ${P.line}` }} data-tour="time-off-tabs">
            {TIME_OFF_TABS.map((t) => (
              <button key={t.key} role="tab" type="button" aria-selected={tab === t.key} onClick={() => go(t.key)} data-time-off-tab={t.key}
                style={{ border: 0, background: "transparent", padding: "8px 12px", fontSize: 13, fontWeight: tab === t.key ? 700 : 500, cursor: "pointer",
                  color: tab === t.key ? P.stella : P.muted, borderBottom: `2px solid ${tab === t.key ? P.stella : "transparent"}`, marginBottom: -1 }}>
                {t.label}{t.key === "requests" && data.requests.waiting > 0 ? ` (${data.requests.waiting})` : ""}
              </button>
            ))}
          </div>
          {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
          {tab === "rules" && <RulesTab data={data} canWrite={canWrite} blank={blank} onBlank={() => setBlank(true)} onEdit={setEditing}
            onSaveSuggested={async () => {
              try { saved(await send<TimeOffData>("POST", API.suggested, {})); setBlank(false); }
              catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); }
            }} />}
          {tab === "holidays" && <HolidaysTab data={data} canWrite={canWrite} adding={addingDay} setAdding={setAddingDay}
            onYear={(y) => { setYear(y); void load(y); }}
            onSave={async (body) => {
              try { saved(await send<TimeOffData>("PUT", API.holidays, body)); }
              catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); }
            }} />}
          {tab === "balances" && <BalancesTab data={data} canWrite={canWrite} onOpen={setPerson} onAdjust={() => setAdjusting("pick")} />}
          {tab === "requests" && <RequestsTab data={data} />}
          <PayrollFooter />
        </div>
      )}
      {editing && data && (
        <RuleWindow rule={editing === "new" ? null : editing} staffWho={data.rules[0]?.words?.who_words || data.suggested?.rules[0]?.words?.who_words || ""} onClose={() => setEditing(null)}
          onSave={async (body, id) => {
            const r = await send<TimeOffData>(id ? "PUT" : "POST", id ? API.rule(id) : API.rules, body);
            saved(r); setEditing(null); setBlank(false);
          }} />
      )}
      {person && <PersonWindow workerId={person} canWrite={canWrite} onClose={() => setPerson(null)} onAdjust={() => { setAdjusting(person); setPerson(null); }} />}
      {adjusting && data && (
        <AdjustWindow data={data} workerId={adjusting === "pick" ? null : adjusting} onClose={() => setAdjusting(null)}
          onSave={async (wid, body) => { const r = await send<TimeOffData>("POST", API.adjust(wid), body); if (r.data && (r.data as TimeOffData).balances) setData(r.data); setNotice({ tone: "ok", text: r.message || "Saved." }); setAdjusting(null); }} />
      )}
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

// ── screen 1.1: Rules ───────────────────────────────────────────────────────────────────────────────────────────
function RulesTab({ data, canWrite, blank, onBlank, onEdit, onSaveSuggested }: {
  data: TimeOffData; canWrite: boolean; blank: boolean; onBlank: () => void; onEdit: (r: TimeOffRule) => void; onSaveSuggested: () => void;
}) {
  const s = data.suggested;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {s && !blank && (
        <div style={{ ...card, borderStyle: "dashed", borderColor: P.stella }} data-tour="time-off-suggested">
          <div style={h3}>{s.title}</div>
          <div style={{ fontSize: 12, color: P.ink, marginBottom: 6 }}>{s.words}</div>
          {s.rules.map((r) => <RuleRow key={r.name} r={r} />)}
          {canWrite && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button type="button" style={btn("primary")} onClick={onSaveSuggested} data-tour="time-off-save-suggested">{s.save_label}</button>
              <button type="button" style={btn()} onClick={onBlank} data-tour="time-off-start-blank">{s.blank_label}</button>
            </div>
          )}
        </div>
      )}
      {(!s || blank) && (
        <div style={card} data-tour="time-off-rules">
          <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8 }}><span>{W.rulesHeading}</span><span style={faint}>{W.whoCol}</span></div>
          {data.rules.length === 0 && <div style={{ fontSize: 12, color: P.muted, padding: "8px 0" }}>No rules yet. Press Add a rule.</div>}
          {data.rules.map((r) => <RuleRow key={r.rule_id} r={r} onChange={canWrite ? () => onEdit(r) : undefined} />)}
        </div>
      )}
      <div style={{ ...faint, background: P.tint, borderRadius: 8, padding: "8px 10px", color: P.stellaInk }} data-time-off-iowa>{data.iowa_words}</div>
    </div>
  );
}
function RuleRow({ r, onChange }: { r: TimeOffRule; onChange?: () => void }) {
  return (
    <div style={row} data-time-off-rule={r.name}>
      <span style={{ minWidth: 0, flex: "1 1 260px" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: P.ink }}>{r.name}</span>
        <span style={{ display: "block", fontSize: 12, color: P.ink }}>{r.words?.who_line}</span>
        <span style={{ display: "block", fontSize: 11, color: P.muted }}>{r.words?.detail}</span>
      </span>
      {onChange && <button type="button" style={btn()} onClick={onChange} data-tour="time-off-change-rule">{W.changeRule}</button>}
    </div>
  );
}

// ── screen 1.2: Add or change a rule ────────────────────────────────────────────────────────────────────────────
function RuleWindow({ rule, staffWho, onClose, onSave }: { rule: TimeOffRule | null; staffWho: string; onClose: () => void; onSave: (body: ReturnType<typeof ruleBody>, id: string | null) => Promise<void> }) {
  const [f, setF] = useState<RuleForm>(() => ruleForm(rule || { name: "", applies_to: "everyone", method: "per_hour_worked", earn_hours: 1, per_hours: 30, cap_hours: 80, carry_over_hours: 40, wait_days: 90, payout_on_final_pay: false }));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = <K extends keyof RuleForm>(k: K, v: RuleForm[K]) => setF((x) => ({ ...x, [k]: v }));
  const count = whoCount(staffWho);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await onSave(ruleBody(f), rule?.rule_id || null); } catch (e) { setErr(apiErrorMessage(e)); } finally { setBusy(false); }
  };
  const unlimited = f.method === "unlimited";
  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL · TIME OFF" title={rule ? `Change ${rule.name}` : W.addRule}
      subtitle={rule ? "A change takes effect on the next payroll and never takes away hours someone already earned." : W.addRuleSub}
      footer={(
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" style={btn()} onClick={onClose} data-tour="time-off-rule-cancel">{W.cancel}</button>
          <button type="button" style={btn("primary", busy)} disabled={busy} onClick={save} data-tour="time-off-rule-save">{W.saveRule}</button>
        </div>
      )}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "14px 18px" }} data-tour="time-off-rule-window">
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.name}</span>
          <input style={input} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Vacation" data-tour="time-off-rule-name" /></label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.whoFor}</span>
            <select style={input} value={f.applies_to} onChange={(e) => set("applies_to", e.target.value as RuleForm["applies_to"])} data-tour="time-off-rule-who">
              {WHO_CHOICES.map((w) => <option key={w.key} value={w.key}>{w.label}{w.key === "everyone" && count ? ` (${count} people)` : ""}</option>)}
            </select></label>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.paidAs}</span><span style={{ ...input, display: "flex", alignItems: "center", background: "#F8FAFC" }}>{W.paidAsRegular}</span></div>
        </div>
        <div role="radiogroup" aria-label={W.howEarned} style={{ display: "flex", flexDirection: "column", gap: 6 }} data-tour="time-off-rule-method">
          <span style={label}>{W.howEarned}</span>
          {METHOD_CHOICES.map((m) => (
            <label key={m.key} style={{ display: "flex", gap: 8, alignItems: "flex-start", border: `1px solid ${f.method === m.key ? P.stella : P.line}`, borderRadius: 8, padding: "8px 10px", cursor: "pointer" }} data-time-off-method={m.key}>
              <input type="radio" name="time-off-method" checked={f.method === m.key} onChange={() => set("method", m.key)} style={{ marginTop: 3 }} />
              <span style={{ fontSize: 12, color: P.ink, flex: 1, minWidth: 0 }}>
                <b style={{ display: "block" }}>{m.title}</b>
                {m.key === "per_hour_worked" ? (
                  <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 2 }}>
                    <input aria-label="Hours earned" style={{ ...input, width: 64 }} inputMode="decimal" value={f.earn_hours} onChange={(e) => set("earn_hours", e.target.value)} disabled={f.method !== m.key} />
                    {m.words}
                    <input aria-label="For every hours worked" style={{ ...input, width: 64 }} inputMode="decimal" value={f.per_hours} onChange={(e) => set("per_hours", e.target.value)} disabled={f.method !== m.key} />
                    {m.tail}
                  </span>
                ) : m.key === "per_payroll" ? (
                  <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 2 }}>{m.words}
                    {f.method === m.key && <><input aria-label="Hours each payday" style={{ ...input, width: 64 }} inputMode="decimal" value={f.earn_hours} onChange={(e) => set("earn_hours", e.target.value)} /> hr</>}</span>
                ) : m.key === "yearly" ? (
                  <span style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 2 }}>{m.words}
                    {f.method === m.key && <><input aria-label="Hours each year" style={{ ...input, width: 64 }} inputMode="decimal" value={f.earn_hours} onChange={(e) => set("earn_hours", e.target.value)} /> hr
                      <select aria-label="When" style={input} value={f.yearly_on} onChange={(e) => set("yearly_on", e.target.value as RuleForm["yearly_on"])}><option value="jan1">on 1 Jan</option><option value="start_date">on each person's start date</option></select></>}</span>
                ) : <span style={{ display: "block", color: P.muted }}>{m.words}</span>}
              </span>
            </label>
          ))}
        </div>
        {!unlimited && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.cap}</span>
              <span style={{ display: "flex", gap: 6, alignItems: "center" }}><input style={{ ...input, width: 80 }} inputMode="decimal" value={f.cap_hours} onChange={(e) => set("cap_hours", e.target.value)} data-tour="time-off-rule-cap" /> hr</span>
              <span style={faint}>{W.capHint}</span></label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.carry}</span>
              <span style={{ display: "flex", gap: 6, alignItems: "center" }}><input style={{ ...input, width: 80 }} inputMode="decimal" value={f.carry_over_hours} onChange={(e) => set("carry_over_hours", e.target.value)} data-tour="time-off-rule-carry" /> hr</span>
              <span style={faint}>{W.carryHint}</span></label>
          </div>
        )}
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.wait}</span>
          <span style={{ display: "flex", gap: 6, alignItems: "center" }}><input style={{ ...input, width: 80 }} inputMode="numeric" value={f.wait_days} onChange={(e) => set("wait_days", e.target.value)} data-tour="time-off-rule-wait" /> days</span></label>
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: P.ink, background: P.tint, borderRadius: 8, padding: "8px 10px" }} data-tour="time-off-rule-payout">
          <input type="checkbox" checked={f.payout_on_final_pay} onChange={(e) => set("payout_on_final_pay", e.target.checked)} style={{ marginTop: 2 }} />
          <span>{W.payout}</span>
        </label>
        {err && <Notice tone="bad">{err}</Notice>}
      </div>
    </IadmModal>
  );
}

// ── screen 1.3: Paid holidays ───────────────────────────────────────────────────────────────────────────────────
function HolidaysTab({ data, canWrite, adding, setAdding, onYear, onSave }: { data: TimeOffData; canWrite: boolean; adding: boolean; setAdding: (v: boolean) => void; onYear: (y: number) => void; onSave: (body: unknown) => Promise<void> }) {
  const h = data.holidays;
  const [days, setDays] = useState<HolidayDay[]>(h.days);
  const [waitH, setWaitH] = useState(String(h.settings.holiday_wait_hourly_days));
  const [waitS, setWaitS] = useState(String(h.settings.holiday_wait_salaried_days));
  const [newName, setNewName] = useState(""); const [newDate, setNewDate] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDays(h.days); setWaitH(String(h.settings.holiday_wait_hourly_days)); setWaitS(String(h.settings.holiday_wait_salaried_days)); }, [h]);
  const paid = days.filter((d) => d.paid);
  const dirty = useMemo(() => JSON.stringify(days.map((d) => [d.key, d.paid])) !== JSON.stringify(h.days.map((d) => [d.key, d.paid])) || waitH !== String(h.settings.holiday_wait_hourly_days) || waitS !== String(h.settings.holiday_wait_salaried_days), [days, h, waitH, waitS]);
  const save = async () => { setBusy(true); try { await onSave({ year: h.year, days: days.map((d) => ({ key: d.key, name: d.name, date: d.date, paid: d.paid })), holiday_wait_hourly_days: waitH, holiday_wait_salaried_days: waitS }); } finally { setBusy(false); } };
  const thisYear = Number(data.today.slice(0, 4));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={card} data-tour="time-off-holidays">
        <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <span data-holidays-heading>{`${h.year} · ${paid.length} paid day${paid.length === 1 ? "" : "s"}`}</span>
          <span style={{ display: "flex", gap: 4 }}>
            {[thisYear, thisYear + 1].map((y) => <button key={y} type="button" style={{ ...btn(y === h.year ? "primary" : "plain"), padding: "4px 10px" }} onClick={() => onYear(y)} data-holiday-year={y}>{y}</button>)}
          </span>
        </div>
        {h.note && <div style={{ ...faint, marginBottom: 6 }} data-holidays-note>{h.note}</div>}
        {days.map((d) => (
          <label key={d.key} style={{ ...row, alignItems: "center", cursor: canWrite ? "pointer" : "default" }} data-holiday={d.key}>
            <span style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0, flex: "1 1 220px" }}>
              <input type="checkbox" checked={d.paid} disabled={!canWrite} onChange={(e) => setDays((xs) => xs.map((x) => (x.key === d.key ? { ...x, paid: e.target.checked } : x)))} />
              <span style={{ fontSize: 13, fontWeight: d.paid ? 700 : 500, color: d.paid ? P.ink : P.muted }}>{d.name}</span>
            </span>
            <span style={{ fontSize: 12, color: d.paid ? P.ink : P.muted }}>{d.when}{d.paid ? "" : ` · ${W.notPaid}`}</span>
          </label>
        ))}
        {canWrite && (adding ? (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "flex-end", borderTop: `1px solid ${P.line}`, paddingTop: 10 }} data-tour="time-off-add-day-form">
            <label style={{ display: "flex", flexDirection: "column", gap: 4, flex: "1 1 160px" }}><span style={label}>Name</span><input style={input} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Day after Thanksgiving" /></label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>Date</span><input type="date" style={input} value={newDate} min={`${h.year}-01-01`} max={`${h.year}-12-31`} onChange={(e) => setNewDate(e.target.value)} /></label>
            <button type="button" style={btn()} disabled={!newName.trim() || !newDate} onClick={() => {
              const when = new Date(`${newDate}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
              setDays((xs) => [...xs, { key: `custom-${newDate}-${xs.length}`, name: newName.trim(), date: newDate, observed: false, paid: true, custom: true, when }].sort((a, b) => (a.date < b.date ? -1 : 1)));
              setAdding(false); setNewName(""); setNewDate("");
            }}>Add</button>
            <button type="button" style={btn("ghost")} onClick={() => setAdding(false)}>{W.cancel}</button>
          </div>
        ) : null)}
      </div>
      <div style={{ ...card, display: "flex", flexDirection: "column", gap: 8 }} data-tour="time-off-holiday-who">
        <div style={{ fontSize: 12, color: P.ink }} data-holidays-who>{h.who_words}</div>
        {canWrite && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>Hourly crew after <input style={{ ...input, width: 64 }} inputMode="numeric" value={waitH} onChange={(e) => setWaitH(e.target.value)} /> days</label>
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12 }}>Salaried after <input style={{ ...input, width: 64 }} inputMode="numeric" value={waitS} onChange={(e) => setWaitS(e.target.value)} /> days</label>
          </div>
        )}
        <div style={faint}>Each ticked day adds holiday pay to that week's payroll ({h.settings.holiday_hours} hr, or the person's usual day) and shows on the OLIVER schedule. Someone who works a paid holiday gets their hours plus the holiday pay.</div>
      </div>
      {canWrite && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="button" style={btn("primary", busy || (!dirty && h.counts))} disabled={busy || (!dirty && h.counts)} onClick={save} data-tour="time-off-save-holidays">{W.saveHolidays}</button>
        </div>
      )}
    </div>
  );
}

// ── screen 1.4: Balances ────────────────────────────────────────────────────────────────────────────────────────
function BalancesTab({ data, canWrite, onOpen, onAdjust }: { data: TimeOffData; canWrite: boolean; onOpen: (id: string) => void; onAdjust: () => void }) {
  const b = data.balances;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={card} data-tour="time-off-balances">
        <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <span data-balances-heading>{b.heading}</span>
          <span style={faint}>{W.balancesPerson} · {b.columns.join(" · ")} left</span>
        </div>
        {b.people.length === 0 && <div style={{ fontSize: 12, color: P.muted }}>Nobody on your team yet.</div>}
        {b.people.map((p) => (
          <button key={p.worker_id} type="button" onClick={() => onOpen(p.worker_id)} data-balance-person={p.name}
            style={{ ...row, width: "100%", textAlign: "left", background: "#fff", border: 0, borderTop: `1px solid ${P.line}`, cursor: "pointer" }}>
            <span style={{ minWidth: 0, flex: "1 1 220px" }}>
              <span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, fontWeight: 700, color: P.ink }}>{p.name}{p.tags.map((t) => <span key={t} style={pill(t === "new" ? "warn" : "plain")}>{t}</span>)}</span>
              <span style={{ display: "block", fontSize: 11, color: P.muted }}>{p.sub}</span>
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: P.ink, fontVariantNumeric: "tabular-nums" }}>{p.line}</span>
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ ...faint, flex: "1 1 260px" }}>{b.adjust_words}</span>
        {canWrite && <button type="button" style={btn()} onClick={onAdjust} data-tour="time-off-adjust">{b.adjust_label}</button>}
      </div>
    </div>
  );
}

function PersonWindow({ workerId, canWrite, onClose, onAdjust }: { workerId: string; canWrite: boolean; onClose: () => void; onAdjust: () => void }) {
  const { get, ready } = useStellaApi();
  const [d, setD] = useState<PersonHistory | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (ready) get<PersonHistory>(API.person(workerId)).then(setD, (e) => setErr(apiErrorMessage(e))); }, [ready, get, workerId]);
  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL · TIME OFF" title={d?.person.name || "Balances"} subtitle={d?.row.line}
      footer={<div style={{ display: "flex", gap: 8 }}><button type="button" style={btn()} onClick={onClose}>{W.close}</button>{canWrite && <button type="button" style={btn("primary")} onClick={onAdjust} data-tour="time-off-person-adjust">{W.adjust}</button>}</div>}>
      <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }} data-tour="time-off-person">
        {err && <Notice tone="bad">{err}</Notice>}
        {d && <div style={{ fontSize: 12, color: P.ink }}>{d.row.sub}</div>}
        {d && (
          <div style={card}>
            <div style={h3}>{W.history}</div>
            {d.history.length === 0 && <div style={faint}>Nothing yet.</div>}
            {d.history.map((x) => (
              <div key={x.entry_id} style={{ ...row, padding: "6px 0" }} data-history-kind={x.kind}>
                <span style={{ minWidth: 0, flex: "1 1 200px", fontSize: 12 }}><b>{x.kind_words}</b> · {x.rule}<span style={{ display: "block", ...faint }}>{new Date(`${x.date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace(",", "")}{x.reason ? ` · ${x.reason}` : ""}{x.by ? ` · ${x.by}` : ""}</span></span>
                <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: x.hours < 0 ? P.bad : P.ok }}>{x.hours > 0 ? "+" : ""}{x.hours.toFixed(2)} hr</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </IadmModal>
  );
}

function AdjustWindow({ data, workerId, onClose, onSave }: { data: TimeOffData; workerId: string | null; onClose: () => void; onSave: (wid: string, body: unknown) => Promise<void> }) {
  const [wid, setWid] = useState(workerId || data.balances.people[0]?.worker_id || "");
  const person = data.balances.people.find((p) => p.worker_id === wid);
  const rules = (person?.rules || []).filter((r) => !r.unlimited);
  const [ruleId, setRuleId] = useState(rules[0]?.rule_id || "");
  const rule = rules.find((r) => r.rule_id === ruleId) || rules[0];
  const [left, setLeft] = useState(rule ? String(rule.left) : "");
  const [reason, setReason] = useState("");
  const [starting, setStarting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { const r = (data.balances.people.find((p) => p.worker_id === wid)?.rules || []).filter((x) => !x.unlimited); setRuleId(r[0]?.rule_id || ""); setLeft(r[0] ? String(r[0].left) : ""); }, [wid, data]);
  useEffect(() => { if (rule) setLeft(String(rule.left)); }, [ruleId]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => { setBusy(true); setErr(null); try { await onSave(wid, { rule_id: rule?.rule_id, left: left === "" ? null : Number(left), reason, starting }); } catch (e) { setErr(apiErrorMessage(e)); } finally { setBusy(false); } };
  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL · TIME OFF" title={W.adjustTitle} subtitle={data.balances.adjust_words}
      footer={<div style={{ display: "flex", gap: 8 }}><button type="button" style={btn()} onClick={onClose}>{W.cancel}</button><button type="button" style={btn("primary", busy)} disabled={busy || !rule} onClick={save} data-tour="time-off-adjust-save">Save</button></div>}>
      <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }} data-tour="time-off-adjust-window">
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.balancesPerson}</span>
          <select style={input} value={wid} onChange={(e) => setWid(e.target.value)} data-tour="time-off-adjust-person">{data.balances.people.map((p) => <option key={p.worker_id} value={p.worker_id}>{p.name}</option>)}</select></label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>Rule</span>
          <select style={input} value={rule?.rule_id || ""} onChange={(e) => setRuleId(e.target.value)} data-tour="time-off-adjust-rule">{rules.map((r) => <option key={r.rule_id} value={r.rule_id}>{r.name} (now {r.left_words})</option>)}</select></label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.adjustNew}</span>
          <input style={{ ...input, width: 120 }} inputMode="decimal" value={left} onChange={(e) => setLeft(e.target.value)} data-tour="time-off-adjust-left" /></label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}><span style={label}>{W.adjustWhy}</span>
          <input style={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Balance from the old payroll report" data-tour="time-off-adjust-reason" /></label>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12 }}><input type="checkbox" checked={starting} onChange={(e) => setStarting(e.target.checked)} />{W.adjustStarting}</label>
        {err && <Notice tone="bad">{err}</Notice>}
      </div>
    </IadmModal>
  );
}

// ── Requests (read-only) ────────────────────────────────────────────────────────────────────────────────────────
function RequestsTab({ data }: { data: TimeOffData }) {
  const { isPhone } = useBreakpoint();
  const r = data.requests;
  return (
    <div style={card} data-tour="time-off-requests">
      <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span>Requests</span>
        <Link to={r.route} style={{ ...btn(), textDecoration: "none" }} data-tour="time-off-open-requests">{r.open_label}</Link>
      </div>
      <div style={{ ...faint, marginBottom: 6 }}>{r.words}</div>
      {r.list.length === 0 && <div style={{ fontSize: 12, color: P.muted }}>No requests yet. The crew asks in the crew app's Pay tab.</div>}
      {r.list.map((q) => (
        <div key={q.request_id} style={row} data-time-off-request={q.status}>
          <span style={{ minWidth: 0, flex: isPhone ? "1 1 100%" : "1 1 260px" }}>
            <span style={{ display: "block", fontSize: 13, fontWeight: 700, color: P.ink }}>{q.name} · {q.dates}</span>
            <span style={{ display: "block", fontSize: 11, color: P.muted }}>{q.hours}{q.note ? ` · "${q.note}"` : ""}</span>
          </span>
          <span style={pill(q.status === "approved" ? "ok" : q.status === "waiting" ? "warn" : "plain")}>{q.status_words}</span>
        </div>
      ))}
    </div>
  );
}

export default StellaPayrollTimeOffPage;
