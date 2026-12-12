// Codex r8 (9 Dec 2026): add-a-contact shows the match under the email box and the note lands in the Saved box;
// the Call list fits its summary and 7 rows at 800x607.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { inlineMatchWords } from "../src/lib/customers/duplicateModel.ts";
import { callSummaryLine } from "../src/lib/callList.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("inline match words: names the person already in the contacts and offers add and open", () => {
  const w = inlineMatchWords({ kind: "person", case: "already_customer", name: "Drew Zzfive", matched_on: "email", id: 7 });
  assert.equal(w.text, "Drew Zzfive is already in your contacts");
  assert.equal(w.button, "Add these details to Drew");
  assert.equal(w.open, "Open Drew");
  assert.equal(w.to, "/app/services/spark_contacts?contactId=7");
  assert.equal(inlineMatchWords({ kind: "person", case: "same_phone", name: "X Y" }), null);
  assert.ok(!/Create new anyway/i.test(w.text + w.button));
});

test("New contact wires the inline match under the person boxes and the note into the Saved box", () => {
  const src = read("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(src, /"add-inline-match" : "add-inline-match-field"/);
  assert.match(src, /onClick=\{\(\) => pressAnswer\(matchId\(m\), "use", true\)\}/);
  assert.match(src, /added\.note_saved = noteText/);
  assert.match(src, /data-testid="add-saved-note"/);
  assert.ok(!/Create new anyway/i.test(src));
});

test("Call list: summary in the header, Filter row folded, plan usage behind a button on a short window, tight rows", () => {
  const page = read("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /wrapSubtitle/);
  assert.match(page, /data-call-usage-toggle/);
  assert.match(page, /\[@media\(max-height:699px\)\]:hidden/);
  assert.match(page, /px-3 py-1">Who and why now/);
  assert.match(read("src/components/spark/SparkPageShell.tsx"), /wrapSubtitle \? "min-w-0" : "truncate"/);
  assert.match(read("src/styles/index.css"), /max-height: 699px\) \{ \.spark-page-header \{ padding: 8px 20px/);
  assert.match(callSummaryLine([{ task_id: 1, name: "P0", due_at: null }]), /^1 call\. First: P0/);
});

test("a match shows once: the foot card skips what the inline card under email or phone covers", async () => {
  const { footerMatches } = await import("../src/lib/customers/duplicateModel.ts");
  const same = { kind: "person", case: "already_customer", name: "Drew Zzfive", matched_on: "email", id: 1 };
  const other = { kind: "person", case: "same_phone", name: "Pat Lee", id: 2 };
  assert.deepEqual(footerMatches([same, other], true), [other]);
  assert.deepEqual(footerMatches([same, other], false), [same, other]);
  assert.match(read("src/components/customers/AddCustomerDrawer.tsx"), /<DuplicateCheck matches=\{footerMatches\(shownMatches, !biz && !oliver\)\}/);
});
