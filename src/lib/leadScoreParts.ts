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
// 17 Nov 2026 (Brandon: "We'd have a lead score and then a fit and the fit would
// be like text with like a scale. The lead score should incorporate the fit
// into its score so something with a low score should never be a great fit."):
// the score counts the lead fit check's verdict (LUMEN scoring.js rule 5), so
// "Fit" is ONE thing on the screen, the verdict (Strong fit / Maybe / Not a fit
// / Not checked). The score's own part is called Match, and the hover says what
// the fit did to the number, in LUMEN's own sentence.
//
// Pure, pinned by test/leadgen-search-options.test.mjs and test/lead-score-includes-fit.test.mjs.

export interface ScorePartsRow {
  composite_score?: number | null;
  score_contact_accessibility?: number | null;
  score_business_health?: number | null;
  score_findability?: number | null;
  score_enrichment_depth?: number | null;
  score_reasons_json?: string | string[] | null;
  /** The lead fit check's verdict (Pro and up; null for a plan that may not see it). */
  fit_verdict?: string | null;
}

type PartKey = "score_contact_accessibility" | "score_business_health" | "score_findability" | "score_enrichment_depth";

export const SCORE_PARTS: ReadonlyArray<{ key: PartKey; label: string; help: string }> = [
  { key: "score_business_health", label: "Match", help: "Match: does the business match your search? Its website does the work you are looking for, answers your ideal-customer questions, and is in the right category. A Strong fit adds 10 points here." },
  { key: "score_contact_accessibility", label: "Reachability", help: "Reachability: can you reach the right person? A named contact in the role you sell to, a verified email, a phone." },
  { key: "score_findability", label: "Place", help: "Place: is it in your area? Its own address inside the search area, local signs on its website, licensed business records." },
  { key: "score_enrichment_depth", label: "Freshness", help: "Freshness: how recent the facts are. When its emails were last seen, the year on its website." },
];

export const SCORE_PARTS_SENTENCE = "a 0-100 score built from Match, Reachability, Place and Freshness, with the Fit counted in";

/** LUMEN's numbers (scoring.js FIT_POINTS.strong, FIT_STRONG_FLOOR): what a Strong fit adds, and the line it never scores below. */
export const FIT_IN_SCORE = Object.freeze({ strongPoints: 10, strongFloor: 55 });

/** The rule in one sentence, for the Lead Inbox explainer. */
export const FIT_IN_SCORE_SENTENCE = `The score counts the Fit: a Strong fit adds ${FIT_IN_SCORE.strongPoints} points and is never scored below Warm, Maybe and Not checked change nothing, and Not a fit is held at cold.`;

/** What a verdict does to the score, for a lead whose stored reasons do not say it yet (checked before its score was worked out again). */
const FIT_SCORE_LINE: Readonly<Record<string, string>> = Object.freeze({
  strong: `Fit: Strong fit. That adds up to ${FIT_IN_SCORE.strongPoints} points, and never scores below Warm.`,
  maybe: "Fit: Maybe. That neither adds nor takes away points.",
  not_checked: "Fit: Not checked. The score does not count the fit until Check fit runs.",
  not_a_fit: "Fit: Not a fit. That holds the score at cold.",
});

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

/** "Fit: Strong fit. That adds 10 points." — the fit's own line in the score's reasons, or null. */
export function fitReasonOf(json: string | string[] | null | undefined): string | null {
  return reasonsOf(json).find((r) => r.startsWith("Fit: ")) || null;
}

/** The fit's line for the hover: LUMEN's sentence when the reasons hold one, else what that verdict does; null with no verdict or when the cap already says it. */
function fitLine(row: ScorePartsRow, cap: string | null): string | null {
  const stored = fitReasonOf(row.score_reasons_json);
  const v = String(row.fit_verdict ?? "").trim().toLowerCase();
  // A stored "Fit: Not checked" line from before the check ran never sits beside a verdict (Codex 8 Dec: Strong fit and Not checked together).
  const staleNotChecked = !!stored && /^fit: not checked/i.test(stored) && !!v && v !== "not_checked" && !!FIT_SCORE_LINE[v];
  if (stored && !staleNotChecked) return stored;
  if (cap && v === "not_a_fit") return null;
  return FIT_SCORE_LINE[v] || null;
}

/** The hover line on a score chip: the cap first (when capped), then the score, what the fit did to it, and its four parts. */
export function scoreTip(row: ScorePartsRow): string {
  const out: string[] = [];
  const cap = capReasonOf(row.score_reasons_json);
  if (cap) out.push(cap);
  out.push(`Score ${row.composite_score ?? 0}`);
  const fit = fitLine(row, cap);
  if (fit) out.push(fit);
  for (const p of SCORE_PARTS) {
    const v = row[p.key];
    if (v != null) out.push(`${p.label} ${v}`);
  }
  return out.join(" · ");
}
