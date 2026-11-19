// WorkerRecordSummary - the top of the Workers drawer for a crew member IDA added: the waiting pill, the
// record's own facts, who added them, and the Activity list ("Your IDA, working in a client's business",
// Request 1; approved mockup walks\MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html section 3).
//
// Shown only when there is something to say: the worker is waiting for approval, or carries a "who added it"
// line, or has Activity. A worker added the usual way from this screen has none of them and the drawer is as
// it always was.
import { useEffect, useState } from "react";
import {
  HELD_CREW_APP, HELD_EXPLAIN, activityWords, attributionWords, heldWords, isHeld, readWorkerActivity, typeWords,
  type HeldLike, type WorkerActivityRow,
} from "../../lib/workerHold";

export interface WorkerSummaryProps {
  worker: HeldLike & { id: string; first_name: string; last_name: string; email: string; phone?: string | null };
  /** The names of the lines they work on (the drawer's Service categories, already read). */
  lines: string[];
  get: <T>(path: string) => Promise<T>;
}

export function WorkerRecordSummary({ worker, lines, get }: WorkerSummaryProps) {
  const [activity, setActivity] = useState<WorkerActivityRow[]>([]);
  useEffect(() => {
    let gone = false;
    get<unknown>(`/workers/${worker.id}/activity`).then((b) => { if (!gone) setActivity(readWorkerActivity(b)); }).catch(() => { if (!gone) setActivity([]); });
    return () => { gone = true; };
  }, [get, worker.id]);

  const held = isHeld(worker);
  const added = attributionWords(worker);
  if (!held && !added && activity.length === 0) return null;

  const rows: Array<[string, string]> = [
    ["Type", typeWords(worker.type)],
    ["Email", worker.email],
    ...(worker.phone ? [["Phone", worker.phone] as [string, string]] : []),
    ...(lines.length ? [["Lines", lines.join(", ")] as [string, string]] : []),
    ...(held ? [["Crew app", HELD_CREW_APP] as [string, string]] : []),
  ];
  return (
    <section className="mb-5 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200" data-worker-summary data-tour="oliver-worker-summary">
      {held && (
        <p className="mb-2">
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-300" data-worker-held-pill>{heldWords(worker)}</span>
          <span className="mt-1 block text-xs text-slate-600">{HELD_EXPLAIN}</span>
        </p>
      )}
      <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-slate-500">{label}</dt>
            <dd className="min-w-0 break-words text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      {added && <p className="mt-2 text-xs font-semibold text-slate-700" data-worker-attribution>{added}</p>}
      {activity.length > 0 && (
        <div className="mt-3" data-worker-activity>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Activity</h4>
          <ul className="mt-1 space-y-1 text-xs text-slate-700">
            {activity.map((a, i) => <li key={`${a.at}:${i}`}>{activityWords(a)}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

export default WorkerRecordSummary;
