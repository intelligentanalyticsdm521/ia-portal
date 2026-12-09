import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { savedOnRecordLine, openedOnRecordLine } from "../src/lib/customers/addCustomerModel.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r14: the one press ends on the existing record with ONE line that names what was saved, the note too", () => {
  assert.equal(
    savedOnRecordLine("Jordan Price", ["Name: Jordan Price", "Added: phone 555-0142"], "Wants spring cleanup quote"),
    "Saved to Jordan Price: phone 555-0142, note 'Wants spring cleanup quote'. No new contact was made.");
  assert.equal(savedOnRecordLine("Jordan Price", ["Jordan already had these details."], "Homeowner note"),
    "Saved to Jordan Price: note 'Homeowner note'. No new contact was made.");
  assert.equal(savedOnRecordLine("Jordan Price", [], null), "Saved to Jordan Price: nothing new, they already had these details. No new contact was made.");
  const d = read("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /savedOnRecordLine\(usedRec\.name, usedDetails, added\.note_saved\), savedNote: !!added\.note_saved/);
  // the hold alert's press and the foot card's press save AND open too, not only the inline card
  assert.match(d, /else if \(c\.answer\) pressAnswer\(c\.key, c\.answer, true\)/);
  assert.match(d, /onAnswer=\{\(k, a\) => pressAnswer\(k, a, true\)\}/);
  // the note's place: a link on the record opens the Notes tab
  assert.match(read("src/components/spark/SparkContactModal.tsx"), /data-contact-saved-note-link onClick=\{\(\) => setTab\("notes"\)\}>See it in Notes/);
});

test("r14: Open Jordan saves nothing and the record says so, naming what was left out", () => {
  assert.equal(openedOnRecordLine("Jordan Price", ["Added: phone 555-0142"], "Homeowner note"),
    "Opened Jordan Price. Nothing was saved from the form: phone 555-0142, note 'Homeowner note' not added. Use Add these details on the form to add them.");
  assert.match(openedOnRecordLine("Jordan Price", [], null), /Nothing was saved, and nothing was missing/);
  const d = read("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /function openMatch\(/);
  assert.match(d, /onClick=\{\(\) => openMatch\(m, w\.to\)\}/);
});

import { BOARD_COLUMN_CAP, visibleDeals, hiddenDealCount, listRowsFor, LOST_DONE_WORDS } from "../src/lib/salesBoard.ts";

test("r14: a Board column caps at 6 compact cards with Show N more", () => {
  assert.equal(BOARD_COLUMN_CAP, 6);
  const cards = Array.from({ length: 25 }, (_, i) => i);
  assert.equal(visibleDeals(cards, false).length, 6);
  assert.equal(visibleDeals(cards, true).length, 25);
  assert.equal(hiddenDealCount(25, false), 19);
  assert.equal(hiddenDealCount(25, true), 0);
  const p = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(p, /visibleDeals\(open, expandedStages\.has\(stage\.id\)\)/);
  assert.match(p, /data-board-show-more=\{stage\.id\}/);
  assert.match(p, /`Show \$\{hiddenDealCount\(open\.length, false\)\} more`/);
  assert.match(p, /data-deal-compact/);
  assert.match(p, /"mt-1 hidden space-y-1 group-hover:block group-focus-within:block"\} data-deal-extras/);
});

test("r14: after Mark lost the page says Lost and links to the Lost deals list filtered to that deal", () => {
  const deals = [{ id: 1, status: "lost" }, { id: 2, status: "lost" }, { id: 3, status: "open" }, { id: 4, status: "won" }];
  assert.deepEqual(listRowsFor(deals, "lost").map((d) => d.id), [1, 2]);
  assert.deepEqual(listRowsFor(deals, "lost", 2).map((d) => d.id), [2]);
  assert.deepEqual(listRowsFor(deals, "open").map((d) => d.id), [3]);
  assert.equal(listRowsFor(deals, "all").length, 4);
  assert.equal(LOST_DONE_WORDS.link, "See it in Lost deals ->");
  const p = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(p, /if \(status === "lost"\) setLostMade\(\{ id: d\.id, title: d\.title \}\)/);
  assert.match(p, /data-deal-lost-link\s+onClick=\{\(\) => \{ setView\("list"\); setListShow\("lost"\); setLostFocusId\(lostMade\.id\)/);
  assert.match(p, /\{ key: "lost", label: "Lost deals" \}/);
});

test("r14 phone: the Source chips sit in one sideways row right above the list, after the search and Export", () => {
  const p = read("src/pages/spark/SparkLeadInboxPage.tsx");
  const chips = p.indexOf("data-lead-source-chips");
  assert.ok(chips > p.indexOf("data-lead-export"), "chips come after the toolbar");
  assert.ok(chips < p.indexOf("{filtersOpen && ("), "chips come right before the Filters panel and the list");
  assert.ok(chips > p.indexOf("data-lead-summary data-tour"), "chips come after the banner, not before it");
  assert.match(p, /overflow-x-auto whitespace-nowrap/);
});

test("r14 phone: the menu's groups say open or closed and each group's pages are a named list; Lead Inbox is the first Leads page", () => {
  const n = read("src/components/SubNav.tsx");
  assert.match(n, /aria-expanded=\{isExpanded\}/);
  assert.match(n, /aria-label=\{`\$\{group\.label \|\| "Pages"\} pages`\} data-subnav-pages/);
  assert.match(n, /data-subnav-row=\{item\.id \|\| undefined\}\s+aria-label=\{item\.label\}/);
  const leads = n.slice(n.indexOf('label: "Leads", icon: UserPlus'));
  assert.ok(leads.indexOf('label: "Lead Inbox"') > 0 && leads.indexOf('label: "Lead Inbox"') < leads.indexOf('label: "Find leads"'));
});
