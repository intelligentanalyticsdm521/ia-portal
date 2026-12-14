// useStellaScore: STELLA's product score as Home and Automations & Integrations > Insights show it (Codex rest r6, product-scores-agree).
// The same payload and scoring as STELLA's own Insights page (stellaProductScore), read for the month and basis picked
// there (kept for the browser tab; cash when none was picked: no business-level basis setting exists), so every place that shows STELLA's score shows one number.
import { useProductInsightsPayload } from "./useProductInsightsPayload";
import { stellaProductScore } from "../analytics/insightsData";
import { readStellaPeriod } from "../lib/stellaPeriod";
import { currentMonth } from "../pages/stella/stellaReportExports";

export function useStellaScore(enabled = true): { score: number | null; prior: number | null; ready: boolean; basis: "cash" | "accrual"; reading: boolean } {
  const kept = readStellaPeriod(typeof sessionStorage === "undefined" ? null : sessionStorage, null);
  const basis = kept?.basis || "cash";
  const state = useProductInsightsPayload("stella", { month: kept?.month || currentMonth(), basis });
  // reading: the read has not finished (Home's At a glance says nothing until it has; UAT click 13 Dec 2026).
  if (!enabled || state.status !== "ready") return { score: null, prior: null, ready: false, basis, reading: enabled && state.status === "loading" };
  return { ...stellaProductScore(state.payload?.detail), ready: true, basis, reading: false };
}
