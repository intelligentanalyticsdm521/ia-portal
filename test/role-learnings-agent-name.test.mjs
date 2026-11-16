// test/role-learnings-agent-name.test.mjs - the Learnings card names the role's
// own agent (31 Oct 2026: it said "ARION found something" on every role,
// SPARK's and OLIVER's included). Brandon's ask the card serves: "Each role
// should have it's own schedule and the the agents should tell you which ones
// are performing better and suggest new days/times for posts if they want to
// test different performance".
//
// src/lib/agentKnowledge.ts knowledgeAgentName / proposedHeading /
// docSourceWords are driven; the card itself (RoleKnowledgeModal.tsx
// ProposedChange) is drawn through react-dom/server, a SPARK suggestion of a
// new send day with its numbers and Approve / Not now.
//
// MUTATIONS (run 2026-10-31; each RED, restored byte for byte, GREEN):
//   P1 agentKnowledge.ts proposedHeading: `${agentName} found something` -> "ARION found something"
//      -> "MUTATION guard (P1): a SPARK role's card says SPARK found something ..." RED
//   P2 RoleKnowledgeModal.tsx: `const agentName = knowledgeAgentName(role);` -> `const agentName = "ARION";`
//      -> "MUTATION guard (P2): the panel takes the agent from the role ..." RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { docSourceWords, knowledgeAgentName, proposedHeading, settingsLines, versionLine } from "../src/lib/agentKnowledge.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const modal = read("src/components/argus/knowledge/RoleKnowledgeModal.tsx");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      export { ProposedChange } from "./src/components/argus/knowledge/RoleKnowledgeModal.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(C, props));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const noop = () => {};

const SUGGESTION = {
  document_id: "dddddddd-0000-4000-8000-000000000001", version: 3, status: "proposed",
  body_md: "## Days and times to try (2026-11-02)\n\n- Send day Thursday instead of Monday: ...\n",
  settings: { run_day: "thu" }, source: "agent",
  reason: "SPARK suggests Send day Thursday instead of Monday. Why: Thursday emails got 2.1x the clicks of Monday emails over the last 8 weeks (14 emails each).",
  evidence: ["Send day: Monday now, Thursday suggested", "Thursday: 14 emails, 6.3 clicks each on average"],
  created_at: "2026-11-02T12:00:00Z", created_by: "SPARK",
};

test("the agent of a role is its own: ARION, SPARK, OLIVER, STELLA, ARGUS (an old job key reads as its role)", () => {
  assert.equal(knowledgeAgentName("arion.blog"), "ARION");
  assert.equal(knowledgeAgentName("arion.social_posts"), "ARION");
  assert.equal(knowledgeAgentName("spark.bulk"), "SPARK");
  assert.equal(knowledgeAgentName("oliver.outreach"), "OLIVER");
  assert.equal(knowledgeAgentName("stella.accounting"), "STELLA");
  assert.equal(knowledgeAgentName("argus.research"), "ARGUS");
  assert.equal(knowledgeAgentName(null), "Your agent");
});

test("MUTATION guard (P1): a SPARK role's card says SPARK found something, an OLIVER role's OLIVER, an ARION role's ARION", () => {
  assert.equal(proposedHeading("learnings", knowledgeAgentName("spark.bulk")), "SPARK found something");
  assert.equal(proposedHeading("learnings", knowledgeAgentName("oliver.assistant")), "OLIVER found something");
  assert.equal(proposedHeading("learnings", knowledgeAgentName("arion.social")), "ARION found something");
  assert.equal(proposedHeading("playbook", "SPARK"), "SPARK suggests a change to this playbook");
  const html = ui.render(ui.ProposedChange, { doc: SUGGESTION, kind: "learnings", agentName: knowledgeAgentName("spark.bulk"), role: "spark.bulk", busy: false, onDecide: noop });
  assert.match(html, /<p class="font-bold text-amber-900" data-proposed-heading="true">SPARK found something<\/p>/);
  assert.doesNotMatch(html, /ARION/);
  assert.match(html, /Thursday emails got 2\.1x the clicks of Monday emails over the last 8 weeks \(14 emails each\)/);
  assert.match(html, /What it is based on/);
  // The setting in SPARK's own words (platform-api OWNER_TIMING), never ARION's "Post day".
  assert.match(html, /<li>Send day: Thursday<\/li>/);
  assert.doesNotMatch(html, /Post day/);
  assert.match(html, />Approve</);
  assert.match(html, />Not now</);
});

test("a day or time reads in the role's own words: SPARK's Send day, SEO's Check time, ARION's Post day", () => {
  assert.deepEqual(settingsLines({ run_day: "thu", run_time: "09:00" }, "spark.bulk"), ["Send day: Thursday", "Send time: 09:00"]);
  assert.deepEqual(settingsLines({ run_time: "07:00" }, "arion.seo"), ["Check time: 07:00"]);
  assert.deepEqual(settingsLines({ run_day: "thu" }, "arion.blog"), ["Post day: Thursday"]);
  assert.deepEqual(settingsLines({ run_day: "thu" }), ["Post day: Thursday"]);
});

test("a version an agent suggested says which agent; every other source reads as before", () => {
  assert.equal(docSourceWords("agent", "SPARK"), "suggested by SPARK");
  assert.equal(docSourceWords("owner", "SPARK"), "edited by you");
  assert.equal(docSourceWords(null, "SPARK"), "");
  assert.equal(versionLine({ version: 3, status: "proposed", source: "agent" }, "OLIVER"), "Version 3 · Suggested · suggested by OLIVER");
  assert.equal(versionLine({ version: 2, status: "active", source: "agent" }), "Version 2 · In use · suggested by ARION");
});

test("MUTATION guard (P2): the panel takes the agent from the role, and no word in it names ARION by itself", () => {
  assert.match(modal, /const agentName = knowledgeAgentName\(role\);/);
  assert.match(modal, /\{proposedHeading\(kind, agentName\)\}/);
  assert.match(modal, /agentName=\{agentName\}/);
  assert.match(modal, /What \{agentName\} has learned/);
  assert.match(modal, /\{agentName\}&rsquo;s Playbook for this job/);
  // 16 Nov 2026 (feat/ask-ida-names-1116): the agents are IDA's (Settings > IDA > Agents), so the window says IDA.
  assert.match(modal, /eyebrow=\{`IDA · \$\{knowledgeAgentName\(role\)\} · \$\{roleName\}`\}/);
  // Outside the comments, ARION is never written into the panel.
  const code = modal.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.doesNotMatch(code, /ARION/);
});
