// AgentApprovalCard — one thing an agent wants a yes or a no on.
//
// Deliberately the SAME three buttons, in the same order, with the same words
// and the same colours as the Responder's panel
// (components/spark/LeadResponderPanel.tsx): Approve & send · Edit · Decline.
// A client should learn this once and recognise it everywhere, which is the
// whole reason this build exists rather than four bespoke queues.
//
// Two differences from the Responder panel, both deliberate:
//   · the primary button's wording comes from the row, because approving a
//     campaign draft does NOT send anything (AG-2) and a button that says
//     "Approve & send" there would be a lie
//   · Decline takes a note. Every backend decline route on the line either
//     requires a reason (QTC) or records one (Field Ops override), and the
//     reason is what tone calibration learns from.
//
// ARGUS → Your team (contract ARGUS employees phase 1 §F.3) builds its
// Needs-you card on this one and passes four optional props; with none of them
// the card is exactly what it was:
//   · secondaryLabel        the second button's word ("Skip" in Needs you)
//   · requireEditsToApprove a held draft is never approved as written: Approve
//                           stays off until a word has changed
//   · declineNoteOptional   Skip asks why but does not insist (§F.3), except where
//                           the route requires a reason
//   · extra                 a control the approval needs (the social post's time)
//   · note                  a line under why it waited ("Written from your business details…")
//   · canEdit               whether this item's route takes edits at all
//   · onDecline omitted     no second button (a hand-off's Try again has nothing to skip)
//   · preview               the draft drawn as it will look (Needs you's DraftPreview),
//                           in place of its words read as plain text
//   · onEditInBuilder       Edit opens the builder the draft belongs to instead of the
//                           text box (kept for the kinds with no builder: replies)
//
// The engine is ARGUS AI. The model vendor is named nowhere.
import { useState, type ReactNode } from "react";
import { Send, Pencil, Trash2, AlertTriangle, Info, ExternalLink } from "lucide-react";
import type { AgentActivityRow } from "./types";
import { readableText } from "../../lib/readableText";
import { HELD_EDIT_WORDS } from "../../lib/team";

interface Props {
  row: AgentActivityRow;
  /** What the primary button says. "Approve & send" unless the row sends nothing. */
  approveLabel?: string;
  busy?: string | null;
  onApprove: (row: AgentActivityRow, edits?: { subject?: string; body?: string }) => void;
  onDecline?: (row: AgentActivityRow, note: string) => void;
  /** A line under why it waited. */
  note?: ReactNode;
  /** Whether the route takes edits; by default, any item with a body. */
  canEdit?: boolean;
  /** The second button's word. "Decline" unless the page says otherwise. */
  secondaryLabel?: string;
  /** Approve only after the words were changed (a held draft, AC2). */
  requireEditsToApprove?: boolean;
  /** The reason is asked for but not required. */
  declineNoteOptional?: boolean;
  /** The question the reason box asks. */
  declinePrompt?: string;
  /** A control the approval needs, shown above the buttons. */
  extra?: ReactNode;
  /** The draft as it will look, shown in place of its words. */
  preview?: ReactNode;
  /** Edit opens this draft's builder instead of the text box. */
  onEditInBuilder?: () => void;
  /** The draft is held by a check it failed: say beside Edit what saving does (agent output r4, 9 Dec 2026). */
  held?: boolean;
}

function when(ts: string | null | undefined) {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString();
}

export function AgentApprovalCard({
  row, approveLabel, busy, onApprove, onDecline,
  secondaryLabel, requireEditsToApprove, declineNoteOptional, declinePrompt, extra, note: noteLine, canEdit,
  preview, onEditInBuilder, held,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(row.detail?.subject || "");
  const [body, setBody] = useState(row.detail?.body || "");
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");

  const editable = (canEdit ?? true) && (!!onEditInBuilder || (typeof row.detail?.body === "string" && row.detail.body.length > 0));
  const primary = approveLabel || "Approve & send";
  const approveBusy = busy === `approve-${row.agent}-${row.id}`;
  const declineBusy = busy === `decline-${row.agent}-${row.id}`;
  const second = secondaryLabel || "Decline";
  const changed = subject !== (row.detail?.subject || "") || body !== (row.detail?.body || "");
  const openEdit = () => {
    if (onEditInBuilder) { onEditInBuilder(); return; }
    setEditing(true); setSubject(row.detail?.subject || ""); setBody(row.detail?.body || "");
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <div>
          <div className="text-xs font-semibold text-slate-900">{row.summary}</div>
          <div className="text-[11px] text-slate-500">
            {row.agent_label}
            {row.proposed_at ? ` · ${when(row.proposed_at)}` : ""}
          </div>
        </div>
        <span className="flex-shrink-0 text-[11px] text-slate-500">{row.attribution}</span>
      </header>

      <div className="space-y-2 px-3 py-2.5">
        {row.hold_note && (
          <div className="flex items-start gap-1.5 rounded bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900">
            <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
            <span>{row.hold_note}</span>
          </div>
        )}
        {noteLine}

        {editing ? (
          <div className="space-y-2">
            {row.detail?.subject != null && (
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                placeholder="Subject"
              />
            )}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
            />
            <div className="flex flex-wrap gap-2">
              {/* The control the approval needs (a social post's time) is shown while
                  editing too: Save & approve must never use a value the screen hid. */}
              {extra}
              <button
                onClick={() => { onApprove(row, { subject, body }); setEditing(false); }}
                disabled={approveBusy || (!!requireEditsToApprove && !changed)}
                className="rounded bg-violet-600 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40"
              >Save &amp; {primary.toLowerCase().startsWith("approve & ") ? primary.slice(10) : "approve"}</button>
              <button onClick={() => setEditing(false)} className="rounded border border-slate-300 px-2.5 py-1 text-xs">Cancel</button>
            </div>
          </div>
        ) : preview ? (
          <div data-approval-preview>{preview}</div>
        ) : (
          <>
            {row.detail?.subject && <div className="text-xs font-medium text-slate-800">{row.detail.subject}</div>}
            {row.detail?.body && (
              <div className="max-h-64 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                {/* An email draft is stored as HTML: read it as words, never as tags. */}
                {readableText(row.detail.body)}
              </div>
            )}
          </>
        )}

        {/* What the writer left out on purpose, in its own words: shown in the open,
            next to the draft, so a brief that asked for an offer the business does not
            allow is not read as half-ignored (dev click S22). */}
        {/* No pigeonholing (Brandon 10 Dec 2026): a share of drafts tries a style, picture or design outside the
            owner's top two, and says so; approving, editing or sending it back moves the owner's order. */}
        {row.detail?.trying_new && (
          <p data-trying-new className="rounded-md bg-violet-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-violet-900 ring-1 ring-violet-200">
            {row.detail.trying_new}
          </p>
        )}

        {row.detail?.confidence_note && (
          <p data-left-out-note className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <span className="font-medium">What it left out, and why: </span>{row.detail.confidence_note}
          </p>
        )}

        {Array.isArray(row.detail?.check_notes) && row.detail.check_notes.length > 0 && (
          <p data-check-notes className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <span className="font-medium">Look at this before you approve: </span>{row.detail.check_notes.join(" ")}
          </p>
        )}

        {row.detail?.why && (
          <details className="text-[11px] text-slate-500">
            <summary className="cursor-pointer select-none hover:text-slate-700">
              <Info className="mr-1 inline h-3 w-3" />What this is based on
            </summary>
            <p className="mt-1 whitespace-pre-wrap pl-4 leading-relaxed">{row.detail.why}</p>
            {row.detail.evidence && <p className="mt-1 pl-4">{row.detail.evidence}</p>}
            {typeof row.detail.reachable === "number" && (
              <p className="mt-1 pl-4">
                {row.detail.reachable} can be emailed
                {typeof row.detail.suppressed === "number" && row.detail.suppressed > 0
                  ? `, ${row.detail.suppressed} asked not to be`
                  : ""}
              </p>
            )}
          </details>
        )}

        {row.links.length > 0 && (
          <div className="flex flex-wrap gap-3 text-[11px]">
            {row.links.map((l) => (
              <a key={l.href} href={l.href} className="inline-flex items-center gap-1 text-violet-700 underline">
                <ExternalLink className="h-3 w-3" />{l.label}
              </a>
            ))}
          </div>
        )}

        {declining ? (
          <div className="space-y-2">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={declinePrompt || "Why not? One line is enough: it is how this gets better."}
              className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { onDecline?.(row, note.trim()); setDeclining(false); setNote(""); }}
                disabled={(!declineNoteOptional && !note.trim()) || declineBusy}
                className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40"
              >{second} it</button>
              <button onClick={() => { setDeclining(false); setNote(""); }} className="rounded border border-slate-300 px-2.5 py-1 text-xs">Cancel</button>
            </div>
          </div>
        ) : (
          !editing && (
            <div className="flex flex-wrap gap-2 pt-1">
              {extra}
              {/* A held draft has no Approve until its words change (9 Dec 2026, Codex r8: a disabled "Change the words, then
                  approve" with no way forward). Its first button is the way forward: Edit the words. */}
              {requireEditsToApprove ? (
                editable && (
                  <button
                    onClick={openEdit}
                    className="flex items-center gap-1 rounded bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-700"
                    data-held-edit
                  >
                    <Pencil className="h-3 w-3" />Edit the words
                  </button>
                )
              ) : (
                <button
                  onClick={() => onApprove(row)}
                  disabled={approveBusy}
                  className="flex items-center gap-1 rounded bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-700 disabled:opacity-40"
                >
                  <Send className="h-3 w-3" />{primary}
                </button>
              )}
              {editable && !requireEditsToApprove && (
                <button
                  onClick={openEdit}
                  className="flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3 w-3" />Edit
                </button>
              )}
              {held && editable && !requireEditsToApprove && (
                <span className="self-center text-[11px] text-amber-900" data-held-edit-note>{HELD_EDIT_WORDS}</span>
              )}
              {onDecline && (
                <button
                  onClick={() => setDeclining(true)}
                  disabled={declineBusy}
                  className="flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />{second}
                </button>
              )}
            </div>
          )
        )}

        {requireEditsToApprove && !editing && !declining && (
          <p className="text-[11px] text-amber-900" data-held-how>
            {editable
              ? "To clear the hold: press Edit the words, change what is named above, and save. IDA checks it again, and Approve comes back when nothing trips."
              : "This one can't be changed here. Skip it, or open it where it was made."}
          </p>
        )}

        <p className="text-[11px] text-slate-400">{row.cost_note}</p>
      </div>
    </section>
  );
}

export default AgentApprovalCard;
