// StellaRunPayrollPage - Ledger & Reporting > Payroll > Run payroll (/app/services/stella_payroll_runs?view=run).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html (approved by Brandon 7 Dec 2026), row for row:
//   screen 3   Set up payroll: five steps; this page until they are all done
//   screen 4   Bank account and payroll taxes (?step=bank): the payroll bank and tax accounts, and the Iowa unemployment rate
//   screen 9   Review and approve (?draft=<id>): our screen (decision 4) on the draft from Start a payroll run, with IDA's taxes
//   screen 10  Change hours or pay (?draft=<id>&change=1): the draft's lines
//   screen 11  Approved, and what happens next: the payroll's states
//   screen 18  Get payroll help (the button on every payroll page)
// STELLA Payroll plans (mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html, approved 7 Dec 2026, D15 + D16):
//   part 2  step 2 is "Bank and payroll taxes" (PayrollBankAndTaxes: six items, each with its own pane)
//   part 3  the IDA Payroll Checker card on Review and approve (Growth and Authority); one line on Essentials
//   part 4  after setup: the next payroll, the faster-deposits card, Set up a reserve; when a payroll can't go next-day
//   part 6  on Authority, step 5 "Yes" opens the guided switch (?step=switch, PayrollSwitchPage)
//   part 7  Extra check (header button, ?extra=1 opens it filled in); Final pay on the People card
// The data is oliver-api /ledger/payroll/stella. Check is dropped (decision D7): IDA works the taxes out; where money
// movement or filing is not connected yet, the page
// says it opens once STELLA Payroll is connected; Approve says nothing was approved or paid.
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useStellaApi, isTierGateError } from "../../../hooks/useStellaApi";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { stellaPayrollChanged } from "../../../hooks/useStellaPayroll";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { StellaShell } from "../StellaShell";
import { IadmModal } from "../../../components/IadmModal";
import {
  PAYROLL_WORDS as W, PAYROLL_ROUTES, longDay, dayNoYear, money, plain, masked,
  type PayrollOverviewData, type ReviewData, type SetupStep,
} from "../../../lib/stellaPayroll";
import { ownerDay } from "../../../lib/payrollRuns";
import { PLAN_WORDS as PW, errorCode, safeAppRoute, type ExtraCheckForm, type Finding, type PlanKey } from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, pill, r, Row, Notice, PayrollFooter, GetPayrollHelp, PayrollFrame, PlanPill } from "./PayrollParts";
import { BankAndTaxesPage } from "./PayrollBankAndTaxes";
import { PayrollSwitchPage } from "./PayrollSwitchPage";
import { CheckerCard, FastBlockCard, FasterDepositsCard, ReserveWindow } from "./PayrollChecker";
import { ExtraCheckWindow } from "./PayrollExtraCheck";
import { StellaPayrollPlans } from "../../../components/stella/StellaPayrollPlans";

export function StellaRunPayrollPage() {
  const [params] = useSearchParams();
  const draftId = params.get("draft");
  if (draftId) return <ReviewPage draftId={draftId} changing={params.get("change") === "1"} />;
  if (params.get("step") === "bank") return <BankAndTaxesPage />;
  if (params.get("step") === "switch") return <PayrollSwitchPage />;
  return <SetupPage />;
}

/** What an address with ?extra=1 already knows about the extra check (a final pay sends the person and the reason). */
function extraPrefill(params: URLSearchParams): Partial<ExtraCheckForm> {
  const out: Partial<ExtraCheckForm> = {};
  for (const k of ["worker_id", "reason", "for_pay_date", "hours", "rate", "amount", "method"] as const) { const v = params.get(k); if (v) out[k] = v; }
  return out;
}

// ── screen 3 (Set up payroll), and Run payroll after setup ──────────────────────────────────
function SetupPage() {
  const { get, put, ready } = useStellaApi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<PayrollOverviewData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(() =>
    params.get("deleted") === "1" ? { tone: "ok", text: "Draft deleted. Nothing was paid. Start again from Start a payroll run when you are ready." } : null);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [editing, setEditing] = useState<"pay_schedule" | "earlier_pay" | null>(null);
  const [reserve, setReserve] = useState(false);
  const [extra, setExtra] = useState(() => params.get("extra") === "1");
  const [plansOpen, setPlansOpen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<PayrollOverviewData>("/ledger/payroll/stella")); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const save = async (body: Record<string, unknown>, done: string): Promise<boolean> => {
    setBusy(true); setNotice(null);
    try { setData(await put<PayrollOverviewData>("/ledger/payroll/stella/setup", body)); setNotice({ tone: "ok", text: done }); setEditing(null); stellaPayrollChanged(); return true; }
    catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); return false; }
    finally { setBusy(false); }
  };

  const allDone = !!data?.setup?.all_done;
  // Authority: "Yes" on Pay earlier this year opens the guided switch (IDA reads the old payroll's reports).
  const guided = !!data?.plan?.features?.guided_switch;
  const help$ = (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <PlanPill name={data?.plan?.name} onOpen={() => setPlansOpen(true)} />
      {allDone && <button type="button" style={btn()} onClick={() => setExtra(true)} data-tour="payroll-extra-check">{PW.extraCheck}</button>}
      {guided && <button type="button" style={btn()} onClick={() => navigate(`${PAYROLL_ROUTES.run}&step=switch`)} data-payroll-bring-in-old data-tour="payroll-bring-in-old">Bring in your old payroll</button>}
      <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
    </div>
  );

  if (data && !data.addon) {
    return (
      <StellaShell title="Run payroll" error={error} loading={false}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-run-not-added">
          <div style={card}>
            <div style={h3}>STELLA Payroll is not added</div>
            <div style={{ fontSize: 12, marginBottom: 6 }}><b>{W.addonPrice}</b> {W.addonBlurb}</div>
            <ul style={{ margin: "0 0 10px", paddingLeft: 18, fontSize: 12, color: P.ink }}>{PW.rowLines.map((l) => <li key={l.name}><b>{l.name}</b> {l.words}</li>)}</ul>
            <Link to={PAYROLL_ROUTES.planPricing} style={{ ...btn("primary"), textDecoration: "none" }}>{data.on_sale ? PW.comparePlans : W.comingSoon}</Link>
          </div>
          <PayrollFooter />
        </div>
      </StellaShell>
    );
  }

  const steps = data?.setup?.steps || [];
  const act = (s: SetupStep) => {
    if (s.key === "business") return navigate("/app/settings/business-profile");
    if (s.key === "bank_and_taxes") return setParams({ view: "run", step: "bank" });
    if (s.key === "people") return navigate(PAYROLL_ROUTES.people);
    setEditing(s.key as "pay_schedule" | "earlier_pay");
  };
  return (
    <StellaShell title={allDone ? "Run payroll" : W.setupTitle} subtitle={allDone ? data?.schedule_words : W.setupSub} error={error} loading={!data && !error} actions={help$}>
      {data && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-setup">
          {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
          {allDone && (
            <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }} data-tour="payroll-run-start">
              <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                <div style={{ ...h3, margin: 0 }}>{data.draft ? `Payroll for ${longDay(data.draft.pay_date)}` : data.next_payroll?.words || `Your next payday is ${longDay(data.first_payday)}.`}</div>
                {data.draft && <div style={{ fontSize: 12, marginTop: 4 }}>This payroll is waiting for you.{data.timing?.words ? ` ${data.timing.words}` : ""}</div>}
              </div>
              {data.draft
                ? <Link to={PAYROLL_ROUTES.draft(data.draft.payroll_draft_id)} style={{ ...btn("primary"), textDecoration: "none" }} data-tour="payroll-open-draft">Open it</Link>
                : <Link to={PAYROLL_ROUTES.payEstimate} style={{ ...btn("primary"), textDecoration: "none" }} data-tour="payroll-start-run">{PW.startRun}</Link>}
            </div>
          )}
          {allDone && <FasterDepositsCard faster={data.timing?.faster} onReserve={() => setReserve(true)} />}
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }} data-tour="payroll-setup-steps">
            {steps.map((s) => (
              <li key={s.key} style={{ ...card, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }} data-setup-step={s.key} data-done={s.done ? "1" : "0"}>
                <span aria-hidden style={{ flex: "0 0 26px", height: 26, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700,
                  background: s.done ? P.ok : P.petal, color: s.done ? "#fff" : P.stellaInk }}>{s.done ? "✓" : s.n}</span>
                <div style={{ flex: "1 1 240px", minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: P.ink }}>{s.title}</div>
                  <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{s.words}</div>
                </div>
                <button type="button" style={btn(s.done ? "plain" : "primary")} onClick={() => act(s)} data-tour={`payroll-setup-${s.key}`}>{s.action}</button>
              </li>
            ))}
          </ol>
          {!allDone && <div style={faint} data-setup-foot>{data.setup?.foot_words || W.setupFoot}</div>}
          <PayrollFooter />
        </div>
      )}
      {editing === "pay_schedule" && data && (
        <ScheduleModal data={data} busy={busy} onClose={() => setEditing(null)}
          onSave={(off) => save({ step: "pay_schedule", payday_offset_days: off }, "Pay schedule saved.")} />
      )}
      {editing === "earlier_pay" && data && (
        <EarlierPayModal data={data} busy={busy} guided={guided} onClose={() => setEditing(null)}
          onSave={async (answer) => { const ok = await save({ step: "earlier_pay", answer }, "Saved."); if (ok && guided && answer === "yes") setParams({ view: "run", step: "switch" }); }} />
      )}
      <ReserveWindow open={reserve} onClose={() => setReserve(false)} onDone={(message) => { setReserve(false); setNotice({ tone: "ok", text: message }); stellaPayrollChanged(); void load(); }} />
      <ExtraCheckWindow open={extra} onClose={() => {
        setExtra(false);
        // An extra check that began from a worker's final pay closes back to that worker.
        const w = params.get("worker_id");
        if (w && params.get("reason") === "final_pay") navigate(`/app/services/oliver_workers?worker=${encodeURIComponent(w)}`);
      }} prefill={extraPrefill(params)} />
      <StellaPayrollPlans open={plansOpen} onClose={() => setPlansOpen(false)} show={data?.plan?.key || undefined} />
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

const OFFSETS = [
  { v: 6, label: "The Friday after the period ends (6 days)" },
  { v: 5, label: "5 days after the period ends" },
  { v: 4, label: "4 days after the period ends" },
  { v: 3, label: "3 days after the period ends" },
  { v: 7, label: "A week after the period ends" },
];
function ScheduleModal({ data, busy, onClose, onSave }: { data: PayrollOverviewData; busy: boolean; onClose: () => void; onSave: (off: number) => void }) {
  const [off, setOff] = useState<number>(data.addon?.payday_offset_days ?? 6);
  return (
    <IadmModal open onClose={onClose} product="stella" size="confirm" eyebrow="SET UP PAYROLL" title="Pay schedule"
      footer={<div style={{ display: "flex", gap: 6 }}><button type="button" style={btn("primary", busy)} disabled={busy} onClick={() => onSave(off)} data-tour="payroll-schedule-save">{data.addon?.pay_schedule_confirmed ? "Save" : "Confirm"}</button><button type="button" style={btn()} onClick={onClose}>{W.cancel}</button></div>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "16px 20px", fontSize: 12 }} data-tour="payroll-schedule-form">
        <div>{data.schedule_words} First payday {longDay(data.first_payday)}.</div>
        <div style={faint}>How often you pay and the first day of a period are your Start a payroll run settings (STELLA &gt; Payroll &gt; Start a payroll run &gt; Pay period settings), so there is one setting, not two. A payday on a weekend or bank holiday moves to the banking day before.</div>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontWeight: 600 }}>Payday</span>
          <select value={off} onChange={(e) => setOff(Number(e.target.value))} style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", fontSize: 13 }}>
            {OFFSETS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        </label>
        <Link to={PAYROLL_ROUTES.payEstimate} style={{ color: P.stella, fontSize: 12 }}>Change how often you pay (Start a payroll run settings)</Link>
      </div>
    </IadmModal>
  );
}
function EarlierPayModal({ data, busy, guided, onClose, onSave }: { data: PayrollOverviewData; busy: boolean; guided: boolean; onClose: () => void; onSave: (a: "none" | "yes") => void }) {
  const [a, setA] = useState<"none" | "yes" | null>(data.addon?.earlier_pay ?? null);
  const year = String(data.first_payday || data.today).slice(0, 4);
  return (
    <IadmModal open onClose={onClose} product="stella" size="confirm" eyebrow="SET UP PAYROLL" title="Pay earlier this year"
      footer={<div style={{ display: "flex", gap: 6 }}><button type="button" style={btn("primary", busy || !a)} disabled={busy || !a} onClick={() => a && onSave(a)} data-tour="payroll-earlier-save">{guided && a === "yes" ? "Save and continue" : "Save"}</button><button type="button" style={btn()} onClick={onClose}>{W.cancel}</button></div>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "16px 20px", fontSize: 12 }} data-tour="payroll-earlier-form">
        <div>Did you pay anyone in {year} before switching? Their totals are needed for W-2s.</div>
        <label style={{ display: "flex", gap: 8 }}><input type="radio" name="earlier" checked={a === "none"} onChange={() => setA("none")} /> No, nobody was paid in {year} before STELLA Payroll.</label>
        <label style={{ display: "flex", gap: 8 }}><input type="radio" name="earlier" checked={a === "yes"} onChange={() => setA("yes")} /> Yes, I paid people earlier this year (Gusto, QuickBooks or by hand).</label>
        {a === "yes" && guided && <Notice tone="stella">On Authority, IDA reads your old payroll's reports and fills in your year so far. The next screen asks for them. You can still type a person's totals on Payroll &gt; People &gt; the person &gt; Payroll details &gt; Pay earlier this year.</Notice>}
        {a === "yes" && !guided && <Notice tone="stella">Enter each person's totals from your old payroll's report on Payroll &gt; People &gt; the person &gt; Payroll details &gt; Pay earlier this year, before your first payday. IDA counts them in the year's wage bases and on the W-2.</Notice>}
      </div>
    </IadmModal>
  );
}

// ── screens 9, 10 and 11 ────────────────────────────────────────────────────────────────────
function ReviewPage({ draftId, changing }: { draftId: string; changing: boolean }) {
  const { get, post, del, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const { isPhone } = useBreakpoint();
  const [, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ReviewData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "bad" | "stella"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [plans, setPlans] = useState<PlanKey | null>(null);
  const [reserve, setReserve] = useState(false);
  const base = `/ledger/payroll/stella/drafts/${encodeURIComponent(draftId)}`;

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<ReviewData>(`/ledger/payroll/stella/drafts/${encodeURIComponent(draftId)}`)); }
    catch (e) { setError(isTierGateError(e) ? e : new Error(apiErrorMessage(e))); }
  }, [get, draftId]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const approve = async () => {
    setBusy(true); setNotice(null);
    try { await post(`/ledger/payroll/stella/drafts/${encodeURIComponent(draftId)}/approve`, {}); await load(); }
    catch (e) {
      setNotice({ tone: "stella", text: apiErrorMessage(e) });
      // The Checker still has findings to answer, or the bank is short for a faster payroll: the draft says which.
      const code = errorCode(e);
      if (code === "checker_unanswered" || code === "balance_short") await load();
    }
    finally { setBusy(false); }
  };
  /** Looks right, Fix it, or un-answer (null). Fix it then opens the place the server names. */
  const answer = async (f: Finding, a: "looks_right" | "fix_it" | null) => {
    // Fix it only goes to the place that fixes it; it saves nothing (8 Dec 2026, Codex: a cancelled edit left a "You went to fix it" marker).
    if (a === "fix_it") { const to = safeAppRoute(f.fix?.route); if (to) navigate(to); return; }
    setBusy(true); setNotice(null);
    try {
      const next = await post<ReviewData>(`${base}/findings/${encodeURIComponent(f.finding_id)}/answer`, { answer: a });
      if (next?.draft) setData(next); else await load();
    } catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const checkAgain = async () => {
    setBusy(true); setNotice(null);
    try { const next = await post<ReviewData>(`${base}/balance-check`, {}); if (next?.draft) setData(next); else await load(); }
    catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const movePayday = async (payDate: string) => {
    setBusy(true); setNotice(null);
    try {
      const x = await send<ReviewData>("POST", `${base}/move-payday`, { pay_date: payDate });
      if (x.data?.draft) setData(x.data); else await load();
      if (x.message) setNotice({ tone: "ok", text: x.message });
      stellaPayrollChanged();
    } catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true); setNotice(null);
    try { await del(`/ledger/payroll/stella/drafts/${encodeURIComponent(draftId)}`); stellaPayrollChanged(); navigate(`${PAYROLL_ROUTES.run}&deleted=1`); }
    catch (e) { setNotice({ tone: "bad", text: apiErrorMessage(e) }); setConfirmDelete(false); }
    finally { setBusy(false); }
  };

  const d = data?.draft; const rv = data?.review;
  const title = d ? `Payroll for ${longDay(d.pay_date)}` : "Payroll";
  const help$ = (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      <PlanPill name={data?.plan?.name} onOpen={() => setPlans(data?.plan?.key || "growth")} />
      <button type="button" style={btn()} onClick={() => setHelp(true)} data-tour="payroll-get-help">{W.getHelp}</button>
    </div>
  );

  if (changing && d) {
    return (
      <StellaShell title={W.changeHours} subtitle={`${title} · ${d.status_words}`} error={error} loading={false}
        actions={<button type="button" style={btn()} onClick={() => setParams({ view: "run", draft: draftId })} data-tour="payroll-back-to-review">Back to review</button>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-change-hours">
          <PayrollFrame name="Run Payroll" note="To change hours or pay: delete this draft, change them on Start a payroll run, then start payroll again.">
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 420 }}>
                <thead><tr>{["Employee", "Regular hr", "Overtime hr", "Piece rate", "Bonus"].map((h, i) => <th key={h} style={{ ...thS, ...(i ? r : {}) }}>{h}</th>)}</tr></thead>
                <tbody>
                  {d.lines.filter((l) => l.worker_type === "employee").map((l) => (
                    <tr key={l.worker_id}>
                      <td style={tdS}>{l.display_name}{l.pay_type === "salary" ? <span style={{ ...pill("plain"), marginLeft: 6 }}>salary</span> : null}</td>
                      <td style={{ ...tdS, ...r }}>{l.pay_type === "salary" ? "-" : plain(l.pay_type === "per_job" ? l.hours_worked : l.regular_hours)}</td>
                      <td style={{ ...tdS, ...r }}>{l.pay_type === "hourly" ? plain(l.overtime_hours) : "-"}</td>
                      <td style={{ ...tdS, ...r }}>{l.pay_type === "per_job" ? plain(l.piece_amount) : "-"}</td>
                      <td style={{ ...tdS, ...r }}>{plain(l.bonus)}</td>
                    </tr>
                  ))}
                  {d.lines.some((l) => l.worker_type === "contractor") && <tr><th style={thS}>Contractor</th><th style={{ ...thS, ...r }} colSpan={4}>Payment</th></tr>}
                  {d.lines.filter((l) => l.worker_type === "contractor").map((l) => (
                    <tr key={l.worker_id}><td style={tdS}>{l.display_name}</td><td style={{ ...tdS, ...r }} colSpan={4}>{plain(l.contractor_payment)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PayrollFrame>
          <div style={faint}>A change made here is a change to this payroll only. Start a payroll run shows it as "Paid" with the difference, so OLIVER's job costing is never silently changed.</div>
          <PayrollFooter />
        </div>
      </StellaShell>
    );
  }

  const approved = d && d.status !== "draft";
  return (
    <StellaShell title={title} subtitle={d ? `Pay period ${dayNoYear(d.period_start)} to ${longDay(d.period_end)} · ${data?.people_words} · ${data?.timing?.approve_by_words || "From Start a payroll run"}` : undefined}
      error={error} loading={!data && !error} actions={help$}>
      {d && rv && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour={approved ? "payroll-approved" : "payroll-review"}>
          <div><span style={pill(approved ? "ok" : "stella")} data-draft-status={d.status}>{d.status_words}</span></div>
          {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
          {approved ? <ApprovedView data={data!} /> : (
            <>
              <FastBlockCard block={data?.fast_block} busy={busy} onCheckAgain={checkAgain} onMovePayday={movePayday} onReserve={() => setReserve(true)} />
              <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr" : "repeat(3, 1fr)", gap: 10 }} data-tour="payroll-review-numbers">
                <Tile big={rv.total_cost != null ? money(rv.total_cost) : money(rv.before_taxes)} small={rv.total_cost != null ? "total cost of this payroll" : "before taxes; IDA adds your employer taxes"} />
                <Tile big={`${dayNoYear(d.debit_date)} ${money(rv.leaves_bank)}`} small={`leaves ${rv.bank ? `${rv.bank.name} ${masked(rv.bank.mask)}` : "your payroll bank account"}${rv.taxes_known ? "" : " (plus employer taxes)"}`} />
                <Tile big={rv.team_gets != null ? money(rv.team_gets) : W.workedOutByIda} small={`your team gets on ${dayNoYear(d.pay_date)}`} />
              </div>
              <CheckerCard checker={data?.checker} busy={busy} onAnswer={answer} onSeePlan={() => setPlans("growth")} />
              {data?.taxes_note && <Notice tone="stella">{data.taxes_note}</Notice>}
              {!!data?.tax_lines?.length && (
                <div style={card} data-tour="payroll-review-tax-lines">
                  <div style={h3}>Taxes IDA pays and files for you</div>
                  {data.tax_lines.map((t) => <Row key={t.key} k={t.words} v={money(t.amount)} testId={`tax-${t.key}`} />)}
                  <div style={{ ...faint, marginTop: 6 }}>Worked out by IDA from each person's W-4, Iowa W-4 and pay so far this year (IRS Pub 15-T, Iowa's withholding formula).</div>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr" : "minmax(0,1fr) minmax(0,1fr)", gap: 12 }}>
                <div style={card} data-tour="payroll-review-money">
                  <div style={h3}>{W.theMoney}</div>
                  <Row k="Gross pay (employees)" v={money(rv.gross_employees)} testId="gross" />
                  <Row k="Taxes held back from employees" v={rv.employee_taxes != null ? `−${money(rv.employee_taxes)}` : W.workedOutByIda} testId="ee-taxes" />
                  <Row k="Net pay to employees" v={rv.net_pay != null ? money(rv.net_pay) : W.workedOutByIda} testId="net" />
                  <Row k="Contractors (no taxes held back)" v={money(rv.contractor_pay)} testId="contractors" />
                  {rv.reimbursements > 0 && <Row k="Reimbursements" v={money(rv.reimbursements)} testId="reimb" />}
                  <Row k="Your employer taxes" v={rv.employer_taxes != null ? money(rv.employer_taxes) : W.workedOutByIda} testId="er-taxes" />
                  <Row k="Total cost" v={rv.total_cost != null ? money(rv.total_cost) : `${money(rv.before_taxes)} + taxes`} strong testId="total" />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={card} data-tour="payroll-review-bank">
                    <div style={h3}>{W.yourBank}</div>
                    {rv.bank ? (
                      <>
                        <div style={{ fontSize: 12 }}>{rv.bank.name} {masked(rv.bank.mask)} had <b>{money(rv.bank.current)}</b> {rv.bank.as_of ? `on ${dayNoYear(ownerDay(rv.bank.as_of))}` : ""} (STELLA bank sync). After this payroll: <b>{money(rv.bank.after)}</b>{rv.bank.taxes_left_out ? " before employer taxes" : ""}.</div>
                        <div style={{ marginTop: 8 }}><span style={pill(rv.bank.enough ? "ok" : "bad")}>{rv.bank.enough ? "✓ Enough to cover it" : "Not enough to cover it"}</span></div>
                      </>
                    ) : <div style={faint}>Connect your payroll bank in STELLA bank sync to see whether it covers this payroll before you approve.</div>}
                  </div>
                  <div style={card} data-tour="payroll-review-books">
                    <div style={h3}>{W.inYourBooks(dayNoYear(d.pay_date).replace(/^\w+ /, ""))}</div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead><tr><th style={thS}>Account</th><th style={{ ...thS, ...r }}>Debit</th><th style={{ ...thS, ...r }}>Credit</th></tr></thead>
                      <tbody>
                        {data!.books.rows.map((x) => (
                          <tr key={x.code}><td style={tdS}>{x.code} {x.name}</td>
                            <td style={{ ...tdS, ...r }}>{x.debit == null ? "after IDA" : x.debit ? plain(x.debit) : ""}</td>
                            <td style={{ ...tdS, ...r }}>{x.credit == null ? "after IDA" : x.credit ? plain(x.credit) : ""}</td></tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ ...faint, marginTop: 6 }}>The bank debit on {dayNoYear(d.debit_date).replace(/^\w+ /, "")} clears 2300. Posts when the payroll is paid.</div>
                  </div>
                </div>
              </div>
              <div style={card} data-tour="payroll-review-people">
                <div style={h3}>People</div>
                <div style={{ ...faint, marginBottom: 4 }}>{data!.can_be_paid}</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr><th style={thS}>Name</th><th style={{ ...thS, ...r }}>Gross · Take-home</th></tr></thead>
                  <tbody>
                    {d.lines.map((l) => {
                      const gross = l.worker_type === "contractor" ? l.contractor_payment : l.gross_pay + l.reimbursement;
                      const take = l.worker_type === "contractor" ? l.contractor_payment : l.net_pay;
                      const fin = data?.final_pay?.[l.worker_id] || null;
                      return (
                        <tr key={l.worker_id} data-final-pay={fin ? "1" : undefined}>
                          <td style={tdS}>{l.display_name}{l.worker_type === "contractor" && <span style={{ ...pill("warn"), marginLeft: 6 }}>contractor</span>}{l.payment_method === "paper_check" && <span style={{ ...pill("plain"), marginLeft: 6 }}>paper check</span>}
                            {fin && <span style={{ ...pill("warn"), marginLeft: 6 }} data-tour="payroll-review-final-pay">{fin.label}</span>}
                            {fin && <div style={{ fontSize: 11, color: P.muted, marginTop: 2 }}>{fin.words}</div>}
                            {l.time_off_words && <div style={{ fontSize: 11, color: P.muted, marginTop: 2 }} data-tour="payroll-review-time-off" data-time-off-line>{l.time_off_words}</div>}</td>
                          <td style={{ ...tdS, ...r }}>{money(gross)} · {take == null ? "after taxes" : money(take)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }} data-tour="payroll-review-actions">
                <button type="button" style={btn("danger", busy)} disabled={busy} onClick={() => setConfirmDelete(true)} data-tour="payroll-delete-draft">{W.deleteDraft}</button>
                <button type="button" style={btn()} onClick={() => setParams({ view: "run", draft: draftId, change: "1" })} data-tour="payroll-change-hours-open">{W.changeHours}</button>
                <button type="button" style={{ ...btn("primary", busy || !!data?.approve?.blocked), whiteSpace: "normal" }} disabled={busy || !!data?.approve?.blocked} onClick={approve} data-tour="payroll-approve" data-approve-blocked={data?.approve?.blocked ? "1" : "0"}>{data?.approve?.label || W.approve}</button>
              </div>
              {data?.approve?.blocked && data.approve.blocked_words && <div style={{ ...faint, textAlign: "right" }} data-approve-blocked-words>{data.approve.blocked_words}</div>}
            </>
          )}
          <PayrollFooter />
        </div>
      )}
      {confirmDelete && (
        <IadmModal open onClose={() => setConfirmDelete(false)} product="stella" size="confirm" eyebrow="PAYROLL" title="Delete this draft?"
          footer={<div style={{ display: "flex", gap: 6 }}><button type="button" style={btn("danger", busy)} disabled={busy} onClick={remove} data-tour="payroll-delete-yes">Yes, delete the draft</button><button type="button" style={btn()} onClick={() => setConfirmDelete(false)}>Keep it</button></div>}>
          <div style={{ padding: "16px 20px", fontSize: 12 }}>Nothing has been paid. Start a payroll run keeps its hours; you can start payroll from it again.</div>
        </IadmModal>
      )}
      <StellaPayrollPlans open={!!plans} onClose={() => setPlans(null)} show={plans || undefined} />
      <ReserveWindow open={reserve} onClose={() => setReserve(false)} onDone={(message) => { setReserve(false); setNotice({ tone: "ok", text: message }); void load(); }} />
      <GetPayrollHelp open={help} onClose={() => setHelp(false)} />
    </StellaShell>
  );
}

const thS: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 600, color: P.muted, padding: "6px 8px", borderBottom: `1px solid ${P.petal}`, whiteSpace: "nowrap" };
const tdS: CSSProperties = { padding: "7px 8px", borderBottom: `1px solid ${P.line}`, color: P.ink };

function Tile({ big, small }: { big: string; small: string }) {
  return (
    <div style={{ ...card, display: "flex", flexDirection: "column", gap: 2 }}>
      <b style={{ fontSize: 18, color: P.ink, fontVariantNumeric: "tabular-nums" }}>{big}</b>
      <small style={{ fontSize: 11, color: P.muted }}>{small}</small>
    </div>
  );
}

/** Screen 11: plain steps from the payroll's states, and what happens if something goes wrong. */
function ApprovedView({ data }: { data: ReviewData }) {
  const d = data.draft;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-tour="payroll-approved-steps">
      {d.approved_on && <div style={faint}>Approved {dayNoYear(d.approved_on)}{d.approved_by_name ? ` by ${d.approved_by_name}` : ""}</div>}
      <div style={card}>
        <div style={h3}>Where it is</div>
        {data.steps.map((s) => (
          <div key={s.key} style={{ display: "flex", gap: 10, padding: "6px 0", fontSize: 12 }}>
            <span style={pill(s.done ? "ok" : "plain")}>{s.title}</span><span style={{ color: s.done ? P.ink : P.muted }}>{s.words}</span>
          </div>
        ))}
      </div>
      <div style={card}>
        <div style={h3}>If something goes wrong</div>
        <Row k="Your bank returns the payroll debit" v="Shows Failed, with Get payroll help. Your bank's fee for this is told to you first and passed on at cost." />
        <Row k="One person's bank rejects their pay" v="Shows Partly paid and that person, with Fix their bank account." />
      </div>
    </div>
  );
}

export default StellaRunPayrollPage;
