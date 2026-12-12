// PayEstimateParts - the pieces OLIVER > Team > Pay estimate and STELLA > Payroll > Pay estimate share.
//
// Built from the approved mockup, row for row (walks/MOCKUP_PAY_ESTIMATE_2026-11-16.html, Brandon
// 16 Nov 2026): screen 1 (the page), screen 4 (do they add up) and screen 5 (the STELLA Payroll
// banner). The words live in lib/payEstimate.ts PAY_WORDS. Read only when no change handlers are
// passed (STELLA's view).
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { businessDayIso } from "../../lib/businessDates";
import { brandColor } from "../../config/brand";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  PAY_WORDS, money, moneyOrHidden, hrs, dayWords, shortDay, statusWords, needsLookWords, jobLabel, onListWords, sideBySide,
  recordedWords, bankLineWords, cadenceShort, CADENCE_OPTIONS,
  type PayEstimate, type PayPerson, type PayLine, type BankCheck, type BankSide, type Cadence,
} from "../../lib/payEstimate";

// The portal palette the mockup uses.
export const PE = {
  ink: "#0B1C24", muted: "#5A7A8A", faint: "#94A3B8", line: "#E2E8F0", row: "#F1F5F9", core: brandColor("#0C4A60"),
  good: "#047857", goodSoft: "#D1FAE5", warnSoft: "#FEF3C7", bad: "#B91C1C", badSoft: "#FEF2F2",
  office: "#075985", officeSoft: "#E0F2FE", span: "#334155", spanSoft: "#F1F5F9",
  empBg: "#EEF2FF", empInk: "#4338CA", empLine: "#C7D2FE", conBg: "#FFFBEB", conInk: "#B45309", conLine: "#FDE68A",
  stella: "#C2367F", stellaPetal: "#FCE8F2", stellaInk: "#882659", stellaTint: "#FDF1F7", oliver: "#FEC82C",
};

export const btn = (o: { fill?: boolean; big?: boolean; stella?: boolean; link?: boolean } = {}): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap", cursor: "pointer",
  font: `600 ${o.big ? 12 : 11}px Inter, system-ui, sans-serif`, padding: o.link ? 0 : o.big ? "7px 12px" : "5px 10px",
  borderRadius: 6,
  color: o.link ? PE.core : o.fill ? "#fff" : o.stella ? PE.stella : PE.core,
  background: o.link ? "transparent" : o.fill ? (o.stella ? PE.stella : PE.core) : "#fff",
  border: o.link ? 0 : `1px solid ${o.fill ? (o.stella ? PE.stella : PE.core) : o.stella ? PE.stella : "#CBD5E1"}`,
  textDecoration: o.link ? "underline" : "none",
});
const pill = (bg: string, color: string, ring?: string): CSSProperties => ({
  display: "inline-block", padding: "3px 9px", borderRadius: 99, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap",
  background: bg, color, boxShadow: ring ? `inset 0 0 0 1px ${ring}` : undefined,
});
/** The padded box a modal's details sit in (A-PAY-PADDING, 19 Nov 2026): the same border, corners and padding as the page's cards. */
/** Space between a payroll window's edge and what is in it (IadmModal's body has no padding of its own; A-PAY-PADDING re-click 19 Nov 2026). */
export const MODAL_BODY_PAD = "16px 20px";
export const detailCard: CSSProperties = { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 10, padding: "12px 14px", minWidth: 0 };
const card: CSSProperties = { background: "#fff", border: `1px solid ${PE.line}`, borderRadius: 10, padding: "10px 12px", minWidth: 0, overflowX: "auto" };
const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: PE.muted, padding: "7px 8px", borderBottom: `1px solid ${PE.line}`, whiteSpace: "nowrap" };
const td: CSSProperties = { padding: "9px 8px", borderBottom: `1px solid ${PE.row}`, verticalAlign: "middle", fontSize: 12 };
const r: CSSProperties = { textAlign: "right", fontVariantNumeric: "tabular-nums" };
const faint: CSSProperties = { color: PE.faint, fontSize: 11 };

export function TypePill({ type, small }: { type: "employee" | "contractor"; small?: boolean }) {
  const s = type === "employee" ? pill(PE.empBg, PE.empInk, PE.empLine) : pill(PE.conBg, PE.conInk, PE.conLine);
  return <span style={{ ...s, ...(small ? { fontSize: 9, padding: "1px 6px" } : {}) }}>{type}</span>;
}

// ── banners ──────────────────────────────────────────────────────────────────────────────────
export function Banner({ tone, children, action }: { tone: "est" | "stella" | "plain"; children: ReactNode; action?: ReactNode }) {
  const t = tone === "est" ? { background: PE.warnSoft, color: "#78350F", border: `1px solid ${PE.conLine}` }
    : tone === "stella" ? { background: PE.stellaTint, color: PE.stellaInk, border: `1px solid ${PE.stellaPetal}` }
      : { background: "#F1F5F9", color: "#334155", border: "1px solid transparent" };
  return (
    <div style={{ ...t, borderRadius: 8, padding: "10px 12px", fontSize: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ minWidth: 0, flex: "1 1 260px" }}>{children}</div>
      {action}
    </div>
  );
}
export function EstimateBanner() {
  return <Banner tone="est"><b>{PAY_WORDS.estimateLead}</b> {PAY_WORDS.estimateBody}</Banner>;
}
/** Screen 5: before and after "Let me know when it's ready". */
export function PayrollBanner({ interest, onJoin, onLeave, busy }: {
  interest: PayEstimate["interest"]; onJoin?: () => void; onLeave?: () => void; busy?: boolean;
}) {
  if (interest?.on_list) {
    return (
      <Banner tone="stella" action={onLeave ? <button type="button" style={btn({ stella: true, big: true })} disabled={busy} onClick={onLeave} data-tour="pay-estimate-leave-list">{PAY_WORDS.takeMeOff}</button> : undefined}>
        <b>{PAY_WORDS.onListLead}</b> {onListWords(interest)}
      </Banner>
    );
  }
  return (
    <Banner tone="stella" action={onJoin ? <button type="button" style={btn({ stella: true, fill: true, big: true })} disabled={busy} onClick={onJoin} data-tour="pay-estimate-let-me-know">{PAY_WORDS.letMeKnow}</button> : undefined}>
      <b>{PAY_WORDS.payrollLead}</b> {PAY_WORDS.payrollBody}
    </Banner>
  );
}

// ── period bar ───────────────────────────────────────────────────────────────────────────────
/** 7 Dec 2026 (Brandon): the page opens on the pay period that includes today and says so. */
export function periodHeading(period: { start: string; end: string; label: string }, today: string = businessDayIso()): string {
  const now = today >= String(period.start).slice(0, 10) && today <= String(period.end).slice(0, 10);
  return now ? `This pay period: ${period.label}` : period.label;
}

export function PeriodBar({ est, onGo, onCadence, onSettings, right }: {
  est: PayEstimate; onGo: (start: string) => void; onCadence?: (c: Cadence) => void; onSettings?: () => void; right?: ReactNode;
}) {
  const sel: CSSProperties = { border: "1px solid #CBD5E1", borderRadius: 6, padding: "5px 10px", background: "#fff", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }} data-tour="pay-estimate-period">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <button type="button" style={btn()} aria-label="Previous pay period" onClick={() => onGo(est.period.prev)}>&lsaquo;</button>
        <span style={sel} data-tour="pay-estimate-period-label">{periodHeading(est.period)}</span>
        <button type="button" style={btn()} aria-label="Next pay period" onClick={() => onGo(est.period.next)}>&rsaquo;</button>
      </div>
      {right ?? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span style={faint}>Pay period:</span>
          {onCadence ? (
            <select aria-label="How often you pay" style={sel} value={est.settings.cadence} onChange={(e) => onCadence(e.target.value as Cadence)}>
              {CADENCE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{cadenceShort(o.value)}</option>)}
            </select>
          ) : <span style={sel}>{cadenceShort(est.settings.cadence)}</span>}
          {onSettings && <button type="button" style={btn({ link: true })} onClick={onSettings} data-tour="pay-estimate-settings">{PAY_WORDS.periodSettings}</button>}
        </div>
      )}
    </div>
  );
}

// ── the five numbers ─────────────────────────────────────────────────────────────────────────
export function SummaryTiles({ est }: { est: PayEstimate }) {
  const tile: CSSProperties = { background: "#fff", border: `1px solid ${PE.line}`, borderRadius: 8, padding: "8px 10px" };
  const big: CSSProperties = { display: "block", fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums" };
  const small: CSSProperties = { color: PE.muted, fontSize: 11 };
  const t = est.totals;
  const hide = !!est.pay_hidden;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }} data-tour="pay-estimate-totals">
      <div style={tile}><b style={big}>{moneyOrHidden(t.all, hide)}</b><small style={small}>estimated for everyone</small></div>
      <div style={tile}><b style={big}>{moneyOrHidden(t.employees.estimated, hide)}</b><small style={small}>employees, before taxes</small></div>
      <div style={tile}><b style={big}>{moneyOrHidden(t.contractors.estimated, hide)}</b><small style={small}>contractors</small></div>
      <div style={tile}><b style={big}>{hrs(t.hours)} hr</b><small style={small}>counted from {t.jobs} job{t.jobs === 1 ? "" : "s"}</small></div>
      <div style={tile}><b style={{ ...big, color: t.needs_look ? PE.bad : PE.ink }}>{t.needs_look}</b><small style={small}>need a look before you pay</small></div>
    </div>
  );
}

// ── where the hours came from ────────────────────────────────────────────────────────────────
function Chip({ line }: { line: PayLine }) {
  const s = line.source === "crew" || line.source === "logged" ? pill(PE.goodSoft, PE.good)
    : line.source === "office" ? pill(PE.officeSoft, PE.office)
      : line.source === "span" ? pill(PE.spanSoft, PE.span, "#CBD5E1")
        : line.source === "check" ? pill(PE.badSoft, PE.bad)
          : pill("#fff", PE.faint, PE.line);
  return <span style={{ ...s, fontSize: 10, fontWeight: 700, padding: "2px 8px" }}>{line.source_words}</span>;
}

export interface RowActions {
  onAdjust?: (p: PayPerson) => void;
  onUseScheduled?: (p: PayPerson, l: PayLine) => void;
  onRemoveOvertime?: (p: PayPerson, weekStart: string, restore?: boolean) => void;
  onEditExtra?: (p: PayPerson) => void;
}

function LinesRow({ p, a, hide }: { p: PayPerson; a: RowActions; hide?: boolean }) {
  return (
    <tr>
      <td colSpan={8} style={{ padding: "0 8px 10px 22px", background: "#F8FBFF" }}>
        <LinesBody p={p} a={a} hide={hide} />
      </td>
    </tr>
  );
}

/** "Where <name>'s hours came from": the same block under a table row and inside a phone card. */
function LinesBody({ p, a, hide }: { p: PayPerson; a: RowActions; hide?: boolean }) {
  const can = !p.locked;
  return (
        <div style={{ borderLeft: `3px solid ${PE.oliver}`, padding: "6px 0 0 10px", overflowX: "auto" }} data-tour="pay-estimate-lines">
          <div style={{ fontSize: 11, fontWeight: 700, color: PE.muted, textTransform: "uppercase", letterSpacing: ".04em", margin: "4px 0" }}>Where {p.first_name}'s hours came from</div>
          {p.pay_type === "salary" && <div style={{ fontSize: 11, color: PE.muted, margin: "0 0 4px" }}>Paid a salary: {hide ? "the amount is hidden" : p.pay_basis || "no amount yet"}. Hours are shown for your records; they do not change the pay.</div>}
          {p.pay_type === "per_job" && <div style={{ fontSize: 11, color: PE.muted, margin: "0 0 4px" }}>Paid per job: {hide ? "the amount is hidden" : p.pay_basis || "no amount yet"}. A job pays once it is finished.</div>}
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr><th style={th}>Day</th><th style={th}>Job</th><th style={{ ...th, ...r }}>Hours counted</th><th style={th}>Where from</th>{p.pay_type === "per_job" && <th style={{ ...th, ...r }}>This job pays</th>}</tr></thead>
            <tbody>
              {p.lines.map((l) => (
                <tr key={l.assignment_id}>
                  <td style={td}>{dayWords(l.work_date)}</td>
                  <td style={td}>{jobLabel(l)}</td>
                  <td style={{ ...td, ...r }}>{l.counted ? hrs(l.hours) : <span style={{ color: PE.bad, fontWeight: 600, fontSize: 11 }}>0.00</span>}</td>
                  <td style={td}>
                    <Chip line={l} />
                    {l.source === "check" && l.check !== "taken_off" && can && a.onAdjust && (
                      <button type="button" style={{ ...btn(), marginLeft: 4 }} onClick={() => a.onAdjust!(p)}>Fix hours</button>
                    )}
                    {l.source === "scheduled" && can && a.onUseScheduled && (
                      <button type="button" style={{ ...btn(), marginLeft: 4 }} onClick={() => a.onUseScheduled!(p, l)} data-tour="pay-estimate-use-scheduled">Use {Number(l.scheduled_hours).toFixed(1)} hr</button>
                    )}
                    {l.why && <div style={{ fontSize: 10, color: PE.muted, marginTop: 2 }}>{l.why}</div>}
                  </td>
                  {p.pay_type === "per_job" && (
                    <td style={{ ...td, ...r }}>
                      {hide ? "Hidden" : money(l.job_pay)}
                      {l.job_why && <div style={{ fontSize: 10, color: l.finished ? PE.muted : PE.bad, marginTop: 2 }}>{l.job_why}</div>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {(p.overtime.length > 0 || p.extras.length > 0) && (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: PE.muted, textTransform: "uppercase", letterSpacing: ".04em", margin: "8px 0 4px" }}>Extras</div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <tbody>
                  {p.overtime.map((o) => (
                    <tr key={o.week_start} style={o.removed ? { opacity: 0.55 } : undefined}>
                      <td style={td}>{o.label}{o.removed ? " (removed)" : ""}</td>
                      <td style={{ ...td, ...faint }}>{o.detail}</td>
                      <td style={{ ...td, ...r }}>{hide ? "Hidden" : o.removed ? money(0) : money(o.amount)}</td>
                      <td style={{ ...td, ...r }}>
                        {can && a.onRemoveOvertime && (
                          <button type="button" style={btn({ link: true })} onClick={() => a.onRemoveOvertime!(p, o.week_start, o.removed)}>{o.removed ? "Put back" : "Remove"}</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {p.extras.map((e) => (
                    <tr key={e.line_id}>
                      <td style={td}>{e.label}</td>
                      <td style={{ ...td, ...faint }}>{e.note || ""}</td>
                      <td style={{ ...td, ...r }}>{moneyOrHidden(e.amount, hide)}</td>
                      <td style={{ ...td, ...r }}>{can && a.onEditExtra && <button type="button" style={btn({ link: true })} onClick={() => a.onEditExtra!(p)}>Edit</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {p.changed_since_recorded && (
            <div style={{ fontSize: 11, color: PE.bad, marginTop: 6 }}>
              Hours on a job changed after you recorded {p.first_name} as paid. These are the numbers you recorded; Reopen to see the new ones.
            </div>
          )}
        </div>
  );
}

/** Screen 1: one side's table (employees or contractors), rows open to "where the hours came from". */
export function PeopleTable({ side, people, actions, readOnly, payHidden }: {
  side: "employee" | "contractor"; people: PayPerson[]; actions: RowActions; readOnly?: boolean; payHidden?: boolean;
}) {
  const hide = !!payHidden;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const mine = people.filter((p) => p.type === side);
  const sum = (k: "hours" | "pay_from_hours" | "extras_total" | "estimated") => mine.reduce((s, p) => s + Number(p[k] || 0), 0);
  // PBP-19 (28 Nov 2026): on a phone the table scrolled sideways and Pay, the number that matters,
  // started off screen. A phone gets a card per person: the name, then Estimated pay, then the rest.
  const { isPhone } = useBreakpoint();
  if (isPhone) {
    return (
      <div style={{ ...card, overflowX: "visible" }} data-tour={side === "employee" ? "pay-estimate-employees" : "pay-estimate-contractors"} data-pay-cards>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
          <b style={{ fontSize: 14 }}>{side === "employee" ? PAY_WORDS.employees : PAY_WORDS.contractors}</b>
          <span style={faint}>{side === "employee" ? PAY_WORDS.employeesNote : PAY_WORDS.contractorsNote}</span>
        </div>
        {mine.length === 0 && <div style={{ ...faint, padding: "8px 0" }}>No {side === "employee" ? "employees" : "contractors"} have hours in this pay period.</div>}
        {/* minmax(0, 1fr): an opened hours block scrolls inside its card; it pushed the card past the
            screen's edge (found clicking at 390, 28 Nov). */}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8 }}>
          {mine.map((p) => {
            const isOpen = !!open[p.worker_id];
            const line = (label: string, value: ReactNode) => (
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
                <span style={{ color: PE.muted }}>{label}</span><span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{value}</span>
              </div>
            );
            return (
              <div key={p.worker_id} data-pay-card={p.worker_id} style={{ minWidth: 0, border: `1px solid ${PE.line}`, borderRadius: 10, padding: "10px 12px", background: isOpen ? "#F8FBFF" : "#fff" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: PE.ink, overflowWrap: "anywhere" }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: PE.faint, marginTop: 2 }}>
                      <TypePill type={p.type} small /> <span style={{ color: PE.muted, fontWeight: 600 }}>{p.pay_type_words || "Hourly"}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: PE.muted }}>Estimated pay</div>
                    <div style={{ fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{hide ? "Hidden" : p.estimated == null ? "" : money(p.estimated)}</div>
                  </div>
                </div>
                {p.needs_look > 0 && <div style={{ color: PE.bad, fontWeight: 600, fontSize: 12, marginTop: 4 }}>{needsLookWords(p.needs_look)}</div>}
                <div style={{ display: "grid", gap: 3, marginTop: 8 }}>
                  {line("Hours", hrs(p.hours))}
                  {line("Rate", hide ? "Hidden" : p.no_rate ? <span style={{ color: PE.bad, fontWeight: 600 }}>{p.missing_pay_words || "Add a rate"}</span> : p.pay_type && p.pay_type !== "hourly" ? p.pay_basis : money(p.rate))}
                  {line("Pay from hours", hide ? "Hidden" : p.pay_from_hours == null ? "" : money(p.pay_from_hours))}
                  {line("Extras", moneyOrHidden(p.extras_total, hide))}
                  {line("Status", <span style={p.status === "paid" ? pill(PE.goodSoft, PE.good) : pill("#F1F5F9", "#334155")}>{hide && p.status === "paid" && p.payment ? `Paid, ${shortDay(p.payment.paid_on)}` : statusWords(p)}</span>)}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                  <button type="button" style={{ ...btn(), minHeight: 44 }} aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [p.worker_id]: !isOpen }))}>
                    {isOpen ? "Hide the hours" : "Where the hours came from"}
                  </button>
                  {!readOnly && actions.onAdjust && (
                    <button type="button" style={{ ...btn(), minHeight: 44 }} onClick={() => actions.onAdjust!(p)} data-tour="pay-estimate-adjust">{p.locked ? "Open" : "Adjust"}</button>
                  )}
                </div>
                {isOpen && <div style={{ marginTop: 8 }}><LinesBody p={p} a={readOnly ? {} : actions} hide={hide} /></div>}
              </div>
            );
          })}
        </div>
        <div style={{ display: "grid", gap: 3, borderTop: `1px solid ${PE.line}`, marginTop: 10, paddingTop: 8, fontSize: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><b>{side === "employee" ? "Employees total" : "Contractors total"}</b><b>{moneyOrHidden(sum("estimated"), hide)}</b></div>
          <div style={{ display: "flex", justifyContent: "space-between", color: PE.muted }}><span>Hours</span><span>{hrs(sum("hours"))}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", color: PE.muted }}><span>Pay from hours</span><span>{moneyOrHidden(sum("pay_from_hours"), hide)}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", color: PE.muted }}><span>Extras</span><span>{moneyOrHidden(sum("extras_total"), hide)}</span></div>
        </div>
        {side === "contractor" && <p style={{ ...faint, marginTop: 8 }}>{PAY_WORDS.contractorsFoot}</p>}
      </div>
    );
  }
  return (
    <div style={card} data-tour={side === "employee" ? "pay-estimate-employees" : "pay-estimate-contractors"}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
        <b style={{ fontSize: 14 }}>{side === "employee" ? PAY_WORDS.employees : PAY_WORDS.contractors}</b>
        <span style={faint}>{side === "employee" ? PAY_WORDS.employeesNote : PAY_WORDS.contractorsNote}</span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
        <thead>
          <tr>
            <th style={th}>Name</th><th style={{ ...th, ...r }}>Hours</th><th style={{ ...th, ...r }}>Rate</th>
            <th style={{ ...th, ...r }}>Pay from hours</th><th style={{ ...th, ...r }}>Extras</th><th style={{ ...th, ...r }}>Estimated pay</th>
            <th style={th}>Status</th><th style={th}></th>
          </tr>
        </thead>
        <tbody>
          {mine.length === 0 && (
            <tr><td colSpan={8} style={{ ...td, ...faint }}>No {side === "employee" ? "employees" : "contractors"} have hours in this pay period.</td></tr>
          )}
          {mine.map((p) => {
            const isOpen = !!open[p.worker_id];
            return (
              <Fragment key={p.worker_id}>
                <tr style={isOpen ? { background: "#F8FBFF" } : undefined}>
                  <td style={td}>
                    <button type="button" onClick={() => setOpen((o) => ({ ...o, [p.worker_id]: !isOpen }))}
                      style={{ border: 0, background: "transparent", padding: 0, cursor: "pointer", fontWeight: 600, fontSize: 12, color: PE.ink, textAlign: "left" }}
                      aria-expanded={isOpen}>
                      {isOpen ? "▾" : "▸"} {p.name}
                    </button>
                    <div style={{ fontSize: 10, color: PE.faint }}>
                      <TypePill type={p.type} small /> <span style={{ fontSize: 10, color: PE.muted, fontWeight: 600 }} data-tour="pay-estimate-pay-type">{p.pay_type_words || "Hourly"}</span> {p.needs_look > 0 && <span style={{ color: PE.bad, fontWeight: 600, fontSize: 10 }}>{needsLookWords(p.needs_look)}</span>}
                    </div>
                  </td>
                  <td style={{ ...td, ...r }}>{hrs(p.hours)}</td>
                  <td style={{ ...td, ...r }}>{hide ? "Hidden" : p.no_rate ? <span style={{ color: PE.bad, fontWeight: 600, fontSize: 11 }}>{p.missing_pay_words || "Add a rate"}</span> : p.pay_type && p.pay_type !== "hourly" ? <span style={{ fontSize: 11 }}>{p.pay_basis}</span> : money(p.rate)}</td>
                  <td style={{ ...td, ...r }}>{hide ? "Hidden" : p.pay_from_hours == null ? "" : money(p.pay_from_hours)}</td>
                  <td style={{ ...td, ...r }}>{moneyOrHidden(p.extras_total, hide)}</td>
                  <td style={{ ...td, ...r }}><b>{hide ? "Hidden" : p.estimated == null ? "" : money(p.estimated)}</b></td>
                  <td style={td}><span style={p.status === "paid" ? pill(PE.goodSoft, PE.good) : pill("#F1F5F9", "#334155")}>{hide && p.status === "paid" && p.payment ? `Paid, ${shortDay(p.payment.paid_on)}` : statusWords(p)}</span></td>
                  <td style={{ ...td, ...r }}>
                    {!readOnly && actions.onAdjust && (
                      <button type="button" style={btn()} onClick={() => actions.onAdjust!(p)} data-tour="pay-estimate-adjust">{p.locked ? "Open" : "Adjust"}</button>
                    )}
                  </td>
                </tr>
                {isOpen && <LinesRow p={p} a={readOnly ? {} : actions} hide={hide} />}
              </Fragment>
            );
          })}
          <tr>
            <td style={td}><b>{side === "employee" ? "Employees total" : "Contractors total"}</b></td>
            <td style={{ ...td, ...r }}><b>{hrs(sum("hours"))}</b></td><td style={td}></td>
            <td style={{ ...td, ...r }}><b>{moneyOrHidden(sum("pay_from_hours"), hide)}</b></td>
            <td style={{ ...td, ...r }}><b>{moneyOrHidden(sum("extras_total"), hide)}</b></td>
            <td style={{ ...td, ...r }}><b>{moneyOrHidden(sum("estimated"), hide)}</b></td><td style={td}></td><td style={td}></td>
          </tr>
        </tbody>
      </table>
      {side === "contractor" && <p style={{ ...faint, marginTop: 8 }}>{PAY_WORDS.contractorsFoot}</p>}
    </div>
  );
}

// ── screen 4: do they add up ─────────────────────────────────────────────────────────────────
export interface MoveActions {
  /** "Not this period" on a counted line; Undo on a moved line (OLIVER page only, Brandon 16 Nov 2026). */
  onMoveOut?: (side: "employees" | "contractors", transactionId: string) => void;
  onUndoMove?: (side: "employees" | "contractors", transactionId: string) => void;
  onMoveIn?: (side: "employees" | "contractors", transactionId: string) => void;
  loadCandidates?: (side: "employees" | "contractors") => Promise<Array<{ transaction_id: string; posted_date: string; description: string; amount: number }>>;
}
function CheckCard({ title, side, sideKey, onExplain, onUnexplain, stellaLinks, move = {} }: {
  move?: MoveActions;
  title: string; side: BankSide; sideKey: "employees" | "contractors";
  onExplain?: (side: "employees" | "contractors", note: string) => Promise<void> | void;
  onUnexplain?: (side: "employees" | "contractors") => void;
  stellaLinks: { bankLine: string; changeRecorded: string };
}) {
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const [picking, setPicking] = useState<null | Array<{ transaction_id: string; posted_date: string; description: string; amount: number }>>(null);
  const rows = sideBySide(side);
  // D-PHONE390-OLIVERPAYEST / -STELLAPAYEST (29 Nov 2026): at 390 this side-by-side table was 784px in a 356px box
  // and the bank line's Amount sat off the right edge. A phone gets one card per pair (what you recorded as paid,
  // then the bank line with Not this period or Undo), and the two totals; a tablet or a computer keeps the table.
  const { isPhone } = useBreakpoint();
  const status = side.status === "adds_up" ? <span style={{ color: PE.good, fontWeight: 600, fontSize: 11 }}>{side.words}</span>
    : side.status === "does_not_add_up" ? <span style={{ color: PE.bad, fontWeight: 600, fontSize: 11 }}>{side.words}</span>
      : <span style={faint}>{side.words}</span>;
  return (
    <div style={card} data-tour={`pay-estimate-check-${sideKey}`}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
        <b style={{ fontSize: 14 }}>{title}</b>{status}
      </div>
      {!side.account_found && (
        <p style={{ ...faint, marginBottom: 6 }}>Your chart of accounts has no {side.account} account, so no bank lines are counted here.</p>
      )}
      {isPhone ? (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8 }} data-pay-check-cards={sideKey}>
          {rows.map((x, i) => (
            <div key={i} data-pay-check-card style={{ minWidth: 0, border: `1px solid ${PE.line}`, borderRadius: 10, padding: "10px 12px", display: "grid", gap: 8 }}>
              {x.left && (
                <div>
                  <div style={{ fontSize: 11, color: PE.muted }}>You recorded as paid</div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{recordedWords(x.left)}</span>
                    <b style={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{money(x.left.amount)}</b>
                  </div>
                </div>
              )}
              {x.right && (
                <div style={x.left ? { borderTop: `1px dashed ${PE.line}`, paddingTop: 8 } : undefined}>
                  <div style={{ fontSize: 11, color: PE.muted }}>Bank lines in {side.account}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
                    <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{bankLineWords(x.right)}</span>
                    <b style={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{money(x.right.amount)}</b>
                  </div>
                  {!x.right.moved_in && move.onMoveOut && (
                    <button type="button" style={{ ...btn(), minHeight: 44, marginTop: 6 }} onClick={() => move.onMoveOut!(sideKey, x.right!.transaction_id)} data-tour="pay-estimate-not-this-period">{PAY_WORDS.notThisPeriod}</button>
                  )}
                  {x.right.moved_in && move.onUndoMove && (
                    <button type="button" style={{ ...btn(), minHeight: 44, marginTop: 6 }} onClick={() => move.onUndoMove!(sideKey, x.right!.transaction_id)}>Undo</button>
                  )}
                </div>
              )}
            </div>
          ))}
          <div style={{ display: "grid", gap: 3, borderTop: `1px solid ${PE.line}`, paddingTop: 8, fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><b>You recorded as paid: Total</b><b>{money(side.recorded_total)}</b></div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><b>Bank lines in {side.account}: Total</b><b>{money(side.bank_total)}</b></div>
          </div>
        </div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead><tr><th style={th}>You recorded as paid</th><th style={{ ...th, ...r }}>Amount</th><th style={th}>Bank lines in {side.account}</th><th style={{ ...th, ...r }}>Amount</th></tr></thead>
          <tbody>
            {rows.map((x, i) => (
              <tr key={i}>
                <td style={td}>{x.left ? recordedWords(x.left) : ""}</td>
                <td style={{ ...td, ...r }}>{x.left ? money(x.left.amount) : ""}</td>
                <td style={td}>
                  {x.right ? bankLineWords(x.right) : ""}
                  {x.right && !x.right.moved_in && move.onMoveOut && (
                    <button type="button" style={{ ...btn({ link: true }), marginLeft: 6, fontWeight: 500 }} onClick={() => move.onMoveOut!(sideKey, x.right!.transaction_id)} data-tour="pay-estimate-not-this-period">{PAY_WORDS.notThisPeriod}</button>
                  )}
                  {x.right && x.right.moved_in && move.onUndoMove && (
                    <button type="button" style={{ ...btn({ link: true }), marginLeft: 6, fontWeight: 500 }} onClick={() => move.onUndoMove!(sideKey, x.right!.transaction_id)}>Undo</button>
                  )}
                </td>
                <td style={{ ...td, ...r }}>{x.right ? money(x.right.amount) : ""}</td>
              </tr>
            ))}
            <tr>
              <td style={td}><b>Total</b></td><td style={{ ...td, ...r }}><b>{money(side.recorded_total)}</b></td>
              <td style={td}><b>Total</b></td><td style={{ ...td, ...r }}><b>{money(side.bank_total)}</b></td>
            </tr>
          </tbody>
        </table>
      )}
      {(side.moved_out?.length ?? 0) > 0 && (
        <div style={{ fontSize: 11, color: PE.muted, marginTop: 6 }}>
          {PAY_WORDS.movedOutLead}{" "}
          {side.moved_out!.map((l) => (
            <span key={l.transaction_id} style={{ marginRight: 8 }}>
              {shortDay(l.posted_date)} {l.description} {money(l.amount)}
              {move.onUndoMove && <button type="button" style={{ ...btn({ link: true }), marginLeft: 4, fontWeight: 500 }} onClick={() => move.onUndoMove!(sideKey, l.transaction_id)}>Undo</button>}
            </span>
          ))}
        </div>
      )}
      {move.loadCandidates && move.onMoveIn && (
        <div style={{ marginTop: 8 }}>
          <button type="button" style={btn()} data-tour="pay-estimate-count-another"
            onClick={async () => setPicking(picking ? null : await move.loadCandidates!(sideKey))}>{PAY_WORDS.countAnother}</button>
          {picking && (
            <div style={{ border: `1px solid ${PE.line}`, borderRadius: 8, padding: 8, marginTop: 6 }} data-tour="pay-estimate-picker">
              <div style={{ fontSize: 11, color: PE.muted, marginBottom: 6 }}>{PAY_WORDS.pickerNote}</div>
              {picking.length === 0 && <div style={{ fontSize: 11, color: PE.faint }}>No other lines in {side.account} around this pay period.</div>}
              {picking.map((l) => (
                <div key={l.transaction_id} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, padding: "4px 0", borderBottom: `1px dashed ${PE.line}` }}>
                  <span style={{ flex: 1 }}>{shortDay(l.posted_date)} {"\u00B7"} {l.description}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{money(l.amount)}</span>
                  <button type="button" style={btn()} onClick={() => { move.onMoveIn!(sideKey, l.transaction_id); setPicking(null); }}>{PAY_WORDS.countItHere}</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {side.status === "does_not_add_up" && (
        <>
          <div style={{ marginTop: 10 }}>
            <Banner tone="est"><b>{PAY_WORDS.whyReasonsLead}</b> {PAY_WORDS.whyReasons}</Banner>
          </div>
          {side.explained ? (
            <p style={{ fontSize: 12, marginTop: 8 }}>
              <b>Explained</b> by {side.explained.by || "someone"}: "{side.explained.note}"{" "}
              {onUnexplain && <button type="button" style={btn({ link: true })} onClick={() => onUnexplain(sideKey)}>Remove the note</button>}
            </p>
          ) : null}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            <a style={btn({ big: true })} href={stellaLinks.bankLine}>Open the bank line in STELLA</a>
            <a style={btn({ big: true })} href={stellaLinks.changeRecorded}>Change what you recorded</a>
            {onExplain && !side.explained && <button type="button" style={btn({ big: true })} onClick={() => setNoting(true)} data-tour="pay-estimate-explain">Mark the difference explained</button>}
          </div>
          {noting && onExplain && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, alignItems: "center" }}>
              <input aria-label="What explains the difference" value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="For example: the debit includes payroll taxes and the service fee"
                style={{ flex: "1 1 280px", border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", fontSize: 13 }} />
              <button type="button" style={btn({ fill: true, big: true })} disabled={!note.trim()} onClick={async () => { await onExplain(sideKey, note.trim()); setNoting(false); setNote(""); }}>Save the note</button>
              <button type="button" style={btn({ big: true })} onClick={() => setNoting(false)}>Cancel</button>
            </div>
          )}
          <p style={{ ...faint, marginTop: 6 }}>{PAY_WORDS.neverChanges}</p>
        </>
      )}
      {sideKey === "contractors" && <p style={{ ...faint, marginTop: 6 }}>{PAY_WORDS.ten99Note}</p>}
    </div>
  );
}

export function BankCheckCards({ check, onExplain, onUnexplain, move }: {
  check: BankCheck;
  move?: MoveActions;
  onExplain?: (side: "employees" | "contractors", note: string) => Promise<void> | void;
  onUnexplain?: (side: "employees" | "contractors") => void;
}) {
  const bankLine = `/app/services/stella_ledger_transactions?from=${check.bank_period.start}&to=${check.bank_period.end}`;
  const changeRecorded = `/app/services/oliver_pay_estimate?start=${check.period.start}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="pay-estimate-bank-check">
      <CheckCard title={PAY_WORDS.employees} side={check.sides.employees} sideKey="employees" move={move}
        onExplain={onExplain} onUnexplain={onUnexplain} stellaLinks={{ bankLine, changeRecorded }} />
      <CheckCard title={PAY_WORDS.contractors} side={check.sides.contractors} sideKey="contractors" move={move}
        onExplain={onExplain} onUnexplain={onUnexplain} stellaLinks={{ bankLine, changeRecorded }} />
      <Banner tone="plain">{PAY_WORDS.addsUpMeans}</Banner>
    </div>
  );
}
