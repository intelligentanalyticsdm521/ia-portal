// test/ida-learning.test.mjs - IDA Learning, one switch, ON by default with an opt-out (Brandon, 16 Nov 2026,
// changed decision), and the warning before any work goes automatic. It replaced
// test/help-improve-ida.test.mjs (opt in) and test/model-learning-portal.test.mjs (13 Nov opt-out).
//
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/ida-learning.test.mjs
//
// MUTATION CHECKS (each run by hand when this was written, each went red):
//   - OPT_OUT_WORDS reworded (Brandon's sentence changed)             -> "Brandon's words, word for word"
//   - jobGoesAutomatic answering true for a job already automatic      -> "only a change TO automatic asks"
//   - useJobWriter not asking before an automatic write                -> "every automatic switch asks first"
//   - the old address no longer redirecting                            -> "the old address lands on IDA Learning"
//   - the provider going ahead on Turn on anyway before the record     -> "Turn on anyway waits for its record"
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FULL_DETAILS, IDA_LEARNING_ROUTE, IDA_LEARNING_SENTENCE, IDA_LEARNING_WORDS, NOTICE_WORDS, OPT_OUT_LABEL, OPT_OUT_WORDS,
  TERMS_ANCHOR, changeLine, getIdaLearning, setIdaLearning, closeIdaLearningNotice, statusLine, termsHref,
} from "../src/lib/idaLearning.ts";
import { AUTOMATIC_WARNING, AUTOMATIC_WORDS, AUDIT_ACTIONS, auditBody, jobGoesAutomatic, modeGoesAutomatic } from "../src/lib/automaticWarning.ts";
import { TOPIC } from "../src/help/howto/ida-learning.ts";
import { MERGED_TOPICS, topicById } from "../src/help/topics.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SCREEN = /[–—]|\btenant|\bcredits?\b|anthropic|openai|claude|chatgpt|gemini/i;

describe("Brandon's words, word for word", () => {
  test("the sign-up box and the page's sentence", () => {
    assert.equal(OPT_OUT_LABEL, "Opt out of IDA Learning");
    assert.equal(IDA_LEARNING_SENTENCE, "IDA uses a specialized AI model which learns your business and industry standards. Opting out of IDA Learning means IDA cannot use your business to learn and grow.");
    assert.equal(OPT_OUT_WORDS, `${OPT_OUT_LABEL}: ${IDA_LEARNING_SENTENCE}`);
  });
  test("See full details: a combination of models, learning all the time; opted out, IDA's own model never writes", () => {
    const all = FULL_DETAILS.join(" ");
    assert.match(all, /combination of AI models, and IDA herself is learning all the time/);
    assert.match(all, /IDA never uses your business to learn, and IDA's own model will never write any of your content: only the established AI providers IDA works with do/);
  });
  test("the one-time notice", () => {
    assert.equal(NOTICE_WORDS.body, "We've updated how IDA learns. IDA Learning is on: IDA learns your business and industry to write better for you. You can turn it off any time in Business settings > IDA Learning.");
  });
  test("the automatic warning", () => {
    assert.equal(AUTOMATIC_WARNING, "IDA AI can make mistakes. We always recommend reviewing before anything is posted or sent.");
    assert.equal(AUTOMATIC_WORDS.keep, "Keep reviewing");
    assert.equal(AUTOMATIC_WORDS.anyway, "Turn on anyway");
  });
  test("screen words: no dash, no 'tenant' or 'credits', no AI vendor named", () => {
    const words = [OPT_OUT_WORDS, ...FULL_DETAILS, ...Object.values(IDA_LEARNING_WORDS).flat(), ...Object.values(NOTICE_WORDS),
      AUTOMATIC_WARNING, ...Object.values(AUTOMATIC_WORDS).filter((x) => typeof x === "string"), AUTOMATIC_WORDS.what("ARION - Social")];
    for (const w of words) assert.doesNotMatch(String(w), SCREEN, String(w));
  });
});

describe("one switch, on by default", () => {
  test("the line under the switch: on by default, carried over, a person's change", () => {
    assert.equal(statusLine({ on: true, changedAt: null, changedBy: null, history: [] }), IDA_LEARNING_WORDS.neverChanged);
    assert.match(changeLine({ on: true, at: "2026-11-16T22:00:00Z", by: null, via: "default" }), /^On by default since Nov 16, 2026\.$/);
    assert.match(changeLine({ on: false, at: "2026-11-16T22:00:00Z", by: null, via: "carryover" }), /carried over from your earlier opt-out/);
    assert.equal(changeLine({ on: false, at: null, by: "Pat Owner", via: "settings" }), "Turned off by Pat Owner.");
    assert.match(statusLine({ on: false, changedAt: "x", changedBy: "Pat", history: [{ on: false, at: null, by: "Pat Owner", via: "settings" }] }), /Turned off by Pat Owner/);
  });
  test("the Terms link goes to the IDA Learning section on the address's own brand", () => {
    assert.equal(TERMS_ANCHOR, "ida-learning");
    assert.equal(termsHref("https://getida.ai/terms/"), "https://getida.ai/terms/#ida-learning");
    assert.equal(termsHref("https://intelligentanalyticsdm.com/terms-and-conditions/#x"), "https://intelligentanalyticsdm.com/terms-and-conditions/#ida-learning");
  });
  test("the calls: GET and PUT /me/ida-learning { on }, POST /me/ida-learning/notice; the answer is what the server stored", async () => {
    const seen = [];
    const fetchFn = async (url, init) => { seen.push({ url, method: init.method, body: init.body, headers: init.headers }); return { ok: true, status: 200, text: async () => JSON.stringify({ on: false, history: [] }) }; };
    const p = { baseUrl: "https://api.example/", bearerToken: "t", tenantId: "b" };
    await getIdaLearning(p, fetchFn);
    const out = await setIdaLearning(p, false, fetchFn);
    await closeIdaLearningNotice(p, fetchFn);
    assert.deepEqual(seen.map((s) => `${s.method} ${s.url}`), ["GET https://api.example/me/ida-learning", "PUT https://api.example/me/ida-learning", "POST https://api.example/me/ida-learning/notice"]);
    assert.equal(seen[1].body, JSON.stringify({ on: false }));
    assert.equal(seen[1].headers["x-tenant-key"], "b");
    assert.equal(out.on, false);
  });
  test("a refused save says the server's words", async () => {
    const fetchFn = async () => ({ ok: false, status: 403, text: async () => JSON.stringify({ error: "Only an owner or admin of this business can change IDA Learning." }) });
    await assert.rejects(setIdaLearning({ baseUrl: "x", bearerToken: "t", tenantId: "b" }, true, fetchFn), /Only an owner or admin/);
  });
});

describe("the screens", () => {
  test("Account menu > Business settings > IDA Learning; the old address lands on it", () => {
    assert.equal(IDA_LEARNING_ROUTE, "/app/settings/ida-learning");
    const app = read("src/App.tsx");
    assert.match(app, /<Route path="settings\/ida-learning" element=\{<IdaLearningSettingsPage \/>\} \/>/);
    assert.match(app, /<Route path="settings\/help-improve-ida" element=\{<Navigate to="\/app\/settings\/ida-learning" replace \/>\} \/>/);
    const modal = read("src/components/consulting/ClientTenantModal.tsx");
    assert.match(modal, /settings\/help-improve-ida" element=\{<Navigate to="\/app\/settings\/ida-learning" replace \/>\}/);
    assert.match(read("src/components/AccountMenu.tsx"), /<MenuItem to="\/app\/settings\/ida-learning" [\s\S]{0,120}label="IDA Learning"/);
    assert.match(read("src/pages/settings/SettingsRoutes.tsx"), /<IdaLearningPanel \/>/);
  });
  test("ONE switch: Settings > IDA > How IDA works for you shows the same switch; the old components are gone", () => {
    assert.match(read("src/pages/ida/IdaSettingsPage.tsx"), /<IdaLearningRow \/>/);
    for (const gone of ["src/components/ida/HelpImproveIdaPanel.tsx", "src/components/ida/ModelLearningRow.tsx", "src/lib/idaTraining.ts", "src/lib/modelLearning.ts"]) {
      assert.equal(existsSync(path.join(ROOT, gone)), false, gone);
    }
    const panel = read("src/components/ida/IdaLearningPanel.tsx");
    assert.match(panel, /getIdaLearning\(p\)/);
    assert.match(panel, /setIdaLearning\(p, on\)/);
    assert.match(panel, /data-ida-learning-switch/);
    assert.match(panel, /\{FULL_DETAILS_LABEL\}/);
  });
  test("the sign-up box (OLIVER/SPARK/STELLA and ARION step A): unticked = on, Brandon's words, See full details", () => {
    for (const f of ["src/pages/signup/OnboardingFlow.tsx", "src/arion/build/WebsiteBuildWizard.tsx"]) {
      const src = read(f);
      assert.match(src, /<strong>\{OPT_OUT_LABEL\}<\/strong>: \{IDA_LEARNING_SENTENCE\}/, f);
      assert.match(src, /\{FULL_DETAILS_LABEL\}/, f);
      assert.match(src, /checked=\{learningOptOut\}/, f);
    }
    assert.match(read("src/pages/signup/OnboardingFlow.tsx"), /modelLearningOptOut: learningOptOut,/);
    assert.match(read("src/arion/build/WebsiteBuildWizard.tsx"), /if \(showLearning\) inputs\.modelLearningOptOut = learningOptOut;/);
  });
  test("the one-time notice sits in the page (never over it) for the people platform-api names", () => {
    const shell = read("src/components/AppShell.tsx");
    assert.match(shell, /<HomeScreenCard \/>[\s\S]{0,200}<IdaLearningNotice \/>[\s\S]{0,40}<Outlet \/>/);
    const notice = read("src/components/ida/IdaLearningNotice.tsx");
    assert.match(notice, /setShow\(s\.notice === true\)/);
    assert.match(notice, /closeIdaLearningNotice\(p\)/);
  });
});

describe("the warning before any work goes automatic", () => {
  test("only a change TO automatic asks", () => {
    assert.equal(jobGoesAutomatic({ enabled: true, mode: "review" }, { mode: "automatic" }), true);
    assert.equal(jobGoesAutomatic({ enabled: false, mode: "automatic" }, { enabled: true }), true, "switching on a job set to Automatic");
    assert.equal(jobGoesAutomatic({ enabled: true, mode: "automatic" }, { mode: "automatic" }), false);
    assert.equal(jobGoesAutomatic({ enabled: true, mode: "automatic" }, { vars: {} }), false);
    assert.equal(jobGoesAutomatic({ enabled: true, mode: "review" }, { enabled: false }), false);
    assert.equal(jobGoesAutomatic({ enabled: false, mode: "review" }, { mode: "automatic" }), false, "still off");
    assert.equal(modeGoesAutomatic("review", "automatic"), true);
    assert.equal(modeGoesAutomatic("automatic", "automatic"), false);
    assert.equal(modeGoesAutomatic("ask", "always", "always"), true);
    assert.equal(modeGoesAutomatic("always", "ask", "always"), false);
  });
  test("the Audit Log row names the answer, what, and the warning", () => {
    const b = auditBody({ what: "ARION - Social", kind: "job", id: "arion_social" }, "anyway", "/app/x");
    assert.equal(b.action, AUDIT_ACTIONS.anyway);
    assert.equal(b.entityType, "job");
    assert.equal(b.entityId, "arion_social");
    assert.match(b.summary, /ARION - Social: turned on automatic after the warning/);
    assert.equal(b.metadata.warning, AUTOMATIC_WARNING);
    assert.equal(auditBody({ what: "x", kind: "workflow" }, "keep").action, "ida.automatic_warning.keep_reviewing");
    for (const a of Object.values(AUDIT_ACTIONS)) assert.ok(a.length <= 80);
  });
  test("every automatic switch asks first", () => {
    const writer = read("src/hooks/useTeam.ts");
    assert.match(writer, /if \(jobGoesAutomatic\(job, patch\)\) \{\s+const yes = await confirmAutomatic\(/);
    assert.ok(writer.indexOf("jobGoesAutomatic(job, patch)") < writer.indexOf("await team.putJob(job.job_key, patch)"), "asked before the write");
    assert.match(read("src/pages/argus/ArgusWorkflowsPage.tsx"), /if \(modeGoesAutomatic\(w\.mode, mode\) && !\(await confirmAutomatic\(/);
    assert.match(read("src/pages/ida/IdaPermissionsView.tsx"), /if \(modeGoesAutomatic\(draft\.mode, mode, "always"\) && !\(await confirmAutomatic\(/);
    assert.match(read("src/components/argus/knowledge/ArionSetupPanel.tsx"), /if \(modeGoesAutomatic\(mode, v\) && !\(await confirmAutomatic\(/);
    assert.match(read("src/components/flows/FlowBuilderModal.tsx"), /if \(approvalRequired && !v && !\(await confirmAutomatic\(/);
  });
  test("Turn on anyway waits for its record; Keep reviewing changes nothing", () => {
    const c = read("src/components/ida/AutomaticWarning.tsx");
    const anyway = c.slice(c.indexOf("const anyway = async"), c.indexOf("return (", c.indexOf("const anyway = async")));
    assert.ok(anyway.indexOf('await write(o.change, "anyway")') < anyway.indexOf("finish(true)"), "recorded before it goes ahead");
    assert.match(anyway, /setProblem\(W\.notRecorded\)/);
    assert.match(c.slice(c.indexOf("const keep = ()"), c.indexOf("const anyway")), /finish\(false\)/);
    assert.match(c, /fetch\(`\$\{base\}\/audit\/log`/);
    assert.match(read("src/components/AppShell.tsx"), /<AutomaticWarningProvider>/);
    // Outside the provider nothing can be recorded, so nothing goes automatic (fails closed).
    assert.match(c, /return useContext\(Ctx\) \?\? KEEP_REVIEWING;/);
    assert.match(c.slice(c.indexOf("const KEEP_REVIEWING"), c.indexOf("export function useConfirmAutomatic")), /return false;/);
  });
});

describe("Gate B: the How To, the Tour and Self Guided, the old ids", () => {
  test("one How To with the real path, steps, and a troubleshooting section that ends at the ticket", () => {
    assert.equal(TOPIC.id, "ida-learning");
    assert.deepEqual(TOPIC.path, ["Account menu (top right)", "Business settings", "IDA Learning"]);
    assert.equal(TOPIC.open.route, IDA_LEARNING_ROUTE);
    assert.deepEqual(TOPIC.tour, ["settings.settings_ida_learning"]);
    const trouble = TOPIC.sections.find((s) => /^Troubleshooting: I'm having problems with IDA Learning/.test(s.heading));
    assert.ok(trouble);
    assert.match(trouble.steps.at(-1), /support ticket/);
    for (const s of TOPIC.sections) for (const w of [...(s.text || []), ...(s.steps || [])]) assert.doesNotMatch(w, SCREEN, w);
  });
  test("the two How Tos it replaced open it", () => {
    for (const old of ["how-ida-learns", "help-improve-ida"]) {
      assert.equal(MERGED_TOPICS[old].topic, "ida-learning");
      assert.equal(topicById(old).id, "ida-learning");
    }
  });
  test("the settings walkthrough's stop never changes the switch", () => {
    const j = read("src/journeys/content/accountPages.ts");
    assert.match(j, /step\("settings_ida_learning", "IDA Learning", "\/app\/settings\/ida-learning"/);
    const practice = j.slice(j.indexOf("const IDA_LEARNING_PRACTICE"), j.indexOf("];", j.indexOf("const IDA_LEARNING_PRACTICE")));
    assert.doesNotMatch(practice, /advance: "click"/);
  });
  test("the automatic warning has its How To and troubleshooting", () => {
    const h = read("src/help/howto/agents-playbook-needs-you.ts");
    assert.match(h, /heading: "Steps: turn on automatic after IDA's warning"/);
    assert.match(h, /heading: "Troubleshooting: I'm having problems turning on automatic"/);
  });
});
