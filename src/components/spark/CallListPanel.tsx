// CallListPanel - the Call list inside a person's window (the contact window
// and the lead window), 21 Oct 2026.
//
// On the Call list: "On your call list" with the task's title and due day,
// and the five outcome buttons (the same ones as the row). Not on it: "Add to
// call list" (a call task: "Call", due today, normal priority, Added by hand).
// A business without the Call list in its plan sees nothing here (403).
//
//   GET  /api/v1/call-tasks/open-for?contact_id=|lead_id=
//   POST /api/v1/call-tasks { contact_ids | lead_ids }
//   POST /api/v1/call-tasks/:id/outcome { outcome }
import { useCallback, useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  CALL_OUTCOMES, dueWords, normalizeCallTask, outcomeWords, priorityWords,
  type CallOutcome, type CallTask,
} from "../../lib/callList";

interface Props {
  contactId?: number | null;
  leadId?: number | null;
  /** After an outcome or an add, so the window (and the list behind it) can read again. */
  onChanged?: () => void;
}

export function CallListPanel({ contactId = null, leadId = null, onChanged }: Props) {
  const { get, post, ready } = useSparkApi();
  const [task, setTask] = useState<CallTask | null>(null);
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const q = contactId ? `contact_id=${contactId}` : leadId ? `lead_id=${leadId}` : "";

  const load = useCallback(async () => {
    if (!ready || !q) return;
    try {
      const r = await get<{ data: Record<string, unknown> | null }>(`/api/v1/call-tasks/open-for?${q}`);
      setTask(r?.data ? normalizeCallTask(r.data) : null);
      setHidden(false);
    } catch {
      // Not in the plan (403) or not reachable: the window works without it.
      setHidden(true);
    }
  }, [get, ready, q]);
  useEffect(() => { setNotice(null); setErr(null); void load(); }, [load]);

  async function add() {
    setBusy(true); setErr(null); setNotice(null);
    try {
      const r = await post<{ message?: string }>("/api/v1/call-tasks", contactId ? { contact_ids: [contactId] } : { lead_ids: [leadId] });
      setNotice(r?.message || "Added to your call list.");
      await load();
      onChanged?.();
    } catch (e) {
      setErr(`That was not saved. ${apiErrorMessage(e)}`);
    } finally { setBusy(false); }
  }

  async function record(outcome: CallOutcome) {
    if (!task) return;
    setBusy(true); setErr(null); setNotice(null);
    try {
      await post(`/api/v1/call-tasks/${task.task_id}/outcome`, { outcome });
      setNotice(outcomeWords(outcome, task.name));
      await load();
      onChanged?.();
    } catch (e) {
      setErr(`That was not saved. ${apiErrorMessage(e)}`);
    } finally { setBusy(false); }
  }

  if (hidden) return null;
  return (
    <div className="mb-3 rounded-lg border border-slate-200 bg-white p-3" data-call-panel>
      <div className="flex flex-wrap items-center gap-2">
        <Phone className="h-4 w-4 text-slate-500" />
        {task ? (
          <span className="text-sm text-slate-800">
            <span className="font-semibold">On your call list</span>
            {task.title ? `: ${task.title}` : ""}
            <span className="text-xs text-slate-500"> · {dueWords(task.due_at)}{task.priority ? ` · ${priorityWords(task.priority)}` : ""}{task.status === "in_progress" ? " · Message left" : ""}</span>
          </span>
        ) : (
          <>
            <span className="text-sm text-slate-600">Not on your call list.</span>
            <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" disabled={busy} onClick={() => void add()} data-add-to-call-list>
              Add to call list
            </button>
          </>
        )}
      </div>
      {task && (
        <div className="mt-2 flex flex-wrap gap-1">
          {CALL_OUTCOMES.map((o) => (
            <button key={o.key} type="button" title={o.title} disabled={busy} onClick={() => void record(o.key)}
              data-call-outcome={o.key}
              className={`spark-btn spark-btn-sm ${o.key === "booked" ? "spark-btn-accent" : "spark-btn-secondary"}`}>
              {o.label}
            </button>
          ))}
        </div>
      )}
      {notice && <div role="status" className="mt-2 text-xs text-emerald-800">{notice}</div>}
      {err && <div role="alert" className="mt-2 text-xs text-rose-700">{err}</div>}
    </div>
  );
}

export default CallListPanel;
