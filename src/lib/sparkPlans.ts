// lib/sparkPlans.ts - SPARK sold as Free + a volume slider + flat feature tiers.
//
// Brandon approved 12 Nov 2026 (knowledge-base/scopes-and-research/
// SCOPE_SPARK_PLANS_SIGNUP_2026-11-12.md; mockup walks/MOCKUP_SPARK_PLANS_SIGNUP_2026-11-12.html):
//   - the slider (the volume packs "SPARK - Standard 5k" to "500k") sets contacts, emails and
//     texts and their price on every paid plan;
//   - Standard / Pro / Business is a flat monthly fee on top, for FEATURES only
//     (+$0 / +$49.99 / +$99.99; yearly 10% off);
//   - Free is $0, no card, no slider: 500 contacts, 1,000 emails a month, no texts, no inbox.
// The prices and the volume amounts come from oliver-api GET /signup/catalog?product=spark (the
// Stripe prices, and SPARK_VOLUME_AMOUNTS = LUMEN SPARK_VOLUME_TIERS); the tables below are the
// pre-load / offline fallback only. The card wording is the approved mockup's, word for word.
// PURE: no React, no fetch (test/spark-plans-picker.test.mjs).
import type { SignupCatalog } from "./signupCheckout";
import { MANAGER_NAMES } from "./managerNames";

export type SparkTierKey = "standard" | "pro" | "business";
export type SparkCycle = "monthly" | "annual";

/** What the SPARK step / Manage plan has picked. `free` wins over volume + tier. */
export interface SparkPlanChoice { free: boolean; volume: string; tier: SparkTierKey }

export interface SparkVolumeRow { key: string; emails: number; contacts: number; texts: number; monthly: number; annual: number | null }

export const SPARK_FREE_AMOUNTS = Object.freeze({ contacts: 500, emails: 1000, texts: 0 });

const FALLBACK_VOLUMES: SparkVolumeRow[] = [
  { key: "5k", emails: 5000, contacts: 1000, texts: 100, monthly: 19.99, annual: 215.89 },
  { key: "10k", emails: 10000, contacts: 2500, texts: 150, monthly: 29.99, annual: 323.89 },
  { key: "15k", emails: 15000, contacts: 5000, texts: 200, monthly: 39.99, annual: 431.89 },
  { key: "25k", emails: 25000, contacts: 10000, texts: 300, monthly: 59.99, annual: 647.89 },
  { key: "50k", emails: 50000, contacts: 20000, texts: 500, monthly: 89.99, annual: 971.89 },
  { key: "100k", emails: 100000, contacts: 40000, texts: 1000, monthly: 129.99, annual: 1403.89 },
  { key: "150k", emails: 150000, contacts: 60000, texts: 1500, monthly: 169.99, annual: 1835.89 },
  { key: "250k", emails: 250000, contacts: 100000, texts: 2500, monthly: 229.99, annual: 2483.89 },
  { key: "350k", emails: 350000, contacts: 140000, texts: 3500, monthly: 299.99, annual: 3239.89 },
  { key: "500k", emails: 500000, contacts: 200000, texts: 5000, monthly: 399.99, annual: 4319.89 },
];

const FALLBACK_TIER_PRICE: Record<SparkTierKey, { monthly: number; annual: number }> = {
  standard: { monthly: 0, annual: 0 },
  pro: { monthly: 49.99, annual: 539.89 },
  business: { monthly: 99.99, annual: 1079.89 },
};

/** The approved card wording (mockup, 12 Nov 2026). Cards list features, never amounts. */
export const SPARK_TIER_CARDS: Record<SparkTierKey, { name: string; features: string[]; no: string[] }> = {
  standard: {
    name: "Standard",
    features: [
      "Everything in Free", "Your own sending domain", "Companies, custom fields, lifecycle and merge",
      "Lead sources and visitor tracking", "Scheduled sends and deliverability", "Newsletter Studio",
      "Conversations inbox for website chat", "Starter journeys: win-back and nurture", "Reviews hub and growth scorecard",
    ],
    no: ["Texts as an add-on"],
  },
  pro: {
    name: "Pro",
    features: [
      "Everything in Standard", "Texting, with texts in your inbox", "Segments, auto-tags and routing",
      "Landing pages, Email Studio, A/B tests", "Full journey builder, workflows, tasks, webhooks",
      "Sales pipeline, deals, forecast, proposals", "Booking page and call list", "Referral program and partners",
      "Audiences for your ads",
    ],
    no: [],
  },
  business: {
    name: "Business",
    features: [
      "Everything in Pro", "360 view, health score, scoring rules", "Journey approvals and alerts",
      "Unlimited pipelines, win/loss, manager approvals", "AI deal assistant, auto-assign, attribution",
      "NPS surveys", "More than one location", "SPARK agent included",
      // 17 Nov 2026 (Brandon): the managers are IDA Ultra, which every Business plan includes (was "A Growth Strategist plan each month" on Pro).
      `${MANAGER_NAMES.spark.name} (IDA Ultra): a plan each month, plus a monthly review`,
    ],
    no: [],
  },
};

export const SPARK_FREE_CARD = Object.freeze({
  features: [
    "500 contacts and 1,000 emails a month", "Contacts, lists and import", "Forms and QR codes",
    "Email campaigns and templates", "Opens and clicks tracked", "Replies go straight to your own email",
  ],
  no: ["No inbox and no texts", 'Sent from a shared IDA sender with a "Sent with IDA" line'],
  side: "Your own domain or Newsletter Studio: $9.99 a month each.",
});

export const SPARK_TIERS: SparkTierKey[] = ["standard", "pro", "business"];

/** The slider's stops: the catalog's volumes (with their amounts), else the fallback table. PURE. */
export function sparkVolumeRows(catalog: SignupCatalog | null | undefined): SparkVolumeRow[] {
  const fb = new Map(FALLBACK_VOLUMES.map((v) => [v.key, v]));
  const rows = (catalog?.volumes || []).map((v): SparkVolumeRow | null => {
    const monthly = v.pricing?.monthly_usd ?? v.monthly_usd;
    if (typeof monthly !== "number" || !(monthly > 0)) return null;
    const f = fb.get(v.volume);
    return {
      key: v.volume,
      emails: typeof v.emails === "number" ? v.emails : (f?.emails ?? 0),
      contacts: typeof v.contacts === "number" ? v.contacts : (f?.contacts ?? 0),
      texts: typeof v.texts === "number" ? v.texts : (f?.texts ?? 0),
      monthly,
      annual: typeof v.pricing?.annual_usd === "number" ? v.pricing.annual_usd : null,
    };
  }).filter((r): r is SparkVolumeRow => r !== null);
  return rows.length ? rows : FALLBACK_VOLUMES;
}

/** A tier's flat fee for the cycle (yearly = the full yearly amount). Standard is always +$0. PURE. */
export function sparkTierPrice(catalog: SignupCatalog | null | undefined, tier: SparkTierKey, cycle: SparkCycle): number | null {
  if (tier === "standard") return 0;
  if (!catalog?.featureAddons) return FALLBACK_TIER_PRICE[tier][cycle === "annual" ? "annual" : "monthly"];
  const row = catalog.featureAddons[tier];
  if (!row) return null; // the catalog has no price for it: that card is unavailable
  const v = cycle === "annual" ? row.pricing?.annual_usd : (row.pricing?.monthly_usd ?? row.monthly_usd);
  return typeof v === "number" ? v : null;
}

/** A volume's price for the cycle (yearly = the full yearly amount), or null when that cycle has none. PURE. */
export function sparkVolumePrice(v: SparkVolumeRow | null | undefined, cycle: SparkCycle): number | null {
  if (!v) return null;
  return cycle === "annual" ? v.annual : v.monthly;
}

export interface SparkTotalLine { label: string; amount: number; plus?: boolean }
export interface SparkTotal {
  free: boolean;
  lines: SparkTotalLine[];
  total: number;
  /** "Each month" / "Each year" (Manage plan: "Your new price, each month"). */
  totalLabel: string;
  /** Yearly only, on sign-up: "That is $X a month. Monthly would be $Y a month." */
  yearlyNote: string | null;
  /** Manage plan only: "This is your plan now." / "Now: $X a month. ..." */
  nowNote: string | null;
  /** Manage plan: the choice equals what the business has now (nothing to save). */
  same: boolean;
  available: boolean;
}

export const money = (n: number): string =>
  "$" + (Math.round(n * 100) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const num = (n: number): string => n.toLocaleString("en-US");

/**
 * The total box, as the approved mockup draws it. `extra` is an add-on line on top (the Leads
 * package: its monthly and yearly amounts). `current` is the business's plan now (Manage plan).
 * PURE.
 */
export function sparkPlanTotal(
  catalog: SignupCatalog | null | undefined,
  choice: SparkPlanChoice,
  cycle: SparkCycle,
  extra: { label: string; monthly: number; annual: number } | null = null,
  current: { free: boolean; volume: string | null; tier: SparkTierKey | null; monthly: number | null } | null = null,
): SparkTotal {
  const y = cycle === "annual";
  const extraAmt = extra ? (y ? extra.annual : extra.monthly) : 0;
  if (choice.free) {
    const lines: SparkTotalLine[] = [];
    if (extra && extraAmt) lines.push({ label: extra.label, amount: extraAmt });
    const same = !!current?.free;
    return {
      free: true, lines, total: extraAmt, totalLabel: y ? "Each year" : "Each month", yearlyNote: null,
      nowNote: current && !current.free && current.monthly != null
        ? `Now: ${money(current.monthly)} a month. Moves to Free when this period ends.`
        : (same ? "This is your plan now." : null),
      same, available: true,
    };
  }
  const rows = sparkVolumeRows(catalog);
  const v = rows.find((r) => r.key === choice.volume) || rows[0];
  const vAmt = sparkVolumePrice(v, cycle);
  const tAmt = sparkTierPrice(catalog, choice.tier, cycle);
  const available = vAmt != null && tAmt != null;
  const total = (vAmt || 0) + (tAmt || 0) + extraAmt;
  const lines: SparkTotalLine[] = [
    { label: `Volume: ${v.key} (${num(v.emails)} emails, ${num(v.contacts)} contacts)`, amount: vAmt || 0 },
    { label: `Features: ${SPARK_TIER_CARDS[choice.tier].name}`, amount: tAmt || 0, plus: true },
  ];
  if (extra && extraAmt) lines.push({ label: extra.label, amount: extraAmt, plus: true });
  const same = !!current && !current.free && current.volume === v.key && current.tier === choice.tier && !y;
  let yearlyNote: string | null = null;
  if (y && !current) {
    const monthlyAll = v.monthly + (sparkTierPrice(catalog, choice.tier, "monthly") || 0) + (extra ? extra.monthly : 0);
    yearlyNote = `That is ${money(total / 12)} a month. Monthly would be ${money(monthlyAll)} a month.`;
  }
  let nowNote: string | null = null;
  if (current) {
    nowNote = same
      ? "This is your plan now."
      : current.monthly != null ? `Now: ${money(current.monthly)} a month. The difference is prorated on your next bill.` : null;
  }
  return {
    free: false, lines, total,
    totalLabel: `${current ? "Your new price, " : ""}${y ? (current ? "each year" : "Each year") : (current ? "each month" : "Each month")}`,
    yearlyNote, nowNote, same, available,
  };
}

/** "Pro, 25k" / "Free" / "Standard" for the Plan & Pricing card. PURE. */
export function sparkPlanLabel(tier: string | null | undefined, volume: string | null | undefined): string {
  const t = String(tier || "").toLowerCase();
  if (t === "lite") return "Free";
  const name = SPARK_TIER_CARDS[t as SparkTierKey]?.name || "";
  if (!name) return volume ? `${volume} volume` : "";
  return volume ? `${name}, ${volume}` : name;
}
