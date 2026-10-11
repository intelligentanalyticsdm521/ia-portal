/**
 * forgeBoardReview.ts — what the Board review screen says and offers (Phase 3, D11).
 *
 * forge-api decides everything (lib/boardReview.js there): who may do what,
 * when, and what Apply changes. This file turns its answers into words and
 * decides which buttons to OFFER — never which are allowed. A button shown to
 * someone who may not press it would be refused by the API in words; a button
 * hidden from someone who may is a defect, so the rules mirror the API's.
 *
 * Pure (no React, no import.meta.env): tested in test/forge-board-review.test.mjs.
 */
import type {
  BoardDecision, BoardPlanLine, BoardProblem, BoardReviewDetail, BoardReviewItem, BoardReviewSummary, BoardStage, MyAccess,
} from '../../lib/forgeApi';

export const STAGE_LABELS: Record<BoardStage, string> = {
  draft: 'Draft', open: 'Open for decisions', decided: 'Decided', applied: 'Applied',
};

export const DECISION_LABELS: Record<BoardDecision, string> = {
  approved: 'Approved', declined: 'Declined', deferred: 'Deferred',
};

export const DECISION_ORDER: BoardDecision[] = ['approved', 'declined', 'deferred'];

const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const dollars = (v: number | null | undefined) => (v === null || v === undefined ? 'no amount' : USD.format(Number(v)));

/** What happens at each stage, said at the top of a review. */
export function stageHelp(stage: BoardStage, waitingWord = 'Pending Approval', archived = false): string {
  /* An archived review offers no step, so it never tells you to take one
     (found clicking 11 Oct: an archived draft still said to add awards). */
  if (archived) {
    return stage === 'applied'
      ? "Archived. The board's decisions it applied stay on the awards; the review is kept for the record."
      : 'Archived. Nothing on its awards changed, and they can go on another review. It is kept for the record.';
  }
  switch (stage) {
    case 'draft':
      return `A draft. Add the assistance marked “${waitingWord}” that the board should decide on, then open it for the board.`;
    case 'open':
      return 'Open for the board. A board member records a decision on each award: approved (with the amount), declined or deferred. When every award has one, staff mark it decided.';
    case 'decided':
      return 'The board has decided every award. Check what will change below, then apply the decisions to the awards.';
    case 'applied':
    default:
      return "Applied. The board's decisions are on the awards, and each award's History says so.";
  }
}

/** "3 of 4 decided" */
export const progressLine = (r: Pick<BoardReviewSummary, 'item_count' | 'decided_count'>) =>
  `${r.decided_count} of ${r.item_count} decided`;

/** An award as one line: "A-12 for Robin Vale". */
export const awardLine = (it: { award_ref: string; client_name: string | null }) =>
  `${it.award_ref} for ${it.client_name ?? 'a client'}`;

/** The decision as it reads in the list: "Approved, $2,000.00", "Declined", "No decision yet". */
export function decisionLine(it: Pick<BoardReviewItem, 'decision' | 'amount_approved'>): string {
  if (!it.decision) return 'No decision yet';
  if (it.decision === 'approved') return `Approved, ${dollars(it.amount_approved)}`;
  return DECISION_LABELS[it.decision];
}

/** One line of Apply's confirm step: exactly what will happen to this award. */
export function planLine(p: BoardPlanLine): string {
  const who = awardLine(p);
  if (!p.changes) return `${who}: deferred, so it stays as it is (${p.from_status ?? 'no status'}, ${dollars(p.from_amount)}).`;
  const parts = [`status ${p.from_status ?? 'blank'} → ${p.to_status}`];
  if (p.decision === 'approved' && p.from_amount !== p.to_amount) {
    parts.push(`amount ${dollars(p.from_amount)} → ${dollars(p.to_amount)}`);
  }
  return `${who}: ${parts.join('; ')}.`;
}

/** The confirm step's headline: "2 approved, 1 declined and 1 deferred will be applied to 4 awards." */
export function planHeadline(plan: BoardPlanLine[]): string {
  const n = (d: BoardDecision) => plan.filter((p) => p.decision === d).length;
  const parts = DECISION_ORDER.filter((d) => n(d) > 0).map((d) => `${n(d)} ${d}`);
  const list = parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  const changing = plan.filter((p) => p.changes).length;
  return `${list} — ${changing} ${changing === 1 ? 'award changes' : 'awards change'} when you apply.`;
}

/**
 * Which buttons to offer this person on this review. Mirrors the API:
 *   staff and administrators (`write`) build, open, mark decided, apply, archive
 *   board members and administrators (`record_board_decision`) decide, while open
 * While access is still loading nothing that changes a review is offered.
 * A review holding awards this person cannot see (`hidden_items`) is an
 * administrator's to change.
 */
export function reviewActions(detail: Pick<BoardReviewDetail, 'review' | 'items' | 'hidden_items' | 'problems'>, access: MyAccess | null) {
  const { review } = detail;
  const live = !review.is_archived;
  const write = Boolean(access?.can.write) && live && detail.hidden_items === 0;
  const decide = Boolean(access?.can.record_board_decision) && live;
  const allDecided = detail.items.length > 0 && detail.items.every((it) => it.decision);
  return {
    rename: write && review.stage !== 'applied',
    addAwards: write && review.stage === 'draft',
    removeAward: write && review.stage === 'draft',
    open: write && review.stage === 'draft' && detail.items.length > 0,
    decide: decide && review.stage === 'open',
    markDecided: write && review.stage === 'open' && allDecided,
    apply: write && review.stage === 'decided' && detail.problems.length === 0,
    archive: write && review.stage !== 'applied',
  };
}

/** Why "Mark decided" is not offered yet, when that is the next step. */
export function waitingOn(items: BoardReviewItem[]): string | null {
  const left = items.filter((it) => !it.decision);
  if (!left.length) return null;
  return `${left.length} of ${items.length} ${items.length === 1 ? 'award' : 'awards'} ${left.length === 1 ? 'is' : 'are'} still waiting for the board's decision.`;
}

/**
 * The amount typed into the decision form: a number of dollars, or blank (the
 * API then uses the award's own amount), or not a number (said, not sent).
 */
export function parseAmount(raw: string): { ok: true; value: number | null } | { ok: false; message: string } {
  const s = String(raw ?? '').replace(/[$,\s]/g, '');
  if (!s) return { ok: true, value: null };
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(s)) {
    return { ok: false, message: 'The amount approved must be a number of dollars, like 2500 or 2500.50.' };
  }
  return { ok: true, value: Number(s) };
}

/**
 * One reason Apply refuses, in words. Every reason the API sends has its own
 * sentence: an award whose amount changed after the board decided read "has
 * no decision yet" (clicked, 10 Oct), because the screen knew three reasons
 * and called everything else undecided.
 */
export function problemLine(p: BoardProblem, waitingWord = 'Pending Approval'): string {
  switch (p.reason) {
    case 'status_changed': return `${p.award} is now “${p.current_status ?? 'blank'}”, not “${waitingWord}”.`;
    case 'archived': return `${p.award} was archived after going on this review.`;
    case 'undecided': return `${p.award} has no decision yet.`;
    case 'amount_changed':
      return `The amount of ${p.award} changed from ${dollars(p.from)} to ${dollars(p.to)} after going on this review.`;
    case 'client_changed':
      return p.award_ref && p.now_client
        ? `${p.award_ref} was moved to another client (now ${p.now_client}) after going on this review.`
        : `${p.award} was moved to another client after going on this review.`;
    case 'paid_over': return `${p.award} has ${dollars(p.paid)} paid on it already, more than the ${dollars(p.approved)} the board approved.`;
    case 'paid_declined': return `${p.award} has ${dollars(p.paid)} paid on it already, so it can't be marked “Never Approved”.`;
    default: return `${p.award} changed after going on this review.`;
  }
}

/** What to do about them, for the kinds of problem there are. With Payments
    switched off nobody is sent to archive a payment they cannot reach (R12). */
export function problemsAdvice(problems: BoardProblem[], waitingWord = 'Pending Approval', paymentsOn = true): string[] {
  const out: string[] = [];
  const statusLike = problems.filter((p) => p.reason === 'status_changed' || p.reason === 'archived');
  if (statusLike.length) {
    out.push(`Set ${statusLike.length === 1 ? 'that award' : 'those awards'} back to “${waitingWord}” if the board's decision should still apply, or archive this review.`);
  }
  if (problems.some((p) => p.reason === 'amount_changed' || p.reason === 'client_changed')) {
    out.push('The board decided on the award as it was: put it back as it was for this decision to apply, or put it on a new review.');
  }
  if (problems.some((p) => p.reason === 'paid_over' || p.reason === 'paid_declined')) {
    out.push(paymentsOn
      ? 'Archive a payment that was made in error, then apply again; or, if the board should decide again, archive this review and put the award on a new one.'
      : "Payments on assistance are turned off, so a payment made in error can't be archived until an administrator turns them on under Customize; then archive it and apply again. If the board should decide again, archive this review and put the award on a new one.");
  }
  if (problems.some((p) => p.reason === 'undecided')) {
    out.push('Record the board\'s decision on it, or take it off this review.');
  }
  return out;
}

/**
 * What Apply says once it has run: how many awards changed. The stage line
 * already says "Applied. The board's decisions are on the awards..."; the
 * notice repeated it in other words (clicked, 10 Oct).
 */
export function appliedNotice(plan: Pick<BoardPlanLine, 'changes'>[]): string {
  const n = plan.filter((l) => l.changes).length;
  return n === 0 ? 'Saved. No award needed changing.' : `Saved. ${n} ${n === 1 ? 'award was' : 'awards were'} changed.`;
}
