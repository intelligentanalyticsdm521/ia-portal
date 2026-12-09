// jobOverlaps.ts: two jobs on the same time are allowed only when the owner chose it ("Book it anyway"), and then both
// calendar views have to say so (Codex money-loop r6, 9 Dec 2026, schedule-a-job: a job booked over another left the day
// reading "Full" with no sign of the overlap). PURE: the Schedule page's day count and chips, its day panel, and the
// Schedule dialog's week all read these.
export interface OverlapJob { id: string; kind: string; start: string; end?: string | null; status?: string | null; title: string; customer_name?: string | null }
export interface OverlapOther { id: string; label: string; start: string }

const ms = (s: string) => Date.parse(s);
const DEFAULT_MIN = 60;
const live = (j: OverlapJob) => j.kind === "job" && String(j.status || "").toLowerCase() !== "cancelled";
const endOf = (j: OverlapJob) => (j.end && ms(j.end) > ms(j.start) ? ms(j.end) : ms(j.start) + DEFAULT_MIN * 60000);
const nameOf = (j: OverlapJob) => String(j.customer_name || j.title || "another job").split(/\s+/)[0] || "another job";

/** For each job, the other jobs whose time it overlaps (earliest first). Jobs with no overlap are absent. */
export function overlapsByJob(jobs: OverlapJob[]): Map<string, OverlapOther[]> {
  const list = jobs.filter(live);
  const out = new Map<string, OverlapOther[]>();
  for (const a of list) {
    for (const b of list) {
      if (a.id === b.id) continue;
      if (ms(a.start) < endOf(b) && endOf(a) > ms(b.start)) {
        out.set(a.id, [...(out.get(a.id) || []), { id: b.id, label: nameOf(b), start: b.start }]);
      }
    }
  }
  for (const [k, v] of out) out.set(k, v.sort((x, y) => x.start.localeCompare(y.start)));
  return out;
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** "Overlaps Dana's 1:00 PM job". "(you chose this)" is added ONLY when this job was booked with "Book it anyway"
 *  (`chosen`, stored on the job, migration 380): any other overlap makes no claim about who caused it. */
export function overlapNote(others: OverlapOther[] | undefined, chosen?: boolean | null): string | null {
  if (!others?.length) return null;
  const first = others[0];
  return `Overlaps ${first.label}'s ${clock(first.start)} job${others.length > 1 ? ` and ${others.length - 1} more` : ""}${chosen === true ? " (you chose this)" : ""}`;
}

/** How many overlapping pairs a day holds (a job on top of another job is one overlap). */
export function overlapCountOfDay(jobsOfDay: OverlapJob[]): number {
  const m = overlapsByJob(jobsOfDay);
  let n = 0;
  for (const v of m.values()) n += v.length;
  return n / 2;
}

/** The day's count word: "Full, 1 overlap", "11 open, 2 overlaps". Without an overlap it is the plain count word. */
export function dayCountText(open: number | "error" | null | undefined, overlaps: number, plain: string): string {
  if (!overlaps || typeof open !== "number") return plain;
  return `${open > 0 ? `${open} open` : "Full"}, ${overlaps} overlap${overlaps === 1 ? "" : "s"}`;
}
