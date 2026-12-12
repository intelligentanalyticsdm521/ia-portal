// lib/teamMemberHomeQuals.ts - a team member's Home address and Qualifications on their record
// (OLIVER > Team > the person). Brandon, 19 Nov 2026: "Yes to home address and yes to
// qualifications". oliver-api migration 360: PATCH /workers/:id { home_address } and
// /workers/:id/qualifications; the Coverage fill list ranks by distance from the home and refuses a
// person whose qualification for a post is missing or expired (lib/staffing.js there). The pure
// words and request bodies the record shows and sends.

export interface HomeAddress { line1: string; city: string; state: string; postal_code: string; located?: boolean }
export interface WorkerQualification { qualification_id: string; name: string; expires_on: string | null }
export interface BusinessQualification { qualification_id: string; name: string; people: number }

export const EMPTY_HOME: HomeAddress = Object.freeze({ line1: "", city: "", state: "", postal_code: "" });

const clean = (h: Partial<HomeAddress> | null | undefined) => ({
  line1: String(h?.line1 ?? "").trim(), city: String(h?.city ?? "").trim(),
  state: String(h?.state ?? "").trim(), postal_code: String(h?.postal_code ?? "").trim(),
});

/** The form's starting value from the record (blank when there is none). PURE. */
export function homeForm(h: HomeAddress | null | undefined): HomeAddress {
  return h ? { line1: h.line1 || "", city: h.city || "", state: h.state || "", postal_code: h.postal_code || "", located: !!h.located } : { ...EMPTY_HOME };
}

/**
 * What Save sends for the home address: nothing when it did not change, null when every part was
 * cleared, else the four parts. PURE.
 */
export function homeBody(now: Partial<HomeAddress> | null | undefined, was: Partial<HomeAddress> | null | undefined): { home_address?: Omit<HomeAddress, "located"> | null } {
  const a = clean(now);
  const b = clean(was);
  if (a.line1 === b.line1 && a.city === b.city && a.state === b.state && a.postal_code === b.postal_code) return {};
  if (!a.line1 && !a.city && !a.state && !a.postal_code) return { home_address: null };
  return { home_address: a };
}

/** The line under the Home address fields. PURE. */
export function homeStatusWords(h: HomeAddress | null | undefined, first: string): string {
  const who = first.trim() || "this person";
  if (!h || !String(h.line1 || "").trim()) return `No home address. Coverage shows "distance not on file" for ${who}.`;
  if (h.located) return `Found on the map. Coverage ranks ${who} by distance from here.`;
  return `Not found on the map. Check the street number and city; Coverage shows "distance not on file" for ${who} until it is found.`;
}

/** Today's date where the person is ("YYYY-MM-DD"). */
export function localToday(at: Date = new Date()): string {
  return at.toLocaleDateString("en-CA");
}

/** "Oct 1, 2026" from "2026-10-01". PURE. */
export function dayWords(day: string): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Good through its expiry date; expired from the next day. PURE. */
export function isExpired(expiresOn: string | null | undefined, today: string): boolean {
  if (!expiresOn) return false;
  return expiresOn.slice(0, 10) < today;
}

/** A qualification's state and words on the record. PURE. */
export function qualificationStatus(q: Pick<WorkerQualification, "expires_on">, today: string): { tone: "good" | "expired" | "none"; tag: string | null; line: string } {
  if (!q.expires_on) return { tone: "none", tag: null, line: "Does not expire" };
  if (isExpired(q.expires_on, today)) return { tone: "expired", tag: "Expired", line: `Expired ${dayWords(q.expires_on)}. Counts as missing on Coverage.` };
  return { tone: "good", tag: null, line: `Good through ${dayWords(q.expires_on)}` };
}

/** Names on the business's list this person does not hold yet (for the add box's suggestions). PURE. */
export function namesToOffer(list: BusinessQualification[], held: WorkerQualification[]): string[] {
  const have = new Set(held.map((q) => q.name.toLowerCase()));
  return list.map((q) => q.name).filter((n) => !have.has(n.toLowerCase()));
}

export const TEAM_WORDS = Object.freeze({
  homeTitle: "Home address",
  homeHelp: (first: string) => `Optional. Where ${first.trim() || "this person"} starts from: Coverage ranks who is closest to a site by it. Saved with Save; the map looks it up.`,
  street: "Street", city: "City", state: "State", zip: "ZIP code",
  qualsTitle: "Qualifications",
  qualsHelp: "Licenses, certifications, armed or unarmed and the like, from your business's own list. A post on Coverage can require them; one past its expiry date counts as missing. Each change saves at once.",
  qualsNone: "No qualifications yet.",
  add: "Add", remove: "Remove", expires: "Expires (optional)", name: "Qualification",
  namePlaceholder: "e.g. Unarmed license",
  saveFirst: "Save the new team member first, then add qualifications.",
});
