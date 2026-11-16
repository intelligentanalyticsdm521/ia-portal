// SendingLimitsCard - "Sending limits", the new card at the top of SPARK > Sending >
// Deliverability (MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10 screen 1, item 5.6; built 16 Nov
// 2026 with the Recommended answers, PLAN_IDA_WORK row 11.1).
//
// What the business sees of the send guard: its marketing emails today and this hour
// against its limits, its plan, its bounce and spam complaint rates over the last 7 days
// against the lines where marketing pauses, a note when one is close, and the line that
// invoices, receipts, booking and sign-in emails are never counted or paused. The numbers
// are the guard's own (LUMEN /email/sending-health asks iadm-webhooks).
import { useSendingHealth } from "../../hooks/useSendingHealth";
import { NEVER_PAUSED, nearLimitWords, num, pctWords, planWords, isPaused, pausedWords } from "../../lib/emailSending";

function Meter({ used, of }: { used: number; of: number }) {
  const pct = of > 0 ? Math.min(100, Math.round((used / of) * 100)) : 0;
  const tone = pct >= 100 ? "bg-rose-500" : pct >= 80 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100" aria-hidden="true">
      <div className={`h-1.5 rounded-full ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function SendingLimitsCard() {
  const { health: h, failed, loading } = useSendingHealth({ fresh: true });

  if (loading && !h) {
    return <div className="spark-mini-card mb-4 text-sm text-slate-500" data-tour="sending-limits-card">Loading your sending limits...</div>;
  }
  if (!h) {
    return failed ? (
      <div className="spark-mini-card mb-4 text-sm text-slate-500" data-tour="sending-limits-card">
        Your sending limits could not be read right now. Try Refresh in a minute.
      </div>
    ) : null;
  }

  const bounceNear = h.window.sends > 0 && h.window.bounces > 0 && h.window.bounce_rate >= h.thresholds.bounce_warn;
  const complaintNear = h.window.sends > 0 && h.window.complaints > 0 && h.window.complaint_rate >= h.thresholds.complaint_warn;
  const note = nearLimitWords(h);

  return (
    <div className="spark-mini-card mb-4" data-tour="sending-limits-card" data-testid="sending-limits-card">
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">Sending limits</span>
      </div>
      {isPaused(h) && (
        <div role="alert" className="mb-3 rounded border border-rose-200 bg-rose-50 p-2 text-xs text-rose-800">{pausedWords(h)}</div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div data-tour="sending-limits-today">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Marketing emails today</div>
          <div className="text-base font-bold text-slate-900">{num(h.sent.today)} of {num(h.caps.daily)}</div>
          <Meter used={h.sent.today} of={h.caps.daily} />
          <div className="mt-1 text-[11px] text-slate-500">Resets at midnight (UTC)</div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-500">This hour</div>
          <div className="text-base font-bold text-slate-900">{num(h.sent.this_hour)} of {num(h.caps.hourly)}</div>
          <Meter used={h.sent.this_hour} of={h.caps.hourly} />
          <div className="mt-1 text-[11px] text-slate-500">Your plan: {planWords(h.plan)}</div>
        </div>
        <div data-tour="sending-limits-rates">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Bounced (last {h.window.days} days)</div>
          <div className={`text-base font-bold ${bounceNear ? "text-amber-700" : "text-slate-900"}`}>{pctWords(h.window.bounce_rate)}</div>
          <div className="mt-1 text-[11px] text-slate-500">Marketing pauses at {pctWords(h.thresholds.bounce_pause)}</div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-500">Spam complaints (last {h.window.days} days)</div>
          <div className={`text-base font-bold ${complaintNear ? "text-amber-700" : "text-slate-900"}`}>{pctWords(h.window.complaint_rate)}</div>
          <div className="mt-1 text-[11px] text-slate-500">Marketing pauses at {pctWords(h.thresholds.complaint_pause)}</div>
        </div>
      </div>
      {note && <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800" data-testid="sending-limits-note">{note}</div>}
      <p className="mt-3 text-xs text-slate-500">{NEVER_PAUSED}</p>
    </div>
  );
}

export default SendingLimitsCard;
