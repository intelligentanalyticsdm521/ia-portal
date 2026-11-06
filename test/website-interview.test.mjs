// test/website-interview.test.mjs - the pure half of the website interview, the
// shop and the read-back (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06, approved
// 6 Nov 2026; src/arion/build/buildInterview.ts), the interview call and the
// new build inputs (buildApi.ts), and the draft keeping them through a refresh.
//
// Mutations run by hand (6 Nov 2026), each turned this file red, then restored:
//   M1 questionMeter counts `asked` instead of `asked + 1`          -> "Question n of about 6"
//   M2 cleanAnswer keeps 5 quick picks                              -> "at most 4 quick picks"
//   M3 shouldTickShop drops the `allowed` check                     -> "Shop is ticked only when wanted AND on the plan"
//   M4 pageLocked ignores the prefill's `locked`                    -> "the prefill decides the lock"
//   M5 readBack always says "No reviews..." even with a reviews page -> "reviews line"
//   M6 productsForStart keeps a row without a price                 -> "products the build is handed"
//   M7 readDraft drops `interview`                                  -> "the draft keeps the conversation"
//   M8 interview() posts to /start                                  -> "the interview call"
//   M9 needsCall true while a question is on screen                 -> "asks only when the owner is owed a turn"
//   M10 problemsFor('address') ignores `update`                     -> "Update keeps the address"
//   M11 upgradeRest keeps the leading "Comes with ARION Pro."        -> "Comes with ARION Pro is said once"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyInterview, cleanAnswer, applyAnswer, withOwnerAnswer, startChange, questionMeter, interviewForStart, needsCall,
  readInterviewDraft, shopChoice, pageLocked, shouldTickShop, priceToCents, productProblems, productsForStart, readBack,
  NO_REVIEWS_LINE, CHANGE_QUESTION, doneWords, upgradeRest,
} from "../src/arion/build/buildInterview.ts";
import { readDraft, emptyBusiness, problemsFor, draftKey } from "../src/arion/build/buildForm.ts";
import { buildApi, sessionTransport, tenantTransport } from "../src/arion/build/buildApi.ts";

const Q = (o = {}) => ({ turn: { kind: "question", text: "What is the custom software, in a sentence or two?", choices: ["Help me answer"], topic: "service", service: "Custom Board Game Software", ...o }, asked: 0, max: 6 });
const SUMMARY = { lines: ["Tracks scores and house rules for games like Gloomhaven"], services: [{ name: "Custom Board Game Software", details: "a download, and custom versions for groups" }], shop: { wanted: true, allowed: true }, notes: "" };
const DONE = (o = {}) => ({ turn: { kind: "done", reason: "enough", summary: SUMMARY, ...o }, asked: 3, max: 6 });
const CHOICES = [
  { id: "home", title: "Home", ticked: true, required: true },
  { id: "services", title: "Services", ticked: true, perService: true },
  { id: "about", title: "About", ticked: true },
  { id: "contact", title: "Contact", ticked: true, required: true },
  { id: "reviews", title: "Reviews", ticked: false },
  { id: "shop", title: "Shop", ticked: false, locked: false },
];

test("the server's answer is checked: a question needs words, at most 4 quick picks, an unknown topic is other", () => {
  const a = cleanAnswer(Q({ choices: ["a", "b", "c", "d", "e"], topic: "weird" }));
  assert.equal(a.turn.kind, "question");
  assert.deepEqual(a.turn.choices, ["a", "b", "c", "d"], "at most 4 quick picks");
  assert.equal(a.turn.topic, "other");
  assert.equal(cleanAnswer(Q({ text: "  " })), null, "a question with no words is not an answer");
  assert.equal(cleanAnswer({ turn: { kind: "maybe" } }), null);
  assert.equal(cleanAnswer(null), null);
  assert.equal(cleanAnswer({ turn: { kind: "done", reason: "enough" } }), null, "a done with no summary is not an answer");
});

test("an upsell is kept only for the shop", () => {
  assert.deepEqual(cleanAnswer(Q({ topic: "shop", upsell: { feature: "shop", plan: "pro", text: "An online shop comes with ARION Pro." } })).turn.upsell, { feature: "shop", plan: "pro", text: "An online shop comes with ARION Pro." });
  assert.equal(cleanAnswer(Q({ upsell: { feature: "seo" } })).turn.upsell, undefined);
});

test("a question goes on screen and into the conversation; the owner's answer follows; done shows what ARGUS learned", () => {
  let s = applyAnswer(emptyInterview(), cleanAnswer(Q()));
  assert.equal(s.status, "asking");
  assert.deepEqual(s.messages, [{ from: "argus", text: "What is the custom software, in a sentence or two?" }]);
  s = withOwnerAnswer(s, "  An app that tracks scores.  ");
  assert.deepEqual(s.messages.at(-1), { from: "owner", text: "An app that tracks scores." });
  assert.equal(withOwnerAnswer(s, "   "), s, "a blank answer adds nothing");
  s = applyAnswer(s, cleanAnswer(DONE()));
  assert.equal(s.status, "done");
  assert.deepEqual(s.summary.services[0].name, "Custom Board Game Software");
  assert.equal(s.messages.length, 2, "done adds no message");
});

test("Question n of about 6", () => {
  assert.equal(questionMeter({ asked: 0, max: 6 }), "Question 1 of about 6");
  assert.equal(questionMeter({ asked: 2, max: 6 }), "Question 3 of about 6");
  assert.equal(questionMeter({ asked: 9, max: 6 }), "Question 6 of about 6");
});

test("Change something: ARGUS asks what to change, the owner's next words are the correction", () => {
  const s = startChange(applyAnswer(emptyInterview(), cleanAnswer(DONE())));
  assert.equal(s.status, "asking");
  assert.equal(s.changing, true);
  assert.deepEqual(s.messages.at(-1), { from: "argus", text: CHANGE_QUESTION });
});

test("why it stopped is said plainly", () => {
  assert.equal(doneWords("enough"), null);
  assert.match(doneWords("owner_skipped"), /skipped/);
  assert.match(doneWords("cost_cap"), /no more questions/);
  assert.match(doneWords("max_questions"), /last question/);
});

test("asks only when the owner is owed a turn: nothing yet, or the owner answered last", () => {
  assert.equal(needsCall(emptyInterview()), true);
  const asking = applyAnswer(emptyInterview(), cleanAnswer(Q()));
  assert.equal(needsCall(asking), false, "a question is on screen");
  assert.equal(needsCall(withOwnerAnswer(asking, "Both")), true);
  assert.equal(needsCall(applyAnswer(asking, cleanAnswer(DONE()))), false, "done");
});

test("the build is handed the summary and the conversation only once there is a summary", () => {
  const asking = applyAnswer(emptyInterview(), cleanAnswer(Q()));
  assert.equal(interviewForStart(asking), undefined);
  const done = applyAnswer(withOwnerAnswer(asking, "Both"), cleanAnswer(DONE()));
  assert.deepEqual(interviewForStart(done), { summary: SUMMARY, messages: done.messages });
});

test("the prefill decides the Shop lock; a prefill that does not say reads the plan (Pro and up)", () => {
  assert.equal(pageLocked({ id: "shop", title: "Shop", ticked: false, locked: true }, "business"), true, "the prefill decides the lock");
  assert.equal(pageLocked({ id: "shop", title: "Shop", ticked: false, locked: false }, "lite"), false);
  assert.equal(pageLocked({ id: "shop", title: "Shop", ticked: false }, "standard"), true);
  assert.equal(pageLocked({ id: "shop", title: "Shop", ticked: false }, "pro"), false);
  assert.equal(pageLocked(null, "pro"), true, "no Shop choice offered is not a shop");
  assert.equal(shopChoice(CHOICES).id, "shop");
});

test("Comes with ARION Pro is said once: the server's lock words after it", () => {
  assert.equal(upgradeRest("Comes with ARION Pro. Move up to Pro to sell your products on your website."), "Move up to Pro to sell your products on your website.");
  assert.equal(upgradeRest("An online shop comes with ARION Pro."), "An online shop comes with ARION Pro.");
  assert.equal(upgradeRest(null), "");
});

test("Shop is ticked only when wanted AND on the plan", () => {
  assert.equal(shouldTickShop(SUMMARY, CHOICES, "pro"), true);
  assert.equal(shouldTickShop({ ...SUMMARY, shop: { wanted: true, allowed: false } }, CHOICES, "pro"), false);
  assert.equal(shouldTickShop({ ...SUMMARY, shop: { wanted: false, allowed: true } }, CHOICES, "pro"), false);
  assert.equal(shouldTickShop(SUMMARY, CHOICES.map((c) => (c.id === "shop" ? { ...c, locked: true } : c)), "pro"), false);
  assert.equal(shouldTickShop(null, CHOICES, "pro"), false);
});

test("prices in dollars become cents; anything else is said in plain words", () => {
  assert.equal(priceToCents("$1,234.50"), 123450);
  assert.equal(priceToCents("9.99"), 999);
  assert.equal(priceToCents("10"), 1000);
  for (const bad of ["", "abc", "9.999", "0", "-3"]) assert.equal(priceToCents(bad), null, bad);
  assert.deepEqual(productProblems([{ name: "", price: "", description: "", imageUrl: "" }]), [], "an empty row is ignored");
  assert.deepEqual(productProblems([{ name: "Gloomhaven", price: "abc", description: "", imageUrl: "http://x.com/a.png" }]),
    ["Gloomhaven: type a price like 9.99.", "Gloomhaven: the photo address should start with https://."]);
  assert.deepEqual(productProblems([{ name: "", price: "5", description: "", imageUrl: "" }]), ["Product 1: type its name."]);
});

test("the products the build is handed: filled-in rows that pass, in cents, photo and asset kept", () => {
  const out = productsForStart([
    { name: " Gloomhaven ", price: "140", description: "Co-op campaign, 1 to 4 players", imageUrl: "https://cdn.example.com/g.png", assetId: "a1" },
    { name: "No price", price: "", description: "", imageUrl: "" },
    { name: "", price: "", description: "", imageUrl: "" },
    { name: "Score tracker", price: "9.99", description: "", imageUrl: "" },
  ]);
  assert.deepEqual(out, [
    { name: "Gloomhaven", priceCents: 14000, description: "Co-op campaign, 1 to 4 players", imageUrl: "https://cdn.example.com/g.png", assetId: "a1" },
    { name: "Score tracker", priceCents: 999 },
  ]);
});

const BIZ = { ...emptyBusiness(), name: "IA Game Lab", services: ["Board Game Retail", "Custom Board Game Software"], tagline: "Built by a board game nerd", differentiators: "", targetAudience: "Board game lovers", areaText: "Des Moines" };

test("the read-back: the pages, each service with what ARGUS learned, the shop's count, Contact's CRM form", () => {
  const rb = readBack({ choices: CHOICES, pages: ["home", "services", "about", "contact", "shop"], business: BIZ, summary: SUMMARY, products: [{ name: "G", priceCents: 1 }, { name: "S", priceCents: 2 }] });
  assert.deepEqual(rb.pages, ["Home", "Services", "Board Game Retail", "Custom Board Game Software: a download, and custom versions for groups", "About", "Contact (with a form connected to your Intelligent Analytics CRM)", "Shop (2 products)"]);
  assert.deepEqual(rb.about, ["Tracks scores and house rules for games like Gloomhaven", NO_REVIEWS_LINE]);
});

test("reviews line: no reviews until there are real ones; a Reviews page only with a real reviews page", () => {
  const without = readBack({ choices: CHOICES, pages: ["home", "contact", "reviews"], business: BIZ, summary: null, products: [] });
  assert.ok(!without.pages.some((p) => /Reviews/.test(p)), "no Reviews page without real reviews");
  assert.equal(without.about.at(-1), "No reviews until you have real ones");
  const withReal = readBack({ choices: CHOICES, pages: ["home", "contact", "reviews"], business: { ...BIZ, reviewsUrl: "https://g.page/x" }, summary: null, products: [] });
  assert.ok(withReal.pages.includes("Reviews (links to your real reviews)"));
  assert.ok(!withReal.about.includes(NO_REVIEWS_LINE));
});

test("without an interview the read-back says only what the form has, in the owner's words", () => {
  const rb = readBack({ choices: CHOICES, pages: ["home", "contact", "shop"], business: BIZ, summary: null, products: [] });
  assert.deepEqual(rb.about, ['"Built by a board game nerd" (your words)', "For Board game lovers", "Where you work: Des Moines", NO_REVIEWS_LINE]);
  assert.ok(rb.pages.includes("Shop (add your products in your shop; no made-up products)"));
});

const SITE = "83B9E99E-7775-451B-A3DE-F526B7517A87";
const NOW = Date.UTC(2026, 10, 6, 21, 30);
const draft = (over = {}) => JSON.stringify({
  v: 1, siteId: SITE, savedAt: NOW - 60_000, step: "pages", business: { ...emptyBusiness(), name: "IA Game Lab" },
  servicesText: "Board Game Retail", areaInput: "", brand: null, look: "bold", accentMode: "suggested", ownAccents: [], pages: ["home", "contact", "shop"],
  siteType: "static", address: { kind: "buy", label: "", domain: "" }, domainQuery: "", bought: null, ...over,
});

test("the draft keeps the conversation, what ARGUS learned and the products", () => {
  const done = applyAnswer(withOwnerAnswer(applyAnswer(emptyInterview(), cleanAnswer(Q())), "Both"), cleanAnswer(DONE()));
  const products = [{ name: "Gloomhaven", price: "140", description: "", imageUrl: "" }];
  const d = readDraft(draft({ interview: done, products }), SITE, NOW);
  assert.equal(d.interview.status, "done");
  assert.deepEqual(d.interview.messages, done.messages);
  assert.deepEqual(d.interview.summary, SUMMARY);
  assert.deepEqual(d.products, products);
});

test("a draft saved mid-question comes back on that question; an old draft has a fresh interview", () => {
  const asking = applyAnswer(emptyInterview(), cleanAnswer(Q()));
  const d = readDraft(draft({ interview: asking }), SITE, NOW);
  assert.equal(d.interview.status, "asking");
  assert.equal(d.interview.turn.text, asking.turn.text);
  assert.deepEqual(d.interview.turn.choices, ["Help me answer"]);
  const old = readDraft(draft(), SITE, NOW);
  assert.equal(old.interview.status, "idle");
  assert.deepEqual(old.products, []);
  assert.equal(readInterviewDraft({ messages: [{ from: "x", text: "no" }] }).messages.length, 0);
});

test("Update my whole site keeps its own draft", () => {
  assert.notEqual(draftKey(SITE, "update"), draftKey(SITE));
  assert.equal(draftKey(SITE, "new"), draftKey(SITE));
});

const STATE = (o = {}) => ({
  business: { ...emptyBusiness(), name: "IA Game Lab", industry: "Board games", services: ["Retail"] },
  brand: { colors: { primary: "#14532D", secondary: null, accent: null } }, look: "classic",
  pages: ["home", "contact"], address: { kind: "buy", label: "", domain: "iagamelab.com" }, domainBought: false, ...o,
});

test("Pages: a ticked Shop's products must each have a name and a price; none at all is fine", () => {
  assert.deepEqual(problemsFor("pages", STATE({ pages: ["home", "contact", "shop"], products: [] })), []);
  assert.deepEqual(problemsFor("pages", STATE({ pages: ["home", "contact", "shop"], products: [{ name: "G", price: "x", description: "", imageUrl: "" }] })), ["G: type a price like 9.99."]);
  assert.deepEqual(problemsFor("pages", STATE({ pages: ["home", "contact"], products: [{ name: "G", price: "x", description: "", imageUrl: "" }] })), [], "no Shop, no check");
});

test("Update keeps the address: no Buy a domain first on the last step", () => {
  assert.deepEqual(problemsFor("address", STATE({ update: true })), []);
  assert.deepEqual(problemsFor("address", STATE()), ["Buy a domain first, or bring one you own."]);
});

test("the interview call: POST /interview with the business, the pages and the conversation, on both doors", async () => {
  const calls = [];
  const fake = async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ data: Q() }), { status: 200 }); };
  const body = { business: { ...emptyBusiness(), name: "IA Game Lab" }, pages: ["home"], messages: [{ from: "owner", text: "Both" }], skip: true };
  const a = await buildApi(sessionTransport("cs_1", fake, "http://arion")).interview(body);
  assert.equal(a.turn.kind, "question");
  assert.equal(calls[0].url, "http://arion/onboarding/build/interview");
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].init.body), { ...body, session_id: "cs_1" });
  await buildApi(tenantTransport({ getToken: async () => "tok", tenantId: "t-1", siteId: "s-1" }, fake, "http://arion")).interview(body);
  assert.equal(calls[1].url, "http://arion/arion/website-build/interview");
  assert.equal(calls[1].init.headers.Authorization, "Bearer tok");
  assert.equal(calls[1].init.headers["x-tenant-key"], "t-1");
  assert.equal(JSON.parse(calls[1].init.body).siteId, "s-1");
});

test("a website that keeps its domain (Update my whole site) is never asked for the domain owner's name (dev click 6 Nov 2026)", async () => {
  const { problemsFor, emptyBusiness } = await import("../src/arion/build/buildForm.ts");
  const b = { ...emptyBusiness(), name: "Summit Lawn", industry: "Landscaping", services: ["Mowing"] };
  const base = { business: b, brand: {}, look: null, pages: [], address: { kind: "buy", label: "", domain: "summitlawn.com" } };
  assert.ok(problemsFor("business", base).some((p) => /registry needs/i.test(p)), "a new domain still needs the owner's name");
  assert.deepEqual(problemsFor("business", { ...base, update: true }).filter((p) => /registry needs/i.test(p)), []);
});

test("the setup hides the floating Ask ARGUS bubble while it is on screen, and an update never says it waits for a new domain (dev click 6 Nov 2026)", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
  assert.match(src, /useEffect\(\(\) => openBuilder\(\), \[\]\)/);
  assert.match(src, /\? `Publishing the new version to \$\{liveAt\}\. It usually shows within a minute or two\./);
  const { openBuilder, builderIsOpen } = await import("../src/builder/builderOpen.ts");
  const close = openBuilder();
  assert.equal(builderIsOpen(), true, "the bubble's switch turns on");
  close();
  assert.equal(builderIsOpen(), false);
});
