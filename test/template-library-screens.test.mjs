// test/template-library-screens.test.mjs - the template library's screens in
// the website build (walks/MOCKUP_TEMPLATE_LIBRARY_SCREENS_2026-11-16.html,
// built with each Recommended answer behind arion-api's ARION_TEMPLATE_CONTENT,
// off by default): A "Year you started", B up to 6 photos by place, G "Try
// another style", "Your website can say more" and the IA-only IDA Basic check.
// Every new screen part shows only when the prefill's templatePath.on says so,
// and today's controls stay (Gate D rows of the mockup's section 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  YEAR_WORDS, PHOTO_WORDS, RESTYLE_WORDS, foundedYearProblem, photoSlots, photoAt, serviceTitle, isTemplateBuild, leftOutLines, staffCheck,
} from "../src/arion/build/templateScreens.ts";
import { problemsFor, emptyBusiness, blankHours } from "../src/arion/build/buildForm.ts";
import { readBack } from "../src/arion/build/buildInterview.ts";
import { buildApi } from "../src/arion/build/buildApi.ts";
import { WEBSITE_BUILD_STEPS, WEBSITE_TOUR_STEPS } from "../src/journeys/content/websiteBuild.ts";
import { TOPIC } from "../src/help/howto/ai-website-build.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const WIZARD = fs.readFileSync(path.join(ROOT, "src/arion/build/WebsiteBuildWizard.tsx"), "utf8");
const MOCKUP_WORDS = [
  "Year you started", "Optional. Your website says how long you have been in business only when you fill this in.", "Year you started: use a year like 2016.",
  "Add up to 6. Each one goes where it says. Any place you leave empty gets a drawn stand-in in your brand colors, marked until you add a photo in Website Studio.",
  "Top of your Home page", "Your About page", "Upload a photo", "Change the photo", "Remove", "or paste its address (https://...)",
  "Try another style", "Try another style: the same facts in other words and another layout. The style you have now is kept in Versions in Website Studio.",
  "Your website can say more", "We only write what you told us, so these were left out:", "Add them and build again",
];

/* ── A. Year you started ──────────────────────────────────────────────── */

test("Year you started: optional; a typed year must be 1800 to this year, said in the mockup's words", () => {
  const now = new Date("2026-11-16T00:00:00Z");
  assert.equal(foundedYearProblem("", now), null);
  assert.equal(foundedYearProblem(undefined, now), null);
  assert.equal(foundedYearProblem("2016", now), null);
  for (const bad of ["1799", "2027", "201", "abcd"]) assert.equal(foundedYearProblem(bad, now), "Year you started: use a year like 2016.", bad);
  const state = { business: { ...emptyBusiness(), name: "Summit Lawn", industry: "Lawn care", services: ["Mowing"], hours: blankHours(), foundedYear: "1700" }, brand: { colors: { primary: "#14532D", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" } }, look: "classic", pages: ["home", "contact"], address: { kind: "free", label: "summitlawn", domain: "" } };
  assert.ok(problemsFor("business", state).includes(YEAR_WORDS.problem), "Next stops on a wrong year");
  assert.equal(problemsFor("business", { ...state, business: { ...state.business, foundedYear: "" } }).includes(YEAR_WORDS.problem), false);
});

test("the read-back says the year only when it was given", () => {
  const base = { choices: [{ id: "home", title: "Home", ticked: true, required: true }], pages: ["home"], summary: null, products: [], business: { services: [], reviewsUrl: "", tagline: "", differentiators: "", targetAudience: "" } };
  assert.ok(readBack({ ...base, business: { ...base.business, foundedYear: "2016" } }).about.includes("Started in 2016"));
  assert.equal(readBack(base).about.some((x) => /Started in/.test(x)), false);
});

/* ── B. Photos ────────────────────────────────────────────────────────── */

test("the photo places: the top of Home, About and the first 4 services, by arion-api's picture keys", () => {
  const slots = photoSlots(["weekly mowing", "Spring cleanup", "snow  removal", "Aeration", "Fifth one", "weekly mowing"], "Summit Lawn Care");
  assert.deepEqual(slots.map((s) => [s.key, s.label]), [
    ["hero", "Top of your Home page"], ["about", "Your About page"],
    ["service:weekly mowing", "Weekly Mowing page"], ["service:spring cleanup", "Spring Cleanup page"], ["service:snow removal", "Snow Removal page"], ["service:aeration", "Aeration page"],
  ]);
  assert.equal(slots[2].alt, "Weekly Mowing by Summit Lawn Care");
  assert.equal(serviceTitle("HVAC tune-up"), "HVAC Tune-up", "a word the owner capitalized stays");
  assert.equal(photoAt({ hero: { src: "https://x/h.jpg" }, about: { src: "javascript:alert(1)" } }, "hero"), "https://x/h.jpg");
  assert.equal(photoAt({ about: { src: "javascript:alert(1)" } }, "about"), "", "only an https address is drawn");
});

test("the two new calls: POST /photo and POST /restyle on the build's own door", async () => {
  const calls = [];
  const api = buildApi(async (p, init) => { calls.push([p, init?.method, init?.body]); return {}; });
  await api.photo("data:image/jpeg;base64,AA==", "mow.jpg");
  await api.restyle();
  assert.deepEqual(calls.map((c) => [c[0], c[1]]), [["/photo", "POST"], ["/restyle", "POST"]]);
  assert.deepEqual(calls[0][2], { data: "data:image/jpeg;base64,AA==", filename: "mow.jpg" });
});

/* ── G. Ready ─────────────────────────────────────────────────────────── */

const TEMPLATE_BUILD = { result: { content: {
  source: "template", library: "2026.11.16-1", industry: "lawn-care", theme: "lawn-classic-fresh-cut", seed: 7,
  left: [
    { page: "services", pageTitle: "Services", kind: "faq", section: "Questions and answers", needs: ["your opening hours", "the towns you work in"] },
    { page: "services", pageTitle: "Services", kind: "faq", section: "Questions and answers", needs: ["your opening hours", "the towns you work in"] },
    { page: "about", pageTitle: "About", kind: "process", section: "How it works", needs: [] },
  ],
  grade: { score: 90, readingGrade: 3, checks: [{ id: "name_on_home", pass: true, note: "The business name is on the Home page." }, { id: "voice_match", pass: false, note: "Written in the owner's voice (friendly) in 4 of 11 sections." }] },
} } };

test("Try another style and what was left out: only for a template build; one line per section, the answers that fill it", () => {
  assert.equal(isTemplateBuild(TEMPLATE_BUILD), true);
  assert.equal(isTemplateBuild({ result: { content: { source: "ai" } } }), false);
  assert.equal(isTemplateBuild({ result: null }), false);
  assert.deepEqual(leftOutLines(TEMPLATE_BUILD), ["Services page, Questions and answers: add your opening hours or the towns you work in.", "About page, How it works."]);
  assert.deepEqual(leftOutLines({ result: { content: { source: "ai", left: TEMPLATE_BUILD.result.content.left } } }), []);
});

test("the IDA Basic check (IA only): passed of total, what did not pass, the reading grade and the library", () => {
  const c = staffCheck(TEMPLATE_BUILD);
  assert.equal(c.title, "IDA Basic check: 1 of 2 passed");
  assert.deepEqual(c.failed, ['Not passed: "Written in the owner\'s voice (friendly) in 4 of 11 sections."']);
  assert.equal(c.detail, "Reading grade 3. Built from the library 2026.11.16-1, lawn-care, theme lawn-classic-fresh-cut.");
  assert.equal(staffCheck({ result: { content: { source: "ai" } } }), null);
});

/* ── The wizard: every new part behind templatePath.on; today's controls kept ── */

test("every new part of the wizard shows only when the server says the template path is on", () => {
  assert.match(WIZARD, /const tpl = pre\?\.templatePath\?\.on === true;/);
  assert.match(WIZARD, /\{tpl \? \(\s*<div className="grid gap-3 sm:grid-cols-2">[\s\S]*?data-testid="build-founded-year"/, "Year you started only with tpl");
  assert.match(WIZARD, /brand\.pictureChoice === 'upload' && tpl && \(\s*<div className="grid gap-2" data-testid="build-photo-slots">/);
  assert.match(WIZARD, /const restylable = tpl && isTemplateBuild\(build\);/);
  assert.match(WIZARD, /\{restylable && <button type="button" className=\{btn\} disabled=\{busy\} data-testid="build-restyle"/);
  assert.match(WIZARD, /\{restylable && leftOut\.length > 0 && \(/);
  assert.match(WIZARD, /const check = restylable && path === 'consulting' \? staffCheck\(build\) : null;/, "the grade is IA's only");
});

test("Gate D: today's controls on steps A, B and G are still drawn (the mockup's section 7)", () => {
  for (const s of [
    'Field title="How you sound"', 'Licenses, certifications and insurance', 'Where your reviews are', '+ Add a social link', '+ Add a person', 'OPT_OUT_LABEL' /* main's IDA Learning box (16 Nov 2026) took the place of OPT_OUT_WORDS */,
    'Let us put in stand-ins (marked as stand-ins until you replace them)', 'Use my own job photos', 'The address of a photo of your work (https://...)',
    'See it full size', 'data-testid="build-open-portal"', "'Sent to the client' : 'Send it to the client'", 'stand-in picture',
  ]) assert.ok(WIZARD.includes(s), s);
  // With the switch off, step B keeps today's one photo address and step A today's full-width How you sound.
  assert.match(WIZARD, /brand\.pictureChoice === 'upload' && !tpl && \(\s*<input className=\{input\} placeholder="The address of a photo of your work/);
});

test("the screen words are the mockup's, word for word; no dashes, no platform words", () => {
  const all = [...Object.values(YEAR_WORDS), ...Object.values(PHOTO_WORDS), ...Object.values(RESTYLE_WORDS), ...photoSlots([]).map((s) => s.label)].join("\n");
  for (const w of MOCKUP_WORDS) assert.ok(all.includes(w), w);
  assert.doesNotMatch(all, /[–—]|\btenants?\b|\bcredits?\b/i);
});

test("Q7: the Pages step and the Website Tour name the Request a quote button, never a free quote", () => {
  assert.ok(WIZARD.includes("(logo, menu, phone, Request a quote button)"));
  assert.doesNotMatch(WIZARD, /Get a free quote/);
  assert.doesNotMatch(JSON.stringify(WEBSITE_TOUR_STEPS), /free quote/i);
});

/* ── Gate B: Tour, How To ─────────────────────────────────────────────── */

test("Gate B: the Tour has a Try another style stop and the build stops name the new parts; the How To teaches them", () => {
  const ids = WEBSITE_BUILD_STEPS.map((s) => s.id);
  assert.equal(ids.at(-1), "arion.newsite_restyle");
  assert.ok(TOPIC.tour.includes("arion.newsite_restyle"));
  const byId = Object.fromEntries(WEBSITE_BUILD_STEPS.map((s) => [s.id, s.explain.body]));
  assert.match(byId["arion.newsite_build"], /Year you started/);
  assert.match(byId["arion.newsite_brand"], /up to 6/);
  assert.match(byId["arion.newsite_building"], /Your photos are used/);
  assert.match(byId["arion.newsite_restyle"], /Try another style[\s\S]*Your website can say more[\s\S]*Add them and build again/);
  const howTo = JSON.stringify(TOPIC.sections);
  for (const w of ["Year you started", "Use my own job photos", "Upload a photo", "Try another style", "Your website can say more", "Add them and build again", "IDA Basic check"]) assert.ok(howTo.includes(w), w);
  // 9 Dec 2026: the topic was refreshed on 8 Dec 2026 (Brand kit work), so its updated date moved on purpose.
  assert.equal(TOPIC.updated, "2026-12-08");
  assert.doesNotMatch(howTo + JSON.stringify(WEBSITE_BUILD_STEPS), /[–—]|\btenants?\b|\bcredits?\b/i);
});
