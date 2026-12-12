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
 *
 * D-IDLE-LOGOUT-OPEN-NOT-ACTIVITY (UAT, 12 Dec 2026): a stamp YOUNGER than the
 * window was still kept, so opening the app 80 minutes after the last activity
 * signed the person out 10 minutes later with no warning they had earned (the
 * UAT pane was signed out at 13:18Z this way: stamp from ~11:48Z, app opened
 * 13:08Z, read without moving the mouse). Opening the app now always counts:
 * the stamp becomes now, unless another tab already wrote a later one. Another
 * tab in use writes "now" on every move, so the cross-tab countdown is unchanged.
 */
export const IDLE_WINDOW_MS = 90 * 60 * 1000;
const FUTURE_SLACK_MS = 5 * 60 * 1000;

export function seedStampOnOpen(stored: string | null | undefined, now: number, idleMs: number = IDLE_WINDOW_MS): number {
  void idleMs;
  const v = Number(stored || "0");
  // Opening the app is activity, whatever the stamp says (D-IDLE-LOGOUT-OPEN-NOT-ACTIVITY, 12 Dec 2026).
  // Only a stamp a little ahead of now (another tab wrote it a moment later) is kept, so this open does not
  // move the shared clock back; one far in the future is broken (it would switch the idle sign-out off) and is replaced.
  if (Number.isFinite(v) && v > now && v - now <= FUTURE_SLACK_MS) return v;
  return now;
}
