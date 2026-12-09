// 9 Dec 2026 - Codex r8 agent-output defects, Portal side.
//  1. Edit on a held item re-checks on save and the editor says what the check found (cleared, or still held with the words).
//  2. A held item never has a disabled "Change the words, then approve": its first button is Edit the words.
//  4. Needs you has filters (From, Held, Product, Type) and "Review and approve" opens that one draft, not the whole queue.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { recheckOf, recheckSaid, heldQuotes } from "../src/lib/draftPreview.ts";
import { agentItems, facetsOf, filterItems, selFromParams, selToParams, typeOfItem, NO_SEL } from "../src/lib/idaNeedsYou.ts";
import { agentRoute } from "../src/lib/team.ts";
import { rowStatusOf } from "../src/components/argus/team/NeedsYouList.tsx";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

const row = (id, over = {}) => ({
  source: "arion", agent: "arion", id, job_key: "arion.blog", summary: `Draft ${id}`, agent_label: "ARION · Blog posts", proposed_at: "2026-12-08T10:00:00Z",
  product: "arion", links: [], detail: { content_type: "blog_post" }, decide: { approve: { path: `/arion/content-agent/queue/${id}/approve`, label: "Approve", edits: ["title", "body"] }, skip: { path: "x", reason: "optional" } },
  ...over,
});
const held = (id, over = {}) => row(id, { decide: { approve: { path: "x", label: "Change the words, then approve", edits: ["body"], edits_required: true }, skip: { path: "y", reason: "optional" } }, ...over });
const rows = [
  held("b1"), row("b2"), row("b3"), held("s1", { job_key: "arion.social", detail: { content_type: "social_post" } }),
  row("c1", { source: "spark", agent: "spark", job_key: "spark.bulk", product: "spark", detail: { subject: "Fall" }, decide: { approve: { path: "/api/v1/campaign-agent/queue/c1/approve", label: "Approve", edits: ["subject", "body"] } } }),
  held("c2", { source: "spark", agent: "spark", job_key: "spark.bulk", product: "spark", detail: { subject: "Offer" }, decide: { approve: { path: "/api/v1/campaign-agent/queue/c2/approve", label: "Change the words, then approve", edits: ["subject", "body"], edits_required: true } } }),
];

test("what the re-check found is read from either product's answer, and said in words", () => {
  assert.deepEqual(recheckOf({ data: { recheck: { held: false, words: null } } }), { held: false, cleared: true, words: null });
  assert.deepEqual(recheckOf({ recheck: { held: true, cleared: false, words: 'The words: "free fall".' } }), { held: true, cleared: false, words: 'The words: "free fall".' });
  assert.equal(recheckOf({ data: { id: "x" } }), null);
  assert.equal(recheckSaid(recheckOf({ recheck: { held: false, cleared: true, words: null } }), true).ok, true);
  assert.match(recheckSaid({ held: false, cleared: true, words: null }, true).words, /hold is gone/);
  const still = recheckSaid({ held: true, cleared: false, words: 'The words: "free fall".' }, true);
  assert.equal(still.ok, false);
  assert.match(still.words, /still held.*The words: "free fall"/i);
  assert.equal(recheckSaid({ held: false, cleared: true, words: null }, false), null, "a draft that was not held says nothing extra");
});

test("the editor points at the exact words a hold quotes", () => {
  assert.deepEqual(heldQuotes('This offer isn\'t in the offers you allow. The words: "free fall". Around them: "Book a free fall cleanup quote".'), ["free fall"]);
  assert.deepEqual(heldQuotes('Held before it went out. In the post, "This past season we noticed the dry stretch.": it states a fact the business cannot back.'), ["This past season we noticed the dry stretch."]);
  assert.deepEqual(heldQuotes(null), []);
});

test("the editor shows the hold and the card keeps Approve off only while the check says it is still held", () => {
  const ed = read("components", "argus", "team", "DraftEditor.tsx");
  assert.match(ed, /export function HeldNote/);
  assert.match(ed, /data-held-note/);
  assert.match(ed, /const out = await run\(\);[\s\S]*recheckOf\(out\)[\s\S]*stillHeld: !!held && !!r && r\.held/);
  assert.match(ed, /notice=\{held \?/, "Email Studio shows the hold");
  assert.match(ed, /top=\{heldNote\}/, "the blog editor shows the hold above the title");
  const card = read("components", "argus", "team", "NeedsYouCard.tsx");
  assert.match(card, /held=\{heldWords\}/);
  assert.match(card, /setSaid\(\{ ok: s\.ok !== false, words: s\.words \}\)/);
  assert.match(card, /approveAllowed\(approve, !!saved && !saved\.stillHeld\)/);
});

test("a held item has no disabled Approve: its first button is Edit the words, with how to clear the hold", () => {
  const c = read("components", "agents", "AgentApprovalCard.tsx");
  assert.match(c, /data-held-edit/);
  assert.match(c, /Edit the words/);
  assert.match(c, /data-held-how/);
  assert.doesNotMatch(c, /disabled=\{approveBusy \|\| !!requireEditsToApprove\}/);
});

test("Review and approve opens that one draft on its role's page, with Show everything waiting", () => {
  const items = agentItems(rows.slice(0, 1));
  assert.equal(items[0].action.href, "/app/services/argus_agent_arion?role=arion.blog&item=b1");
  assert.equal(agentRoute("arion", "needs-you", "arion.blog"), "/app/services/argus_agent_arion?role=arion.blog", "no item, no change");
  assert.doesNotMatch(agentRoute("arion", "plan", "arion.blog", "b1"), /item=/, "only the Needs you tab takes an item");
  const page = read("pages", "argus", "ArgusAgentPage.tsx");
  assert.match(page, /onlyId=\{params\.get\("item"\)\}/);
  const list = read("components", "argus", "team", "NeedsYouList.tsx");
  assert.match(list, /data-needs-show-all/);
  assert.equal(rowStatusOf(held("x")), "held");
  assert.equal(rowStatusOf(row("x")), "ready");
  assert.equal(rowStatusOf(row("x", { decide: { publish: { path: "p", label: "Put it on your website" } } })), "publish");
});

test("Needs you filters: Held, product and type narrow the one mixed list, and the chips count what each would show", () => {
  const items = agentItems(rows);
  assert.equal(items.length, 6);
  assert.deepEqual(items.map((i) => [i.key.split(":")[2], i.held, typeOfItem(i)]), [
    ["b1", true, "blog"], ["b2", false, "blog"], ["b3", false, "blog"], ["s1", true, "social"], ["c1", false, "email"], ["c2", true, "email"],
  ]);
  const only = (patch) => filterItems(items, { ...NO_SEL, ...patch }).map((i) => i.key.split(":")[2]);
  assert.deepEqual(only({ held: true }), ["b1", "s1", "c2"]);
  assert.deepEqual(only({ product: "spark" }), ["c1", "c2"]);
  assert.deepEqual(only({ type: "blog" }), ["b1", "b2", "b3"]);
  assert.deepEqual(only({ held: true, product: "arion", type: "blog" }), ["b1"], "the filters combine");
  const f = facetsOf(items, { ...NO_SEL, held: true });
  assert.equal(f.held, 3);
  assert.equal(f.type.find((t) => t.key === "blog").count, 1, "with Held on, the Blog posts chip counts held blog posts");
  assert.equal(f.type.find((t) => t.key === "email").count, 1);
  assert.deepEqual(f.product.map((p) => [p.key, p.count]), [["arion", 2], ["spark", 1]]);
});

test("the filters live in the address, so a link can open a filtered list", () => {
  const sel = selFromParams(new URLSearchParams("view=needs&from=agent&held=1&product=arion&type=blog"));
  assert.deepEqual(sel, { from: "agent", held: true, product: "arion", type: "blog" });
  assert.deepEqual(selToParams(sel), { from: "agent", held: "1", product: "arion", type: "blog" });
  assert.deepEqual(selFromParams(new URLSearchParams("from=nonsense&product=zzz&type=zzz")), NO_SEL);
  assert.deepEqual(selToParams(NO_SEL), {});
  const page = read("components", "ida", "IdaNeedsYou.tsx");
  for (const k of ["data-ida-needs-held", "data-ida-needs-product", "data-ida-needs-type", "data-ida-needs-filter"]) assert.ok(page.includes(k), k);
  assert.match(page, /useSearchParams/);
});
