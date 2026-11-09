// help/tourDates.ts - the pure half of help/tourState.ts: the keys, the browser's
// mirror and the date words. No hooks, so the Help dropdown's panel and tests can use it.
export interface TourStateRow {
  tour_key: string;
  last_taken_at: string | null;
  last_completed_at: string | null;
  take_count: number;
}
export interface LocalRow { last_taken_at: string | null; last_completed_at: string | null; take_count: number; }

export const LOCAL_STATE_KEY = "iadm.tour_state_local";

export function loadLocalState(): Record<string, LocalRow> {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LocalRow>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch { return {}; }
}
export function saveLocalState(state: Record<string, LocalRow>) {
  try { localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

/** The server key of a group's Tour ("guided") or Self Guided ("walkthrough"). */
export function tourKey(group: string, variant: "guided" | "walkthrough"): string {
  return `${group}-${variant}`;
}

/** A row after a launch or a finish. */
export function bumpRow<R extends LocalRow>(existing: R, action: "launched" | "completed", nowIso: string): R {
  return action === "launched"
    ? { ...existing, last_taken_at: nowIso, take_count: existing.take_count + 1 }
    : { ...existing, last_completed_at: nowIso, last_taken_at: existing.last_taken_at || nowIso };
}

/** "Nov 1", or "Nov 1, 2025" in another year. */
export function formatTakenDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return d.toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}
