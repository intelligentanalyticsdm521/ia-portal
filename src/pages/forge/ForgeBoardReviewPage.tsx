/**
 * ForgeBoardReviewPage — put assistance in front of the board, record its
 * decisions, apply them in one step (HESTIA Phase 3, scope D11).
 *
 *   The list     every board review, newest meeting first: where each one is
 *                (Draft, Open for decisions, Decided, Applied) and how many of
 *                its awards the board has decided. Staff start a new one here;
 *                it opens as soon as it is made.
 *   A review     (?record=<id>) its awards and, for each, the board's decision.
 *                Staff add awards marked Pending Approval to a draft and open
 *                it; a board member records approved (with the amount),
 *                declined or deferred on each award; staff mark it decided,
 *                then Apply — after a confirm step that lists exactly what will
 *                change on every award.
 *
 * forge-api decides who may do each step (lib/boardReview.js there); this
 * screen only stops offering what would be refused (forgeBoardReview.ts
 * reviewActions). Every save says it saved; every refusal is the API's own
 * sentence, beside the button that was pressed.
 *
 * Board review is off for an organization until an administrator turns it on
 * (Customize → Features); until then this screen says so and nothing else.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { IadmModal } from '../../components/IadmModal';
import {
  addBoardReviewAwards, applyBoardReview, archiveBoardReview, createBoardReview, getBoardReview, listBoardReviews,
  listWaitingAwards, markBoardReviewDecided, openBoardReview, recordBoardDecision, removeBoardReviewAward,
  updateBoardReview,
  type BoardDecision, type BoardReviewDetail, type BoardReviewItem, type BoardReviewSummary, type BoardStage,
  type WaitingAward,
} from '../../lib/forgeApi';
import { Button, Card, EmptyState, ForgeLayout, Pill } from './ForgeLayout';
import { shortDate } from './forgeConfig';
import { describeActivity } from './forgeHistory';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import { configureAllowed } from './forgeAccess';
import { screenRoute } from './forgeSoftware';
import {
  DECISION_LABELS, DECISION_ORDER, STAGE_LABELS, awardLine, decisionLine, dollars, parseAmount, planHeadline, planLine,
  appliedNotice, problemLine, problemsAdvice, progressLine, reviewActions, stageHelp, waitingOn,
} from './forgeBoardReview';
import { describeError, useForgeAccess, useForgeApi } from './useForge';

const inputCls = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm';
type Msg = { error?: string | null; saved?: string | null };

const stageTone = (s: BoardStage): 'slate' | 'green' | 'amber' =>
  s === 'open' ? 'amber' : s === 'decided' || s === 'applied' ? 'green' : 'slate';

function Said({ msg, className = '' }: { msg: Msg | null | undefined; className?: string }) {
  if (!msg || (!msg.error && !msg.saved)) return null;
  return (
    <p className={`text-sm ${msg.error ? 'text-red-600' : 'text-emerald-700'} ${className}`} role={msg.error ? 'alert' : 'status'}>
      {msg.error ?? msg.saved}
    </p>
  );
}

export function ForgeBoardReviewPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('record');
  const reviewId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const { features, loaded, failed } = useForgeFeatures();
  const access = useForgeAccess();

  const open = useCallback((id: number | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('record', String(id)); else next.delete('record');
    setParams(next);
  }, [params, setParams]);

  if (!loaded) {
    return (
      <ForgeLayout title="Board review" loading={!failed} loadingLabel="Loading board review…"
        error={failed ? "We couldn't check whether board review is on for your organization. Reload the page to try again." : null}>
        {null}
      </ForgeLayout>
    );
  }
  if (!featureOn(features, 'board_review')) {
    return (
      <ForgeLayout title="Board review" subtitle="Put a batch of assistance in front of your board and apply its decisions in one step.">
        <Card>
          <p className="text-sm text-slate-700">Board review is turned off for your organization.</p>
          <p className="mt-2 text-sm text-slate-600">
            {configureAllowed(access)
              ? <>You can turn it on under <Link className="font-medium text-slate-900 underline underline-offset-2" to={screenRoute('hestia', 'customize')}>Customize → Features</Link>. Turning it on adds “Pending Approval”, “Approved” and “Never Approved” to your Assistance status list if they are not there already.</>
              : 'An administrator in your organization can turn it on under Customize.'}
          </p>
        </Card>
      </ForgeLayout>
    );
  }
  return reviewId
    ? <ReviewPage key={reviewId} id={reviewId} onBack={() => open(null)} />
    : <ReviewList onOpen={(id) => open(id)} />;
}

/* ================================================================= list */

function ReviewList({ onOpen }: { onOpen: (id: number) => void }) {
  const { ready, withParams } = useForgeApi();
  const access = useForgeAccess();
  const canStart = Boolean(access?.can.write);
  const [rows, setRows] = useState<BoardReviewSummary[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [meeting, setMeeting] = useState('');
  const [msg, setMsg] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  /* What is waiting for the board, on the page itself (13 Nov 2026, Brandon,
     walk E1: "I see the client in assistance and their status is pending
     review but I don't see them in board review"; mockup tab 2 passed). The
     awards were only listed after Start review > Add awards. All are ticked
     to start with; a review starts with the ticked ones in one step. */
  const [waiting, setWaiting] = useState<WaitingAward[] | null>(null);
  const [unticked, setUnticked] = useState<Set<number>>(new Set());
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    withParams(listWaitingAwards)
      .then((a) => { if (!cancelled) setWaiting(a); })
      .catch((e) => { if (!cancelled) setWaiting([]); console.error(e); });
    return () => { cancelled = true; };
  }, [ready, withParams]);
  const picked = (waiting ?? []).filter((a) => !unticked.has(a.assistance_id)).map((a) => a.assistance_id);
  const toggleWaiting = (aid: number) => setUnticked((s) => {
    const n = new Set(s);
    if (n.has(aid)) n.delete(aid); else n.add(aid);
    return n;
  });

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    withParams((p) => listBoardReviews(p, showArchived))
      .then((r) => { if (!cancelled) { setRows(r); setError(null); } })
      .catch((e) => { if (!cancelled) setError(describeError(e, 'the board reviews')); console.error(e); });
    return () => { cancelled = true; };
  }, [ready, withParams, showArchived]);

  const start = async () => {
    setBusy(true); setMsg(null);
    try {
      const made = await withParams((p) => createBoardReview(p, { title, meeting_on: meeting || null }));
      if (picked.length) {
        try {
          await withParams((p) => addBoardReviewAwards(p, made.board_review_id, picked));
        } catch (e) {
          /* The review exists; say so rather than lose it. It opens, and Add awards is there. */
          console.error(e);
        }
      }
      onOpen(made.board_review_id);   // a new review opens as soon as it is made
    } catch (e) { setMsg({ error: describeError(e, 'the new board review') }); console.error(e); }
    finally { setBusy(false); }
  };

  return (
    <ForgeLayout
      title="Board review"
      subtitle="Put a batch of assistance waiting for approval in front of your board, record the board's decision on each award, then apply them all in one step."
      error={error}
    >
      <Card dataTour="forge-board-waiting" title={waiting ? `Waiting for the board (${waiting.length})` : 'Waiting for the board'}
        action={<span className="text-xs text-slate-500">Assistance waiting for approval and not on a review yet</span>}>
        {!waiting ? <EmptyState>Loading…</EmptyState> : waiting.length === 0 ? (
          <EmptyState>Nothing is waiting for the board. An award set to “Pending Approval” on the Assistance screen shows here.</EmptyState>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {canStart && <th className="w-8 px-2.5 py-2 pl-5"><span className="sr-only">Include</span></th>}
                  <th className={`px-2.5 py-2 ${canStart ? '' : 'pl-5'}`}>Client</th>
                  <th className="px-2.5 py-2">Award</th>
                  <th className="px-2.5 py-2 text-right">Amount</th>
                  <th className="px-2.5 py-2 pr-5">From</th>
                </tr>
              </thead>
              <tbody>
                {waiting.map((a) => (
                  <tr key={a.assistance_id} className="border-b border-slate-100">
                    {canStart && (
                      <td className="px-2.5 py-2 pl-5">
                        <input type="checkbox" aria-label={`Include ${a.client_name ?? 'this award'} ${a.award_ref}`}
                          checked={!unticked.has(a.assistance_id)} onChange={() => toggleWaiting(a.assistance_id)} />
                      </td>
                    )}
                    <td className={`px-2.5 py-2 font-medium text-slate-900 ${canStart ? '' : 'pl-5'}`}>{a.client_name ?? 'A client'}</td>
                    <td className="px-2.5 py-2 text-slate-600">{a.award_ref}</td>
                    <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">{dollars(a.value_amount)}</td>
                    <td className="px-2.5 py-2 pr-5 text-slate-600">{a.start_date ? shortDate(a.start_date) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {canStart && (
          <div className="mt-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Title</span>
                <input className={`${inputCls} mt-1`} value={title} placeholder="October board meeting" onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Meeting date</span>
                <input type="date" className={`${inputCls} mt-1`} value={meeting} onChange={(e) => setMeeting(e.target.value)} />
              </label>
              <Button variant="primary" onClick={start} disabled={busy} dataTour="forge-board-start">
                {busy ? 'Starting…' : picked.length
                  ? `Start a review with these ${picked.length}`
                  : 'Start review'}
              </Button>
            </div>
            <Said msg={msg} className="mt-2" />
          </div>
        )}
      </Card>
      <Card
        title="Board reviews"
        action={(
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        )}
      >
        {!rows ? <EmptyState>Loading board reviews…</EmptyState> : rows.length === 0 ? (
          <EmptyState>
            No board reviews yet.{canStart ? ' Start one above, then add the assistance the board should decide on.' : ''}
          </EmptyState>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-2.5 py-2 pl-5">Review</th>
                  <th className="px-2.5 py-2">Meeting</th>
                  <th className="px-2.5 py-2">Where it is</th>
                  <th className="px-2.5 py-2">Decided</th>
                  <th className="px-2.5 py-2 pr-5 text-right">Approved</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.board_review_id} className="cursor-pointer border-b border-slate-100 hover:bg-slate-50"
                      onClick={() => onOpen(r.board_review_id)}>
                    <td className="px-2.5 py-2 pl-5 font-medium text-slate-900">
                      <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => onOpen(r.board_review_id)}>
                        {r.title}
                      </button>
                      {r.is_archived && <span className="ml-2"><Pill>Archived</Pill></span>}
                    </td>
                    <td className="px-2.5 py-2 text-slate-600">{shortDate(r.meeting_on)}</td>
                    <td className="px-2.5 py-2"><Pill tone={stageTone(r.stage)}>{STAGE_LABELS[r.stage]}</Pill></td>
                    <td className="px-2.5 py-2 text-slate-600">{progressLine(r)}</td>
                    <td className="px-2.5 py-2 pr-5 text-right tabular-nums text-slate-700">
                      {r.approved_total ? dollars(r.approved_total) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </ForgeLayout>
  );
}

/* =============================================================== review */

type DecisionDraft = { decision: BoardDecision | ''; amount: string; note: string };

function ReviewPage({ id, onBack }: { id: number; onBack: () => void }) {
  const { ready, withParams } = useForgeApi();
  const access = useForgeAccess();
  /* Whether Payments is switched on: Apply's advice about a payment made in error depends on it (R12). */
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const paymentsOn = !featuresLoaded || featureOn(features, 'assistance_payments');
  const [detail, setDetail] = useState<BoardReviewDetail | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [stepMsg, setStepMsg] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  const [rowMsg, setRowMsg] = useState<Record<number, Msg>>({});
  const [drafts, setDrafts] = useState<Record<number, DecisionDraft>>({});
  const [editing, setEditing] = useState(false);
  const [edit, setEdit] = useState({ title: '', meeting: '' });
  const [editMsg, setEditMsg] = useState<Msg | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmApply, setConfirmApply] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await withParams((p) => getBoardReview(p, id));
      setDetail(d);
      setLoadErr(null);
      setDrafts(Object.fromEntries(d.items.map((it) => [it.item_id, {
        decision: it.decision ?? '',
        amount: it.amount_approved !== null && it.amount_approved !== undefined ? String(it.amount_approved) : '',
        note: it.note ?? '',
      }])));
    } catch (e) { setLoadErr(describeError(e, 'this board review')); console.error(e); }
  }, [withParams, id]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const can = useMemo(() => (detail ? reviewActions(detail, access) : null), [detail, access]);

  /** Run one step; say it saved (or why not) beside the step buttons; reload. */
  const step = async (fn: () => Promise<unknown>, saved: string, what: string) => {
    setBusy(true); setStepMsg(null);
    try {
      await fn();
      setStepMsg({ saved });
      /* The rows' own "Saved: Approved, $300.00." belonged to the stage before;
         after Mark decided it sat in the Note column (clicked, 10 Oct). */
      setRowMsg({});
      await load();
      return true;
    } catch (e) {
      setStepMsg({ error: describeError(e, what) });
      console.error(e);
      return false;
    } finally { setBusy(false); }
  };

  const saveDecision = async (it: BoardReviewItem) => {
    const d = drafts[it.item_id];
    if (!d?.decision) { setRowMsg((m) => ({ ...m, [it.item_id]: { error: 'Pick Approved, Declined or Deferred first.' } })); return; }
    const amt = parseAmount(d.amount);
    if (d.decision === 'approved' && !amt.ok) { setRowMsg((m) => ({ ...m, [it.item_id]: { error: amt.message } })); return; }
    setRowMsg((m) => ({ ...m, [it.item_id]: {} }));
    try {
      const r = await withParams((p) => recordBoardDecision(p, id, it.item_id, {
        decision: d.decision as BoardDecision,
        amount_approved: d.decision === 'approved' && amt.ok ? amt.value : null,
        note: d.note.trim() || null,
      }));
      setRowMsg((m) => ({ ...m, [it.item_id]: { saved: `Saved: ${decisionLine(r)}.` } }));
      await load();
    } catch (e) {
      setRowMsg((m) => ({ ...m, [it.item_id]: { error: describeError(e, 'this decision') } }));
      console.error(e);
    }
  };

  const removeAward = async (it: BoardReviewItem) => {
    setRowMsg((m) => ({ ...m, [it.item_id]: {} }));
    try {
      await withParams((p) => removeBoardReviewAward(p, id, it.item_id));
      setStepMsg({ saved: `${awardLine(it)} was taken off this review.` });
      await load();
    } catch (e) {
      setRowMsg((m) => ({ ...m, [it.item_id]: { error: describeError(e, 'this award') } }));
      console.error(e);
    }
  };

  const saveEdit = async () => {
    setEditMsg(null);
    try {
      await withParams((p) => updateBoardReview(p, id, { title: edit.title, meeting_on: edit.meeting || null }));
      setEditing(false);
      setStepMsg({ saved: 'Saved.' });
      await load();
    } catch (e) { setEditMsg({ error: describeError(e, 'this review') }); console.error(e); }
  };

  const back = (
    <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" aria-hidden /> All board reviews
    </button>
  );

  if (loadErr) {
    return <ForgeLayout title="Board review" error={loadErr}><div>{back}</div></ForgeLayout>;
  }
  if (!detail || !can) {
    return <ForgeLayout title="Board review" loading loadingLabel="Loading this board review…">{null}</ForgeLayout>;
  }
  const { review, items, words } = detail;
  const undecidedNote = review.stage === 'open' ? waitingOn(items) : null;

  return (
    <div className="space-y-6">
      <div>{back}</div>
      <ForgeLayout
        title={review.title}
        subtitle={`${review.meeting_on ? `Meeting ${shortDate(review.meeting_on)} · ` : ''}${progressLine(review)}`}
        actions={(
          <>
            <Pill tone={stageTone(review.stage)}>{STAGE_LABELS[review.stage]}</Pill>
            {review.is_archived && <Pill>Archived</Pill>}
            {can.rename && !editing && (
              <Button onClick={() => { setEdit({ title: review.title, meeting: review.meeting_on ? String(review.meeting_on).slice(0, 10) : '' }); setEditing(true); }}>
                Edit
              </Button>
            )}
          </>
        )}
      >
        {editing && (
          <Card title="Title and meeting date">
            <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto_auto] sm:items-end">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Title</span>
                <input className={`${inputCls} mt-1`} value={edit.title} onChange={(e) => setEdit((x) => ({ ...x, title: e.target.value }))} />
              </label>
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Meeting date</span>
                <input type="date" className={`${inputCls} mt-1`} value={edit.meeting} onChange={(e) => setEdit((x) => ({ ...x, meeting: e.target.value }))} />
              </label>
              <Button onClick={() => { setEditing(false); setEditMsg(null); }}>Cancel</Button>
              <Button variant="primary" onClick={saveEdit}>Save</Button>
            </div>
            <Said msg={editMsg} className="mt-2" />
          </Card>
        )}

        <Card>
          <p className="text-sm text-slate-700">{stageHelp(review.stage, words.waiting, Boolean(review.is_archived))}</p>
          {detail.hidden_items > 0 && (
            <p className="mt-2 text-sm text-slate-600">
              {detail.hidden_items} more {detail.hidden_items === 1 ? 'award on this review is' : 'awards on this review are'} for
              clients not assigned to you, so you can look at this review but an administrator makes its changes.
            </p>
          )}
          {undecidedNote && <p className="mt-2 text-sm text-amber-800">{undecidedNote}</p>}
          {review.stage === 'decided' && detail.problems.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <p className="font-medium">This review can't be applied as it stands.</p>
              <ul className="mt-1 list-disc pl-5">
                {detail.problems.map((p) => <li key={p.item_id}>{problemLine(p, words.waiting)}</li>)}
              </ul>
              {problemsAdvice(detail.problems, words.waiting, paymentsOn)
                .map((line) => <p key={line} className="mt-1">{line}</p>)}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {can.addAwards && <Button onClick={() => setAdding(true)}>Add awards</Button>}
            {can.open && (
              <Button variant="primary" disabled={busy}
                onClick={() => step(() => withParams((p) => openBoardReview(p, id)), 'Opened. Board members can now record their decisions.', 'this review')}>
                Open for the board
              </Button>
            )}
            {can.markDecided && (
              <Button variant="primary" disabled={busy}
                onClick={() => step(() => withParams((p) => markBoardReviewDecided(p, id)), 'Marked decided. Check what will change, then apply.', 'this review')}>
                Mark decided
              </Button>
            )}
            {can.apply && detail.plan && (
              <Button variant="primary" disabled={busy} onClick={() => { setStepMsg(null); setConfirmApply(true); }}>Apply decisions…</Button>
            )}
            {can.archive && !confirmArchive && (
              <Button variant="danger" disabled={busy} onClick={() => setConfirmArchive(true)}>Archive review</Button>
            )}
            {confirmArchive && (
              <span className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-800">
                Archive this review? It leaves the list and its awards can go on another review. Nothing on the awards changes.
                <Button variant="danger" size="sm" disabled={busy}
                  onClick={async () => { if (await step(() => withParams((p) => archiveBoardReview(p, id)), 'Archived.', 'this review')) setConfirmArchive(false); }}>
                  Archive
                </Button>
                <Button size="sm" onClick={() => setConfirmArchive(false)}>Cancel</Button>
              </span>
            )}
          </div>
          <Said msg={stepMsg} className="mt-2" />
        </Card>

        <Card title={`Awards (${items.length})`}>
          {items.length === 0 ? (
            <EmptyState>
              No awards on this review yet.{can.addAwards ? ` Press “Add awards” to pick assistance marked “${words.waiting}”.` : ''}
            </EmptyState>
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-2.5 py-2 pl-5">Award</th>
                    <th className="px-2.5 py-2">Status now</th>
                    <th className="px-2.5 py-2 text-right">Amount now</th>
                    <th className="px-2.5 py-2">Board's decision</th>
                    <th className="px-2.5 py-2 pr-5">{can.decide ? 'Record the decision' : can.removeAward ? 'Actions' : 'Note'}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const d = drafts[it.item_id] ?? { decision: '', amount: '', note: '' };
                    const set = (patch: Partial<DecisionDraft>) => setDrafts((x) => ({ ...x, [it.item_id]: { ...d, ...patch } }));
                    return (
                      <tr key={it.item_id} className="border-b border-slate-100 align-top">
                        <td className="px-2.5 py-2 pl-5">
                          <div className="font-medium text-slate-900">{it.client_name ?? 'A client'}</div>
                          <div className="text-xs text-slate-500">{it.award_ref}{it.start_date ? ` · from ${shortDate(it.start_date)}` : ''}</div>
                        </td>
                        <td className="px-2.5 py-2 text-slate-700">
                          {it.current_status ?? '—'}
                          {it.award_archived && <span className="ml-1"><Pill tone="red">Archived</Pill></span>}
                        </td>
                        <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">{dollars(it.current_amount)}</td>
                        <td className="px-2.5 py-2">
                          <div className={it.decision ? 'font-medium text-slate-900' : 'text-slate-500'}>{decisionLine(it)}</div>
                          {it.decided_by && (
                            /* An email is one long word; let it wrap so this column does not
                               push Record the decision off the card at 1024 px. */
                            <div className="text-xs text-slate-500 [overflow-wrap:anywhere]">
                              {it.decided_by}{it.decided_at ? ` · ${new Date(it.decided_at).toLocaleString()}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 pr-5">
                          {can.decide ? (
                            <div className="flex min-w-[170px] flex-col gap-2">
                              <div className="flex flex-wrap gap-2">
                                <select aria-label={`Decision on ${awardLine(it)}`} className={`${inputCls} w-auto`}
                                  value={d.decision} onChange={(e) => set({ decision: e.target.value as BoardDecision | '' })}>
                                  <option value="">Pick a decision…</option>
                                  {DECISION_ORDER.map((x) => <option key={x} value={x}>{DECISION_LABELS[x]}</option>)}
                                </select>
                                {d.decision === 'approved' && (
                                  <input aria-label={`Amount approved for ${awardLine(it)}`} className={`${inputCls} w-36`}
                                    inputMode="decimal" placeholder={it.current_amount !== null ? String(it.current_amount) : 'Amount'}
                                    value={d.amount} onChange={(e) => set({ amount: e.target.value })} />
                                )}
                              </div>
                              <input aria-label={`Note on ${awardLine(it)}`} className={inputCls} placeholder="Note (optional)"
                                value={d.note} onChange={(e) => set({ note: e.target.value })} />
                              <div><Button size="sm" variant="primary" onClick={() => saveDecision(it)}>Save decision</Button></div>
                              {d.decision === 'approved' && !d.amount && (
                                <p className="text-xs text-slate-500">Left blank, the award's own amount ({dollars(it.current_amount)}) is approved.</p>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1">
                              {it.note && <span className="text-slate-700">{it.note}</span>}
                              {can.removeAward && (
                                <div><Button size="sm" onClick={() => removeAward(it)}>Take off this review</Button></div>
                              )}
                              {!it.note && !can.removeAward && <span className="text-slate-400">—</span>}
                            </div>
                          )}
                          <Said msg={rowMsg[it.item_id]} className="mt-1 text-xs" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={`History (${detail.activity.length})`}>
          {detail.activity.length === 0 ? <EmptyState>No changes recorded yet.</EmptyState> : (
            <ul className="space-y-2 text-sm">
              {detail.activity.map((a) => (
                <li key={a.activity_id} className="flex flex-wrap gap-x-2 text-slate-600">
                  <span className="text-slate-400">{new Date(a.occurred_at).toLocaleString()}</span>
                  <span className="font-medium text-slate-800">{a.actor ?? 'system'}</span>
                  <span>{describeActivity(a)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </ForgeLayout>

      {adding && (
        <AddAwards
          reviewId={id}
          waitingWord={words.waiting}
          onClose={() => setAdding(false)}
          onAdded={async (n) => { setAdding(false); setStepMsg({ saved: `Saved. ${n} ${n === 1 ? 'award was' : 'awards were'} added.` }); await load(); }}
        />
      )}

      {confirmApply && detail.plan && (
        <ApplyConfirm
          plan={detail.plan}
          busy={busy}
          error={stepMsg?.error ?? null}
          onCancel={() => { setConfirmApply(false); setStepMsg(null); }}
          onApply={async () => {
            const ok = await step(async () => {
              const r = await withParams((p) => applyBoardReview(p, id));
              return r;
            }, appliedNotice(detail.plan ?? []), "the board's decisions");
            if (ok) setConfirmApply(false);
          }}
        />
      )}
    </div>
  );
}

/* ========================================================== add awards */

function AddAwards({ reviewId, waitingWord, onClose, onAdded }: {
  reviewId: number; waitingWord: string; onClose: () => void; onAdded: (n: number) => void;
}) {
  const { withParams } = useForgeApi();
  const [awards, setAwards] = useState<WaitingAward[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    withParams(listWaitingAwards)
      .then((a) => { if (!cancelled) setAwards(a); })
      .catch((e) => { if (!cancelled) setErr(describeError(e, 'the assistance waiting for approval')); console.error(e); });
    return () => { cancelled = true; };
  }, [withParams]);

  const toggle = (aid: number) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(aid)) n.delete(aid); else n.add(aid);
    return n;
  });

  const add = async () => {
    if (!picked.size) { setErr('Tick at least one award, then add them.'); return; }
    setBusy(true); setErr(null);
    try {
      const r = await withParams((p) => addBoardReviewAwards(p, reviewId, [...picked]));
      onAdded(r.added);
    } catch (e) { setErr(describeError(e, 'these awards')); console.error(e); }
    finally { setBusy(false); }
  };

  return (
    <IadmModal
      open
      onClose={busy ? () => {} : onClose}
      product="forge"
      eyebrow="Board review"
      title="Add awards to this review"
      size="info"
      z={80}
      footer={(
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-red-600" role="alert">{err}</span>
          <div className="flex gap-2">
            <Button onClick={onClose} disabled={busy}>Cancel</Button>
            <Button variant="primary" onClick={add} disabled={busy || !picked.size}>
              {busy ? 'Adding…' : picked.size ? `Add ${picked.size} ${picked.size === 1 ? 'award' : 'awards'}` : 'Add awards'}
            </Button>
          </div>
        </div>
      )}
    >
      <div className="px-6 py-5 text-sm text-slate-700">
        <p className="mb-3">
          Assistance marked “{waitingWord}” that is not on another board review. To put an award here, set its status to
          “{waitingWord}” on the Assistance screen first.
        </p>
        {!awards ? <EmptyState>Loading…</EmptyState> : awards.length === 0 ? (
          <EmptyState>No assistance is waiting for approval right now.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {awards.map((a) => (
              <li key={a.assistance_id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                  <input type="checkbox" checked={picked.has(a.assistance_id)} onChange={() => toggle(a.assistance_id)} />
                  <span className="flex-1">
                    <span className="font-medium text-slate-900">{a.client_name ?? 'A client'}</span>
                    <span className="ml-2 text-xs text-slate-500">{a.award_ref}{a.start_date ? ` · from ${shortDate(a.start_date)}` : ''}</span>
                  </span>
                  <span className="tabular-nums text-slate-700">{dollars(a.value_amount)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </IadmModal>
  );
}

/* ======================================================== apply confirm */

function ApplyConfirm({ plan, busy, error, onCancel, onApply }: {
  plan: NonNullable<BoardReviewDetail['plan']>; busy: boolean; error: string | null;
  onCancel: () => void; onApply: () => void;
}) {
  const changing = plan.filter((p) => p.changes);
  const staying = plan.filter((p) => !p.changes);
  return (
    <IadmModal
      open
      onClose={busy ? () => {} : onCancel}
      product="forge"
      eyebrow="Board review"
      title="Apply the board's decisions"
      size="info"
      z={80}
      footer={(
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-red-600" role="alert">{error}</span>
          <div className="flex gap-2">
            <Button onClick={onCancel} disabled={busy}>Cancel</Button>
            <Button variant="primary" onClick={onApply} disabled={busy}>
              {busy ? 'Applying…' : `Apply to ${changing.length} ${changing.length === 1 ? 'award' : 'awards'}`}
            </Button>
          </div>
        </div>
      )}
    >
      <div className="space-y-4 px-6 py-5 text-sm text-slate-700">
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
          {planHeadline(plan)} Nothing has changed yet — this happens only when you press Apply, all at once, and it
          can be done only once.
        </p>
        {changing.length > 0 && (
          <section>
            <h3 className="font-semibold text-slate-900">What will change</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {changing.map((p) => <li key={p.item_id}>{planLine(p)}</li>)}
            </ul>
          </section>
        )}
        {staying.length > 0 && (
          <section>
            <h3 className="font-semibold text-slate-900">Left as they are</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {staying.map((p) => <li key={p.item_id}>{planLine(p)}</li>)}
            </ul>
          </section>
        )}
        <p className="text-xs text-slate-500">Each award's History will say the board's decision was applied, and from which review.</p>
      </div>
    </IadmModal>
  );
}

export default ForgeBoardReviewPage;
