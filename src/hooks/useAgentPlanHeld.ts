// useAgentPlanHeld - is a manager held by the plan (switched on, but its plan does not let it run)?
//
// The same answer the agent's own page gives (pages/argus/ArgusAgentPage.tsx: agentStanding over the plan answer), so
// Home never says "Working" or a bare "On" while that page says "it needs SPARK Pro to run. Its roles wait until then."
// (UAT click 13 Dec 2026, Fox & Finch Catering.) Returns the page's own words, or null.
import { useCallback } from "react";
import { useProductAccess } from "./useProductAccess";
import { featuresOf } from "../lib/entitlements";
import { AGENT_FEATURE_KEY, agentStanding, needsPlanWords, notBoughtWords, type AgentKey } from "../lib/team";

export function useAgentPlanHeld(): (agent: AgentKey) => string | null {
  const { payload } = useProductAccess("/app/overview");
  return useCallback((a: AgentKey) => {
    const features = featuresOf(payload);
    const s = payload?.agents?.[a] || features?.[AGENT_FEATURE_KEY[a]] || null;
    const st = agentStanding(a, null, [], s);
    return st === "needs_plan" ? needsPlanWords(a, s?.needs) : st === "not_bought" ? notBoughtWords(a, s?.needs, null) : null;
  }, [payload]);
}
