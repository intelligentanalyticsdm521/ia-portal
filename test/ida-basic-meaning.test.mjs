// IDA Basic's meaning model (LUMEN all-MiniLM-L6-v2, 20 Nov 2026): the bank graded WITH the model, exactly as the panel
// answers when LUMEN's POST /api/v1/ida/basic/semantic answers in time, and the words-alone path untouched when it
// does not. The model's answers for every bank question are in test/fixtures/ida-basic-meaning-near.json (written by
// LUMEN's scripts/ida-basic-meaning-near.js from the real model and the real int8 vectors), so no LUMEN runs here.
//
// Judged on the tuned split and the first bank. The held-out third is graded as totals only (never a question).
//
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/ida-basic-meaning.test.mjs
//
// MUTATION CHECKS (run by hand when this was written, each went red):
//   - TUNE_DEFAULT.meaning 0 (the model's nearness not added)          -> "tuned split: right answers rise"
//   - semanticMap without MEANING_POWER (plain 0..1)                   -> "tuned split: right answers rise", "a flat answer gives no map"
//   - modelWeakScore used without the model (words alone)              -> "decision numbers never touch the words alone"
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { grade, INDEX } from "../scripts/ida-basic-eval.mjs";
import { loadBank } from "../scripts/train-ida-basic.mjs";
import { meaningKey, nearOf, semanticMap, serverCorpus, MEANING_POWER } from "../src/lib/idaBasic/serverCorpus.ts";
import { readSemantic, semanticBody, SEMANTIC_PATH, SEMANTIC_WAIT_MS } from "../src/lib/idaBasic/semanticClient.ts";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { setDecide, DECIDE_DEFAULT } from "../src/lib/idaBasic/engine.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NEAR = JSON.parse(readFileSync(path.join(ROOT, "test", "fixtures", "ida-basic-meaning-near.json"), "utf8"));
const DEPS = { index: INDEX, features: null, flowNames: [], business: "Intelligent Analytics" };
const corpus = buildCorpus();

// The floors of test/ida-basic-checker.test.mjs, held WITH the model too.
const FLOOR_CODE_TUNED = 0.77;
const FLOOR_CODE_HELD_OUT = 0.70;
const FLOOR_FIRST = 0.88;
const WRONG_ANSWER_CEILING = 0.105;
const FLOOR_HELD_OUT_RIGHT_OR_OFFERED = 0.81;

/** Every bank question graded twice: the words alone, and with the model's near sections. Totals only leave here. */
function both() {
  const bank = loadBank();
  return bank.map((b) => {
    const near = nearOf(NEAR, meaningKey(b.q, b.turns || []));
    const words = grade(b, DEPS);
    const model = grade(b, { ...DEPS, meaning: semanticMap(near, corpus) });
    const cat = (g) => (g.ok ? "right" : g.got.includes("#") ? "wrong" : g.disambiguated ? "offered" : "other");
    return { split: b.split, bank: b.bank, words: cat(words), model: cat(model), had: !!near, same: words.got === model.got && words.ok === model.ok, wordsGot: words.got, modelGot: model.got };
  });
}
const rows = both();
const share = (xs, k, side) => xs.filter((x) => x[side] === k).length / Math.max(1, xs.length);
const pct = (x) => `${(100 * x).toFixed(1)}%`;
const tuned = rows.filter((x) => x.split !== "test" && x.bank !== "first");
const first = rows.filter((x) => x.bank === "first");
const firstTuned = first.filter((x) => x.split !== "test");
const heldOut = rows.filter((x) => x.split === "test" && x.bank !== "first");

describe("the meaning model's answers", () => {
  test("the fixture has the model's answer for every bank question", () => {
    assert.equal(NEAR.model, "all-MiniLM-L6-v2");
    assert.equal(rows.filter((x) => !x.had).length, 0, "questions with no answer in the fixture");
  });
  test("the fixture was made from these How Tos (else re-run the corpus, LUMEN's build and near scripts)", (t) => {
    const v = serverCorpus(corpus).version;
    if (v !== NEAR.version) t.skip(`How Tos are ${v}, the model's vectors ${NEAR.version}: re-run scripts/build-ida-basic-corpus.mjs, then LUMEN scripts/ida-basic-meaning-build.js and ida-basic-meaning-near.js`);
  });
});

describe("tuned split and first bank, with the model", () => {
  const wT = share(tuned, "right", "words"), mT = share(tuned, "right", "model");
  test(`tuned split: right answers rise at least 1.2 points (words ${pct(wT)}, with the model ${pct(mT)})`, () => {
    assert.ok(mT >= FLOOR_CODE_TUNED, pct(mT));
    assert.ok(mT - wT >= 0.012, `${pct(wT)} -> ${pct(mT)}`);
  });
  const wW = share(tuned, "wrong", "words"), mW = share(tuned, "wrong", "model");
  test(`tuned split: confidently wrong answers do not rise (words ${pct(wW)}, with the model ${pct(mW)})`, () => {
    assert.ok(mW <= wW + 0.001, `${pct(wW)} -> ${pct(mW)}`);
  });
  const wF = share(first, "right", "words"), mF = share(first, "right", "model");
  test(`first bank: holds ${Math.round(FLOOR_FIRST * 100)}% and does not fall (words ${pct(wF)}, with the model ${pct(mF)})`, () => {
    assert.ok(mF >= FLOOR_FIRST, pct(mF));
    assert.ok(mF >= wF, `${pct(wF)} -> ${pct(mF)}`);
  });
  test(`first bank, tuned part: right answers rise (words ${pct(share(firstTuned, "right", "words"))}, with the model ${pct(share(firstTuned, "right", "model"))})`, () => {
    assert.ok(share(firstTuned, "right", "model") > share(firstTuned, "right", "words"));
  });
});

describe("held-out third, with the model (totals only)", () => {
  const m = share(heldOut, "right", "model"), w = share(heldOut, "wrong", "model"), ro = m + share(heldOut, "offered", "model");
  test(`held-out: right holds ${Math.round(FLOOR_CODE_HELD_OUT * 100)}% (now ${pct(m)})`, () => assert.ok(m >= FLOOR_CODE_HELD_OUT, pct(m)));
  test(`held-out: wrong section at most ${pct(WRONG_ANSWER_CEILING)} (now ${pct(w)})`, () => assert.ok(w <= WRONG_ANSWER_CEILING, pct(w)));
  test(`held-out: right or offered holds ${Math.round(FLOOR_HELD_OUT_RIGHT_OR_OFFERED * 100)}% (now ${pct(ro)})`, () => assert.ok(ro >= FLOOR_HELD_OUT_RIGHT_OR_OFFERED, pct(ro)));
});

describe("the words alone (LUMEN off, slow or wrong) answer exactly as before", () => {
  test("no meaning map: the same answer as the checker grades", async () => {
    const { basicRoute } = await import("../src/lib/idaBasic/route.ts");
    const a = basicRoute("how do I disconnect LinkedIn", [], DEPS);
    const b = basicRoute("how do I disconnect LinkedIn", [], { ...DEPS, meaning: null });
    const c = basicRoute("how do I disconnect LinkedIn", [], { ...DEPS, meaning: new Map() });
    assert.deepEqual(b.result?.meta, a.result?.meta);
    assert.deepEqual(c.result?.meta, a.result?.meta);
  });
  test('"cut ties with LinkedIn" is disconnecting it (found clicking, 20 Nov 2026: the model put connect first and IDA gave the connect steps)', async () => {
    const { basicRoute } = await import("../src/lib/idaBasic/route.ts");
    const near = { version: "x", model: "all-MiniLM-L6-v2", mean: 0.19, max: 0.68, scores: [{ id: "creative-studio-posts#steps-connect-your-linkedin-company-page", cos: 0.68 }, { id: "creative-studio-posts#steps-disconnect-a-social-channel", cos: 0.63 }] };
    for (const meaning of [null, semanticMap(near, corpus)]) {
      const r = basicRoute("how do I cut ties with LinkedIn", [], { ...DEPS, meaning });
      assert.equal(r.result?.meta?.section, "creative-studio-posts#steps-disconnect-a-social-channel", meaning ? "with the model" : "words alone");
    }
  });
  // Found clicking Ask IDA on :5173 (Summit, 20 Nov 2026) with the model on; fixed in the How Tos (asks on the right
  // section, tuned-split bank questions). The model's answer is LUMEN's real one, from the fixture.
  for (const [q, want, wordsMayOffer] of [
    ["how do i let my customers pay a bill with a card", "invoices-getting-paid#send-a-payment-link-or-take-a-card", true],
    ["how do i stop getting so many emails from you", "what-reaches-your-phone#which-is-which-notifications-to-you-quiet-hours-for-customers-and-emails", false],
  ]) {
    test(`"${q}" lands on ${want.split("#")[0]} (N-IDA-BASIC-CARD-PAY-NOT-OFFERED / N-IDA-BASIC-FEWER-EMAILS-TO-ALERTS)`, async () => {
      const { basicRoute } = await import("../src/lib/idaBasic/route.ts");
      const near = nearOf(NEAR, meaningKey(q, []));
      assert.ok(near, "the fixture has the model's answer");
      const m = basicRoute(q, [], { ...DEPS, meaning: semanticMap(near, corpus) }).result;
      assert.equal(m?.kind === "answer" ? m.doc.id : m?.kind, want, "with the model");
      const w = basicRoute(q, [], DEPS).result;
      const offered = w?.kind === "choose" && w.options.some((d) => d.id === want);
      assert.ok((w?.kind === "answer" && w.doc.id === want) || (wordsMayOffer && offered), `words alone: ${w?.kind === "answer" ? w.doc.id : w?.kind}`);
    });
  }
  test("the model's decision numbers never touch the words alone (a slice of the tuned split, graded twice)", () => {
    const slice = loadBank().filter((b) => b.split !== "test").filter((_, i) => i % 6 === 0);
    const before = slice.map((b) => grade(b, DEPS).got);
    try {
      setDecide({ ...DECIDE_DEFAULT, modelWeakScore: 99, modelDoubt: 0.99, doubtClose: 0.1 });
      const after = slice.map((b) => grade(b, DEPS).got);
      assert.equal(after.filter((g, i) => g !== before[i]).length, 0);
    } finally { setDecide(null); }
  });
  test("an unknown section id or a flat answer gives no map", () => {
    assert.equal(semanticMap({ version: "x", model: "m", scores: [{ id: "nope#nothing", cos: 0.9 }], mean: 0.2, max: 0.9 }, corpus), null);
    const id = corpus.docs[0].id;
    assert.equal(semanticMap({ version: "x", model: "m", scores: [{ id, cos: 0.5 }], mean: 0.5, max: 0.5 }, corpus), null);
    const m = semanticMap({ version: "x", model: "m", scores: [{ id, cos: 0.6 }], mean: 0.2, max: 1 }, corpus);
    assert.ok(Math.abs(m.get(id) - Math.pow(0.5, MEANING_POWER)) < 1e-9);
  });
});

describe("what the Portal sends and accepts", () => {
  test("the panel asks the model first (at most SEMANTIC_WAIT_MS), then routes with its answer; the hook makes that one POST", () => {
    const panel = readFileSync(path.join(ROOT, "src", "components", "argus", "AskArgusPanel.tsx"), "utf8");
    assert.match(panel, /try \{ near = await meaningOf\(text, turns\); \} finally \{ setBusy\(false\); \}\s*const route = routeBubble\(text, pathname, \{ \.\.\.free\.localDeps, turns, business: free\.business, idaBasicOnly, meaning: semanticMap\(near\) \}\);\s*assertFree\(route\);/);
    // Where IDA does work, the doer chat routes the free answers (lib/argusDo.ts doRoute): the same, first.
    const doer = readFileSync(path.join(ROOT, "src", "components", "argus", "do", "ArgusDoChat.tsx"), "utf8");
    assert.match(doer, /try \{ near = await meaningOf\(text, turns\); \} finally \{ setFreeBusy\(false\); \}\s*const r = doRoute\(text, pathname, \{ \.\.\.free\.localDeps, turns, business: free\.business \?\? null, meaning: semanticMap\(near\)(, inContent: [^\n]*)? \}\);/);
    const hook = readFileSync(path.join(ROOT, "src", "hooks", "useIdaBasicSemantic.ts"), "utf8");
    assert.equal((hook.match(/spark\.(post|put|patch|delete|get)\b/g) || []).length, 1);
    assert.match(hook, /Promise\.race\(\[spark\.post<unknown>\(SEMANTIC_PATH, body\), late\]\)/);
    assert.match(hook, /catch \{\s*return null;/);
  });
  test("the question as IDA read it, cut to 500 characters, top 25; nothing for an empty question", () => {
    assert.equal(SEMANTIC_PATH, "/api/v1/ida/basic/semantic");
    assert.ok(SEMANTIC_WAIT_MS <= 1000, "the panel never waits more than a second");
    assert.equal(semanticBody("   "), null);
    assert.deepEqual(semanticBody("x".repeat(900)), { q: "x".repeat(500), k: 25 });
    const turns = [{ from: "you", text: "how do I connect LinkedIn" }, { from: "ida", text: "Here's how to connect LinkedIn." }];
    assert.match(semanticBody("how do I disconnect it", turns).q, /linkedin/i);
  });
  test("LUMEN's answer is checked: off (data null), a bad shape or an error is null", () => {
    assert.equal(readSemantic({ data: null }), null);
    assert.equal(readSemantic({ data: { scores: "no" } }), null);
    assert.equal(readSemantic(null), null);
    const ok = readSemantic({ data: { version: "v", model: "all-MiniLM-L6-v2", scores: [{ id: "a#b", cos: 0.7 }, { bad: 1 }], mean: 0.1, max: 0.7 } });
    assert.deepEqual(ok.scores, [{ id: "a#b", cos: 0.7 }]);
  });
});
