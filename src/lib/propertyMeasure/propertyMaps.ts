/**
 * lib/propertyMeasure/propertyMaps.ts: Property Maps, the page and its words
 * (Brandon approved the mockup 3 Nov 2026: scopes-and-research/
 * MOCKUP_PROPERTY_MAPS_2026-11-03.html, four screens). PURE: no React, no fetch.
 *
 * "Measure the property" became Property Maps, a tool of its own: CRM &
 * Marketing > Sales > Property Maps lists every saved map; Map a property is
 * the same tool the deal card's Measure and the proposal builder's Property
 * Maps widget open. Catalog key spark_sales_property_measure: SPARK Pro and up
 * (Brandon, 6 Nov 2026, platform-api migration 115: "It's a SPARK feature used
 * in Design Studio ... locked unless you have SPARK Pro+"; it was any Pro plan
 * from 3 Nov, migration 114). In the document builder it is a widget in the
 * Elements list, Document Studio only, locked unless the plan answer says
 * allowed: true (propertyMapsAnswer below).
 */

export const PROPERTY_MAPS_KEY = "spark_sales_property_measure";
export const PROPERTY_MAPS_ROUTE = "/app/services/spark_sales_property_measure";

export const PROPERTY_MAPS_WORDS = Object.freeze({
  title: "Property Maps",
  subtitle: "Measure a property from above: parking lots, drives, sidewalks, lawns, roofs and fence lines. Price each shape and drop it into a proposal to win the job. Every map stays here for next season's quote.",
  newMap: "Map a property",
  savedMaps: "Saved property maps",
  inProposal: "In a quote or proposal",
  paidLookups: "Paid property lookups this month",
  find: "Find",
  findPlaceholder: "Find an address, customer, deal or proposal",
  notInQuote: "Not in a quote yet",
  head: ["Property", "Customer or deal", "What was measured", "Used in", "Measured", "Actions"],
  open: "Open",
  startQuote: "Start a quote",
  showMore: "Show more",
  empty: "No property maps yet. Click Map a property to measure your first one.",
  emptyFiltered: "No property maps match.",
  // Map a property
  back: "Property Maps",
  mapTitle: "Map a property",
  save: "Save",
  addToProposal: "Add to a proposal…",
  startProposal: "Start a proposal with these lines",
  step1: "Step 1. The property's address",
  step2: "Step 2. Keep, delete or draw the shapes",
  step3Price: "Step 3. Price each shape",
  step3Specs: "Step 3. The specs",
  attachTo: "Attach to",
  contact: "Contact or customer",
  deal: "Deal",
  proposal: "Proposal",
  none: "None yet",
  attachNote: "All optional. The map is saved either way and shows on each one you pick.",
  withOliver: "With OLIVER: each shape picks a product from your Products & Services and the price fills in.",
  withoutOliver: "Without OLIVER: Property Maps returns the specs: every shape with its size, plus the map picture, ready for you to price or hand to whoever quotes.",
  pictureTitle: "The picture that goes with the quote",
  pictureBox: "Add this picture to the proposal, with each shape's size labeled",
  // D-MEASURE-START-UNCLEAR (the walk's step 13): what the map says before a property is found.
  startHere: "Start here: type the address above and click Find the property.",
  findFirst: "Find the property first.",
  pickProposal: "Pick the proposal to add these lines to",
});

/** Prices from Products & Services with OLIVER; the specs without it. PURE. */
export type PricingMode = "price" | "specs";
export function pricingModeOf(ownedProducts: Iterable<string> | null | undefined): PricingMode {
  for (const p of ownedProducts || []) if (String(p).toLowerCase() === "oliver") return "price";
  return "specs";
}

/** The Property Maps list's address, from its filters and page. PURE. */
export function mapsListPath(opts: { find?: string | null; unquoted?: boolean; offset?: number; limit?: number } = {}): string {
  const q = new URLSearchParams();
  const find = String(opts.find || "").trim();
  if (find) q.set("q", find);
  if (opts.unquoted) q.set("unquoted", "1");
  q.set("limit", String(opts.limit || 50));
  if (opts.offset) q.set("offset", String(opts.offset));
  return `/property-measure/list?${q.toString()}`;
}

export interface MapsRow {
  measure_id: string;
  address: string;
  deal_id: number | null; deal_title: string | null;
  contact_id: string | null; contact_name: string | null;
  proposal_id: string | null; proposal_title: string | null; proposal_number: string | null; proposal_status?: string | null;
  measured: Array<{ name: string; kind: string; size: string }>;
  has_exhibit: boolean;
  updated_at: string; created_at?: string;
}

/** "3800 Merle Hay Rd" over "Des Moines, IA". PURE. */
export function addressLines(address: string): [string, string] {
  const parts = String(address || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length <= 1) return [parts[0] || "", ""];
  return [parts[0], parts.slice(1, 4).join(", ")];
}

/** The Customer or deal cell: the deal first (it names the person), else the person. PURE. */
export function customerOrDeal(r: Pick<MapsRow, "deal_title" | "contact_name">): string {
  return r.deal_title || r.contact_name || "";
}

/** "Parking lot 51,295 sq ft · Roof 453,639 sq ft". PURE. */
export function measuredWords(r: Pick<MapsRow, "measured">): string {
  return (r.measured || []).map((m) => `${m.name}${m.size ? ` ${m.size}` : ""}`).join(" · ");
}

/** The Used in cell. PURE. */
export function usedInWords(r: Pick<MapsRow, "proposal_id" | "proposal_title" | "proposal_number">): string {
  if (!r.proposal_id) return PROPERTY_MAPS_WORDS.notInQuote;
  const name = r.proposal_title || r.proposal_number || "a proposal";
  return `Proposal: ${name}`;
}

/** "Nov 3, 2026". PURE. */
export function measuredOn(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export interface LookupsAnswer {
  allowance: number; used_this_month: number; left_this_month: number; pack_left: number;
  map?: { period: string; maps_run: number; esri_tiles: number; mapbox_tiles: number; street_tiles: number } | null;
}

/** "0 of 50" (and what was bought). PURE. */
export function lookupsWords(u: LookupsAnswer | null): string {
  if (!u) return "-";
  return `${u.used_this_month} of ${u.allowance}${u.pack_left ? `, ${u.pack_left} bought` : ""}`;
}

/** The business's own month of maps: maps run, satellite tiles, street map tiles. PURE. */
export function mapMonthWords(u: LookupsAnswer | null): string | null {
  const m = u?.map;
  if (!m) return null;
  const n = (x: number) => Number(x || 0).toLocaleString("en-US");
  const satellite = (m.esri_tiles || 0) + (m.mapbox_tiles || 0);
  return `This month: ${n(m.maps_run)} map${m.maps_run === 1 ? "" : "s"} run, ${n(satellite)} satellite tile${satellite === 1 ? "" : "s"}, ${n(m.street_tiles)} street map tile${m.street_tiles === 1 ? "" : "s"} (free).`;
}

/** What the deal card, the builder or a list row hands the Map a property page (router state, never the address bar). */
export interface MapPreset {
  deal?: { dealId: number; title?: string | null; personName?: string | null } | null;
  contact?: { contactId: string; name: string } | null;
  proposal?: { proposalId: string; title: string } | null;
  /** The address to open on (Ask ARGUS's "Measure it on the map" for a customer's service address). */
  address?: string | null;
}

/** The plan Property Maps comes with (platform-api migration 115). */
export const PROPERTY_MAPS_NEEDS = "SPARK Pro";

/**
 * The plan words for Property Maps: the catalog's `needs` when it names SPARK
 * (SPARK Pro today; SPARK Business if Brandon ever moves it), else SPARK Pro.
 * Never "a Pro plan", "any Pro plan" or "a higher plan": OLIVER Pro or ARION
 * Pro alone does not open it. PURE.
 */
export function propertyMapsNeeds(needs?: string | null): string {
  const n = String(needs ?? "").trim();
  return /\bSPARK\b/.test(n) ? n : PROPERTY_MAPS_NEEDS;
}

/** The button words when the plan does not include Property Maps: the catalog's `needs`. PURE. */
export function lockedButtonWords(label: string, needs: string): string {
  return `${label}: comes with ${propertyMapsNeeds(needs)}`;
}

/** The kind of the Property Maps tile in the document builder's Elements list. */
export const PROPERTY_MAPS_TILE_KIND = "property_maps";

export interface PropertyMapsAnswer {
  /** Only a plan answer of allowed: true opens it. */
  open: boolean;
  /** The plan answered (allowed true or false); false while it is unknown. */
  decided: boolean;
  /** The plan it comes with, in the words a person reads. */
  needs: string;
  /** Why it is locked, for the tile and the deal card; null when open. */
  sentence: string | null;
}

/**
 * IS PROPERTY MAPS OPEN FOR THIS BUSINESS? One answer for the document
 * builder's tile and the deal card's Measure (Brandon, 6 Nov 2026).
 *
 * Reads the platform's entry, features[spark_sales_property_measure]. Only
 * allowed === true opens it: a decided no names the plan, and an answer that
 * is not in yet (no entry, allowed null) stays locked too, so an undecided
 * answer never opens the tool that can spend (the paid lookup meter in
 * oliver-api refuses undecided as well). PURE.
 */
export function propertyMapsAnswer(
  entry: { allowed?: boolean | null; needs?: string | null } | null | undefined,
): PropertyMapsAnswer {
  const needs = propertyMapsNeeds(entry?.needs);
  if (entry?.allowed === true) return { open: true, decided: true, needs, sentence: null };
  if (entry?.allowed === false) {
    return { open: false, decided: true, needs, sentence: `Not on your plan. Property Maps comes with ${needs} and above, under Settings > Plan & Pricing.` };
  }
  return { open: false, decided: false, needs, sentence: `Your plan is still being checked. Property Maps comes with ${needs} and above; try again in a moment.` };
}
