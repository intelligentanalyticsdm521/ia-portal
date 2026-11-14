/**
 * What a lead is called and what its score chip says, on the Lead Inbox row,
 * the phone card and the lead window (13 Nov 2026, video series batch 2).
 *
 * A person lead (kind 'person', a homeowner who filled in a form) was titled by
 * its email address everywhere, because the screens read business_name ||
 * domain || email and a person has neither a business nor a domain. LUMEN's
 * own intake writes the person's name into business_name, but a person lead
 * written any other way (an import, an older row) showed
 * "jane.doe@...". The person's own name now comes first for a person, and
 * before the email for anyone.
 *
 * And a lead nobody has scored showed "0" (composite_score null read as 0):
 * a score it never got. It now says "—" with "Not scored yet". PURE.
 */

export interface LeadNameFields {
  kind?: "business" | "person" | string | null;
  business_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  domain?: string | null;
  email?: string | null;
}

/** The person's own name, or null. */
export function personName(l: LeadNameFields): string | null {
  const n = [l.first_name, l.last_name].map((x) => String(x ?? "").trim()).filter(Boolean).join(" ");
  return n || null;
}

export function isPersonLead(l: LeadNameFields): boolean {
  return String(l.kind || "").toLowerCase() === "person";
}

/** The lead's title: a person by their name, a business by its name; the address last. */
export function leadTitle(l: LeadNameFields, fallback = "Unnamed"): string {
  const biz = String(l.business_name ?? "").trim() || null;
  const person = personName(l);
  const first = isPersonLead(l) ? (person || biz) : (biz || person);
  return first || String(l.domain ?? "").trim() || String(l.email ?? "").trim() || fallback;
}

/**
 * The company a lead works for, only when there is one: a business lead's name; for a person, a
 * business_name that is not just their own name (LUMEN intake writes the person's name there),
 * else null. The Lead Inbox's Business column read "Unnamed" for person leads (IDA videos, 13 Nov
 * 2026): a person is titled by their name, and a company is said only when there is one.
 */
export function leadCompany(l: LeadNameFields): string | null {
  const biz = String(l.business_name ?? "").trim();
  if (!biz) return null;
  if (!isPersonLead(l)) return biz;
  const person = personName(l);
  return person && person.toLowerCase() === biz.toLowerCase() ? null : (person ? biz : null);
}

/** The small line under the title: the domain for a business; for a person, their company when there is one, else the email. */
export function leadSubLine(l: LeadNameFields): string {
  if (isPersonLead(l)) return leadCompany(l) || String(l.email ?? "").trim();
  return String(l.domain ?? "").trim() || String(l.email ?? "").trim();
}

/** The score chip's number: "—" when the lead was never scored, never a made-up 0. */
export function leadScoreText(score: number | null | undefined): string {
  return score == null || !Number.isFinite(Number(score)) ? "—" : String(Number(score));
}

export const NOT_SCORED_TIP = "Not scored yet";
