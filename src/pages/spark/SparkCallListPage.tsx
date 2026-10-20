// SparkCallListPage - SPARK -> Sales -> Call list.
//
// Process-flow phase 1 (2026-10-14). A journey's "Create a call task" step
// puts a call on this list (lumen.contact_task, task_type 'call'). The list is
// hot first: highest score, then the latest open or click (lib/callList.ts).
// Each row has five buttons for how the call went; each one writes a tag of
// the same name on the contact (so a journey's exit tags see it), moves the
// call along, and Booked sets the contact's stage to booked.
//
//   GET  /api/v1/call-tasks?status=open
//   POST /api/v1/call-tasks/:id/outcome { outcome }
import { useCallback, useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  CALL_OUTCOMES, applyOutcome, heatOf, normalizeCallTask, outcomeWords, sortCallTasks,
  type CallOutcome, type CallTask,
} from "../../lib/callList";

function when(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

const HEAT_CLASS: Record<string, string> = {
  hot: "bg-rose-100 text-rose-800",
  warm: "bg-amber-100 text-amber-800",
  cold: "bg-sky-100 text-sky-800",
  none: "bg-slate-100 text-slate-600",
};

export function SparkCallListPage() {
  const { get, post, ready } = useSparkApi();
  const [rows, setRows] = useState<CallTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const r = await get<{ data: Array<Record<string, unknown>> }>("/api/v1/call-tasks?status=open");
      setRows(sortCallTasks((r?.data || []).map(normalizeCallTask)));
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  }, [get, ready]);
  useEffect(() => { void load(); }, [load]);

  async function record(t: CallTask, outcome: CallOutcome) {
    setBusy(t.task_id); setNotice(null);
    setRowError((e) => { const n = { ...e }; delete n[t.task_id]; return n; });
    try {
      const r = await post<{ data?: Record<string, unknown> } & Record<string, unknown>>(`/api/v1/call-tasks/${t.task_id}/outcome`, { outcome });
      const body = (r && typeof r === "object" && r.data && typeof r.data === "object") ? r.data : r;
      const updated = body && typeof body === "object" && (body as Record<string, unknown>).task_id != null ? normalizeCallTask(body as Record<string, unknown>) : null;
      setRows((list) => applyOutcome(list, updated, t.task_id));
      setNotice(outcomeWords(outcome, t.name));
    } catch (err) {
      setRowError((e) => ({ ...e, [t.task_id]: `That was not saved. ${apiErrorMessage(err)}` }));
    } finally { setBusy(null); }
  }

  return (
    <SparkPageShell
      title="Call list"
      subtitle={`${rows.length} call${rows.length === 1 ? "" : "s"} to make`}
      help="Your workflows add a call here when someone is worth a phone call. The hottest leads are at the top. After each call, press the button for how it went: it tags the contact, and Booked also sets their lifecycle status to booked."
      loading={loading}
      error={error}
    >
      {notice && <div role="status" className="mb-3 rounded bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200">{notice}</div>}
      {rows.length === 0 && !loading ? (
        <div className="rounded border border-slate-200 p-12 text-center text-sm text-slate-500">
          No calls to make. A journey with a "Create a call task" step adds them here.
        </div>
      ) : (
        <div className="overflow-x-auto rounded border border-slate-200 bg-white">
          <table className="w-full text-left text-sm" data-call-list>
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2">Who</th>
                <th className="px-3 py-2">Score</th>
                <th className="px-3 py-2">Last opened or clicked</th>
                <th className="px-3 py-2">Call by</th>
                <th className="px-3 py-2">From</th>
                <th className="px-3 py-2">How did it go?</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const heat = heatOf(t.score);
                return (
                  <tr key={t.task_id} className="border-b border-slate-100 align-top last:border-b-0" data-call-task={t.task_id}>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-slate-900">{t.name || `Contact ${t.contact_id}`}</div>
                      {t.business && <div className="text-xs text-slate-500">{t.business}</div>}
                      {t.status === "in_progress" && <div className="text-[11px] text-slate-500">Message left</div>}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${HEAT_CLASS[heat.key]}`}>{heat.label}</span>
                      {t.score != null && <span className="ml-1 text-xs text-slate-600">{t.score}</span>}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-600">{t.last_engagement ? when(t.last_engagement) : "Not yet"}</td>
                    <td className="px-3 py-2 text-xs text-slate-600">
                      {when(t.due_at)}
                      {t.priority && <div className="text-[11px] text-slate-500">{t.priority.charAt(0).toUpperCase() + t.priority.slice(1)} priority</div>}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-600">{t.flow_name || ""}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {CALL_OUTCOMES.map((o) => (
                          <button key={o.key} type="button" title={o.title} disabled={busy === t.task_id} onClick={() => void record(t, o.key)}
                            data-call-outcome={o.key}
                            className={`spark-btn spark-btn-sm ${o.key === "booked" ? "spark-btn-accent" : "spark-btn-secondary"}`}>
                            {o.label}
                          </button>
                        ))}
                      </div>
                      {rowError[t.task_id] && <div role="alert" className="mt-1 text-[11px] text-rose-700">{rowError[t.task_id]}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SparkPageShell>
  );
}

export default SparkCallListPage;
