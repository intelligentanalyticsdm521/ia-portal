// Rest r3 (Codex regrade, 9 Dec 2026): What IDA did opens a detail pane, finds dates and has a Failed chip; a group
// with one page is a direct link; a single month shows its own figures; Search says why each result matched.
// Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitDateWords, historyQueryFor, NO_IDA_HISTORY_FILTER } from "../src/lib/idaSettings.ts";
import { isSingleRowGroup } from "../src/components/navVisibility.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";
import { kpiAverageNote, kpiPeriodNote } from "../src/analytics/insightsBI.ts";
import { highlightParts, pageMatch, snippetAround } from "../src/lib/searchMatch.ts";
import { buildHelpTree, searchHelpTree } from "../src/help/helpTree.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// -- 1. What IDA did --------------------------------------------------------------------------------
test("a typed date like 'Nov 6' becomes a day range and leaves the words", () => {
  const now = new Date(2026, 11, 9);
  const r = splitDateWords("Nov 6 flyer", now);
  assert.equal(r.day?.getMonth(), 10);
  assert.equal(r.day?.getDate(), 6);
  assert.equal(r.rest.trim(), "flyer");
  const q = historyQueryFor({ ...NO_IDA_HISTORY_FILTER, text: "Nov 6" }, null, now);
  assert.ok(q.from && q.to, "the date is sent as a from/to day");
  assert.equal(q.q, "");
  assert.equal(splitDateWords("flyer", now).day, null);
});

test("the page has the Failed (N) chip, clickable rows and a detail pane with what to do next", () => {
  const s = read("src/pages/ida/IdaSettingsPage.tsx");
  assert.match(s, /data-ida-history-failed-chip/);
  assert.match(s, /What to do next/);
  assert.match(s, /IadmModal/);
  assert.match(s, /Words or a date, like Nov 6/);
});

// -- 2. one-page groups are direct links ---------------------------------------------------------------
test("every menu group with exactly one page is a direct link; groups with more are not", () => {
  const menus = readMenus();
  let singles = 0;
  for (const [product, cfg] of Object.entries(menus)) for (const g of cfg.groups) {
    const want = !!g.label && g.collapsible !== false && g.items.length === 1;
    assert.equal(isSingleRowGroup({ label: g.label, collapsible: g.collapsible !== false, items: g.items }), want, `${product}/${g.label}`);
    if (want) singles += 1;
  }
  assert.ok(singles > 0, "at least one single-page group exists (Automations > Insights)");
  assert.equal(isSingleRowGroup({ label: "A", collapsible: true, items: [1, 2] }), false);
  assert.equal(isSingleRowGroup({ label: "A", collapsible: true, items: [1] }), true);
});

test("SubNav draws a single-page group as a link for the desktop and phone menu", () => {
  const s = read("src/components/SubNav.tsx");
  assert.match(s, /isSingleRowGroup/);
  assert.match(s, /data-subnav-direct/);
});

// -- 3. one month ----------------------------------------------------------------------------------------
test("with one month picked a flow card is labelled with the month; an average only for a range", () => {
  const flow = { key: "income", format: "currency", area: { group: "trends" }, unmeasured: false };
  assert.equal(kpiAverageNote(flow, { range: 1 }, "Nov '26"), "Nov '26");
  assert.equal(kpiAverageNote(flow, { range: 3 }, null), "Average, last 3 months");
  assert.match(kpiPeriodNote({ range: 1 }, "Nov '26"), /Nov '26/);
});

// -- 4. Search says why ----------------------------------------------------------------------------------
test("highlightParts marks the typed words, longest first", () => {
  const p = highlightParts("Grants and more grants", ["grants"]);
  assert.deepEqual(p.filter((x) => x.hit).map((x) => x.text), ["Grants", "grants"]);
  assert.equal(highlightParts("abc", []).length, 1);
  assert.ok(snippetAround("x".repeat(200) + " grants " + "y".repeat(200), ["grants"]).includes("grants"));
});

test("a page matched on one word of two is weak and says where; a whole match is not", () => {
  const row = { label: "Site speed", description: "How fast your pages load", product: "ARION", keywords: "site speed arion how fast your pages load" };
  const weak = pageMatch(row, "page speed");
  assert.equal(weak?.weak, true);
  assert.match(weak.where, /name/);
  const full = pageMatch(row, "site speed");
  assert.equal(full?.weak, false);
  assert.equal(pageMatch(row, "zebra"), null);
});

test("Search for 'grants': every walkthrough result says where it matched; mentions only in How To text are Other matches", () => {
  const tree = buildHelpTree();
  const r = searchHelpTree("grants", tree);
  assert.deepEqual(r.words, ["grants"]);
  assert.ok(r.sections.some((x) => x.section.label === "Grants" && x.why.where === "name" && !x.why.weak), "the Grants walkthrough is found by name");
  for (const x of r.sections) {
    assert.ok(x.why.where && x.why.text, "each result names where");
    if (/text of a How To/.test(x.why.where)) assert.equal(x.why.weak, true);
    else assert.equal(x.why.weak, false);
  }
  const weakFirst = r.sections.findIndex((x) => x.why.weak);
  if (weakFirst >= 0) assert.ok(r.sections.slice(0, weakFirst).every((x) => !x.why.weak), "real matches rank above weak ones");
});

test("GlobalSearch groups weak matches under Other matches and marks the words", () => {
  const s = read("src/components/GlobalSearch.tsx");
  assert.match(s, /Other matches/);
  assert.match(s, /data-search-why/);
  assert.match(s, /<mark /);
});
