// TicketForm - "I'm stuck": a support ticket to the platform's team, inside
// Ask ARGUS (the chat bubble's panel, AskArgusPanel) and ARGUS AI (agents
// phase B; the bubble's panel came back on 21 Oct 2026).
//
// POST /api/v1/argus/tickets on LUMEN through the SPARK client (it carries the
// sign-in and the business). The ticket names the business and the person so
// nobody has to ask. A failure is said in rose and the words stay in the box;
// there is no hardcoded email address to fall back to.
import { useMemo, useState } from "react";
import { Ticket, X } from "lucide-react";
import { useAppState } from "../../app/AppState";
import { useSparkApi } from "../../hooks/useSparkApi";
import { TONE } from "../../config/productTheme";
import { TICKETS_PATH } from "../../lib/askArgus";

interface Draft { subject: string; description: string; severity: "low" | "medium" | "high" }

export function TicketForm({ prefill, extraContext, onClose, onSubmitted }: {
  prefill?: { subject: string; description: string } | null;
  /** More for the ticket's internal note (IDA Basic: the area, the steps tried, what it saw). */
  extraContext?: Record<string, unknown> | null;
  onClose: () => void;
  onSubmitted: (ref: string) => void;
}) {
  const [draft, setDraft] = useState<Draft>({ subject: prefill?.subject || "", description: prefill?.description || "", severity: "medium" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { active } = useAppState();
  const spark = useSparkApi();

  const context = useMemo(() => ({
    business_name: active?.tenant?.tenantFullName || active?.tenant?.tenantName || null,
    tenant_id: active?.tenant?.tenantId || null,
    user_name: active?.user?.displayName || [active?.user?.firstName, active?.user?.lastName].filter(Boolean).join(" ") || null,
    user_email: active?.user?.email || null,
    current_url: typeof window !== "undefined" ? window.location.href : null,
    user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    ...(extraContext || {}),
  }), [active, extraContext]);

  const submit = async () => {
    if (!draft.subject.trim() || !draft.description.trim()) {
      setError("Write a subject and what happened, then send it.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const body = await spark.post<{ ticket_id?: string; id?: string }>(TICKETS_PATH, { ...draft, context });
      // The backend answers a GUID: the short form is something a person can quote back.
      const id = String(body?.ticket_id || body?.id || "");
      onSubmitted(id ? id.replace(/-/g, "").slice(0, 8).toUpperCase() : "");
      onClose();
    } catch {
      setError("We couldn't send your ticket just now. Your words are still here; try again in a minute.");
    } finally {
      setSubmitting(false);
    }
  };

  const label = "mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500";
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3" data-ticket-form>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900"><Ticket className="h-3.5 w-3.5" /> Send a support ticket</div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded p-0.5 text-slate-400 hover:bg-slate-100"><X className="h-3 w-3" /></button>
      </div>
      <div className="space-y-2">
        <label className="block">
          <span className={label}>Subject</span>
          <input type="text" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} placeholder="Quick summary" className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
        </label>
        <label className="block">
          <span className={label}>What happened</span>
          <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="What were you trying to do? What happened?" rows={3} className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs" />
        </label>
        <label className="block">
          <span className={label}>How urgent</span>
          <select value={draft.severity} onChange={(e) => setDraft({ ...draft, severity: e.target.value as Draft["severity"] })} className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
            <option value="low">Low: a question or a wish</option>
            <option value="medium">Medium: it's blocking me right now</option>
            <option value="high">High: my business can't work</option>
          </select>
        </label>
        {error && <div className={`rounded px-2 py-1 text-[11px] ring-1 ${TONE.bad.box} ${TONE.bad.ring}`} role="alert">{error}</div>}
        <div className="flex justify-end gap-1.5">
          <button type="button" onClick={onClose} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" disabled={submitting} onClick={() => void submit()} className="rounded-md bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50">
            {submitting ? "Sending..." : "Send the ticket"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default TicketForm;
