// Codex rel-spark r2 (9 Dec 2026): Source chips above the Lead Inbox list, Renewals quick filter, "No owner yet" + Assign,
// the Deals List with its open total first, and a search-first customer chooser with 5 recent.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renewalRows, renewalDateWords, renewalPill, openTotalLine, pickerPeople, recentPeopleWords, RECENT_PEOPLE_COUNT } from "../src/lib/salesBoard.ts";
import { DEAL_WORDS } from "../src/lib/dealCard.ts";
import { hiddenFilterCount } from "../src/lib/leadInboxView.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const deal = (o) => ({ id: 1, title: "D", value: 100, status: "open", stage_id: 1, expected_close_date: null, ...o });

test("Renewals: open renewal deals only, soonest first, full date with the year", () => {
  const rows = renewalRows([
    deal({ id: 1, title: "B renewal", growth_kind: "renewal", expected_close_date: "2026-11-12", value: 500 }),
    deal({ id: 2, title: "A renewal", growth_kind: "renewal", expected_close_date: "2026-11-04", value: 2950 }),
    deal({ id: 3, title: "Upsell", growth_kind: "upsell", expected_close_date: "2026-11-01" }),
    deal({ id: 4, title: "Closed renewal", growth_kind: "renewal", status: "won", expected_close_date: "2026-10-01" }),
    deal({ id: 5, title: "Undated renewal", growth_kind: "renewal" }),
  ]);
  assert.deepEqual(rows.map((r) => r.title), ["A renewal", "B renewal", "Undated renewal"]);
  assert.equal(rows[0].dateWords, "Nov 4, 2026");
  assert.equal(renewalDateWords(null), "No renewal date");
  assert.equal(renewalPill([deal({ growth_kind: "renewal" })]).count, 1);
});

test("List view: the open total is its first line", () => {
  assert.equal(openTotalLine([deal({ value: 850 }), deal({ id: 2, value: 150.5 }), deal({ id: 3, status: "lost", value: 9999 })]), "2 open deals · open total $1,000.50");
});

test("New deal chooser: search first, the 5 most recent customers under it", () => {
  assert.equal(RECENT_PEOPLE_COUNT, 5);
  const people = Array.from({ length: 9 }, (_, i) => ({ id: i, at: `2026-12-0${i + 1}` }));
  assert.equal(pickerPeople(people, "").shown.length, 5);
  assert.match(recentPeopleWords(4), /5 most recent customers/);
});

test("A deal with no owner says No owner yet and offers Assign", () => {
  assert.equal(DEAL_WORDS.ownerNobody, "No owner yet");
  const w = read("src/components/spark/sales/DealWindow.tsx");
  assert.match(w, /data-deal-window-assign\b/);
  assert.match(w, /onAssign\(e\.target\.value\)/);
  assert.match(read("src/pages/spark/SparkDealsPage.tsx"), /owner_user_id: who/);
});

test("Lead Inbox: Source is a visible chip row above the list, outside the folded panel, and not a hidden filter", () => {
  const p = read("src/pages/spark/SparkLeadInboxPage.tsx");
  const chips = p.indexOf("data-lead-source-chips");
  assert.ok(chips > 0 && chips < p.indexOf("{filtersOpen && ("));
  assert.equal((p.match(/Only leads from \$\{f\.label\}/g) || []).length, 1);
  assert.equal(hiddenFilterCount({ showIntel: false, verified: "all", source: "web", stage: "all", flagged: false, fit: "all" }), 0);
});

test("Deals page: Renewals chip, List opens on Open with the total, columns Deal / Stage / Value first", () => {
  const d = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(d, /renewalPill\(deals\)/);
  assert.match(d, /data-renewals-list/);
  assert.match(d, /data-deals-list-total/);
  assert.match(d, /useState<"all" \| "open" \| "lost">\("open"\)/);
  assert.ok(d.indexOf('key: "stage", header: "Stage"') < d.indexOf('key: "value", header: "Value"') && d.indexOf('key: "value", header: "Value"') < d.indexOf('key: "person", header: "Person"'));
});
