// test/ida-names.test.mjs: feat/ask-ida-names-1116, the IDA naming finished (PLAN_IDA_WORK_2026-11-10
// rows 1.9, 2.1, 2.2, decided by Brandon: "IDA = the AI", "ARGUS = automations + infrastructure
// manager + watchdog"). Where the AI speaks or acts, the words say IDA: Ask IDA, the website chat's
// steps in the builder (IDA says, What IDA says above the buttons, IDA asks for one in the chat), the
// Responder's "Powered by" line, an agent job's window (IDA, Agents, the job) and the plan wall's
// feature names (Ask IDA, Ask IDA: write words). ARGUS stays where it means the automations product:
// Workflows, Automations, Connections, Insights, its agent (ARGUS - Research) and its plans.
//
// The guard reads what reaches the screen (string literals, template text and JSX text, through the
// TypeScript parser), never comments, so the history in comments may keep the old names. Kept with
// why: test/ask-ida-rename.test.mjs KEPT (the admin margin page, an old section name) and the stored
// title of the pre-rename history chat.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { CHAT_CONNECTOR } from "../src/lib/chatFlow.ts";
import { buildDisplayTree } from "../src/lib/chatWorkflows.ts";
import { agentName } from "../src/components/spark/LeadChatPanel.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The AI under the old name: none of these may reach a screen. */
const OLD = /Ask ARGUS|ARGUS AI|ARGUS chatbot|What ARGUS (says|tells|walks)|ARGUS (says|asks|offers|takes|tells|passes|now reads|sends it)\b|step ARGUS takes|ARGUS · Agents/;
/** Files kept on purpose, with why (the same two test/ask-ida-rename.test.mjs keeps). */
const KEPT = new Map([
  ["src/lib/agentNav.ts", "AI_PROJECTS_AND_CHAT: the old section name, kept for old words only"],
  ["src/pages/admin/ArgusMarginPage.tsx", "the platform admin's internal margin page, never a business's screen"],
]);
/** One stored string, never drawn as is: chatTitle() draws it as Ask IDA history. */
const KEPT_STRINGS = new Set(["src/lib/askArgus.ts: Ask ARGUS history"]);

function screenStrings(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const visit = (node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)) out.push(node.text);
    else if (ts.isTemplateExpression(node)) out.push(node.head.text, ...node.templateSpans.map((s) => s.literal.text));
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

function srcFiles(rel = "src") {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) out.push(...srcFiles(r));
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) out.push(r);
  }
  return out;
}

/** Every screen string that names the AI ARGUS, as "file: words". */
function hitsIn(file, text) {
  return screenStrings(text, file)
    .filter((s) => OLD.test(s) && !KEPT_STRINGS.has(`${file}: ${s}`))
    .map((s) => `${file}: ${s.trim().slice(0, 90)}`);
}

describe("the AI is IDA on every screen", () => {
  test("no screen string names the AI ARGUS (comments may keep the history)", () => {
    const hits = [];
    for (const f of srcFiles()) if (!KEPT.has(f)) hits.push(...hitsIn(f, read(f)));
    assert.deepEqual(hits, []);
  });

  test("the guard sees what it should (mutation check)", () => {
    // Planted in each form the parser reads.
    assert.equal(hitsIn("x.ts", 'const a = "Ask ARGUS";').length, 1, "a string");
    assert.equal(hitsIn("x.tsx", "const a = <b title={`ARGUS · Agents · ${r}`}>hi</b>;").length, 1, "a template");
    assert.equal(hitsIn("x.tsx", "const a = <p>Pick what ARGUS says or asks next</p>;").length, 1, "JSX text");
    assert.equal(hitsIn("x.ts", "// Ask ARGUS was the old name\nconst a = 1;").length, 0, "a comment is not a screen");
    // Each real file this change fixed, put back the way it was: the guard turns red.
    const reverts = [
      ["src/lib/chatFlow.ts", '"IDA says"', '"ARGUS says"'],
      ["src/lib/chatFlow.ts", '"What IDA says above the buttons"', '"What ARGUS says above the buttons"'],
      ["src/components/spark/ChatWorkflowCard.tsx", "What IDA walks visitors through", "What ARGUS walks visitors through"],
      ["src/components/spark/ChatWorkflowCard.tsx", "Saved. IDA now reads", "Saved. ARGUS now reads"],
      ["src/components/flows/FlowBuilderModal.tsx", "Pick what IDA says", "Pick what ARGUS says"],
      ["src/pages/argus/ArgusWorkflowsPage.tsx", "IDA asks for one in the chat", "ARGUS asks for one in the chat"],
      ["src/components/argus/team/RoleSchedule.tsx", "`IDA · Agents · ${roleName}`", "`ARGUS · Agents · ${roleName}`"],
      ["src/pages/myBrand/VoicePage.tsx", "social posts, website chat replies: score", "social posts, ARGUS chatbot replies: score"],
    ];
    for (const [f, now, before] of reverts) {
      const text = read(f);
      assert.ok(text.includes(now), `${f} has the new words: ${now}`);
      assert.equal(hitsIn(f, text).length, 0, `${f} is clean now`);
      assert.ok(hitsIn(f, text.replace(now, before)).length >= 1, `${f} with "${before}" back is caught`);
    }
    // ARGUS as the automations product stays and is never caught.
    for (const keep of ["Change in ARGUS → Workflows", "ARGUS Insights", "ARGUS - Research", "ARGUS Free · no card needed", "ARGUS settings", "ARGUS isn't switched on for your business."]) {
      assert.equal(OLD.test(keep), false, keep);
    }
  });

  test("ARGUS keeps the automations product's words", () => {
    assert.match(read("src/components/spark/ChatWorkflowCard.tsx"), /Change in ARGUS → Workflows/);
    assert.match(read("src/lib/argusSettings.ts"), /"ARGUS settings"/);
    assert.match(read("src/help/helpTerms.ts"), /ARGUS - Research: answers from your own data and the web/);
  });
});

describe("the website chat speaks as IDA", () => {
  test("the builder's chat steps say IDA (the same words as LUMEN asFlow.js CHAT_CATALOG)", () => {
    const step = (k) => CHAT_CONNECTOR.steps.find((s) => s.step_key === `chat.${k}`);
    assert.equal(step("say").display_name, "IDA says");
    assert.deepEqual(step("say").form.map((f) => f.label), ["What IDA says"]);
    assert.deepEqual(step("choose").form.map((f) => f.label), ["What IDA says above the buttons"]);
    assert.deepEqual(step("handoff").form.map((f) => f.label), ["What IDA tells the visitor"]);
    assert.equal(step("end").description, "IDA offers the opening buttons again.");
    assert.deepEqual(step("end").form.map((f) => f.label), ["What IDA says last (optional)"]);
    for (const s of CHAT_CONNECTOR.steps) {
      assert.doesNotMatch(`${s.display_name} ${s.description} ${s.form.map((f) => f.label).join(" ")}`, /ARGUS/, s.step_key);
    }
  });

  test("the server's 'IDA says:' and an older server's 'ARGUS says:' are both shown once, without the prefix", () => {
    const tree = (words) => ({ services: [{ key: "s", label: "S", intro: [{ kind: "say", words }, { kind: "buttons", words: words.replace("says", "asks"), buttons: [] }], paths: [] }] });
    for (const who of ["IDA", "ARGUS"]) {
      const intro = buildDisplayTree(tree(`${who} says: Hi there`)).services[0].intro;
      assert.equal(intro[0].text, "Hi there", `${who} says:`);
      assert.equal(intro[1].text, "Hi there", `${who} asks:`);
    }
    // Mutation check: a prefix that is not a speaker's stays as written.
    assert.equal(buildDisplayTree(tree("Dana says: Hi there")).services[0].intro[0].text, "Dana says: Hi there");
  });

  test("a chat line the website chat wrote reads IDA on the lead; the Responder keeps its name; a person's name as written", () => {
    assert.equal(agentName("ARGUS"), "IDA", "stored sent_by ARGUS (LUMEN chatWorkflows executor AGENT_SENDER)");
    assert.equal(agentName("ARGUS Responder"), "ARGUS Responder");
    assert.equal(agentName(null), "ARGUS Responder", "no sender: the Responder, as before");
    assert.equal(agentName("Dana Ruiz"), "Dana Ruiz");
    assert.match(read("src/components/spark/LeadChatPanel.tsx"), /agent \? agentName\(m\.sent_by\)/, "the bubble draws through agentName");
  });
});

describe("Help and the plan wall", () => {
  test("the help index names the AI IDA: Ask IDA: write words, no Ask ARGUS anywhere", () => {
    const index = read("src/help/helpIndex.json");
    assert.equal(index.includes("Ask ARGUS"), false, "Ask ARGUS");
    assert.equal(index.includes("ARGUS AI"), false, "ARGUS AI");
    assert.ok(index.includes('"name": "Ask IDA: write words"'), "the write-words feature's catalog name (platform-api migration 180)");
  });
});
