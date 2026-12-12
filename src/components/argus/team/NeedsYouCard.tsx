// NeedsYouCard — one thing an agent left for the owner
// (contract ARGUS employees phase 1 §F.3), built on AgentApprovalCard.
//
// It answers four things in words before any button: WHAT it is (the summary),
// FROM WHICH ROLE ("from ARION · Blog Posts"), WHY IT WAITED (the
// server's held_words) and WHAT APPROVE DOES (the button's own label, from the
// product that owns the decision). Under them, which saved version of Your
// business it was written from.
//
// The buttons call the routes the row names (`decide`), never a second
// approval path. A held draft (`edits_required`) keeps Approve off until a word
// changes. A social post's Approve carries the time it should go out, default
// tomorrow 10:00 in this browser's time zone. There is no "approve all".
//
// A row whose only decision is Skip (an escalated Quote-to-Cash draft, a crew
// suggestion that names nobody) gets the Skip button and its question, so an
// item counted in "{n} need you" always has a way out. The products' own
// attribution line (it names the platform's company and says "Agent") is never
// drawn here: the job line says who made it (lib/team.ts cardRow).
//
// Every draft previews as it will look, and Edit opens its builder (scope
// SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT 2026-10-27): DraftPreview above the
// buttons (a blog post at four widths, a social post per channel, an email in
// the inbox, a reply in a bubble), and Edit opens DraftEditor (the composer,
// the post editor, Email Studio). A reply has no builder and keeps the text box.
// A builder's Save changes the draft and the list is read again; the changes
// also go with Approve, so an older server with no edit route still gets them.
// An ARION post's editor also has "When it goes out" and "Tell ARION what to
// change" (TellArion): an unplanned social post's time there is this card's
// "Goes out" time, and once ARION has a note the list is read again on close.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Send, Trash2 } from "lucide-react";
import { AgentApprovalCard } from "../../agents/AgentApprovalCard";
import {
  YOUR_BUSINESS_ROUTE, approveAllowed, approveLabelFor, briefCitedLine, cardKind, cardRow, heldWordsOf, isHeldRow,
  localToIso, skipPrompt, tomorrowAtTen, type NeedsYouRow,
} from "../../../lib/team";
import type { DecideInput } from "../../../hooks/useNeedsYou";
import { channelWords, formatInZone, isoToZoneInput, plannedDraftOf, type PlannedDraftView } from "../../../lib/agentKnowledge";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { draftKindOf, draftView } from "../../../lib/draftPreview";
import { useArionTeam } from "../../../hooks/useTeam";
import { useMockupBrand } from "../../../hooks/useMockupBrand";
import { DraftPreview } from "./DraftPreview";
import { DraftEditor, type DraftSaved } from "./DraftEditor";
import { DraftFacts } from "./DraftFacts";

/**
 * A draft written from the month plan (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING
 * §3.3): its date and time, type, channels, website category and tags, and the
 * featured image. Each line only when the row carries it, so a draft from
 * before the plan looks as it always did.
 */
export function PlannedDraftLines({ plan, outputId = null }: { plan: PlannedDraftView; outputId?: string | null }) {
  return (
    <div className="mt-1 space-y-1" data-planned-draft>
      {(plan.plannedAt || plan.label) && (
        <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-700">
          {plan.plannedAt && <span className="font-semibold" data-planned-when>Planned for {formatInZone(plan.plannedAt, plan.timeZone)}</span>}
          {plan.label && <span className="rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800 ring-1 ring-sky-200" data-planned-label>{plan.label}</span>}
        </p>
      )}
      {plan.channels.length > 0 && <p className="text-[11px] text-slate-600" data-planned-channels>Goes on {plan.channels.map(channelWords).join(", ")}</p>}
      {(plan.category || plan.tags.length > 0) && (
        <p className="text-[11px] text-slate-600" data-planned-website>
          {plan.category && <>Website category: {plan.category}</>}
          {plan.tags.length > 0 && <>{plan.category ? " · " : ""}Tags: {plan.tags.join(", ")}</>}
        </p>
      )}
      {plan.imageUrl && (
        <img src={plan.imageUrl} alt={plan.imageAlt || "The featured image"} className="mt-1 max-h-40 rounded ring-1 ring-slate-200" loading="lazy" data-planned-image />
      )}
      {!plan.imageUrl && outputId && plan.channels.length > 0 && <MakePicture outputId={outputId} />}
    </div>
  );
}

/**
 * A planned blog post with no picture (the first try failed) gets one more
 * try from here; the card shows it after a reload of Needs you.
 */
function MakePicture({ outputId }: { outputId: string }) {
  const api = useAgentKnowledge();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; words: string } | null>(null);
  const go = async () => {
    setBusy(true);
    setSaid(null);
    try {
      await api.makeImage(outputId);
      setSaid({ ok: true, words: "The picture is made. Open Needs you again to see it." });
    } catch (err) {
      setSaid({ ok: false, words: `No picture was made. ${apiErrorMessage(err)}` });
    } finally {
      setBusy(false);
    }
  };
  return (
    <p className="text-[11px] text-slate-600" data-planned-no-image>
      No picture yet.{" "}
      <button type="button" onClick={() => void go()} disabled={busy} className="font-semibold underline disabled:opacity-50" data-make-picture>
        {busy ? "Making it (up to a minute)…" : "Make the picture"}
      </button>
      {said && <span className={`ml-1 ${said.ok ? "text-emerald-800" : "text-rose-700"}`} role={said.ok ? "status" : "alert"}>{said.words}</span>}
    </p>
  );
}

interface Props {
  row: NeedsYouRow;
  /** The job's name on screen ("Blog posts"), when the page knows it. */
  jobName?: string | null;
  onDecide: (row: NeedsYouRow, which: "approve" | "skip" | "publish", input?: DecideInput) => Promise<{ ok: boolean; words: string }>;
  /** Read the list again (after a builder saved the draft). */
  onChanged?: () => void;
  /** Open the editor at once on a held post (Ask IDA's Needs you > Edit the words: one press, not two; Codex 9 Dec 2026 r2). */
  openEditor?: boolean;
}

export function NeedsYouCard({ row, jobName, onDecide, onChanged, openEditor = false }: Props) {
  const d = row.decide || {};
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; words: string } | null>(null);
  const plan = plannedDraftOf(row);
  // A planned draft goes out at its planned time unless the owner moves it.
  const [when, setWhen] = useState(() => (plan?.plannedAt ? isoToZoneInput(plan.plannedAt, null) : "") || tomorrowAtTen());
  const [skipping, setSkipping] = useState(false);
  const [reason, setReason] = useState("");
  const cited = briefCitedLine(row.brief_cited);
  const kind = cardKind(d);
  const arion = useArionTeam();
  const brand = useMockupBrand();
  const draftKind = draftKindOf(row);
  const view = useMemo(() => draftView(row), [row]);
  const [building, setBuilding] = useState(() => openEditor && isHeldRow(row) && (draftKind === "blog" || draftKind === "social"));
  // What a builder saved: sent with Approve too, and it lifts a held draft's "change a word first".
  const [saved, setSaved] = useState<DraftSaved | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const run = async (which: "approve" | "skip" | "publish", input?: DecideInput) => {
    setBusy(`${which === "skip" ? "decline" : which}-${row.agent}-${row.id}`);
    setSaid(null);
    const out = await onDecide(row, which, input);
    setSaid(out);
    setBusy(null);
  };

  const shown = cardRow(row, jobName);
  const citedLine = cited ? (
    <p className="text-[11px] text-slate-600">
      {cited.link ? <Link to={YOUR_BUSINESS_ROUTE} className="underline">{cited.words}</Link> : cited.words}
    </p>
  ) : null;
  const factsLine = <DraftFacts row={row} />;
  const hasFacts = !!(row.detail?.business_facts || row.detail?.season_note || row.detail?.offers_note);
  const note = citedLine || plan || hasFacts ? <>{citedLine}{plan && <PlannedDraftLines plan={plan} outputId={String(row.id)} />}{factsLine}</> : null;
  const saidLine = said && (
    <p className={`mt-1 text-xs ${said.ok ? "text-emerald-800" : "text-rose-700"}`} role={said.ok ? "status" : "alert"}>{said.words}</p>
  );

  // Approved already: the only thing left is the second press.
  if (kind === "publish" && d.publish) {
    const publishBusy = busy === `publish-${row.agent}-${row.id}`;
    return (
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2">
        <div className="flex items-start gap-2">
          <Send className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-900">{row.summary}</div>
            <div className="text-[11px] text-slate-600">{shown.agent_label}</div>
            <div className="text-[11px] text-slate-600">{shown.hold_note}</div>
            {note}
          </div>
          <button
            type="button"
            onClick={() => void run("publish")}
            disabled={publishBusy}
            className="flex-shrink-0 rounded border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-40"
          >
            {publishBusy ? "Sending…" : d.publish.label}
          </button>
        </div>
        {saidLine}
      </div>
    );
  }

  // Only Skip: the item can't be approved here, but it can be let go of.
  if (kind === "skip" && d.skip) {
    const skipBusy = busy === `decline-${row.agent}-${row.id}`;
    const required = d.skip.reason === "required";
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
        <div className="text-xs font-medium text-slate-900">{row.summary}</div>
        <div className="text-[11px] text-slate-500">{shown.agent_label}</div>
        <div className="text-[11px] text-slate-600">{shown.hold_note}</div>
        {note}
        {row.links.map((l) => (
          <a key={l.href} href={l.href} className="mr-3 text-[11px] text-violet-700 underline">{l.label}</a>
        ))}
        {skipping ? (
          <div className="mt-2 space-y-2">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder={skipPrompt(d.skip.reason)}
              aria-label={skipPrompt(d.skip.reason)}
              className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { const r = reason.trim(); setSkipping(false); setReason(""); void run("skip", { reason: r }); }}
                disabled={skipBusy || (required && !reason.trim())}
                className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40"
              >Skip it</button>
              <button type="button" onClick={() => { setSkipping(false); setReason(""); }} className="rounded border border-slate-300 px-2.5 py-1 text-xs">Cancel</button>
            </div>
          </div>
        ) : (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setSkipping(true)}
              disabled={skipBusy}
              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <Trash2 className="h-3 w-3" />Skip
            </button>
          </div>
        )}
        {saidLine}
      </div>
    );
  }

  if (kind !== "approve" || !d.approve) {
    // Nothing this page can decide: say what it is and where it came from, no buttons.
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
        <div className="text-xs font-medium text-slate-900">{row.summary}</div>
        <div className="text-[11px] text-slate-500">{shown.agent_label}</div>
        <div className="text-[11px] text-slate-600">{shown.hold_note}</div>
        {note}
        {row.links.map((l) => (
          <a key={l.href} href={l.href} className="mr-3 text-[11px] text-violet-700 underline">{l.label}</a>
        ))}
      </div>
    );
  }

  const approve = d.approve;
  const schedule = approve.when === "schedule";
  const canEdit = (approve.edits || []).length > 0;
  // A reply has no builder: it keeps the text box.
  const hasBuilder = canEdit && draftKind !== "reply" && (draftKind !== "email" || !!(view.bodyHtml || view.body));
  // The saved changes, drawn in the preview before the list is read again.
  const shownView = saved
    ? {
      ...view,
      ...(saved.edits.title !== undefined ? { title: saved.edits.title } : {}),
      ...(saved.edits.subject !== undefined ? { subject: saved.edits.subject } : {}),
      ...(saved.edits.body_html !== undefined ? { bodyHtml: saved.edits.body_html } : {}),
      ...(saved.edits.captions !== undefined ? { captions: saved.edits.captions } : {}),
      ...(saved.edits.body !== undefined ? (draftKind === "email" ? { bodyHtml: saved.edits.body } : { body: saved.edits.body }) : {}),
    }
    : view;
  const preview = (
    <DraftPreview
      kind={draftKind}
      view={shownView}
      brand={brand}
      refreshKey={refreshKey}
      loadPreview={row.source === "arion" ? (path) => arion.post(path, {}) : undefined}
    />
  );
  // Why it is held, when it is: the editor says it and points at the words (Codex r8 edit-clears-hold).
  const heldWords = isHeldRow(row) ? heldWordsOf(row) : null;
  const onSaved = (s: DraftSaved) => {
    setSaved(s);
    setSaid({ ok: s.ok !== false, words: s.words });
    if (!s.keepOpen) setBuilding(false);
    setRefreshKey((k) => k + 1);
    if (s.saved) onChanged?.();
  };
  const extra = schedule ? (
    <label className="flex items-center gap-1.5 text-[11px] text-slate-700">
      <span>Goes out</span>
      <input
        type="datetime-local"
        value={when}
        onChange={(e) => setWhen(e.target.value)}
        className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px]"
        aria-label="When it should go out"
      />
    </label>
  ) : null;

  return (
    <div>
      <AgentApprovalCard
        row={shown}
        approveLabel={approveLabelFor(row, approve)}
        busy={busy}
        secondaryLabel="Skip"
        requireEditsToApprove={!approveAllowed(approve, !!saved && !saved.stillHeld)}
        declineNoteOptional={d.skip?.reason !== "required"}
        declinePrompt={skipPrompt(d.skip?.reason)}
        canEdit={canEdit}
        held={!!heldWords}
        note={note}
        extra={extra}
        preview={preview}
        onEditInBuilder={hasBuilder ? () => setBuilding(true) : undefined}
        onApprove={(_r, edits) => void run("approve", {
          // The card's one heading box is the title of a post and the subject of an
          // email; a row with no heading sends none, so nothing is blanked. What a
          // builder saved goes with it.
          edits: edits
            ? { ...(row.detail?.subject != null ? { title: edits.subject, subject: edits.subject } : {}), body: edits.body }
            : saved ? saved.edits : null,
          scheduledFor: schedule ? localToIso(when) : null,
        })}
        onDecline={d.skip ? (_r, reason) => void run("skip", { reason }) : undefined}
      />
      {approve.approve_anyway && !saved && (
        <p className="mt-1 text-[11px] text-slate-600" data-approve-anyway>
          Held for its wording only. If you have read it and it is fine as it is,{" "}
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void run("approve", { edits: null, scheduledFor: schedule ? localToIso(when) : null, approveAnyway: true })}
            className="font-semibold text-violet-700 underline disabled:opacity-50"
          >Approve anyway</button>.
        </p>
      )}
      {saidLine}
      {building && (
        <DraftEditor kind={draftKind} view={shownView} brand={brand} onClose={() => setBuilding(false)} onSaved={onSaved}
          row={row} scheduleWhen={when} onScheduleWhen={setWhen} onAsked={() => onChanged?.()} held={heldWords} />
      )}
    </div>
  );
}

export default NeedsYouCard;
