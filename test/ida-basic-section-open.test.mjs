// A How To section's own Open button (17 Nov 2026, D-IDA-BASIC-OPEN-BUTTON-WRONG-PAGE, round 2 of
// D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER). Brandon: IDA must know "every piece down to every character and where to go".
// The Open button under an answer used to be the TOPIC's page for every section of that topic, so "how do I update my
// profile" gave the right steps (Account menu > Account Settings) under a button that said Open Home.
//
// Now a section can name the page its steps start on (HowToSection.open); the answer's button goes there. A section
// without one keeps its topic's page.
//
// Run:  node --import ./scripts/test-ts-loader.mjs --test test/ida-basic-section-open.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = JSON.parse(readFileSync(path.join(ROOT, "src", "help", "helpIndex.json"), "utf8"));
const APP = readFileSync(path.join(ROOT, "src", "App.tsx"), "utf8");
const deps = { index: INDEX, features: null, flowNames: [], business: "Cold Start Test Co" };
const ask = (q) => basicRoute(q, [], deps);

test("\"how do I update my profile\": the steps start at Account Settings, and so does the button (never Open Home)", () => {
  const r = ask("how do I update my profile");
  assert.equal(r.kind, "answer");
  assert.equal(r.result.kind, "answer");
  assert.equal(r.result.doc.id, "find-your-way-around#steps-change-your-own-name-your-profile");
  const card = r.message.pages.at(-1);
  assert.equal(card.route, "/app/account");
  assert.equal(card.open, "Open Account Settings");
  // The topic's Tour, Self Guided and Read it stay the topic's.
  assert.equal(card.topic, "find-your-way-around");
});

test("a section without its own page keeps its topic's Open page", () => {
  // Since 19 Nov 2026 (D-IDA-CHECKER-CEILING-AT-EDGE round 3) this question is a weak match with a close runner-up (ARION's
  // own "find your way around"), so IDA asks "Do you mean", the platform's section first; the owner picks it.
  const q = "how do I find my way around";
  const offer = ask(q);
  assert.equal(offer.result.kind, "choose");
  assert.equal(offer.result.options[0].id, "find-your-way-around#what-you-see");
  const turns = [{ from: "you", text: q }, { from: "ida", text: offer.message.text, basic: offer.message.basic }];
  const r = basicRoute(offer.result.suggestions[0], turns, deps);
  assert.equal(r.kind, "answer");
  assert.equal(r.result.doc.id, "find-your-way-around#what-you-see");
  const card = r.message.pages.at(-1);
  assert.equal(card.route, "/app/overview");
  assert.equal(card.open, undefined);
});

// Every route a section's Open names is a real page: a route in App.tsx (the /app children), a page the help index
// knows, or a topic's own Open page. A made-up address fails here, not under an owner's finger.
test("every section's own Open button names a real page and says Open <page>", () => {
  const known = new Set([...HELP_TOPICS.map((t) => t.open.route.split("?")[0]), ...INDEX.entries.map((e) => (e.route || "").split("?")[0]).filter(Boolean)]);
  const appPaths = new Set([...APP.matchAll(/path="([^"]+)"/g)].map((m) => m[1].replace(/^\//, "")));
  const real = (route) => {
    const bare = route.split("?")[0].split("#")[0];
    if (known.has(bare)) return true;
    const rel = bare.replace(/^\/app\//, "");
    if (appPaths.has(rel)) return true;
    // A product page: /app/services/<key> (ServiceRouter), known to the help index by its key.
    const m = /^\/app\/services\/([a-z0-9_]+)$/.exec(bare);
    return !!m && INDEX.entries.some((e) => e.id === m[1]);
  };
  const bad = [];
  let n = 0;
  for (const t of HELP_TOPICS) for (const s of t.sections) {
    if (!s.open) continue;
    n += 1;
    if (!s.open.label.startsWith("Open ") || s.open.label.length < 7) bad.push(`${t.id} "${s.heading}": label "${s.open.label}"`);
    if (!s.open.route.startsWith("/app/") || !real(s.open.route)) bad.push(`${t.id} "${s.heading}": route ${s.open.route} is not a page`);
  }
  assert.deepEqual(bad, []);
  assert.ok(n >= 1, "at least the own-profile section names its page");
});

test("MUTATION: the check on a section's page fails a made-up address", () => {
  const appPaths = new Set([...APP.matchAll(/path="([^"]+)"/g)].map((m) => m[1].replace(/^\//, "")));
  assert.equal(appPaths.has("account"), true);
  assert.equal(appPaths.has("my-profile-page-that-is-not-there"), false);
});

// 17 Nov 2026, found by CLICKING it on the review host: the message carried Open Account Settings, and the chat still
// drew Open Home, because the chat's topic card (components/argus/HelpAnswerParts.tsx) took the button from the topic
// and never looked at the card. The button's words and address now come from one function the chat calls.
test("the chat DRAWS the section's page: the topic card's Open button is the card's when the card names one", async () => {
  const { topicOpenOf } = await import("../src/lib/helpAnswer.ts");
  const topicOpen = { label: "Open Home", route: "/app/overview" };
  assert.deepEqual(topicOpenOf({ route: "/app/account", open: "Open Account Settings" }, topicOpen), { label: "Open Account Settings", route: "/app/account" });
  assert.deepEqual(topicOpenOf({ route: "/app/overview" }, topicOpen), topicOpen);
  const parts = readFileSync(path.join(ROOT, "src", "components", "argus", "HelpAnswerParts.tsx"), "utf8");
  assert.match(parts, /const open = topicOpenOf\(pg, topic\.open\);/);
  assert.match(parts, /<Link to=\{open\.route\} onClick=\{\(\) => onOpen\?\.\(open\.route\)\}[^\n]*data-help-open>[^\n]*\{open\.label\}<\/Link>/);
  // MUTATION: the line as it was (the topic's button for every section) fails the same check.
  assert.doesNotMatch(parts, /<Link to=\{topic\.open\.route\}/);
});
