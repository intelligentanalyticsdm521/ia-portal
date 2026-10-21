// lib/leadScoreParts.ts — the four parts of a lead's score, named the way
// score v2 builds them (LUMEN services/leadgen/scoring.js, 21 Oct 2026):
// Reachability, Fit, Place, Freshness. The stored columns kept their old names
// (score_contact_accessibility / business_health / findability /
// enrichment_depth) and now hold those four parts, summing to the score.
//
// Brandon, 21 Oct 2026: every lead screen still said "Contact / Health /
// Findability / Enrichment"; rename them everywhere on screen and in the hover
// help, and when a lead is capped show the cap first ("Capped at cold. Not
// checked: its website could not be read.").
//
// Pure, pinned by test/lead-score-parts.test.mjs.

export interface ScorePartsRow {
  composite_score?: number | null;
  score_contact_accessibility?: number | null;
  score_business_health?: number | null;
  score_findability?: number | null;
  score_enrichment_depth?: number | null;
  score_reasons_json?: string | string[] | null;
}

type PartKey = "score_contact_accessibility" | "score_business_health" | "score_findability" | "score_enrichment_depth";

export const SCORE_PARTS: ReadonlyArray<{ key: PartKey; label: string; help: string }> = [
  { key: "score_business_health", label: "Fit", help: "Fit: does the business match your search? Its website does the work you are looking for, answers your ideal-customer questions, and is in the right category." },
  { key: "score_contact_accessibility", label: "Reachability", help: "Reachability: can you reach the right person? A named contact in the role you sell to, a verified email, a phone." },
  { key: "score_findability", label: "Place", help: "Place: is it in your area? Its own address inside the search area, local signs on its website, licensed business records." },
  { key: "score_enrichment_depth", label: "Freshness", help: "Freshness: how recent the facts are. When its emails were last seen, the year on its website." },
];

export const SCORE_PARTS_SENTENCE = "a 0-100 score built from Fit, Reachability, Place and Freshness";

function reasonsOf(json: string | string[] | null | undefined): string[] {
  let v: unknown = json;
  if (typeof v === "string") {
    try { v = JSON.parse(v); } catch { return []; }
  }
  return Array.isArray(v) ? v.map((r) => String(r ?? "").trim()).filter(Boolean) : [];
}

/** "Capped at cold. Not checked: its website could not be read." — or null when the lead is not capped. */
export function capReasonOf(json: string | string[] | null | undefined): string | null {
  return reasonsOf(json).find((r) => /^capped at cold\b/i.test(r)) || null;
}

/** The hover line on a score chip: the cap first (when capped), then the score and its four parts. */
export function scoreTip(row: ScorePartsRow): string {
  const out: string[] = [];
  const cap = capReasonOf(row.score_reasons_json);
  if (cap) out.push(cap);
  out.push(`Score ${row.composite_score ?? 0}`);
  for (const p of SCORE_PARTS) {
    const v = row[p.key];
    if (v != null) out.push(`${p.label} ${v}`);
  }
  return out.join(" · ");
}
