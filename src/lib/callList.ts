// callList.ts - SPARK -> Sales -> Call list, the decisions kept PURE so test/
// imports them directly.
//
// Contract (process-flow phase 1): a journey's "Create a call task" step puts
// a row on lumen.contact_task; GET /api/v1/call-tasks?status=open lists them
// and POST /api/v1/call-tasks/:id/outcome records what happened on the call.
// The list is hot first: highest score, then the most recent open or click.

export interface CallTask {
  task_id: number;
  contact_id: number;
  name: string | null;
  business: string | null;
  score: number | null;
  last_engagement: string | null;
  due_at: string | null;
  priority: string | null;
  flow_name: string | null;
  status?: string | null;
}

export type CallOutcome = "called" | "left_message" | "not_interested" | "booked" | "call_later";

/** The five buttons on every row, in the order they show. */
export const CALL_OUTCOMES: ReadonlyArray<{ key: CallOutcome; label: string; title: string }> = Object.freeze([
  { key: "called", label: "Called", title: "You spoke with them. The call is done." },
  { key: "left_message", label: "Left a message", title: "You left a message. The call stays on your list." },
  { key: "call_later", label: "Call later", title: "Try again in two days." },
  { key: "not_interested", label: "Not interested", title: "They said no. The call is done." },
  { key: "booked", label: "Booked", title: "They booked. Their stage becomes Booked and the call is done." },
]);

/** When the engagement is most recent first; no engagement goes last. */
function when(v: string | null | undefined): number {
  const t = v ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : -Infinity;
}

/** Hot first: score high to low (no score last), then the latest open or click first. */
export function sortCallTasks(rows: CallTask[]): CallTask[] {
  return [...rows].sort((a, b) => {
    const sa = a.score == null ? -Infinity : Number(a.score);
    const sb = b.score == null ? -Infinity : Number(b.score);
    if (sb !== sa) return sb - sa;
    const ea = when(a.last_engagement), eb = when(b.last_engagement);
    if (eb !== ea) return eb - ea;
    return a.task_id - b.task_id;
  });
}

/** The heat label beside a score: the same 80 / 55 ladder the lead scorer uses. */
export function heatOf(score: number | null | undefined): { key: "hot" | "warm" | "cold" | "none"; label: string } {
  if (score == null || !Number.isFinite(Number(score))) return { key: "none", label: "No score" };
  const s = Number(score);
  if (s >= 80) return { key: "hot", label: "Hot" };
  if (s >= 55) return { key: "warm", label: "Warm" };
  return { key: "cold", label: "Cold" };
}

/** After an outcome: completed rows leave the open list; anything else is updated and the list re-sorted. */
export function applyOutcome(rows: CallTask[], updated: CallTask | null, taskId: number): CallTask[] {
  if (!updated || updated.status === "completed") return rows.filter((r) => r.task_id !== taskId);
  return sortCallTasks(rows.map((r) => (r.task_id === taskId ? { ...r, ...updated } : r)));
}

/** The green line after a button worked. */
export function outcomeWords(outcome: CallOutcome, name: string | null): string {
  const who = name || "this contact";
  switch (outcome) {
    case "called": return `Marked ${who} as called.`;
    case "left_message": return `Noted the message for ${who}. The call stays on your list.`;
    case "call_later": return `${who} moves to two days from now.`;
    case "not_interested": return `Marked ${who} as not interested.`;
    case "booked": return `${who} is booked.`;
  }
}

/** One answer row, tolerant of numbers sent as strings. */
export function normalizeCallTask(o: Record<string, unknown>): CallTask {
  const num = (v: unknown): number | null => (v === null || v === undefined || v === "" ? null : Number(v));
  return {
    task_id: Number(o.task_id ?? o.id),
    contact_id: Number(o.contact_id),
    name: o.name ? String(o.name) : null,
    business: o.business ? String(o.business) : null,
    score: num(o.score),
    last_engagement: o.last_engagement ? String(o.last_engagement) : null,
    due_at: o.due_at ? String(o.due_at) : null,
    priority: o.priority ? String(o.priority) : null,
    flow_name: o.flow_name ? String(o.flow_name) : o.flow ? String(o.flow) : null,
    status: o.status ? String(o.status) : null,
  };
}
