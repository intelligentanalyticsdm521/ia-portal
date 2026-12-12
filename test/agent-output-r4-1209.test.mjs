// 9 Dec 2026 - Codex agent-output r10, Portal side. Each check goes red when its fix is reverted.
//  1 Held = what says a check failed   3 one line said once    4 no empty blocks    5 facts beside the preview    6 plan row opens its draft
//  7 what "version 21" means          8 read the whole article, one row opens its own view    9 Edit says what saving does    10 Previous / Next
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isHeldRow, HELD_EDIT_WORDS, collapseRepeats, briefCitedLine, briefVersionWords } from "../src/lib/team.ts";
import { rowStatusOf } from "../src/components/argus/team/NeedsYouList.tsx";
import { agentItems, facetsOf, filterItems, NO_SEL } from "../src/lib/idaNeedsYou.ts";
import { dropEmptyBlocks, blogBodyHtml } from "../src/lib/draftPreview.ts";
import { planDraftHref } from "../src/lib/contentPlanLinks.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

const row = (over = {}) => ({
  source: "arion", agent: "content", agent_label: "Website content & social", product: "arion", kind: "proposal", id: "0209013D-9D10-4B81-83ED-365DE547482A",
  summary: "A blog post about \"x\" — A post", detail: { subject: "A post", body: "words" }, status: "proposed", status_label: "Waiting for you", hold_note: null,
  proposed_at: "2026-12-09T02:02:54Z", decided_at: null, cost_units: null, cost_note: "", can_decide: true, attribution: "", links: [],
  job_key: "arion.blog", employee_key: "arion", brief_cited: null, held_words: "Your job is set to Ask me first.",
  decide: { approve: { path: "/arion/content-agent/queue/x/approve", label: "Approve", edits: ["title", "body"] }, skip: { path: "/x", reason: "optional" } },
  ...over,
});
const quality = row({ held: true, held_words: "This didn't pass my own quality check, so it waited for you. It is 275 words, and a post under 300 gives search engines little to rank." });
const escalated = row({ id: "E1", held: true, held_words: "This offer isn't in the offers you allow.", decide: { approve: { path: "/x", label: "Change the words, then approve", edits: ["body"], edits_required: true }, skip: { path: "/x", reason: "optional" } } });
const plain = row({ id: "P1" });

test("1. Held is one answer: a rule's escalation AND a draft that failed its own quality check; a mode is not held", () => {
  assert.equal(isHeldRow(quality), true);
  assert.equal(isHeldRow(escalated), true);
  assert.equal(isHeldRow(plain), false);
  // A server before the held field still marks an escalated draft by its button.
  assert.equal(isHeldRow({ decide: escalated.decide }), true);
  assert.equal(rowStatusOf(quality), "held");
  assert.equal(rowStatusOf(plain), "ready");
});

test("1. Ask IDA's Held count and filter hold exactly the items that carry a hold message, with the reason on the item", () => {
  const items = agentItems([quality, escalated, plain], new Date("2026-12-09T03:00:00Z"));
  const held = items.filter((i) => i.held);
  assert.equal(held.length, 2);
  assert.equal(facetsOf(items, NO_SEL).held, 2);
  assert.equal(filterItems(items, { ...NO_SEL, held: true }).length, 2);
  assert.match(held.find((i) => i.key.endsWith(quality.id)).heldWords, /quality check/);
  assert.equal(items.find((i) => i.key.endsWith("P1")).heldWords, null);
  // Edit the words reaches a quality-held post too, not only an escalated one.
  assert.match(held.find((i) => i.key.endsWith(quality.id)).action.editHref, /&edit=1$/);
});

test("3. a source line says each thing once", () => {
  assert.deepEqual(collapseRepeats(["what you sell", "what you sell, in a sentence", "where you work", "what you sell"]), ["what you sell", "where you work"]);
  assert.deepEqual(collapseRepeats(["what you sell, in a sentence"]), ["what you sell, in a sentence"], "alone it stays");
  const line = briefCitedLine({ version: 21, saved_at: "2026-11-20T21:10:40Z", used: ["services", "servicesSummary", "serviceArea", "brandVoice", "offersAllowed"] });
  assert.equal((line.words.match(/what you sell/g) || []).length, 1);
});

test("4. an empty list, an empty paragraph or a bare heading is never drawn", () => {
  assert.equal(dropEmptyBlocks("<h2>Steps</h2><ul>\n</ul><h2>Next</h2><p>Text.</p><p>&nbsp;</p><h2>Last</h2>"), "<h2>Next</h2><p>Text.</p>");
  assert.equal(dropEmptyBlocks("<h2>A</h2><h3>B</h3><p>x</p>"), "<h2>A</h2><h3>B</h3><p>x</p>");
  assert.equal(blogBodyHtml({ bodyHtml: null, body: "## A\n\n## B\n\ntext" }).includes("<h2>A</h2>"), false);
  assert.equal(blogBodyHtml({ bodyHtml: "<h2>A</h2><ul></ul><p>x</p>", body: null }), "<h2>A</h2><p>x</p>");
});

test("5. the facts a draft relies on sit beside its preview (offers, services, area, what was kept, the season)", () => {
  const f = read("components", "argus", "team", "DraftFacts.tsx");
  for (const a of ["data-business-facts", "data-facts-offers", "data-facts-services", "data-facts-area", "data-offers-kept", "data-season-note", "data-facts-version"]) assert.ok(f.includes(a), a);
  assert.match(read("components", "argus", "team", "NeedsYouCard.tsx"), /<DraftFacts row=\{row\} \/>/);
});

test("6. a written plan piece opens its own draft on that one item; a piece with no draft opens nothing", () => {
  assert.equal(planDraftHref("drafted", "50823F9A-FCAF-48C2-864B-A4E901812639", true), "/app/services/argus_agent_arion?role=arion.blog&item=50823F9A-FCAF-48C2-864B-A4E901812639");
  assert.match(planDraftHref("drafted", "abc", false), /role=arion\.social&item=abc$/);
  assert.equal(planDraftHref("proposed", "abc", true), null);
  assert.equal(planDraftHref("drafted", null, true), null);
  const p = read("components", "argus", "knowledge", "ContentPlanPanel.tsx");
  assert.match(p, /data-plan-open-draft=\{item\.item_id\}/);
  assert.match(p, /data-plan-open-draft-button=\{item\.item_id\}/);
});

test("7. 'version 21' is said in plain words: how many times the details were saved, and whether they have changed since", () => {
  const c = { version: 21, saved_at: null, used: [] };
  assert.equal(briefVersionWords(c, 22), "Version 21 means your business details had been saved 21 times when this was written. You have saved them once since (now version 22), so check the offers and services below against today's.");
  assert.match(briefVersionWords(c, 21), /and nothing has changed since\.$/);
  assert.match(briefVersionWords({ version: 1, saved_at: null, used: [] }, 1), /saved once when this was written/);
  assert.equal(briefVersionWords({ version: 0, saved_at: null, used: [] }, 3), null);
  assert.equal(briefVersionWords(null, 3), null);
});

test("8. the whole article opens in its own window, and a long list's draft is its own view", () => {
  const d = read("components", "argus", "team", "DraftPreview.tsx");
  assert.match(d, /data-read-whole-article/);
  assert.match(d, /data-whole-article/);
  const l = read("components", "argus", "team", "NeedsYouList.tsx");
  assert.match(l, /openAt >= 0 \? \[shown\[openAt\]\] : shown/);
});

test("9. beside Edit on a held draft: saving checks it again and clears the hold when nothing trips (card, Ask IDA row)", () => {
  assert.equal(HELD_EDIT_WORDS, "Saving checks it again, and the hold clears when nothing trips.");
  assert.match(read("components", "agents", "AgentApprovalCard.tsx"), /data-held-edit-note>\{HELD_EDIT_WORDS\}/);
  assert.match(read("components", "ida", "IdaNeedsYou.tsx"), /data-ida-needs-edit-note>\{HELD_EDIT_WORDS\}/);
  assert.match(read("components", "argus", "team", "NeedsYouCard.tsx"), /held=\{!!heldWords\}/);
});

test("10. Previous and Next draft move through the list as filtered, without going back to it", () => {
  const l = read("components", "argus", "team", "NeedsYouList.tsx");
  for (const a of ["data-needs-prev", "data-needs-next", "data-needs-open-count", "Previous draft", "Next draft"]) assert.ok(l.includes(a), a);
  assert.match(l, /Draft \{openAt \+ 1\} of \{shown\.length\}/);
  assert.match(l, /disabled=\{openAt >= shown\.length - 1\}/);
});
