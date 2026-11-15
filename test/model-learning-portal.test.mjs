// test/model-learning-portal.test.mjs - "Opt out: don't use my data to make IDA
// smarter. (We never sell it; we just help IDA get better at helping you.)"
// (Brandon, 13 Nov 2026): the unchecked box on the onboarding step where the
// business reviews its information, the same switch on Settings > IDA > How IDA
// works for you (moved from Settings > ARGUS settings 14 Nov 2026, where Brandon
// asked for it), and the "How IDA learns" help.
//
// MUTATION CHECKS (run by hand when written; each went red):
//   - the signup box starting ticked (useState(true))      -> "starts unchecked"
//   - the signup payload dropping modelLearningOptOut      -> "is sent"
//   - the Settings row removed from the page              -> "the row is on the page"
//   - the row left on ARGUS settings too (14 Nov)          -> "one home"
//   - setModelLearning sending { opt_out }                 -> "the save sends exactly { optOut }"
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { OPT_OUT_WORDS, HOW_IDA_LEARNS_SHORT, changedWords, setModelLearning, getModelLearning } from "../src/lib/modelLearning.ts";
import { readDraft } from "../src/arion/build/buildForm.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { ARGUS_PAGES } from "../src/journeys/content/argusPages.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

describe("Brandon's words", () => {
  test("exactly his wording", () => {
    assert.equal(OPT_OUT_WORDS, "Opt out: don't use my data to make IDA smarter. (We never sell it; we just help IDA get better at helping you.)");
  });
  test("the same words as platform-api's (when it is beside this repo)", (t) => {
    const candidates = ["../platform-api/lib/modelLearning.js", "../lo-platform/lib/modelLearning.js", "../ic-platform/lib/modelLearning.js"].map((p) => path.join(ROOT, p));
    const found = candidates.find((p) => existsSync(p));
    if (!found) return t.skip("platform-api not beside this repo");
    assert.ok(readFileSync(found, "utf8").includes(JSON.stringify(OPT_OUT_WORDS).slice(1, -1)), "the two sides say different things");
  });
  test("no em dash and no 'tenant' in anything an owner reads", () => {
    const topic = HELP_TOPICS.find((t) => t.id === "how-ida-learns");
    const all = [OPT_OUT_WORDS, HOW_IDA_LEARNS_SHORT, topic.answer, ...topic.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]),
      ...ARGUS_PAGES.ida_about.onPage.map((st) => st.body), ARGUS_PAGES.ida_about.doIt[0].body].join(" ");
    assert.doesNotMatch(all, /—/);
    assert.doesNotMatch(all, /tenant/i);
  });
});

describe("onboarding: the box starts unchecked and is sent", () => {
  const flow = read("src/pages/signup/OnboardingFlow.tsx");
  test("OLIVER, SPARK and STELLA: 'Tell us about your business'", () => {
    assert.match(flow, /const \[learningOptOut, setLearningOptOut\] = useState\(false\);/);
    assert.match(flow, /modelLearningOptOut: learningOptOut,/);
    assert.match(flow, /data-testid="signup-learning-opt-out"[\s\S]{0,300}\{OPT_OUT_WORDS\}/);
  });
  test("ARION: step A of the build after payment, and only there", () => {
    const wiz = read("src/arion/build/WebsiteBuildWizard.tsx");
    assert.match(wiz, /const \[learningOptOut, setLearningOptOut\] = useState\(false\);/);
    assert.match(wiz, /const showLearning = askLearning && path === 'self_serve' && mode !== 'update';/);
    assert.match(wiz, /if \(showLearning\) inputs\.modelLearningOptOut = learningOptOut;/);
    assert.match(wiz, /\{showLearning && \([\s\S]{0,400}\{OPT_OUT_WORDS\}/);
    assert.match(flow, /<WebsiteBuildWizard api=\{api\} path="self_serve" askLearning /, "the after-payment flow asks");
  });
  test("a ticked box survives a refresh of the build", () => {
    const base = { v: 1, siteId: "s1", savedAt: Date.now(), step: "business", business: {}, pages: [] };
    assert.equal(readDraft(JSON.stringify({ ...base, learningOptOut: true }), "s1").learningOptOut, true);
    assert.equal(readDraft(JSON.stringify(base), "s1").learningOptOut, false);
  });
});

describe("Settings > IDA > How IDA works for you: one row", () => {
  const page = read("src/pages/ida/IdaSettingsPage.tsx");
  const row = read("src/components/ida/ModelLearningRow.tsx");
  test("the row is on the page, under What IDA can see", () => {
    const about = page.slice(page.indexOf("function IdaAboutPage"));
    assert.match(about, /What IDA can see[\s\S]*<ModelLearningRow \/>/);
    assert.match(row, /data-tour="ida-learning-row"/);
    assert.match(row, /checked=\{!!setting\?\.optOut\}/, "the box shows what the server stored, never a local guess");
  });
  test("one home: ARGUS settings no longer has the box, it points to Settings > IDA", () => {
    const argus = read("src/pages/argus/ArgusSettingsPage.tsx");
    assert.doesNotMatch(argus, /LearningRow|ModelLearningRow|data-learning-opt-out/);
    assert.match(ARGUS_PAGES.argus_settings.body, /learning opt-out are in Settings > IDA/);
  });
  test("the save sends exactly { optOut } to PUT /me/model-learning", async () => {
    const calls = [];
    const fetchFn = async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ optOut: true, changedAt: null, changedBy: null, changedVia: "settings", noticeAt: null }), { status: 200 }); };
    const p = { baseUrl: "https://platform.example/", bearerToken: "t", tenantId: "b1" };
    const out = await setModelLearning(p, true, fetchFn);
    assert.equal(out.optOut, true);
    assert.equal(calls[0].url, "https://platform.example/me/model-learning");
    assert.equal(calls[0].init.method, "PUT");
    assert.deepEqual(JSON.parse(calls[0].init.body), { optOut: true });
    assert.equal(calls[0].init.headers["x-tenant-key"], "b1");
  });
  test("a refused save is an error, never a quiet success", async () => {
    const fetchFn = async () => new Response(JSON.stringify({ error: "Only an owner or admin of this business can change this." }), { status: 403 });
    await assert.rejects(getModelLearning({ baseUrl: "x", bearerToken: "t", tenantId: "b" }, fetchFn), /Only an owner or admin/);
  });
  test("who changed it and when", () => {
    assert.equal(changedWords(null), null);
    assert.equal(changedWords({ changedAt: null, changedBy: null, changedVia: null }), null);
    assert.match(changedWords({ changedAt: "2026-11-13T15:00:00Z", changedBy: "Pat Owner", changedVia: "settings" }), /^Changed by Pat Owner on Nov 1[34], 2026\.$/);
    assert.match(changedWords({ changedAt: "2026-11-13T15:00:00Z", changedBy: null, changedVia: "signup" }), /^Changed by you, when you signed up/);
  });
});

describe("help: How IDA learns", () => {
  const topic = HELP_TOPICS.find((t) => t.id === "how-ida-learns");
  test("the topic says the rule plainly", () => {
    assert.ok(topic, "no How IDA learns topic");
    const words = topic.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
    for (const say of ["never sell", "never share", "unique ID", "names, email addresses or phone numbers", "only as a place", "healthcare", OPT_OUT_WORDS, "IDA still learns your own business from your own data, only for you"]) {
      assert.ok(words.includes(say), `How To does not say: ${say}`);
    }
    // Brandon, 13 Nov 2026: opting out leaves the SHARED learning only; IDA keeps learning the business for itself.
    assert.doesNotMatch(words, /stops IDA learning from your data/);
    assert.match(HOW_IDA_LEARNS_SHORT, /IDA still learns your own business, only for you/);
    for (const st of [...ARGUS_PAGES.ida_about.onPage, ...ARGUS_PAGES.ida_about.doIt]) assert.doesNotMatch(st.body, /stops learning from your data/);
    assert.deepEqual(topic.tour, ["settings.ida_about"]);
    assert.equal(topic.open.route, "/app/services/argus_settings?view=ida&tab=about");
  });
  test("its Tour and Self Guided point at the row; the practice ticks nothing", () => {
    const step = ARGUS_PAGES.ida_about;
    assert.ok(step.onPage.some((st) => st.targetSelector === '[data-tour="ida-learning-row"]'));
    assert.equal(step.doIt[0].advance, "next");
    assert.match(step.doIt[0].body, /changes nothing/);
  });
  test("the help index has it", () => {
    const idx = JSON.parse(read("src/help/helpIndex.json"));
    const e = idx.entries.find((x) => x.id === "topic:how-ida-learns");
    assert.ok(e, "help index not rebuilt");
    assert.equal(e.route, "/app/services/argus_settings?view=ida&tab=about");
  });
});
