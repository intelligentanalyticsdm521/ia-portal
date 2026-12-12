// test/ai-handoff-batches-portal.test.mjs - AI hand-off batches, the Portal half (approved by Brandon 16 Nov 2026,
// all 13 Recommended answers: walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html; scope SCOPE_AI_HANDOFF_BATCHES 8.3).
//
//   1. Needs you: ONE card per batch still waiting (Ask IDA's list and Automations & Integrations > Workflows > Needs you), with the
//      origin chip, where they landed, the brand counts, Open the drafts and Not now; no approve-all (question 8)
//   2. Social Hub > Drafts: off brand and drift first, nothing selected at first, Approve / Skip need a selection
//   3. Website Studio > Posts and SPARK > Campaigns: ?batch= shows that batch's drafts with their origin chip
//   4. Brand kit > Edit voice profile: Hashtags per post, Emoji (None / A few / Any), Default link (question 9)
//   5. IDA Basic answers the four questions from the records (question 11), never a model; the rewrite is offered
//   6. the composer's chip: Why? and On brand / Off brand on a saved post
//   MUTATIONS: the off-brand-first order and the waiting-only cards, each broken in a copy, turn a check red.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as H from "../src/lib/handoffBatches.ts";
import { batchItems, createNeedsStore, NEEDS_FAILED } from "../src/lib/idaNeedsYou.ts";
import { dataIntentOf, handoffAnswer, answerData } from "../src/lib/askArgusData.ts";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { rowsForHome } from "../src/components/myBrand/HandoffHomeBar.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));

const BATCH = {
  batchId: "8f21aaaa-1111-4222-8333-444455556666", title: "7 drafts from ChatGPT", chip: "From ChatGPT", via: "connected_app", appName: "ChatGPT",
  referenceOnly: false, createdAt: "2026-11-16T20:14:00.000Z", createdBy: "dana@example.com",
  homes: [
    { home: "social_post", n: 5, words: "5 social posts in Social Hub > Drafts", short: "5 social posts in Social Hub", href: "/app/services/my_brand_calendar?tab=drafts&batch=8f21aaaa-1111-4222-8333-444455556666" },
    { home: "blog_post", n: 1, words: "1 blog post in Website Studio > Posts", short: "1 blog post in Website Studio", href: "/app/services/arion_website_posts?batch=8f21aaaa-1111-4222-8333-444455556666" },
    { home: "email_campaign", n: 1, words: "1 email in SPARK > Campaigns", short: "1 email in SPARK", href: "/app/services/spark_campaigns?batch=8f21aaaa-1111-4222-8333-444455556666" },
  ],
  planLine: null, brand: { on: 4, drift: 2, off: 1, none: 0 }, brandLine: "4 on brand, 2 some drift, 1 off brand", waiting: 7, needsSite: 0, notLoaded: [],
  href: "/app/services/my_brand_calendar?tab=drafts&batch=8f21aaaa-1111-4222-8333-444455556666",
};
const row = (over) => H.readRow({ itemId: over.itemId, batchId: BATCH.batchId, home: "social_post", texts: { instagram: over.text || "words" }, state: "waiting", chip: "From ChatGPT", from: "connected_app", createdAt: "2026-11-16T20:14:00.000Z", ...over });

// -- 1. Needs you ----------------------------------------------------------------------------------------

test("Needs you: one card per batch still waiting, with where they landed and the brand counts", () => {
  const items = batchItems([H.readBatch(BATCH), H.readBatch({ ...BATCH, batchId: "00000000-0000-4000-8000-000000000001", waiting: 0 })]);
  assert.equal(items.length, 1, "a batch with nothing waiting has no card");
  const it = items[0];
  assert.equal(it.key, `batch:${BATCH.batchId}`);
  assert.equal(it.title, "7 drafts from ChatGPT");
  assert.match(it.source, /^\d+ Nov, .*connected by dana@example\.com · nothing is posted or sent$/, "the chip is drawn on the card, never twice");
  assert.equal(it.action.chip, "From ChatGPT");
  assert.equal(it.action.kind, "batch");
  assert.deepEqual(it.action.homes.map((h) => h.words), ["5 social posts in Social Hub > Drafts", "1 blog post in Website Studio > Posts", "1 email in SPARK > Campaigns"]);
  assert.deepEqual(it.action.brand.map((c) => c.words), ["4 on brand", "2 some drift", "1 off brand"]);
  assert.equal(it.action.href, BATCH.href);
});

test("Needs you: the store lists the batches beside everything else, and a batch read that fails is said, never an empty list", async () => {
  const base = { waiting: null, agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] };
  const s1 = createNeedsStore();
  await s1.load({ ...base, handoff: async () => [H.readBatch(BATCH)] });
  assert.deepEqual(s1.get().items.map((i) => i.key), [`batch:${BATCH.batchId}`]);
  assert.equal(s1.get().counts.all, 1);
  const s2 = createNeedsStore();
  await s2.load({ ...base, handoff: async () => { throw new Error("500"); } });
  assert.deepEqual(s2.get().failures, [NEEDS_FAILED.handoff]);
});

test("Needs you cards: Open the drafts and Not now, NEVER an approve-all (question 8)", () => {
  const ida = read("src/components/ida/IdaNeedsYou.tsx");
  const block = ida.slice(ida.indexOf('{a.kind === "batch" && ('), ida.indexOf('{(a.kind === "review" || a.kind === "open") && ('));
  assert.ok(block.includes("Open the drafts") && block.includes("Not now"), "the full list's card");
  assert.ok(!/approve/i.test(block.replace(/data-ida-needs-[a-z-]+/g, "")), "no approve button on the batch card");
  const quick = ida.slice(ida.indexOf('case "batch":'), ida.indexOf('case "review":'));
  assert.ok(quick.includes("Open the drafts") && quick.includes("Not now") && !/approve/i.test(quick.replace(/data-ida-needs-quick="[a-z_]+"/g, "")));
  const cards = read("src/components/myBrand/HandoffBatchCards.tsx");
  assert.ok(cards.includes("Open the drafts") && cards.includes("Not now"));
  assert.ok(!/>\s*Approve/.test(cards), "the Workflows card has no approve either");
  assert.ok(read("src/pages/argus/ArgusWorkflowsPage.tsx").includes("<HandoffBatchCards onCount={setBatchNeeds} />"), "Automations & Integrations > Workflows > Needs you draws the batch cards");
  assert.ok(read("src/pages/argus/ArgusWorkflowsPage.tsx").includes("needs.rows.length + flowNeeds + batchNeeds"), "and counts them in its tab");
  assert.ok(read("src/hooks/useIdaNeedsYou.ts").includes('"/api/v1/drafts/batches?waiting=1"'), "Ask IDA reads the waiting batches");
});

// -- 2. Social Hub > Drafts ------------------------------------------------------------------------------

test("the drafts list: off brand and drift first, then the newest; nothing selected at first", () => {
  const rows = [
    row({ itemId: "a", score: 0.86, createdAt: "2026-11-16T20:20:00.000Z" }),
    row({ itemId: "b", score: 0.38 }),
    row({ itemId: "c", score: 0.61 }),
    row({ itemId: "d", score: 0.9, state: "approved" }),
  ];
  assert.deepEqual(H.visibleRows(rows, [], "all", "all").map((r) => r.itemId), ["b", "c", "a"], "approved drafts leave the list");
  assert.deepEqual(H.visibleRows(rows, [], "all", "off").map((r) => r.itemId), ["b", "c"]);
  assert.equal(H.initialSelection().size, 0);
  assert.deepEqual(H.selectionWords(new Set()), { words: "0 selected", can: false });
  assert.deepEqual(H.selectionWords(new Set(["b"])), { words: "1 selected", can: true });
});

test("N-HANDOFF-MARKED-OFF-NOT-FIRST: a draft the owner marked Off brand is listed with the off brand drafts, whatever the check scores", () => {
  // Found clicking on :5173 (Summit, 19 Nov 2026): marked Off brand, the check now scores it On brand 0.9, and it was listed last.
  const rows = [
    row({ itemId: "on1", score: 0.91, createdAt: "2026-11-16T20:30:00.000Z" }),
    row({ itemId: "markedOff", score: 0.9, mark: "off", createdAt: "2026-11-16T20:10:00.000Z" }),
    row({ itemId: "drift", score: 0.61 }),
    row({ itemId: "off", score: 0.13, createdAt: "2026-11-16T20:20:00.000Z" }),
    row({ itemId: "markedOn", score: 0.13, mark: "on", createdAt: "2026-11-16T20:00:00.000Z" }),
  ];
  const all = H.visibleRows(rows, [], "all", "all").map((r) => r.itemId);
  // Off brand (by the check or by the owner's mark) first, newest first among them; then drift; then on brand.
  assert.deepEqual(all, ["off", "markedOff", "markedOn", "drift", "on1"]);
  // The same set the "Off brand or drift" filter shows, in the same order (the mockup's filter takes a marked-off draft).
  assert.deepEqual(H.visibleRows(rows, [], "all", "off").map((r) => r.itemId), ["off", "markedOff", "markedOn", "drift"]);
  assert.equal(H.listedBand(rows[1]), "off");
  assert.equal(H.listedBand(rows[4]), "off", "an On brand mark does not lift a draft the check calls off brand");
});

test("a mark made in the list keeps the row in place until the list is read again", () => {
  const rows = [row({ itemId: "a", score: 0.2 }), row({ itemId: "b", score: 0.9, createdAt: "2026-11-16T20:30:00.000Z" }), row({ itemId: "c", score: 0.88 })];
  // the list's own patch on a click (HandoffDraftsList mark): only `mark` changes
  const patched = rows.map((x) => (x.itemId === "c" ? { ...x, mark: "off" } : x));
  assert.deepEqual(H.visibleRows(patched, [], "all", "all").map((r) => r.itemId), ["a", "b", "c"], "no jump under the pointer");
  // read again from the server: the mark is the state, and the row takes its place with the off brand drafts
  const reread = patched.map((x) => H.readRow({ ...x, mark: x.mark }));
  assert.deepEqual(H.visibleRows(reread, [], "all", "all").map((r) => r.itemId), ["a", "c", "b"]);
  assert.ok(read("src/components/myBrand/HandoffDraftsList.tsx").includes("{ ...x, mark: m }"), "the click patches the mark only");
});

test("MUTATION: the owner's Off brand mark dropped from the order in a copy is caught", async () => {
  const src = read("src/lib/handoffBatches.ts");
  const broken = src.replace('return m === "off" ? "off" : r.band;', "return r.band;");
  assert.notEqual(broken, src, "the mutation applies");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hob-mut-"));
  const file = path.join(dir, "handoffBatches.ts");
  fs.writeFileSync(file, broken);
  try {
    const M = await import(pathToFileURL(file).href);
    const rows = [row({ itemId: "on1", score: 0.95 }), row({ itemId: "markedOff", score: 0.9, mark: "off" })].map((r) => M.readRow(r));
    assert.notEqual(M.visibleRows(rows, [], "all", "all")[0].itemId, "markedOff", "with the mark dropped the marked-off draft is last again");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("MUTATION: the off-brand-first order broken in a copy is caught", async () => {
  const src = read("src/lib/handoffBatches.ts");
  const broken = src.replace("Object.freeze({ off: 0, drift: 1, none: 2, on: 3 })", "Object.freeze({ off: 3, drift: 2, none: 1, on: 0 })");
  assert.notEqual(broken, src, "the mutation applies");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hob-mut-"));
  const file = path.join(dir, "handoffBatches.ts");
  fs.writeFileSync(file, broken);
  try {
    const M = await import(pathToFileURL(file).href);
    const rows = [row({ itemId: "a", score: 0.86 }), row({ itemId: "b", score: 0.38 })].map((r) => M.readRow(r));
    assert.notEqual(M.visibleRows(rows, [], "all", "all")[0].itemId, "b", "with the order broken the off-brand draft is no longer first");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("MUTATION: the waiting-only filter on the batch cards, dropped in a copy, lists a finished batch", async () => {
  const src = read("src/lib/idaNeedsYou.ts");
  const broken = src.replace("return batches.filter((b) => b.waiting > 0).map((b) => ({", "return batches.map((b) => ({");
  assert.notEqual(broken, src, "the mutation applies");
  // Beside the original, so its own imports resolve; removed whatever happens.
  const file = path.join(ROOT, "src", "lib", `__mut_idaNeedsYou_${process.pid}.ts`);
  fs.writeFileSync(file, broken);
  try {
    const M = await import(pathToFileURL(file).href);
    const done = H.readBatch({ ...BATCH, waiting: 0 });
    assert.equal(batchItems([done]).length, 0, "the real one: no card");
    assert.equal(M.batchItems([done]).length, 1, "the broken copy shows a card for a finished batch");
  } finally { fs.rmSync(file, { force: true }); }
});

// -- 3. the other homes ------------------------------------------------------------------------------------

test("Website Studio > Posts and SPARK > Campaigns: ?batch= lists that batch's drafts for the page, with the origin chip", () => {
  const rows = [
    row({ itemId: "s", home: "social_post" }),
    row({ itemId: "b", home: "blog_post", title: "5 signs your water heater...", refTable: "arion.site_post", refId: "p1" }),
    row({ itemId: "e", home: "email_campaign", title: "Spring tune-up", refTable: "lumen.campaign", refId: "42" }),
    row({ itemId: "b2", home: "blog_post", state: "approved" }),
  ];
  assert.deepEqual(rowsForHome(rows, "blog_post").map((r) => r.itemId), ["b"]);
  assert.deepEqual(rowsForHome(rows, "email_campaign").map((r) => r.itemId), ["e"]);
  const bar = read("src/components/myBrand/HandoffHomeBar.tsx");
  assert.ok(bar.includes("data-origin-chip") && bar.includes('params.get("batch")'));
  assert.ok(read("src/arion/sites/PostsHub.tsx").includes('<HandoffHomeBar home="blog_post"'));
  assert.ok(read("src/pages/spark/SparkCampaignsPage.tsx").includes('<HandoffHomeBar home="email_campaign"'));
});

// -- 4. the Brand kit fields ------------------------------------------------------------------------------

test("Brand kit > Edit voice profile: Hashtags per post, Emoji (None / A few / Any), Default link, kept in the tone_attributes envelope LUMEN reads", () => {
  const m = read("src/components/myBrand/VoiceProfileEditorModal.tsx");
  for (const t of ['title="Hashtags per post"', 'title="Emoji"', 'title="Default link"', '"none", "None"', '"few", "A few"', '"any", "Any"']) assert.ok(m.includes(t), t);
  // The keys LUMEN's brand check reads (lib/brandCheck/features.js kitOf): hashtags_per_post, emoji, default_link.
  for (const k of ["next.hashtags_per_post = n", "next.emoji = k", "next.default_link = v.slice(0, 300)"]) assert.ok(m.includes(k), k);
  // Empty = no rule: the key is removed, never saved as "" or 0.
  for (const k of ["delete next.hashtags_per_post", "delete next.emoji", "delete next.default_link"]) assert.ok(m.includes(k), k);
});

// -- 5. IDA Basic -----------------------------------------------------------------------------------------

test("IDA Basic: the four questions and the rewrite are data answers; a how-do-I question is not", () => {
  for (const q of ["What's waiting from ChatGPT?", "Which drafts are off brand?", "What came in this week?", "What did IDA learn from my marks?", "ChatGPT wrote this post, make it on brand"]) {
    assert.deepEqual(dataIntentOf(q), { intent: "handoff" }, q);
  }
  assert.equal(H.handoffAskOf("What's waiting from ChatGPT?"), "waiting");
  assert.equal(H.handoffAskOf("Which drafts are off brand?"), "off_brand");
  assert.equal(H.handoffAskOf("What came in this week?"), "week");
  assert.equal(H.handoffAskOf("What did IDA learn from my marks?"), "learned");
  assert.equal(H.handoffAskOf("ChatGPT wrote this post, make it on brand"), "rewrite");
  assert.equal(dataIntentOf("How do I connect ChatGPT to IDA?"), null);
  assert.equal(H.handoffAskOf("what's waiting for my approval"), null, "the approvals reader keeps its question");
  const r = basicRoute("What's waiting from ChatGPT?", [], { index: INDEX, features: null, flowNames: [] });
  assert.equal(r.kind, "data");
  assert.equal(r.intent, "handoff");
});

test("IDA Basic: the answers read the business's own batches (LUMEN /api/v1/drafts/*) and say where, with Open buttons", async () => {
  const paths = [];
  const src = {
    lumenGet: async (p) => {
      paths.push(p);
      if (p.startsWith("/api/v1/drafts/answers?ask=waiting")) return { data: { batches: [BATCH] } };
      if (p.startsWith("/api/v1/drafts/answers?ask=off_brand")) return { data: { drafts: [{ itemId: "b", batchId: BATCH.batchId, home: "social_post", texts: { instagram: "Spring tune-up special! Our unbeatable crew" }, networks: ["instagram", "facebook"], score: 0.38, band: "off", reasons: [{ words: "Uses \"unbeatable\" (on your Avoid List)" }], state: "waiting", chip: "From ChatGPT", createdAt: "2026-11-16T20:14:00.000Z" }] } };
      if (p.startsWith("/api/v1/drafts/answers?ask=learned")) return { data: { learned: { marks: 3, on: 1, off: 2, top: [{ key: "avoid", words: "Avoid List words", times: 2 }], chips: [] } } };
      if (p.startsWith("/api/v1/drafts/items")) return { data: { rows: [{ itemId: "b", batchId: BATCH.batchId, batchTitle: BATCH.title, home: "social_post", texts: { instagram: "Spring tune-up special!" }, score: 0.38, band: "off", reasons: ["Uses \"unbeatable\""], state: "waiting", chip: "From ChatGPT", createdAt: "2026-11-16T20:14:00.000Z" }] } };
      return { data: {} };
    },
    flows: null, usage: null, features: null, business: "Northside Plumbing",
  };
  const w = await answerData("handoff", "What's waiting from ChatGPT?", src, INDEX);
  assert.match(w.text, /^7 drafts from ChatGPT, from .*: 7 drafts still wait for you./);
  // Found clicking on :5173 (19 Nov 2026): the answer said the batch title's count waits when some were decided.
  assert.match(H.waitingAnswer([H.readBatch({ ...BATCH, waiting: 4 })], "ChatGPT").text, /: 4 drafts still wait for you./);
  assert.match(w.text, /5 social posts in Social Hub > Drafts/);
  assert.equal(w.pages[0].route, BATCH.href);
  assert.equal(w.pages[0].open, "Open the 7 drafts");
  const o = await handoffAnswer("Which drafts are off brand?", src, INDEX);
  assert.match(o.text, /Off brand · "Spring tune-up special! Our unbeatable crew" \(Instagram, Facebook\): Uses "unbeatable"/);
  const l = await handoffAnswer("What did IDA learn from my marks?", src, INDEX);
  assert.match(l.text, /From 3 of your marks/);
  assert.match(l.text, /Learned for Northside Plumbing only\./);
  const rw = await handoffAnswer("ChatGPT wrote this post, make it on brand", src, INDEX);
  assert.match(rw.text, /A full rewrite in your voice uses IDA Advanced\./);
  assert.deepEqual(rw.suggestions, [H.rewriteAsk({ itemId: "b", preview: "Spring tune-up special!" })]);
  assert.ok(paths.every((p) => p.startsWith("/api/v1/drafts/")), `only the batches are read: ${paths.join(", ")}`);
  // No model anywhere in IDA Basic's hand-off answers.
  const lib = read("src/lib/handoffBatches.ts") + read("src/lib/askArgusData.ts");
  assert.ok(!/anthropic|openai|\/argus\/do\/|\/research/i.test(lib.replace(/\/\/.*$/gm, "")), "no outside AI or IDA Advanced call");
});

// -- 6. the composer --------------------------------------------------------------------------------------

test("the composer's brand chip: Why? with every reason, and On brand / Off brand on a saved post (never on an agent's draft)", () => {
  const c = read("src/components/myBrand/SocialComposerModal.tsx");
  assert.ok(c.includes("data-voice-why") && c.includes("data-voice-mark-on") && c.includes("data-voice-mark-off"));
  assert.ok(c.includes("onMark={initialPost?.id && !draft ?"), "marks only on a saved post opened in the composer");
  assert.ok(c.includes('"/api/v1/brand-check/mark", { refTable: "core.tenant_social_post", refId: initialPost.id, mark, surface: "composer" }'));
});

// Found clicking Rewrite on brand on :5173 (19 Nov 2026): the card said Allow once / No (the approved mockup: Put it on
// the draft / Change something / Keep the original), IDA's answer showed "**Wording:**" as asterisks, and Ask IDA opened
// behind the draft.
test("Rewrite on brand's card: Put it on the draft / Change something / Keep the original, no Always", async () => {
  const { permissionButtons } = await import("../src/lib/argusDo.ts");
  assert.deepEqual(permissionButtons({ kind: "draft.rewrite", alwaysLabel: "Always allow: put a rewrite on a draft" }).map((b) => b.label), ["Put it on the draft", "Change something", "Keep the original"]);
  assert.deepEqual(permissionButtons({ kind: "draft", alwaysLabel: null }).map((b) => b.label), ["Allow once", "Change something", "No"], "other cards unchanged");
});

test("IDA's words never show bold markers; Ask IDA opens in front of an open draft", async () => {
  const src = read("src/components/argus/do/ArgusDoParts.tsx");
  const m = /export function plainText\(text: string\): string \{\n  return (.*);\n\}/.exec(src);
  assert.ok(m, "plainText is there");
  const plainText = new Function("text", `return ${m[1]};`);
  assert.equal(plainText("**Wording:** I added \"crisp\" and __two__ hashtags."), "Wording: I added \"crisp\" and two hashtags.");
  assert.equal(plainText("2 * 3 = 6"), "2 * 3 = 6");
  assert.ok(src.includes("const text = plainText(raw);"), "DoText draws plainText");
  const panel = read("src/components/myBrand/HandoffDraftPanel.tsx");
  assert.ok(panel.includes('className="fixed inset-0 z-[44] '), "the draft sits under Ask IDA docked (z-[45])");
  assert.ok(read("src/components/argus/AskArgusPanel.tsx").includes("relative z-[45] flex h-full"), "Ask IDA docked is z-[45]");
});

// Found clicking on :5173 (Summit, IDA Advanced, 19 Nov 2026): "What's waiting from ChatGPT?" went to IDA Advanced and used
// AI. The four questions are IDA Basic's from the records wherever they are asked; the rewrite stays IDA's where it can do it.
test("where IDA does work, the four hand-off questions are still answered from the records (no AI); the rewrite is IDA's", async () => {
  const { doRoute } = await import("../src/lib/argusDo.ts");
  const deps = { index: INDEX, features: null, flowNames: [], searchSteps: () => [], turns: [] };
  for (const q of ["What's waiting from ChatGPT?", "Which drafts are off brand?", "What came in this week?", "What did IDA learn from my marks?"]) {
    const r = doRoute(q, "/app/overview", deps);
    assert.equal(r.kind, "free", q);
    assert.equal(r.route.kind, "data", q);
    assert.equal(r.route.intent, "handoff", q);
  }
  assert.equal(doRoute("ChatGPT wrote this post, make it on brand", "/app/overview", deps).kind, "do");
});

// Found clicking on :5173 (19 Nov 2026): after Not now the batch left Social Hub > Drafts too, and the Tour's Brand kit stop
// opened the Logo tab, where Edit voice profile is not.
test("Not now quiets only the Needs you card: Social Hub keeps listing the batch; the Tour opens Brand kit on its voice tab", async () => {
  const tab = read("src/components/myBrand/SocialDraftsTab.tsx");
  assert.ok(tab.includes("api.batches(false).then((b) => setBatches(b.filter((x) => x.waiting > 0)))"), "every batch still waiting, snoozed ones too");
  assert.ok(!tab.includes("api.batches(true)"));
  const { HANDOFF_STEPS } = await import("../src/journeys/content/handoffBatches.ts");
  const kit = HANDOFF_STEPS.find((s) => s.id === "arion.handoff_brand_kit");
  assert.equal(kit.route, "/app/services/my_brand_voice?tab=voice");
  assert.equal(kit.doIt[0].route, "/app/services/my_brand_voice?tab=voice");
});

test("N-HANDOFF-DRAFT-STALE-AFTER-REWRITE: Put it on the draft (or an Undo) says ida:did, and the open draft and the list read again", async () => {
  const { createDoStore, IDA_DID_EVENT } = await import("../src/lib/argusDoStore.ts");
  assert.equal(IDA_DID_EVENT, "ida:did");
  const had = globalThis.window;
  const target = new EventTarget();
  let heard = 0;
  target.addEventListener("ida:did", () => { heard += 1; });
  globalThis.window = target;
  try {
    const store = createDoStore("c1");
    const turn = (parts) => ({ conversationId: "c1", usage: null, turn: { parts } });
    const api = {
      answer: async (_id, choice) => turn(choice === "no" ? [{ type: "text", text: "Kept the original." }] : [{ type: "done", ok: true, summary: "Put on the draft.", links: [] }]),
      undo: async () => ({ ok: true, summary: "Undone." }),
    };
    await store.answer(api, "r1", "allow_once");
    assert.equal(heard, 1, "a Done part says it once");
    await store.answer(api, "r2", "no");
    assert.equal(heard, 1, "Keep the original changes nothing, so it says nothing");
    await store.undo(api, "a1");
    assert.equal(heard, 2, "an Undo that went through says it");
  } finally { if (had === undefined) delete globalThis.window; else globalThis.window = had; }
  for (const f of ["src/components/myBrand/HandoffDraftPanel.tsx", "src/components/myBrand/HandoffDraftsList.tsx"]) {
    assert.match(read(f), /window\.addEventListener\(IDA_DID_EVENT, again\)/, `${f} reads again on ida:did`);
    assert.match(read(f), /window\.removeEventListener\(IDA_DID_EVENT, again\)/, `${f} stops listening when it closes`);
  }
});
