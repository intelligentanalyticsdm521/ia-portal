// Codex money-loop r12, layout 3: Job Board Kanban was a long vertical scroll.
// Each column shows 6 cards then "Show N more"; a card is one line.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const col = await import("../src/lib/oliver/kanbanColumn.ts").catch(() => ({}));
const page = readFileSync(new URL("../src/pages/oliver/OliverJobBoardPage.tsx", import.meta.url), "utf8");

test("a column caps at 6 cards and counts the rest", () => {
  const cards = Array.from({ length: 15 }, (_, i) => i);
  assert.equal(col.KANBAN_COLUMN_CAP, 6);
  assert.equal(col.visibleCards(cards, false).length, 6);
  assert.equal(col.hiddenCards(15, false), 9);
  assert.equal(col.visibleCards(cards, true).length, 15);
  assert.equal(col.hiddenCards(15, true), 0);
  assert.equal(col.hiddenCards(4, false), 0);
});

test("the card line is customer, then time", () => {
  assert.equal(col.cardLine("Pat Lee", "Hedge trimming", "Dec 11, 7:30 AM"), "Pat Lee · Dec 11, 7:30 AM");
  assert.equal(col.cardLine(" ", "", null), "(untitled)");
  assert.equal(col.cardLine(null, "Hedge trimming", null), "Hedge trimming");
});

test("the board renders the cap, a Show N more button, and one-line cards", () => {
  assert.match(page, /visibleCards\(colJobs, expandedCols\.has\(bucket\.key\)\)/);
  assert.match(page, /data-kanban-show-more/);
  assert.match(page, /Show \$\{hiddenCards\(colJobs\.length, false\)\} more/);
  assert.match(page, /cardLine\(job\.customerName, job\.title/);
  assert.doesNotMatch(page, /minHeight: 110/);
  assert.doesNotMatch(page, /min-h-\[400px\]/);
});
