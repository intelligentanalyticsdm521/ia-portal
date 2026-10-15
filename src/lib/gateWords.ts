// gateWords - what the sign-in gate says when the platform-api bootstrap does
// not come back, and the one probe it makes first. Pure, so test/ can pin it.
//
// Brandon, 15 Oct 2026, after a 54-minute outage in which platform-api's
// database pool was wedged while /health stayed green: "I've gotten this
// probably 6 times. Honestly neither retry or clear state and retry work.
// Those have never worked and are useless buttons." The old sentence blamed a
// warm-up and his internet; the Retry button cleared the error without
// restarting the check. Now the gate asks our own /health what is wrong, says
// so in plain words, and tries again on its own every 15 seconds.

export type HealthProbe =
  | { reachable: false; reason: string }
  | { reachable: true; status: number; db: string | null };

export type GateFailure = "timeout" | "network";

export const AUTO_RETRY_MS = 15000;
export const AUTO_RETRY_MAX = 8;

/** GET <baseUrl>/health with a cap. Never throws: an unreachable service is an answer too. */
export async function probePlatformHealth(
  baseUrl: string | undefined,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<HealthProbe> {
  const base = String(baseUrl || "").replace(/\/+$/, "");
  if (!base) return { reachable: false, reason: "no platform-api address" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${base}/health?t=${Date.now()}`, { method: "GET", signal: controller.signal, cache: "no-store" });
    let db: string | null = null;
    try {
      const body = (await res.json()) as { db?: unknown };
      db = typeof body?.db === "string" ? body.db : null;
    } catch { /* a body that is not JSON still counts as reachable */ }
    return { reachable: true, status: res.status, db };
  } catch (err) {
    return { reachable: false, reason: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

/** The sentence on the gate. `attempt` is the try that just failed (1-based); the gate retries while attempt <= max. */
export function gateWords(failure: GateFailure, probe: HealthProbe, attempt: number, max: number = AUTO_RETRY_MAX): string {
  const again = attempt <= max
    ? `Trying again in ${Math.round(AUTO_RETRY_MS / 1000)} seconds (try ${attempt} of ${max}).`
    : `Still not through after ${max} tries. Click Retry to try again, or Clear & Retry to reset this browser's sign-in.`;
  if (probe.reachable && probe.status >= 500) {
    return `Our database connection is stuck on our side; the service's own health check is reporting it. This is not your internet or your browser. ${again}`;
  }
  if (probe.reachable) {
    const what = failure === "timeout" ? "did not come back in time" : "could not be read";
    return `Our service is up, but your sign-in check ${what}. This is on our side, not your internet or your browser. ${again}`;
  }
  return `Our service could not be reached. It is most likely restarting after an update, which takes about two minutes. ${again}`;
}
