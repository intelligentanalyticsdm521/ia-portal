// Codex CRM & Marketing r7 (9 Dec 2026).
// Run: node --import ./scripts/test-ts-loader.mjs --test test/crm-marketing-r7-1209.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { callRowsToShow, CALL_COLLAPSE_AT, CALL_FIRST_ROWS } from "../src/lib/callList.ts";
import { lastCallInline } from "../src/lib/salesBoard.ts";
import { usedDetailsLines } from "../src/lib/customers/addCustomerModel.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("r7 call-list: up to ten calls show with no Show more; one line per row", () => {
  assert.equal(CALL_FIRST_ROWS, 10); assert.equal(CALL_COLLAPSE_AT, 11);
  const seven = Array.from({ length: 7 }, (_, i) => i);
  assert.equal(callRowsToShow(seven, false).rows.length, 7);
  assert.equal(callRowsToShow(seven, false).hidden, 0);
  assert.equal(callRowsToShow(Array.from({ length: 10 }, (_, i) => i), false).hidden, 0);
  assert.equal(callRowsToShow(Array.from({ length: 12 }, (_, i) => i), false).hidden, 2);
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /data-call-oneline/);
  assert.match(page, /flex min-w-0 flex-nowrap items-center gap-1\.5 overflow-hidden whitespace-nowrap/);
});

test("r7 follow-up-a-lead: the deal card shows the latest call in one line, and saving a call reloads the board", () => {
  assert.equal(lastCallInline({ last_call_outcome: "voicemail", last_call_at: "2026-12-09T15:00:00Z" }), "Called Dec 9: left voicemail");
  assert.equal(lastCallInline({ last_call_outcome: "connected", last_call_at: "2026-12-09T15:00:00Z" }), "Called Dec 9: spoke with them");
  assert.equal(lastCallInline({}), "");
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /data-deal-last-call=\{d\.id\}/);
  assert.match(page, /onChanged=\{\(\) => void loadBoard\(\)\}/);
});

test("r7 add-a-contact: the same-email one-press Saved box lists name, email, phone and what was added", () => {
  const s = { person: { first: "Drew", last: "", title: "", emails: [{ label: "Personal", value: "drew@example.com" }], phones: [{ label: "Mobile", value: "5550142" }] } };
  assert.deepEqual(usedDetailsLines({ name: "Drew Zzfive", email: "drew@example.com", phone: null }, s),
    ["Name: Drew Zzfive", "Email: drew@example.com", "Phone: 555-0142", "Added: phone 555-0142"]);
  const had = usedDetailsLines({ name: "Drew Zzfive", email: "drew@example.com", phone: "(515) 555-1111" }, s);
  assert.equal(had[2], "Phone: (515) 555-1111");
  assert.equal(had[3], "Drew already had these details.");
  assert.match(src("src/components/customers/AddCustomerDrawer.tsx"), /usedDetailsLines\(usedMatch, s\)/);
  assert.match(src("src/lib/customers/addCustomerModel.ts"), /answer\.used_details\?\.length/);
});

import { callDetailRows } from "../src/lib/callList.ts";

test("r7 Gate D parity: every field the old call row showed is in the row or in its Details, at every width", () => {
  const t = {
    task_id: 1, kind: "contact", contact_id: 5, name: "Marlowe Hollis", business: "Commercial Co", email: "m@example.com", phone: "(515) 555-1043",
    tags: ["commercial", "vip"], last_note: { text: "Spoke to Marlowe" }, lifecycle_stage: "prospect", title: "Follow-up call", priority: "high",
    status: "in_progress", workflow: { label: "Spring outreach" }, source: { label: "Quick search" }, score: 22, due_at: null, why_now: null,
  };
  const rows = Object.fromEntries(callDetailRows(t).map((d) => [d.label, d.value]));
  assert.ok(rows["Why now"], "the reason is in Details too, for when the row cuts it short");
  assert.equal(rows.Business, "Commercial Co");
  assert.equal(rows.Tags, "commercial, vip");
  assert.equal(rows.Note, "Spoke to Marlowe");
  assert.equal(rows.Email, "m@example.com");
  assert.ok(rows["Lifecycle status"]);
  assert.equal(rows.From, "Spring outreach · Quick search");
  assert.equal(rows.Call, "Follow-up call");
  assert.match(rows.Priority, /Message left/);
  assert.deepEqual(callDetailRows({ task_id: 2, contact_id: 1 }).map((d) => d.label), ["Why now"], "nothing invented for a bare call");
  // Always in the row at every width: name, lead pill, why now, phone, score and heat, due, outcomes.
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  for (const hook of ["data-call-why", "data-call-phone", "data-call-outcomes", "data-call-outcome-select", "<FitPill", "<Opener"]) assert.ok(page.includes(hook), hook);
  // Below 2xl the long fields are behind a visible Details toggle (a tooltip is not a place on touch); at 2xl they stay inline.
  assert.match(page, /detailsToggle\(t, "2xl:hidden"\)/);
  assert.match(page, /data-call-details-row=\{t\.task_id\}/);
  assert.match(page, /detailsToggle\(t, "min-h-\[44px\]"\)/, "the phone card has Details too");
  assert.match(page, /data-call-details=\{t\.task_id\}/);
  assert.doesNotMatch(page, /data-call-oneline title=/, "no tooltip-only row");
  for (const f of ["t.business", "t.last_note", "t.email", "t.lifecycle_stage", "t.workflow"]) assert.ok(page.includes(f), `${f} still drawn inline at 2xl`);
});
