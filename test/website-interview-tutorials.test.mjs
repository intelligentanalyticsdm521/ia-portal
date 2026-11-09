// test/website-interview-tutorials.test.mjs - Gate B for the website interview
// and Update my whole site with AI (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06,
// approved 6 Nov 2026): the Tour and Self Guided (Website > Overview's journey
// step) and the How To (help/howto/ai-website-build.ts) say the words on the
// screens, every place they point at is drawn, and the help index has the topic.
//
// Mutations run by hand (6 Nov 2026), each turned this file red, then restored:
//   T1 the Self Guided pointing at [data-tour="website-ai-start"] (not drawn) -> "every place ... is drawn"
//   T2 the How To saying "Skip the questions" (not the button's words)        -> "the How To says the words"
//   T3 the topic left out of help/topics.ts                                   -> "the topic is in Help"
//   T4 the Self Guided pressing Build the new version                         -> "the practice never builds"
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";
import { TOPIC } from "../src/help/howto/ai-website-build.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SCREENS = ["src/arion/build/WebsiteAiUpdate.tsx", "src/arion/build/WebsiteBuildWizard.tsx", "src/arion/build/ArgusInterviewPanel.tsx", "src/arion/build/buildInterview.ts"];
const SRC = SCREENS.map(read).join("\n");
const OVERVIEW = ARION_PAGES.arion_website_overview;
const HOWTO = JSON.stringify(TOPIC.sections);

test("every place the Overview tour and Self Guided point at is drawn", () => {
  const anchors = new Set();
  for (const m of SRC.matchAll(/data-(tour|testid)="([^"]+)"/g)) anchors.add(`[data-${m[1]}="${m[2]}"]`);
  // data-testid={`build-step-${step}`}
  if (/data-testid=\{`build-step-\$\{step\}`\}/.test(SRC)) for (const s of ["business", "brand", "look", "pages", "address"]) anchors.add(`[data-testid="build-step-${s}"]`);
  const selectors = [...(OVERVIEW.onPage || []), ...(OVERVIEW.doIt || [])].map((s) => s.targetSelector);
  assert.ok(selectors.length >= 5);
  for (const sel of selectors) assert.ok(anchors.has(sel), `${sel} is drawn`);
});

test("the Overview button is on Website > Overview", () => {
  const ov = read("src/arion/pages/website/WebsiteOverview.tsx");
  assert.match(ov, /<WebsiteAiUpdateCard onOpen=/);
  assert.match(ov, /<WebsiteAiUpdate key=\{activeSiteId\} siteId=\{activeSiteId\}/);
  assert.match(read("src/arion/build/WebsiteAiUpdate.tsx"), /tenantTransport\(\{/, "signed in: the business's own door");
});

const WORDS = [
  "Update my whole site with AI", "Skip the rest and build with what you have", "Question 1 of about 6", "Here's what I learned",
  "Change something", "Looks right", "Continue without questions", "What should I change?", "Comes with ARION Pro", "See Pro",
  "Your shop products", "+ Add a product", "Upload a photo", "Here's the website I'll build", "No reviews until you have real ones",
  "Build the new version", "Build my website", "This replaces your website's pages with a new version",
];

test("the How To says the words on the screens", () => {
  for (const w of WORDS) {
    assert.ok(HOWTO.includes(w), `the How To says "${w}"`);
    // "Question 1 of about 6" is drawn by questionMeter ("Question n of about max").
    const onScreen = w === "Question 1 of about 6" ? "of about ${max}" : w;
    assert.ok(SRC.includes(onScreen), `"${w}" is on a screen`);
  }
});

test("the Tour and Self Guided say the interview and the shop", () => {
  const tour = JSON.stringify(OVERVIEW.onPage);
  for (const w of ["Update my whole site with AI", "ARGUS", "Shop", "Build the new version", "Versions"]) assert.ok(tour.includes(w), w);
  const self = JSON.stringify(OVERVIEW.doIt);
  for (const w of ["Question 1 of about 6", "Skip the rest and build with what you have", "Here's what I learned", "Continue without questions", "Your shop products", "Back to Overview"]) assert.ok(self.includes(w), w);
});

test("the practice never builds", () => {
  for (const s of OVERVIEW.doIt) {
    assert.notEqual(s.targetSelector, '[data-testid="build-start"]', "the Self Guided never points at the Build button");
    if (/Build the new version/.test(s.body)) assert.match(s.body, /stops before that|builds nothing|Nothing changes/);
  }
});

test("the topic is in Help, with its Tour and Self Guided on the Overview step, and in the help index", () => {
  assert.ok(HELP_TOPICS.some((t) => t.id === "ai-website-build"), "the topic is in Help");
  // 7 Nov 2026: the one AI website How To (rel3's "in minutes" folded in): the Tour starts on Overview, then
  // steps A to G and the Website Tour; the Self Guided is the Website Tour's hands-on stops.
  assert.equal(TOPIC.tour[0], "arion.arion_website_overview");
  assert.ok(TOPIC.tour.includes("arion.newsite_build") && TOPIC.tour.includes("arion.newsite_publish"));
  assert.deepEqual(TOPIC.selfGuided, ["arion.newsite_pages", "arion.newsite_edit", "arion.newsite_parts", "arion.newsite_publish"]);
  const index = read("src/help/helpIndex.json");
  assert.ok(index.includes('"ai-website-build"'), "the help index was rebuilt with it");
});
