// LeadStageActions — the two actions on a Lead Inbox lead (Brandon, 20 Oct 2026):
//
//   "the promote would be promote to contact or promote lifecycle, we can call
//    the promote to contact different then the lifecycle promote if we want to
//    but essentially it's like move from a leads inbox to contact list but
//    still keep the lifecycle name. Then if a lead gets moved to the contact
//    list we'd do something like would you like to promote this person to a
//    prospect?"
//
//   Move to contacts   the lead leaves the Lead Inbox and becomes a contact; its
//                      stage is carried over unchanged. A lead whose stage is
//                      Lead is asked "Make them a Prospect too?" first: "Yes,
//                      Prospect" or "Keep as Lead", one click, both move them.
//                      (LUMEN POST /api/v1/leads/:id/move-to-contacts, or
//                      POST /api/v1/leads/bulk { action: "move_to_contacts" })
//   Set the stage      the lifecycle only, on the business's own ladder (SPARK,
//                      Settings, Customer lifecycle); the lead stays in the
//                      Lead Inbox (PUT /api/v1/leads/:id/lifecycle, or bulk
//                      { action: "set_stage" }).
//
// Used by the Lead Inbox's rows and bulk bar and by the lead's window.
import { useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { IadmModal, IadmButton } from "../IadmModal";
import { FilterChip } from "./FilterChip";
import { friendlyApiError } from "../../lib/leadgenBilling";
import { PRESET_STAGES, leadStageOf, stageLabel } from "../../lib/lifecycleStages";

/** A lead as these actions need it: its id and stage (and whether it is in contacts already). */
export interface StageLead { id: number; lifecycle_stage?: string | null; stage?: string | null; in_contacts?: boolean; contact_id?: number | null; name?: string | null }

/** The lead's stage as a code: the server's `stage` when it sent one, else the row's own. PURE. */
export function stageOfLead(l: StageLead): string {
  return l.stage ? String(l.stage) : leadStageOf(l.lifecycle_stage);
}

/** Does "Move to contacts" ask "Make them a Prospect too?" for these leads? Only when one of them is a Lead. PURE. */
export function asksProspectFirst(leads: StageLead[]): boolean {
  return leads.some((l) => !l.in_contacts && !l.contact_id && stageOfLead(l) === "lead");
}

const CHIP: Record<string, string> = {
  lead: "bg-slate-100 text-slate-700 ring-slate-200",
  prospect: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  engaged_prospect: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  qualified_prospect: "bg-teal-50 text-teal-800 ring-teal-200",
  active_customer: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  repeat_customer: "bg-indigo-50 text-indigo-800 ring-indigo-200",
};

/** The stage on a Lead Inbox row: its words, and "In contacts" once moved. */
export function StageChip({ lead }: { lead: StageLead }) {
  const code = stageOfLead(lead);
  const moved = !!lead.in_contacts || !!lead.contact_id;
  return (
    <span className="inline-flex flex-wrap items-center gap-1" data-lead-stage={code}>
      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${CHIP[code] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
        {stageLabel(code)}
      </span>
      {moved && <span className="text-[10px] font-semibold text-slate-500" title="This person is in your contacts">In contacts</span>}
    </span>
  );
}

/** The business's ladder (Basic / Moderate / Advanced), read once; Basic until it answers. */
export function useLifecycleLadder(): string[] {
  const { get, ready } = useSparkApi();
  const [stages, setStages] = useState<string[]>(PRESET_STAGES.basic);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<{ data?: { stages?: string[] } }>("/api/v1/lifecycle/preset")
      .then((r) => {
        const s = (r as { data?: { stages?: string[] } })?.data?.stages;
        if (!cancelled && Array.isArray(s) && s.length) setStages(s);
      })
      .catch(() => { /* Basic stays */ });
    return () => { cancelled = true; };
  }, [get, ready]);
  return stages;
}

interface MoveProps {
  open: boolean;
  leads: StageLead[];
  onClose: () => void;
  /** After the move: how many moved, and the sentence to show. */
  onMoved: (sentence: string) => void;
  /** The lead's window names the people to move (its Contacts tab). */
  leadContactIds?: number[] | null;
  /** The caller makes the move itself with the choice (the lead's window); the sentence back. */
  onChoose?: (stage: "prospect" | "keep") => Promise<string>;
}

/** "Make them a Prospect too?" — shown before Move to contacts when a lead's stage is Lead. */
export function MoveToContactsDialog({ open, leads, onClose, onMoved, leadContactIds = null, onChoose }: MoveProps) {
  const { post } = useSparkApi();
  const [busy, setBusy] = useState<"prospect" | "keep" | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!open) { setBusy(null); setError(null); } }, [open]);

  async function move(stage: "prospect" | "keep") {
    setBusy(stage);
    setError(null);
    try {
      onMoved(onChoose ? await onChoose(stage) : await moveLeads(post, leads, stage, leadContactIds));
    } catch (err) {
      setError(friendlyApiError(err).message);
    } finally {
      setBusy(null);
    }
  }

  const many = leads.length > 1;
  const who = many ? `these ${leads.length} people` : (leads[0]?.name || "this person");
  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="MOVE TO CONTACTS"
      title="Make them a Prospect too?"
      size="confirm"
      footer={<IadmButton variant="ghost" onClick={onClose} disabled={!!busy}>Cancel</IadmButton>}
    >
      <div className="space-y-4 px-6 py-5 text-sm text-slate-700" data-move-to-contacts-dialog>
        <p>
          {many ? "Some of them are" : `${who} is`} a <strong>Lead</strong>. Moving {who} to your contacts keeps their lifecycle status unless you
          make them a Prospect now. Either way they leave your Lead Inbox and count toward your contacts.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!!busy} onClick={() => void move("prospect")} className="spark-btn spark-btn-accent spark-btn-sm" data-move-prospect>
            {busy === "prospect" ? "Moving..." : "Yes, Prospect"}
          </button>
          <button type="button" disabled={!!busy} onClick={() => void move("keep")} className="spark-btn spark-btn-secondary spark-btn-sm" data-move-keep>
            {busy === "keep" ? "Moving..." : "Keep as Lead"}
          </button>
        </div>
        {error && <p role="alert" className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">{error}</p>}
      </div>
    </IadmModal>
  );
}

type Post = <T>(path: string, body?: unknown) => Promise<T>;
type Put = <T>(path: string, body: unknown) => Promise<T>;

/**
 * Move these leads to contacts with this stage choice; the sentence to show.
 * One lead: its own door (with the people its window picked); several: the
 * bulk door, which says which could not be moved.
 */
export async function moveLeads(post: Post, leads: StageLead[], stage: "prospect" | "keep", leadContactIds: number[] | null = null): Promise<string> {
  if (leads.length === 1) {
    const r = await post<{ data?: { stage?: string; status?: string } }>(`/api/v1/leads/${leads[0].id}/move-to-contacts`, {
      stage, ...(leadContactIds && leadContactIds.length ? { lead_contact_ids: leadContactIds } : {}),
    });
    const st = (r as { data?: { stage?: string } })?.data?.stage;
    return `Moved to your contacts${st ? ` as ${stageLabel(st)}` : ""}.`;
  }
  const r = await post<{ data?: { moved?: number; failed?: Array<{ message?: string }> } }>("/api/v1/leads/bulk", { action: "move_to_contacts", lead_ids: leads.map((l) => l.id), stage });
  const d = (r as { data?: { moved?: number; failed?: Array<{ message?: string }> } })?.data || {};
  const n = d.moved ?? 0;
  const failed = d.failed?.length ?? 0;
  return `Moved ${n} ${n === 1 ? "person" : "people"} to your contacts${stage === "prospect" ? " (Leads made Prospects)" : ", each with their lifecycle status"}.${failed ? ` ${failed} could not be moved: ${d.failed?.[0]?.message || "try again"}` : ""}`;
}

/** Set these leads' stage; the sentence to show. The leads stay in the Lead Inbox. */
export async function setLeadsStage(put: Put, post: Post, leads: StageLead[], stage: string): Promise<string> {
  if (leads.length === 1) {
    await put(`/api/v1/leads/${leads[0].id}/lifecycle`, { stage });
    return `Lifecycle status set to ${stageLabel(stage)}.${leads[0].in_contacts || leads[0].contact_id ? "" : " They stay in your Lead Inbox."}`;
  }
  const r = await post<{ data?: { changed?: number; failed?: Array<{ message?: string }> } }>("/api/v1/leads/bulk", { action: "set_stage", lead_ids: leads.map((l) => l.id), stage });
  const d = (r as { data?: { changed?: number; failed?: Array<{ message?: string }> } })?.data || {};
  const failed = d.failed?.length ?? 0;
  return `${d.changed ?? 0} set to ${stageLabel(stage)}. They stay in your Lead Inbox.${failed ? ` ${failed} could not be changed: ${d.failed?.[0]?.message || "try again"}` : ""}`;
}

interface SetStageProps {
  open: boolean;
  leads: StageLead[];
  onClose: () => void;
  onSet: (sentence: string) => void;
}

/** Set the stage: the business's ladder as buttons; the lifecycle only. */
export function SetStageDialog({ open, leads, onClose, onSet }: SetStageProps) {
  const { put, post } = useSparkApi();
  const ladder = useLifecycleLadder();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (!open) { setBusy(null); setError(null); } }, [open]);
  const current = leads.length === 1 ? stageOfLead(leads[0]) : null;

  async function pick(stage: string) {
    setBusy(stage);
    setError(null);
    try {
      onSet(await setLeadsStage(put, post, leads, stage));
    } catch (err) {
      setError(friendlyApiError(err).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="spark"
      eyebrow="MODIFY LIFECYCLE"
      title={leads.length > 1 ? `Modify lifecycle for ${leads.length} people` : "Modify lifecycle"}
      size="confirm"
      footer={<IadmButton variant="ghost" onClick={onClose} disabled={!!busy}>Close</IadmButton>}
    >
      <div className="space-y-3 px-6 py-5 text-sm text-slate-700" data-set-stage-dialog>
        <p>Where {leads.length > 1 ? "they are" : "this person is"} in your customer lifecycle. Only the lifecycle status changes: they stay where they are.</p>
        <div className="flex flex-wrap gap-1.5">
          {ladder.map((st) => (
            <FilterChip
              key={st}
              active={st === current}
              onClick={() => { if (!busy && st !== current) void pick(st); }}
              title={st === current ? "Their lifecycle status now" : `Set the lifecycle status to ${stageLabel(st)}`}
            >
              {busy === st ? "Saving..." : stageLabel(st)}
            </FilterChip>
          ))}
        </div>
        {error && <p role="alert" className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">{error}</p>}
      </div>
    </IadmModal>
  );
}
