// hooks/useCrewAppPick.ts - the crew app version the business picked, for the OLIVER menu (PBP-3,
// 28 Nov 2026; the rule is lib/crewAppPick.ts). One read of oliver-api GET /app-versions per business
// per session, and only on the OLIVER menu, so no other page asks for it.
import { useEffect, useState } from "react";
import { useOliverApi } from "./useOliverApi";
import type { AppVersions } from "../lib/appVersions";
import { crewAppAnswerOf, type CrewAppAnswer } from "../lib/crewAppPick";

const ANSWERS = new Map<string, CrewAppAnswer>();
function isRefused(e: unknown): boolean {
  if (e && typeof e === "object" && ("type" in e || (e as { status?: number }).status === 403)) return true;
  return / API 403(?!\d)/.test(e instanceof Error ? e.message : String(e));
}
const ASKING = new Map<string, Promise<CrewAppAnswer>>();

/** Forget the answer (Settings > OLIVER > Your apps calls it after a new pick, so the menu follows). */
export function forgetCrewAppPick(businessId?: string | null): void {
  if (businessId) { ANSWERS.delete(businessId); ASKING.delete(businessId); } else { ANSWERS.clear(); ASKING.clear(); }
  LISTENERS.forEach((l) => l());
}
const LISTENERS = new Set<() => void>();

/** null businessId = not asked (another product's menu): answers "unknown" without a read. */
export function useCrewAppPick(businessId: string | null): CrewAppAnswer {
  const { get, ready } = useOliverApi();
  const key = businessId || "";
  const [answer, setAnswer] = useState<CrewAppAnswer>(() => (key && ANSWERS.has(key) ? ANSWERS.get(key)! : "unknown"));
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const l = () => setBump((n) => n + 1);
    LISTENERS.add(l);
    return () => { LISTENERS.delete(l); };
  }, []);
  useEffect(() => {
    if (!key) { setAnswer("unknown"); return; }
    if (ANSWERS.has(key)) { setAnswer(ANSWERS.get(key)!); return; }
    if (!ready) return;
    let gone = false;
    let asking = ASKING.get(key);
    if (!asking) {
      asking = get<AppVersions>("/app-versions")
        .then((v) => crewAppAnswerOf(v))
        // A plan without the crew app is refused (403, or the plan refusal oliverApi makes of it):
        // that is an answer ("none"), not a failure.
        .catch((e: unknown) => (isRefused(e) ? "none" : "unreadable") as CrewAppAnswer)
        .then((a) => { ANSWERS.set(key, a); ASKING.delete(key); return a; });
      ASKING.set(key, asking);
    }
    void asking.then((a) => { if (!gone) setAnswer(a); });
    return () => { gone = true; };
  }, [key, ready, get, bump]);
  return answer;
}
