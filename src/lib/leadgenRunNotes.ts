/**
 * lib/leadgenRunNotes.ts — the plain sentences a finished lead search leaves
 * for the customer (LUMEN searchOrchestrator.js, 21 Oct 2026):
 *   cold_included_message  "3 cold leads included because no more warm or hot
 *                          ones were found in this area."
 *   not_checked_message    "Found 40 good leads. 12 more could not be checked,
 *                          so they were not delivered."
 *   search_budget_message  "Stopped at the search budget: 40 of 50 found."
 *   osm_credit             OpenStreetMap's attribution, when its data is used
 * Pure; reads the customer-safe summary_json (no internal counts in it).
 */

export const OSM_ATTRIBUTION = "Some businesses from © OpenStreetMap contributors.";

export function runNotes(summaryJson: unknown): string[] {
  let s: Record<string, unknown> | null = null;
  if (typeof summaryJson === "string") {
    try { s = JSON.parse(summaryJson); } catch { s = null; }
  } else if (summaryJson && typeof summaryJson === "object") {
    s = summaryJson as Record<string, unknown>;
  }
  if (!s) return [];
  const out: string[] = [];
  for (const k of ["search_budget_message", "not_checked_message", "cold_included_message"]) {
    const v = s[k];
    if (typeof v === "string" && v.trim()) out.push(v.trim());
  }
  if (s.osm_credit) out.push(OSM_ATTRIBUTION);
  return out;
}
