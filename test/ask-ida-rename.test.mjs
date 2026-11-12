// test/ask-ida-rename.test.mjs: plan item 1.9 (Brandon, 10 Nov 2026: IDA is the "CEO";
// Ask IDA covers chat and projects; ARGUS is automations, the infrastructure manager and
// the watchdog). Every door to the AI you talk to says IDA: the builders' Ask IDA
// buttons, What IDA may do (the rules for what the AI may do), Home's "IDA, this
// morning", the website interview, the empty states and the help. ARGUS stays where it
// means agents, Workflows, automations and Insights.
//
// The guard reads what reaches the screen (string literals, template text and JSX text,
// through the TypeScript parser), never comments, so the history in comments may keep
// the old names.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { SUMMARY_TITLE, SUMMARY_EMPTY } from "../src/components/argus/do/ArgusDailySummary.tsx";
import { PERMISSIONS_TITLE, PERMISSIONS_INTRO, FIXED_NOTE } from "../src/lib/argusDo.ts";
import { SHARED_HISTORY_TITLE, LEGACY_SHARED_HISTORY_TITLE, chatTitle, HELD_WORDS, NO_ANSWER_WORDS, DOC_HELP_WORDS, MORE_STORAGE_TICKET, ARGUS_OFF_WORDS } from "../src/lib/askArgus.ts";
import { USAGE_PLAN_INTRO } from "../src/lib/usagePlan.ts";
import { topicById } from "../src/help/topics.ts";
import { ARGUS_PAGES } from "../src/journeys/content/argusPages.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

/** The chat's old names: none of these may reach a screen. */
const OLD = /Ask ARGUS|ask ARGUS|ARGUS AI|What ARGUS may do|ARGUS may\b|ARGUS, this morning|AI Projects and Chat|Build with ARGUS|ARGUS chatbot/;
/** Kept on purpose, with why. */
const KEPT = new Map([
  ["src/lib/agentNav.ts", "AI_PROJECTS_AND_CHAT: the old section name, kept for old words only (agents-phaseB-portal pins it)"],
  ["src/pages/admin/ArgusMarginPage.tsx", "the platform admin's internal margin page, never a business's screen"],
  ["src/pages/myBrand/VoicePage.tsx", "the website visitor chat's replies (an ARGUS workflow), not the chat with IDA"],
]);
/** One string kept in one file, with why: stored data the code reads, never drawn. */
const KEPT_STRINGS = new Map([
  ["src/lib/askArgus.ts: Ask ARGUS history", "LEGACY_SHARED_HISTORY_TITLE: the title saved on chats before the rename; chatTitle() draws it as Ask IDA history"],
]);

/** Every screen string in one file: string literals, template text and JSX text. */
export function screenStrings(text, file) {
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

describe("1.9 Ask IDA everywhere the chat appears", () => {
  test("no screen string names the chat ARGUS (comments may keep the history)", () => {
    const hits = [];
    for (const f of srcFiles()) {
      if (KEPT.has(f)) continue;
      for (const s of screenStrings(read(f), f)) if (OLD.test(s) && !KEPT_STRINGS.has(`${f}: ${s}`)) hits.push(`${f}: ${s.trim().slice(0, 90)}`);
    }
    assert.deepEqual(hits, []);
  });
  test("the guard sees what it should (mutation check)", () => {
    assert.equal(screenStrings('const a = "Ask ARGUS";', "x.ts").some((s) => OLD.test(s)), true, "a string");
    assert.equal(screenStrings("const a = <b title={`Ask ARGUS ${x}`}>hi</b>;", "x.tsx").some((s) => OLD.test(s)), true, "a template");
    assert.equal(screenStrings("const a = <b>What ARGUS may do</b>;", "x.tsx").some((s) => OLD.test(s)), true, "JSX text");
    assert.equal(screenStrings("// Ask ARGUS was the old name\nconst a = 1;", "x.ts").some((s) => OLD.test(s)), false, "a comment is not a screen");
    assert.equal(OLD.test("ARGUS → Workflows"), false, "ARGUS as automations stays");
  });
  test("the help index has none of the old names", () => {
    const index = read("src/help/helpIndex.json");
    for (const w of ["Ask ARGUS", "What ARGUS may do", "ARGUS, this morning", "ARGUS AI"]) assert.equal(index.includes(w), false, w);
    assert.ok(index.includes("What IDA may do"));
  });
});

describe("the words, one by one", () => {
  test("Home: IDA, this morning", () => {
    assert.equal(SUMMARY_TITLE, "IDA, this morning");
    assert.match(SUMMARY_EMPTY, /^Nothing yet\. Ask IDA to do something with the Ask IDA button/);
  });
  // 11 Nov 2026 (approved Settings > IDA): What IDA may do is the first tab of Settings > IDA; the old address redirects there.
  // 12 Nov 2026 (approved simple menu): it is the first row of Settings > IDA, no tabs.
  test("What IDA may do: Settings > IDA's first row, its table and its How To", () => {
    assert.equal(PERMISSIONS_TITLE, "What IDA may do");
    assert.match(PERMISSIONS_INTRO, /by answering IDA/);
    assert.match(FIXED_NOTE, /^IDA always looks at your data/);
    assert.match(read("src/components/SubNav.tsx"), /id: "ida_settings", label: "What IDA may do", route: "\/app\/services\/argus_settings\?view=ida&tab=do"/);
    assert.match(read("src/lib/idaSettings.ts"), /\{ key: "do", label: "What IDA may do", id: "ida_settings" \}/);
    const page = read("src/pages/ida/IdaPermissionsView.tsx");
    assert.match(page, />What IDA can do<\/th>/);
    assert.match(page, /aria-label=\{`What IDA may do: \$\{line\.label\}`\}/);
    const t = topicById("argus-permissions");
    assert.equal(t.title, "What IDA may do");
    assert.deepEqual(t.path, ["Settings (the gear)", "IDA", "What IDA may do"]);
    assert.ok(t.asks.includes("what ida may do") && t.asks.includes("what argus may do"), "found by either name");
    assert.match(ARGUS_PAGES.ida_settings.body, /What IDA may do/);
  });
  test("the builders' door is Ask IDA", () => {
    // 11 Nov 2026: the WordPress page editor, its Navigator and its add area (BuilderShell) are deleted; a WordPress
    // page opens in the Design Studio, whose bar carries Ask IDA, and its own page door says "Ask IDA to change this page".
    for (const f of ["src/builder/adapters/mybrand/StudioBuilder.tsx", "src/design/ui/DesignBuilder.tsx"]) {
      assert.match(read(f), /(title|aria-label)="Ask IDA"/, f);
    }
    assert.match(read("src/arion/sites/WebsitePageStudio.tsx"), /<AskIdaButton variant="label" data-wp-ask label="Ask IDA to change this page"/);
    assert.match(read("src/arion/components/AskArgus.tsx"), /Powered by IDA/);
    assert.match(read("src/arion/build/ArgusInterviewPanel.tsx"), /aria-label="Ask IDA"/);
  });
  test("the chat's own sentences say IDA; ARGUS stays for the ARGUS agent", () => {
    assert.equal(SHARED_HISTORY_TITLE, "Ask IDA history");
    assert.match(HELD_WORDS, /^IDA couldn't answer just now/);
    assert.match(NO_ANSWER_WORDS, /^IDA didn't send an answer/);
    assert.match(DOC_HELP_WORDS, /read by IDA and its agents/);
    assert.match(MORE_STORAGE_TICKET.description, /Ask IDA projects/);
    assert.equal(ARGUS_OFF_WORDS, "ARGUS isn't switched on for your business.", "the ARGUS agent's switch keeps its name");
    assert.match(USAGE_PLAN_INTRO, /IDA Advanced/);
    assert.match(USAGE_PLAN_INTRO, /IDA Basic/);
  });
  // Defect found clicking the IDA release candidate on dev: the old shared
  // conversation's chat, saved before the rename, still read "Ask ARGUS history"
  // in the chat list. Its stored title is drawn as Ask IDA history; a person's
  // own titles are drawn as typed.
  test("the pre-rename history chat reads Ask IDA history in the list, the bubble and its head; other titles as typed", () => {
    assert.equal(LEGACY_SHARED_HISTORY_TITLE, "Ask ARGUS history");
    assert.equal(chatTitle({ id: "chat_do_abc123", title: "Ask ARGUS history" }), "Ask IDA history");
    assert.equal(chatTitle({ id: "chat_do_abc123", title: "Ask IDA history" }), "Ask IDA history");
    assert.equal(chatTitle({ id: "chat_do_abc123", title: "My renamed history" }), "My renamed history", "a rename is kept");
    assert.equal(chatTitle({ id: "chat_k3j2", title: "Ask ARGUS history" }), "Ask ARGUS history", "only the history chat is mapped");
    assert.equal(chatTitle({ id: "chat_k3j2", title: "Ask ARGUS history of invoices" }), "Ask ARGUS history of invoices");
    assert.equal(chatTitle({ id: "chat_k3j2", title: "Why did ARGUS flag this?" }), "Why did ARGUS flag this?");
    // Every place a chat's title is drawn goes through chatTitle.
    const page = read("src/pages/argus/AskArgusPage.tsx");
    const panel = read("src/components/argus/AskArgusPanel.tsx");
    assert.match(page, /label=\{chatTitle\(c\)\}/);
    assert.match(page, /\{c \? chatTitle\(c\) : "New chat"\}/);
    assert.match(page, /window\.prompt\("Name this chat", chatTitle\(chat\)\)/);
    assert.match(panel, /label=\{chatTitle\(c\)\} small=/);
    for (const [f, t] of [["page", page], ["panel", panel]]) assert.doesNotMatch(t, /\{c\.title\}|\$\{chat\.title\}|, chat\.title\)/, `${f} draws a raw title`);
  });
  test("no em dash, no tenant, no credits in the new words", () => {
    const words = [SUMMARY_TITLE, SUMMARY_EMPTY, PERMISSIONS_TITLE, PERMISSIONS_INTRO, FIXED_NOTE, SHARED_HISTORY_TITLE, HELD_WORDS, NO_ANSWER_WORDS, DOC_HELP_WORDS, USAGE_PLAN_INTRO];
    for (const w of words) assert.doesNotMatch(w, /—|tenant|credit/i, w);
  });
});
