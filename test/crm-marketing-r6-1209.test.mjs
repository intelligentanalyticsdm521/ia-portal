// Codex CRM & Marketing r6 (9 Dec 2026).
// Run: node --import ./scripts/test-ts-loader.mjs --test test/crm-marketing-r6-1209.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { usedRecordFor } from "../src/lib/customers/addCustomerModel.ts";
import { rankContactSearch } from "../src/lib/customerModel.ts";
import { groupByOpenDeal, NO_DEAL_YET } from "../src/lib/salesBoard.ts";
import { callRowsToShow, callSummaryLine } from "../src/lib/callList.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r6 add-a-contact: after 'Add these details to Jordan' the Saved box opens JORDAN, not the typed name or nothing", () => {
  const matches = [{ kind: "person", id: 41, name: "Jordan Price" }];
  const { answer, name } = usedRecordFor({ kind: "person" }, "Jordan P", matches, { "person:41": "use" }, () => "person:41");
  assert.equal(name, "Jordan Price");
  assert.equal(answer.contact_id, 41);
  const none = usedRecordFor({ kind: "person", contact_id: 9 }, "New Person", matches, {}, () => "person:41");
  assert.equal(none.name, "New Person");
  assert.equal(none.answer.contact_id, 9);
  assert.match(src("src/components/customers/AddCustomerDrawer.tsx"), /usedRecordFor\(/);
});

test("r6 add-a-contact: search puts a person whose name matches above a business that only matches by its contact", () => {
  const rows = [
    { name: "Example", customer_kind: "company", matched_contact: "Jordan Price" },
    { name: "Jordan Price", customer_kind: "person" },
    { name: "Jordan Lawn Co", customer_kind: "company" },
    { name: "Other", customer_kind: "company" },
  ];
  assert.deepEqual(rankContactSearch(rows, "Jordan").map((r) => r.name), ["Jordan Price", "Jordan Lawn Co", "Example", "Other"]);
  assert.equal(rankContactSearch(rows, "")[0].name, "Example");
  assert.match(src("src/pages/spark/SparkContactsPage.tsx"), /if \(search\.trim\(\)\) return rankContactSearch\(sorted, search\)/);
});

test("r6 start-a-deal: Home's + New deal opens the window directly; people with no open deal come first under No deal yet", () => {
  assert.match(src("src/pages/command/CommandDashboard.tsx"), /spark_deals\?new=1/);
  assert.match(src("src/pages/spark/SparkDealsPage.tsx"), /searchParams\.get\("new"\) === "1"/);
  const deals = [{ id: 1, status: "open", contact_id: 4, title: "A", value: 10 }];
  const people = [{ kind: "contact", id: 4 }, { kind: "contact", id: 5 }, { kind: "lead", id: 6 }];
  const g = groupByOpenDeal(people, deals);
  assert.deepEqual(g.noDeal.map((p) => p.id), [5, 6]);
  assert.deepEqual(g.hasDeal.map((p) => p.id), [4]);
  assert.equal(NO_DEAL_YET, "No deal yet");
  assert.match(src("src/pages/spark/SparkDealsPage.tsx"), /data-people-group="no-deal"/);
});

test("r6 follow-up-a-lead: Home's Newest lead waiting has Log a call, opening the call log for that lead", () => {
  const w = src("src/components/WaitingOnReply.tsx");
  assert.match(w, /data-testid="home-newest-lead-log-call"/);
  assert.match(w, /kind: "lead", id: newest\.leadId/);
  const d = src("src/components/spark/salesGrowth/DealOutreachDrawer.tsx");
  assert.match(d, /\/api\/v1\/deals\/leads\//);
});

test("r6 call-list: more than ten rows open as a summary line, ten rows and Show N more (ten or fewer show whole since r7)", () => {
  const rows = Array.from({ length: 13 }, (_, i) => ({ task_id: i, kind: "contact", contact_id: i, name: `P${i}`, why_now: null }));
  const c = callRowsToShow(rows, false);
  assert.equal(c.rows.length, 10); assert.equal(c.hidden, 3);
  assert.equal(callRowsToShow(rows, true).rows.length, 13);
  assert.equal(callRowsToShow(rows.slice(0, 10), false).hidden, 0);
  assert.match(callSummaryLine(rows), /^13 calls to make\. First: P0/);
  assert.equal(callSummaryLine([]), "");
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /data-call-summary/);
  assert.match(page, /data-call-show-more/);
  assert.match(page, /visible\.rows\.map/);
});

test("r6: Home's Needs you card calls every hook before it may return null (the click found a white page)", () => {
  const w = src("src/components/WaitingOnReply.tsx");
  const fn = w.slice(w.indexOf("export function WaitingOnReplyNeedsYou"));
  assert.ok(fn.indexOf("useSparkApi()") < fn.indexOf("if (!rows.length) return null"));
  assert.ok(fn.indexOf("useState(false)") < fn.indexOf("if (!rows.length) return null"));
});
