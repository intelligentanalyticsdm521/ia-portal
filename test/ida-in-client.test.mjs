// test/ida-in-client.test.mjs - "Your IDA, working in a client's business", Request 1, in the Portal
// (approved by Brandon 17 Nov 2026; mockup walks\MOCKUP_IDA_IN_CLIENT_BUSINESS_2026-11-17.html sections 1, 2,
// 3 and 8). The screens are RENDERED (esbuild + jsdom, the real components) and their buttons pressed.
//
//   A  the reads: the working-in strip, the three new parts, the owner's card, the waiting list
//   B  the consultant's chat: "Here is what I understood", the one question with its own "Skip the line",
//      "Sent to Nathan for approval" with Take it back, and "Nathan approved"
//   C  Nathan's Needs you card, row for row, and every button on it
//   D  the consultant's chats in a client business are kept in this browser, never in the client's document
//   E  OLIVER > Team > Workers: the waiting pill, who added them, the Activity list
//   F  Settings > IDA > What IDA may do: the new rows and the consultant column, as the mockup's section 8
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; build report 17 Nov 2026):
//   M1 the owner's card lets Approve through without a press (onAnswer on mount)   -> C RED
//   M2 "Approve, but don't invite yet" sends allow_once                             -> C RED
//   M3 Take it back still offered after the card was answered                       -> B RED
//   M4 the question's own "Skip the line" chip is dropped                           -> B RED
//   M5 a consultant workspace reads the client's chats document                     -> D RED
//   M6 a held worker counts as Inactive                                             -> E RED
//   M7 the consultant column is not drawn                                           -> F RED
//   M8 readWaiting marks a card as the owner's without an owner card                -> A RED
//   M9 the consultant is shown the chat's Allow card for something that waits on the owner -> C RED
//   (the availability save's own mutation is in test/worker-availability.test.mjs)
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { readPart, readPermissionRequest, readWaiting, readRule, createArgusDoApi, answeredWords } from "../src/lib/argusDo.ts";
import {
  readDoSession, yourIdaLine, ownerEyebrow, dayWords, askConsultantHref, sentStatusWords,
  isConsultantWorkspace, consultantChatsKey, consultantChatStore, consultantServerStore, CONSULTANT_WORKSPACE_FLAG,
} from "../src/lib/idaInClient.ts";
import { chatItems } from "../src/lib/idaNeedsYou.ts";
import { idaBlocks, IN_CLIENT_HEAD } from "../src/lib/idaSettings.ts";
import {
  HELD_STATUS, isHeld, heldWords, heldPill, onTheCrew, isInactive, typeWords, whenWords, attributionWords, readWorkerActivity, activityWords, HELD_CREW_APP,
} from "../src/lib/workerHold.ts";

const ROOT = new URL("../", import.meta.url);
const ROOT_DIR = fileURLToPath(ROOT);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const WORKER = "99999999-9999-4999-8999-999999999999";
const ACTION = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

// What LUMEN sends (services/argus/doer/ownerApproval.js and crewTools.js; test/argus-do-consultant-mode.test.mjs there).
const READBACK = {
  type: "readback", title: "Add a contractor to Rolling In It",
  rows: [
    { label: "Name", value: "Jim Kerns" }, { label: "Type", value: "Contractor (1099)" }, { label: "Email", value: "jimsrepair@icloud.com" },
    { label: "Phone", value: "515-770-3878" }, { label: "Works on", value: "Snow plowing" },
    { label: "Crew app invite", value: "Held until Nathan approves" }, { label: "W-9", value: "None on file yet" },
  ],
};
const QUESTION = {
  type: "question", question: 'Rolling In It has no "Snow plowing" line on its crew list. Add it?',
  note: "Their lines today: Project, Service call, Estimate, Maintenance.", chips: ['Add "Snow plowing"', "Use another line", "Skip the line"], step: null, total: null, skip: false,
};
const SENT = {
  type: "sent_for_approval", actionId: ACTION, ownerName: "Nathan", title: "Sent to Nathan for approval",
  lines: [
    "Jim Kerns is on Rolling In It's crew list as Waiting for approval. Jim cannot sign in and cannot be put on a job yet.",
    "No invite was sent. It goes to jimsrepair@icloud.com only when Nathan approves.",
    "Nathan has a card in Needs you and one email saying it is waiting.",
  ],
  links: [{ label: "Open Jim on the crew list", href: `/app/services/oliver_workers?worker=${WORKER}` }],
  takeBack: { label: "Take it back" },
  usageText: "This used none of your AI usage. None of Rolling In It's was used.",
};
const ANSWER = { type: "owner_answer", actionId: ACTION, approved: true, title: "Nathan approved", text: "Jim Kerns is active on Rolling In It's crew list, and the crew app invite went to jimsrepair@icloud.com.", links: [{ label: "Open Jim on the crew list", href: `/app/services/oliver_workers?worker=${WORKER}` }] };
const OWNER_REQUEST = {
  id: ACTION, kind: "crew.add_contractor", tool: "add_contractor", owner: true,
  from: { name: "Brandon Sheriff", org: "Intelligent Analytics", email: "brandon@ia.example.com", words: "Brandon Sheriff (Intelligent Analytics) asked IDA to do this" },
  title: "Add Jim Kerns to your crew as a 1099 contractor?",
  rows: [{ label: "Works on", value: "Snow plowing (a new line on your crew list)" }, { label: "Email", value: "jimsrepair@icloud.com" }, { label: "Phone", value: "515-770-3878" }],
  ifApprove: "Jim becomes active on your crew list and gets an invite to your crew app by email.",
  cost: "Uses 1 of your crew seats (3 of 5 used). No AI usage of yours was used.",
  foot: "Nothing happens until you answer. Jim cannot sign in or be put on a job while this waits.",
  approveLabel: "Approve", alt: { choice: "approve_alt", label: "Approve, but don't invite Jim yet" }, askLabel: "Ask Brandon a question",
  waitingOn: "Nathan", clientName: "Rolling In It", bullets: ["Works on: Snow plowing (a new line on your crew list)"],
};

/* ── A. the reads ────────────────────────────────────────────────────────── */

describe("A. the reads", () => {
  test("the working-in strip is read from GET /argus/do/enabled; an older server (enabled only) has none", async () => {
    const s = readDoSession({ data: { enabled: true, consultant: true, workingIn: { clientName: "Rolling In It", consultantName: "Brandon Sheriff", org: "Intelligent Analytics", ownerName: "Nathan", line: "Working in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan.", placeholder: "Ask IDA to do something in Rolling In It…" } } });
    assert.deepEqual([s.enabled, s.consultant, s.workingIn.line, s.workingIn.placeholder], [true, true, "Working in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan.", "Ask IDA to do something in Rolling In It…"]);
    assert.equal(yourIdaLine(s.workingIn), "Your IDA · Brandon Sheriff");
    assert.deepEqual(readDoSession({ data: { enabled: true } }), { enabled: true, workingIn: null, consultant: false });
    assert.deepEqual(readDoSession({ data: { enabled: false, workingIn: { clientName: "" } } }), { enabled: false, workingIn: null, consultant: false });
    // The client asks the one address once for both answers.
    const asked = [];
    const api = createArgusDoApi({ get: async (p) => { asked.push(p); return { data: { enabled: true, workingIn: null, consultant: false } }; }, post: async () => ({}), put: async () => ({}) });
    // 19 Nov 2026 (IDA does work by level): the same read also carries the level; an older server sends none.
    assert.deepEqual(await api.session(), { enabled: true, workingIn: null, consultant: false, level: null, basicOnly: null });
    assert.equal(await api.enabled(), true);
    assert.deepEqual(asked, ["/api/v1/argus/do/enabled", "/api/v1/argus/do/enabled"]);
  });

  test("the three new parts are read as the server wrote them; a part with nothing to show is left out", () => {
    assert.deepEqual(readPart(READBACK), READBACK);
    const sent = readPart(SENT);
    assert.deepEqual([sent.type, sent.actionId, sent.title, sent.lines.length, sent.links, sent.takeBackLabel, sent.usageText], ["sent_for_approval", ACTION, "Sent to Nathan for approval", 3, SENT.links, "Take it back", SENT.usageText]);
    assert.deepEqual(readPart(ANSWER), ANSWER);
    assert.equal(readPart({ type: "readback", title: "x", rows: [] }), null);
    assert.equal(readPart({ type: "sent_for_approval", title: "x" }), null, "no action to take back: not drawn");
    // Only a Portal path is a link.
    assert.deepEqual(readPart({ ...SENT, links: [{ label: "Bad", href: "https://evil.example/x" }] }).links, []);
    // The question keeps its own "Skip the line" answer and has no Skip button.
    const q = readPart(QUESTION);
    assert.deepEqual([q.chips, q.skip, q.note], [QUESTION.chips, false, QUESTION.note]);
  });

  test("the owner's card rides on the request; the waiting list says whose it is", () => {
    const r = readPermissionRequest(OWNER_REQUEST);
    assert.deepEqual([r.owner.fromWords, r.owner.fromEmail, r.owner.ifApprove, r.owner.cost, r.owner.altLabel, r.owner.askLabel, r.owner.foot],
      ["Brandon Sheriff (Intelligent Analytics) asked IDA to do this", "brandon@ia.example.com", OWNER_REQUEST.ifApprove, OWNER_REQUEST.cost, "Approve, but don't invite Jim yet", "Ask Brandon a question", OWNER_REQUEST.foot]);
    assert.equal(readPermissionRequest({ ...OWNER_REQUEST, owner: false }).owner, undefined, "an ordinary card has none");
    const rows = readWaiting({ data: { rows: [
      { id: ACTION, conversationId: null, createdAt: "2026-11-17T21:41:00Z", product: "oliver", kind: "crew.add_contractor", request: OWNER_REQUEST, owner: true, from: OWNER_REQUEST.from },
      { id: "b", conversationId: "c-1", createdAt: null, product: "oliver", kind: "crew.add_contractor", request: { ...OWNER_REQUEST, id: "b" }, waitingOn: "Nathan" },
      // GUARD: a row that says owner with a request that is not an owner's card is not marked as one.
      { id: "c", conversationId: "c-2", createdAt: null, product: "oliver", kind: "send.invoice", request: { id: "c", title: "Send this invoice" }, owner: true },
    ] } });
    assert.deepEqual(rows.map((x) => [x.id, x.owner === true, x.waitingOn || null]), [[ACTION, true, null], ["b", false, "Nathan"], ["c", false, null]]);
    const items = chatItems(rows, [{ id: "chat-9", title: "Jim Kerns", do_conversation_id: "c-1" }], new Date("2026-11-17T23:41:00Z"));
    const mine = items.find((i) => i.key === `chat:${ACTION}`);
    assert.equal(mine.source, "From your consultant · Brandon Sheriff (Intelligent Analytics) · 2 h ago");
    assert.deepEqual([mine.action.owner, mine.action.conversationId, mine.title], [true, null, "Add Jim Kerns to your crew as a 1099 contractor"]);
    const theirs = items.find((i) => i.key === "chat:b");
    assert.deepEqual([theirs.source, theirs.action.waitingOn, theirs.action.chatId], ["Waiting on Nathan", "Nathan", "chat-9"]);
  });

  test("the words: the eyebrow, the day, the question link, what a sent card became", () => {
    const card = readPermissionRequest(OWNER_REQUEST).owner;
    assert.equal(ownerEyebrow(card, "today"), "From your consultant · Brandon Sheriff (Intelligent Analytics) asked IDA to do this · today");
    const now = new Date(2026, 10, 18, 9, 0);
    assert.equal(dayWords(new Date(2026, 10, 18, 7, 0).toISOString(), now), "today");
    assert.equal(dayWords(new Date(2026, 10, 17, 23, 0).toISOString(), now), "yesterday");
    assert.equal(dayWords(new Date(2026, 10, 15, 9, 0).toISOString(), now), "3 days ago");
    assert.equal(dayWords(null), null);
    assert.equal(askConsultantHref(card, OWNER_REQUEST.title), "mailto:brandon@ia.example.com?subject=A%20question%20about%3A%20Add%20Jim%20Kerns%20to%20your%20crew%20as%20a%201099%20contractor");
    assert.equal(askConsultantHref({ fromEmail: null }, "x"), null);
    assert.equal(sentStatusWords("take_back", "Nathan"), "You took this back. Nothing was sent.");
    assert.equal(sentStatusWords("allow_once", "Nathan"), "Nathan approved this.");
    assert.equal(sentStatusWords(null, "Nathan"), null);
    assert.equal(answeredWords("take_back", null, null), "You took it back. Nothing was sent.");
  });
});

/* ── the screens, drawn ──────────────────────────────────────────────────── */

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
dom.window.scrollTo = () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

const STUBS = {
  "components/ida/AutomaticWarning": "export function useConfirmAutomatic() { return async () => true; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { ArgusDoParts } from "./src/components/argus/do/ArgusDoParts.tsx";
        import { OwnerApprovalCard, WorkingInStrip } from "./src/components/ida/InClientCards.tsx";
        import { NeedsPageView, NeedsPanelList } from "./src/components/ida/IdaNeedsYou.tsx";
        import { WorkerRecordSummary } from "./src/components/oliver/WorkerRecordSummary.tsx";
        import { IdaPermissionsView } from "./src/pages/ida/IdaPermissionsView.tsx";
        export { act };
        const VIEWS = {
          parts: (p) => createElement(ArgusDoParts, { parts: p.parts, answered: p.answered || {}, undone: {}, busy: false, onAsk: p.onAsk || (() => {}), onChoose: p.onChoose || (() => {}), onUndo: () => {} }),
          strip: (p) => createElement(WorkingInStrip, { working: p.working }),
          owner: (p) => createElement(OwnerApprovalCard, { title: p.title, card: p.card, createdAt: p.createdAt || null, busy: !!p.busy, onAnswer: p.onAnswer }),
          needsPage: (p) => createElement(NeedsPageView, { needs: p.needs, onOpenChat: p.onOpenChat || (() => {}), onBack: () => {} }),
          needsPanel: (p) => createElement(NeedsPanelList, { needs: p.needs, currentChatId: null, onFullList: () => {}, onReview: p.onReview || (() => {}) }),
          worker: (p) => createElement(WorkerRecordSummary, { worker: p.worker, lines: p.lines || [], get: p.get }),
          rules: (p) => createElement(IdaPermissionsView, { api: p.api, enabled: true }),
        };
        export function mount(view, props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: ["/app/overview"] }, VIEWS[view](props))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: ROOT_DIR, loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};\n${STUBS[a.pluginData]}`, loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ida-in-client-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : null);
const all = (host, sel) => [...host.querySelectorAll(sel)];
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); }); };
const settle = async () => { await ui.act(async () => { await new Promise((r) => setImmediate(r)); }); };
const parts = (list) => list.map(readPart);

/* ── B. the consultant's chat ────────────────────────────────────────────── */

describe("B. the consultant's chat (mockup section 1)", () => {
  test("the strip: Your IDA, working in the client, on your plan and your usage", () => {
    const working = readDoSession({ data: { enabled: true, workingIn: { clientName: "Rolling In It", consultantName: "Brandon Sheriff", ownerName: "Nathan", line: "Working in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan." } } }).workingIn;
    const v = ui.mount("strip", { working });
    try {
      assert.equal(text(v.host.querySelector("[data-ida-your-ida]")), "Your IDA · Brandon Sheriff");
      assert.equal(text(v.host.querySelector("[data-ida-working-in]")), "Your IDA · Brandon SheriffWorking in Rolling In It. On your plan and your usage. What needs the owner goes to Nathan.");
      assert.equal(text(v.host.querySelector("[data-ida-working-in] b")), "Working in Rolling In It.");
    } finally { v.unmount(); }
  });

  test("step 1: what IDA understood, row for row, then the one question with its three answers and no Skip button", async () => {
    const asked = [];
    const v = ui.mount("parts", { parts: parts([{ type: "text", text: "Here is what I understood. One thing to check first." }, READBACK, QUESTION]), onAsk: (t) => asked.push(t) });
    try {
      assert.equal(text(v.host.querySelector('[data-do-part="text"]')), "Here is what I understood. One thing to check first.");
      const card = v.host.querySelector('[data-do-part="readback"]');
      assert.equal(text(card.querySelector("h4")), "Add a contractor to Rolling In It");
      const rows = all(card, "[data-ida-rows] dt").map((dt) => [text(dt), text(dt.nextElementSibling)]);
      assert.deepEqual(rows, [["Name", "Jim Kerns"], ["Type", "Contractor (1099)"], ["Email", "jimsrepair@icloud.com"], ["Phone", "515-770-3878"], ["Works on", "Snow plowing"], ["Crew app invite", "Held until Nathan approves"], ["W-9", "None on file yet"]]);
      const q = v.host.querySelector('[data-do-part="question"]');
      assert.equal(text(q.querySelector("b")), 'Rolling In It has no "Snow plowing" line on its crew list. Add it?');
      assert.deepEqual(all(q, "[data-do-chip]").map(text), ['Add "Snow plowing"', "Use another line", "Skip the line"]);
      assert.equal(q.querySelector("[data-do-chip-skip]"), null, "no Skip button: the question's own answers are the chips");
      // The note sits above the answers, as the mockup draws it.
      const note = [...q.querySelectorAll("span")].find((s) => text(s) === "Their lines today: Project, Service call, Estimate, Maintenance.");
      assert.ok(note && (note.compareDocumentPosition(q.querySelector("[data-do-chip]")) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING), "the note comes before the chips");
      await click(all(q, "[data-do-chip]")[0]);
      await click(all(q, "[data-do-chip]")[2]);
      assert.deepEqual(asked, ['Add "Snow plowing"', "Skip the line"]);
    } finally { v.unmount(); }
  });

  test("the plan chat's question is as it was: its Skip button, its skip-chips dropped, its note under the chips", () => {
    const v = ui.mount("parts", { parts: parts([{ type: "question", question: "Who are your customers?", chips: ["Homeowners", "Skip for now"], step: 1, total: 4, skip: true, note: "From your website." }]) });
    try {
      const q = v.host.querySelector('[data-do-part="question"]');
      assert.deepEqual(all(q, "[data-do-chip]").map(text), ["Homeowners"]);
      assert.ok(q.querySelector("[data-do-chip-skip]"));
    } finally { v.unmount(); }
  });

  test("step 2: Sent to Nathan for approval, with Open and Take it back; once answered there is nothing left to take back", async () => {
    const chosen = [];
    const v = ui.mount("parts", { parts: parts([SENT]), onChoose: (...a) => chosen.push(a) });
    try {
      const card = v.host.querySelector('[data-do-part="sent_for_approval"]');
      assert.equal(text(card.querySelector("h4")), "Sent to Nathan for approval");
      assert.deepEqual(all(card, "li").map(text), SENT.lines);
      assert.deepEqual(all(card, "li b").map(text), ["Waiting for approval", "No invite was sent."], "the mockup's two bold phrases");
      const open = card.querySelector("[data-do-open]");
      assert.deepEqual([text(open), open.getAttribute("href")], ["Open Jim on the crew list", `/app/services/oliver_workers?worker=${WORKER}`]);
      assert.equal(text(card.querySelector("[data-do-usage]")), "This used none of your AI usage. None of Rolling In It's was used.");
      const back = card.querySelector("[data-do-take-back]");
      assert.equal(text(back), "Take it back");
      await click(back);
      assert.deepEqual(chosen, [[ACTION, "take_back"]]);
    } finally { v.unmount(); }
    for (const [choice, words] of [["take_back", "You took this back. Nothing was sent."], ["allow_once", "Nathan approved this."], ["no", "This is no longer waiting."]]) {
      const w = ui.mount("parts", { parts: parts([SENT]), answered: { [ACTION]: { choice, change: null, sending: false } } });
      try {
        assert.equal(w.host.querySelector("[data-do-take-back]"), null, `${choice}: nothing left to take back`);
        assert.equal(text(w.host.querySelector("[data-do-sent-status]")), words);
      } finally { w.unmount(); }
    }
  });

  test("later, the same chat: Nathan approved", () => {
    const v = ui.mount("parts", { parts: parts([ANSWER]) });
    try {
      const card = v.host.querySelector('[data-do-part="owner_answer"]');
      assert.equal(card.getAttribute("data-do-owner-answer"), "approved");
      assert.equal(text(card.querySelector("b")), "Nathan approved");
      assert.match(text(card), /Jim Kerns is active on Rolling In It's crew list, and the crew app invite went to jimsrepair@icloud\.com\./);
    } finally { v.unmount(); }
    const d = ui.mount("parts", { parts: parts([{ type: "owner_answer", actionId: ACTION, approved: false, title: "Nathan declined", text: "Nathan declined: We already have a plow driver I removed Jim from the crew list. Nothing was sent." }]) });
    try { assert.equal(d.host.querySelector('[data-do-part="owner_answer"]').getAttribute("data-do-owner-answer"), "declined"); } finally { d.unmount(); }
  });
});

/* ── C. Nathan's Needs you card ──────────────────────────────────────────── */

const needsWith = (items, calls) => ({
  state: { items, counts: { all: items.length, chat: items.length, agent: 0, workflow: 0 }, loading: false, loaded: true, failures: [], said: {}, busy: null, readAt: 0 },
  refresh() {}, answer: (...a) => calls.push(a), approveWeek() {}, decideApproval() {}, decideRun() {}, decideHeld() {},
});

describe("C. Nathan's Needs you card (mockup section 2)", () => {
  test("row for row: who asked, the title, the rows, If you approve, Cost to you, the buttons, the second yes, the foot", async () => {
    const card = readPermissionRequest(OWNER_REQUEST).owner;
    const answers = [];
    const v = ui.mount("owner", { title: OWNER_REQUEST.title, card, createdAt: new Date().toISOString(), onAnswer: (...a) => answers.push(a) });
    try {
      assert.equal(answers.length, 0, "nothing is answered until a button is pressed");
      const el = v.host.querySelector("[data-ida-owner-card]");
      assert.equal(text(el.querySelector("[data-ida-owner-from]")), "From your consultant · Brandon Sheriff (Intelligent Analytics) asked IDA to do this · today");
      assert.equal(text(el.querySelector("h4")), "Add Jim Kerns to your crew as a 1099 contractor?");
      assert.deepEqual(all(el, "[data-ida-rows] dt").map((dt) => [text(dt), text(dt.nextElementSibling)]), [
        ["Works on", "Snow plowing (a new line on your crew list)"], ["Email", "jimsrepair@icloud.com"], ["Phone", "515-770-3878"],
        ["If you approve", "Jim becomes active on your crew list and gets an invite to your crew app by email."],
        ["Cost to you", "Uses 1 of your crew seats (3 of 5 used). No AI usage of yours was used."],
      ]);
      assert.deepEqual(all(el, "[data-ida-owner-choice]").map((b) => [b.getAttribute("data-ida-owner-choice"), text(b)]), [["approve", "Approve"], ["decline", "Decline"], ["ask", "Ask Brandon a question"], ["approve_alt", "Approve, but don't invite Jim yet"]]);
      assert.match(el.querySelector('[data-ida-owner-choice="ask"]').getAttribute("href"), /^mailto:brandon@ia\.example\.com\?subject=/);
      assert.equal(text(el.querySelector("[data-ida-owner-foot]")), "Nothing happens until you answer. Jim cannot sign in or be put on a job while this waits.");
      await click(el.querySelector('[data-ida-owner-choice="approve"]'));
      await click(el.querySelector('[data-ida-owner-choice="approve_alt"]'));
      assert.deepEqual(answers, [["allow_once"], ["approve_alt"]]);
      // Decline opens a box for the reason; Decline it sends it.
      assert.equal(el.querySelector("[data-ida-owner-decline-box]"), null);
      await click(el.querySelector('[data-ida-owner-choice="decline"]'));
      const box = el.querySelector("[data-ida-owner-decline-box] textarea");
      assert.ok(box, "the reason box opens");
      await ui.act(async () => {
        const set = Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value").set;
        set.call(box, "We already have a plow driver");
        box.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
      });
      await click(el.querySelector("[data-ida-owner-decline-send]"));
      assert.deepEqual(answers[2], ["no", "We already have a plow driver"]);
    } finally { v.unmount(); }
  });

  test("in Needs you: the owner's card answers through the list; the consultant's own row waits on Nathan and can only be taken back", async () => {
    const rows = readWaiting({ data: { rows: [
      { id: ACTION, conversationId: null, createdAt: new Date().toISOString(), product: "oliver", kind: "crew.add_contractor", request: OWNER_REQUEST, owner: true },
    ] } });
    const calls = [];
    const owner = ui.mount("needsPage", { needs: needsWith(chatItems(rows, []), calls) });
    try {
      assert.ok(owner.host.querySelector("[data-ida-owner-card]"), "the mockup's owner card is drawn");
      assert.equal(owner.host.querySelector("[data-do-permission]"), null, "not the chat's Allow once card");
      assert.equal(owner.host.querySelector("[data-ida-needs-open-chat]"), null, "the owner has no chat to open: it is the consultant's");
      await click(owner.host.querySelector('[data-ida-owner-choice="approve"]'));
      await click(owner.host.querySelector('[data-ida-owner-choice="approve_alt"]'));
      assert.deepEqual(calls.map((c) => [c[0].key, c[1], c[2]]), [[`chat:${ACTION}`, "allow_once", null], [`chat:${ACTION}`, "approve_alt", null]]);
    } finally { owner.unmount(); }
    const mineRows = readWaiting({ data: { rows: [{ id: ACTION, conversationId: "c-1", createdAt: new Date().toISOString(), product: "oliver", kind: "crew.add_contractor", request: OWNER_REQUEST, waitingOn: "Nathan" }] } });
    const mineCalls = [];
    const mine = ui.mount("needsPage", { needs: needsWith(chatItems(mineRows, [{ id: "chat-9", title: "Jim", do_conversation_id: "c-1" }]), mineCalls) });
    try {
      assert.equal(mine.host.querySelector("[data-ida-owner-card]"), null, "the consultant is not shown Approve");
      assert.equal(mine.host.querySelector('[data-do-choice="allow_once"]'), null);
      assert.equal(text(mine.host.querySelector("[data-ida-needs-waiting-on]")), "Waiting on Nathan. You can't approve this one; Nathan does.");
      await click(mine.host.querySelector("[data-ida-needs-take-back]"));
      assert.deepEqual(mineCalls.map((c) => c[1]), ["take_back"]);
    } finally { mine.unmount(); }
    // The panel's quick answers: Approve and Review for the owner; Take it back and Open the chat for the consultant.
    const p1 = ui.mount("needsPanel", { needs: needsWith(chatItems(rows, []), []) });
    try { assert.deepEqual(all(p1.host, "[data-ida-needs-quick]").map((b) => b.getAttribute("data-ida-needs-quick")), ["approve", "review"]); } finally { p1.unmount(); }
    const p2 = ui.mount("needsPanel", { needs: needsWith(chatItems(mineRows, []), []) });
    try { assert.deepEqual(all(p2.host, "[data-ida-needs-quick]").map((b) => b.getAttribute("data-ida-needs-quick")), ["take_back", "review"]); } finally { p2.unmount(); }
  });
});

/* ── D. whose chats ──────────────────────────────────────────────────────── */

function memory(seed = {}) {
  const m = new Map(Object.entries(seed));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, keys: () => [...m.keys()] };
}

describe("D. a consultant's chats in a client business are their own, kept on the server", () => {
  test("the Consultant Workspace tab is known from its own flag; its chats have their own key", () => {
    assert.equal(isConsultantWorkspace(memory({ [CONSULTANT_WORKSPACE_FLAG]: "true" })), true);
    assert.equal(isConsultantWorkspace(memory({})), false);
    assert.equal(isConsultantWorkspace(null), false);
    assert.equal(isConsultantWorkspace({ getItem() { throw new Error("blocked"); } }), false);
    assert.equal(consultantChatsKey("biz-1"), "consultant:biz-1");
    assert.equal(consultantChatsKey(null), null);
  });

  test("the local store keeps the chats document's contract: load, save, the next version", async () => {
    const storage = memory();
    const store = consultantChatStore(storage, "biz-1");
    assert.equal(store.ready, true);
    assert.deepEqual(await store.load(), { data: { state: { chats: [], projects: [] }, version: 0 } });
    const state = { chats: [{ id: "chat-1", title: "Jim Kerns", do_conversation_id: "c-1" }], projects: [] };
    assert.deepEqual(await store.save(state, 0), { data: { version: 1 } });
    assert.deepEqual(await consultantChatStore(storage, "biz-1").load(), { data: { state, version: 1 } });
    assert.deepEqual(await consultantChatStore(storage, "biz-2").load(), { data: { state: { chats: [], projects: [] }, version: 0 } }, "another client's is its own");
    assert.deepEqual(storage.keys(), ["iadm.ida.consultantChats.v1.biz-1"]);
  });

  // Brandon, 19 Nov 2026 (the walk's Question 1): "Isn't that how the chats are kept now so that they can see their
  // projects and chats". A consultant's chats in a client are kept ON THE SERVER, as their own document (platform-api
  // migration 208 serves a consultant their own, never the client's; test/argus-chats-consultant.test.js there).
  test("GUARD a Consultant Workspace tab keeps its chats on the server through the consultant store, under its own key", () => {
    const src = fs.readFileSync(path.join(ROOT_DIR, "src/hooks/useAskArgusChats.ts"), "utf8").replace(/\r\n/g, "\n");
    assert.match(src, /const consultant = isConsultantWorkspace\(tabStorage\(\)\);/);
    assert.match(src, /const key = consultant \? consultantChatsKey\(businessId\) : businessId;/);
    assert.match(src, /const chatStore = useMemo\(\(\) => \(consultant \? consultantServerStore\(serverStore, browserStorage\(\), businessId\) : serverStore\)/);
    assert.match(src, /session\.start\(chatStore\)/);
    assert.doesNotMatch(src, /consultantChatStore\(/, "no consultant list kept only in this browser");
  });

  test("the server store for a consultant: the server's answer when it has one; the browser's earlier copy moves up once", async () => {
    const state = { chats: [{ id: "chat-1", title: "Jim Kerns", do_conversation_id: "c-1" }], projects: [] };
    const removed = [];
    const storage = Object.assign(memory(), { removeItem(k) { removed.push(k); } });
    await consultantChatStore(storage, "biz-1").save(state, 0); // what an earlier build kept in this browser
    const saves = [];
    let onServer = { data: { state: { chats: [], projects: [] }, version: 0 } };
    const server = { ready: true, load: async () => onServer, save: async (st, v) => { saves.push([st, v]); onServer = { data: { state: st, version: v + 1 } }; return { data: { version: v + 1 } }; } };
    const store = consultantServerStore(server, storage, "biz-1");
    assert.deepEqual(await store.load(), { data: { state, version: 0 } }, "nothing on the server yet: the browser's copy, at version 0, so the next save writes it up");
    assert.deepEqual(await store.save(state, 0), { data: { version: 1 } });
    assert.deepEqual(saves, [[state, 0]], "the save went to the server");
    assert.deepEqual(removed, ["iadm.ida.consultantChats.v1.biz-1"], "the browser's copy is cleared once the server took it");
    const other = { chats: [{ id: "chat-9", title: "On the server" }], projects: [] };
    onServer = { data: { state: other, version: 4 } };
    assert.deepEqual(await consultantServerStore(server, storage, "biz-1").load(), { data: { state: other, version: 4 } }, "the server's document wins whenever it has one");
    assert.deepEqual(await consultantServerStore(server, memory(), "biz-2").load(), { data: { state: other, version: 4 } }, "no browser copy: just the server's answer");
  });
});

/* ── E. OLIVER > Team > Workers ──────────────────────────────────────────── */

describe("E. the crew list and the record (mockup sections 1 and 3)", () => {
  const JIM = { id: WORKER, first_name: "Jim", last_name: "Kerns", email: "jimsrepair@icloud.com", phone: "515-770-3878", type: "contractor", status: HELD_STATUS, waiting_words: "Waiting for Nathan's approval", attribution: "Added by Brandon Sheriff (Intelligent Analytics) via IDA", created_at: "2026-11-17T21:41:00Z" };

  test("the words: the pills, who is on the crew, who is inactive, the type, the times", () => {
    assert.equal(isHeld(JIM), true);
    assert.equal(heldWords(JIM), "Waiting for Nathan's approval");
    assert.equal(heldPill(JIM), "Waiting for Nathan");
    assert.equal(heldPill({ waiting_words: null }), "Waiting for approval");
    assert.deepEqual(["active", HELD_STATUS, "inactive", "suspended"].map((status) => onTheCrew({ status })), [true, true, false, false], "the first pill shows active crew and anyone waiting");
    assert.deepEqual(["active", HELD_STATUS, "inactive", "suspended"].map((status) => isInactive({ status })), [false, false, true, true], "someone waiting is not inactive");
    assert.equal(typeWords("contractor"), "Contractor (1099)");
    assert.equal(typeWords("employee"), "Employee");
    assert.equal(whenWords("2026-11-17T21:41:00Z", "America/Chicago"), "17 Nov 2026, 3:41 PM");
    assert.equal(whenWords(null), "");
    assert.equal(attributionWords(JIM, "America/Chicago"), "Added by Brandon Sheriff (Intelligent Analytics) via IDA · 17 Nov 2026, 3:41 PM");
    assert.equal(attributionWords({ attribution: null, created_at: JIM.created_at }), null, "a worker added the usual way has no line");
    const rows = readWorkerActivity({ data: [{ line: "Approved by Nathan", at: "2026-11-18T14:12:00Z", action: "crew.approved" }, { line: "" }, null] });
    assert.deepEqual(rows, [{ line: "Approved by Nathan", at: "2026-11-18T14:12:00Z", action: "crew.approved" }]);
    assert.equal(activityWords(rows[0], "America/Chicago"), "Approved by Nathan · 18 Nov 2026, 8:12 AM");
  });

  test("the drawer's summary: the waiting pill, the facts, who added them, and the Activity list, newest first", async () => {
    const asked = [];
    const get = async (p) => { asked.push(p); return { data: [
      { line: "Sent to Nathan for approval by Brandon Sheriff (Intelligent Analytics) via IDA", at: "2026-11-17T21:41:30Z" },
      { line: "Added as a contractor, waiting for approval by Brandon Sheriff (Intelligent Analytics) via IDA", at: "2026-11-17T21:41:10Z" },
      { line: '"Snow plowing" line added to the crew list by Brandon Sheriff (Intelligent Analytics) via IDA', at: "2026-11-17T21:41:00Z" },
    ] }; };
    const v = ui.mount("worker", { worker: JIM, lines: ["Snow plowing"], get });
    try {
      await settle();
      assert.deepEqual(asked, [`/workers/${WORKER}/activity`]);
      const el = v.host.querySelector("[data-worker-summary]");
      assert.equal(text(el.querySelector("[data-worker-held-pill]")), "Waiting for Nathan's approval");
      assert.deepEqual(all(el, "dl dt").map((dt) => [text(dt), text(dt.nextElementSibling)]), [["Type", "Contractor (1099)"], ["Email", "jimsrepair@icloud.com"], ["Phone", "515-770-3878"], ["Lines", "Snow plowing"], ["Crew app", HELD_CREW_APP]]);
      assert.match(text(el.querySelector("[data-worker-attribution]")), /^Added by Brandon Sheriff \(Intelligent Analytics\) via IDA · 17 Nov 2026, /);
      const lines = all(el, "[data-worker-activity] li").map(text);
      assert.equal(lines.length, 3);
      assert.match(lines[0], /^Sent to Nathan for approval by Brandon Sheriff \(Intelligent Analytics\) via IDA · /);
      assert.match(lines[2], /^"Snow plowing" line added to the crew list by Brandon Sheriff \(Intelligent Analytics\) via IDA · /);
    } finally { v.unmount(); }
    // A worker added the usual way, with no activity: the drawer is as it always was.
    const plain = ui.mount("worker", { worker: { ...JIM, status: "active", waiting_words: null, attribution: null }, get: async () => ({ data: [] }) });
    try { await settle(); assert.equal(plain.host.querySelector("[data-worker-summary]"), null); } finally { plain.unmount(); }
  });

  test("the list: a held worker is on the first pill with the amber pill and No invite sent, and the Invite button is not drawn for them", () => {
    const src = fs.readFileSync(path.join(ROOT_DIR, "src/pages/oliver/OliverWorkersPage.tsx"), "utf8").replace(/\r\n/g, "\n");
    assert.match(src, /list = list\.filter\(onTheCrew\);/);
    assert.match(src, /list = list\.filter\(isInactive\);/);
    assert.match(src, /render: \(w\) => isHeld\(w\)\s*\? <span[^>]*data-worker-held=\{w\.id\}>\{heldPill\(w\)\}<\/span>/);
    assert.match(src, /if \(isHeld\(w\)\) return <span[^>]*data-worker-no-invite=\{w\.id\}>\{HELD_NO_INVITE\}<\/span>;/);
    assert.match(src, /params\.get\("worker"\)/, "Open Jim on the crew list opens his drawer");
  });
});

/* ── F. Settings > IDA > What IDA may do ─────────────────────────────────── */

// The rules as LUMEN sends them for the six rows of the mockup's section 8 (services/argus/doer/registry.js).
const RULES = [
  { kind: "crew.add_contractor", label: "Add crew members and contractors", mode: "ask", default: true, product: "oliver", area: "Jobs and crew", live: true, guard: null, inClient: "The owner approves" },
  { kind: "crew.invite", label: "Invite crew to the crew app", mode: "ask", default: true, product: "oliver", area: "Jobs and crew", live: true, guard: "users", note: "Never Always: users and sign-in", inClient: "The owner approves" },
  { kind: "send.proposal", label: "Send proposals", mode: "ask", default: true, product: "oliver", area: "Quotes and proposals", live: true, limitField: "maxAmountCents", limitLabel: "Most per proposal", inClient: "The owner approves" },
  { kind: "template.create", label: "Create proposal templates", mode: "always", default: true, product: "oliver", area: "Quotes and proposals", live: false, inClient: "Done, with the consultant's name on it" },
  { kind: "contact.add", label: "Add customers and contacts", mode: "always", default: true, product: "spark", area: "Contacts", live: false, inClient: "Done, with the consultant's name on it" },
  { kind: "maps.measure", label: "Measure a property on the map", mode: "always", default: true, product: "spark", area: "Sales", live: false, note: "Uses look-ups", inClient: "Done, on the consultant's look-ups" },
];

describe("F. the new rows in Settings > IDA > What IDA may do (mockup section 8)", () => {
  test("the six rows, each in its product and area, with what happens when a consultant's IDA works in your business", () => {
    const blocks = idaBlocks(RULES.map(readRule));
    const line = (kind) => { for (const b of blocks) for (const a of b.areas) for (const l of a.lines) if (l.kind === kind) return [b.name, a.area, l.label, l.live, l.inClient]; return null; };
    assert.deepEqual(line("crew.add_contractor"), ["OLIVER", "Jobs and crew", "Add crew members and contractors", true, "The owner approves"]);
    assert.deepEqual(line("crew.invite"), ["OLIVER", "Jobs and crew", "Invite crew to the crew app", true, "The owner approves"]);
    assert.deepEqual(line("send.proposal"), ["OLIVER", "Quotes and proposals", "Send proposals", true, "The owner approves"]);
    assert.deepEqual(line("template.create"), ["OLIVER", "Quotes and proposals", "Create proposal templates", false, "Done, with the consultant's name on it"]);
    assert.deepEqual(line("contact.add"), ["SPARK", "Contacts", "Add customers and contacts", false, "Done, with the consultant's name on it"]);
    assert.deepEqual(line("maps.measure"), ["SPARK", "Sales", "Measure a property on the map", false, "Done, on the consultant's look-ups"]);
    // The registry's own copy says the same when an older server sends no words.
    const bare = idaBlocks([]);
    const own = (kind) => bare.flatMap((b) => b.areas.flatMap((a) => a.lines)).find((l) => l.kind === kind);
    assert.equal(own("crew.add_contractor").inClient, "The owner approves");
    assert.equal(own("maps.measure").inClient, "Done, on the consultant's look-ups");
    assert.equal(own("read").inClient, null);
    assert.equal(bare.flatMap((b) => b.areas.flatMap((a) => a.lines)).some((l) => l.kind === "spark.contacts_update"), false, "replaced by Add customers and contacts");
  });

  test("drawn: the consultant column, the rows' words, never Always for an invite, Coming for the three Request 2 rows", async () => {
    const api = { ready: true, rules: async () => RULES.map(readRule), setRule: async () => null };
    const v = ui.mount("rules", { api });
    try {
      await settle();
      for (const p of ["oliver", "spark"]) await click(v.host.querySelector(`[data-ida-product-toggle="${p}"]`));
      assert.ok(all(v.host, "[data-in-client-head]").every((th) => text(th) === IN_CLIENT_HEAD));
      assert.equal(IN_CLIENT_HEAD, "When a consultant's IDA works in your business");
      const row = (kind) => v.host.querySelector(`tr[data-rule="${kind}"]`);
      const cells = (kind) => [text(row(kind).querySelector("th")).replace(/ ?Default$/, ""), text(row(kind).querySelector("[data-rule-in-client]"))];
      assert.deepEqual(cells("crew.add_contractor"), ["Add crew members and contractors", "The owner approves"]);
      assert.deepEqual(cells("crew.invite"), ["Invite crew to the crew app", "The owner approves"]);
      assert.deepEqual(cells("send.proposal"), ["Send proposals", "The owner approves"]);
      assert.deepEqual(cells("template.create"), ["Create proposal templates", "Done, with the consultant's name on it"]);
      assert.deepEqual(cells("contact.add"), ["Add customers and contacts", "Done, with the consultant's name on it"]);
      assert.deepEqual(cells("maps.measure"), ["Measure a property on the map", "Done, on the consultant's look-ups"]);
      // In your own business: Ask me first; an invite can never be Always (users and sign-in).
      const seg = (kind, mode) => row(kind).querySelector(`[data-rule-mode-button="${mode}"]`);
      assert.equal(seg("crew.add_contractor", "ask").getAttribute("aria-checked"), "true");
      assert.equal(seg("crew.invite", "ask").getAttribute("aria-checked"), "true");
      assert.equal(seg("crew.invite", "always").disabled, true);
      assert.equal(text(row("crew.invite").querySelector("[data-rule-limit]")), "Never Always: users and sign-in");
      for (const k of ["template.create", "contact.add", "maps.measure"]) assert.equal(text(row(k).querySelector("[data-rule-coming]")), "Coming", k);
      // A row the consultant column has nothing to say about is empty there.
      await click(v.host.querySelector('[data-ida-product-toggle="stella"]'));
      assert.equal(text(row("stella.match_payments").querySelector("[data-rule-in-client]")), "");
    } finally { v.unmount(); }
  });
});

// 19 Nov 2026 (D-OWNER-CARD-SEAT-WORDS): the owner's card no longer says "Approving adds one more seat to your bill"
// (approving does not buy a seat; the users cap refuses the add earlier where it is enforced). The How To says the same.
test("Gate B: the How To's Cost to you line makes no billing claim and says approving never buys a seat", async () => {
  const { HELP_TOPICS } = await import("../src/help/topics.ts");
  const t = HELP_TOPICS.find((x) => x.id === "approve-consultant-work");
  const all = JSON.stringify(t.sections);
  assert.match(all, /Your plan includes 1 crew seat and 2 are in use\. Approving never buys a seat/);
  assert.doesNotMatch(all, /seat to your bill|adds one more seat/);
});
