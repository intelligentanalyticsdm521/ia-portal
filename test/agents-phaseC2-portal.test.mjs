// test/agents-phaseC2-portal.test.mjs - the Portal's part of platform agents
// phase C round 2 (D-CHAT-NO-CONTEXT, D-CHAT-NO-WORK; register 2026-10-16 09:27Z).
//
//   EXECUTED (pure, stubbed server): lib/askArgus.ts researchBody's turns;
//   normalizeAnswer's draft for a work answer; pruneToFit and the save that
//   makes room before the server's cap; offersProject / answerProjectOffer.
//   DRAWN (react-dom/server, bundled with esbuild): components/argus/
//   AskArgusDraft.tsx DraftAnswer (the draft, the one button with the
//   product's door, the link, the product's words after the yes) and
//   ProjectOffer.
//   SOURCE-PINNED (the page): Ask ARGUS draws the draft card, keeps the draft
//   on the answer, shows the room-made line once, and offers the project.
//
// (S2, verdict 2026-10-16): LUMEN's real work answer, copied from chatWork.js handOff()/confirm(),
// end to end through normalizeAnswer -> toDraft -> DraftAnswer's props.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (R1-R13 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  researchBody, normalizeAnswer, actionCall, actionDoneWords, RESEARCH_PATH, TURNS_SENT, TURN_TEXT_MAX,
  pruneToFit, docSize, saveWithMerge, createChatSaver, chatCache, PRUNE_AT, CHATS_SERVER_CAP, PRUNED_WORDS,
  offersProject, answerProjectOffer, projectNameFor, PROJECT_OFFER_AFTER, PROJECT_OFFER_WORDS, mergeStates,
  newChat, addMessage, createProject, moveChat, EMPTY_STATE,
} from "../src/lib/askArgus.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/argus/AskArgusPage.tsx");

/* -- the draw: DraftAnswer and ProjectOffer through react-dom/server ------------------ */

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { DraftAnswer, ProjectOffer } from "./src/components/argus/AskArgusDraft.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const noop = () => {};

/* -- helpers ----------------------------------------------------------------------------- */

const at = (n) => `2026-10-16T09:${String(n).padStart(2, "0")}:00Z`;
function chatWith(texts, over = {}) {
  let s = newChat(EMPTY_STATE, { id: "c1", now: at(0) });
  texts.forEach((t, i) => {
    const m = typeof t === "string" ? { text: t, from: i % 2 === 0 ? "you" : "argus" } : t;
    s = addMessage(s, "c1", { id: `m${i}`, at: at(i + 1), ...m });
  });
  if (Object.keys(over).length) s = { ...s, chats: s.chats.map((c) => ({ ...c, ...over })) };
  return s;
}

/* -- (a) the chat's recent turns travel with every question ------------------------------- */

test("MUTATION guard: a question carries the open chat's last 8 messages as { from, text }, each cut to 2,000 characters", () => {
  const long = "x".repeat(2500);
  const s = chatWith([
    "q0", "a1", "q2", "a3",
    { text: "Out of credits.", from: "argus", tone: "warn" },
    "Write a social post about our most popular service for this week.",
    "Which service should it feature?",
    long, "a8", "q9",
    "Irrigation tune-ups. Write the post.",
  ]);
  const body = researchBody("Make it shorter", s.chats[0], null);
  assert.equal(TURNS_SENT, 8);
  assert.equal(TURN_TEXT_MAX, 2000);
  assert.ok(Array.isArray(body.turns), "the turns are sent");
  assert.equal(body.turns.length, 8);
  assert.equal(body.history, undefined, "the old history field is gone (replace means delete)");
  for (const t of body.turns) {
    assert.deepEqual(Object.keys(t).sort(), ["from", "text"]);
    assert.ok(t.from === "you" || t.from === "argus");
    assert.ok(t.text.length <= 2000);
  }
  assert.deepEqual(body.turns[0], { from: "you", text: "q2" });
  assert.ok(!body.turns.some((t) => t.text === "Out of credits."), "a held line is not part of the conversation");
  assert.equal(body.turns[4].text, "x".repeat(2000));
  assert.deepEqual(body.turns.at(-1), { from: "you", text: "Irrigation tune-ups. Write the post." });
  assert.deepEqual(researchBody("q", null, null), { question: "q" }, "a first question carries no turns");
});

test("an answer's draft travels in its turn, so a follow-up knows what it is", () => {
  const s = chatWith(["Write the post.", {
    from: "argus", text: "Here is ARION's draft.",
    draft: { text: "Spring irrigation tune-ups are booking now.", title: null, where: null },
  }]);
  const body = researchBody("Make it shorter", s.chats[0], null);
  assert.deepEqual(body.turns[1], { from: "argus", text: "Here is ARION's draft.\n\nSpring irrigation tune-ups are booking now." });
});

/* -- (b) a work answer: the draft, one button with the product's door, the link ---------------- */

const WORK = {
  data: {
    answer: "ARION wrote this post for you. It is saved in Social Content once you say so.",
    draft: { text: "Spring is here: book your irrigation tune-up this week.", title: "Irrigation tune-ups", where: { label: "Social Content", to: "/arion/social" } },
    proposed_action: { id: "act_1", label: "Save to Social Content", words: "ARION saves this post to Social Content for you to approve.", agent: "arion", role: "arion.social" },
    links: [{ label: "Social Content", to: "/arion/social" }, { label: "Your Brief", to: "/settings/business" }],
    agent: "ARION", role_name: "Social Media", credits: 6,
  },
};

test("MUTATION guard: a work answer carries the role's draft, the action with the product's door, and where the product keeps it", () => {
  const a = normalizeAnswer(WORK);
  assert.ok(a.draft, "the draft is kept");
  assert.equal(a.draft.text, "Spring is here: book your irrigation tune-up this week.");
  assert.equal(a.draft.title, "Irrigation tune-ups");
  assert.deepEqual(a.draft.where, { label: "Social Content", to: "/arion/social" });
  assert.equal(a.action.label, "Save to Social Content", "the button says the product's own door");
  assert.deepEqual(a.links, [{ label: "Your Brief", to: "/settings/business" }], "the draft's own link is shown once, with the draft");
  assert.equal(a.by, "ARION, Social Media");
});

test("a work answer that sends only its words and one action: the words are the draft; the link comes from the action or the links", () => {
  const a = normalizeAnswer({ answer: "Book your tune-up this week.", work: true, proposed_action: { id: "x", label: "Save as a campaign draft", words: "SPARK keeps it in Campaigns.", route: "/spark/campaigns", where_label: "Campaigns" } });
  assert.deepEqual(a.draft, { text: "Book your tune-up this week.", title: null, where: { label: "Campaigns", to: "/spark/campaigns" } });
  const b = normalizeAnswer({ answer: "Hi Dana, thanks for asking.", kind: "work", proposed_action: { id: "y", label: "Put it in Needs you", words: "OLIVER keeps the reply in Needs you." }, links: [{ label: "Needs you", to: "/app/services/argus_agents" }] });
  assert.deepEqual(b.draft.where, { label: "Needs you", to: "/app/services/argus_agents" });
  assert.deepEqual(b.links, []);
});

test("nothing changes for a plain answer: no action, an older action without a draft, or a held answer carry no draft", () => {
  assert.equal(normalizeAnswer({ answer: "Leads were up 12%.", sources: [{ label: "This month's numbers" }] }).draft, null);
  const old = normalizeAnswer({ answer: "Want me to post it?", proposed_action: { id: "p", label: "Post it", words: "Post the spring promo." } });
  assert.equal(old.draft, null);
  assert.equal(old.action.label, "Post it");
  assert.equal(normalizeAnswer({ held: true, message: "Out of credits.", draft: { text: "x" }, proposed_action: { id: "p", words: "w" } }).draft, null);
  assert.equal(normalizeAnswer({ answer: "Here it is.", draft: { text: "words" } }).draft, null, "a draft with no action to take it is a plain answer");
});

test("the yes goes through the existing Post it? path, and only with the yes", () => {
  const a = normalizeAnswer(WORK);
  assert.equal(actionCall(a.action, false), null);
  assert.deepEqual(actionCall(a.action, true, { question: "Write the post.", projectId: null }), { path: RESEARCH_PATH, body: { confirm_action_id: "act_1", question: "Write the post." } });
  assert.deepEqual(actionDoneWords({ answer: "Saved to Social Content. It waits for you in Needs you." }, a.action).words, "Saved to Social Content. It waits for you in Needs you.");
});

test("MUTATION guard: the draft card draws the draft, ONE button with the product's door, and the link to where it is kept", () => {
  const a = normalizeAnswer(WORK);
  const html = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "asking" }, onConfirm: noop, onDecline: noop });
  assert.match(html, /data-chat-draft/);
  assert.match(html, /Spring is here: book your irrigation tune-up this week\./);
  assert.match(html, /Irrigation tune-ups/);
  const buttons = html.match(/data-draft-action[^>]*>([^<]*)</g) || [];
  assert.equal(buttons.length, 1, "one action button");
  assert.match(buttons[0], />Save to Social Content</);
  assert.match(html, /<a[^>]*href="\/arion\/social"[^>]*>Social Content<\/a>/);
  assert.match(html, />Not now</);
});

test("after the yes the card says what the product did, in the product's words, and offers no button", () => {
  const a = normalizeAnswer(WORK);
  const done = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "done", result: "Saved to Social Content. It waits for you in Needs you." }, onConfirm: noop, onDecline: noop });
  assert.match(done, /data-draft-done[^>]*>Saved to Social Content\. It waits for you in Needs you\.</);
  assert.doesNotMatch(done, /data-draft-action/);
  assert.match(done, /href="\/arion\/social"/, "the link stays");
  const no = ui.render(ui.DraftAnswer, { draft: a.draft, action: { ...a.action, state: "declined" }, onConfirm: noop, onDecline: noop });
  assert.match(no, /You said no, so nothing was posted or sent\./);
});

test("MUTATION guard: the page draws the draft card for a work answer, keeps the draft on the answer, and keeps the old card for a plain one", () => {
  assert.match(page, /\{a && m\.draft && <DraftAnswer draft=\{m\.draft\} action=\{a\} waitsAt=\{[^}]*\}[^>]*onConfirm=\{\(\) => onConfirm\(m\)\} onDecline=\{\(\) => onDecline\(m\)\} \/>\}/);
  assert.match(page, /\{a && !m\.draft && \(/);
  assert.match(page, /draft: answer\.draft && answer\.action \? answer\.draft : undefined,/);
  assert.match(page, /const call = actionCall\(m\.action, true, \{ question, projectId \}\);/, "the yes goes through the existing guard");
});

/* -- (S2) LUMEN's REAL work answer: the draft card shows for it ------------------------------------- */
// The exact JSON LUMEN's POST /api/v1/argus/research sends today (wrapped as the route's { data }):
// built by LUMEN src/services/argus/chatWork.js handOff() and confirm() with a stubbed run-role on
// release/sept-a-2026 at a8b0e02, the same shape LUMEN's test/argus-chat-work.test.mjs pins
// ("MUTATION guard: the chat's first ask is Ask me first ..." and "... the yes goes through the Post it? path ...").
// It carries `work: { kind, role_key, agent }` and no `draft` field; its answer leads with "... wrote this draft:".

const LUMEN_WORK = {
  data: {
    ok: true, tier: "model", tools: [], web: { used: false, provider: null, note: null }, project_id: null,
    agent: "ARION", role_name: "Social Media",
    work: { kind: "social_post", role_key: "arion.social", agent: "arion" },
    answer: "ARION's Social Media wrote this draft:\n\nIrrigation tune-ups\n\nSpring is here: book your irrigation tune-up.",
    sources: [{ id: 1, kind: "business", label: "ARION's Social Media's draft (Needs you)", route: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" }],
    credits: 8,
    meter: { research: 1, role: { agent: "arion", role_key: "arion.social", credits: 7 } },
    links: [
      { label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" },
      { label: "Social Content", to: "/app/services/my_brand_social_content" },
    ],
    code: "drafted",
    draft_refs: ["o-1"],
    proposed_action: {
      id: "wa1.eyJ0IjoiNzc3Nzc3NzctNzc3Ny00Nzc3LTg3NzctNzc3Nzc3Nzc3Nzk5IiwiciI6ImFyaW9uLnNvY2lhbCIsInJ1biI6ImFhYWFhYWFhLWJiYmItNGNjYy04ZGRkLWVlZWVlZWVlZWU5OSIsInciOiJzb2NpYWxfcG9zdCIsImV4cCI6NjA1ODAwMDAwfQ.q3vtgd4CUce5SFvUqHU729KWc5oKCef9-iZIJp78wmU",
      label: "Save to Social Content",
      words: "ARION keeps the post for Social Content. Set to Ask me first, it waits for your approval in Needs you; set to Automatic, ARION schedules it for its next post time.",
      ask: "Save to Social Content?",
      agent: "arion", role: "arion.social",
    },
  },
};
const LUMEN_YES = {
  data: {
    ok: true, tier: "own", tools: [], web: { used: false, provider: null, note: null }, project_id: null, credits: 0,
    agent: "ARION", role_name: "Social Media",
    work: { kind: "social_post", role_key: "arion.social", agent: "arion" },
    sources: [{ id: 1, kind: "business", label: "ARION's Social Media's draft (Needs you)", route: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" }],
    meter: { research: 0, role: { agent: "arion", role_key: "arion.social", credits: 0 } },
    answer: "The post is saved in ARION's Needs you. ARION's Social Media is set to Ask me first, so nothing goes out until you approve it there.",
    links: [
      { label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" },
      { label: "Social Content", to: "/app/services/my_brand_social_content" },
    ],
    code: "in_needs_you",
  },
};

test("MUTATION guard: LUMEN's real work answer (work: { kind }) draws the draft card end to end: the draft without the lead line, the door as the one button, Where it's kept; after the yes the product's own sentence and the link, and no button", () => {
  // normalizeAnswer -> toDraft
  const a = normalizeAnswer(LUMEN_WORK);
  assert.ok(a.draft, "LUMEN's work answer is a work answer (its work object has a kind)");
  assert.equal(a.draft.text, "Irrigation tune-ups\n\nSpring is here: book your irrigation tune-up.", "the draft is the answer's words without the lead line");
  assert.doesNotMatch(a.draft.text, /wrote this draft:/);
  assert.equal(a.text, "ARION's Social Media wrote this draft:", "the answer keeps only its own line; the draft is not shown twice");
  assert.equal(a.action.label, "Save to Social Content", "the door label comes from proposed_action.label");
  assert.deepEqual(a.draft.where, { label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" }, "no draft.where: the first link");
  assert.deepEqual(a.links, [{ label: "Social Content", to: "/app/services/my_brand_social_content" }]);
  assert.equal(a.by, "ARION, Social Media");
  assert.equal(a.credits, 8);

  // the page's message (AskArgusPage send(): draft kept only with its action) -> DraftAnswer's props
  const action = { ...a.action, state: a.action.done ? "done" : "asking" };
  const draft = a.draft && a.action ? a.draft : undefined;
  const asking = ui.render(ui.DraftAnswer, { draft, action, onConfirm: noop, onDecline: noop });
  assert.match(asking, /Spring is here: book your irrigation tune-up\./);
  assert.doesNotMatch(asking, /wrote this draft:/, "the card carries the draft, not the lead line");
  const buttons = asking.match(/data-draft-action[^>]*>([^<]*)</g) || [];
  assert.equal(buttons.length, 1);
  assert.match(buttons[0], />Save to Social Content</);
  assert.match(asking, /Where it&#x27;s kept: |Where it’s kept: /);
  assert.match(asking, /href="\/app\/services\/argus_agent_arion\?tab=needs-you&amp;job=arion\.social"[^>]*>Needs you \(ARION\)</);

  // the yes: actionCall -> LUMEN's confirm answer -> actionDoneWords -> the card
  assert.deepEqual(actionCall(a.action, true, { question: "Write a social post about irrigation tune-ups.", projectId: null }).body.confirm_action_id, a.action.id);
  const out = actionDoneWords(LUMEN_YES, a.action);
  assert.equal(out.ok, true);
  assert.equal(out.words, "The post is saved in ARION's Needs you. ARION's Social Media is set to Ask me first, so nothing goes out until you approve it there.");
  const done = ui.render(ui.DraftAnswer, { draft, action: { ...action, state: "done", result: out.words, resultLinks: out.links }, onConfirm: noop, onDecline: noop });
  assert.match(done, /data-draft-done[^>]*>The post is saved in ARION&#x27;s Needs you\. ARION&#x27;s Social Media is set to Ask me first, so nothing goes out until you approve it there\.</);
  assert.doesNotMatch(done, /data-draft-action/, "the button is gone");
  assert.doesNotMatch(done, />Not now</);
  assert.match(done, /data-draft-done-links[\s\S]*href="\/app\/services\/my_brand_social_content"[^>]*>Social Content</, "the product's link is on the card");
  assert.equal((done.match(/>Needs you \(ARION\)</g) || []).length, 1, "the kept-where link is not drawn twice");
});

test("MUTATION guard: the page keeps the yes's sentence and links on the draft card, and only an older card says them in a new line", () => {
  assert.match(page, /const inCard = !!m\.draft;/);
  assert.match(page, /result: out\.words, \.\.\.\(inCard \? \{ resultLinks: out\.links \} : \{\}\)/);
  assert.match(page, /if \(!inCard && out\.links\.length\) say\(chatId, \{ text: "Here it is\.", links: out\.links \}\);/);
});

test("LUMEN's coming shape (draft: { text, title, where } with work: { kind }) is read from the draft itself", () => {
  const a = normalizeAnswer({
    data: {
      ...LUMEN_WORK.data,
      draft: { text: "Spring is here: book your irrigation tune-up.", title: "Irrigation tune-ups", where: { label: "Social Content", to: "/app/services/my_brand_social_content" } },
    },
  });
  assert.equal(a.draft.text, "Spring is here: book your irrigation tune-up.");
  assert.equal(a.draft.title, "Irrigation tune-ups");
  assert.deepEqual(a.draft.where, { label: "Social Content", to: "/app/services/my_brand_social_content" });
  assert.deepEqual(a.links, [{ label: "Needs you (ARION)", to: "/app/services/argus_agent_arion?tab=needs-you&job=arion.social" }]);
  assert.doesNotMatch(a.text, /Spring is here/, "the draft's words are not shown twice");
  // A work object with no kind, or a refusal from the same route (no action), is no draft.
  assert.equal(normalizeAnswer({ data: { ...LUMEN_WORK.data, work: { role_key: "arion.social" } } }).draft, null);
  const { proposed_action: _drop, ...noAction } = LUMEN_WORK.data;
  assert.equal(normalizeAnswer({ data: noAction }).draft, null);
});

/* -- (S3, 27 Oct 2026) "change xyz" revises the same draft ------------------------------------ */
// The owner gets a draft, says "change xyz", and the same draft is revised: the
// next question carries draft: { role_key, output_id, action_id } from the chat's
// newest draft whose action has not been said yes to.

/** A chat whose ARGUS answer is LUMEN's real work answer, as the page keeps it (AskArgusPage send). */
function chatWithDraft(state = "asking", answer = LUMEN_WORK) {
  const a = normalizeAnswer(answer);
  return chatWith(["Write a post about irrigation tune-ups.", {
    from: "argus", text: a.text, draft: a.draft, action: { ...a.action, state },
  }]).chats[0];
}

test("MUTATION guard: a work answer keeps the product's draft ids and the role that wrote it", () => {
  const a = normalizeAnswer(LUMEN_WORK);
  assert.deepEqual(a.draft.refs, ["o-1"]);
  assert.equal(a.draft.role_key, "arion.social", "from work.role_key");
  const noWork = normalizeAnswer({ data: { ...LUMEN_WORK.data, work: { kind: "social_post" } } });
  assert.equal(noWork.draft.role_key, "arion.social", "else the action's role");
  const { draft_refs: _r, ...noRefs } = LUMEN_WORK.data;
  const b = normalizeAnswer({ data: noRefs });
  assert.equal("refs" in b.draft, false, "an answer with no ids keeps the draft as before");
});

test("MUTATION guard: the next question carries the waiting draft, so the engine revises it instead of writing a new one", () => {
  const c = chatWithDraft("asking");
  const body = researchBody("Change the second line to mention Saturdays", c, null);
  assert.deepEqual(body.draft, { role_key: "arion.social", output_id: "o-1", action_id: LUMEN_WORK.data.proposed_action.id });
  assert.ok(Array.isArray(body.turns), "the turns still travel");
  // Not now, or a yes that did not go through: the draft still waits.
  assert.deepEqual(researchBody("Shorter", chatWithDraft("declined"), null).draft.output_id, "o-1");
  assert.deepEqual(researchBody("Shorter", chatWithDraft("failed"), null).draft.output_id, "o-1");
});

test("no waiting draft, no draft field: said yes to, being sent, no ids, or no draft at all", () => {
  assert.equal(researchBody("Another one", chatWithDraft("done"), null).draft, undefined);
  assert.equal(researchBody("Another one", chatWithDraft("sending"), null).draft, undefined);
  const { draft_refs: _r, ...noRefs } = LUMEN_WORK.data;
  assert.equal(researchBody("Shorter", chatWithDraft("asking", { data: noRefs }), null).draft, undefined);
  assert.equal(researchBody("Make it shorter", chatWith(["q", "a"]).chats[0], null).draft, undefined);
  assert.equal(researchBody("q", null, null).draft, undefined);
});

test("the newest draft decides: a newer draft that was saved ends the older one", () => {
  const older = chatWithDraft("asking");
  const newer = normalizeAnswer({ data: { ...LUMEN_WORK.data, draft_refs: ["o-2"] } });
  const s = addMessage({ chats: [older], projects: [] }, older.id, {
    id: "m9", at: at(30), from: "argus", text: newer.text, draft: newer.draft, action: { ...newer.action, state: "asking" },
  });
  assert.equal(researchBody("Shorter", s.chats[0], null).draft.output_id, "o-2", "the revised draft is the one revised next");
  const saved = { ...s.chats[0], messages: s.chats[0].messages.map((m) => (m.id === "m9" ? { ...m, action: { ...m.action, state: "done" } } : m)) };
  assert.equal(researchBody("Shorter", saved, null).draft, undefined, "the older draft is never picked up again");
});

/* -- (c) the chat document's cap -------------------------------------------------------------- */

const big = (id, n, updated_at, project_id = null) => ({
  id, title: id, project_id, context: null, created_at: updated_at, updated_at,
  messages: [{ id: `${id}m`, at: updated_at, from: "you", text: "y".repeat(n) }],
});
/** platform-api's PUT /me/argus/chats as to its cap: over 1,000,000 characters answers 413 with its sentence. */
const TOO_LARGE = "Your chats and projects are too large to save: they are over 1,000,000 characters. Delete some old chats and try again.";
function cappedServer() {
  const saves = [];
  return {
    saves,
    async load() { return { data: { state: { chats: [], projects: [] }, version: 0 } }; },
    async save(state, version) {
      if (JSON.stringify(state).length > CHATS_SERVER_CAP) { const e = new Error("too large"); e.status = 413; e.body = { error: "too_large", message: TOO_LARGE }; throw e; }
      saves.push({ state: JSON.parse(JSON.stringify(state)), version });
      return { data: { version: version + 1 } };
    },
  };
}
function fullState() {
  const chats = [];
  for (let i = 0; i < 12; i++) chats.push(big(`old${i}`, 100_000, at(10 + i)));
  chats.push(big("kept", 100_000, at(1), "pr1"));
  return { chats, projects: [{ id: "pr1", name: "Spring", instructions: "", pinned: [], created_at: at(0), updated_at: at(0) }] };
}

test("under the limit nothing is dropped; over it the oldest chats in no project go first, a chat in a project stays, and the ids join deleted", () => {
  const small = { chats: [big("a", 10, at(1))], projects: [] };
  const same = pruneToFit(small);
  assert.equal(same.state, small);
  assert.deepEqual(same.removed, []);
  assert.equal(PRUNE_AT, 900_000);

  const s = fullState();
  assert.ok(docSize(s) > CHATS_SERVER_CAP);
  const r = pruneToFit(s);
  assert.ok(docSize(r.state) <= PRUNE_AT);
  assert.deepEqual(r.removed, ["old0", "old1", "old2", "old3", "old4"], "oldest first, only as many as it takes");
  assert.ok(r.state.chats.some((c) => c.id === "kept"), "the oldest chat of all is in a project, so it stays");
  assert.deepEqual(r.state.deleted, ["old0", "old1", "old2", "old3", "old4"]);
  const merged = mergeStates(s, r.state);
  assert.ok(!merged.chats.some((c) => r.removed.includes(c.id)), "another copy never brings a dropped chat back");
});

test("MUTATION guard: a save that would pass the cap makes room first and goes through, instead of the 413", async () => {
  const api = cappedServer();
  const r = await saveWithMerge(api, fullState(), 3);
  assert.equal(r.ok, true, "the save went through");
  assert.deepEqual(r.pruned, ["old0", "old1", "old2", "old3", "old4"]);
  assert.equal(api.saves.length, 1);
  assert.ok(JSON.stringify(api.saves[0].state).length <= PRUNE_AT);
  assert.deepEqual(api.saves[0].state.deleted, ["old0", "old1", "old2", "old3", "old4"]);
});

test("a save still refused (every big chat is in a project) shows the server's sentence, as today", async () => {
  const s = fullState();
  const inProjects = { ...s, chats: s.chats.map((c) => ({ ...c, project_id: "pr1" })) };
  const r = await saveWithMerge(cappedServer(), inProjects, 0);
  assert.equal(r.ok, false);
  assert.equal(r.sentence, TOO_LARGE);
});

test("MUTATION guard: the saver hands the page the smaller copy and says it made room", async () => {
  const api = cappedServer();
  const reports = [];
  const timers = { set: (fn) => { timers.fn = fn; return 1; }, clear: () => {} };
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const saver = createChatSaver({ api, cache: chatCache(storage, "b1"), version: 0, onReport: (r) => reports.push(r), timers });
  saver.change(fullState());
  await saver.flushNow();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].ok, true);
  assert.equal(reports[0].pruned, true);
  assert.ok(reports[0].merged, "the page is handed the copy that was saved");
  assert.ok(!reports[0].merged.chats.some((c) => c.id === "old0"));
});

test("MUTATION guard: the page shows the room-made line once, with the words the brief gives", () => {
  assert.equal(PRUNED_WORDS, "Older chats were removed to make room; pin a chat to a project to keep it.");
  // 9 Nov 2026: the load and the saver are one session shared with the Ask ARGUS bubble
  // (lib/askArgusSession.ts); the page shows the line once until it is closed.
  const sess = read("src/lib/askArgusSession.ts");
  assert.match(sess, /\.\.\.\(rep\.pruned \? \{ pruned: true \} : \{\}\)/);
  assert.match(sess, /pruned: snap\.pruned \|\| r\.pruned,/);
  assert.match(page, /const prunedLine = snap\.pruned && !prunedClosed \? PRUNED_WORDS : null;/);
  assert.match(page, /onClick=\{\(\) => setPrunedClosed\(true\)\}/);
  assert.match(page, /\{prunedLine && \(/);
});

/* -- (d) "Save this chat as a project?" ------------------------------------------------------ */

const fourth = (over = {}) => chatWith(["Write a post about spring", "a", "Shorter", "b", "Add the price", "c", "Post it Monday"], over);

test("MUTATION guard: the offer comes at the person's fourth message, only for a chat in no project", () => {
  assert.equal(PROJECT_OFFER_AFTER, 4);
  assert.equal(PROJECT_OFFER_WORDS, "Save this chat as a project?");
  assert.equal(offersProject(chatWith(["1", "a", "2", "b", "3", "c"]).chats[0]), false, "three messages from the person");
  assert.equal(offersProject(fourth().chats[0]), true);
  let s = createProject(fourth(), { id: "pr1", now: at(30), name: "Spring" });
  s = moveChat(s, "c1", "pr1", at(31));
  assert.equal(offersProject(s.chats[0]), false, "a chat already in a project");
  assert.equal(offersProject(null), false);
});

test("MUTATION guard: Not now is kept on the chat and the same chat is never offered again", () => {
  const s = answerProjectOffer(fourth(), "c1", false, { id: "", now: at(40) });
  assert.equal(s.chats[0].project_offer, "no");
  assert.equal(s.projects.length, 0);
  assert.equal(offersProject(s.chats[0]), false);
  const more = addMessage(s, "c1", { id: "m99", at: at(41), from: "you", text: "One more" });
  assert.equal(offersProject(more.chats[0]), false, "never twice");
  assert.equal(answerProjectOffer(more, "c1", true, { id: "pr9", now: at(42) }), more, "an offer already answered changes nothing");
});

test("Yes makes a project named from the chat's title and moves the chat into it, once", () => {
  const s = answerProjectOffer(fourth(), "c1", true, { id: "pr7", now: at(50) });
  assert.deepEqual(s.projects.map((p) => [p.id, p.name]), [["pr7", "Write a post about spring"]]);
  assert.equal(s.chats[0].project_id, "pr7");
  assert.equal(s.chats[0].project_offer, "yes");
  const out = moveChat(s, "c1", null, at(51));
  assert.equal(offersProject(out.chats[0]), false, "moved back out, it is not offered again");
  assert.equal(projectNameFor({ title: "A very long question that was cut down to size for…" }), "A very long question that was cut down to size for");
  assert.equal(projectNameFor({ title: "New chat" }), "New project");
});

test("MUTATION guard: the offer line is drawn under the box with Yes / Not now, and the page answers it through answerProjectOffer", () => {
  const html = ui.render(ui.ProjectOffer, { onYes: noop, onNotNow: noop });
  assert.match(html, /Save this chat as a project\?/);
  assert.match(html, /data-project-offer-yes[^>]*>Yes</);
  assert.match(html, /data-project-offer-no[^>]*>Not now</);
  // 11 Nov 2026 (Ask IDA's full page): under the box, its two lines, then the offer.
  assert.match(page, /<\/form>\n\s*<span className="text-xs text-slate-500" data-ida-asks-first>\{ASK_IDA_FOOT\}<\/span>\n\s*<UsageOut \/>\n\s*<\/div>\n\s*\{chat && offersProject\(chat\) && \(\n\s*<ProjectOffer/);
  assert.match(page, /answerProjectOffer\(s, chat\.id, true, \{ id, now: nowIso\(\) \}\)/);
  assert.match(page, /answerProjectOffer\(s, chat\.id, false,/);
});
