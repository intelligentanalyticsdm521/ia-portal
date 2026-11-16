// Ask your business, Phase 1: the Website chat card's settings (SPARK > Leads > Lead sources >
// Website chat), approved mockup walks/MOCKUP_ASK_YOUR_BUSINESS_2026-11-15.html (A1, A2).
//
//   1. src/lib/websiteChat.ts, pure: the card's defaults, what Save sends, the words a refusal
//      says, and the preview's settings, built by the SAME rules as LUMEN (services/chat/look.js
//      and intake.js). When the LUMEN checkout sits beside this one (C:/dev/iadm/rv-lumen) both
//      are run on the same input and must agree, so the preview cannot show what the site would not.
//   2. src/components/spark/WebsiteChatSettings.tsx RENDERED (esbuild + React + jsdom), clicked
//      like an owner, reading what it says and what it sends.
//
// Automation, not a walk. Brandon clicks it on the dev stack.
//
// MUTATION-CHECKED (15 Nov 2026, each broken by hand, the named test failed, then restored):
//   P1 savePayload stops sending reply_mode 'intake'      -> "Save sends every field, IDA Intake on"
//   P2 the IDA Basic lock names the wrong plan            -> "IDA Basic for websites is shown, locked"
//   P3 lookFrom's "?" header says the label                -> "the same face as LUMEN"
// Phase 2 (16 Nov 2026, IDA Basic for websites), each broken by hand, red, restored:
//   P4 savePayload sends reply_mode 'intake' always        -> "Phase 2: Save sends IDA Basic for websites"
//   P5 the card unlocks IDA Basic for a refused plan        -> "IDA Basic for websites is shown, locked"
//   P6 previewConfig opens with the topics in basic mode   -> "Phase 2: the preview opens with the first two of Your answers"

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import {
  cardStateFrom, savePayload, cardProblem, lookFrom, ctaFrom, previewConfig, previewDocument, topicsShown, answerFor, groupReply, pageButton, textOn, DEFAULT_WORDING,
  QUESTION_LIMITS, PERSON_LINE,
} from "../src/lib/websiteChat.ts";

const ROOT = new URL("../", import.meta.url);
const LUMEN_DIR = path.join(fileURLToPath(ROOT), "..", "rv-lumen", "src", "services", "chat");
const lumen = fs.existsSync(path.join(LUMEN_DIR, "look.js"))
  ? { look: createRequire(import.meta.url)(path.join(LUMEN_DIR, "look.js")), intake: createRequire(import.meta.url)(path.join(LUMEN_DIR, "intake.js")) }
  : null;

/* ═══ 1. pure ═══════════════════════════════════════════════════════════ */

test("a new business's card: Ask <business>, its logo, its colors, bottom right, every page, IDA Intake, the default wording", () => {
  const s = cardStateFrom({}, { phone: "641-430-4320" });
  assert.equal(s.nameMode, "ask");
  assert.equal(s.iconMode, "logo");
  assert.equal(s.color, null, "null = My Brand's primary");
  assert.equal(s.position, "right");
  assert.equal(s.pageRule, "all");
  assert.equal(s.ctaKind, "call", "a phone on the profile: Call");
  assert.equal(s.wording, DEFAULT_WORDING);
  assert.equal(DEFAULT_WORDING, "Book your consultation here.");
  assert.equal(cardStateFrom({}, {}).ctaKind, "custom", "no phone: their own button");
});

test("Save sends every field, IDA Intake on (P1); the owner's topic edits are hide and rename only", () => {
  const s = { ...cardStateFrom({}, {}), nameMode: "custom", customName: " Ask our snow team ", pageRule: "except", pages: ["/careers/"], ctaKind: "custom", ctaLabel: "Get a free quote", ctaUrl: "/contact/", topics: { "topic:/snow/": { hidden: true } } };
  const b = savePayload(s);
  assert.equal(b.reply_mode, "intake");
  assert.equal(b.custom_name, "Ask our snow team");
  assert.deepEqual(b.page_list, ["/careers/"]);
  assert.deepEqual(b.intake_topics, { "topic:/snow/": { hidden: true } });
  assert.deepEqual(savePayload({ ...s, pageRule: "all" }).page_list, [], "Every page: no list");
});

test("Phase 2: a new business starts on IDA Intake, Answer from my website on, Never quote a price off, limit 5; the saved row is read back", () => {
  const s = cardStateFrom({}, {});
  assert.deepEqual([s.replyMode, s.answerFromSite, s.noPrices, s.questionLimit], ["intake", true, false, 5]);
  const saved = cardStateFrom({ reply_mode: "basic", answer_from_site: false, no_prices: true, question_limit: 0 }, {});
  assert.deepEqual([saved.replyMode, saved.answerFromSite, saved.noPrices, saved.questionLimit], ["basic", false, true, 0]);
  assert.equal(cardStateFrom({ question_limit: 7 }, {}).questionLimit, 5, "a number the card does not offer reads as the default");
  assert.deepEqual(QUESTION_LIMITS, [3, 5, 10, 0]);
});

test("Phase 2: Save sends IDA Basic for websites (P4) with its settings", () => {
  const b = savePayload({ ...cardStateFrom({}, {}), replyMode: "basic", noPrices: true, questionLimit: 3, answerFromSite: false });
  assert.equal(b.reply_mode, "basic");
  assert.deepEqual([b.answer_from_site, b.no_prices, b.question_limit], [false, true, 3]);
  assert.equal(savePayload(cardStateFrom({}, {})).reply_mode, "intake");
});

test("Phase 2: the preview opens with the first two of Your answers (P6), answers like the website, counts to the limit", () => {
  const answers = [
    { id: 1, question: "Do you salt sidewalks too?", answer: "Yes. Salting is built in.", link: { url: "https://rollinginit.example/services/snow/", title: "Commercial Snow Removal" } },
    { id: 2, question: "Do you do seasonal contracts?", answer: "Seasonal or per push.", link: null },
    { id: 3, question: "How much does it cost?", answer: "Every property is quoted.", link: null },
  ];
  const c = previewConfig({ ...cardStateFrom({}, {}), replyMode: "basic", questionLimit: 3 }, { businessName: "Rolling In It", brand: {}, topics: [], answers });
  assert.deepEqual(c.intake.opening.buttons.map((b) => b.label), ["Do you salt sidewalks too?", "Do you do seasonal contracts?"]);
  assert.equal(c.intake.opening.node_id, "ida-basic");
  assert.equal(c.intake.placeholder, "Type a question");
  assert.equal(c.basic.limit, 3);
  assert.equal(c.basic.person_line, PERSON_LINE);
  assert.deepEqual(c.basic.answers[0].source, { url: "https://rollinginit.example/services/snow/", title: "Commercial Snow Removal" });
  const intakeOnly = previewConfig(cardStateFrom({}, {}), { businessName: "Rolling In It", brand: {}, topics: [], answers });
  assert.equal(intakeOnly.basic, null, "IDA Intake: no answers in the preview");
  assert.equal(intakeOnly.intake.placeholder, "Type what you need");
});

test("Save says what is missing, in words", () => {
  const base = cardStateFrom({}, {});
  assert.match(cardProblem({ ...base, nameMode: "custom", customName: "" }), /name for your chat/);
  assert.match(cardProblem({ ...base, iconMode: "mark", markUrl: "" }), /Upload your mark/);
  assert.match(cardProblem({ ...base, pageRule: "only", pages: [] }), /at least one page/);
  assert.match(cardProblem({ ...base, ctaKind: "custom", ctaLabel: "Go", ctaUrl: "" }), /words and its link/);
  assert.match(cardProblem({ ...base, ctaKind: "custom", ctaLabel: "Go", ctaUrl: "javascript:x" }), /https:\/\/ or \//);
  assert.equal(cardProblem({ ...base, ctaKind: "custom", ctaLabel: "Go", ctaUrl: "/contact/" }), null);
});

const CASES = [
  {},
  { nameMode: "custom", customName: "Ask IDA", position: "left", color: "#1A1A14" },
  { nameMode: "q", iconMode: "q", pageRule: "except", pages: ["/careers/", "privacy"] },
  { iconMode: "mark", markUrl: "https://cdn.example/m.png", ctaKind: "book", ctaUrl: "https://book.example/x/" },
  { ctaKind: "custom", ctaLabel: "Get a free quote", ctaUrl: "/contact/", wording: "Get your free quote here." },
];
const toLumenConfig = (s) => ({
  name_mode: s.nameMode, custom_name: s.customName, icon_mode: s.iconMode, mark_url: s.markUrl, color: s.color, position: s.position,
  page_rule: s.pageRule, page_list_json: JSON.stringify(s.pages), cta_kind: s.ctaKind, cta_label: s.ctaLabel, cta_url: s.ctaUrl, cta_wording: s.wording,
});

test("the same face and button as LUMEN (P3): the preview is drawn with what the website gets", { skip: lumen ? false : "the LUMEN checkout is not beside this one" }, () => {
  const brand = { color: "#3AAED4", logo_url: "https://cdn.example/rii.png" };
  for (const c of CASES) {
    const s = { ...cardStateFrom({}, { phone: "641-430-4320" }), ...c };
    assert.deepEqual(lookFrom(s, "Rolling In It", brand), lumen.look.lookFor({ config: toLumenConfig(s), businessName: "Rolling In It", brand }), JSON.stringify(c));
    assert.deepEqual(ctaFrom(s, "641-430-4320", "rollinginit.example"), lumen.look.ctaFor({ config: toLumenConfig(s), phone: "641-430-4320", domain: "rollinginit.example" }), JSON.stringify(c));
  }
  for (const [label, url] of [["Commercial Snow Removal", "https://x.example/snow/"], ["SEO Services", null], ["Web Design.", "https://x.example/#web"]]) {
    for (const biz of ["Intelligent Analytics", null, "A business name far too long to read well in one sentence"]) {
      assert.equal(answerFor(label, biz), lumen.intake.answerFor({ label, url }, biz));
      assert.equal(groupReply(label, biz), lumen.intake.groupReply(label, biz));
    }
    assert.deepEqual(pageButton(label, url), lumen.intake.pageButton({ label, url }));
  }
  assert.equal(textOn("#FEC82C"), lumen.look.textOn("#FEC82C"));
});

test("the preview's settings: the topics with hide and rename, Something else, the card, Powered by IDA AI", () => {
  const found = [
    { key: "topic:/snow/", id: "t1", found: "Commercial Snow Removal", label: "Commercial Snow Removal", url: "https://x.example/snow/", hidden: false, answer: "", words: "" },
    { key: "topic:/salt/", id: "t2", found: "Salting", label: "Salting", url: "https://x.example/salt/", hidden: false, answer: "", words: "" },
  ];
  const s = { ...cardStateFrom({}, {}), topics: { "topic:/snow/": { label: "Snow plowing" }, "topic:/salt/": { hidden: true } } };
  assert.deepEqual(topicsShown(found, s).map((t) => [t.label, t.hidden]), [["Snow plowing", false], ["Salting", true]]);
  const cfg = previewConfig(s, { businessName: "Rolling In It", brand: { color: "#3AAED4" }, phone: "641-430-4320", topics: found });
  assert.deepEqual(cfg.intake.opening.buttons.map((b) => b.label), ["Snow plowing", "Something else"]);
  assert.equal(cfg.intake.topics[0].answer, "Yes, Rolling In It offers Snow plowing.", "the owner's own words and casing, the business named, no address");
  assert.deepEqual(cfg.intake.topics[0].page, { id: "page", label: "See Snow plowing", type: "link", url: "https://x.example/snow/" });
  const grouped = [
    { ...found[0], group: "Digital Presence", group_id: "g1" }, { ...found[1], group: "Digital Marketing", group_id: "g2" },
  ];
  const g = previewConfig(cardStateFrom({}, {}), { businessName: "Rolling In It", brand: {}, topics: grouped });
  assert.deepEqual(g.intake.opening.buttons.map((b) => b.label), ["Digital Presence", "Digital Marketing", "Something else"], "two groups: the groups first");
  assert.equal(g.intake.groups[0].reply, "Here's what Rolling In It offers in Digital Presence:");
  assert.equal(cfg.powered.words, "Powered by IDA AI");
  assert.equal(cfg.greeting, "Hi! What do you need?");
  const doc = previewDocument("https://lumen.example/", cfg, true, "Rolling </script> In It");
  assert.match(doc, /<script src="https:\/\/lumen\.example\/api\/v1\/chat-widget\.js" data-api="https:\/\/lumen\.example" data-site="preview" data-preview="1"><\/script>/);
  assert.equal((doc.match(/<\/script>/g) || []).length, 2, "a business's words cannot close the settings script");
});

/* ═══ 2. rendered ═══════════════════════════════════════════════════════ */

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "HTMLIFrameElement", "Node", "Event", "MouseEvent", "KeyboardEvent"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

const api = { calls: [], answer: async () => ({}) };
globalThis.__chatApi = api;

const stubs = {
  name: "stubs",
  setup(b) {
    const map = {
      "hooks/useSparkApi": `const call = (m) => async (p, body) => { const a = globalThis.__chatApi; a.calls.push({ method: m, path: p, body }); return a.answer(m, p, body); };
        const fns = { get: call("GET"), post: call("POST"), put: call("PUT"), patch: call("PATCH"), del: call("DELETE"), ready: true };
        export function useSparkApi() { return fns; }`,
      "brand/BrandKitProvider": `const kit = { colours: { primary: "#3AAED4", secondary: "#F07820", accent: "#1A1A14" }, logo_url: "https://cdn.example/rii.png" };
        export function useBrandKit() { return { kit, loaded: true }; }`,
      "auth/useAccessToken": `export function useActiveAccount() { return { username: "owner@example.com" }; }`,
      "lib/clientTenantContext": `export function useClientTenantIdOverride() { return null; }`,
      "lib/mediaUploadTransport": `export async function uploadBrandAsset() { return { url: "https://cdn.example/mark.png" }; }`,
      "lib/sparkApi": `export const SPARK_API_BASE = "https://lumen.example";`,
    };
    b.onResolve({ filter: /(hooks\/useSparkApi|brand\/BrandKitProvider|auth\/useAccessToken|lib\/clientTenantContext|lib\/mediaUploadTransport|lib\/sparkApi)$/ }, (a) => ({ path: Object.keys(map).find((k) => a.path.endsWith(k)), namespace: "stub" }));
    b.onResolve({ filter: /^@azure\/msal-react$/ }, () => ({ path: "msal", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "msal" ? "export function useMsal() { return { instance: {} }; }" : map[a.path], loader: "js" }));
  },
};

let ui;
before(async () => {
  const built = await createRequire(new URL("package.json", ROOT))("esbuild").build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { WebsiteChatSettings } from "./src/components/spark/WebsiteChatSettings.tsx";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(WebsiteChatSettings, props)); });
          return { host, unmount: () => act(() => root.unmount()) };
        }`,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "website-chat-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
async function click(el) { await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(input, value) {
  const proto = input.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await ui.act(async () => { Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value); input.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(); });
}
function text(el) {
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const button = (host, words) => [...host.querySelectorAll("button")].find((b) => text(b) === words);
const radio = (host, words) => [...host.querySelectorAll("label")].find((l) => text(l) === words)?.querySelector("input");

const SITE = { site_id: "5b7c1f00-0000-4000-8000-0000000000d1", kind: "arion_site", label: "rollinginit.example", domain: "rollinginit.example" };
const META = { business_name: "Rolling In It", phone: "641-430-4320", default_wording: "Book your consultation here.", ack_preview: "Thanks, we've got that." };
const TOPICS = [
  { key: "topic:/services/snow/", id: "t1", found: "Commercial Snow Removal", label: "Commercial Snow Removal", url: "https://rollinginit.example/services/snow/", hidden: false, answer: "Yes, Rolling In It offers Commercial Snow Removal.", group: "Digital Presence", group_id: "g1" },
  { key: "topic:/services/salting/", id: "t2", found: "Salting and De-icing", label: "Salting and De-icing", url: "https://rollinginit.example/services/salting/", hidden: false, answer: "" },
];

const ANSWERS = [
  { id: 11, question: "Do you salt sidewalks too?", answer: "Yes. Salting and de-icing are built into every commercial snow visit.", link: { url: "https://rollinginit.example/services/snow/", title: "Commercial Snow Removal" } },
];
const PAGES = [{ url: "https://rollinginit.example/", title: "Rolling In It" }, { url: "https://rollinginit.example/service-area/", title: "Service Area" }];

async function mountCard(site = SITE, topics = TOPICS, meta = META) {
  api.calls = [];
  let nextId = 20;
  api.answer = async (m, p, body) => {
    if (m === "GET" && p.endsWith("/intake")) return { data: topics };
    if (m === "GET" && p.endsWith("/answers")) return { data: ANSWERS };
    if (m === "GET" && p.endsWith("/pages")) return { data: PAGES };
    if (m === "POST" && p.endsWith("/answers")) return { data: { id: nextId++, question: body.question, answer: body.answer, link: body.link_url ? { url: body.link_url, title: body.link_title } : null } };
    if (m === "DELETE") return { data: { removed: true } };
    if (m === "GET" && p.includes("booking-pages")) throw new Error("SPARK API 403: {}");
    if (m === "PUT") return { data: {} };
    return {};
  };
  let card;
  await ui.act(async () => { card = ui.mount({ site, meta, onSaved: () => {} }); await ticks(); });
  await ui.act(async () => { await ticks(); });
  return card;
}

test("the sections in the mockup's order, under the website", async () => {
  const card = await mountCard();
  try {
    const heads = [...card.host.querySelectorAll("h4")].map(text);
    assert.deepEqual(heads, ["Look (your white label)", "How your chat replies", "Your button and wording", "IDA Intake: what visitors can pick", "IDA Basic for websites", "Live preview"]);
    const words = text(card.host);
    for (const w of ["Name on the bubble", "Ask Rolling In It", "A name I choose", "Just a ?", "Icon", "My logo (from My Brand)", "Upload a mark", "Color", "Pick another color", "Greeting", "Where on the screen", "Bottom right", "Bottom left", "Pages it shows on", "Every page except these", "Powered by IDA AI", "Always shown", "Call uses your phone from your profile: 641-430-4320", "Your wording", "Book your consultation here."]) {
      assert.ok(words.includes(w), `the card says "${w}"`);
    }
    assert.equal(/tenant|credits|\u2014/i.test(words), false, "never tenant or credits, no em dash");
  } finally { card.unmount(); }
});

test("IDA Basic for websites is shown, locked (P2, P5) on a plan without it: IDA Intake picked, the plan lock card with SPARK Pro", async () => {
  const card = await mountCard(SITE, TOPICS, { ...META, basic: { state: "refused", needs: "SPARK Pro" } });
  try {
    const words = text(card.host);
    assert.ok(words.includes("Not in your plan"));
    assert.ok(words.includes("Upgrade to SPARK Pro to turn it on."));
    assert.ok(words.includes("Your chat keeps working as IDA Intake until then."));
    assert.equal(card.host.querySelector('[aria-disabled="true"]') !== null, true, "the mode card cannot be picked");
    assert.equal(radio(card.host, "IDA Basic for websites SPARK PRO"), undefined, "no radio to pick it");
    assert.equal(card.host.querySelector("[data-your-answers]"), null, "no editor behind the lock");
    await click(button(card.host, "Save"));
    assert.equal(api.calls.find((c) => c.method === "PUT").body.reply_mode, "intake");
  } finally { card.unmount(); }
});

test("Phase 2 on SPARK Pro: pick IDA Basic for websites, add and remove an answer, Never quote a price, the limit, and Save sends it", async () => {
  const card = await mountCard(SITE, TOPICS, { ...META, basic: { state: "allowed", usage_percent: 21, default_limit: 5 } });
  try {
    const words = text(card.host);
    assert.ok(words.includes("Off. Your chat uses IDA Intake. Pick IDA Basic for websites above to answer typed questions."));
    assert.ok(words.includes("This month: 21% used"));
    assert.ok(words.includes("1 unit of AI usage per answer. Buttons and IDA Intake use none."));
    assert.ok(words.includes("Do you salt sidewalks too?") && words.includes("Link: Commercial Snow Removal"), "Your answers, with their page");
    const pick = [...card.host.querySelectorAll('input[type="radio"]')].find((r) => text(r.closest("label")).startsWith("IDA Basic for websites"));
    await click(pick);
    assert.equal(card.host.querySelector("[data-basic-off]"), null, "on: the Off line goes");
    await click(button(card.host, "+ Add an answer"));
    await type(card.host.querySelector('input[aria-label="The question"]'), "What areas do you serve?");
    await type(card.host.querySelector('textarea[aria-label="Your answer"]'), "The Des Moines metro.");
    const sel = card.host.querySelector('select[aria-label="The page this answer links to"]');
    await ui.act(async () => { sel.value = "https://rollinginit.example/service-area/"; sel.dispatchEvent(new window.Event("change", { bubbles: true })); await ticks(); });
    await click(button(card.host, "Add"));
    const posted = api.calls.find((c) => c.method === "POST");
    assert.equal(posted.path, `/api/v1/chat/sites/${SITE.site_id}/answers`);
    assert.deepEqual(posted.body, { question: "What areas do you serve?", answer: "The Des Moines metro.", link_url: "https://rollinginit.example/service-area/", link_title: "Service Area" });
    assert.ok(text(card.host).includes("Link: Service Area"));
    await click(card.host.querySelector('button[aria-label="Remove Do you salt sidewalks too?"]'));
    assert.equal(api.calls.find((c) => c.method === "DELETE").path, `/api/v1/chat/sites/${SITE.site_id}/answers/11`);
    await click(card.host.querySelector('input[aria-label="Never quote a price"]'));
    await click(radio(card.host, "3"));
    await click(button(card.host, "Save"));
    const put = api.calls.find((c) => c.method === "PUT");
    assert.deepEqual([put.body.reply_mode, put.body.no_prices, put.body.question_limit, put.body.answer_from_site], ["basic", true, 3, true]);
  } finally { card.unmount(); }
});

test("the topics are the website's: shown with each answer, hide and rename only, then Save sends them with the look", async () => {
  const card = await mountCard();
  try {
    const words = text(card.host);
    assert.ok(words.includes("Yes, Rolling In It offers Commercial Snow Removal. Then a button: See Commercial Snow Removal"));
    assert.equal(card.host.querySelector("[data-intake-group]")?.textContent, "Digital Presence", "grouped the way the menu groups them");
    assert.equal(/https?:\/\//.test(text(card.host.querySelector('[data-tour="chat-intake"]'))), false, "never a raw address");
    assert.ok(words.includes("Something else"));
    assert.equal(button(card.host, "+ Add a topic"), undefined, "no topic is typed in");
    const show = card.host.querySelector('input[aria-label="Show Salting and De-icing"]');
    await click(show);
    await type(card.host.querySelector('input[aria-label="Name for Commercial Snow Removal"]'), "Snow plowing");
    assert.ok(text(card.host).includes("Yes, Rolling In It offers Snow plowing."), "the answer follows the new name");
    await click(radio(card.host, "Just a ?"));
    await type(card.host.querySelector('textarea[aria-label="Greeting"]'), "Hi! Ask us about snow.");
    await click(button(card.host, "Save"));
    const put = api.calls.find((c) => c.method === "PUT");
    assert.equal(put.path, `/api/v1/chat/sites/${SITE.site_id}`);
    assert.equal(put.body.name_mode, "q");
    assert.equal(put.body.reply_mode, "intake");
    assert.equal(put.body.greeting, "Hi! Ask us about snow.");
    assert.deepEqual(put.body.intake_topics, { "topic:/services/salting/": { hidden: true }, "topic:/services/snow/": { label: "Snow plowing" } });
    assert.ok(text(card.host).includes("Saved. Your website shows it on the next page load."));
  } finally { card.unmount(); }
});

test("My own button needs its words and link; the refusal is said beside Save, nothing is sent", async () => {
  const card = await mountCard(SITE, []);
  try {
    await click(radio(card.host, "My own button"));
    await click(button(card.host, "Save"));
    assert.equal(api.calls.filter((c) => c.method === "PUT").length, 0);
    assert.ok(text(card.host).includes("Give your own button its words and its link."));
    assert.ok(text(card.host).includes("No products or services found yet. Publish your website in Website Studio"), "a hosted site with no index yet says how to get topics");
  } finally { card.unmount(); }
});

test("the live preview is the website's own file in preview mode", async () => {
  const card = await mountCard();
  try {
    const frame = card.host.querySelector("iframe");
    const doc = frame.getAttribute("srcdoc") || frame.srcdoc;
    assert.match(doc, /https:\/\/lumen\.example\/api\/v1\/chat-widget\.js/);
    assert.match(doc, /data-preview="1"/);
    assert.ok(text(card.host).includes("The preview is drawn by the same code your website loads"));
  } finally { card.unmount(); }
});

test("a website we do not host: topics come from a hosted site; the rest of the card is the same", async () => {
  const card = await mountCard({ ...SITE, kind: "chat_property", domain: null }, []);
  try {
    assert.ok(text(card.host).includes("Topics come from a website we host."));
    assert.ok(text(card.host).includes("Look (your white label)"));
  } finally { card.unmount(); }
});
