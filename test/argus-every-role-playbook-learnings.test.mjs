// test/argus-every-role-playbook-learnings.test.mjs - every role's page has its
// Playbook and Learnings (SCOPE_ARGUS_NAVIGATION_2026-10-31, approved: "every
// role page has tabs Needs you | Plan | History | Playbook | Learnings |
// Settings"). Until 31 Oct 2026 the knowledge panel (RoleKnowledgePanel) was
// drawn only for ARION's Blog Posts and Social Media, so on ARION - Reviews,
// ARION - SEO, the four SPARK roles, the three OLIVER roles and ARGUS -
// Research the Playbook tab had no suggestions or History and the Learnings
// tab had no suggestions at all: a SPARK day or time suggestion (platform-api
// turns any role's run_day / run_time proposal into a proposed learnings
// document) had no screen.
//
// Drawn through react-dom/server for each of the 12 roles:
//   Playbook   the written Playbook when it has one (Edit), or the job
//              description's steps (RoleSteps: When I do it, The steps, What
//              I'm allowed to do, What I never do); ARION's Blog and Social
//              keep Write one when empty; a suggested change has Approve / Not now
//   Learnings  What <its agent> has learned, a suggestion headed "<its agent>
//              found something" with Approve / Not now
//   Plan       ARION's Blog and Social plan the month; every other role says
//              what starts its work in the banner's When it writes words
//
// MUTATIONS RUN (edit -> this file -> restore):
//   K1 agentKnowledge.ts showsKnowledgePanel: `return hasJob || hasKnowledge(roleKey)`
//      -> `return hasKnowledge(roleKey)` -> "MUTATION guard (K1)" RED
//      and "a SPARK day suggestion has its screen ..." RED (run 2026-10-31, restored)
//   K2 agentKnowledge.ts showsWrittenPlaybook: the `!!(active && ...)` part removed
//      -> "MUTATION guard (K2)" RED (run 2026-10-31, restored)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  hasKnowledge, knowledgeAgentName, learningsEmptyWords, normalizeKnowledge, readsPlaybook, showsKnowledgePanel, showsWrittenPlaybook,
} from "../src/lib/agentKnowledge.ts";
import { planTabWords, BANNER_WORDS } from "../src/lib/roleBanner.ts";
import { whenItWrites } from "../src/lib/roleSchedule.ts";
import { ROLES } from "../src/lib/team.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/argus/ArgusAgentPage.tsx");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { RoleKnowledgeView } from "./src/components/argus/knowledge/RoleKnowledgeModal.tsx";
      export { RoleSteps } from "./src/components/argus/team/RoleSettingsPanel.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const noop = () => {};

/** The 12 roles the role pages show (every agent's but STELLA's, which has no page yet). */
const ROLE_KEYS = ROLES.filter((r) => r.agent !== "stella").map((r) => r.key);
const NAME = Object.fromEntries(ROLES.map((r) => [r.key, r.name]));

/** A role's job row as GET /me/team/:agent sends it, with its job description's steps. */
const job = (key, over = {}) => ({
  job_key: key, employee_key: key.split(".")[0], display_name: NAME[key], description_plain: "", state: "live", runner_kind: "agent",
  setting_home: "team", trigger_words: "", mode_rule: "either", lock_words: null, hire_required: false, sends_to_customer: true,
  enabled: true, mode: "review", mode_set_by: null, mode_set_at: null, vars: {}, var_defs: {},
  available: { ok: true, decided: true }, automatic: { ok: true, decided: true }, on_team: true, door: null, waiting_for_brief: [],
  playbook: {
    version: 1, source: "starter",
    steps: [{ words: `${NAME[key]}: reads what came in` }, { words: `${NAME[key]}: writes the draft for you` }],
    allowed: ["Write a draft"], never: ["Send without your yes"], reads: [],
  },
  ...over,
});

/** GET /me/team/:role/knowledge as platform-api answers (lib/team/knowledge.js knowledgeView). */
const answer = ({ written = null, learned = null, suggestion = null, playbookSuggestion = null } = {}) => normalizeKnowledge({
  playbook: {
    active: written ? { document_id: "aaaaaaaa-0000-4000-8000-000000000001", version: 2, status: "active", body_md: written, source: "owner", created_at: "2026-10-30T12:00:00Z", created_by: "Dana Ruiz" } : null,
    proposed: playbookSuggestion ? [playbookSuggestion] : [],
  },
  learnings: {
    active: learned ? { document_id: "aaaaaaaa-0000-4000-8000-000000000002", version: 1, status: "active", body_md: learned, source: "agent", created_at: "2026-10-29T12:00:00Z", created_by: "x" } : null,
    proposed: suggestion ? [suggestion] : [],
  },
  history: [],
});

const suggestionFor = (role) => ({
  document_id: `dddddddd-0000-4000-8000-${String(ROLE_KEYS.indexOf(role) + 1).padStart(12, "0")}`, version: 2, status: "proposed",
  body_md: "## What did better\n\n- Shorter ones.\n", settings_json: null, source: "agent",
  reason: `${knowledgeAgentName(role)} saw the shorter ones do better over 8 weeks (6 and 8 of each).`, evidence_json: null,
  created_at: "2026-11-02T12:00:00Z", created_by: knowledgeAgentName(role),
});

const view = (role, tab, data) => ui.render(ui.RoleKnowledgeView, {
  role, roleName: NAME[role], tab, data, loadError: null, error: null, said: null, busy: false,
  onRetry: noop, onSave: async () => true, onDecide: noop,
});
/** The Playbook tab as the page draws it: the panel, then the job description's steps. */
const playbookTab = (role, data) => view(role, "playbook", data) + ui.render(ui.RoleSteps, { job: job(role) });

test("the 12 roles: ARION 6, SPARK 2, OLIVER 3, ARGUS 1 (SE Marketing and Social Marketing are ARION, 10 Nov 2026)", () => {
  assert.deepEqual(ROLE_KEYS, [
    "arion.seo", "arion.social", "arion.blog", "arion.reviews", "arion.paid_social", "arion.sem",
    "spark.bulk", "spark.promotions",
    "oliver.outreach", "oliver.assistant", "oliver.scheduling", "argus.research",
  ]);
});

test("MUTATION guard (K1): every role with its row has the Playbook and Learnings panel, not only Blog Posts and Social Media", () => {
  for (const role of ROLE_KEYS) assert.equal(showsKnowledgePanel(role, true), true, role);
  // A role that reads its Playbook keeps it while its row is still loading (and Research, which has no row
  // on its page: it is the chat); any other role with no row shows none (31 Oct 2026: readsPlaybook).
  assert.equal(showsKnowledgePanel("arion.blog", false), true);
  assert.equal(showsKnowledgePanel("arion.social_posts", false), true);
  assert.equal(showsKnowledgePanel("spark.bulk", false), true);
  assert.equal(showsKnowledgePanel("argus.research", false), true);
  assert.equal(showsKnowledgePanel("oliver.scheduling", false), false);
  assert.equal(showsKnowledgePanel("arion.seo", false), false);
  // The page draws the panel on both tabs by it.
  assert.match(page, /const knowledgePanel = showsKnowledgePanel\(roleKey, !!job\);/);
  assert.match(page, /tab === "playbook"[^]*\{knowledgePanel && <RoleKnowledgePanel role=\{roleKey\} roleName=\{label\} tab="playbook"/);
  assert.match(page, /tab === "learnings"[^]*\{knowledgePanel && <RoleKnowledgePanel role=\{roleKey\} roleName=\{label\} tab="learnings"/);
  assert.match(page, /tab === "playbook"[^]*\{job \? <RoleSteps job=\{job\} \/>/);
  assert.match(page, /tab === "learnings"[^]*data-what-i-changed[^]*What it changed/);
});

test("Playbook tab, no written Playbook: every role that reads its Playbook offers Write one; every other role shows its job description's steps, never an empty page", () => {
  for (const role of ROLE_KEYS) {
    const html = playbookTab(role, answer());
    const agent = knowledgeAgentName(role);
    assert.match(html, /data-role-steps/, role);
    assert.match(html, new RegExp(`<li>${NAME[role]}: reads what came in</li>`), role);
    assert.match(html, /What I&#x27;m allowed to do[^]*Write a draft/, role);
    assert.match(html, /What I never do[^]*Send without your yes/, role);
    // 31 Oct 2026: every role whose agent reads its Playbook (lib/agentKnowledge.ts PLAYBOOK_READERS), so
    // "it follows the new version from its next piece of work" is true for each of them.
    if (readsPlaybook(role)) {
      assert.match(html, new RegExp(`${agent}’s Playbook for this job`), role);
      assert.match(html, /data-playbook-edit="true">Write one</, role);
      assert.match(html, /follows the new version from its next piece of work/, role);
    } else {
      assert.doesNotMatch(html, /data-playbook-active/, role);
      assert.doesNotMatch(html, /Write one|Nothing written yet/, role);
    }
    assert.doesNotMatch(html, /ARION/.test(agent) ? /SPARK|OLIVER/ : /ARION/, `${role}: only its own agent is named`);
  }
});

test("MUTATION guard (K2): Playbook tab, a written Playbook: every role shows it with Edit, by its own agent", () => {
  for (const role of ROLE_KEYS) {
    assert.equal(showsWrittenPlaybook(role, { body_md: "How it is done here." }), true, role);
    const html = playbookTab(role, answer({ written: `## How ${NAME[role]} is done here\n\nAsk before Friday.` }));
    const agent = knowledgeAgentName(role);
    assert.match(html, /data-playbook-active/, role);
    assert.match(html, new RegExp(`${agent}’s Playbook for this job`), role);
    assert.match(html, new RegExp(`How ${NAME[role]} is done here`), role);
    assert.match(html, /data-playbook-edit="true">Edit</, role);
    assert.match(html, /Version 2, edited by you/, role);
    // The job description's steps stay under it.
    assert.match(html, /data-role-steps/, role);
  }
  assert.equal(showsWrittenPlaybook("oliver.scheduling", { body_md: "   " }), false, "blank words are not a Playbook");
  assert.equal(showsWrittenPlaybook("oliver.scheduling", null), false);
  assert.equal(showsWrittenPlaybook("arion.blog", null), true);
  assert.equal(showsWrittenPlaybook("spark.bulk", null), true, "Bulk Marketing reads its Playbook (31 Oct 2026)");
});

test("Playbook tab: a suggested change to the Playbook shows on every role with Approve / Not now", () => {
  for (const role of ROLE_KEYS) {
    const html = view(role, "playbook", answer({ playbookSuggestion: suggestionFor(role) }));
    assert.match(html, new RegExp(`${knowledgeAgentName(role)} suggests a change to this playbook`), role);
    assert.match(html, />Approve</, role);
    assert.match(html, />Not now</, role);
  }
});

test("Learnings tab: every role shows what its own agent learned and a suggestion with Approve / Not now", () => {
  for (const role of ROLE_KEYS) {
    const agent = knowledgeAgentName(role);
    const html = view(role, "learnings", answer({ learned: "Shorter ones do better.", suggestion: suggestionFor(role) }));
    assert.match(html, new RegExp(`What ${agent} has learned`), role);
    assert.match(html, /Shorter ones do better\./, role);
    assert.match(html, new RegExp(`data-proposed-heading="true">${agent} found something<`), role);
    assert.match(html, new RegExp(`${agent} saw the shorter ones do better`), role);
    assert.match(html, /data-decide="approve"[^>]*>Approve</, role);
    assert.match(html, /data-decide="reject"[^>]*>Not now</, role);
    // Nothing learned yet: Blog and Social say how they learn, every other role says it plainly.
    const empty = view(role, "learnings", answer());
    assert.match(empty, new RegExp(learningsEmptyWords(role, agent).replace(/[.()]/g, "\\$&")), role);
    if (!hasKnowledge(role)) assert.doesNotMatch(empty, /posts did/, `${role}: no word about posts it does not make`);
  }
});

test("a SPARK day suggestion has its screen: Bulk Marketing's Learnings shows SPARK found something, Send day: Thursday, Approve", () => {
  const sparkDay = {
    document_id: "dddddddd-0000-4000-8000-0000000000aa", version: 3, status: "proposed",
    body_md: "## Days and times to try (2026-11-02)\n\n- Send day Thursday instead of Monday.\n",
    settings_json: JSON.stringify({ run_day: "thu" }), source: "agent",
    reason: "SPARK suggests Send day Thursday instead of Monday. Why: Thursday sends were opened 31% of the time (6 sends); Monday sends 18% (8 sends).",
    evidence_json: null, created_at: "2026-11-02T12:00:00Z", created_by: "SPARK",
  };
  assert.equal(showsKnowledgePanel("spark.bulk", true), true);
  const html = view("spark.bulk", "learnings", answer({ suggestion: sparkDay }));
  assert.match(html, /data-proposed-heading="true">SPARK found something</);
  assert.match(html, /SPARK suggests Send day Thursday instead of Monday/);
  assert.match(html, /Settings it would change[^]*<li>Send day: Thursday<\/li>/);
  assert.match(html, /data-decide="approve"[^>]*>Approve</);
  assert.match(html, /data-decide="reject"[^>]*>Not now</);
  assert.doesNotMatch(html, /ARION|Post day/);
});

test("Plan tab: Blog and Social plan the month; every other role says what starts its work in the banner's words", () => {
  assert.match(page, /tab === "plan"[^]*plannedRole \? \(\s*<ContentPlanPanel role=\{roleKey\}/);
  assert.match(page, /<p>\{planTabWords\(label, when, isChat\)\}<\/p>/);
  const words = Object.fromEntries(ROLE_KEYS.filter((r) => !hasKnowledge(r)).map((r) => {
    const live = ["arion.reviews", "spark.bulk", "oliver.outreach", "oliver.assistant", "oliver.scheduling"].includes(r);
    const j = job(r, live ? {} : { state: "planned" });
    if (r === "spark.bulk") j.vars = { run_day: "mon", run_time: "09:00" };
    return [r, planTabWords(NAME[r], whenItWrites(j, r), r === "argus.research")];
  }));
  assert.equal(words["arion.reviews"], "Reviews does not plan a month ahead. When a new Google review comes in, it writes the reply.");
  assert.equal(words["oliver.outreach"], "Customer Outreach does not plan a month ahead. When a quote or invoice is sent, it writes the follow-up; after a job, the review ask.");
  assert.equal(words["oliver.assistant"], "Virtual Assistant does not plan a month ahead. When a new inquiry comes in, it writes the reply.");
  assert.equal(words["oliver.scheduling"], "Scheduling does not plan a month ahead. When a job is made, it suggests who on your crew takes it.");
  assert.equal(words["spark.bulk"], "Bulk Marketing does not plan a month ahead. It writes every Monday at 9:00 AM.");
  for (const r of ["arion.seo", "arion.paid_social", "arion.sem", "spark.promotions"]) assert.equal(words[r], `${NAME[r]} does not plan a month ahead. Not built yet.`, r);
  assert.equal(words["argus.research"], `Research does not plan a month ahead. ${BANNER_WORDS.researchIsChat}`);
});
