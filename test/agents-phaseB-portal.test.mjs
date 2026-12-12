// test/agents-phaseB-portal.test.mjs - the Portal's part of platform agents
// phase B (scope SCOPE_PLATFORM_AGENTS_2026-10-15 sections 2.2, 2.3, 2.6, 2.7).
//
//   EXECUTED (pure): lib/roleCard.ts (What I changed: the rows, Undo only where
//   the server allows it, a lock that never drops another lock, the settings
//   that can be locked, this agent's flows on the engine, the role's flow) and
//   lib/askArgus.ts (the routing's free step, "Post it?" before any action,
//   the Research answer and its sources, refusals in their tone, the store,
//   this browser's copy, the entry points' context) and lib/usagePlan.ts
//   roleOfUsage (the meter's agent and role columns).
//   SOURCE-PINNED (React): the role card's Ask me first | Automatic, Open the
//   steps and What I changed; the agent page's Needs you and History reading
//   the engine; Ask ARGUS's page, its menu row, catalog row and route; the
//   three entry points; the floating button opening the chat.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (P1-P16 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";

import {
  ROLE_CHANGE_PATHS, toRoleChange, normalizeRoleChanges, canUndo, undoPathFor, changeByline, lockPatch, lockableVars,
  lockedVarsOf, roleFlowId, roleFlowSource, isAgentFlow, noFlowWords, settingList, showsRoleChanges,
} from "../src/lib/roleCard.ts";
import {
  ASK_ARGUS_KEY, ASK_ARGUS_ROUTE, ARGUS_AI_KEY, ARGUS_AI_ROUTE, ARGUS_AI_TITLE, ARGUS_AI_INTRO, ARGUS_AI_BUBBLE_LINE, ARGUS_AI_BUBBLE_LINE_DO, RESEARCH_PATH, CONTEXT_STATE_KEY, OUT_OF_CREDITS_WORDS, ENTRY_LABEL,
  routeLocally, actionCall, normalizeAnswer, researchFailure, researchBody, actionDoneWords,
  newChat, addMessage, moveChat, createProject, updateProject, deleteProject, pinThing, unpinThing, chatsIn, deleteChat, renameChat,
  readCache, writeCache, storageKey, toContext, contextFromState, contextQuestion, chatTitleFrom, EMPTY_STATE,
} from "../src/lib/askArgus.ts";
import { AI_PROJECTS_AND_CHAT } from "../src/lib/agentNav.ts";
import { roleOfUsage, usageByAgent } from "../src/lib/usagePlan.ts";
import { matchIntent } from "../src/components/argus/argusIntents.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
// The journey index reads the build's settings (import.meta.env), so the help
// search is a stand-in here with the same shape: one strong hit for "add a customer".
const searchSteps = (text) => (/add a customer/i.test(text)
  ? [{ journey: { productLabel: "OLIVER" }, step: { id: "oliver-add-customer", label: "Add a customer", explain: { title: "Adding a customer", body: "Open Customers and press New." }, doIt: [1] }, score: 20 }]
  : []);
const LOCAL = { matchIntent, searchSteps };

/* ── What I changed ─────────────────────────────────────────────────────── */

// platform-api lib/team/settings.js writes a role's own change as a 'vars'
// event, actor the agent's name, actor_kind 'agent', with the reason.
const learned = { event_id: 41, at: "2026-10-16T09:00:00Z", words: "ARION changed Post time from 06:00 to 09:00.", actor: "ARION", actor_kind: "agent", var: "run_time", reason: "Posts at 9 AM got twice the clicks.", undoable: true };
const byOwner = { event_id: 40, at: "2026-10-15T09:00:00Z", words: "Switched on by Dana Ruiz", actor: "Dana Ruiz", actor_kind: "owner" };

test("a role's change is read whatever the server calls its fields; the role's own change says so", () => {
  const c = toRoleChange(learned);
  assert.equal(c.id, "41");
  assert.equal(c.varKey, "run_time");
  assert.equal(c.byRole, true);
  assert.equal(c.reason, "Posts at 9 AM got twice the clicks.");
  assert.equal(changeByline(c), "Why: Posts at 9 AM got twice the clicks. I changed this myself.");
  assert.equal(changeByline(toRoleChange(byOwner)), "By Dana Ruiz.");
  assert.equal(toRoleChange({ at: "x" }), null, "a row with no words is not a change");
  const a = normalizeRoleChanges({ data: { changes: [learned, byOwner], locked_vars: ["run_day"], lockable: { run_time: { label: "Post time" } } } });
  assert.equal(a.changes.length, 2);
  assert.deepEqual(a.locked, ["run_day"]);
  assert.deepEqual(a.lockable, [{ key: "run_time", label: "Post time" }]);
  assert.deepEqual(normalizeRoleChanges([byOwner]).locked, null, "a bare list says nothing about locks");
});

test("Undo only where the server allows it, with an id, and never twice", () => {
  assert.equal(canUndo(toRoleChange(learned)), true);
  assert.equal(canUndo(toRoleChange(byOwner)), false, "the server did not offer an undo");
  assert.equal(canUndo(toRoleChange({ ...learned, event_id: undefined })), false, "no id, no button");
  assert.equal(canUndo(toRoleChange({ ...learned, undone_at: "2026-10-16T10:00:00Z" })), false, "already undone");
  assert.equal(canUndo(toRoleChange({ ...byOwner, undo: { allowed: true } })), true, "undo: { allowed } counts");
  assert.equal(undoPathFor("arion.social", toRoleChange(learned)), "/me/team/arion.social/changes/41/undo");
  assert.equal(undoPathFor("arion.social", toRoleChange({ ...learned, undo_path: "/me/team/arion.social/changes/41/undo?x=1" })), "/me/team/arion.social/changes/41/undo?x=1");
  assert.equal(undoPathFor("arion.social", toRoleChange({ ...learned, undo_path: "https://elsewhere.example/undo" })), "/me/team/arion.social/changes/41/undo", "never an address off the platform");
  assert.equal(ROLE_CHANGE_PATHS.list("arion.social_posts"), "/me/team/arion.social/changes", "an old job key asks by its role");
});

test("a lock sends the whole list, so unlocking one setting never unlocks another", () => {
  assert.deepEqual(lockPatch(["run_day"], "run_time", true), { locked_vars: ["run_day", "run_time"] });
  assert.deepEqual(lockPatch(["run_day", "run_time"], "run_time", false), { locked_vars: ["run_day"] });
  assert.deepEqual(lockPatch(["run_day"], "run_day", true), { locked_vars: ["run_day"] }, "twice is once");
  assert.deepEqual(lockedVarsOf({ locked_vars: ["a"] }, { locked: ["b"] }), ["a"], "the role's own answer first");
  assert.deepEqual(lockedVarsOf({}, { locked: ["b"] }), ["b"]);
  assert.deepEqual(lockedVarsOf(null, null), []);
});

test("the settings that can be locked: the role's own, then the ones it learns, each once", () => {
  const job = { var_defs: { posts_per_week: { label: "Posts a week", type: "int" } }, learnable: [{ var: "run_time", label: "Post time" }, "posts_per_week"] };
  assert.deepEqual(lockableVars(job, { lockable: [{ key: "tone_facebook", label: "Tone on Facebook" }] }), [
    { key: "posts_per_week", label: "Posts a week" },
    { key: "run_time", label: "Post time" },
    { key: "tone_facebook", label: "Tone on Facebook" },
  ]);
  assert.deepEqual(settingList(["a", "", null]), [{ key: "a", label: "a" }]);
});

test("a role switched where it lives (OLIVER's Customer Outreach) carries What I changed, and its lock is offered from the view's learnable list", () => {
  assert.equal(showsRoleChanges("switch"), true);
  assert.equal(showsRoleChanges("door"), true, "fix round 3: the platform takes locked_vars for a door role");
  assert.equal(showsRoleChanges("none"), false, "a role with no switch changes nothing about itself");
  // The view of Customer Outreach (platform-api lib/team/view.js learnable), no description pinned.
  const outreach = { var_defs: {}, learnable: [{ key: "quote_followup_days", label: "Days before a quote follow-up", home: "OLIVER" }, { key: "tone_email", label: "Tone of follow-ups", home: null }] };
  assert.deepEqual(lockableVars(outreach, null), [
    { key: "quote_followup_days", label: "Days before a quote follow-up" },
    { key: "tone_email", label: "Tone of follow-ups" },
  ]);
  assert.deepEqual(lockPatch([], "quote_followup_days", true), { locked_vars: ["quote_followup_days"] }, "the body the door role's PUT takes");
});

test("this agent's flows: ARION's weekly flow is ARION's, never ARGUS's; a journey is nobody's", () => {
  assert.equal(isAgentFlow(["arion", "agent"], "arion"), true, "phase B: product + agent");
  assert.equal(isAgentFlow(["arion", "argus"], "arion"), true, "phase 3's weekly flow");
  assert.equal(isAgentFlow(["arion", "argus"], "argus"), false);
  assert.equal(isAgentFlow(["arion", "agent", "argus"], "argus"), false, "ARION's flow that also says argus is still ARION's");
  assert.equal(isAgentFlow(["spark"], "spark"), false, "a SPARK journey is not the agent's");
  assert.equal(isAgentFlow(["argus", "agent"], "argus"), true);
  assert.equal(isAgentFlow(["oliver", "agent"], "arion"), false);
  assert.equal(isAgentFlow(null, "arion"), false);
  assert.equal(roleFlowSource("arion.social_posts"), "setting:role:arion.social", "platform-api roleFlowSource, by the role an old job key is now");
  assert.equal(roleFlowId({ flow: { flow_id: "abc" } }), "abc");
  assert.equal(roleFlowId({ weekly_flow: { flow_id: "w1" } }), "w1");
  assert.equal(roleFlowId({}), null);
  assert.match(noFlowWords({ enabled: false }), /Switch it on first/);
});

/* ── Ask ARGUS: the routing's free step ─────────────────────────────────── */

test("a yes or a no is a command only while a Post it? waits", () => {
  assert.deepEqual(routeLocally("post it", true, LOCAL), { kind: "confirm" });
  assert.deepEqual(routeLocally("Yes, post it!", true, LOCAL), { kind: "confirm" });
  assert.deepEqual(routeLocally("no", true, LOCAL), { kind: "decline" });
  assert.notEqual(routeLocally("post it", false, LOCAL).kind, "confirm", "nothing waits, so nothing is confirmed");
  assert.notEqual(routeLocally("yes", false, LOCAL).kind, "confirm");
});

test("our own answers first: I'm stuck, a short hello, a how-to the help answers; work goes to Research", () => {
  assert.deepEqual(routeLocally("I'm stuck", false, LOCAL), { kind: "ticket" });
  assert.equal(routeLocally("hi", false, LOCAL).kind, "answer");
  const how = routeLocally("how do I add a customer", false, LOCAL);
  assert.equal(how.kind, "answer", "a how-to the help knows costs nothing");
  assert.equal(routeLocally("write a social post about our spring clean-ups", false, LOCAL).kind, "research", "a request for work is never a help article");
  assert.equal(routeLocally("add a customer named Dana Ruiz from today's call", false, LOCAL).kind, "research", "even when the help knows the words, work is work");
  assert.equal(routeLocally("hey write me a blog post about gutters and roofs this fall", false, LOCAL).kind, "research", "a greeting inside a request is not smalltalk");
  assert.equal(routeLocally("how many jobs did we finish last month compared to september", false, LOCAL).kind, "research");
});

/* ── Post it? ───────────────────────────────────────────────────────────── */

const action = { id: "a1", path: null, body: null, done: false };

test("THE GUARD: nothing is posted or sent without the person's yes", () => {
  assert.equal(actionCall(action, false), null);
  assert.equal(actionCall({ ...action, done: true }, true), null, "an Automatic role already did it: nothing more is sent");
  assert.deepEqual(actionCall(action, true, { question: "q", projectId: "p" }), { path: RESEARCH_PATH, body: { confirm_action_id: "a1", question: "q", project_id: "p" } });
  assert.deepEqual(actionCall({ ...action, path: "/api/v1/social/posts/9/publish", body: { when: "now" } }, true), { path: "/api/v1/social/posts/9/publish", body: { when: "now", confirm: true, action_id: "a1" } });
});

test("an action's address is used only when it is a LUMEN /api/v1 path", () => {
  const a = normalizeAnswer({ answer: "Here is the post.", proposed_action: { id: "x", label: "Post it", words: "Post this to Facebook", path: "https://evil.example/go" } });
  assert.equal(a.action.path, null);
  assert.equal(a.action.ask, "Post it?");
  const b = normalizeAnswer({ answer: "Sent.", action: { id: "y", words: "Sent the campaign", status: "sent" } });
  assert.equal(b.action.done, true);
});

/* ── the Research answer ────────────────────────────────────────────────── */

test("the answer with its sources; a source is a web page, a page of yours, or a name, never a script", () => {
  const a = normalizeAnswer({ data: {
    answer: "Gutter guards cost about $7 a foot.", agent: "ARGUS", role_name: "Research", credits: 3,
    sources: [{ title: "Home guide", url: "https://example.com/guide" }, { title: "Your March report", route: "/app/services/argus_trends", kind: "data" }, { title: "x", url: "javascript:alert(1)" }, "https://example.org/a"],
    links: [{ label: "The draft post", to: "/app/services/my_brand_calendar" }, { label: "bad", to: "javascript:alert(1)" }],
  } });
  assert.equal(a.text, "Gutter guards cost about $7 a foot.");
  assert.equal(a.by, "ARGUS, Research");
  assert.equal(a.credits, 3);
  assert.deepEqual(a.sources.map((s) => [s.kind, s.url, s.route]), [
    ["web", "https://example.com/guide", null],
    ["yours", null, "/app/services/argus_trends"],
    ["yours", null, null],
    ["web", "https://example.org/a", null],
  ]);
  assert.deepEqual(a.links, [{ label: "The draft post", to: "/app/services/my_brand_calendar" }]);
  assert.equal(normalizeAnswer({}), null);
  assert.equal(normalizeAnswer({ answer: "a", web: { enabled: false, reason: "Web search is not switched on yet." } }).note, "Web search is not switched on yet.");
  assert.equal(normalizeAnswer({ held: true, message: "Out of credits. Add credits under Settings -> Usage plan." }).held, "Out of credits. Add credits under Settings -> Usage plan.");
});

test("LUMEN's Research answer, as services/argus/research.js sends it: labels, kinds, the web note, ARGUS's Research", () => {
  const a = normalizeAnswer({ data: {
    answer: "You published 4 posts this month [1]. Gutter guards run about $7 a foot [2].",
    sources: [{ id: 1, kind: "business", label: "Your posts (ARION)", tool: "read_posts", step_key: "arion.ask_web_writer" }, { id: 2, kind: "web", label: "Home guide", url: "https://example.com/g" }, { id: 3, kind: "platform", label: "What your workflows can do" }],
    tier: "model", tools: ["read_posts", "web_search"], web: { used: true, provider: "brave", note: null }, credits: 4, project_id: null,
  } });
  assert.deepEqual(a.sources.map((s) => [s.title, s.kind]), [["Your posts (ARION)", "yours"], ["Home guide", "web"], ["What your workflows can do", "yours"]], "numbered as cited");
  assert.equal(a.by, "ARGUS, Research");
  assert.equal(a.credits, 4);
  assert.equal(normalizeAnswer({ data: { answer: "x", tier: "own", web: { used: false, note: "Web search is not switched on yet, so this answer uses your business's own data only." } } }).note, "Web search is not switched on yet, so this answer uses your business's own data only.");
  assert.deepEqual(researchFailure(new Error('SPARK API 403: {"error":{"code":"agent_not_switched_on","message":"ARGUS is not switched on for this business.","status":403}}')), { words: "ARGUS is not switched on for this business. Switch it on under Settings -> AI and agent usage. A platform's Business plan includes its own agent.", tone: "warn" });
  assert.deepEqual(researchFailure(new Error('SPARK API 402: {"error":{"code":"out_of_credits","message":"Out of credits. Add credits under Settings -> Usage plan.","status":402}}')), { words: OUT_OF_CREDITS_WORDS, tone: "warn" });
});

test("out of credits and a plan that can't be confirmed are held, in the warn tone; a fault never shows its body", () => {
  assert.deepEqual(researchFailure(new Error('SPARK API 402: {"error":"out_of_credits"}')), { words: OUT_OF_CREDITS_WORDS, tone: "warn" });
  assert.deepEqual(researchFailure(new Error('SPARK API 503: {"message":"We could not confirm your plan just now, so nothing was spent."}')), { words: "We could not confirm your plan just now, so nothing was spent.", tone: "warn" });
  const f = researchFailure(new Error('SPARK API 500: {"error":"TypeError: x is undefined at research.js:41"}'));
  assert.equal(f.tone, "bad");
  assert.doesNotMatch(f.words, /TypeError|research\.js/);
  assert.equal(researchFailure(new Error("SPARK API 404: Not Found")).tone, "warn");
  assert.deepEqual(researchFailure({ type: "tier_gate", needs: "ARGUS Pro", message: undefined }), { words: "Research needs ARGUS Pro.", tone: "warn" }, "the SPARK client's plan refusal");
});

test("a question carries its project's instructions and pins, the thing the chat is about, and the last turns", () => {
  let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T00:00:00Z", context: { kind: "post", id: "p9", title: "Spring", text: "Book now" } });
  s = createProject(s, { id: "pr1", now: "n", name: "Spring promotion", instructions: "10% off until April 30." });
  s = pinThing(s, "pr1", { kind: "post", id: "p9", title: "Spring", route: null });
  s = moveChat(s, "c1", "pr1");
  s = addMessage(s, "c1", { id: "m1", at: "t1", from: "you", text: "How is it doing?" });
  s = addMessage(s, "c1", { id: "m2", at: "t2", from: "argus", text: "Out of credits.", tone: "warn" });
  const body = researchBody("  Make it shorter ", s.chats[0], s.projects[0]);
  assert.equal(body.question, "Make it shorter");
  assert.equal(body.project_id, "pr1");
  assert.deepEqual(body.project, { name: "Spring promotion", instructions: "10% off until April 30.", pinned: [{ kind: "post", id: "p9", title: "Spring" }] });
  assert.deepEqual(body.context, { kind: "post", id: "p9", title: "Spring", text: "Book now" });
  assert.deepEqual(body.turns, [{ from: "you", text: "How is it doing?" }], "a held line is not part of the conversation (phase C round 2: turns as { from, text })");
  assert.deepEqual(researchBody("q", null, null), { question: "q" });
});

test("what a yes did: the server's words, or held when it was held", () => {
  // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the answer also carries contentPlan (null when the action made no month plan; askArgus.ts contentPlanOf), so the expected object names it.
  assert.deepEqual(actionDoneWords({ answer: "Posted to Facebook.", links: [{ label: "The post", to: "/app/services/my_brand_calendar" }] }, { words: "w" }), { ok: true, words: "Posted to Facebook.", contentPlan: null, links: [{ label: "The post", to: "/app/services/my_brand_calendar" }] });
  assert.equal(actionDoneWords({ held: true, message: "Out of credits." }, { words: "w" }).ok, false);
  assert.equal(actionDoneWords(null, { words: "Post this" }).words, "Done: Post this");
});

/* ── chats and projects ─────────────────────────────────────────────────── */

test("projects are made by the person; a chat moves only into one that exists; deleting a project keeps its chats", () => {
  let s = newChat(EMPTY_STATE, { id: "c1", now: "2026-10-16T00:00:00Z" });
  assert.equal(createProject(s, { id: "x", now: "n", name: "   " }), s, "a blank name makes nothing");
  assert.equal(moveChat(s, "c1", "nope"), s, "no such project");
  s = createProject(s, { id: "p1", now: "n", name: "Admin" });
  s = moveChat(s, "c1", "p1");
  assert.equal(chatsIn(s, "p1").length, 1);
  assert.equal(chatsIn(s, null).length, 0);
  s = updateProject(s, "p1", { name: "  ", instructions: " Be brief " });
  assert.equal(s.projects[0].name, "Admin", "a blank rename keeps the name");
  assert.equal(s.projects[0].instructions, "Be brief");
  s = pinThing(s, "p1", { kind: "link", id: "/x", title: "X", route: "/x" });
  s = pinThing(s, "p1", { kind: "link", id: "/x", title: "X", route: "/x" });
  assert.equal(s.projects[0].pinned.length, 1, "the same thing twice is one pin");
  s = unpinThing(s, "p1", "link", "/x");
  assert.equal(s.projects[0].pinned.length, 0);
  s = deleteProject(s, "p1");
  assert.equal(s.projects.length, 0);
  assert.equal(chatsIn(s, null).length, 1, "the chat stays, under Chats");
  s = renameChat(s, "c1", "  Taxes ");
  assert.equal(s.chats[0].title, "Taxes");
  assert.equal(deleteChat(s, "c1").chats.length, 0);
});

test("a chat is named by what it is about, else its first question", () => {
  let s = newChat(EMPTY_STATE, { id: "c1", now: "n" });
  s = addMessage(s, "c1", { id: "m", at: "t", from: "you", text: "What should I post this week for the spring rush and the new crew?" });
  // 9 Nov 2026: short and cut at a word boundary (never half a word).
  assert.equal(s.chats[0].title, "What should I post this week for the spring…");
  assert.equal(chatTitleFrom({ kind: "inquiry", id: "1", title: "Dana Ruiz" }), "Reply to Dana Ruiz");
});

test("this browser's copy: per business, and anything unreadable is an empty start, never a broken page", () => {
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const s = newChat(EMPTY_STATE, { id: "c1", now: "n" });
  const flags = { imported: false, pending: true };
  const empty = { state: { chats: [], projects: [] }, imported: false, pending: false };
  assert.equal(writeCache(store, "biz-1", s, flags), true);
  assert.equal(readCache(store, "biz-1").state.chats[0].id, "c1");
  assert.equal(readCache(store, "biz-1").pending, true);
  assert.deepEqual(readCache(store, "biz-2"), empty, "another business sees none of it");
  mem.set(storageKey("biz-3"), "{not json");
  assert.deepEqual(readCache(store, "biz-3"), empty);
  const throwing = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
  assert.deepEqual(readCache(throwing, "biz-1"), empty);
  assert.equal(writeCache(throwing, "biz-1", s, flags), false);
  assert.deepEqual(readCache(null, "biz-1"), empty);
});

/* ── entry points ───────────────────────────────────────────────────────── */

test("a page's thing is checked and cut; its address must be one of ours", () => {
  assert.equal(toContext({ kind: "post", id: "1" }), null, "no title");
  assert.equal(toContext({ kind: "tweet", id: "1", title: "t" }), null);
  const c = toContext({ kind: "inquiry", id: "s1", title: "Dana", text: "x".repeat(5000), route: "https://evil.example" });
  assert.equal(c.text.length, 4000);
  assert.equal(c.route, null);
  assert.deepEqual(contextFromState({ [CONTEXT_STATE_KEY]: { kind: "report", id: "r", title: "Traffic" } }), { kind: "report", id: "r", title: "Traffic", text: null, route: null });
  assert.equal(contextFromState(null), null);
  assert.deepEqual(ENTRY_LABEL, { post: "Ask about this post", report: "Ask about this month", inquiry: "Draft a reply" });
  assert.match(contextQuestion({ kind: "inquiry" }), /Don't send anything until I say so\./);
});

/* ── the meter: credits by agent and role ───────────────────────────────── */

test("the ledger's agent and role columns place a row before the kind of work does; Research has its role", () => {
  assert.equal(roleOfUsage({ action_type: "arion.content_draft", role_key: "arion.social" }), "arion.social");
  assert.equal(roleOfUsage({ action_type: "arion.content_draft", role_key: "made.up" }), "arion.blog", "an unknown role falls back to the kind of work");
  assert.equal(roleOfUsage({ action_type: "x.y", agent_key: "spark" }), "agent:spark");
  assert.equal(roleOfUsage({ action_type: "argus.research_classify" }), "argus.research");
  assert.equal(roleOfUsage({ action_type: "argus.researcher" }), undefined);
  const sum = usageByAgent([{ action_type: "argus.research", credits_spent: 4 }, { action_type: "x", credits_spent: 2, agent_key: "arion", role_key: "arion.reviews" }]);
  assert.deepEqual(sum.agents.map((a) => [a.agent, a.roles.map((r) => r.key)]), [["arion", ["arion.reviews"]], ["argus", ["argus.research"]]]);
});

/* ── SOURCE-PINNED: the role card ───────────────────────────────────────── */

const jobRow = read("src/components/argus/team/JobRow.tsx");
const roleChanges = read("src/components/argus/team/RoleChanges.tsx");
const agentPage = read("src/pages/argus/ArgusAgentPage.tsx");
const activity = read("src/components/flows/FlowsActivity.tsx");
const chatPage = read("src/pages/argus/AskArgusPage.tsx");
const launcher = read("src/components/argus/ArgusChatbot.tsx");
const panel = read("src/components/argus/AskArgusPanel.tsx");
const door = read("src/components/argus/AskArgusButton.tsx");

test("the card: Ask me first | Automatic, Automatic blocked with 'Needs the Business plan' when the plan says no", () => {
  assert.match(jobRow, /const blocked = m\.value === "automatic" && !!st\.automaticLine;/);
  assert.match(jobRow, /disabled=\{busy \|\| blocked\}/);
  assert.match(jobRow, /return line\.words === AUTOMATIC_NEEDS_BUSINESS_WORDS \? NEEDS_BUSINESS_WORDS : line\.words;/);
  assert.match(read("src/lib/team.ts"), /export const NEEDS_BUSINESS_WORDS = "Needs the Business plan";/);
  assert.match(jobRow, /const st = jobRowState\(job, planAutomaticFor\(payload\?\.agents, job\.job_key\)\);/, "the plan answer decides it");
});

test("the role page opens its flow in the one builder (Settings) and carries What it changed (Learnings)", () => {
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): the card is the role's page; Open the steps is in its Settings tab.
  assert.match(agentPage, /\{offersSteps\(job\) && \(\s*<button type="button" onClick=\{\(\) => void openSteps\(\)\}[\s\S]*?Open the steps/);
  assert.match(agentPage, /showsRoleChanges\(st\?\.control \|\| "none"\) && \([\s\S]*?<RoleChanges job=\{job\} onChanged=\{replaceJob\} onNotice=\{setNotice\} \/>/);
  assert.match(agentPage, /let id = flowId \|\| roleFlowId\(job\);/);
  assert.match(agentPage, /id = \(await flowsRef\.current\.settingFlow\(roleFlowSource\(job\.job_key\)\)\)\.flow\?\.flow_id \|\| null;/);
  assert.match(agentPage, /<FlowBuilderModal open flowId=\{flowId\}/);
});

test("What I changed: Undo only through canUndo; a lock through lockPatch on the one writer", () => {
  assert.match(roleChanges, /\{canUndo\(c\) && \(/);
  assert.match(roleChanges, /const next = await team\.putJob\(job\.job_key, lockPatch\(locked, varKey, lock\)\);/);
  assert.match(roleChanges, /const next = await team\.undo\(path\);/);
  assert.match(roleChanges, /setRefusal\(teamRefusal\(err\)\);/, "a refusal in rose, in the panel");
  assert.match(read("src/lib/platformApi.ts"), /if \(!\(err instanceof PlatformApiError\) \|\| err\.status !== 404\) throw err;/, "only a missing route falls back to the old path");
});

test("Needs you and History on a role's page read the engine, this role's own flow only", () => {
  assert.match(agentPage, /const onlyMine = useCallback\(\(tags: string\[\], id\?: string\) => isAgentFlow\(tags, agent\) && !!flowId && id === flowId, \[agent, flowId\]\);/);
  assert.match(agentPage, /<FlowsNeedsYou only=\{onlyMine\}/);
  assert.match(agentPage, /<FlowsHistory only=\{onlyMine\}/);
  assert.equal((activity.match(/\(await flows\.list\(null\)\)\.filter\(\(f\) => !only \|\| only\(f\.tags, f\.flow_id\)\)/g) || []).length, 2, "both lists filter");
});

/* ── SOURCE-PINNED: Ask ARGUS ───────────────────────────────────────────── */

test("Ask IDA's full page is the old ARGUS AI page (11 Nov 2026, approved Ask IDA mockup): its own rail entry, same key and route, help copy", () => {
  assert.equal(ARGUS_AI_KEY, "argus_chat", "the catalog key is unchanged");
  assert.equal(ARGUS_AI_ROUTE, "/app/services/argus_chat", "so every old link lands on it");
  assert.equal(ASK_ARGUS_KEY, ARGUS_AI_KEY, "the old names point at the same page");
  assert.equal(ASK_ARGUS_ROUTE, ARGUS_AI_ROUTE);
  assert.equal(ARGUS_AI_TITLE, "Ask IDA's full page");
  assert.equal(ARGUS_AI_INTRO, "Your AI assistant. Uses your AI usage.");
  assert.equal(ARGUS_AI_BUBBLE_LINE, "For quick how-do-I questions, use the Ask IDA bubble, which is free (IDA Basic).");
  // The chat is no menu row: Ask IDA is its own entry at the top of the left rail (components/IconRail.tsx "ida").
  assert.equal(read("src/components/SubNav.tsx").includes('key: "argus_chat"'), false, "no menu row: the rail entry is its one home");
  assert.doesNotMatch(read("src/components/SubNav.tsx"), /label: "Ask (ARGUS|IDA)"/, "Ask IDA is the bubble and the rail entry, never a menu row");
  assert.match(read("src/components/IconRail.tsx"), /\{ key: "ida", label: "Ask IDA", tagline: "IDA", icon: PRODUCT_ICONS\.ida \}/);
  assert.match(read("src/config/serviceCatalog.ts"), /\{ key: 'argus_chat', displayName: 'Ask IDA', section: 'ARGUS', route: '\/app\/services\/argus_chat'/);
  assert.match(read("src/pages/ServiceRouter.tsx"), /if \(service\.key === ARGUS_AI_KEY\) \{[\s\S]*?<AskArgusPage \/>/);
  assert.match(chatPage, /<div className="px-3 pb-4 md:px-5" data-ask-ida-full-page>\s*<h1 className="sr-only">\{ASK_IDA_TITLE\}<\/h1>/, "the full width, titled Ask IDA");
  assert.doesNotMatch(chatPage, /<h1[^>]*>\{ARGUS_AI_TITLE\}<\/h1>/, "the heading never says ARGUS AI");
  assert.equal(AI_PROJECTS_AND_CHAT, "AI Projects and Chat", "the old section name, kept for old words only");
  assert.equal(ARGUS_AI_BUBBLE_LINE_DO, "IDA Basic answers questions for free; IDA Advanced does work for you when you allow it.");
  assert.match(read("src/journeys/askIdaJourney.ts"), /id: "askida\.page"/);
  assert.match(read("src/lib/productAccess.ts"), /'argus_chat', 'argus_agents',/);
  const fixture = JSON.parse(read("test/fixtures/feature-keys.json"));
  assert.ok(fixture.keys.includes("argus_chat"), "a catalog key (platform-api seed)");
});

test("the page routes cheapest first, and a yes is the only way an action is sent", () => {
  // 21 Oct 2026: the help index and the business's workflow names ride in the local deps (lib/askArgus.ts helpRoute).
  // 18 Nov 2026 (D-SBP-STARTER-ROUTED-TO-BASIC, feat/sbp-1125 5eed7f69): a manager's or the Business Manager's starter
  // always goes to IDA's AI; everything else still routes locally first.
  assert.match(chatPage, /const route = !pending && isAiStarter\(text, MANAGERS\.map\(\(m\) => m\.starter\)\) \? \(\{ kind: "research" \} as const\) : routeLocally\(text, !!pending, localDeps\);/);
  assert.match(chatPage, /const call = actionCall\(m\.action, true, \{ question, projectId \}\);\s*if \(!call\) return;/);
  assert.match(chatPage, /if \(!m\.action \|\| m\.action\.state !== "asking"\) return;/, "only a waiting action can be confirmed");
  assert.match(chatPage, /await spark\.post<unknown>\(RESEARCH_PATH, researchBody\(text, current, proj\)\)/);
  // 21 Oct 2026 (the usage model): the third is the person's thumbs on a model's answer, sent only to its logged call.
  assert.equal((stripComments(chatPage).match(/spark\.post</g) || []).length, 3, "three calls: Research, the yes, and the thumbs");
  assert.match(chatPage, /const path = ratingPath\(m\.callId\);\s*if \(!path\) return;/, "the thumbs go only to a logged call");
  assert.match(chatPage, /else if \(answer\.held\) say\(chatId, \{ text: answer\.held, tone: "warn" \}\);/);
  assert.match(chatPage, /<Link to=\{USAGE_PLAN_ROUTE\}/, "the meter links to the usage plan");
  // 20 Nov 2026 (Brandon: "we don't have to show the model and the what this chat used. It just uses IDA and they get the
  // model they pay for."): the chat no longer lists usage by agent and role; Settings > AI and agent usage does. Only the
  // used-up notice stays under the box, with its link to the usage plan (the line above).
  assert.doesNotMatch(chatPage, /usageByAgent\(usage\)/, "no usage by agent and role in the chat");
  assert.match(chatPage, /const out = usageFullWords\(balance\);/, "the used-up notice stays");
  assert.match(chatPage, /target="_blank" rel="noopener noreferrer"/, "a web source opens in a new tab");
});

test("an entry point carries its thing in the router's state, never in the address", () => {
  assert.match(door, /navigate\(ARGUS_AI_ROUTE, \{ state: \{ \[CONTEXT_STATE_KEY\]: ctx \} \}\)/);
  assert.doesNotMatch(stripComments(door), /\?(about|context|text|id)=/);
  assert.match(door, /return useInRouterContext\(\) \? <Door \{\.\.\.props\} \/> : null;/, "a report drawn outside the app has no button");
  assert.match(door, /data-app-chrome/, "a printed page never carries it");
  assert.match(chatPage, /navigate\(location\.pathname, \{ replace: true, state: null \}\);/, "the thing is used once; a reload makes no second chat");
  assert.match(read("src/pages/myBrand/SocialCalendarPage.tsx"), /<AskArgusButton context=\{\{ kind: "post", id: post\.id,/);
  assert.match(read("src/components/insights/DeepReportView.tsx"), /<AskArgusButton context=\{\{ kind: "report", id: report\.id,/);
  assert.match(read("src/arion/pages/website/WebsiteInquiries.tsx"), /<AskArgusButton context=\{\{ kind: 'inquiry', id: r\.id,/);
});

test("ARGUS's Research role works in Ask IDA: its page's banner opens it, the Overview says so", () => {
  assert.match(agentPage, /const isChat = roleKey === "argus\.research";/);
  assert.match(agentPage, /isChat=\{isChat\}\s+chatRoute=\{chatViewRoute\("chats"\)\}/);
  assert.match(read("src/components/argus/team/RoleBanner.tsx"), /<Link to=\{p\.chatRoute \|\| "\/app\/services\/argus_chat\?view=chats"\}[\s\S]*?\{BANNER_WORDS\.openChat\}/);
  assert.match(read("src/pages/ida/IdaSettingsPage.tsx"), /c\.key === CHAT_ROLE_KEY \? IN_ASK_IDA_WORDS/);
  assert.match(read("src/lib/idaSettings.ts"), /export const IN_ASK_IDA_WORDS = "In Ask IDA";/);
});

test("the bubble IS Ask IDA: it opens the bigger panel (or the small chat by the person's switch) in place, lazy-loaded, out of a builder's way; only Open full chat navigates", () => {
  const code = stripComments(launcher);
  // v2 (16 Nov 2026, question 1): one press opens the bigger panel; the small chat only by askIda.smallChatFirst.
  assert.match(code, /onClick=\{\(\) => \{ setOpened\(true\); chatSize\.set\(size === "closed" \? opens : "closed"\); \}\}/);
  assert.match(code, /const opens = bubbleOpens\(smallChatFirst === true\);/);
  assert.match(code, /const AskArgusPanel = lazy\(\(\) => import\("\.\/AskArgusPanel"\)\);/);
  assert.match(code, /<AskArgusPanel size=\{size\} onSize=\{\(s\) => chatSize\.set\(s\)\} onFullPage=\{fullPage\} newChatAsk=\{newChatAsk\} needs=\{needs\} \/>/);
  assert.match(code, /if \(builderOpen\) return null;/);
  // Full page (the approved mockup's button) is the one navigate: the chat page, the same chat open.
  assert.equal((code.match(/navigate\(/g) || []).length, 1, "one navigate: Full page");
  assert.match(code, /const fullPage = \(view: FullView = "chats"\) => \{ chatSize\.set\("closed"\); navigate\(`\$\{ASK_IDA_ROUTE\}\?view=\$\{view\}`\); \};/);
  for (const gone of ["ARGUS_AI_ROUTE", "ASK_ARGUS_ROUTE", "mailto:"]) {
    assert.equal(code.includes(gone), false, `${gone} is not in the bubble`);
  }
  const p = stripComments(panel);
  assert.match(p, /data-app-chrome/, "a printed statement never carries the panel");
  // 16 Nov 2026: with the conversation so far (IDA Basic follows "disconnect it") and the business's name.
  assert.match(p, /const route = routeBubble\(text, pathname, \{ \.\.\.free\.localDeps, turns, business: free\.business, idaBasicOnly, meaning: semanticMap\(near\) \}\);\s*assertFree\(route\);/);
  assert.match(p, /newChat\(s, \{ id, now: nowIso\(\), via: "bubble", projectId: draftProject \}\)/, "its chats are marked as started in the bubble (in the project it was started from)");
  // 9 Nov 2026: one session with AI Projects and Chat (lib/askArgusSession.ts), loaded from the server first.
  assert.match(p, /const \{ session, snap \} = useAskArgusChats\(businessId\);/, "on the server, the same copy as AI Projects and Chat's");
  assert.match(stripComments(read("src/lib/askArgusSession.ts")), /void firstLoad\(api, opts\.cache\)\.then/);
  assert.equal(stripComments(read("src/components/argus/TicketForm.tsx")).includes("mailto:"), false, "no hardcoded address to fall back to");
});

test("plain words: no 'tenant' on these screens, and no color outside productTheme", () => {
  for (const rel of ["src/pages/argus/AskArgusPage.tsx", "src/components/argus/AskArgusButton.tsx", "src/components/argus/TicketForm.tsx", "src/components/argus/team/RoleChanges.tsx", "src/components/argus/ArgusChatbot.tsx", "src/components/argus/AskArgusPanel.tsx", "src/components/argus/HelpAnswerParts.tsx", "src/lib/askArgusBubble.ts", "src/lib/askArgus.ts", "src/lib/roleCard.ts"]) {
    const src = read(rel);
    for (const w of screenWords(src)) assert.doesNotMatch(w, /\btenant\b/i, `${rel}: "${w}"`);
    assert.doesNotMatch(stripComments(src), /#[0-9A-Fa-f]{6}\b/, `${rel} names a color itself`);
  }
});
