/**
 * The shared "last activity" stamp the idle sign-out reads. PURE.
 *
 * D-IDLE-LOGOUT-STALE-STAMP (readiness audit, 22 Nov 2026): IdleLogout seeded
 * the stamp only when there was none, so a stamp left by an earlier visit (the
 * app closed for a lunch break, the laptop shut overnight) survived the next
 * page load. 15 seconds after opening the app the first tick read it as
 * 90+ minutes idle and signed the person out, unless the mouse had moved; on a
 * phone, where only a touch counts, opening the app and reading for 15 seconds
 * was enough. Opening the app is activity: a stamp older than the idle window
 * is replaced by now. A fresh stamp (another open tab is in use) is kept, so
 * the cross-tab countdown still works.
 */
export const IDLE_WINDOW_MS = 90 * 60 * 1000;

export function seedStampOnOpen(stored: string | null | undefined, now: number, idleMs: number = IDLE_WINDOW_MS): number {
  const v = Number(stored || "0");
  if (!Number.isFinite(v) || v <= 0) return now;
  if (now - v >= idleMs) return now;
  return v;
}
