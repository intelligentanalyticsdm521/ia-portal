// test/consulting-access-log-agency-only.test.mjs - pre-walk 26 Nov 2026: the Access page's
// "Everything {agency} did" log also listed the owner's own toggles. The agency list holds only
// the agency's actions; the owner's own actions are labelled as the owner's, in their own list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as C from "../src/lib/consultingClient.ts";

const e = (email, action) => ({ user_email: email, action, summary: null, metadata_json: null, occurred_at: "2026-11-26T10:00:00Z" });

test("owner's own toggles go to 'mine', the agency's actions stay in the agency list", () => {
  const rows = [e("owner@summit.test", "consulting.managed_toggled"), e("pat@cardinal.test", "consulting.access"), e("OWNER@summit.test", "consulting.grant_created")];
  const { agency, mine } = C.splitAccessLog(rows, "owner@summit.test");
  assert.equal(agency.length, 1);
  assert.equal(agency[0].user_email, "pat@cardinal.test");
  assert.equal(mine.length, 2);
});
test("no signed-in email: nothing is called the owner's", () => {
  const rows = [e("a@b.test", "consulting.access")];
  assert.equal(C.splitAccessLog(rows, "").agency.length, 1);
  assert.equal(C.splitAccessLog(rows, undefined).mine.length, 0);
});
test("the page uses the split and labels the owner's list", () => {
  const src = readFileSync("src/pages/consulting/v2/ClientAccessPage.tsx", "utf8");
  assert.match(src, /splitAccessLog\(/);
  assert.match(src, /What you changed/);
});
