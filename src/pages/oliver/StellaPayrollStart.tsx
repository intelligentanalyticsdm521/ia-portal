// StellaPayrollStart - the Pay estimate's STELLA Payroll banner and "What goes to payroll" (OLIVER > Team > Pay estimate).
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html (approved by Brandon 7 Dec 2026):
//   screen 7  the page you have today, unchanged, except the banner: with STELLA Payroll on it shows the payday and
//             the approve-by day and holds the one new button, "Start payroll from these hours"; while lines need a
//             look it says "Fix N lines first" and is greyed out
//   screen 8  "What goes to payroll": exactly what is sent per person before anything is created; "Create the draft"
//             makes the draft (nothing is paid until approval on Run payroll)
// Nothing dropped (the mockup's list): without STELLA Payroll the Pay estimate keeps "This is an estimate." and the
// "We're building STELLA Payroll" banner; once on sale the banner offers "Add STELLA Payroll"; while setting up it
// points to the setup. The data is oliver-api routes/payEstimate.js (/pay-estimate/payroll-draft).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { IadmModal } from "../../components/IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PAYROLL_WORDS as W, PAYROLL_ROUTES, money, type DraftPlan, type PayEstimatePayroll } from "../../lib/stellaPayroll";
import { PE, btn, Banner, MODAL_BODY_PAD, detailCard, TypePill } from "./PayEstimateParts";

/** The banner for each STELLA Payroll state. Returns null when the page keeps today's banners. */
export function StellaPayrollBanner({ sp, onStart, canChange }: { sp: PayEstimatePayroll | null | undefined; onStart: () => void; canChange: boolean }) {
  const navigate = useNavigate();
  if (!sp || sp.state === "not_on_sale") return null;
  if (sp.state === "can_add") {
    return (
      <Banner tone="stella" action={canChange ? <Link to={PAYROLL_ROUTES.planPricing} style={{ ...btn({ stella: true, fill: true, big: true }), textDecoration: "none" }} data-tour="pay-estimate-add-payroll">{W.addButton}</Link> : undefined}>
        <b>STELLA Payroll is here.</b> Pay your team from these hours: taxes held back, paid and filed for you. {W.addonPrice}: three plans, Essentials, Growth and Authority.
      </Banner>
    );
  }
  if (sp.state === "setting_up") {
    return (
      <Banner tone="stella" action={<Link to={PAYROLL_ROUTES.run} style={{ ...btn({ stella: true, big: true }), textDecoration: "none" }} data-tour="pay-estimate-open-setup">{W.openSetup}</Link>}>
        <b>STELLA Payroll is being set up.</b> Finish the five setup steps, then start payroll from these hours.
      </Banner>
    );
  }
  const open = sp.draft && sp.draft.status !== "deleted";
  return (
    <Banner tone="stella" action={canChange ? (
      open
        ? <button type="button" style={btn({ stella: true, fill: true, big: true })} onClick={() => navigate(PAYROLL_ROUTES.draft(sp.draft!.payroll_draft_id))} data-tour="pay-estimate-open-payroll">Open this payroll</button>
        : <button type="button" style={{ ...btn({ stella: true, fill: true, big: true }), ...(sp.blocked ? { opacity: 0.5, cursor: "not-allowed" } : {}) }} disabled={sp.blocked} onClick={onStart} data-tour="pay-estimate-start-payroll" title={sp.blocked ? "Fix the lines that need a look first" : undefined}>{sp.button}</button>
    ) : undefined}>
      <span data-tour="pay-estimate-payroll-banner"><b>{W.startLead}</b> · {sp.words} {W.startBody}</span>
    </Banner>
  );
}

/** Screen 8: what goes to payroll, then "Create the draft". */
export function StartPayrollModal({ start, onClose }: { start: string; onClose: () => void }) {
  const { get, post } = useOliverApi();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<DraftPlan | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    get<DraftPlan>(`/pay-estimate/payroll-draft?start=${encodeURIComponent(start)}`)
      .then((d) => { if (alive) setPlan(d); })
      .catch((e) => { if (alive) setNote(apiErrorMessage(e)); });
    return () => { alive = false; };
  }, [get, start]);
  const create = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await post<{ payroll_draft_id: string }>("/pay-estimate/payroll-draft", { start });
      navigate(PAYROLL_ROUTES.draft(r.payroll_draft_id));
    } catch (e) { setNote(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };
  const blocked = !!plan?.blockers.length;
  return (
    <IadmModal open onClose={onClose} product="oliver" size="xl" eyebrow="STELLA PAYROLL"
      title={plan?.title || W.startPayroll} subtitle={plan?.sub}
      footer={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn({ big: true })} onClick={onClose}>{W.cancel}</button>
          <button type="button" style={{ ...btn({ big: true, fill: true, stella: true }), ...(blocked || !plan ? { opacity: 0.5, cursor: "not-allowed" } : {}) }} disabled={busy || blocked || !plan} onClick={create} data-tour="pay-estimate-create-draft">{W.createDraft}</button>
        </div>
      )}>
      <div style={{ ...detailCard, margin: MODAL_BODY_PAD, display: "flex", flexDirection: "column", gap: 8 }} data-tour="pay-estimate-what-goes">
        {note && <Banner tone="plain">{note}</Banner>}
        {plan && (blocked
          ? plan.blockers.map((b) => <Banner key={b.kind} tone="plain">{b.words}</Banner>)
          : <div style={{ fontSize: 12, color: PE.ink }}>{plan.can_be_paid}</div>)}
        {plan?.lines.map((l) => (
          <div key={l.worker_id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: `1px solid ${PE.line}`, flexWrap: "wrap" }} data-draft-line={l.worker_id}>
            <div style={{ minWidth: 0, flex: "1 1 260px" }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{l.display_name} {l.worker_type === "contractor" && <TypePill type="contractor" small />}</div>
              <div style={{ fontSize: 11, color: PE.muted }}>{l.words}</div>
              {l.time_off_words && <div style={{ fontSize: 11, color: PE.muted }} data-time-off-line>{l.time_off_words}</div>}
            </div>
            <b style={{ fontVariantNumeric: "tabular-nums" }}>{money(l.total ?? 0)}</b>
          </div>
        ))}
        {plan && (
          <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: `2px solid ${PE.line}`, fontWeight: 700 }}>
            <span>{W.beforeTaxes}</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{money(plan.totals.before_taxes)}</span>
          </div>
        )}
        {plan && <div style={{ fontSize: 11, color: PE.faint }}>{W.taxesNext} Nothing is paid until you approve.</div>}
      </div>
    </IadmModal>
  );
}
