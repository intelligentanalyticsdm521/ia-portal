// Board review shows what is waiting for the board (13 Nov 2026).
//
// Brandon, walk E1: "I see the client in assistance and their status is
// pending review but I don't see them in board review". The award was only
// listed after Start review > Add awards. Mockup tab 2 passed: the page opens
// with "Waiting for the board (N)", all ticked, and the title, meeting date and
// "Start a review with these N" in that card; an Overview tile; and a line on
// an award waiting for approval.
//
// MUTATION-TESTED: the awards not added on start (addBoardReviewAwards call
// removed from start) -> "a review starts with the ticked awards".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.resolve(p), "utf8");
const page = read("src/pages/forge/ForgeBoardReviewPage.tsx");

test("the page lists what is waiting, all ticked", () => {
  assert.match(page, /withParams\(listWaitingAwards\)\s*\.then\(\(a\) => \{ if \(!cancelled\) setWaiting\(a\); \}\)/);
  assert.match(page, /title=\{waiting \? `Waiting for the board \(\$\{waiting\.length\}\)` : 'Waiting for the board'\}/);
  assert.match(page, /checked=\{!unticked\.has\(a\.assistance_id\)\}/);
});

test("a review starts with the ticked awards, from the same card", () => {
  assert.match(page, /if \(picked\.length\) \{\s*try \{\s*await withParams\(\(p\) => addBoardReviewAwards\(p, made\.board_review_id, picked\)\);/);
  assert.match(page, /`Start a review with these \$\{picked\.length\}`/);
  assert.doesNotMatch(page, /<Card title="Start a board review">/, "no separate start card");
});

test("the Overview tile and the line on a waiting award", () => {
  const ov = read("src/pages/forge/ForgeOverviewPage.tsx");
  assert.match(ov, /label="Waiting for the board"/);
  assert.match(ov, /to=\{R\('board-review'\)\}/);
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /entity === 'assistance' && featureOn\(features, 'board_review'\) && String\(row\.status \?\? ''\) === 'Pending Approval'/);
});
