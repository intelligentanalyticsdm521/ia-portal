// test/ai-website-tutorials.test.mjs — Gate B for "AI website in minutes"
// (approved mockup 6 Nov 2026): the Tour of steps A to G, H the Website Tour
// (five stops, ends on Pages, a Self Guided that changes nothing), the How To,
// the help index; the tour starts once, by itself, after a build.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { WEBSITE_BUILD_STEPS, WEBSITE_TOUR_STEPS, WEBSITE_TOUR_FIRST_STEP } from "../src/journeys/content/websiteBuild.ts";
import { ARION_JOURNEY } from "../src/journeys/arionJourney.ts";
import { journeyToTour } from "../src/journeys/types.ts";
import { TOPIC } from "../src/help/howto/ai-website-build.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { shouldStartWebsiteTour } from "../src/arion/build/WebsiteTourAutoStart.tsx";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

function anchors() {
  const out = new Set();
  for (const f of ["src/arion/pages/website/WebsitePages.tsx", "src/arion/sites/PlatformPages.tsx", "src/arion/sites/HeadersFooters.tsx", "src/arion/pages/website/WebsiteDesign.tsx", "src/arion/sites/SitePublishBar.tsx"]) {
    const s = read(f);
    for (const m of s.matchAll(/data-(tour|testid)="([^"]+)"/g)) out.add(`[data-${m[1]}="${m[2]}"]`);
    if (/data-tour=\{`tab-\$\{t\.id\}`\}/.test(s)) for (const k of ["colors", "text", "header-footer"]) out.add(`[data-tour="tab-${k}"]`);
    // A mark only one row carries: data-tour={<this is the first row> ? 'name' : undefined} (the first page in the list).
    for (const m of s.matchAll(/data-tour=\{[^{}]*\? '([a-z0-9-]+)' : undefined\}/g)) out.add(`[data-tour="${m[1]}"]`);
  }
  return out;
}

test("the Website Tour: five stops in the mockup's order, every place it points at is drawn, it ends on Pages", () => {
  assert.deepEqual(WEBSITE_TOUR_STEPS.map((s) => s.explain.title), ["Your website, step 1 of 5", "Step 2 of 5: Edit on Home", "Step 3 of 5: Website Studio", "Step 4 of 5: your header and footer", "Step 5 of 5: Publish"]);
  assert.equal(WEBSITE_TOUR_STEPS.at(-1).route, "/app/services/arion_website_pages", "it ends on the Pages list");
  const have = anchors();
  const missing = [];
  // A stop may name a first choice and a fallback ("a, b"): every one of them must be drawn.
  for (const s of WEBSITE_TOUR_STEPS) for (const list of [s.explain.targetSelector, ...(s.doIt || []).map((d) => d.targetSelector)]) for (const t of (list || "").split(", ").filter(Boolean)) if (!have.has(t)) missing.push(`${s.id}: ${t}`);
  assert.deepEqual(missing, []);
  // Step 1 is "your pages, their search score and speed" (the mockup's H): it lights the first page in the list.
  assert.equal(WEBSITE_TOUR_STEPS[0].explain.targetSelector.split(", ")[0], '[data-tour="pages-first-page"]');
  assert.match(JSON.stringify(WEBSITE_TOUR_STEPS[0]), /This is your new website/);
});

test("the Website Tour is the last section of Digital Presence: started from its first stop it plays only its five", () => {
  const ids = ARION_JOURNEY.steps.map((s) => s.id);
  const at = ids.indexOf(WEBSITE_TOUR_FIRST_STEP);
  assert.deepEqual(ids.slice(at), WEBSITE_TOUR_STEPS.map((s) => s.id));
  const tour = journeyToTour(ARION_JOURNEY, WEBSITE_TOUR_FIRST_STEP);
  const left = tour.steps.length - tour.startAt;
  assert.ok(left >= 5 && left <= 6, `${left} stops from the first one to the end`);
  assert.ok(ids.includes("arion.newsite_build"));
});

test("the Self Guided changes nothing: it never asks for a click on Publish now", () => {
  for (const s of WEBSITE_TOUR_STEPS) for (const d of s.doIt || []) {
    if (d.targetSelector === '[data-tour="site-publish-bar"]') assert.equal(d.advance, "next");
  }
});

test("the Tour of steps A to G names each screen's words", () => {
  const w = JSON.stringify(WEBSITE_BUILD_STEPS);
  for (const words of ["Classic, Bold, Modern or Minimal", "Use them, or Pick my own", "Fast website (recommended)", "Buy a domain (registered to your business", "Bring a domain I own", "Open my portal", "Send it to the client", "saved back to your Business Profile"]) assert.ok(w.includes(words), words);
  assert.doesNotMatch(w, /tenant|Elementor|—/i);
});

test("the How To: registered, its Tour and Self Guided open journey steps, in the help index", () => {
  assert.ok(HELP_TOPICS.some((t) => t.id === "ai-website-build"));
  const ids = new Set(ARION_JOURNEY.steps.map((s) => s.id));
  for (const id of TOPIC.tour) assert.ok(ids.has(id), id);
  for (const id of TOPIC.selfGuided) assert.ok((ARION_JOURNEY.steps.find((s) => s.id === id)?.doIt || []).length, `${id} has practice steps`);
  assert.match(JSON.stringify(TOPIC.sections), /Steps: the Website Tour/);
  assert.match(read("src/help/helpIndex.json"), /ai-website-build/);
  // The old id still opens it (MERGED_TOPICS, 7 Nov 2026).
  assert.match(read("src/help/topics.ts"), /"ai-website-in-minutes": { topic: "ai-website-build", step: "arion.newsite_build" }/);
});

test("the tour starts by itself once: a ready build with its preview published, never seen, not while viewing as a client", () => {
  const b = { status: "ready", previewPublishedAt: "2026-11-06T20:00:00Z", tourSeenAt: null };
  assert.equal(shouldStartWebsiteTour(b, false), true);
  assert.equal(shouldStartWebsiteTour({ ...b, tourSeenAt: "x" }, false), false);
  assert.equal(shouldStartWebsiteTour({ ...b, previewPublishedAt: null }, false), false);
  assert.equal(shouldStartWebsiteTour({ ...b, status: "running" }, false), false);
  assert.equal(shouldStartWebsiteTour(b, true), false);
  assert.equal(shouldStartWebsiteTour(null, false), false);
});
