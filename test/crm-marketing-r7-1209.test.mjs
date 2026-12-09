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
    ["Name: Drew Zzfive", "Email: drew@example.com", "Phone: 555-0142", "Added now: phone 555-0142"]);
  const had = usedDetailsLines({ name: "Drew Zzfive", email: "drew@example.com", phone: "(515) 555-1111" }, s);
  assert.equal(had[2], "Phone: (515) 555-1111");
  assert.match(had[3], /nothing new/);
  assert.match(src("src/components/customers/AddCustomerDrawer.tsx"), /usedDetailsLines\(usedMatch, s\)/);
  assert.match(src("src/lib/customers/addCustomerModel.ts"), /answer\.used_details\?\.length/);
});
