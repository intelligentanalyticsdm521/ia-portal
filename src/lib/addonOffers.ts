// lib/addonOffers.ts - the words and numbers of Plan & Pricing > Add-ons (item 3.8), PURE.
//
// Built to walks/MOCKUP_ADDON_PURCHASE_2026-11-10.html (sections 1 to 5). Every price, every tier and
// "who may buy" comes from oliver-api GET /addons/offers (the feature catalog, lib/addonPurchase.js
// listAddons); nothing here holds a price (feedback_catalog_exists_extend_it). The money of a change is
// POST /addons/quote's (Stripe's own preview when it can be read). Where the mockup and the approved
// pricing (SCOPE_GETIDA_PRICING_v5_2026-11-15) disagree, the pricing wins: a row the catalog marks
// coming soon (Digital Marketing, IDA Shop until its price is live) says Coming soon with its price.
//
// Words shown to the business: American spelling, no em or en dashes, never "tenant" or "credits"
// (test/addon-purchase-screens.test.mjs reads them).

export type AddonProduct = "oliver" | "arion" | "spark" | "stella";
export type AddonSale = "flat" | "quantity" | "rung";

export interface AddonOffer {
  key: string;
  name: string;
  product: AddonProduct;
  sale: AddonSale;
  unit_words: string | null;
  unlocks: string;
  family: string | null;
  rung: string | null;
  shared_with: string | null;
  price_cents: number | null;
  units: number;
  availability: string | null;
  buyable_tiers: string[];
  included_from: string | null;
  on_sale: boolean;
  held: { quantity: number; unit_cents: number | null } | null;
  refused?: { code: string; message: string };
}

export interface AddonFit { key: string; problem: "included" | "below_tier" | "no_product"; quantity: number }

export interface AddonOffers {
  items: AddonOffer[];
  products?: Partial<Record<AddonProduct, { owned: boolean; tier: string | null }>>;
  fit: AddonFit[];
  billing_read: boolean;
  mode: "dry_run" | "apply";
}

export interface AddonQuote {
  action: "buy" | "remove";
  key: string;
  name: string;
  product: AddonProduct;
  product_name?: string;
  sale?: AddonSale;
  quantity: number;
  quantity_after: number;
  unit_words?: string | null;
  unit_cents: number;
  grandfathered?: boolean;
  monthly_before_cents: number;
  monthly_after_cents: number;
  due_now_cents?: number;
  due_now_charge_cents?: number;
  due_now_credit_cents?: number;
  next_bill_credit_cents?: number;
  next_bill_at?: string | null;
  where?: "existing_item" | "existing_subscription" | "checkout";
  replaces?: string | null;
  ends?: "now" | "period_end";
  ends_at?: string | null;
  proration_date: number;
  good_until: number;
  mode: "dry_run" | "apply";
}

export const PRODUCT_NAMES: Record<AddonProduct, string> = { oliver: "OLIVER", arion: "ARION", spark: "SPARK", stella: "STELLA" };
export const TIER_NAMES: Record<string, string> = { lite: "Free", standard: "Standard", pro: "Pro", business: "Business", enterprise: "Enterprise" };
/** The product cards of the Add-ons section, in the mockup's order. STELLA's one add-on (bank sync) is
 *  bought on the STELLA card above (StellaPlanCardDetails), its one home. */
export const ADDON_PRODUCTS: AddonProduct[] = ["oliver", "arion", "spark"];
/** Each product's own plan page (the "Move back to Business" link). */
export const PLAN_PAGE: Record<AddonProduct, string> = {
  oliver: "/app/services/oliver_usage", arion: "/app/services/arion_usage", spark: "/app/services/spark_usage", stella: "/app/settings/plan-pricing",
};

/** The order of the rows inside each product card (the mockup's), then anything else the catalog adds. */
const ORDER = [
  "oliver_additional_seats", "oliver_crew_members", "oliver_booking_pages_addon", "oliver_extra_storage",
  "arion_custom_domain_addon", "arion_extra_mailbox", "digital_marketing", "arion_extra_website", "arion_online_store", "arion_extra_storage",
  "spark_texting_addon", "spark_extra_sender", "spark_newsletter_addon", "spark_sending_domain_addon",
];

/** "$14.99", "-$50.00", "$1,500.00". PURE. */
export function money(cents: number | null | undefined): string {
  if (!Number.isInteger(cents)) return "";
  const c = cents as number;
  const a = Math.abs(c);
  const whole = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${c < 0 ? "-" : ""}$${whole}.${String(a % 100).padStart(2, "0")}`;
}

/** "Dec 10" from an ISO date (UTC, the billing date). PURE. */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

const tierName = (t: string | null | undefined) => TIER_NAMES[String(t || "").toLowerCase()] || "";

/** The name inside its product's card: "Extra storage (OLIVER)" reads "Extra storage" there. PURE. */
export function cardName(o: Pick<AddonOffer, "name">): string {
  return String(o.name || "").replace(/\s*\((OLIVER|ARION|SPARK|STELLA)\)$/, "");
}

/** "Extra user" -> "Extra users", "Extra mailbox" -> "Extra mailboxes"; storage and texts stay. PURE. */
export function plural(name: string): string {
  const n = String(name || "");
  if (/(storage|s)$/i.test(n)) return n;
  if (/x$/i.test(n)) return `${n}es`;
  return `${n}s`;
}

/** "Booking pages" and "Texts" read as more than one ("are", "stay"); "Extra storage" as one. PURE. */
export function isPlural(name: string): boolean {
  return /[^s]s$/i.test(String(name || "").trim());
}

/** The unit a price is "per": "each", "per 100 GB", "per pack". PURE. */
export function perWords(unitWords: string | null | undefined): string {
  const u = String(unitWords || "");
  if (/100 GB/i.test(u)) return "per 100 GB";
  if (/pack/i.test(u)) return "per pack";
  return "each";
}

/** The row's price words: "$15.00 a month each", "$4.99 a month per 100 GB", "$9.99 a month". PURE. */
export function priceWords(o: Pick<AddonOffer, "sale" | "price_cents" | "unit_words">): string {
  if (!Number.isInteger(o.price_cents)) return "";
  const base = `${money(o.price_cents)} a month`;
  return o.sale === "quantity" ? `${base} ${perWords(o.unit_words)}` : base;
}

export type RowAction = { kind: "add" | "change" | "remove" | "choose"; label: string; primary: boolean } | { kind: "disabled"; label: string; primary: false };
export type RowPill = { text: string; tone: "on" | "off" };

export interface AddonRow {
  key: string;
  name: string;
  desc: string;
  price: string;
  action: RowAction | null;
  pill: RowPill | null;
  /** The offers behind a family row (Digital Marketing's three levels), lowest first. */
  rungs?: AddonOffer[];
  offer: AddonOffer;
}

/** The pill and button for a row the catalog refuses. PURE. */
function refusedView(o: AddonOffer, product: { tier: string | null } | undefined): { pill: RowPill | null; action: RowAction | null; showPrice: boolean } {
  const code = o.refused?.code || "";
  if (code === "included") return { pill: { text: `Included in ${tierName(product?.tier) || PRODUCT_NAMES[o.product]}`, tone: "on" }, action: null, showPrice: false };
  // The mockup (updated 16 Nov 2026): "Not on Free" for the plan the business is on.
  if (code === "needs_tier") return { pill: { text: tierName(product?.tier) ? `Not on ${tierName(product?.tier)}` : `Comes with ${PRODUCT_NAMES[o.product]} ${tierName(o.buyable_tiers[0]) || ""}`.trim(), tone: "off" }, action: null, showPrice: false };
  if (code === "needs_domain") return { pill: null, action: { kind: "disabled", label: "Add the custom domain first", primary: false }, showPrice: true };
  if (code === "coming_soon") return { pill: { text: "Coming soon", tone: "off" }, action: null, showPrice: true };
  if (code === "held") return { pill: { text: "On your plan", tone: "on" }, action: null, showPrice: false };
  if (code === "plan_unread") return { pill: { text: "Could not be read", tone: "off" }, action: null, showPrice: true };
  return { pill: { text: "Not for sale yet", tone: "off" }, action: null, showPrice: true };
}

/** One row of a product card. PURE. */
export function addonRow(o: AddonOffer, product?: { tier: string | null }, canBill = true): AddonRow {
  const name = cardName(o);
  let desc = o.unlocks || "";
  if (o.key === "arion_custom_domain_addon" && o.shared_with) desc = `${desc} One purchase covers both.`;
  const held = o.held && o.held.quantity > 0 ? o.held : null;
  let action: RowAction | null = null;
  let pill: RowPill | null = null;
  let price = priceWords(o);
  if (held && o.sale === "quantity") {
    desc = `${desc} You have ${held.quantity}.`;
    if (Number.isInteger(held.unit_cents)) price = `${money(held.unit_cents)} a month ${perWords(o.unit_words)}`;
    action = { kind: "change", label: "Change", primary: false };
  } else if (held) {
    pill = { text: "On your plan", tone: "on" };
    if (Number.isInteger(held.unit_cents)) price = `${money(held.unit_cents)} a month`;
    action = { kind: "remove", label: "Remove", primary: false };
  } else if (o.on_sale) {
    action = { kind: "add", label: "Add", primary: true };
  } else {
    const r = refusedView(o, product);
    pill = r.pill;
    action = r.action;
    if (!r.showPrice) price = "";
  }
  if (!canBill && action && action.kind !== "disabled") action = null;
  return { key: o.key, name, desc: desc.trim(), price, action, pill, offer: o };
}

/** The Digital Marketing row: its three levels as one row, the way the mockup draws it. PURE. */
export function familyRow(rungs: AddonOffer[], product?: { tier: string | null }, canBill = true): AddonRow {
  const list = [...rungs];
  const first = list[0];
  const label = (o: AddonOffer) => String(o.rung || "").replace(/^./, (c) => c.toUpperCase());
  const counts = list.map((o, i) => `${label(o)} ${o.units}${i === 0 ? ` campaign${o.units === 1 ? "" : "s"}` : ""}`).join(", ");
  const heldRung = list.find((o) => o.held && o.held.quantity > 0) || null;
  let desc = `${counts}. Your ad budget stays on your own ad account.`;
  if (heldRung) desc = `You're on ${label(heldRung)}. ${desc}`;
  const prices = list.map((o) => o.price_cents);
  const price = prices.every((p) => Number.isInteger(p)) ? `${prices.map((p) => money(p)).join(" / ")} a month` : "";
  let action: RowAction | null = null;
  let pill: RowPill | null = null;
  if (heldRung) action = { kind: "change", label: "Change", primary: false };
  else if (list.some((o) => o.on_sale)) action = { kind: "choose", label: "Choose", primary: true };
  else {
    const r = refusedView(first, product);
    pill = r.pill;
    action = r.action;
  }
  if (!canBill && action && action.kind !== "disabled") action = null;
  return { key: first.family || "digital_marketing", name: "Digital Marketing", desc, price, action, pill, rungs: list, offer: heldRung || first };
}

/**
 * Each product card's rows, in the mockup's order: only products the business has, the Digital
 * Marketing levels as one row, and SPARK's own sending domain only when the business has no ARION
 * (with ARION it is ARION's custom domain row: one purchase covers both). PURE.
 */
export function productCards(offers: AddonOffers | null, canBill = true): Array<{ product: AddonProduct; name: string; tier: string | null; rows: AddonRow[] }> {
  if (!offers) return [];
  const owned = (p: AddonProduct) => {
    const n = offers.products?.[p];
    if (n) return n.owned === true;
    // An older answer without products: a product is held when no row of it says "add the product first".
    const mine = offers.items.filter((o) => o.product === p);
    return mine.length > 0 && !mine.every((o) => o.refused?.code === "needs_product");
  };
  const out: Array<{ product: AddonProduct; name: string; tier: string | null; rows: AddonRow[] }> = [];
  for (const p of ADDON_PRODUCTS) {
    if (!owned(p)) continue;
    const prod = offers.products?.[p];
    const mine = offers.items.filter((o) => o.product === p && o.refused?.code !== "needs_product");
    const rows: AddonRow[] = [];
    const families = new Map<string, AddonOffer[]>();
    for (const o of mine) {
      if (o.family) { families.set(o.family, [...(families.get(o.family) || []), o]); continue; }
      if (o.key === "spark_sending_domain_addon" && owned("arion")) continue;
      rows.push(addonRow(o, prod, canBill));
    }
    for (const [, rungs] of families) rows.push(familyRow(rungs, prod, canBill));
    const at = (k: string) => { const i = ORDER.indexOf(k); return i < 0 ? ORDER.length : i; };
    rows.sort((a, b) => at(a.key) - at(b.key));
    out.push({ product: p, name: PRODUCT_NAMES[p], tier: prod?.tier || null, rows });
  }
  return out;
}

/** A plan-change notice (section 4): what the plan now says about an add-on still on the bill. PURE. */
export function fitNotice(f: AddonFit, offers: AddonOffers): { key: string; text: string; remove: string; moveBack: { label: string; to: string } | null } | null {
  const o = offers.items.find((x) => x.key === f.key);
  if (!o) return null;
  const name = cardName(o);
  const prodName = PRODUCT_NAMES[o.product];
  const tier = offers.products?.[o.product]?.tier || null;
  const monthly = o.held && Number.isInteger(o.held.unit_cents) ? money((o.held.unit_cents as number) * (o.held.quantity || 1)) : "";
  const are = isPlural(name) ? "are" : "is";
  if (f.problem === "included") {
    return {
      key: f.key,
      text: `${name} ${are} now included in your ${prodName} ${tierName(tier)} plan.${monthly ? ` You're still paying ${monthly} a month for the add-on.` : ""}`,
      remove: "Remove the add-on", moveBack: null,
    };
  }
  if (f.problem === "below_tier") {
    const needs = tierName(o.buyable_tiers[0]);
    return {
      key: f.key,
      text: `Your ${name.toLowerCase()} needs ${prodName} ${needs}. You're on ${tierName(tier)}, so it is still on your bill${monthly ? ` at ${monthly} a month` : ""}.`,
      remove: "Remove it", moveBack: needs ? { label: `Move back to ${needs}`, to: PLAN_PAGE[o.product] } : null,
    };
  }
  return {
    key: f.key,
    text: `You no longer have ${prodName}. ${name} is still on your bill${monthly ? ` at ${monthly} a month` : ""}.`,
    remove: "Remove it", moveBack: null,
  };
}

/** The dialog's title. PURE. */
export function dialogTitle(q: AddonQuote, replacesName: string | null = null): string {
  const name = cardName(q);
  if (q.action === "remove") {
    if (q.sale === "quantity") return `Remove ${q.quantity} ${(q.quantity === 1 ? name : plural(name)).toLowerCase()}`;
    return `Remove ${name}`;
  }
  if (q.replaces && replacesName) {
    const rung = (s: string) => s.replace(/^Digital Marketing\s+/, "");
    return `Digital Marketing: ${rung(replacesName)} to ${rung(name)}`;
  }
  if (q.sale === "quantity") return plural(name);
  if (q.key === "arion_custom_domain_addon" || q.key === "spark_sending_domain_addon") return "Add the custom domain";
  return `Add ${name}`;
}

/** The rows of the dialog's table: [words, amount, bold]. PURE. */
export function quoteLines(q: AddonQuote, replacesName: string | null = null): Array<[string, string, boolean]> {
  const name = cardName(q);
  const date = shortDate(q.action === "remove" ? q.ends_at : q.next_bill_at);
  if (q.action === "remove") {
    if (q.ends === "period_end") return [];
    return [
      [`Your ${plural(name).toLowerCase()} from now`, `${money(q.monthly_after_cents)} a month`, false],
      ["Unused time that comes off your next bill", money(q.next_bill_credit_cents ?? 0), false],
    ];
  }
  if (q.where === "checkout") return [["Today (your first month)", money(q.due_now_cents ?? 0), true]];
  const from = date ? `from ${date}` : "from your next bill";
  if (q.replaces && replacesName) {
    const rung = (s: string) => s.replace(/^Digital Marketing\s+/, "");
    return [
      [`${rung(name)} for the rest of this period`, money(q.due_now_charge_cents ?? q.due_now_cents ?? 0), false],
      [`${rung(replacesName)} you won't use`, money(-(q.due_now_credit_cents ?? 0)), false],
      ["Today", money(q.due_now_cents ?? 0), true],
      [from.replace(/^f/, "F"), `${money(q.monthly_after_cents)} a month`, false],
    ];
  }
  if (q.sale === "quantity") {
    return [
      ["Today, for the rest of this period", money(q.due_now_cents ?? 0), true],
      [`${plural(name)} ${from} (${q.quantity_after} x ${money(q.unit_cents)})`, `${money(q.monthly_after_cents)} a month`, false],
    ];
  }
  return [
    [`Today, for the rest of this billing period${date ? ` (to ${date})` : ""}`, money(q.due_now_cents ?? 0), true],
    [`${name} ${from}`, `${money(q.monthly_after_cents)} a month`, false],
  ];
}

/** The line above the table. PURE. */
export function quoteLead(q: AddonQuote): string {
  if (q.action === "remove") {
    if (q.ends === "period_end") {
      const many = isPlural(cardName(q));
      return `${cardName(q)} ${many ? "stay" : "stays"} on until ${shortDate(q.ends_at) || "the end of this billing period"}, then ${many ? "end" : "ends"}. Nothing more is charged.`;
    }
    return "";
  }
  const each = q.sale === "quantity" ? ` ${perWords(q.unit_words)}` : "";
  if (q.where === "checkout") {
    const covers = q.key === "arion_custom_domain_addon" || q.key === "spark_sending_domain_addon" ? " Covers your website domain and your SPARK sending domain." : "";
    return `${money(q.unit_cents)} a month${each}.${covers}`;
  }
  if (q.sale === "quantity" || q.replaces) return "";
  return `${money(q.unit_cents)} a month, on your ${PRODUCT_NAMES[q.product]} bill.`;
}

/** The main button of the dialog. PURE. */
export function confirmLabel(q: AddonQuote): string {
  if (q.action === "remove") return q.ends === "period_end" ? `Remove on ${shortDate(q.ends_at) || "the end of the period"}` : "Remove";
  if (q.where === "checkout") return "Continue to payment";
  return `${q.replaces ? "Switch" : "Add"} for ${money(q.due_now_cents ?? 0)} today`;
}

/** "You keep your price of $12.00 a user." when more units go on at an older price. PURE. */
export function keepPriceWords(q: AddonQuote): string | null {
  if (q.action !== "buy" || !q.grandfathered) return null;
  const unit = String(q.unit_words || "unit").replace(/^100 GB block$/, "100 GB");
  return `You keep your price of ${money(q.unit_cents)} a${/^[aeio]/i.test(unit) ? "n" : ""} ${unit}.`;
}

/** The note under the table. PURE. */
export function chargeNote(q: AddonQuote): string {
  if (q.action === "remove") return "";
  if (q.where === "checkout") return "You'll enter your card on the next page.";
  return "Charged to the card on your plan now. If the card is declined, nothing changes.";
}

/** While buying in the app is switched off (oliver-api ADDON_BILLING_MODE is not "apply"). */
export const DRY_RUN_NOTE = "Buying add-ons here is not switched on yet. You see the real price, and nothing is charged.";
export const DRY_RUN_DONE = "Nothing was charged and nothing changed: buying add-ons here is not switched on yet. Contact us and we'll add it for you.";

/** The API's own sentence from a refused call (oliver-api answers { error: { code, message }, quote? }). PURE. */
export function refusalOf(e: unknown, fallback = "Nothing was charged and nothing changed. Try again in a minute."): { message: string; code: string | null; quote: AddonQuote | null } {
  const body = (e as { body?: unknown })?.body as { error?: { code?: string; message?: string } | string; quote?: AddonQuote } | undefined;
  const err = body?.error;
  const message = typeof err === "object" && err?.message ? err.message : fallback;
  const code = typeof err === "object" && err?.code ? err.code : (typeof err === "string" ? err : null);
  return { message, code, quote: body?.quote || null };
}

/* ── Usage past the plan (section 5, Plan & Pricing > SPARK) ──────────────────── */

export interface UsageLine {
  meter: string;
  name: string;
  block_words: string;
  per_unit: boolean;
  used: number;
  included: number;
  over: number;
  quantity: number;
  units: number | null;
  unit_price_cents: number | null;
  amount_cents: number | null;
  live: boolean;
  billable: boolean;
}

export interface UsageSoFar {
  period: string;
  lines: UsageLine[];
  billable_cents: number;
  counted_cents: number;
  any_live: boolean;
  all_live: boolean;
  read: { spark: "read" | "unread" | null; property_maps: "read" | "unread" | null };
  mode: "dry_run" | "apply";
}

const WHAT: Record<string, string> = { spark_extra_emails: "Emails", spark_extra_contacts: "Contacts", spark_extra_texts: "Texts", spark_postcards: "Postcards", oliver_property_maps: "Property Maps measurements" };
const n = (v: number | null | undefined) => (Number.isFinite(v) ? Number(v).toLocaleString("en-US") : "");

/** "November" from "2026-11". PURE. */
export function monthName(period: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(String(period || ""));
  if (!m) return "this month";
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
}

/** A line is on the next bill only when its row is live AND usage billing is switched on. PURE. */
export function lineBilled(l: UsageLine, mode: string): boolean {
  return l.billable === true && mode === "apply";
}

/** The table's rows: [what, used, included, billed]. PURE. */
export function usageRows(u: UsageSoFar): Array<{ what: string; used: string; included: string; billed: string; billedNow: boolean }> {
  return u.lines.map((l) => {
    const price = money(l.unit_price_cents);
    const amount = money(l.amount_cents);
    const billed = l.per_unit
      ? `${n(l.quantity)} at ${price} = ${amount}`
      : `${n(l.quantity)} x ${n(l.units)} at ${price} = ${amount}`;
    return {
      what: WHAT[l.meter] || l.name,
      used: n(l.used),
      included: l.per_unit ? "-" : n(l.included),
      billed: price && amount ? billed : "",
      billedNow: lineBilled(l, u.mode),
    };
  });
}

/** The total row and the note under it. PURE. */
export function usageTotal(u: UsageSoFar): { label: string; amount: string; note: string | null } {
  const billedNow = u.lines.filter((l) => lineBilled(l, u.mode));
  const notYet = u.lines.length - billedNow.length;
  if (billedNow.length && !notYet) return { label: "Added to your next bill", amount: money(billedNow.reduce((t, l) => t + (l.amount_cents || 0), 0)), note: null };
  if (billedNow.length) {
    return {
      label: "Added to your next bill", amount: money(billedNow.reduce((t, l) => t + (l.amount_cents || 0), 0)),
      note: "Lines marked not billed yet are counted, and nothing is charged for them.",
    };
  }
  return {
    label: "Not billed yet", amount: money(u.counted_cents),
    note: "Billing for usage past your plan is coming soon. Until then nothing is charged for it, and sends past your amount wait for next month or a bigger volume.",
  };
}

/** The footnote under the table (the mockup's, without the note to Brandon). */
export const USAGE_FOOTNOTE = "Counted in blocks: 1 to 1,000 over is one block. Contacts: the highest count in the month.";
