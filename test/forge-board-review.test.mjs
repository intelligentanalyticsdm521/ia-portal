// HESTIA Board review screen: what it offers whom, and what it says
// (src/pages/forge/forgeBoardReview.ts). Phase 3, scope D11.
//
// forge-api decides (lib/boardReview.js); the screen must not offer a button
// the API would refuse, nor hide one it would allow. Above all: the board
// member's ONE control is recording a decision on an open review.
//
// MUTATION-TESTED (each broken on purpose, the catching test named):
//   · reviewActions lets `write` decide (instead of record_board_decision) -> "a board member is offered the decision and nothing else"
//   · reviewActions ignores hidden_items                                    -> "a staff member who cannot see every award on a review is offered nothing that changes it"
//   · reviewActions offers apply while problems remain                      -> "Apply is offered only on a decided review with nothing in the way"
//   · planLine leaves out the amount change                                 -> "the confirm step says exactly what will change on each award"
//   · parseAmount accepts letters                                           -> "the amount approved is a number of dollars, or blank"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  STAGE_LABELS, appliedNotice, decisionLine, parseAmount, planHeadline, planLine, problemLine, problemsAdvice, progressLine, reviewActions,
  stageHelp, waitingOn,
} from "../src/pages/forge/forgeBoardReview.ts";

const CAN = {
  admin: { self: true, read: true, write: true, import: true, manage_access: true, manage_organisation: true, configure: true, record_board_decision: true, see_sensitive: true },
  staff: { self: true, read: true, write: true, import: true, manage_access: false, manage_organisation: false, configure: false, record_board_decision: false, see_sensitive: true },
  board: { self: true, read: true, write: false, import: false, manage_access: false, manage_organisation: false, configure: false, record_board_decision: true, see_sensitive: false },
  read_only: { self: true, read: true, write: false, import: false, manage_access: false, manage_organisation: false, configure: false, record_board_decision: false, see_sensitive: false },
};
const as = (role) => ({ role, roleLabel: role, roleSource: "assigned", roleSourceLabel: null, can: CAN[role], restrictedToAssigned: false, userId: null });

const item = (over = {}) => ({
  item_id: 1, assistance_id: 11, award_ref: "A-11", client_id: 5, client_name: "Robin Vale",
  status_when_added: "Pending Approval", amount_when_added: 2500, current_status: "Pending Approval", current_amount: 2500,
  award_archived: false, decision: null, amount_approved: null, note: null, decided_by: null, decided_at: null,
  start_date: null, end_date: null, ...over,
});
const detail = (stage, items = [item()], over = {}) => ({
  review: { board_review_id: 1, title: "October", stage, is_archived: false, item_count: items.length, decided_count: items.filter((i) => i.decision).length },
  items, hidden_items: 0, problems: [], ...over,
});
const offered = (d, role) => Object.entries(reviewActions(d, role ? as(role) : null)).filter(([, v]) => v).map(([k]) => k).sort();

test("a board member is offered the decision and nothing else", () => {
  for (const stage of ["draft", "open", "decided", "applied"]) {
    const want = stage === "open" ? ["decide"] : [];
    assert.deepEqual(offered(detail(stage), "board"), want, `board on a ${stage} review`);
    assert.deepEqual(offered(detail(stage), "read_only"), [], `read-only on a ${stage} review`);
  }
  assert.ok(!offered(detail("open"), "staff").includes("decide"), "staff do not record the board's decision");
  assert.ok(offered(detail("open"), "admin").includes("decide"), "an administrator can");
  assert.deepEqual(offered(detail("open"), null), [], "nothing that changes a review while access is still loading");
  assert.deepEqual(offered(detail("open", [item()], { review: { ...detail("open").review, is_archived: true } }), "board"), [],
    "nothing on an archived review");
});

test("staff build, open, mark decided and apply, each at its own stage", () => {
  assert.deepEqual(offered(detail("draft"), "staff"), ["addAwards", "archive", "open", "removeAward", "rename"]);
  assert.deepEqual(offered(detail("draft", []), "staff"), ["addAwards", "archive", "removeAward", "rename"],
    "no Open without an award on it (Take off is per award, so there is nothing to press)");
  assert.deepEqual(offered(detail("open"), "staff"), ["archive", "rename"], "Mark decided waits for every decision");
  assert.deepEqual(offered(detail("open", [item({ decision: "deferred" })]), "staff"), ["archive", "markDecided", "rename"]);
  assert.deepEqual(offered(detail("decided", [item({ decision: "approved", amount_approved: 2000 })]), "staff"), ["apply", "archive", "rename"]);
  assert.deepEqual(offered(detail("applied"), "staff"), [], "an applied review is the record of what the board decided");
});

test("Apply is offered only on a decided review with nothing in the way", () => {
  const d = detail("decided", [item({ decision: "approved", amount_approved: 2000, current_status: "Active" })],
    { problems: [{ item_id: 1, award: "A-11 for Robin Vale", reason: "status_changed", current_status: "Active" }] });
  assert.ok(!offered(d, "staff").includes("apply"));
  assert.ok(offered(d, "staff").includes("archive"), "it can still be archived");
});

test("a staff member who cannot see every award on a review is offered nothing that changes it", () => {
  const d = detail("draft", [item()], { hidden_items: 2 });
  assert.deepEqual(offered(d, "staff"), []);
  assert.deepEqual(offered({ ...d, review: { ...d.review, stage: "open" } }, "board"), ["decide"], "board is never limited");
});

test("the confirm step says exactly what will change on each award", () => {
  const plan = [
    { item_id: 1, assistance_id: 11, award_ref: "A-11", client_name: "Robin Vale", decision: "approved", from_status: "Pending Approval", to_status: "Approved", from_amount: 2500, to_amount: 2000, changes: true },
    { item_id: 2, assistance_id: 12, award_ref: "A-12", client_name: "Sam Okafor", decision: "declined", from_status: "Pending Approval", to_status: "Never Approved", from_amount: 1800, to_amount: 1800, changes: true },
    { item_id: 3, assistance_id: 13, award_ref: "A-13", client_name: "Lee Park", decision: "deferred", from_status: "Pending Approval", to_status: "Pending Approval", from_amount: 3000, to_amount: 3000, changes: false },
    { item_id: 4, assistance_id: 14, award_ref: "A-14", client_name: "Ana Ruiz", decision: "approved", from_status: "Pending Approval", to_status: "Approved", from_amount: 1200, to_amount: 1200, changes: true },
  ];
  assert.deepEqual(plan.map(planLine), [
    "A-11 for Robin Vale: status Pending Approval → Approved; amount $2,500.00 → $2,000.00.",
    "A-12 for Sam Okafor: status Pending Approval → Never Approved.",
    "A-13 for Lee Park: deferred, so it stays as it is (Pending Approval, $3,000.00).",
    "A-14 for Ana Ruiz: status Pending Approval → Approved.",
  ]);
  assert.equal(planHeadline(plan), "2 approved, 1 declined and 1 deferred — 3 awards change when you apply.");
  assert.equal(planHeadline([plan[2]]), "1 deferred — 0 awards change when you apply.");
});

test("the amount approved is a number of dollars, or blank", () => {
  assert.deepEqual(parseAmount(""), { ok: true, value: null });
  assert.deepEqual(parseAmount("2500"), { ok: true, value: 2500 });
  assert.deepEqual(parseAmount("$2,500.50"), { ok: true, value: 2500.5 });
  for (const bad of ["two thousand", "-5", "2500.555", "25e3"]) {
    const r = parseAmount(bad);
    assert.equal(r.ok, false, bad);
    assert.match(r.message, /must be a number of dollars, like 2500 or 2500\.50/);
  }
});

test("each stage, decision and count reads in plain words", () => {
  assert.deepEqual(STAGE_LABELS, { draft: "Draft", open: "Open for decisions", decided: "Decided", applied: "Applied" });
  assert.match(stageHelp("draft"), /Add the assistance marked “Pending Approval”/);
  assert.match(stageHelp("open"), /A board member records a decision on each award/);
  assert.match(stageHelp("decided"), /Check what will change below, then apply/);
  assert.match(stageHelp("applied"), /each award's History says so/);
  /* An archived review offers no step (found clicking 11 Oct). */
  assert.equal(stageHelp("draft", "Pending Approval", true),
    "Archived. Nothing on its awards changed, and they can go on another review. It is kept for the record.");
  assert.doesNotMatch(stageHelp("open", "Pending Approval", true), /records a decision|Add the assistance/);
  assert.match(stageHelp("applied", "Pending Approval", true), /^Archived\. The board's decisions it applied stay on the awards/);
  const reviewPage = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeBoardReviewPage.tsx"), "utf8");
  assert.match(reviewPage, /stageHelp\(review\.stage, words\.waiting, Boolean\(review\.is_archived\)\)/);
  assert.equal(decisionLine({ decision: "approved", amount_approved: 2000 }), "Approved, $2,000.00");
  assert.equal(decisionLine({ decision: "declined", amount_approved: null }), "Declined");
  assert.equal(decisionLine({ decision: null, amount_approved: null }), "No decision yet");
  assert.equal(progressLine({ item_count: 4, decided_count: 3 }), "3 of 4 decided");
  assert.equal(waitingOn([item({ decision: "approved" }), item({ item_id: 2 })]), "1 of 2 awards is still waiting for the board's decision.");
  assert.equal(waitingOn([item(), item({ item_id: 2 })]), "2 of 2 awards are still waiting for the board's decision.");
  assert.equal(waitingOn([item({ decision: "approved" })]), null);
  for (const s of ["draft", "open", "decided", "applied"]) assert.doesNotMatch(stageHelp(s), /\b[a-z]+_[a-z_]+\b|\bnull\b/);
});

test("every reason Apply refuses has its own sentence, and the advice fits the problem", () => {
  const award = "BR-TEST-2 for Wren Doortest";
  assert.equal(problemLine({ item_id: 1, award, reason: "amount_changed", from: 750, to: 800 }),
    "The amount of BR-TEST-2 for Wren Doortest changed from $750.00 to $800.00 after going on this review.");
  assert.equal(problemLine({ item_id: 1, award, reason: "client_changed" }),
    "BR-TEST-2 for Wren Doortest was moved to another client after going on this review.");
  assert.equal(problemLine({ item_id: 1, award: "BR-TEST-3 for Moss Testcase", reason: "client_changed", award_ref: "BR-TEST-3", now_client: "Moss Testcase" }),
    "BR-TEST-3 was moved to another client (now Moss Testcase) after going on this review.",
    "the new client is named as the new one (clicked, 10 Oct)");
  assert.equal(problemLine({ item_id: 1, award, reason: "status_changed", current_status: "Active" }),
    "BR-TEST-2 for Wren Doortest is now “Active”, not “Pending Approval”.");
  assert.equal(problemLine({ item_id: 1, award, reason: "archived" }), "BR-TEST-2 for Wren Doortest was archived after going on this review.");
  assert.equal(problemLine({ item_id: 1, award, reason: "undecided" }), "BR-TEST-2 for Wren Doortest has no decision yet.");
  assert.doesNotMatch(problemLine({ item_id: 1, award, reason: "amount_changed", from: 750, to: 800 }), /no decision/,
    "a changed amount is never called undecided (clicked, 10 Oct)");
  assert.deepEqual(problemsAdvice([{ item_id: 1, award, reason: "amount_changed", from: 750, to: 800 }]),
    ["The board decided on the award as it was: put it back as it was for this decision to apply, or put it on a new review."]);
  assert.deepEqual(problemsAdvice([{ item_id: 1, award, reason: "status_changed", current_status: "Active" }]),
    ["Set that award back to “Pending Approval” if the board's decision should still apply, or archive this review."]);
});

test("after Apply the notice says how many awards changed, not the stage line again", () => {
  assert.equal(appliedNotice([{ changes: true }, { changes: true }]), "Saved. 2 awards were changed.");
  assert.equal(appliedNotice([{ changes: true }, { changes: false }]), "Saved. 1 award was changed.");
  assert.equal(appliedNotice([]), "Saved. No award needed changing.");
  assert.notEqual(appliedNotice([{ changes: true }]), stageHelp("applied"));
});

test("a review step clears the rows' saved messages from the stage before", () => {
  const page = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeBoardReviewPage.tsx"), "utf8");
  assert.match(page, /setStepMsg\(\{ saved \}\);[\s\S]{0,200}?setRowMsg\(\{\}\);/);
});

test("Apply's problems about money already paid read as words, with what to do (11 Oct)", () => {
  const over = { item_id: 1, award: "A-20 for Robin Vale", reason: "paid_over", paid: 400, approved: 300 };
  const declined = { item_id: 2, award: "A-21 for Robin Vale", reason: "paid_declined", paid: 50 };
  assert.equal(problemLine(over), "A-20 for Robin Vale has $400.00 paid on it already, more than the $300.00 the board approved.");
  assert.equal(problemLine(declined), "A-21 for Robin Vale has $50.00 paid on it already, so it can't be marked “Never Approved”.");
  assert.deepEqual(problemsAdvice([over, declined]),
    ["Archive a payment that was made in error, then apply again; or, if the board should decide again, archive this review and put the award on a new one."]);
  assert.deepEqual(problemsAdvice([]), []);
  /* Payments switched off: nobody is sent to archive a payment on a tab they cannot open (R12). */
  const off = problemsAdvice([over], "Pending Approval", false);
  assert.equal(off.length, 1);
  assert.doesNotMatch(off[0], /^Archive a payment/);
  assert.equal(off[0], "Payments on assistance are turned off, so a payment made in error can't be archived until an administrator turns them on under Customize; then archive it and apply again. If the board should decide again, archive this review and put the award on a new one.");
  const page = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeBoardReviewPage.tsx"), "utf8");
  assert.match(page, /const paymentsOn = !featuresLoaded \|\| featureOn\(features, 'assistance_payments'\);/);
  assert.match(page, /problemsAdvice\(detail\.problems, words\.waiting, paymentsOn\)/);
});

// Clicked 31 Oct (book Test 30.13) at 1024 px: the "Record the decision" column
// was held at 260 px, so the awards table (637 px) overflowed its 562 px card and
// the refusal "Pick Approved, Declined or Deferred first." was cut off at the
// card edge behind a sideways scroll. Measured after the fix: 562 in 562.
// MUTATION-TESTED: min-w back to 260px -> red; overflow-wrap removed -> red.
test("the decision column fits the card at 1024 px", () => {
  const page = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeBoardReviewPage.tsx"), "utf8");
  const m = page.match(/can\.decide \? \(\s*<div className="flex min-w-\[(\d+)px\] flex-col gap-2">/);
  assert.ok(m, "the decision controls keep a minimum width");
  assert.ok(Number(m[1]) <= 180, `decision column min width ${m[1]}px pushes the table past a 1024 px card`);
  // Once a decision is saved, the decider's email (one long word) held the
  // Board's decision column at 194 px and the table went to 664 px again.
  assert.match(page, /\{it\.decided_by && \([\s\S]{0,400}<div className="text-xs text-slate-500 \[overflow-wrap:anywhere\]">/,
    "the decider's email wraps");
});
