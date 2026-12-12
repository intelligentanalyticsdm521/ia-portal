// components/stella/StellaPayrollAddon.tsx - the STELLA Payroll row on Plan & Pricing > Your products > STELLA card.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html (approved by Brandon 7 Dec 2026):
//   screen 1  STELLA's add-ons are bought on the STELLA card (bank sync already lives there); STELLA Payroll is a
//             second row. A STELLA Free business sees "Not on Free" and "See paid plans" (decision D5: any paid plan).
// Mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html part 1 (approved 7 Dec 2026, D15): the row reads
//   "From $40 a month" with the blurb and one line per plan (Essentials, Growth, Authority), and the buttons
//   "Compare plans" (the three plan cards, components/stella/StellaPayrollPlans) and "What's included". A business
//   that has it sees its plan and "Change plan". The words are the server's (GET /ledger/payroll/stella/plans);
//   the mockup's own words show until that answer arrives.
// Adding it charges nothing (oliver-api POST /ledger/payroll/stella/add { plan }); the bill is worked out after the
// 1st of each month from the people paid. Until launch the row reads "Coming soon": the API's switch says so.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStellaApi } from "../../hooks/useStellaApi";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { useStellaPayroll, STELLA_PAYROLL_CHANGED } from "../../hooks/useStellaPayroll";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { PAYROLL_WORDS as W, PAYROLL_ROUTES } from "../../lib/stellaPayroll";
import { PLAN_WORDS as PW, downgradeLoses, payrollSubtotalNote, penaltyLead, type PlansData } from "../../lib/stellaPayrollPlans";
import { StellaPayrollPlans } from "./StellaPayrollPlans";

const ACCENT = PRODUCT_COLORS.stella;
const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const filled = "inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50";

/** The Add-ons block of the STELLA card. `free`: STELLA Free (not on Free); `tierName`/`monthlyUsd`: the paid plan. */
export function StellaPayrollAddon({ free, tierName, monthlyUsd, canBill, onSeePaidPlans }: {
  free: boolean; tierName: string; monthlyUsd: number | null; canBill: boolean; onSeePaidPlans?: () => void;
}) {
  const api = useStellaApi();
  const navigate = useNavigate();
  const businessId = useEffectiveTenantId();
  const overview = useStellaPayroll(businessId);
  const [plans, setPlans] = useState<PlansData | null>(null);
  const [comparing, setComparing] = useState(false);
  const [included, setIncluded] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const on = () => setTick((t) => t + 1);
    window.addEventListener(STELLA_PAYROLL_CHANGED, on);
    return () => window.removeEventListener(STELLA_PAYROLL_CHANGED, on);
  }, []);
  useEffect(() => {
    if (!api.ready) return;
    let alive = true;
    api.get<PlansData>("/ledger/payroll/stella/plans").then((d) => { if (alive) setPlans(d); }).catch(() => { if (alive) setPlans(null); });
    return () => { alive = false; };
  }, [api, tick]);

  const added = overview?.addon || null;
  const plan = overview?.plan || null;
  const onSale = !!(plans?.on_sale ?? overview?.on_sale);
  const rowLines = plans?.row_lines?.length ? plans.row_lines : PW.rowLines;
  // What moving one plan down takes away, in the plan cards' own words (Codex 8 Dec: it took opening Change plan to see it).
  const down = added && plan ? downgradeLoses(plans?.plans, plan.key) : null;
  return (
    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3" data-stella-addons>
      <div className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Add-ons</div>
      <div className="rounded-md border p-2.5" style={{ borderColor: `${ACCENT}55` }} data-stella-payroll-addon={added ? added.status : free ? "free" : onSale ? "on_sale" : "coming_soon"}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-gray-900">{W.addonName} <span className="ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${ACCENT}1A`, color: ACCENT }}>{W.addonNew}</span></span>
          <span className="text-sm font-bold text-gray-900" data-stella-payroll-price>{added && plan ? plan.price_words : plans?.from_words || PW.fromWords}</span>
        </div>
        <p className="mt-1 text-xs text-gray-600">{plans?.blurb || PW.blurb}</p>
        <ul className="mt-1 space-y-0.5 text-xs text-gray-700" data-stella-payroll-plan-lines>
          {rowLines.map((l) => <li key={l.name} className={added && plan?.name === l.name ? "font-semibold" : undefined}><b className="text-gray-900">{l.name}</b> {l.words}</li>)}
        </ul>
        {added ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{added.status === "on" ? W.addedOn : W.addedSettingUp}</span>
            {plan && <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `${ACCENT}1A`, color: ACCENT }} data-stella-payroll-plan={plan.key}>{plan.name}</span>}
            <button type="button" className={filled} style={{ background: ACCENT }} onClick={() => navigate(PAYROLL_ROUTES.run)} data-stella-payroll-open>{added.status === "on" ? W.openRunPayroll : W.openSetup}</button>
            {canBill && <button type="button" className={outline} onClick={() => setComparing(true)} data-stella-payroll-change-plan data-tour="payroll-change-plan">{PW.changePlan}</button>}
            <button type="button" className={outline} onClick={() => setIncluded((v) => !v)} data-stella-payroll-included>{W.whatsIncluded}</button>
            {plan?.pending && <span className="w-full text-xs text-gray-700" data-stella-payroll-pending>{plan.pending.words}</span>}
          </div>
        ) : free ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-bold text-gray-500">{W.notOnFree}</span>
            {canBill && onSeePaidPlans && <button type="button" className={outline} onClick={onSeePaidPlans} data-stella-payroll-see-paid>{W.seePaidPlans}</button>}
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {canBill && (onSale
              ? <button type="button" className={filled} style={{ background: ACCENT }} onClick={() => setComparing(true)} data-stella-payroll-add data-tour="payroll-compare-plans">{PW.comparePlans}</button>
              : <button type="button" disabled className={`${outline} opacity-80`} data-stella-payroll-coming-soon>{PW.comparePlans} · {W.comingSoon}</button>)}
            <button type="button" className={outline} onClick={() => setIncluded((v) => !v)} data-stella-payroll-included>{W.whatsIncluded}</button>
          </div>
        )}
        {plans?.deposits?.rows?.length ? (
          <div className="mt-2 rounded-md bg-gray-50 px-2.5 py-2 text-xs text-gray-700" data-stella-payroll-deposits-promise>
            <div className="font-semibold text-gray-900">{plans.deposits.title || PW.depositsLink}</div>
            <ul className="mt-1 space-y-0.5" data-stella-payroll-deposit-lines>
              {plans.deposits.rows.map((r) => (
                <li key={r.plan} className={added && plan?.key === r.plan ? "font-semibold" : undefined} data-stella-payroll-deposit-row={r.plan}><b className="text-gray-900">{r.title}</b> {r.big}: {r.words}</li>
              ))}
            </ul>
            {plans.deposits.faster_words && <p className="mt-1">{plans.deposits.faster_words}</p>}
            {plans.penalty?.words && (
              <p className="mt-1" data-stella-payroll-promise><b className="text-gray-900">{PW.depositsTabs[1]}</b> {penaltyLead(plans.penalty.words)}{plans.penalty.cap_words ? <b className="text-gray-900"> {plans.penalty.cap_words}</b> : null}</p>
            )}
          </div>
        ) : null}
        {down && (
          <div className="mt-2 rounded-md bg-gray-50 px-2.5 py-2 text-xs text-gray-700" data-stella-payroll-downgrade>
            <div className="font-semibold text-gray-900">Moving down to {down.to.name} (from next month) takes away:</div>
            <ul className="mt-1 space-y-0.5">
              {down.lines.map((l, i) => (
                <li key={i} className="flex gap-1.5"><span aria-hidden="true">-</span><span>{l.bold && <b className="text-gray-900">{l.bold}</b>}{l.bold && l.text && !/^[:,.]/.test(l.text) ? " " : ""}{l.text}</span></li>
              ))}
            </ul>
          </div>
        )}
        {included && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-gray-600">{W.included.map((x) => <li key={x}>{x}</li>)}</ul>}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-gray-100 p-2.5" data-stella-addon-bank-sync>
        <span className="text-sm font-semibold text-gray-900">Bank sync</span>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{free ? "Add-on" : "On your plan"}</span>
        <p className="w-full text-xs text-gray-600">Automatic bank lines from your banks.</p>
      </div>
      <p className="text-[11px] text-gray-500" data-stella-payroll-person-words>{plans?.person_words || PW.personWords}</p>
      <StellaPayrollPlans open={comparing} onClose={() => setComparing(false)} tierName={tierName} monthlyUsd={monthlyUsd} />
    </div>
  );
}

/** Under Plan & Pricing's "Combined monthly subtotal": says plainly that STELLA Payroll is not in it, with its price. Nothing when payroll is not added. */
export function StellaPayrollSubtotalNote() {
  const api = useStellaApi();
  const businessId = useEffectiveTenantId();
  const overview = useStellaPayroll(businessId);
  const [plans, setPlans] = useState<PlansData | null>(null);
  const key = overview?.addon ? overview.plan?.key || null : null;
  useEffect(() => {
    if (!api.ready || !key) return;
    let alive = true;
    api.get<PlansData>("/ledger/payroll/stella/plans").then((d) => { if (alive) setPlans(d); }).catch(() => { if (alive) setPlans(null); });
    return () => { alive = false; };
  }, [api, key]);
  const words = key ? payrollSubtotalNote(plans?.plans.find((p) => p.key === key), plans?.people ?? 0) : null;
  if (!words) return null;
  return <div className="mt-1 text-[11px] text-gray-700" data-stella-payroll-subtotal-note>{words}</div>;
}

export default StellaPayrollAddon;
