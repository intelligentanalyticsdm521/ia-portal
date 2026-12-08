// OliverTimeOffRequestsPage - Invoicing & Administration > Team > Time off requests (/app/services/oliver_workers?view=time_off).
//
// STELLA Payroll paid time off, mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 3 (approved by Brandon 7 Dec 2026
// with the recommended answer on all 5 cards, D17), built row for row:
//   screen 3.1  Requests wait with the team and the schedule: each request with the person's jobs those days;
//               Say no | See the jobs | Approve and move <first>'s jobs (or Approve when there are no jobs)
//   screen 3.2  Approve and move the jobs in one step: IDA suggests who takes each job (same skills, free that day) from the
//               OLIVER schedule; the owner can change any line; Back | Approve
// The shared scheduler's reassign window (approved 7 Dec) is not on the review line, so the Approve window here is the
// minimal one: per job, a person, "Move to <the next day they work>" or "Leave it unassigned". A job moved to another day
// moves through the job's own PATCH /jobs/:id (the schedule's one way to move a job), after the approval.
// Data: oliver-api routes/teamTimeOff.js.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { usePayrollApi } from "../../hooks/usePayrollApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { PageHeader } from "../../components/oliver/ui";
import { IadmModal } from "../../components/IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { TIME_OFF_API as API, TIME_OFF_ROUTES, TIME_OFF_WORDS as W, type RequestsData, type RequestCard, type ApprovePlan } from "../../lib/stellaPayrollTimeOff";

const outline = "inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const primary = "inline-flex items-center justify-center rounded-md bg-oliver-teal px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50";

export function OliverTimeOffRequestsPage() {
  const { get, ready } = useOliverApi();
  const { send } = usePayrollApi();
  const [data, setData] = useState<RequestsData | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState<RequestCard | null>(null);
  const [jobsOf, setJobsOf] = useState<string | null>(null);
  const [declining, setDeclining] = useState<RequestCard | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setData(await get<RequestsData>(API.requests)); } catch (e) { setError(e); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  return (
    <OliverPageWrapper title={W.requestsTitle} subtitle={data?.sub} error={error} loading={!data && !error}>
      <PageHeader title={W.requestsTitle} subtitle={data?.on ? data.sub : "Days off your crew asks for in the crew app"} />
      <div className="space-y-3" data-tour="time-off-requests-page">
        {note && <div role="status" className={`rounded-md border p-2.5 text-xs ${note.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>{note.text}</div>}
        {data && !data.on && <div className="iadm-card"><div className="iadm-card-body text-sm text-gray-700">{data.words}</div></div>}
        {data?.on && data.waiting.length === 0 && <div className="iadm-card"><div className="iadm-card-body text-sm text-gray-600">Nothing waiting. Requests the crew sends from the crew app's Pay tab show here.</div></div>}
        {data?.waiting.map((q) => (
          <div key={q.request_id} className="iadm-card" data-time-off-request={q.request_id} data-tour="time-off-request-card">
            <div className="iadm-card-body space-y-2">
              <div>
                <p className="text-sm font-bold text-slate-900">{q.title}</p>
                <p className="text-sm text-slate-800">{q.hours_words}</p>
                {q.jobs_words && <p className="text-xs text-slate-500">{q.jobs_words}</p>}
              </div>
              {jobsOf === q.request_id && q.jobs.length > 0 && (
                <ul className="space-y-1 rounded-md border border-gray-200 p-2 text-xs text-slate-700" data-time-off-jobs>
                  {q.jobs.map((j) => <li key={j.job_id} className="flex justify-between gap-2"><span>{j.title}</span><span className="text-slate-500">{new Date(`${j.day}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</span></li>)}
                </ul>
              )}
              {data.can_answer && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={outline} onClick={() => setDeclining(q)} data-tour="time-off-say-no">{data.decline_label || W.sayNo}</button>
                  {q.jobs.length > 0 && <button type="button" className={outline} onClick={() => setJobsOf(jobsOf === q.request_id ? null : q.request_id)} data-tour="time-off-see-jobs">{data.see_jobs_label || W.seeJobs}</button>}
                  <button type="button" className={primary} onClick={() => setOpen(q)} data-tour="time-off-approve-open">{q.approve_label}</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {data?.on && data.answered.length > 0 && (
          <div className="iadm-card" data-tour="time-off-answered">
            <div className="iadm-card-body space-y-1">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Answered this month</h3>
              {data.answered.map((q) => (
                <div key={q.request_id} className="flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-1.5 text-xs first:border-0" data-time-off-answered={q.status}>
                  <span className="min-w-0 flex-1 basis-56"><b className="text-slate-800">{q.title}</b> · {q.hours_words}</span>
                  <span className="text-slate-500">{q.answered_words}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {data?.on && (
          <p className="text-xs text-slate-500">
            {data.payroll_words} <Link to={TIME_OFF_ROUTES.schedule} className="font-semibold text-oliver-teal">Open the schedule</Link>
          </p>
        )}
      </div>
      {open && <ApproveWindow q={open} onClose={() => setOpen(null)} onDone={(text) => { setOpen(null); setNote({ ok: true, text }); void load(); }} />}
      {declining && (
        <DeclineWindow q={declining} onClose={() => setDeclining(null)}
          onSend={async (words) => {
            try { const r = await send<unknown>("POST", API.decline(declining.request_id), { words }); setNote({ ok: true, text: r.message || "Said no." }); setDeclining(null); void load(); }
            catch (e) { setNote({ ok: false, text: apiErrorMessage(e) }); setDeclining(null); }
          }} />
      )}
    </OliverPageWrapper>
  );
}

/** Screen 3.2: approve and move the jobs in one step. */
function ApproveWindow({ q, onClose, onDone }: { q: RequestCard; onClose: () => void; onDone: (text: string) => void }) {
  const { get, patch, ready } = useOliverApi();
  const { send } = usePayrollApi();
  const [plan, setPlan] = useState<ApprovePlan | null>(null);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    get<ApprovePlan>(API.approvePlan(q.request_id)).then((p) => { setPlan(p); setPicks(Object.fromEntries((p?.moves || []).map((m) => [m.job_id, m.pick]))); }, (e) => setErr(apiErrorMessage(e)));
  }, [ready, get, q.request_id]);

  const approve = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await send<{ approved: boolean; day_moves: Array<{ job_id: string; from_day: string; to_day: string }> }>("POST", API.approvePlan(q.request_id),
        { moves: Object.entries(picks).map(([job_id, to]) => ({ job_id, to })) });
      // A job moved to another day goes through the job's own scheduling path (same time of day).
      const failed: string[] = [];
      for (const m of r.data?.day_moves || []) {
        try {
          const job = await get<{ scheduled_start?: string; scheduledStart?: string; scheduledDate?: string; scheduled_end?: string; scheduledEnd?: string }>(`/jobs/${m.job_id}`);
          const s0 = job?.scheduled_start || job?.scheduledStart || job?.scheduledDate; const e0 = job?.scheduled_end || job?.scheduledEnd;
          if (!s0) continue;
          const shift = (new Date(`${m.to_day}T12:00:00`).getTime() - new Date(`${m.from_day}T12:00:00`).getTime());
          const body: Record<string, string> = { scheduled_start: new Date(new Date(s0).getTime() + shift).toISOString() };
          if (e0) body.scheduled_end = new Date(new Date(e0).getTime() + shift).toISOString();
          await patch(`/jobs/${m.job_id}`, body);
        } catch { failed.push(m.job_id); }
      }
      onDone(`${r.message || "Approved."}${failed.length ? ` ${failed.length} job${failed.length === 1 ? "" : "s"} could not be moved to the new day; move ${failed.length === 1 ? "it" : "them"} on the schedule.` : ""}`);
    } catch (e) { setErr(apiErrorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <IadmModal open onClose={onClose} product="oliver" size="md" eyebrow="TIME OFF" title={plan?.title || "Approve"} subtitle={plan?.sub}
      footer={(
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outline} onClick={onClose} data-tour="time-off-approve-back">{plan?.back_label || W.back}</button>
          <button type="button" className={primary} disabled={busy || !plan} onClick={approve} data-tour="time-off-approve">{plan?.approve_label || W.approve}</button>
        </div>
      )}>
      <div className="space-y-3 px-5 py-4" data-tour="time-off-approve-window">
        {!plan && !err && <p className="text-sm text-slate-500">Reading the schedule…</p>}
        {plan && plan.moves.length > 0 && (
          <div className="divide-y divide-gray-100 rounded-md border border-gray-200" data-time-off-moves>
            {plan.moves.map((m) => (
              <label key={m.job_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm" data-time-off-move={m.job_id}>
                <span className="min-w-0 flex-1 basis-40 text-slate-800">{m.line}</span>
                <span className="flex items-center gap-1 text-slate-500">→
                  <select value={picks[m.job_id] || m.pick} onChange={(e) => setPicks((x) => ({ ...x, [m.job_id]: e.target.value }))}
                    className="max-w-[14rem] rounded-md border border-gray-300 px-2 py-1.5 text-sm text-slate-900" aria-label={`Who takes ${m.title}`}>
                    {m.options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                  </select>
                </span>
                {/* The job once the pick is made: who, day and time (Codex 8 Dec: "no preview of the retained worker or exact time"). */}
                {m.options.find((o) => o.key === (picks[m.job_id] || m.pick))?.after && (
                  <span className="basis-full text-xs text-slate-500" data-time-off-after={m.job_id}>Then: {m.options.find((o) => o.key === (picks[m.job_id] || m.pick))?.after}</span>
                )}
              </label>
            ))}
          </div>
        )}
        {plan && plan.moves.length === 0 && <p className="text-sm text-slate-600">No jobs those days.</p>}
        {plan && <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800" data-time-off-pay>{plan.pay_words}</p>}
        {plan && <p className="text-xs text-slate-500">{plan.after_words}</p>}
        {plan && plan.moves.length > 0 && <p className="text-xs text-slate-400">{plan.minimal_words}</p>}
        {err && <p className="text-xs text-red-700" role="alert">{err}</p>}
      </div>
    </IadmModal>
  );
}

function DeclineWindow({ q, onClose, onSend }: { q: RequestCard; onClose: () => void; onSend: (words: string) => Promise<void> }) {
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <IadmModal open onClose={onClose} product="oliver" size="confirm" eyebrow="TIME OFF" title={`Say no to ${q.first_name}?`} subtitle={q.title}
      footer={(
        <div className="flex flex-wrap gap-2">
          <button type="button" className={outline} onClick={onClose}>{W.back}</button>
          <button type="button" className={primary} disabled={busy} onClick={async () => { setBusy(true); try { await onSend(words); } finally { setBusy(false); } }} data-tour="time-off-decline-send">{W.sayNo}</button>
        </div>
      )}>
      <div className="space-y-2 px-5 py-4">
        <label className="flex flex-col gap-1 text-xs text-slate-700"><span className="font-semibold">Why (optional, {q.first_name} sees it)</span>
          <input value={words} onChange={(e) => setWords(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="We're short that week" data-tour="time-off-decline-words" /></label>
        <p className="text-xs text-slate-500">{q.first_name} gets a notice in the crew app.</p>
      </div>
    </IadmModal>
  );
}

export default OliverTimeOffRequestsPage;
