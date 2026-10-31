// Every role that works learns the business the same two ways (Brandon,
// 31 Oct 2026, approved with the ARGUS agent pages: "bring in the settings and
// allow them to add the process document, or answer a few questions ... just
// like a top banner card"). Until 31 Oct only ARION's Blog Posts and Social
// Media offered them and read a written Playbook.
//
//   lib/agentKnowledge.ts PLAYBOOK_READERS  the roles whose agent reads its
//       written Playbook before every piece of work: ARION Blog, Social,
//       Reviews; SPARK Bulk Marketing; OLIVER Customer Outreach and Virtual
//       Assistant; ARGUS Research. Not ARION's SEO or SPARK's three roles that
//       are not built yet, and not OLIVER's Scheduling (its pick calls no model).
//   lib/roleBanner.ts offersSetup           the banner offers Add your process
//       document | Answer a few questions on exactly those roles.
//   ArionSetupPanel with `role`             ARION's reader for Blog and Social;
//       any other role keeps the owner's words as its Playbook (setupReader
//       "as_given"), its own questions (?role=), saved through the same confirm.
//
// The banner and the panel are drawn here (esbuild bundles them; the hooks
// that sign in are stood in for). Tests named "MUTATION guard" go red when the
// guard they name is removed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  KNOWLEDGE_PATHS, PLAYBOOK_READERS, asGivenProposal, confirmBody, interviewPlaybook, readsPlaybook, setupReader, showsWrittenPlaybook,
} from "../src/lib/agentKnowledge.ts";
import { BANNER_WORDS, offersSetup } from "../src/lib/roleBanner.ts";
import { ROLES } from "../src/lib/team.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/argus/ArgusAgentPage.tsx");
const panelSrc = read("src/components/argus/knowledge/ArionSetupPanel.tsx");

const READERS = ["arion.blog", "arion.social", "arion.reviews", "spark.bulk", "oliver.outreach", "oliver.assistant", "argus.research"];
const NOT_YET = ["arion.seo", "spark.paid_social", "spark.promotions", "spark.sem", "oliver.scheduling"];

// The hooks that sign in and call the servers, stood in for.
const STUBS = {
  useTeam: "export const useJobWriter = () => ({ busy: null, write: async () => ({ ok: false, words: '' }) });",
  useProductAccess: "export const useProductAccess = () => ({ payload: null });",
  useAgentKnowledge: "export const useAgentKnowledge = () => ({ ready: true, questions: async () => [], confirm: async () => ({ written: [], left: [] }), readSetup: async () => ({}) });",
};
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { RoleBanner } from "./src/components/argus/team/RoleBanner.tsx";
      export { ArionSetupPanel } from "./src/components/argus/knowledge/ArionSetupPanel.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
  plugins: [{
    name: "stub-hooks",
    setup(b) {
      b.onResolve({ filter: /hooks\/(useTeam|useProductAccess|useAgentKnowledge)$/ }, (a) => ({ path: a.path.split("/").pop(), namespace: "stub" }));
      b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.path], loader: "js" }));
    },
  }],
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

const NAME = Object.fromEntries(ROLES.map((r) => [r.key, r.name]));
const WHEN = { scheduled: false, schedule: "When a new one comes in", next: null, writes: null };
const banner = (role, standing = "ok") => ui.render(ui.RoleBanner, {
  roleName: NAME[role], job: null, onChanged() {}, onNotice() {}, when: WHEN,
  isChat: role === "argus.research",
  onSetup: offersSetup(role, standing) ? () => {} : null,
});

test("the roles that read their Playbook are the ones that do work today, each named once", () => {
  assert.deepEqual([...PLAYBOOK_READERS], READERS);
  for (const r of READERS) assert.equal(readsPlaybook(r), true, r);
  for (const r of NOT_YET) assert.equal(readsPlaybook(r), false, r);
  // An old job key reads as the role that absorbed it.
  assert.equal(readsPlaybook("spark.inquiry_reply"), true);
  assert.equal(readsPlaybook("arion.social_posts"), true);
  for (const r of READERS) assert.equal(showsWrittenPlaybook(r, null), true, `${r}: the Playbook tab offers Write one`);
});

test("MUTATION guard: the banner offers Add your process document | Answer a few questions on every role that reads its Playbook", () => {
  for (const role of READERS) {
    const html = banner(role);
    assert.match(html, /data-setup-way="document"[^>]*>[^]*?Add your process document/, role);
    assert.match(html, /data-setup-way="interview"[^>]*>[^]*?Answer a few questions/, role);
    assert.doesNotMatch(html, /data-setup-later/, role);
  }
  // Research is the chat: its chat line stays, the two ways are under it.
  assert.match(banner("argus.research"), /a project’s instructions and documents\.[^]*data-setup-way="document"/);
  for (const role of NOT_YET) {
    const html = banner(role);
    assert.doesNotMatch(html, /data-setup-way/, role);
    assert.ok(html.includes(BANNER_WORDS.noSetupYet), role);
  }
  // A product the business does not have, or an agent that is coming soon: no setup.
  for (const standing of ["not_owned", "coming_soon"]) assert.equal(offersSetup("spark.bulk", standing), false, standing);
  for (const standing of ["ok", "trial", "not_bought", "needs_plan", "unknown"]) assert.equal(offersSetup("oliver.outreach", standing), true, standing);
  // The page asks offersSetup, and opens the panel for its own role.
  assert.match(page, /onSetup=\{offersSetup\(roleKey, standing\) \? \(way\) => setSetup\(way\) : null\}/);
  assert.match(page, /<ArionSetupPanel start=\{setup\}[^\n]*role=\{roleKey\} roleName=\{label\} \/>/);
  assert.match(page, /if \(!readsPlaybook\(roleKey\)\) \{ setSource\(null\); return; \}/);
});

test("MUTATION guard: Blog and Social are read by ARION's reader; every other role keeps the owner's own words as its Playbook", () => {
  assert.equal(setupReader("arion.blog"), "arion");
  assert.equal(setupReader("arion.social"), "arion");
  assert.equal(setupReader(null), "arion", "the panel with no role is ARION's setup, as before");
  for (const role of READERS.filter((r) => !r.startsWith("arion.b") && r !== "arion.social")) assert.equal(setupReader(role), "as_given", role);
  // From the document: the words as given are the Playbook; nothing else is proposed.
  const doc = "## How we answer\nWithin the hour. Offer two times.";
  const p = asGivenProposal("oliver.assistant", `  ${doc}\n`);
  assert.deepEqual(p, { profile: {}, roles: { "oliver.assistant": { playbook_md: doc, settings: {} } }, understood: [], missing: [] });
  // The confirm carries that one role's Playbook and no settings (the switch and the schedule are not touched).
  const body = confirmBody({ sourceText: doc, filename: "answers.md", source: "document", proposal: p });
  assert.deepEqual(body, { sourceText: doc, filename: "answers.md", source: "document", profile: {}, roles: { "oliver.assistant": { playbook_md: doc, settings: {} } } });
  // From the questions: each question a heading, the owner's answer under it; a blank answer is left out.
  const qs = [{ key: "tone", text: "How should my messages sound?", hint: null }, { key: "avoid", text: "What should I never say or promise?", hint: null }];
  assert.equal(interviewPlaybook(qs, { tone: " Warm and short. ", avoid: "  " }), "## How should my messages sound?\n\nWarm and short.");
  // One role's questions from platform-api.
  assert.equal(KNOWLEDGE_PATHS.questions("oliver", "oliver.assistant"), "/me/agents/oliver/setup/questions?role=oliver.assistant");
  assert.equal(KNOWLEDGE_PATHS.questions("arion"), "/me/agents/arion/setup/questions");
});

test("the setup panel for a role that is not ARION's Blog or Social: its own name, its own agent, the owner's words, Save", () => {
  const html = ui.render(ui.ArionSetupPanel, { onSaved() {}, start: "document", role: "oliver.assistant", roleName: "Virtual Assistant" });
  assert.match(html, /data-setup-reader="as_given"/);
  assert.match(html, />Set up Virtual Assistant</);
  assert.match(html, /OLIVER follows your document, or your answers, as Virtual Assistant’s Playbook from its next piece of work\./);
  assert.doesNotMatch(html, /ARION/);
  const arion = ui.render(ui.ArionSetupPanel, { onSaved() {}, start: "document", role: "arion.blog", roleName: "Blog Posts" });
  assert.match(arion, /data-setup-reader="arion"/);
  assert.match(arion, />Set up ARION</);
  // The as-given path: straight to the review with no model, no business details, no schedule; Save, not Save and switch on.
  assert.match(panelSrc, /if \(asGiven && role\) \{\s*setProposal\(asGivenProposal\(role, way === "document" \? body\.text : interviewPlaybook\(qs, answers\)\)\);/);
  assert.match(panelSrc, /\{!asGiven && \(\s*<div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200" data-setup-profile>/);
  assert.match(panelSrc, /asGiven \? "Save" : "Save and switch on"/);
  assert.match(panelSrc, /api\.confirm\(agentKey, confirmBody\(/);
  assert.match(panelSrc, /Saved as a new version\. \$\{agentName\} uses it from its next piece of work\./);
});
