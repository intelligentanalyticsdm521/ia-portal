// ContentPlanPanel — the Plan tab of the Blog and Social role pages
// (ARGUS → Agents → ARION - Blog / ARION - Social, SCOPE_ARGUS_NAVIGATION_2026-10-31;
// it was the "Plan next month" window on the role cards, scope
// SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 §3.3). A role on a monthly
// Schedule plans and writes the month by itself on its day (arion-api
// lib/roles/contentRoles.js planNextMonth); this tab shows that plan and is
// where the owner plans or changes it by hand.
//
//   Open      reads next month's plan for this role (arion-api GET
//             /arion/content-plan?month=YYYY-MM). None yet: "Plan next month"
//             asks ARION to plan it (POST /arion/content-plan/propose
//             { roleKey, month }), which takes 30 to 90 seconds.
//   The list  each row's date and time in the business's own time zone (Your
//             business, else the plan's), its type label, topic, keyword,
//             channels and, for the blog, the website category and tags. A
//             planned row can be removed or its topic, keyword and date
//             changed (PATCH /arion/content-plan/:id).
//   Write     "Write these drafts" sends the kept rows (POST
//             /arion/content-plan/write { itemIds }), then reads the plan every
//             few seconds until each row is written or failed, and says the
//             drafts are waiting in Needs you.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, FileText, Loader2, Pencil, Trash2 } from "lucide-react";
import { planDraftHref, planPreviewHref } from "../../../lib/contentPlanLinks";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { CHAT_POLL_MS, planHeading, type PlanRunStatus } from "../../../lib/contentPlanChat";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
// One planNeedsSetup for both shapes: ARION's 409 error and a message in words (lib/planNeedsSetup).
import { PLAN_SETUP_WORDS, planNeedsSetup } from "../../../lib/roleBanner";
import {
  PLAN_POLL_GIVE_UP_MS, PLAN_POLL_MS, channelWords, formatInZone, isoToZoneInput, keptItems, monthWords, planMonthFromSearch,
  planProgress, planStatusWords, roleIsBlog, writableIds, zoneInputToIso, directionFitOf,
  type PlanItem,
} from "../../../lib/agentKnowledge";

const STATUS_TONE: Record<string, string> = {
  proposed: "text-slate-600",
  approved: "text-slate-600",
  drafting: "text-sky-700",
  questions: "text-amber-700",
  drafted: "text-emerald-700",
  failed: "text-rose-700",
};

const TYPE_WORDS: Record<string, string> = {
  blog_post: "Blog post", social_post: "Social post", social_carousel: "Carousel", social_reel: "Reel", social_story: "Story",
};

/**
 * One plan row (the Plan tab and Ask IDA's chat). The row is VIEWABLE: View opens every detail read-only
 * (date, type, topic, keyword, how it follows the owner's direction, the whole brief, channels, website), and
 * Edit is its own button (Brandon, 20 Nov 2026: "I can't view these I can edit them"). In the chat a Keep
 * tick says whether Write these drafts sends it.
 */
export function PlanRow({ item, tz, blog, editable, busy, onSave, onRemove, kept, onKeep, note }: {
  item: PlanItem;
  tz: string | null;
  blog: boolean;
  editable: boolean;
  busy: boolean;
  onSave: (patch: { topic?: string; keyword?: string; planned_at?: string }) => Promise<boolean>;
  onRemove: () => void;
  /** The chat's Keep tick (undefined: no tick, the Plan tab). */
  kept?: boolean;
  onKeep?: (keep: boolean) => void;
  /** A line under the row (the chat: "Its topic waits for your pick above"). */
  note?: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [topic, setTopic] = useState(item.topic);
  const [keyword, setKeyword] = useState(item.keyword || "");
  const [when, setWhen] = useState(isoToZoneInput(item.planned_at, tz));
  const fit = directionFitOf(item.brief);
  // A written piece opens its own draft: Needs you on that one item (?item=), preview and Edit in place (agent output r4, 9 Dec 2026).
  const draftHref = planDraftHref(item.status, item.output_id, blog);
  // Preview is its own button (Codex r13 preview-a-document); View stays the plan's details.
  const previewHref = planPreviewHref(item.status, item.item_id);
  const start = () => { setTopic(item.topic); setKeyword(item.keyword || ""); setWhen(isoToZoneInput(item.planned_at, tz)); setEditing(true); };
  const save = async () => {
    const patch: { topic?: string; keyword?: string; planned_at?: string } = {};
    if (topic.trim() !== item.topic) patch.topic = topic.trim();
    if (keyword.trim() !== (item.keyword || "")) patch.keyword = keyword.trim();
    const iso = zoneInputToIso(when, tz);
    if (iso && iso !== (item.planned_at ? new Date(item.planned_at).toISOString() : null)) patch.planned_at = iso;
    if (!Object.keys(patch).length) { setEditing(false); return; }
    if (await onSave(patch)) setEditing(false);
  };
  return (
    <li className="py-2.5 text-xs" data-plan-row={item.item_id}>
      {editing ? (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="block sm:col-span-3">
            <span className="font-medium text-slate-800">Topic</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-800">Keyword</span>
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs" />
          </label>
          <label className="block">
            <span className="font-medium text-slate-800">Date and time</span>
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs" />
          </label>
          <div className="flex items-end gap-2">
            <button type="button" onClick={() => void save()} disabled={busy || !topic.trim()} className="rounded bg-blue-600 px-2.5 py-1 font-semibold text-white disabled:opacity-40">Save</button>
            <button type="button" onClick={() => setEditing(false)} disabled={busy} className="rounded border border-slate-300 px-2.5 py-1">Cancel</button>
          </div>
        </div>
      ) : (
        // One column, so a narrow chat never squeezes the words (20 Nov 2026 re-click: 38 px wide in the chat).
        <div className="flex items-start gap-2">
          {onKeep && (
            <input type="checkbox" checked={!!kept} onChange={(e) => onKeep(e.target.checked)} disabled={busy} aria-label={`Keep: ${item.topic}`} className="mt-0.5 h-3.5 w-3.5" data-plan-keep={item.item_id} />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900" data-plan-when>{formatInZone(item.planned_at, tz)}</span>
              {item.label && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200" data-plan-label>{item.label}</span>}
              <span className={`text-[11px] font-semibold ${STATUS_TONE[item.status] || "text-slate-600"}`} data-plan-status={item.status}>
                {item.status === "drafting" && <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />}
                {draftHref ? <Link to={draftHref} className="underline" data-plan-open-draft={item.item_id}>Written: open its draft</Link> : planStatusWords(item.status)}
              </span>
            </div>
            <button type="button" onClick={() => setViewing((v) => !v)} className="mt-0.5 block text-left text-slate-800 hover:underline" aria-expanded={viewing} data-plan-view={item.item_id}>{item.topic}</button>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {item.keyword && <>Keyword: {item.keyword}</>}
              {item.channels.length > 0 && <>{item.keyword ? " · " : ""}On {item.channels.map(channelWords).join(", ")}</>}
            </p>
            {blog && (item.website.category || item.website.tags.length > 0) && (
              <p className="mt-0.5 text-[11px] text-slate-500" data-plan-website>
                {item.website.category && <>Category: {item.website.category}</>}
                {item.website.tags.length > 0 && <>{item.website.category ? " · " : ""}Tags: {item.website.tags.join(", ")}</>}
              </p>
            )}
            {fit && <p className="mt-0.5 text-[11px] text-emerald-800" data-plan-fit>Your direction: {fit}</p>}
            {note && <p className="mt-0.5 text-[11px] text-amber-800" data-plan-note>{note}</p>}
            {viewing && (
              <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-lg bg-slate-50 p-2.5 text-[11px] ring-1 ring-slate-200" data-plan-details={item.item_id}>
                <dt className="font-semibold text-slate-600">When</dt><dd className="text-slate-800">{formatInZone(item.planned_at, tz)}</dd>
                <dt className="font-semibold text-slate-600">Type</dt><dd className="text-slate-800">{[item.label, item.content_type ? TYPE_WORDS[item.content_type] || item.content_type : null].filter(Boolean).join(" · ") || "Not set"}</dd>
                <dt className="font-semibold text-slate-600">Title</dt><dd className="text-slate-800">{item.topic}</dd>
                <dt className="font-semibold text-slate-600">Keyword</dt><dd className="text-slate-800">{item.keyword || "None"}</dd>
                <dt className="font-semibold text-slate-600">State</dt><dd className="text-slate-800">{planStatusWords(item.status)}</dd>
                {item.channels.length > 0 && <><dt className="font-semibold text-slate-600">Channels</dt><dd className="text-slate-800">{item.channels.map(channelWords).join(", ")}</dd></>}
                {blog && <><dt className="font-semibold text-slate-600">Website</dt><dd className="text-slate-800">{[item.website.category && `Category: ${item.website.category}`, item.website.tags.length > 0 && `Tags: ${item.website.tags.join(", ")}`, item.website.author && `Author: ${item.website.author}`, item.website.slug && `Address: /${item.website.slug}`].filter(Boolean).join(" · ") || "Not set"}</dd></>}
                {item.owner_input && <><dt className="font-semibold text-slate-600">Your words</dt><dd className="text-slate-800">ARION drafts it, asks you its questions here, then rewrites it with your answers.</dd></>}
                <dt className="font-semibold text-slate-600">Brief</dt><dd className="whitespace-pre-line break-words text-slate-800" data-plan-brief>{item.brief || "No brief."}</dd>
              </dl>
            )}
            {item.status === "failed" && item.error && <p className="mt-0.5 text-[11px] text-rose-700" role="alert">{item.error}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setViewing((v) => !v)} className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px]" data-plan-view-button={item.item_id}><Eye className="h-3 w-3" />{viewing ? "Hide" : "View"}</button>
            {previewHref && <Link to={previewHref} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-50" data-plan-preview-button={item.item_id}><FileText className="h-3 w-3" />Preview</Link>}
            {draftHref && <Link to={draftHref} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-50" data-plan-open-draft-button={item.item_id}><FileText className="h-3 w-3" />Open the draft</Link>}
            {editable && (
              <>
                <button type="button" onClick={start} disabled={busy} className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] disabled:opacity-40" data-plan-edit><Pencil className="h-3 w-3" />Edit</button>
                <button type="button" onClick={onRemove} disabled={busy} className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-700 disabled:opacity-40" data-plan-remove><Trash2 className="h-3 w-3" />Remove</button>
              </>
            )}
          </div>
          </div>
        </div>
      )}
    </li>
  );
}

export function ContentPlanPanel({ role, roleName, onOpenNeedsYou, onSetup = null, onSetUp, setUpLabel }: {
  role: string;
  roleName: string;
  /** Go to Needs you (and read it again) once drafts are written. */
  onOpenNeedsYou: () => void;
  /** Open Set up ARION (the role page's setup questions), shown when the plan is refused for no Playbook. */
  onSetup?: (() => void) | null;
  /** Where the role has no Playbook yet and this page has no "Set up ARION" of its own (Social > Plan): the control that starts it. */
  onSetUp?: () => void;
  setUpLabel?: string;
}) {
  const api = useAgentKnowledge();
  const month = useRef(planMonthFromSearch(typeof window === "undefined" ? "" : window.location.search)).current;
  const blog = roleIsBlog(role);
  const [items, setItems] = useState<PlanItem[] | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The plan was refused: this role has no Playbook yet (D-ARION-SOCIAL-PLAN-SETUP-POINTER).
  const [needsSetup, setNeedsSetup] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  // The rows sent to be written: progress is read over these.
  const [writing, setWriting] = useState<string[] | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  // What ARION is planning for this month now (a run from Ask IDA): shown and waited for, never planned twice.
  const [run, setRun] = useState<PlanRunStatus | null>(null);
  const [heldWords, setHeldWords] = useState<string | null>(null);
  const [earlyNote, setEarlyNote] = useState<string | null>(null);
  // What ARION said about how it planned (e.g. from the standard set): kept with the month by arion-api and read with the
  // plan, so a plan made from Ask IDA and every later visit show them too (D-ARION-PLAN-NOTES-HIDDEN, 14 Dec 2026).
  const [planNotes, setPlanNotes] = useState<string[]>([]);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const read = useCallback(async () => {
    const r = await api.plan(role, month);
    if (!alive.current) return null;
    setItems(r.items);
    setRun(r.planning);
    setEarlyNote(r.earlyNote || null);
    setPlanNotes(r.notes || []);
    if (r.timeZone) setTz((t) => t || r.timeZone);
    return r.items;
  }, [api, role, month]);

  // One read on open: the business's time zone and the month's plan.
  useEffect(() => {
    if (!api.ready) return;
    void api.timeZone().then((z) => { if (alive.current && z) setTz(z); });
    read().then((list) => {
      // Rows already being written (the panel was closed mid-way): carry on showing their progress.
      const busyRows = (list || []).filter((i) => ["approved", "drafting"].includes(i.status)).map((i) => i.item_id);
      if (busyRows.length) setWriting((list || []).filter((i) => ["approved", "drafting", "drafted", "failed"].includes(i.status)).map((i) => i.item_id));
    }).catch((err) => setLoadError(`We couldn't load the plan just now. ${apiErrorMessage(err)}`));
  }, [api, read]);

  // While drafts are written: read the plan every few seconds until each row is done.
  const pollDone = !!(writing && items && planProgress(items, writing).done);
  useEffect(() => {
    if (!writing || pollDone) return;
    const started = Date.now();
    const id = setInterval(() => {
      if (Date.now() - started > PLAN_POLL_GIVE_UP_MS) { clearInterval(id); setGaveUp(true); return; }
      read().catch(() => undefined);
    }, PLAN_POLL_MS);
    return () => clearInterval(id);
  }, [writing, pollDone, read]);

  // While ARION plans this month from Ask IDA: read every few seconds until it lands (D-IDA-CONTENT-PLAN-NOT-IN-CHAT).
  const runRunning = !!run?.running;
  useEffect(() => {
    if (!runRunning) return;
    const id = setInterval(() => { read().catch(() => undefined); }, CHAT_POLL_MS);
    return () => clearInterval(id);
  }, [runRunning, read]);

  /** again: Plan again (replaces the proposed rows; the owner pressed it). */
  const propose = async (again = false) => {
    setError(null);
    setNeedsSetup(false);
    setPlanning(true);
    setSeconds(0);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    try {
      const r = again ? await api.propose(role, month, { replace: true }) : await api.propose(role, month);
      if (r.timeZone) setTz((z) => z || r.timeZone);
      setPlanNotes(r.notes || []);
      // The answer is the list; read it again only when the answer carried none.
      if (r.items.length) setItems(r.items);
      else await read();
    } catch (err) {
      // The month already has a plan (made from Ask IDA meanwhile): show it, never replace it unasked.
      await read().catch(() => undefined);
      if (planNeedsSetup(err)) setNeedsSetup(true);
      else setError(`ARION couldn't plan the month. ${apiErrorMessage(err)}`);
    } finally {
      clearInterval(t);
      setPlanning(false);
    }
  };

  const patch = async (item: PlanItem, change: { topic?: string; keyword?: string; planned_at?: string; remove?: boolean }) => {
    setBusy(item.item_id);
    setError(null);
    try {
      await api.patchItem(item.item_id, change);
      await read();
      return true;
    } catch (err) {
      setError(apiErrorMessage(err));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const write = async () => {
    if (!items) return;
    const ids = writableIds(items);
    if (!ids.length) return;
    setBusy("write");
    setError(null);
    try {
      const out = await api.write(ids);
      setHeldWords(out.held.length ? out.held.join(" ") : null);
      setGaveUp(false);
      setWriting(ids);
      await read();
    } catch (err) {
      setError(`Nothing was written. ${apiErrorMessage(err)}`);
    } finally {
      setBusy(null);
    }
  };

  const shown = items ? keptItems(items) : [];
  const toWrite = items ? writableIds(items) : [];
  const onlyRetries = !!items && toWrite.length > 0 && toWrite.every((id) => items.find((i) => i.item_id === id)?.status === "failed");
  const progress = writing && items ? planProgress(items, writing) : null;
  const when = monthWords(month);

  return (
    <section className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200" aria-label={`${roleName}: ${when}`} data-plan-panel>
      <h2 className="text-sm font-bold text-slate-900" data-plan-heading>{shown.length ? planHeading(month, shown) : when}</h2>
      <div className="space-y-3">
        <p className="text-xs text-slate-600">
          ARION plans the month from how this role works, what it already wrote, and what it learned. Times are your business&rsquo;s own
          {tz ? ` (${tz})` : ""}. Nothing is written or posted until you press Write these drafts (or its Schedule writes the month on its day), and each draft waits for you in Needs you.
        </p>

        {earlyNote && <p className="rounded bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 ring-1 ring-sky-200" data-plan-early-note>{earlyNote}</p>}
        {planNotes.map((n, i) => <p key={i} className="rounded bg-sky-50 px-3 py-2 text-xs text-sky-900 ring-1 ring-sky-200" role="status" data-plan-standard-note>{n}</p>)}
        {loadError && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{loadError}</p>}
        {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{error}</p>}
        {needsSetup && (
          <div className="space-y-2 rounded-lg bg-amber-50 px-3 py-3 text-xs text-amber-900 ring-1 ring-amber-200" role="alert" data-plan-needs-setup>
            <p className="font-semibold">{PLAN_SETUP_WORDS.line(roleName)}</p>
            {(onSetup || onSetUp) && <p>{PLAN_SETUP_WORDS.how}</p>}
            {onSetup && (
              <button type="button" onClick={() => { setNeedsSetup(false); onSetup(); }} className="rounded bg-blue-600 px-3 py-1.5 font-semibold text-white" data-plan-setup>{PLAN_SETUP_WORDS.button}</button>
            )}
            {/* A page with no Set up ARION of its own (Social > Plan) starts it its own way (D-SOCIAL-PLAN-NEXT-MONTH-DEAD-END). */}
            {!onSetup && onSetUp && (
              <button type="button" onClick={() => { setNeedsSetup(false); onSetUp(); }} className="rounded bg-blue-600 px-3 py-1.5 font-semibold text-white" data-plan-set-up>{setUpLabel || PLAN_SETUP_WORDS.button}</button>
            )}
          </div>
        )}
        {error && onSetUp && planNeedsSetup(error) && (
          <button type="button" onClick={onSetUp} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white" data-plan-set-up>{setUpLabel || "Set up ARION"}</button>
        )}
        {items === null && !loadError && <p className="text-xs text-slate-500">Loading…</p>}

        {runRunning && !planning && (
          <div className="flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-3 text-xs text-slate-800 ring-1 ring-sky-200" role="status" data-plan-run>
            <Loader2 className="mt-0.5 h-4 w-4 flex-shrink-0 animate-spin text-sky-700" />
            <span>ARION is planning {when} now (asked in Ask IDA). It shows here when it lands; nothing needs pressing.</span>
          </div>
        )}

        {planning && (
          <div className="flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-3 text-xs text-slate-800 ring-1 ring-sky-200" role="status" data-plan-working>
            <Loader2 className="mt-0.5 h-4 w-4 flex-shrink-0 animate-spin text-sky-700" />
            <span>ARION is planning {when}. This usually takes 30 to 90 seconds; keep this page open. ({seconds} s)</span>
          </div>
        )}

        {items !== null && shown.length === 0 && !planning && !runRunning && (
          <div className="rounded-lg bg-slate-50 p-4 text-xs text-slate-700 ring-1 ring-slate-200">
            <p>Nothing is planned for {when} yet.</p>
            <button type="button" onClick={() => void propose()} className="mt-2 rounded bg-blue-600 px-3 py-1.5 font-semibold text-white" data-plan-propose>Plan next month</button>
          </div>
        )}

        {shown.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-lg bg-white px-3 ring-1 ring-slate-200" data-plan-list>
            {shown.map((i) => (
              <PlanRow
                key={i.item_id}
                item={i}
                tz={tz}
                blog={blog}
                editable={i.status === "proposed" && !writing?.includes(i.item_id)}
                busy={busy !== null}
                onSave={(p) => patch(i, p)}
                onRemove={() => void patch(i, { remove: true })}
              />
            ))}
          </ul>
        )}

        {heldWords && <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200" role="status">{heldWords}</p>}

        {progress && (
          <div className={`rounded-lg px-3 py-2 text-xs ring-1 ${progress.done ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-sky-50 text-slate-800 ring-sky-200"}`} role="status" data-plan-progress>
            <p>{progress.words}</p>
            {gaveUp && !progress.done && <p className="mt-1">This is taking longer than usual. The drafts still arrive in Needs you as each is written.</p>}
            {(progress.done || progress.drafted > 0) && (
              <button type="button" onClick={onOpenNeedsYou} className="mt-1 font-semibold underline" data-plan-open-needs>Open Needs you</button>
            )}
          </div>
        )}

        {toWrite.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void write()} disabled={busy !== null} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" data-plan-write>
              {busy === "write" ? "Sending…" : `${onlyRetries ? "Try these again" : "Write these drafts"} (${toWrite.length})`}
            </button>
            <span className="text-[11px] text-slate-500">They are written one at a time, a minute or two each.</span>
          </div>
        )}

        {/* Plan again: replaces the rows not written yet; written drafts stay (26 Oct 2026: a plan that
            came out wrong had no way back but removing every row by hand). */}
        {items !== null && items.some((i) => i.status === "proposed") && !planning && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <button type="button" onClick={() => void propose(true)} disabled={busy !== null || runRunning} className="rounded border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 disabled:opacity-40" data-plan-again>Plan again</button>
            <span>Replaces the planned rows above. Drafts already written stay.</span>
          </div>
        )}
      </div>
    </section>
  );
}

export default ContentPlanPanel;
