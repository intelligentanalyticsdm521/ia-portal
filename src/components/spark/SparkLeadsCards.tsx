// components/spark/SparkLeadsCards.tsx - Leads on the sign-up SPARK step, as cards.
//
// Brandon, 12 Nov 2026 (his one change to the approved mockup): "I don't like the leads options.
// I like the add-ons to be like the cards we have currently. None are selected and then they can
// select a card and then it adjusts their price. Then they can see the 3 tiers and what comes with
// them." So: the three Leads packages (Essentials / Growth / Authority) as cards, the same content
// as Plan & Pricing > SPARK's Lead Generation cards (lib/sparkLeadsTiers.ts), none selected; picking
// one adds its price to the live total; Remove takes it off. No dropdown. Prices are the live
// catalog's (oliver-api /signup/catalog?product=spark `leads`), else the fallback table.
import type { ReactNode } from "react";
import type { SparkLeads } from "../../lib/signupCheckout";
import { brandColor } from "../../config/brand";
import { LEAD_GEN_TIERS, type LeadGenKey } from "../../lib/sparkLeadsTiers";
import { money, type SparkCycle } from "../../lib/sparkPlans";

const ACCENT = brandColor("#EF6C33");

/** A Leads package's price for the cycle (yearly = the full yearly amount). PURE. */
export function leadsPackagePrice(row: SparkLeads | null | undefined, key: LeadGenKey, cycle: SparkCycle): number | null {
  const fb = LEAD_GEN_TIERS.find((t) => t.key === key);
  if (!row) return fb ? (cycle === "annual" ? Math.round(fb.price * 12 * 0.9 * 100) / 100 : fb.price) : null;
  const v = cycle === "annual" ? row.pricing?.annual_usd : (row.pricing?.monthly_usd ?? row.monthly_usd);
  return typeof v === "number" ? v : null;
}

export function SparkLeadsCards({ leads, selected, onSelect, cycle, extraSlot }: {
  /** The catalog's `leads` (null while loading / when the catalog is not there). */
  leads: Record<string, SparkLeads> | null | undefined;
  selected: "" | LeadGenKey;
  onSelect: (k: "" | LeadGenKey) => void;
  cycle: SparkCycle;
  /** Drawn under the cards while one is picked (the extra-leads slider). */
  extraSlot?: ReactNode;
}) {
  const per = cycle === "annual" ? " a year" : " a month";
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5" data-spark-leads>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-gray-900">Leads (optional)</div>
          <p className="mt-0.5 text-xs text-gray-500">Verified local businesses for your outreach. Stops at your monthly number; never charged past it.</p>
        </div>
        {selected && (
          <button type="button" onClick={() => onSelect("")} className="text-xs text-gray-500 underline hover:text-gray-700" data-spark-leads-remove>Remove</button>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {LEAD_GEN_TIERS.map((t) => {
          const row = leads ? leads[t.key] || null : null;
          const unavailable = !!leads && !row; // the catalog loaded and has no price for it
          const price = unavailable ? null : leadsPackagePrice(row, t.key, cycle);
          const included = row?.included ?? t.leadsIncluded;
          const sel = selected === t.key;
          return (
            <button key={t.key} type="button" data-spark-leads-card={t.key} aria-pressed={sel} disabled={unavailable || price == null}
              onClick={() => onSelect(sel ? "" : t.key)}
              className={`text-left rounded-xl border-2 bg-white p-4 transition ${sel ? "shadow-md" : "border-gray-200 hover:border-gray-300"} ${unavailable || price == null ? "opacity-50 cursor-not-allowed" : ""}`}
              style={sel ? { borderColor: ACCENT } : undefined}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide" style={{ color: ACCENT }}>{t.name.split(" ")[1]}</div>
                  <div className="text-base font-bold text-gray-900">{t.name}</div>
                </div>
                {t.badge && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-white" style={{ background: ACCENT }}>{t.badge}</span>}
              </div>
              <div className="mt-2 text-xl font-bold text-gray-900">
                {price == null ? "Not available" : `+${money(price)}`}
                {price != null && <span className="ml-1 text-xs font-normal text-gray-500">{per}</span>}
              </div>
              <div className="mt-1 text-sm font-semibold" style={{ color: ACCENT }}>{included} leads a month included</div>
              <div className={`mt-3 rounded-md py-1.5 text-center text-sm font-semibold ${sel ? "bg-emerald-600 text-white" : "border border-gray-300 text-gray-700"}`}>
                {sel ? "✓ Added to SPARK" : "Add to SPARK"}
              </div>
              {t.features.map((s) => (
                <div key={s.section} className="mt-3">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: ACCENT }}>{s.section}</div>
                  <ul className="space-y-1">
                    {s.items.map((it) => <li key={it} className="flex gap-1.5 text-[12px] text-gray-700"><span style={{ color: ACCENT }}>✓</span><span>{it}</span></li>)}
                  </ul>
                </div>
              ))}
            </button>
          );
        })}
      </div>
      {selected && extraSlot}
    </div>
  );
}

export default SparkLeadsCards;
