// Why a product has "No score yet", and what makes it score (Codex rest r4, 9 Dec 2026, product-scores-agree: STELLA's
// "no score yet" said nothing about why). A score compares this month with the last, so each product names the numbers it
// needs a month of. One list, read by Home's score cards, the Insights hero and the Insights score tile. PURE.
export type ScoreProduct = "arion" | "spark" | "oliver" | "stella" | "forge" | "argus";

const NEEDS: Record<ScoreProduct, string> = {
  stella: "a month of bank lines",
  arion: "a month of website and search numbers",
  spark: "a month of contacts and campaign results",
  oliver: "a month of jobs and invoices",
  forge: "a month of your software's numbers",
  argus: "a month of ARION, SPARK and OLIVER numbers",
};

/** "Needs a month of bank lines" (the short line a card shows). */
export function noScoreNeeds(product: string | null | undefined): string {
  const n = NEEDS[String(product || "").toLowerCase() as ScoreProduct];
  return `Needs ${n || "a month of numbers"}`;
}

/** The whole answer: why there is no score and what makes one appear. */
export function noScoreWhy(product: string | null | undefined): string {
  const p = String(product || "").toLowerCase();
  const how = p === "stella" ? " Connect your bank or import a statement; once a month has its income and expenses, the score appears." : " Once a month of it is in, the score appears.";
  return `No score yet: a score compares this month with the last. ${noScoreNeeds(p)}.${how}`;
}
