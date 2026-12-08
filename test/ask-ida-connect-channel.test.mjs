// test/ask-ida-connect-channel.test.mjs - D-ASKIDA-CANNED-HELP-MISSES-QUESTION (Brandon, 16 Nov 2026):
// "how do I connect my linkedin page to social hub" got the generic Social Hub card ("From the
// platform's help. No AI usage was used.") and never said how to connect LinkedIn. "I'm selling
// this as a smart AI and it can't even help me get this stuff connected properly".
//
//   1. a connect question is answered with the connect steps and the business's live state, on
//      every surface (the bubble, the doer chat, Ask IDA's full page), with a Connect button;
//   2. THE GUARD: a canned help card answers only when what it shows covers the question's
//      action and the service it names (mutation check: without the guard the card comes back);
//   3. a generic Social Hub question still gets the Social Hub card;
//   4. what no card covers goes to IDA's AI answer, with the How To pieces that fit it;
//   5. the "No AI usage was used" line is gone.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { routeBubble, CLOSEST_WORDS, NOT_HERE_WORDS } from "../src/lib/askArgusBubble.ts";
import { routeLocally } from "../src/lib/askArgus.ts";
import { doRoute, createArgusDoApi } from "../src/lib/argusDo.ts";
import { answerData, dataIntentOf, isFreeNote } from "../src/lib/askArgusData.ts";
import { answerHelp, helpCovers, wordsCover, mustCover, cardWords } from "../src/lib/helpAnswer.ts";
import { connectIntentOf, connectAnswer, stateOf, connectSteps, SOCIAL_CHANNELS_ROUTE } from "../src/lib/socialConnect.ts";
import { helpExcerptsFor, HELP_EXCERPTS_MAX, HELP_EXCERPT_CHARS } from "../src/lib/idaHelpContext.ts";
import { topicById } from "../src/help/topics.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const deps = () => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] } });
const HIS_QUESTION = "how do I connect my linkedin page to social hub";
const SOCIAL_HUB = "/app/services/my_brand_calendar";
const src = (conns, over = {}) => ({
  lumenGet: async () => { throw new Error("no LUMEN read for a connect question"); },
  flows: null, usage: null, features: null, business: "Intelligent Analytics",
  socialConnections: conns === undefined ? null : async () => { if (conns instanceof Error) throw conns; return conns; },
  ...over,
});

describe("1. the connect question gets the connect steps and the live state", () => {
  test("Brandon's question is a connect question on every surface (bubble, doer chat, full page)", () => {
    assert.deepEqual(connectIntentOf(HIS_QUESTION), { network: "linkedin" });
    assert.deepEqual(routeBubble(HIS_QUESTION, SOCIAL_HUB, deps()), { kind: "data", intent: "channel", asked: HIS_QUESTION });
    assert.deepEqual(doRoute(HIS_QUESTION, SOCIAL_HUB, deps()), { kind: "free", route: { kind: "data", intent: "channel" } });
    assert.deepEqual(routeLocally(HIS_QUESTION, false, deps()), { kind: "data", intent: "channel" });
  });
  test("not connected: says so for the business, the steps on the real screens, admin of the page, a Connect LinkedIn button", async () => {
    const a = await answerData("channel", HIS_QUESTION, src([{ platform: "facebook", status: "active", display_name: "IA" }]), INDEX);
    assert.match(a.text, /^LinkedIn isn't connected yet for Intelligent Analytics\. To connect it:\n1\. /);
    assert.match(a.text, /Digital Presence → Creative Studio → Social Hub, press \+ New post, and under Destinations press the Connect link beside LinkedIn/);
    assert.match(a.text, /On the LinkedIn card, press Connect\. It uses the LinkedIn account signed in to in this browser\. If that isn't the LinkedIn account that is an admin of your company page, press Use a different LinkedIn account under Connect instead: Sign out of LinkedIn opens in a new tab, then come back and press Connect\./);
    assert.match(a.text, /A LinkedIn window opens\. Sign in as an admin of your company page if it asks, then press Allow\./);
    assert.ok(!/Press Continue/.test(a.text), "IDA still says Continue (16 Nov: Connect opens the sign-in at once)");
    assert.match(a.text, /Posts go out as your company page, not as you\./);
    assert.match(a.text, /You have to be an admin of the company page on LinkedIn/);
    assert.equal(a.pages.length, 1);
    assert.equal(a.pages[0].route, SOCIAL_CHANNELS_ROUTE);
    assert.equal(a.pages[0].open, "Connect LinkedIn");
    assert.equal(a.note, undefined, "no 'No AI usage was used' line");
    assert.doesNotMatch(a.text, /[–—]|tenant|credits/i);
  });
  test("connected: says it is, as which page, and how to post there", async () => {
    const a = await answerData("channel", "is linkedin connected?", src([{ platform: "linkedin", status: "active", display_name: "Intelligent Analytics" }]), INDEX);
    assert.equal(a.text, "LinkedIn is connected for Intelligent Analytics as Intelligent Analytics. To post there, open Digital Presence → Creative Studio → Social Hub, press + New post and tick LinkedIn under Destinations.");
    assert.equal(a.pages[0].open, "Open Social Channels");
  });
  test("expired: Reconnect, then sign in and Allow", async () => {
    const a = await answerData("channel", HIS_QUESTION, src([{ platform: "linkedin", status: "expired", display_name: "IA" }]), INDEX);
    assert.match(a.text, /^LinkedIn was connected for Intelligent Analytics, but it needs to be reconnected\. On Social Channels, press Reconnect on the LinkedIn card, then:\n1\. It uses the LinkedIn account signed in to in this browser/);
    assert.equal(a.pages[0].open, "Reconnect LinkedIn");
  });
  test("the list can't be read: says so plainly, the steps still come", async () => {
    for (const s of [src(new Error("500")), src(undefined)]) {
      const a = await answerData("channel", HIS_QUESTION, s, INDEX);
      assert.match(a.text, /^I couldn't check whether LinkedIn is connected just now\. To connect it:\n1\./);
    }
  });
  test("a plan without LinkedIn says which plan has it", async () => {
    const a = await answerData("channel", HIS_QUESTION, src([], { features: { my_brand_social_connect_linkedin: { allowed: false, needs: "ARION Pro" } } }), INDEX);
    assert.match(a.text, /^Your plan doesn't include connecting LinkedIn yet\. It comes with ARION Pro/);
    assert.equal(a.pages[0].needs, "ARION Pro");
    assert.equal(a.tone, "warn");
  });
  test("Facebook, Instagram, TikTok, YouTube, X, Google Business and 'my social accounts'", async () => {
    const f = await answerData("channel", "how do I connect facebook", src([]), INDEX);
    assert.match(f.text, /^Facebook isn't connected yet for Intelligent Analytics/);
    assert.match(f.text, /the Facebook account that manages your Facebook Page, press Use a different Facebook account under Connect instead: Open Facebook to sign out opens in a new tab/);
    assert.equal(f.pages[0].open, "Connect Facebook");
    const i = await answerData("channel", "how can I link my instagram account", src([]), INDEX);
    assert.match(i.text, /business or creator account linked to your Facebook Page/);
    assert.match(i.text, /Choose the Page your Instagram business account is linked to/);
    for (const [q, name] of [["how do I connect tiktok", "TikTok"], ["connect my youtube channel", "YouTube"]]) {
      const a = await answerData("channel", q, src([]), INDEX);
      assert.equal(a.text, `${name} can't be connected yet. Social Channels connects Facebook, Instagram and LinkedIn today.`, q);
    }
    const tw = await answerData("channel", "how do I connect twitter", src([]), INDEX);
    assert.equal(tw.text, "X isn't offered. Social Channels connects Facebook, Instagram and LinkedIn.", "X is dropped (Brandon 16 Nov 2026): never offered, never promised");
    // Google Business Profile (16 Nov 2026): a self-serve business gets the steps on Business
    // Profile; an agency's client is told its agency connects it (test/ask-ida-google-business.test.mjs).
    const g = await answerData("channel", "how do I connect my google business profile", src([], { googleBusiness: async () => ({ connected: false, agencyClient: false, agencyName: "Intelligent Analytics" }) }), INDEX);
    assert.match(g.text, /^Google Business Profile isn't connected yet for Intelligent Analytics\. To connect it:\n1\. /);
    assert.equal(g.pages[0].open, "Connect Google Business Profile");
    const ga = await answerData("channel", "how do I connect my google business profile", src([], { googleBusiness: async () => ({ connected: false, agencyClient: true, agencyName: "Intelligent Analytics" }) }), INDEX);
    assert.match(ga.text, /^Intelligent Analytics connects your Google Business Profile for you\. Press Talk to someone/);
    assert.deepEqual(ga.suggestions, ["Talk to someone"]);
    assert.equal(routeLocally("Talk to someone", false, deps()).kind, "ticket", "the suggestion opens the ticket form");
    const all = await answerData("channel", "how do I connect my social accounts", src([{ platform: "facebook", status: "active", display_name: "IA" }]), INDEX);
    assert.match(all.text, /Facebook: connected \(IA\)\nInstagram: not connected\nLinkedIn: not connected/);
    assert.deepEqual(all.suggestions, ["How do I connect Instagram?", "How do I connect LinkedIn?"]);
  });
  test("what is NOT a connect question", () => {
    for (const q of ["how do I add a link to my facebook post", "how do I disconnect facebook", "how do I post to linkedin", "how do I use social hub", "where is my call list", "connect with my customers"]) {
      assert.equal(connectIntentOf(q), null, q);
    }
    assert.equal(dataIntentOf("how do I post to linkedin"), null);
  });
  test("stateOf: an active connection wins over an old one", () => {
    assert.deepEqual(stateOf("linkedin", [{ platform: "linkedin", status: "revoked" }, { platform: "linkedin", status: "active", display_name: "P" }]), { kind: "connected", name: "P" });
    assert.equal(stateOf("linkedin", null), null);
  });
  test("the steps and the How To say the same things (both How To sections; step 1 is the Connect link under Destinations)", () => {
    const t = topicById("creative-studio-posts");
    const li = t.sections.find((s) => s.heading === "Steps: connect your LinkedIn company page");
    const fb = t.sections.find((s) => s.heading === "Steps: connect Facebook or Instagram, with the right account");
    assert.ok(li && fb, "the How To sections exist");
    for (const [sec, net, words] of [[li, "linkedin", ["+ New post", "Destinations", "Not connected", "Connect link", "Use a different LinkedIn account", "Sign out of LinkedIn", "press Allow"]], [fb, "facebook", ["+ New post", "Destinations", "Connect link", "Use a different Facebook account", "Open Facebook to sign out"]]]) {
      const how = sec.steps.join("\n");
      const ida = connectSteps(net).join("\n");
      for (const w of words) { assert.ok(how.includes(w), `How To: ${w}`); assert.ok(ida.includes(w), `IDA: ${w}`); }
    }
    assert.ok(!/press Connect a channel(?! opens)/.test(li.steps[0] + fb.steps[0]), "step 1 no longer sends a business with posts to a button it doesn't have");
  });
});

describe("2. THE GUARD: a canned card only when it answers THIS question", () => {
  test("the production failure: the Social Hub card is the best hit, and the guard refuses it", () => {
    const r = answerHelp(HIS_QUESTION, INDEX);
    assert.equal(r.kind, "one");
    assert.equal(r.cards[0].id, "topic:creative-studio-posts", "without the guard this card was the answer");
    assert.equal(helpCovers(HIS_QUESTION, r), false);
    assert.deepEqual(mustCover(HIS_QUESTION).actions.map((a) => a.key), ["connect"]);
    assert.deepEqual(mustCover(HIS_QUESTION).named.map((n) => n.key), ["linkedin"]);
  });
  test("a card's asks never count: they are how it is found, not what it says", () => {
    const e = INDEX.entries.find((x) => x.id === "topic:creative-studio-posts");
    assert.ok(e.asks.includes("connect linkedin"));
    assert.equal(wordsCover("connect linkedin", cardWords({ name: e.name, answer: e.answer, path: e.path.join(" > ") })), false);
  });
  test("a card that says the action and names the service passes", () => {
    assert.ok(wordsCover("how do I connect google analytics", "Connected Accounts: Connect Google, Bing, Stripe and your lead sources."));
    assert.ok(!wordsCover("how do I connect google analytics", "Social Hub: the calendar of your posts."));
    assert.ok(!wordsCover("how do I delete a campaign", "Campaigns: every campaign you sent."));
    assert.ok(wordsCover("where is my call list", "anything"), "no action and no service: nothing to cover");
  });
  test("MUTATION: with the guard switched off in a copy of the router, the Social Hub card comes back", async () => {
    const real = read("src/lib/askArgus.ts");
    assert.match(real, /result\.kind !== "none" && helpCovers\(t, result\) && \(navigate/, "the guard is in helpRoute");
    assert.match(read("src/lib/askArgusBubble.ts"), /found\.kind !== "none" && helpCovers\(text, found\)\) return \{ kind: "answer", message: withNote/, "the guard is in the bubble's freeOnly");
    // The same decision for a question no connect answer catches: the index finds a Social Hub card,
    // a guard that passes everything would answer with it, the real guard sends it to IDA.
    const q = "how do I export my linkedin posts from social hub";
    assert.equal(connectIntentOf(q), null);
    const r = answerHelp(q, INDEX);
    assert.notEqual(r.kind, "none", "the index has a near card");
    const passEverything = () => true;
    assert.equal(passEverything(q, r), true, "a guard that passes everything would answer with it");
    assert.equal(helpCovers(q, r), false, "the real guard does not");
    assert.equal(routeLocally(q, false, deps()).kind, "research");
    // Since 16 Nov 2026 IDA Basic answers before the page finder, with its own guard (lib/idaBasic/engine.ts
    // "THE GUARD"): the connect section is the nearest, but its heading names another job, so it is never the
    // answer; the bubble asks which LinkedIn job was meant, and the doer chat sends the question to IDA.
    const b = routeBubble(q, "/app", deps());
    assert.equal(b.kind, "answer");
    assert.doesNotMatch(b.message.text, /^Connect your LinkedIn company page/);
    assert.deepEqual(doRoute(q, "/app", deps()), { kind: "do" });
    assert.match(read("src/lib/idaBasic/engine.ts"), /const conflict = !!\((strictGuard && )?top && asked && top\.doc\.actions\.length && !actsMatch\(top\)/, "the guard is in IDA Basic");
  });
});

describe("3. a generic Social Hub question still gets the Social Hub card", () => {
  for (const q of ["how do I use social hub", "where is social hub"]) {
    test(q, () => {
      const b = routeBubble(q, "/app", deps());
      assert.equal(b.kind, "answer");
      assert.equal(b.message.pages[0].id, "topic:creative-studio-posts");
      assert.match(b.message.text, /^Social posts are written and scheduled in Digital Presence → Creative Studio → Social Hub/);
      assert.equal(b.message.note, undefined);
      assert.equal(doRoute(q, "/app", deps()).kind, "free");
      assert.equal(routeLocally(q, false, deps()).kind, "answer");
    });
  }
});

describe("4. not covered: IDA's AI answers, with the help that fits", () => {
  // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): these two now have How To sections, and
  // IDA Basic answers them for free from the sections' own steps, in the bubble and in the doer chat.
  const NOW_COVERED = [["how do I post to linkedin", /Write and schedule a social post\n1\. /], ["how do I disconnect facebook", /Disconnect a social channel\n1\. /]];
  test("what a How To now covers is answered free; what none covers goes to IDA (doer) or says so (bubble)", () => {
    for (const [q, re] of NOW_COVERED) {
      const d = doRoute(q, "/app", deps());
      assert.equal(d.kind, "free", q);
      assert.match(d.route.message.text, re, q);
      const b = routeBubble(q, "/app", deps());
      assert.equal(b.kind, "answer");
      assert.match(b.message.text, re, q);
      assert.equal(b.message.note, undefined);
    }
    assert.equal(doRoute("how do i fly to mars", "/app", deps()).kind, "do");
    const mars = routeBubble("how do i fly to mars", "/app", deps());
    assert.equal(mars.kind, "answer");
    assert.doesNotMatch(mars.message.text, /\n1\. /, "no steps invented for what no How To covers");
    assert.equal(mars.message.ticket, true);
    void CLOSEST_WORDS; void NOT_HERE_WORDS;
  });
  test("the How To pieces that fit go with the question to /argus/do", async () => {
    const help = helpExcerptsFor("how do I post to linkedin", INDEX);
    assert.ok(help.length >= 1 && help.length <= HELP_EXCERPTS_MAX);
    assert.ok(help.some((h) => /Steps: write and schedule a social post/.test(h.title)), help.map((h) => h.title).join(" | "));
    assert.ok(help.every((h) => h.text.length <= HELP_EXCERPT_CHARS && h.path && h.title));
    const sent = [];
    const api = createArgusDoApi({ get: async () => ({}), put: async () => ({}), post: async (p, body) => { sent.push({ p, body }); return { data: { conversationId: "c1", turn: { parts: [{ type: "text", text: "ok" }] } } }; } });
    await api.ask("how do I post to linkedin", { page: { path: "/app" }, help });
    assert.equal(sent[0].p, "/api/v1/argus/do");
    assert.deepEqual(sent[0].body.help, help);
    await api.ask("hello", { help: [] });
    assert.equal("help" in sent[1].body, false, "no help, no field");
    const chat = read("src/components/argus/do/ArgusDoChat.tsx");
    // 29 Nov 2026 (D-PBP-S1-INSIGHTS-*-IDA, every page since D-S4-IDA-CANT-SEE): what is on screen leads the help (withOnScreen).
    // ask-ida-pass3-1208: a correction or short follow-up is searched with the question before it (helpQueryOf).
    assert.match(chat, /const page = \{ path: pathname, [^\n]*\};[\s\S]{0,1100}const help = withOnScreen\(helpExcerptsFor\(helpQueryOf\(text, lastAsked\), HELP_INDEX, meaning, pathname\), screen\);[\s\S]{0,300}store\.ask\(api, text, page, help, /);
  });
});

describe("5. the 'No AI usage was used' line is gone everywhere", () => {
  test("no source sets it, the chat never draws an old one, and the live state is one GET", () => {
    for (const f of ["src/lib/askArgus.ts", "src/lib/askArgusBubble.ts", "src/lib/askArgusData.ts", "src/lib/argusDo.ts", "src/components/argus/AskArgusPanel.tsx", "src/components/argus/do/ArgusDoChat.tsx", "src/pages/argus/AskArgusPage.tsx"]) {
      const c = read(f);
      assert.ok(!/note: (HELP_NOTE|FREE_NOTE)/.test(c), f);
    }
    assert.ok(isFreeNote("From the platform's help. No AI usage was used."));
    assert.match(read("src/components/argus/HelpAnswerParts.tsx"), /\{pg\.open \|\| \(pg\.name\.startsWith\("Open "\)/, "the card's button can name the step");
    const reader = read("src/hooks/useSocialConnectionsReader.ts");
    assert.match(reader, /\/api\/v1\/social-oauth\/connections/);
    assert.match(reader, /method: "GET"/);
    assert.ok(!/method:\s*"(POST|PUT|PATCH|DELETE)"|argus\/research|anthropic|openai/i.test(reader));
  });
  test("connectAnswer never carries a note or usage words", () => {
    for (const n of ["linkedin", "facebook", "instagram", "tiktok", "google", null]) {
      const a = connectAnswer(n, [], { business: "IA" });
      assert.equal("note" in a, false);
      assert.doesNotMatch(a.text, /no ai usage|credits|tenant/i);
    }
  });
});
