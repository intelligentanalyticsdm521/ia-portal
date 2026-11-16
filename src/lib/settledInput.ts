// settledInput: a typed year, month or date calls the server only once the
// value is COMPLETE and VALID, after typing pauses (or on Enter / leaving the
// box). D-REPORT-YEAR-FIRES-PER-KEYSTROKE (Brandon, 16 Nov 2026, Insights >
// Reports > 1099): typing "2025" into the date box sent a request for
// 0002-11, 0020-11 and 0202-11 on the way, and the report errored. A browser
// month / date box reports every partial year as a value, so a change event is
// NOT a finished answer. Pure (no React) so the test runs without a browser.

export const SETTLE_MS = 500;
export const MIN_YEAR = 2000;

export interface YearRange { min?: number; max?: number }

/** A whole four-digit year inside the range ("202" is not a year yet). */
export function isCompleteYear(raw: string | number, range: YearRange = {}): boolean {
  const s = String(raw).trim();
  if (!/^\d{4}$/.test(s)) return false;
  const y = Number(s);
  return y >= (range.min ?? MIN_YEAR) && y <= (range.max ?? new Date().getFullYear() + 1);
}

/** "YYYY-MM" with a whole year in range, optionally not after `maxMonth` ("YYYY-MM"). */
export function isCompleteMonth(raw: string, opts: YearRange & { maxMonth?: string } = {}): boolean {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec((raw || "").trim());
  if (!m) return false;
  if (!isCompleteYear(m[1], opts)) return false;
  if (opts.maxMonth && raw > opts.maxMonth) return false;
  return true;
}

/** "YYYY-MM-DD" that is a real calendar day with a whole year in range. */
export function isCompleteDate(raw: string, range: YearRange = {}): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((raw || "").trim());
  if (!m || !isCompleteYear(m[1], range)) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

export interface Timers {
  set: (fn: () => void, ms: number) => unknown;
  clear: (h: unknown) => void;
}
const REAL_TIMERS: Timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as any) };

export interface SettledCommitter {
  /** Every keystroke / change event goes here. Never calls `commit` for a partial value. */
  change: (raw: string) => void;
  /** Enter or leaving the box: commit now if complete; true when the value is complete. */
  flush: (raw: string) => boolean;
  /** The value the screen already shows (a repeat of it is not sent again). */
  setCommitted: (v: string) => void;
  dispose: () => void;
}

export function createSettledCommitter(opts: {
  isComplete: (raw: string) => boolean;
  commit: (raw: string) => void;
  delay?: number;
  committed?: string;
  timers?: Timers;
}): SettledCommitter {
  const timers = opts.timers || REAL_TIMERS;
  const delay = opts.delay ?? SETTLE_MS;
  let committed = opts.committed;
  let handle: unknown = null;
  const cancel = () => { if (handle !== null) { timers.clear(handle); handle = null; } };
  const send = (raw: string) => {
    cancel();
    if (!opts.isComplete(raw) || raw === committed) return;
    committed = raw;
    opts.commit(raw);
  };
  return {
    change(raw) {
      cancel();
      if (!opts.isComplete(raw)) return; // a partial value never reaches the server
      handle = timers.set(() => { handle = null; send(raw); }, delay);
    },
    flush(raw) {
      const ok = opts.isComplete(raw);
      send(raw);
      return ok;
    },
    setCommitted(v) { committed = v; },
    dispose: cancel,
  };
}
