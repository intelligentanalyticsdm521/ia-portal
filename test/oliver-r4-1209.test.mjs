// Codex rel-oliver-r4 + money-loop r4 (9 Dec 2026), branch rv/oliver-r4-1209. Each test goes red when its fix is reverted.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { customerRecordType, recordTitle } from "../src/lib/oliver/customerRecordType.ts";
import { savedNextSteps } from "../src/lib/customers/addCustomerModel.ts";
import { isBusinessContact, cardFor } from "../src/lib/customers/duplicateModel.ts";
import { statusGroupOf, QUOTE_STATUS_PILLS, noneWaitingLine } from "../src/lib/oliver/quoteValidity.ts";
import { invoicingStripItems } from "../src/pages/command/CommandDashboard.tsx";
const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("1. a person who is a business contact opens as their own Homeowner when the quote is for the homeowner", () => {
  assert.equal(customerRecordType("person", "Example", "homeowner"), "Homeowner");
  assert.equal(customerRecordType("person", "Example", null), "Business");
  assert.equal(customerRecordType("person", null, null), "Homeowner");
  assert.equal(customerRecordType("company", null, "homeowner"), "Business");
  const co = (n, c) => `${c} (${n})`;
  assert.equal(recordTitle("Casey Testperson", "Example", "Homeowner", co), "Casey Testperson");
  assert.equal(recordTitle("Casey Testperson", "Example", "Business", co), "Example (Casey Testperson)");
  const id = "2ffd27ca-97e9-491d-b639-8712af96bb6a";
  const door = { product: "oliver", save: "Create customer" };
  const q = (o) => savedNextSteps(door, { legacy_oliver_uuid: id, ...o }).find((n) => n.key === "quote").to;
  assert.match(q({ as_homeowner: true }), /&create=quote&as=homeowner$|for_customer=[^&]+&as=homeowner&create=quote|as=homeowner/);
  assert.doesNotMatch(q({}), /as=homeowner/);
  const m = src("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(m, /customerRecordType\(detail\.customer_kind, detail\.person_company, viewAs\),/);
  assert.match(src("src/pages/oliver/OliverJobBoardPage.tsx"), /searchParams\.get\("as"\) === "homeowner"/);
});

test("1b. the match box says which record each button uses and one press saves and opens the homeowner quote", () => {
  const m = { case: "already_customer", slot: "person", kind: "person", id: 1, name: "Casey Testperson", email: "c@example.com", business: "Example" };
  assert.equal(isBusinessContact(m, "oliver"), true);
  assert.equal(isBusinessContact({ ...m, business: null }, "oliver"), false);
  const d = src("src/components/customers/DuplicateCheck.tsx");
  assert.match(d, /Quote \{firstName\(m\.name\)\} as a homeowner/);
  assert.match(d, /Quote \$\{m\.business\} \(business\)/);
  const a = src("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(a, /void save\(next\);/);
  assert.match(a, /if \(quoteAfter\.current && !continues\)/);
  assert.match(a, /as_homeowner: asHomeowner/);
  // First-press hold ("Choose an answer in the box above"): the press must save with the answer it just chose, never state that has not rendered yet.
  assert.match(a, /const live = keepAnswers\(found, (pressed|withAnswers) \?\? answers\);/);
  assert.match(a, /const next = \{ \.\.\.answers, \[key\]: "use" as AnswerId \};/);
  assert.match(a, /onClick=\{\(\) => void save\(\)\}/, "the Save button never hands the click event in as the answers");
  assert.match(cardFor(m, { product: "oliver" }).buttons[0].label, /homeowner customer too/);
});

test("2. status filters: Waiting for answer / Expired / Accepted / Declined, expired sent quotes leave Waiting", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");
  assert.equal(statusGroupOf("sent", "2026-12-20T00:00:00Z", now), "waiting");
  assert.equal(statusGroupOf("viewed", null, now), "waiting");
  assert.equal(statusGroupOf("sent", "2026-08-22T00:00:00Z", now), "expired");
  assert.equal(statusGroupOf("expired", null, now), "expired");
  assert.equal(statusGroupOf("rejected", null, now), "declined");
  assert.equal(statusGroupOf("invoiced", null, now), "accepted");
  assert.deepEqual(QUOTE_STATUS_PILLS.map((p) => p.label), ["Drafts", "Sent", "Waiting for answer", "Expired", "Accepted", "Declined"]);
  assert.equal(noneWaitingLine(21), "None waiting. 21 expired. Extend one to send it again.");
  assert.equal(noneWaitingLine(0), "None waiting.");
  const p = src("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(p, /pills=\{\[\{ key: "", label: "All statuses" \}, \.\.\.statusPills\]\}/);
  assert.match(p, /data-quotes-none-waiting/); assert.match(p, /statusFilter === "waiting" && !search.trim()/);
  assert.match(p, /Quotes waiting for an answer/);
  assert.doesNotMatch(p, /label: "Sent" \}/);
});

test("3. booked times are marked Booked before a press; a full day says Full, disables times and offers Next open", () => {
  const s = src("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(s, /\{dayFull \? "Full" : "Booked"\}/);
  assert.match(s, /taken: dayFull,/);
  assert.match(s, /const askedShown = askedTaken \?\? \(times\.length > 0 \? firstBooked : null\);/);
  assert.match(s, /data-slot-picker-next-open-time/);
  assert.match(s, /Nearest open times:[\s\S]*?x\.day\.toLocaleDateString/);
  assert.match(s, /data-slot-picker-full/);
});

test("4. Home: the invoicing numbers are one compact strip at the top, each linking to its list", () => {
  const items = invoicingStripItems({ overdue_invoices: 8, overdue_amount: 7534.54, open_requests: 3 }, { outstanding: 11935.45, draft_count: 5 });
  assert.deepEqual(items.map((i) => i.key), ["owed", "late", "to-send", "requests"]);
  assert.deepEqual(items.map((i) => i.value), ["$11,935.45", "8", "5", "3"]);
  assert.ok(items.every((i) => i.href.startsWith("/app/services/oliver_")));
  assert.equal(items[0].href, "/app/services/oliver_invoices?view=chase");
  const c = src("src/pages/command/CommandDashboard.tsx");
  assert.match(c, /data-home-invoicing-strip/);
  const o = src("src/pages/OverviewPage.tsx");
  assert.ok(o.indexOf("<HomeAtAGlance />") > 0 && o.indexOf("<HomeAtAGlance />") < o.indexOf("<ArgusDailySummary"), "right under the greeting, before the daily summary and the tabs (the invoicing strip is inside the At a glance row, r5)");
  assert.ok(o.indexOf("<HomeAtAGlance />") < o.indexOf("<nav"));
});
