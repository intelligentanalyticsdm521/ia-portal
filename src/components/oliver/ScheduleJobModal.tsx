// ScheduleJobModal — pick a slot for a job, from inside the job.
//
// Brandon's flow, 2026-09-02: a quote is accepted overnight, you open the
// customer in the morning, and from the job you need to see your week and put
// it somewhere. Until now the only route from here was "Edit details" and a
// datetime field — typing a date blind, with no idea what else that day holds.
//
// The week strip answers the question actually being asked on the phone: "when
// am I free?" Slots come from GET /schedule/slots, which feeds the SAME engine
// as the public booking page rather than a second set of availability rules.
//
// Defaults when a business has configured nothing — which is every business
// today, since no tenant has business_hours set: Mon-Fri 8-5, one job per slot,
// 30-minute increments, and you choose the length here.
//
// 7 Dec 2026 (Brandon, money-loop walk): the week of chips became the ONE
// scheduling picker (components/oliver/scheduling/SlotPicker), the booking
// page's calendar and "Available times" shared by every place an owner picks a
// time. Emailing the customer is a tick in the footer ("Email the customer the
// time", on unless unticked); it used to be forced.
import { useState } from "react";
import { stageLabel } from "../../lib/lifecycleStages";
import { useOliverApi } from "../../hooks/useOliverApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { IadmModal, IadmButton } from "../IadmModal";
import { SlotPicker, type PickedTime } from "./scheduling/SlotPicker";
import { snapDuration } from "../../lib/oliver/slotPicker";

interface Props {
  jobId: string;
  jobTitle?: string | null;
  /** Shown in the header so the person moving the job can see WHICH job
   *  (Brandon, 25 Sep 2026: "not sure where the job number is here"). */
  jobNumber?: string | null;
  customerName?: string | null;
  /** The job's current start, when it already has one: the window then reads
   *  as a reschedule and shows what it is moving FROM. */
  currentStart?: string | null;
  /** Minutes, when the job already knows how long it should take. */
  suggestedDuration?: number | null;
  onClose: () => void;
  /** lifecycleWords: what booking the time also did (job to Scheduled, customer's new status), in plain words, or "".
   *  emailWords: whether the customer was emailed, in plain words ("The customer has been emailed."). */
  onScheduled: (startIso: string, endIso: string, lifecycleWords?: string, emailWords?: string) => void;
}


/** What PATCH /jobs/:id says booking a time moved (oliver lib/jobScheduledLifecycle.js). */
export interface LifecycleMove { job_from: string; job_to: string; customer?: { moved: boolean; stage?: string; reason?: string } | null }

/**
 * D-JOB-SCHEDULED-STAYS-INQUIRY (22 Nov 2026): booking a time moves the job to
 * Scheduled and the customer along their lifecycle; the owner is told both. PURE.
 */
export function lifecycleMoveWords(m: LifecycleMove | null | undefined): string {
  if (!m) return "";
  const parts = ["The job is now Scheduled."];
  if (m.customer?.moved && m.customer.stage) parts.push(`The customer is now ${stageLabel(m.customer.stage)}.`);
  return parts.join(" ");
}

/**
 * The save button says whether the customer is emailed (Codex 7 Dec 2026, move-a-job-quietly: the button read
 * "Confirm the new time" with the email box ticked or not). PURE.
 */
export function confirmLabel(isMove: boolean, emailCustomer: boolean): string {
  if (isMove) return emailCustomer ? "Save and email the customer" : "Save, no email";
  return emailCustomer ? "Book and email the customer" : "Book, no email";
}

/** What happened to the customer's email, in the owner's words. PURE. */
export function emailOutcomeWords(asked: boolean, notice: { sent?: boolean; reason?: string } | null | undefined): string {
  if (!asked) return "The customer was not emailed (you unticked it).";
  if (notice && notice.sent === false) return "The customer could not be emailed (no email address, or they asked for no messages).";
  return "The customer has been emailed.";
}

export function ScheduleJobModal({ jobId, jobTitle, jobNumber, customerName, currentStart, suggestedDuration, onClose, onScheduled }: Props) {
  const { patch } = useOliverApi();
  // A quoted length rounded onto the 30-minute grid so it lines up with the
  // times being offered; an hour when nothing carries a length.
  const [duration, setDuration] = useState<number>(() => snapDuration(suggestedDuration, 60));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Brandon, 25 Sep 2026: "Currently I just click 10:30 and it sends, but it
  // should hold and then make the client click confirm & send… That way there
  // are no accidental clicks." A click SELECTS; the save button (confirmLabel) saves.
  const [selected, setSelected] = useState<PickedTime | null>(null);
  // Brandon, 7 Dec 2026: the email is a choice, on by default.
  const [emailCustomer, setEmailCustomer] = useState(true);

  async function confirm() {
    const slot = selected;
    if (!slot) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await patch<{ lifecycle_move?: LifecycleMove | null; schedule_notice?: { sent?: boolean; reason?: string } | null }>(`/jobs/${jobId}`, {
        scheduled_start: slot.startUtc,
        scheduled_end: slot.endUtc,
        ...(slot.overridden ? { schedule_overlap_chosen: true } : {}),
        notify_customer: emailCustomer,
      });
      onScheduled(slot.startUtc, slot.endUtc, lifecycleMoveWords(saved?.lifecycle_move ?? null), emailOutcomeWords(emailCustomer, saved?.schedule_notice ?? null));
    } catch (e) {
      setError(`Couldn't book that time: ${apiErrorMessage(e)}`);
      setSaving(false);
    }
  }

  const isMove = !!currentStart;
  const fmtWhen = (iso: string) =>
    new Date(iso).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const headline = [jobNumber, jobTitle, customerName].filter(Boolean).join(" · ");
  // A reschedule opens on the day the job is on now, if that is still ahead.
  const startDay = currentStart && new Date(currentStart) > new Date() ? new Date(currentStart) : null;

  return (
    <IadmModal
      open
      onClose={onClose}
      product="oliver"
      eyebrow={isMove ? "OLIVER · RESCHEDULE" : "OLIVER · SCHEDULE"}
      title={headline ? `${isMove ? "Reschedule" : "Schedule"} ${headline}` : (isMove ? "Reschedule this job" : "Schedule this job")}
      subtitle={isMove && currentStart
        ? `Now ${fmtWhen(currentStart)}. Pick a new day and time, then confirm it.`
        : "Pick how long it will take, a day, then a time, and confirm it."}
      size="info"
      footer={
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", width: "100%" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#0B1C24", cursor: "pointer" }} data-email-customer>
            <input type="checkbox" checked={emailCustomer} onChange={(e) => setEmailCustomer(e.target.checked)} disabled={saving} />
            Email the customer the {isMove ? "new " : ""}time
          </label>
          {selected ? (
            <span style={{ fontSize: 12, color: "#0B1C24", marginRight: "auto" }}>
              <b>{isMove ? "Move to" : "Book for"} {fmtWhen(selected.startUtc)}</b>
              <span style={{ color: "#64748B" }}>{emailCustomer ? ` · the customer gets an email with the ${isMove ? "new " : ""}time.` : " · no email to the customer."}</span>
            </span>
          ) : (
            <span style={{ fontSize: 12, color: "#64748B", marginRight: "auto" }}>Nothing changes until you confirm.</span>
          )}
          <IadmButton variant="ghost" onClick={onClose} disabled={saving}>{isMove ? "Keep the old time" : "Close"}</IadmButton>
          <IadmButton variant="primary" onClick={() => void confirm()} disabled={!selected || saving}>
            {saving ? "Moving…" : confirmLabel(isMove, emailCustomer)}
          </IadmButton>
        </div>
      }
    >
      <div style={{ padding: 16, display: "grid", gap: 12, background: "#EEF3F6" }}>
        {error && (
          <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 6,
                        padding: "8px 10px", fontSize: 12, color: "#991B1B" }}>{error}</div>
        )}
        <SlotPicker
          duration={duration}
          onDuration={setDuration}
          durationNote={suggestedDuration ? "Suggested from what was quoted." : "No time was quoted, so it starts at 1 hour. Change it to how long the work takes."}
          value={selected}
          onChange={setSelected}
          initialDay={startDay}
          disabled={saving}
        />
      </div>
    </IadmModal>
  );
}
