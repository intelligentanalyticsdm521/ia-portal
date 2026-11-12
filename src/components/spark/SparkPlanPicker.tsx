// components/spark/SparkPlanPicker.tsx - "pick your volume, then pick your features".
//
// Brandon approved 12 Nov 2026 (SCOPE_SPARK_PLANS_SIGNUP_2026-11-12; mockup
// walks/MOCKUP_SPARK_PLANS_SIGNUP_2026-11-12.html, artifact TjncHSvqJWfZH7p8kaAcZz). ONE picker,
// drawn on the sign-up SPARK step and on Plan & Pricing > SPARK > Manage plan, row for row:
//   header (title, words, Monthly / "Yearly, save 10%")
//   the Free card ("$0 forever, no card")
//   "or pick a paid plan"
//   1. How much you send: the slider, its price, the stops, and the emails / contacts / texts
//   2. Which features: Standard +$0 included / Pro / Business, features only ("Your plan" pill)
//   (sign-up: the Leads cards, none selected)
//   the total box, live.
// Prices and amounts: lib/sparkPlans.ts (the live catalog, then the fallback table).
import type { ReactNode } from "react";
import type { SignupCatalog } from "../../lib/signupCheckout";
import { brandColor } from "../../config/brand";
import {
  SPARK_FREE_CARD, SPARK_TIER_CARDS, SPARK_TIERS, money, num, sparkPlanTotal, sparkTierPrice, sparkVolumePrice, sparkVolumeRows,
  type SparkCycle, type SparkPlanChoice, type SparkTierKey,
} from "../../lib/sparkPlans";

const ACCENT = brandColor("#EF6C33");

export interface SparkPlanPickerProps {
  catalog: SignupCatalog | null;
  cycle: SparkCycle;
  onCycleChange: (c: SparkCycle) => void;
  choice: SparkPlanChoice;
  onChoiceChange: (c: SparkPlanChoice) => void;
  /** Manage plan: what the business has now ("Your plan", "Now: $X a month"). */
  current?: { free: boolean; volume: string | null; tier: SparkTierKey | null; monthly: number | null } | null;
  title?: string;
  sub?: string;
  /** An add-on line in the total (the Leads package). */
  extra?: { label: string; monthly: number; annual: number } | null;
  /** Drawn after the feature cards, inside the paid section (sign-up: the Leads cards). */
  addOns?: ReactNode;
}

export function SparkPlanPicker({ catalog, cycle, onCycleChange, choice, onChoiceChange, current = null, title, sub, extra = null, addOns }: SparkPlanPickerProps) {
  const rows = sparkVolumeRows(catalog);
  const volIndex = Math.max(0, rows.findIndex((r) => r.key === choice.volume));
  const v = rows[volIndex] || rows[0];
  const y = cycle === "annual";
  const per = y ? " a year" : " a month";
  const texts = choice.tier !== "standard";
  const total = sparkPlanTotal(catalog, choice, cycle, extra, current);
  const pick = (c: Partial<SparkPlanChoice>) => onChoiceChange({ ...choice, ...c });
  const vPrice = sparkVolumePrice(v, cycle);

  return (
    <div className="space-y-4" data-spark-plan-picker>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {(title || sub) ? (
          <div className="min-w-0">
            {title && <h3 className="text-xl font-bold text-gray-900">{title}</h3>}
            {sub && <p className="mt-1 text-sm text-gray-600 max-w-[72ch]">{sub}</p>}
          </div>
        ) : <span />}
        <div className="inline-flex rounded-full border border-gray-200 bg-white overflow-hidden" role="group" aria-label="Billing">
          <button type="button" data-cycle="monthly" onClick={() => onCycleChange("monthly")}
            className={`px-4 py-1 text-sm font-semibold ${!y ? "bg-gray-900 text-white" : "text-gray-600"}`}>Monthly</button>
          <button type="button" data-cycle="annual" onClick={() => onCycleChange("annual")}
            className={`px-4 py-1 text-sm font-semibold ${y ? "bg-gray-900 text-white" : "text-gray-600"}`}>Yearly, save 10%</button>
        </div>
      </div>

      {/* Free */}
      <button type="button" data-spark-free onClick={() => pick({ free: true })}
        className={`w-full text-left rounded-xl p-4 border-2 bg-white transition ${choice.free ? "shadow-md" : "border-gray-200 hover:border-gray-300"}`}
        style={choice.free ? { borderColor: ACCENT } : undefined}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500">Free</span>
              {current?.free && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Your plan</span>}
              <span className="text-2xl font-bold text-gray-900">$0<span className="ml-1 text-sm font-normal text-gray-500">forever, no card</span></span>
            </div>
            <ul className="grid gap-x-4 gap-y-1 text-[13px] text-gray-700 sm:grid-cols-2">
              {SPARK_FREE_CARD.features.map((f) => <li key={f} className="flex gap-1.5"><span style={{ color: ACCENT }}>✓</span><span>{f}</span></li>)}
              {SPARK_FREE_CARD.no.map((f) => <li key={f} className="flex gap-1.5 text-gray-500"><span>–</span><span>{f}</span></li>)}
            </ul>
          </div>
          <span className="text-xs text-gray-500 max-w-[24ch]">{SPARK_FREE_CARD.side}</span>
        </div>
      </button>

      <div className="flex items-center gap-3 text-xs font-semibold text-gray-500">
        <span className="h-px flex-1 bg-gray-200" />or pick a paid plan<span className="h-px flex-1 bg-gray-200" />
      </div>

      <div className={`space-y-4 transition-opacity ${choice.free ? "opacity-60" : ""}`} data-spark-paid>
        {/* 1. How much you send */}
        <div className={`rounded-xl border-2 bg-white p-4 space-y-3 ${choice.free ? "border-gray-200" : ""}`}
          style={!choice.free ? { borderColor: ACCENT } : undefined}
          onClick={() => { if (choice.free) pick({ free: false }); }}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="spark-volume-range" className="font-bold text-gray-900">1. How much you send</label>
            <span className="font-bold text-gray-900" data-spark-volume-price>
              {vPrice == null ? "Not available yearly" : money(vPrice)}
              {vPrice != null && <span className="text-sm font-normal text-gray-500">{per}</span>}
            </span>
          </div>
          <input id="spark-volume-range" type="range" min={0} max={rows.length - 1} step={1} value={volIndex}
            aria-label="Email volume a month"
            onChange={(e) => pick({ free: false, volume: rows[Number(e.target.value)].key })}
            className="w-full" style={{ accentColor: ACCENT }} />
          <div className="flex justify-between text-[11px] text-gray-400">
            {rows.map((r, i) => (
              <button key={r.key} type="button" onClick={() => pick({ free: false, volume: r.key })}
                className={i === volIndex ? "font-bold" : "hover:text-gray-700"} style={i === volIndex ? { color: ACCENT } : undefined}>{r.key}</button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-gray-50 px-3 py-2"><b className="block text-lg text-gray-900" data-spark-emails>{num(v.emails)}</b><span className="text-xs text-gray-500">emails a month</span></div>
            <div className="rounded-lg bg-gray-50 px-3 py-2"><b className="block text-lg text-gray-900" data-spark-contacts>{num(v.contacts)}</b><span className="text-xs text-gray-500">contacts</span></div>
            <div className="rounded-lg bg-gray-50 px-3 py-2"><b className={`block text-lg text-gray-900 ${texts ? "" : "opacity-50"}`} data-spark-texts>{num(v.texts)}</b><span className="text-xs text-gray-500">{texts ? "texts a month" : "texts a month, with Pro or Business"}</span></div>
          </div>
        </div>

        {/* 2. Which features */}
        <div className="font-bold text-gray-900">2. Which features</div>
        <div className="grid gap-3 md:grid-cols-3">
          {SPARK_TIERS.map((k) => {
            const card = SPARK_TIER_CARDS[k];
            const price = sparkTierPrice(catalog, k, cycle);
            const unavailable = price == null;
            const sel = !choice.free && choice.tier === k;
            return (
              <button key={k} type="button" data-spark-tier={k} disabled={unavailable}
                onClick={() => pick({ free: false, tier: k })}
                className={`text-left rounded-xl p-4 border-2 bg-white transition ${sel ? "shadow-md" : "border-gray-200 hover:border-gray-300"} ${unavailable ? "opacity-50 cursor-not-allowed" : ""}`}
                style={sel ? { borderColor: ACCENT } : undefined}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-gray-500">{card.name}</span>
                  {current && !current.free && current.tier === k && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Your plan</span>}
                </div>
                <div className="mt-1 text-2xl font-bold text-gray-900">
                  {k === "standard" ? "+$0" : unavailable ? "Not available" : `+${money(price)}`}
                  <span className="ml-1 text-sm font-normal text-gray-500">{k === "standard" ? "included" : unavailable ? "" : per}</span>
                </div>
                <ul className="mt-3 space-y-1 text-[13px] text-gray-700">
                  {card.features.map((f) => <li key={f} className="flex gap-1.5"><span style={{ color: ACCENT }}>✓</span><span>{f}</span></li>)}
                  {card.no.map((f) => <li key={f} className="flex gap-1.5 text-gray-500"><span>–</span><span>{f}</span></li>)}
                </ul>
              </button>
            );
          })}
        </div>
      </div>

      {addOns}

      {/* The total */}
      <div className="rounded-xl bg-[#0B1C24] p-4 text-white space-y-1" aria-live="polite" data-spark-total>
        {total.free ? (
          <div className="flex justify-between gap-3"><span className="text-white/70">SPARK</span><span className="font-bold">Free</span></div>
        ) : null}
        {total.lines.map((l) => (
          <div key={l.label} className="flex justify-between gap-3">
            <span className="text-white/70">{l.label}</span>
            <span className="font-bold whitespace-nowrap">{l.plus ? (l.amount ? `+${money(l.amount)}` : "+$0") : `${money(l.amount)}${total.free ? per : ""}`}</span>
          </div>
        ))}
        <div className="flex justify-between gap-3 pt-1">
          <span className="text-white/70">{total.totalLabel}</span>
          <span className="text-2xl font-bold" data-spark-total-amount>{money(total.total)}</span>
        </div>
        {total.yearlyNote && <div className="text-xs text-white/70">{total.yearlyNote}</div>}
        {total.nowNote && <div className="text-xs text-white/70">{total.nowNote}</div>}
      </div>
    </div>
  );
}

export default SparkPlanPicker;
