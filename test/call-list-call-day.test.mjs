// SPARK -> Sales -> Call list, call day (21 Oct 2026): the filters with their
// counts, kept in the address; Sort by; the row's words. Pure, no DOM.
//
// MUTATIONS RUN (edit -> run -> restore), see the commit message for results.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  filterCallTasks, facetCounts, readFilters, writeFilters, sortBy, NO_FILTERS, whyNowWords, dueWords,
  dueBucketMatch, telHref, bandOfRow, activeFilterCount, replaceRow, normalizeCallTask,
} from "../src/lib/callList.ts";

const row = (task_id, score, last_engagement = null, extra = {}) => ({
  task_id, contact_id: task_id * 10, name: `Person ${task_id}`, business: null, score, last_engagement,
  due_at: null, priority: "normal", flow_name: null, status: "open", ...extra,
});

const NOW = new Date(2026, 9, 28, 10, 0, 0).getTime(); // Wednesday 28 Oct 2026, 10:00 local
const at = (days, hour = 9) => { const d = new Date(NOW); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.toISOString(); };
const WF_A = { key: "flow:a", label: "New lead workflow" };
const WF_B = { key: "flow:b", label: "Win back" };
const HAND = { key: "hand", label: "Added by hand" };
const S1 = { key: "search:5", label: "Saved search: Plumbers" };
const S2 = { key: "source:website form", label: "Website form" };
const list = [
  row(1, 92, null, { kind: "lead", band: "hot", workflow: HAND, source: S1, lifecycle_stage: "lead", due_at: at(0), priority: "normal", tags: ["vip"] }),
  row(2, 75, null, { band: "warm", workflow: WF_A, source: S1, lifecycle_stage: "prospect", due_at: at(-2), priority: "high", tags: [] }),
  row(3, 60, null, { band: "warm", workflow: WF_B, source: S2, lifecycle_stage: "prospect", due_at: at(3), priority: "normal", tags: ["vip", "called"] }),
  row(4, 30, null, { band: "cold", workflow: WF_A, source: S2, lifecycle_stage: "lead", due_at: at(9), priority: "low", tags: [] }),
  row(5, null, null, { workflow: WF_B, source: S2, lifecycle_stage: "lead", due_at: null, priority: "urgent", tags: [] }),
];
const f = (o) => ({ ...NO_FILTERS, ...o });
const ids = (rows) => rows.map((r) => r.task_id);

test("each filter narrows to exactly its rows, and they combine", () => {
  assert.deepEqual(ids(filterCallTasks(list, f({ workflow: "flow:a" }), NOW)), [2, 4]);
  assert.deepEqual(ids(filterCallTasks(list, f({ workflow: "hand" }), NOW)), [1]);
  assert.deepEqual(ids(filterCallTasks(list, f({ source: "search:5" }), NOW)), [1, 2]);
  assert.deepEqual(ids(filterCallTasks(list, f({ band: "warm" }), NOW)), [2, 3]);
  assert.deepEqual(ids(filterCallTasks(list, f({ band: "none" }), NOW)), [5]);
  assert.deepEqual(ids(filterCallTasks(list, f({ minScore: 60 }), NOW)), [1, 2, 3]);
  assert.deepEqual(ids(filterCallTasks(list, f({ stage: "prospect" }), NOW)), [2, 3]);
  assert.deepEqual(ids(filterCallTasks(list, f({ due: "overdue" }), NOW)), [2]);
  assert.deepEqual(ids(filterCallTasks(list, f({ due: "today" }), NOW)), [1]);
  assert.deepEqual(ids(filterCallTasks(list, f({ due: "week" }), NOW)), [1, 3], "today to Sunday; not overdue, not next week, not undated");
  assert.deepEqual(ids(filterCallTasks(list, f({ priority: "urgent" }), NOW)), [5]);
  assert.deepEqual(ids(filterCallTasks(list, f({ tag: "VIP" }), NOW)), [1, 3], "tags match without regard to case");
  assert.deepEqual(ids(filterCallTasks(list, f({ source: "source:website form", workflow: "flow:b" }), NOW)), [3, 5]);
  assert.deepEqual(ids(filterCallTasks(list, f({ source: "source:website form", workflow: "flow:b", minScore: 1 }), NOW)), [3]);
  assert.equal(activeFilterCount(f({ source: "x", minScore: 0 })), 2, "a minimum of 0 is a filter that is set");
});

test("the count beside each choice is what choosing it shows, with the other filters as they are", () => {
  const filters = f({ source: "source:website form" });
  const c = facetCounts(list, filters, NOW);
  for (const o of c.workflow) assert.equal(o.count, filterCallTasks(list, { ...filters, workflow: o.value }, NOW).length, `workflow ${o.value}`);
  for (const o of c.band) assert.equal(o.count, filterCallTasks(list, { ...filters, band: o.value }, NOW).length, `band ${o.value}`);
  for (const o of c.due) assert.equal(o.count, filterCallTasks(list, { ...filters, due: o.value }, NOW).length, `due ${o.value}`);
  for (const o of c.tag) assert.equal(o.count, filterCallTasks(list, { ...filters, tag: o.value }, NOW).length, `tag ${o.value}`);
  for (const o of c.stage) assert.equal(o.count, filterCallTasks(list, { ...filters, stage: o.value }, NOW).length, `stage ${o.value}`);
  for (const o of c.priority) assert.equal(o.count, filterCallTasks(list, { ...filters, priority: o.value }, NOW).length, `priority ${o.value}`);
  assert.deepEqual(c.workflow.map((o) => [o.label, o.count]), [["Win back", 2], ["New lead workflow", 1]]);
  assert.equal(c.totals.workflow, 3, "All = the other filters only");
  // The source facet ignores its own choice: both sources are still offered with their counts.
  assert.deepEqual(c.source.map((o) => [o.value, o.count]), [["source:website form", 3], ["search:5", 2]]);
  assert.equal(facetCounts(list, f({ minScore: 60 }), NOW).minScore, 3);
});

test("the filters and Sort by live in the address and come back the same after a refresh", () => {
  const filters = f({ workflow: "flow:a", source: "search:5", band: "hot", minScore: 40, stage: "prospect", due: "week", priority: "high", tag: "vip" });
  const search = writeFilters(filters, "due", "?keep=1");
  assert.match(search, /keep=1/, "what else the address holds stays");
  assert.deepEqual(readFilters(search), { filters, sort: "due" });
  assert.equal(writeFilters(NO_FILTERS, "today", ""), "", "nothing set, the address is clean");
  const junk = readFilters("?band=boiling&due=someday&min=500&pri=meh&sort=random");
  assert.deepEqual(junk, { filters: NO_FILTERS, sort: "today" }, "anything unreadable is no filter");
});

test("Sort by: Score is the hot-first order; Due date soonest first (none last); Last engagement latest first", () => {
  const rows = [
    row(1, 90, null, { due_at: at(5) }),
    row(2, 50, "2026-10-27T10:00:00Z", { due_at: at(1) }),
    row(3, 70, "2026-10-20T10:00:00Z", { due_at: null }),
  ];
  assert.deepEqual(ids(sortBy(rows, "score")), [1, 3, 2]);
  assert.deepEqual(ids(sortBy(rows, "due")), [2, 1, 3]);
  assert.deepEqual(ids(sortBy(rows, "engagement")), [2, 3, 1]);
  assert.deepEqual(ids(sortBy([row(1, 60, null, { priority: "low", due_at: at(0) }), row(2, 60, null, { priority: "high", due_at: at(4) })], "score")), [2, 1],
    "priority breaks a tie on score and engagement, before the due date");
});

test("the row's words: why now, due, the band pill, a tel: link", () => {
  const two = new Date(NOW - 2 * 86400000).toISOString();
  assert.equal(whyNowWords({ kind: "opened", at: two, what: "Email 1" }, NOW), "Opened Email 1 2 days ago");
  assert.equal(whyNowWords({ kind: "clicked", at: new Date(NOW - 3 * 3600000).toISOString(), what: null }, NOW), "Clicked a link in an email 3 hours ago");
  assert.equal(whyNowWords({ kind: "found", at: two, what: "Plumbers" }, NOW), "Found 2 days ago by Plumbers");
  assert.equal(whyNowWords({ kind: "asked", at: two, what: "Website form" }, NOW), "Asked 2 days ago through Website form");
  assert.equal(whyNowWords(null, NOW), "No opens or clicks yet");
  assert.equal(dueWords(at(0), NOW), "Due today");
  assert.equal(dueWords(at(-2), NOW), "Overdue by 2 days");
  assert.equal(dueWords(at(1), NOW), "Due tomorrow");
  assert.equal(dueWords(null, NOW), "No due date");
  assert.equal(dueBucketMatch("overdue", at(0, 0), NOW), false, "earlier today is not overdue");
  assert.equal(bandOfRow({ score: 10, band: "hot" }).label, "Hot", "the server's band wins over the ladder");
  assert.equal(bandOfRow({ score: 90, band: null }).label, "Hot");
  assert.equal(telHref("(515) 555-1038"), "tel:5155551038");
  assert.equal(telHref("+1 515 864 6537"), "tel:+15158646537");
  assert.equal(telHref(""), null);
  assert.equal(telHref("n/a"), null);
});

test("a row read again after the window closes replaces the old one; a finished call leaves", () => {
  const rows = [row(1, 90), row(2, 60)];
  assert.deepEqual(replaceRow(rows, { ...rows[1], tags: ["called"] }, 2)[1].tags, ["called"]);
  assert.deepEqual(ids(replaceRow(rows, { ...rows[0], status: "completed" }, 1)), [2]);
});

test("an answer row from the new list reads every field the row shows", () => {
  const r = normalizeCallTask({
    task_id: 9, kind: "lead", contact_id: null, lead_id: 7, name: "Rolling Pipes", phone: "555", score: 61, band: "warm",
    lifecycle_stage: "lead", tags: ["test"], last_engagement: { kind: "opened", at: "2026-10-19T10:00:00.000Z" },
    why_now: { kind: "found", at: "2026-10-18T09:00:00.000Z", what: "Plumbers" },
    workflow: { key: "hand", label: "Added by hand" }, source: { key: "search:5", label: "Saved search: Plumbers" }, status: "open",
    last_note: { text: "Call back after lunch", at: "2026-10-21T16:22:08.000Z" },
  });
  assert.deepEqual(r.last_note, { text: "Call back after lunch", at: "2026-10-21T16:22:08.000Z" });
  assert.equal(r.kind, "lead");
  assert.equal(r.contact_id, null);
  assert.equal(r.lead_id, 7);
  assert.equal(r.last_engagement, "2026-10-19T10:00:00.000Z", "the old one-field engagement is the time, never [object Object]");
  assert.deepEqual(r.workflow, { key: "hand", label: "Added by hand" });
  assert.deepEqual(r.tags, ["test"]);
  assert.equal(r.why_now.what, "Plumbers");
});
