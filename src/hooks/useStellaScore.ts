// useStellaScore: STELLA's product score as Home and Automations & Integrations > Insights show it (Codex rest r6, product-scores-agree).
// The same payload and scoring as STELLA's own Insights page (stellaProductScore), read for the month and basis picked
// there (kept for the browser tab; cash when none was picked: no business-level basis setting exists), so every place that shows STELLA's score shows one number.
import { useProductInsightsPayload } from "./useProductInsightsPayload";
import { stellaProductScore } from "../analytics/insightsData";
import { readStellaPeriod } from "../lib/stellaPeriod";
import { currentMonth } from "../pages/stella/stellaReportExports";

export function useStellaScore(enabled = true): { score: number | null; prior: number | null; ready: boolean; basis: "cash" | "accrual" } {
  const kept = readStellaPeriod(typeof sessionStorage === "undefined" ? null : sessionStorage, null);
  const basis = kept?.basis || "cash";
  const state = useProductInsightsPayload("stella", { month: kept?.month || currentMonth(), basis });
  if (!enabled || state.status !== "ready") return { score: null, prior: null, ready: false, basis };
  return { ...stellaProductScore(state.payload?.detail), ready: true, basis };
}
