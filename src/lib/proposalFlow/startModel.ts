/**
 * lib/proposalFlow/startModel.ts — the start box's rules (proposal flow,
 * approved 17 Nov 2026; mockup screens 2, 3 and 4).
 *
 * Create a proposal starts with the CUSTOMER, then the TEMPLATE, then the
 * LOCATIONS, and the proposal fills itself. Document Studio is opened by two
 * choices only: "No customer yet: make or edit a template" and "Start blank".
 *
 * Pure: no React, no fetch. The component (components/proposalFlow/
 * ProposalStart.tsx) asks this module what to show and what to send.
 */

export type StartStep = "customer" | "template" | "locations";

/** The customer as the start box shows them. */
export interface StartCustomer {
  contact_id: string;
  name: string;
  type: "individual" | "business";
  placeholder: boolean;
  location_count: number;
  contact_name: string;
  email: string;
}

/** One of the customer's locations, with its Property Maps status. */
export interface StartLocation {
  location_id: string;
  name: string;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  is_default?: boolean;
  /**
   * The location's saved map. `reviewed` is false for a map "Run N maps" made that the review step has
   * not saved yet (oliver-api migration 362; N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE): it comes back for
   * review before it fills a proposal. Missing (an older server) = reviewed.
   */
  map?: { has_map: boolean; label: string; reviewed?: boolean; measure_id?: string | null; paved_lot?: number; walks?: number };
}

const str = (v: unknown): string => (v == null ? "" : String(v)).trim();

/** "Customer 1", "Customer #12": a stand-in typed before the real name is known. Mirrors oliver-api. */
export function looksLikePlaceholderName(name: unknown): boolean {
  return /^\s*customer\s*#?\s*\d+\s*$/i.test(str(name));
}

/**
 * A row of the customer list (GET /contacts) or of the start box's own read
 * (GET /proposal-flow/customers/:id), as the start box shows it.
 *
 * Individual or Business: what the record says, else a business when it has a
 * company name. The same rule the server uses (lib/proposalFill.js
 * customerView), so the tag here and the send gate there cannot disagree.
 */
export function customerFromRow(row: Record<string, unknown> | null | undefined): StartCustomer {
  const r = row || {};
  const first = str(r.first_name);
  const last = str(r.last_name);
  const company = str(r.company_name ?? r.company);
  const person = [first, last].filter(Boolean).join(" ");
  const said = str(r.type ?? r.customer_type).toLowerCase();
  const type: StartCustomer["type"] = said === "individual" || said === "business" ? said : (company ? "business" : "individual");
  const name = str(r.name) || company || person;
  const flagged = r.placeholder === true || r.is_placeholder === true || r.is_placeholder === 1;
  const count = Array.isArray(r.locations) ? r.locations.length : Number(r.location_count ?? 0) || 0;
  return {
    contact_id: str(r.contact_id),
    name,
    type,
    placeholder: flagged || looksLikePlaceholderName(name) || looksLikePlaceholderName(person),
    location_count: count,
    contact_name: str(r.contact_name) || (looksLikePlaceholderName(person) ? "" : person),
    email: str(r.email),
  };
}

/** "Business · 4 locations", "Individual". */
export function customerBadge(c: StartCustomer): string {
  const kind = c.type === "business" ? "Business" : "Individual";
  if (c.type !== "business" || !c.location_count) return kind;
  return `${kind} · ${c.location_count} location${c.location_count === 1 ? "" : "s"}`;
}

/** The second line of a customer card: who to speak to, or what is missing. */
export function customerSubline(c: StartCustomer): string {
  const parts: string[] = [];
  parts.push(c.contact_name && c.contact_name !== c.name ? c.contact_name : (c.type === "business" && !c.contact_name ? "no contact name" : ""));
  parts.push(c.email || "no email");
  return parts.filter(Boolean).join(" · ");
}

/**
 * WHICH STEPS THIS CUSTOMER GETS (approved answer 11).
 *
 * The Locations step is for a customer with several locations. An individual,
 * and a business with one location (or none yet), go from the template
 * straight to the filled proposal: there is nothing to tick.
 */
export function stepsFor(customer: StartCustomer | null, locationCount: number): StartStep[] {
  const steps: StartStep[] = ["customer", "template"];
  if (customer && customer.type === "business" && locationCount >= 2) steps.push("locations");
  return steps;
}

/** The step after this one, or null when the next thing is the fill. */
export function nextStep(steps: StartStep[], at: StartStep): StartStep | null {
  const i = steps.indexOf(at);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : null;
}

/** The words across the top of the box: "1 Customer 1", "2 Template", "3 Locations". */
export function stepChips(
  steps: StartStep[], at: StartStep, done: { customer?: string; template?: string },
): Array<{ step: StartStep; label: string; state: "done" | "on" | "todo" }> {
  const names: Record<StartStep, string> = { customer: "Customer", template: "Template", locations: "Locations" };
  // The three are always shown, so the person sees the whole road; a step this
  // customer does not need is still listed as to do until the customer is known.
  const all: StartStep[] = steps.includes("locations") || at === "customer" ? ["customer", "template", "locations"] : steps;
  const order = all.indexOf(at);
  return all.map((step, i) => {
    const state = i < order ? "done" : i === order ? "on" : "todo";
    const said = step === "customer" ? done.customer : step === "template" ? done.template : "";
    return { step, state, label: `${i + 1} ${state === "done" && said ? said : names[step]}` };
  });
}

/** Every location ticked to begin with, in the customer's own order. */
export function defaultTicked(locations: StartLocation[]): string[] {
  return locations.map((l) => String(l.location_id).toLowerCase());
}

/** Tick or untick one location, keeping the customer's own order (the order the blocks are filled in). */
export function toggleLocation(locations: StartLocation[], ticked: string[], id: string): string[] {
  const key = String(id).toLowerCase();
  const next = new Set(ticked.map((x) => x.toLowerCase()));
  if (next.has(key)) next.delete(key); else next.add(key);
  return locations.map((l) => String(l.location_id).toLowerCase()).filter((x) => next.has(x));
}

/** "Johnston IA 50131" under a location's name. */
export function locationAddress(l: StartLocation): string {
  const street = str(l.address_line1);
  const town = [str(l.city), [str(l.state), str(l.postal_code)].filter(Boolean).join(" ")].filter(Boolean).join(" ");
  // The street is left out when it is the location's own name (the common case for a named address).
  return [street && street.toLowerCase() !== str(l.name).toLowerCase() ? street : "", town].filter(Boolean).join(", ");
}

/** What the template picked is, for the fill request. */
export type TemplatePick =
  | { kind: "saved"; id: string; name: string }
  | { kind: "starter"; key: string; name: string }
  | { kind: "built"; key: string; name: string; document: unknown };

/** Shipped starters the SERVER holds the one source file for (oliver-api lib/starterTemplates). */
export const SERVER_STARTERS = ["snow_removal_standard"] as const;

/**
 * The body of POST /proposal-flow/fill.
 *
 * One of the business's own templates goes by its id; a starter the server
 * holds goes by its key (the server reads its own file, so the Portal cannot
 * send a different document under that name); any other shipped template is
 * sent as the document the Portal built.
 */
export function fillRequest(customerId: string, pick: TemplatePick, locationIds: string[]): Record<string, unknown> {
  const body: Record<string, unknown> = { contact_id: customerId, location_ids: locationIds };
  if (pick.kind === "saved") body.template_id = pick.id;
  else if (pick.kind === "starter") body.starter_key = pick.key;
  else { body.document = pick.document; body.template_name = pick.name; }
  return body;
}

/** A library entry id as a pick: `saved:<uuid>` is the business's own, anything else is shipped. */
export function pickFromEntry(entryId: string, name: string, build: () => unknown): TemplatePick {
  if (entryId.startsWith("saved:")) return { kind: "saved", id: entryId.slice("saved:".length), name };
  if ((SERVER_STARTERS as readonly string[]).includes(entryId)) return { kind: "starter", key: entryId, name };
  return { kind: "built", key: entryId, name, document: build() };
}

const TOKEN = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;
const RECORD_TOKEN = /^(customer|property|business|contract|location)\.|^signature_date$/;

/**
 * "Fills from: customer, 1 block per location, Property Maps, your prices, 8
 * business fields": what a template takes from the records, read off the
 * template itself. `document` is the stored JSON or the built document.
 */
export function fillsFrom(document: unknown): string {
  const text = typeof document === "string" ? document : JSON.stringify(document ?? {});
  const parts: string[] = ["customer"];
  if (/"repeat"\s*:\s*"location"/.test(text)) parts.push("1 block per location");
  if (/"qty_from"\s*:\s*"(paved_lot_1000|walks_1000)"/.test(text) || /location\.(paved_lot|walks)/.test(text)) parts.push("Property Maps");
  if (/"kind"\s*:\s*"price(d)?_line"/.test(text)) parts.push("your prices");
  const fields = new Set<string>();
  for (const m of text.matchAll(TOKEN)) if (!RECORD_TOKEN.test(m[1])) fields.add(m[1]);
  if (fields.size) parts.push(`${fields.size} business field${fields.size === 1 ? "" : "s"}`);
  return `Fills from: ${parts.join(", ")}`;
}

/** After the fill: what the box says while it works, per template. */
export function fillingLine(customer: StartCustomer, templateName: string, locations: number): string {
  const where = locations >= 2 ? ` for ${locations} locations` : "";
  return `Filling ${templateName}${where} for ${customer.name}…`;
}

/**
 * "Proposal for several locations" (Brandon, 8 Dec 2026, Q16): the shortcut in the template picker. Pressed, the
 * next template pick goes to the locations to tick, and every ticked location's map is measured or reviewed.
 * It needs a customer with two or more locations; otherwise it says so and changes nothing.
 */
export const SEVERAL_LABEL = "Proposal for several locations";
export function severalShortcut(locationCount: number): { ok: boolean; words: string } {
  if (locationCount < 2) {
    return { ok: false, words: "This customer has one location, so there is nothing to tick. Pick a template for a single proposal." };
  }
  return { ok: true, words: `Now pick a template. Next you tick the locations (this customer has ${locationCount}), measure each map and review each one.` };
}

/**
 * What + New customer starts with: the words typed in the customer search, as
 * the new customer's Business name (found clicking the shared drawer's merge,
 * 19 Nov 2026: the name typed in the search was lost when the drawer opened).
 */
export function newCustomerSeed(search: string): { type: "business"; businessName: string } | undefined {
  const name = String(search || "").trim();
  return name ? { type: "business", businessName: name } : undefined;
}

export default {
  newCustomerSeed,
  customerFromRow, customerBadge, customerSubline, looksLikePlaceholderName,
  stepsFor, nextStep, stepChips, defaultTicked, toggleLocation, locationAddress,
  fillRequest, pickFromEntry, fillsFrom, fillingLine, SERVER_STARTERS, severalShortcut, SEVERAL_LABEL,
};
