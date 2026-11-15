// Add a website (mockup knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html, approved by Brandon
// 15 Nov 2026 14:30Z "Approve as shown"): the flow's steps and words (arion/addWebsite/addWebsiteFlow.ts), the
// page (pages/sites/AddWebsiteFlow.tsx), the build's inputs from the answers, IDA Basic's card, the tutorials
// (Gate B) and the old wizard's feature list (Gate D).
//
// Mutation-tested by hand on 15 Nov 2026 (each broke the named test, then was put back):
//   AWP-M1 canContinue step 0 ignores the sister set-up             -> "step 1"
//   AWP-M2 startInputs keeps the logo for "Same family, new name"   -> "the build's inputs"
//   AWP-M3 startInputs siteType 'wordpress'                         -> "the build's inputs"
//   AWP-M4 the Self Guided's last stop advances by clicking Pay     -> "Self Guided never pays"
//   AWP-M5 the classic route removed from App.tsx                   -> "Gate D"
//   AWP-M6 a mockup sentence reworded in WORDS                      -> "the mockup's words"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  WORDS, STEP_NAMES, emptyAnswers, pickWho, canContinue, goesToAddBusiness, prefillAbout, aboutTitle, areaLabel, addBody, startInputs,
  servicesList, lookFor, bestTag, cardLabel, sisterAddWebsitePath, ADD_BUSINESS_FROM_ADD_WEBSITE, freeLabel, addressFrom, siteName,
} from "../src/arion/addWebsite/addWebsiteFlow.ts";
import { ADD_WEBSITE_STEP } from "../src/journeys/content/accountPages.ts";
import { TOPIC } from "../src/help/howto/add-a-website.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const MOCKUP = "C:/Users/brand/OneDrive/Desktop/Claude Code Session Sync/knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html";
let mockup = null;
try { mockup = readFileSync(MOCKUP, "utf8"); } catch { mockup = null; }

test("the mockup's words: steps, options, headings, checkout and Done, row for row", (t) => {
  assert.deepEqual([...STEP_NAMES], ["Who is it for", "Brand", "Domain", "About", "Checkout", "Done"]);
  const words = [
    WORDS.title, WORDS.whoQuestion, WORDS.who.location.title, WORDS.who.location.sub, WORDS.who.brand.title, WORDS.who.brand.sub,
    WORDS.who.business.title, WORDS.who.business.sub, WORDS.setupQuestion, WORDS.setup.sister.title, WORDS.setup.sister.sub,
    WORDS.setup.here.title, WORDS.setup.here.sub, WORDS.brandTitle, WORDS.brand.same.title, WORDS.brand.same.sub, WORDS.brand.family.title,
    WORDS.brand.family.sub, WORDS.brand.new.title, WORDS.brand.new.sub, ...WORDS.feels, WORDS.domainTitle, WORDS.domainNew, WORDS.domainOwn,
    WORDS.aboutLead, WORDS.checkoutTitle, WORDS.checkoutNote, WORDS.pay, WORDS.startOver, WORDS.freeTitle, WORDS.freeBody, WORDS.seePlans,
    WORDS.notNow, WORDS.laterLead,
  ];
  if (!mockup) { t.diagnostic("the mockup is not on this machine: only the words' own rules are checked"); }
  for (const w of words) {
    assert.doesNotMatch(w, /—|\btenant\b|credits/i, w);
    if (mockup) assert.ok(mockup.includes(w.replace(/&/g, "&amp;")) || mockup.includes(w), `the mockup says: ${w}`);
  }
  assert.equal(aboutTitle({ who: "business" }), "About the new business");
  assert.equal(aboutTitle({ who: "location" }), "About this location");
  assert.equal(aboutTitle({ who: "brand" }), "About this brand");
  assert.deepEqual([areaLabel({ who: "location" }), areaLabel({ who: "brand" })], ["Location address", "Main service area"]);
  const page = read("src/pages/sites/AddWebsiteFlow.tsx");
  for (const s of ["Services (one per page)", "Who you serve", "Industry", "Business name", "Feel", "(prorated to your billing day)", "is being built.", "We will tell you when the first version is ready (usually a few minutes).", "Your current brand:", "(logo, colors and fonts from Brand identity)."]) {
    assert.ok(page.includes(s), `the page says: ${s}`);
  }
  // What a customer reads: the JSX text and the quoted sentences (code names like active.tenant are not words).
  const shown = [...page.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g), ...page.matchAll(/['"`]([^'"`\n]*\s[^'"`\n]*)['"`]/g)].map((m) => m[1]).join("\n");
  assert.doesNotMatch(shown, /—|\btenant\b|credits/i);
});

test("step 1: Continue needs who, and for a different business how it is set up; its own business goes to Add a business", () => {
  let a = emptyAnswers();
  assert.equal(canContinue(0, a), false);
  a = pickWho(a, "location");
  assert.equal(canContinue(0, a), true);
  a = pickWho(a, "business");
  assert.equal(canContinue(0, a), false, "a different business needs its set-up");
  a = { ...a, setup: "sister" };
  assert.equal(canContinue(0, a), true);
  assert.equal(goesToAddBusiness(a), true);
  assert.equal(ADD_BUSINESS_FROM_ADD_WEBSITE, "/app/businesses/add?from=add-website");
  assert.equal(pickWho(a, "brand").setup, null, "a new answer clears the set-up, as the mockup does");
  assert.equal(goesToAddBusiness({ ...a, setup: "here" }), false);
  assert.equal(sisterAddWebsitePath("ABC-1"), "/app/sites/new?sister_of=ABC-1");
});

test("steps 2 to 4: a new name for a new brand or family, the domain checked, the industry and services", () => {
  const a = { ...emptyAnswers(), who: "brand", brand: "family", brandName: "" };
  assert.equal(canContinue(1, a), false);
  assert.equal(canContinue(1, { ...a, brandName: "Briarwood Sleep" }), true);
  assert.equal(canContinue(1, { ...a, brand: "same" }), true);
  assert.equal(canContinue(2, a, { domainReady: false }), false);
  assert.equal(canContinue(2, a, { domainReady: true }), true);
  assert.equal(canContinue(3, { ...a, industry: "Dental", services: "" }), false);
  assert.equal(canContinue(3, { ...a, industry: "Dental", services: "Consults" }), true);
  assert.deepEqual(servicesList("Sleep apnea consult, Oral appliance therapy\n- consults\nSleep apnea consult"), ["Sleep apnea consult", "Oral appliance therapy", "consults"]);
  const first = { industry: "Dental", address: "1 Main St, Des Moines, IA 50309", serviceArea: "Des Moines, Ankeny", services: ["Cleanings", "Whitening"], audience: "Families" };
  const loc = prefillAbout({ ...emptyAnswers(), who: "location" }, first);
  assert.deepEqual([loc.industry, loc.area, loc.services, loc.audience], ["Dental", "1 Main St, Des Moines, IA 50309", "Cleanings, Whitening", "Families"]);
  assert.equal(prefillAbout({ ...emptyAnswers(), who: "brand" }, first).area, "Des Moines, Ankeny", "a brand: the main service area");
  assert.equal(prefillAbout({ ...emptyAnswers(), who: "brand", industry: "Sleep" }, first).industry, "Sleep", "what the person typed stays");
});

const PRE = {
  site: { siteId: "S2", tier: "business", siteType: "static", domain: "briarwoodsleep.com" },
  business: { name: "Briarwood Dental", kind: "", industry: "Dental", description: "", tagline: "", targetAudience: "Families", brandVoice: "", services: ["Cleanings"], serviceArea: null, differentiators: "", licenses: "", reviewsUrl: "", social: [], team: [], phone: "", email: "", websiteUrl: "", address: { line1: "1 Main St", city: "Des Moines", state: "IA", postal: "50309" }, hours: null },
  brand: { colors: { primary: "#123456", secondary: "#222222", accent: null }, fonts: { heading: "Lora", body: "Inter" }, logoUrl: "https://x/logo.png", hasBrand: true, suggested: { colors: { primary: "#0E8FA0", secondary: "#0F1630", accent: "#E8692A" }, fonts: { heading: "Montserrat", body: "Inter" }, because: "" } },
  looks: [], suggestedLook: "bold",
  pages: [{ id: "home", label: "Home", required: true, ticked: true }, { id: "about", label: "About", ticked: true }, { id: "shop", label: "Shop", ticked: false }],
  address: { label: "briarwooddental", freeDomain: "idasites.com", domainRule: "" },
  latestBuild: null, path: "self_serve", readProblems: [],
};

test("the build's inputs: Website Studio (static) always; brand by choice; the address the website has", () => {
  const base = { ...emptyAnswers(), who: "brand", industry: "Dental: sleep apnea care", area: "Des Moines, Iowa", services: "Sleep apnea consult, Oral appliance therapy", audience: "Adults who snore" };
  const same = startInputs(PRE, { ...base, brand: "same" }, { domainState: "set_up", domain: "briarwoodsleep.com" });
  assert.deepEqual([same.siteType, same.business.name, same.brand.logoUrl, same.brand.colors.primary, same.look], ["static", "Briarwood Dental", "https://x/logo.png", "#123456", "bold"]);
  assert.deepEqual(same.address, { kind: "buy", label: "", domain: "briarwoodsleep.com" });
  assert.deepEqual(same.business.services, ["Sleep apnea consult", "Oral appliance therapy"]);
  assert.deepEqual([same.business.industry, same.business.targetAudience], ["Dental: sleep apnea care", "Adults who snore"]);
  assert.deepEqual(same.pages, ["home", "about"]);
  const family = startInputs(PRE, { ...base, brand: "family", brandName: "Briarwood Sleep" }, { domainState: "waiting_nameservers", domain: "briarwoodsleep.com" });
  assert.deepEqual([family.business.name, family.brand.logoUrl, family.brand.colors.primary, family.brand.fonts.heading], ["Briarwood Sleep", null, "#123456", "Lora"]);
  assert.deepEqual(family.address, { kind: "free", label: "briarwoodsleep", domain: "" }, "an owned domain still waiting: the free address first");
  const fresh = startInputs(PRE, { ...base, brand: "new", brandName: "Briarwood Sleep", feel: "Premium and calm" }, { domainState: "set_up", domain: "briarwoodsleep.com" });
  assert.deepEqual([fresh.brand.colors.primary, fresh.brand.fonts.heading, fresh.brand.logoUrl, fresh.look], ["#0E8FA0", "Montserrat", null, "minimal"]);
  assert.equal(lookFor({ brand: "new", feel: "Friendly and local" }, "bold"), "classic");
  const loc = startInputs(PRE, { ...base, who: "location", brand: "same", area: "12 Oak St, Ames, IA 50010" }, { domainState: "set_up", domain: "x.com" });
  assert.deepEqual(loc.business.address, { line1: "12 Oak St", city: "Ames", state: "IA", postal: "50010" });
  assert.deepEqual(addressFrom("", PRE.business.address), PRE.business.address);
  assert.equal(freeLabel("Briarwood Sleep & Co."), "briarwoodsleepco");
  assert.equal(siteName({ brand: "same" }, "Briarwood Dental"), "Briarwood Dental");
});

test("the body the server takes: the sister set-up only for a different business; the agreed numbers ride along", () => {
  const a = { ...emptyAnswers(), who: "location", setup: "sister", brand: "same", domainMode: "own", domain: " GetIDA.ai ", industry: "x", services: "a, b" };
  const b = addBody(a, { expected: { proration_date: 1, due_now_cents: 2, monthly_after_cents: 3 } });
  assert.deepEqual([b.who, b.setup, b.domain, b.about.services, b.expected.due_now_cents], ["location", "here", { mode: "own", domain: "getida.ai" }, ["a", "b"], 2]);
  assert.equal(addBody({ ...a, who: "business", setup: "sister" }, { sisterOf: "F" }).sisterOf, "F");
});

test("IDA Basic's card: the sister copy names the best-fitting tag, else copies from the other business", () => {
  const tags = [{ id: 1, name: "Hygiene recall", contact_count: 40 }, { id: 2, name: "Sleep consult", contact_count: 14 }, { id: 3, name: "Sleep study", contact_count: 0 }];
  assert.deepEqual(bestTag(tags, ["Briarwood Sleep"]), { id: 2, name: "Sleep consult" });
  assert.equal(bestTag(tags, ["Maple Ortho"]), null);
  assert.equal(cardLabel('Copy contacts tagged "{tag}" to Briarwood Sleep', "Sleep consult", "Briarwood Dental"), 'Copy contacts tagged "Sleep consult" to Briarwood Sleep');
  assert.equal(cardLabel('Copy contacts tagged "{tag}" to Briarwood Sleep', null, "Briarwood Dental"), "Copy contacts from Briarwood Dental to Briarwood Sleep");
  assert.equal(cardLabel("Not now", null, "x"), "Not now");
  const contacts = read("src/pages/spark/SparkContactsPage.tsx");
  assert.match(contacts, /<AddWebsiteFollowupCard \/>/, "the card sits on SPARK Contacts");
  const card = read("src/components/spark/AddWebsiteFollowupCard.tsx");
  assert.match(card, /crossBusinessListRoute\(card\.fromTenantId/, "the copy opens the logged business-group copy; nothing is copied from the card");
});

test("Gate B: the Tour, the Self Guided and the How To; Self Guided never pays and never buys a domain", () => {
  assert.equal(ADD_WEBSITE_STEP.id, "settings.sites_new");
  assert.equal(ADD_WEBSITE_STEP.route, "/app/sites/new");
  const stops = ADD_WEBSITE_STEP.doIt;
  assert.ok(stops.length >= 10);
  const last = stops[stops.length - 1];
  assert.deepEqual([last.targetSelector, last.advance], ['[data-tour="add-website-pay"]', "next"], "it stops at Pay and build, never presses it");
  assert.match(last.body, /nothing is charged or bought/);
  assert.ok(!stops.some((s) => /add-website-pay/.test(s.targetSelector) && s.advance === "click"));
  assert.ok(stops.some((s) => /I already own one/.test(s.body)), "the practice picks a domain you own, so nothing is bought");
  const page = read("src/pages/sites/AddWebsiteFlow.tsx");
  for (const s of [...stops, ...ADD_WEBSITE_STEP.onPage]) {
    const id = /data-tour="([^"]+)"/.exec(s.targetSelector)[1];
    assert.ok(page.includes(`data-tour="${id}"`) || page.includes(`tour="${id}"`) || (id === "add-website-next" && page.includes("tour = 'add-website-next'")), `the page carries ${id}`);
  }
  assert.deepEqual([TOPIC.id, TOPIC.tour, TOPIC.selfGuided, TOPIC.open.route], ["add-a-website", ["settings.sites_new"], ["settings.sites_new"], "/app/sites/new"]);
  assert.match(read("src/help/topics.ts"), /aiWebsiteBuild, addAWebsite,/);
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  const list = Array.isArray(idx) ? idx : Object.values(idx).find(Array.isArray);
  assert.ok(list.some((e) => e.id === "topic:add-a-website"), "the help index was rebuilt with the How To");
  const howto = JSON.stringify(TOPIC);
  assert.doesNotMatch(howto, /—|\btenant\b|credits|\$\d/i, "no prices in the help words (checkout shows the plan's own)");
});

// GATE D (WORK_PROCESS section 9): the old wizard's features, read from pages/sites/AddSiteFlow.tsx, each
// ported, dropped (Brandon's yes needed) or later. The old wizard stays at /app/sites/new/classic, unlinked, until
// Brandon walks BOTH and passes; this test blocks its retire while any row still waits for him.
export const OLD_ADD_SITE_FEATURES = [
  { feature: "No active business: a plain message instead of the steps", status: "ported", proof: /No active business/ },
  { feature: "Back to dashboard link", status: "ported", proof: /WORDS\.back/ },
  { feature: "Step indicator", status: "ported", proof: /add-website-steps/ },
  { feature: "Domain step: buy a new domain (availability, price)", status: "ported", proof: /api\.newDomains/ },
  { feature: "Domain step: bring your own domain, nameserver check (HTTP 425 until it points)", status: "ported", proof: /api\.ownDomain|recheckDomain/ },
  { feature: "Domain step: WHOIS contact typed into the step", status: "changed", note: "the registrant is the Business Profile (as the AI website build does); missing fields are named with a link to Business Profile" },
  { feature: "Questionnaire: business name and industry", status: "ported", proof: /add-website-industry/ },
  { feature: "Brand intake step (brand questions)", status: "changed", note: "the mockup's Brand step: current brand / same family, new name / a new brand (name + feel); colors from the Brand kit or suggested" },
  { feature: "Branding step: color pickers", status: "needs Brandon", note: "drop: the mockup has no color pickers; colors are changed in Website Studio after the build" },
  { feature: "Site limit refusal (403) in words", status: "ported", proof: /plan\.offer\.words/ },
  { feature: "AI usage share line before the build (BIG_JOBS.site_build)", status: "needs Brandon", note: "drop: the AI website build is paid by Intelligent Analytics (its $5 cap), not the business's AI usage, so the line would be wrong" },
  { feature: "Submitting screen", status: "ported", proof: /Working\.\.\./ },
  { feature: "After submit: the WordPress provisioning status page (/app/sites/:siteId/provisioning)", status: "changed", note: "Done shows the AI website build's own progress (WebsiteBuildWizard) for the new Website Studio site; the old page stays for old WordPress sites" },
  { feature: "Makes a WordPress site (publish_mode wordpress, the AI WordPress worker)", status: "replaced", note: "12 Nov decision: Website Studio is THE builder; the new site is static" },
];

test("Gate D: every old feature is ported, changed or waits for Brandon; the old wizard is kept until he walks both", () => {
  const page = read("src/pages/sites/AddWebsiteFlow.tsx");
  for (const f of OLD_ADD_SITE_FEATURES) {
    assert.ok(["ported", "changed", "replaced", "needs Brandon", "later"].includes(f.status), f.feature);
    if (f.status === "ported") assert.match(page, f.proof, `ported: ${f.feature}`);
    else assert.ok(f.note, `a reason for: ${f.feature}`);
  }
  const old = read("src/pages/sites/AddSiteFlow.tsx");
  for (const s of ["DomainStep", "QuestionnaireStep", "BrandIntakeWizardStep", "BrandingStep", "jobShareWords", "provisionNewSite", "No active business"]) assert.ok(old.includes(s), `the feature list was read from the old wizard: ${s}`);
  const app = read("src/App.tsx");
  assert.match(app, /<Route path="sites\/new" element=\{<AddWebsiteFlow \/>\} \/>/);
  if (OLD_ADD_SITE_FEATURES.some((f) => f.status === "needs Brandon")) {
    assert.match(app, /<Route path="sites\/new\/classic" element=\{<AddSiteFlow \/>\} \/>/, "the old wizard is not retired before Brandon's Pass on both");
  }
});
