// components/stella/StellaPlanPicker.tsx - the STELLA step in sign-up (STELLA Free, 13 Nov 2026).
//
// Brandon approved the mockup on 12 Nov 2026 (SCOPE_STELLA_FREE_2026-11-13 section 3; mockup
// walks/MOCKUP_STELLA_FREE_2026-11-13.html section 1, artifact JzZmRycwaMyhhRcKzd3zhu), row for row:
//   Monthly / "Yearly, save 10%"
//   today's four-card grid with Free first: "$0 forever, no card", STELLA's own words (never the
//   OLIVER Payments pitch or "See fees"), the Free lines and the one line it does not include;
//   Standard / Pro / Business lead with "Everything in ... plus", their features, and the lines
//   still coming with a "Coming soon" pill
//   the total box for the plan picked ("STELLA Free $0 / Each month $0"; yearly adds the
//   "That is $X a month. Monthly would be $Y a month." line)
// The buttons and the note under it stay the sign-up page's own (SignupPage.tsx).
import type { OliverPlan } from "../../lib/signupCheckout";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { money, stellaCardPrice, stellaPlanTotal, isStellaFree, STELLA_COMING_SOON, type Cycle } from "../../lib/stellaPlans";

const ACCENT = PRODUCT_COLORS.stella; // Raspberry #C2367F

export interface StellaPlanPickerProps {
  plans: OliverPlan[];
  cycle: Cycle;
  onCycleChange: (c: Cycle) => void;
  plan: string;
  onPlanChange: (key: string) => void;
}

export function StellaPlanPicker({ plans, cycle, onCycleChange, plan, onPlanChange }: StellaPlanPickerProps) {
  const y = cycle === "annual";
  const total = stellaPlanTotal(plans, plan, cycle);
  const shown = total.free ? "$0" : money(total.amount);
  return (
    <div className="space-y-4" data-stella-plan-picker>
      <div className="flex justify-end">
        <div className="inline-flex rounded-full border border-gray-200 bg-white overflow-hidden" role="group" aria-label="Billing">
          <button type="button" data-cycle="monthly" onClick={() => onCycleChange("monthly")}
            className={`px-4 py-1 text-sm font-semibold ${!y ? "bg-gray-900 text-white" : "text-gray-600"}`}>Monthly</button>
          <button type="button" data-cycle="annual" onClick={() => onCycleChange("annual")}
            className={`px-4 py-1 text-sm font-semibold ${y ? "bg-gray-900 text-white" : "text-gray-600"}`}>Yearly, save 10%</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => {
          const sel = plan === p.key;
          const price = stellaCardPrice(p, cycle);
          const free = isStellaFree(p);
          return (
            <button key={p.key} type="button" data-stella-plan={p.key} aria-pressed={sel} onClick={() => onPlanChange(p.key)}
              className={`flex flex-col gap-2 text-left rounded-xl p-4 border-2 bg-white transition min-w-0 ${sel ? "shadow-md" : "border-gray-200 hover:border-gray-300"}`}
              style={sel ? { borderColor: ACCENT } : undefined}>
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500">{p.name}</span>
              <span className="text-2xl font-bold text-gray-900 tabular-nums" data-plan-price={p.key}>
                {price.amount}<span className="text-sm font-normal text-gray-500">{price.per}</span>
              </span>
              <span className="min-h-[1.2em] text-xs text-gray-500" data-plan-billed={p.key}>{price.billed}</span>
              {p.description && <span className="text-sm text-gray-600">{p.description}</span>}
              <ul className="space-y-1.5 text-[13px] text-gray-700">
                {p.lead && <li className="font-bold text-gray-900" data-plan-lead>{p.lead}</li>}
                {(p.features || []).map((f) => (
                  <li key={f} className="flex gap-1.5"><span style={{ color: ACCENT }} aria-hidden="true">✓</span><span>{f}</span></li>
                ))}
                {(p.coming_soon || []).map((f) => (
                  <li key={f} className="flex flex-wrap items-baseline gap-1.5" data-plan-soon>
                    <span style={{ color: ACCENT }} aria-hidden="true">✓</span><span>{f}</span>
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap" style={{ background: `${ACCENT}1A`, color: ACCENT }}>{STELLA_COMING_SOON}</span>
                  </li>
                ))}
                {free && (p.not_included || []).map((f) => (
                  <li key={f} className="flex gap-1.5 text-gray-500" data-plan-not-included><span aria-hidden="true">-</span><span>{f}</span></li>
                ))}
              </ul>
            </button>
          );
        })}
        {plans.length === 0 && <div className="col-span-full text-center text-amber-600 text-sm">STELLA's plans could not be loaded just now. Try again in a minute.</div>}
      </div>

      <div className="mx-auto w-full max-w-lg rounded-xl bg-[#0B1C24] p-4 text-white space-y-1" aria-live="polite" data-stella-total>
        <div className="flex justify-between gap-3"><span className="text-white/70">{total.label}</span><span className="font-bold tabular-nums">{shown}</span></div>
        <div className="flex justify-between gap-3 pt-1">
          <span className="text-white/70">{total.cycleWords}</span>
          <span className="text-2xl font-bold tabular-nums" data-stella-total-amount>{shown}</span>
        </div>
        {total.yearlyNote && <div className="text-xs text-white/70">{total.yearlyNote}</div>}
        {!total.available && <div className="text-xs text-amber-200">This plan can't be bought on this billing cycle right now.</div>}
      </div>
    </div>
  );
}

export default StellaPlanPicker;
