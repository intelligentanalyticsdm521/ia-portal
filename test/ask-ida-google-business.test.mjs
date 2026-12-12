// test/ask-ida-google-business.test.mjs - D-ASKIDA-GBP-SAYS-NOT-OPEN (16 Nov 2026).
//
// Brandon, 16 Nov 2026: "GBP - Intelligent Analytics I'll connect it for them. IDA AI will
// not, IDA Basic can help them get connected". Ask IDA said "connecting it yourself isn't open
// yet" while Business Profile > Overview already offered Connect Google; Settings showed a
// "Coming soon" tile.
//
//   1. a self-serve business gets the steps on the real screen and its live state;
//   2. an agency's client is told its agency connects it, with Talk to someone;
//   3. the Settings card is the real card (no Coming soon, no IA master account auto-provision),
//      and tells an agency's client the same;
//   4. the connect prompts are on (GBP_ENABLED) and the status card never sends a business to
//      Google Cloud Console.
//
// MUTATIONS (each made, red here, restored):
//   M1 googleBusinessAnswer ignores agencyClient                    -> "an agency's client" red
//   M2 googleBusinessStateFrom reads agencyClient truthy ("yes")    -> "the reader" red
//   M3 GBP_PICKER_ENABLED-style gate back in TenantSettings          -> "Settings card" red
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { answerData } from "../src/lib/askArgusData.ts";
import { googleBusinessAnswer, googleBusinessSteps, BUSINESS_PROFILE_ROUTE } from "../src/lib/googleBusinessConnect.ts";
import { googleBusinessStateFrom } from "../src/hooks/useGoogleBusinessReader.ts";
import { gbpErrorBody, gbpErrorTitle } from "../src/arion/pages/business/GbpStatusCard.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const Q = "how do I connect my google business profile";
const src = (google, over = {}) => ({
  lumenGet: async () => { throw new Error("no LUMEN read"); },
  flows: null, usage: null, features: null, business: "Summit Lawn",
  socialConnections: async () => { throw new Error("Social Channels is not read for Google Business Profile"); },
  googleBusiness: google === undefined ? null : async () => { if (google instanceof Error) throw google; return google; },
  ...over,
});

describe("1. a self-serve business connects its own", () => {
  test("not connected: the steps on Business Profile, the same-email rule, a Connect button", async () => {
    const a = await answerData("channel", Q, src({ connected: false, agencyClient: false, agencyName: "Intelligent Analytics" }), INDEX);
    assert.match(a.text, /^Google Business Profile isn't connected yet for Summit Lawn\. To connect it:\n1\. Press Connect Google Business Profile below, or open Digital Presence → Google Business Profile → Overview\./);
    assert.match(a.text, /Under I already have a Google Business Profile, press Connect Google\. Google shows its list of accounts/);
    assert.match(a.text, /pick yours under Choose your business listing and press Use this listing/);
    assert.match(a.text, /Under I need one created, press Get started/);
    assert.match(a.text, /different email than the one you sign in here with/);
    assert.match(a.text, /confirm it before anything is connected/);
    assert.doesNotMatch(a.text, /has to be the same email|is refused/);
    assert.doesNotMatch(a.text, /isn't open yet|Social Channels|[–—]|tenant|credits|OAuth|GBP/);
    assert.equal(a.pages.length, 1);
    assert.equal(a.pages[0].route, BUSINESS_PROFILE_ROUTE);
    assert.equal(a.pages[0].open, "Connect Google Business Profile");
  });
  test("connected: says so and where it is", async () => {
    const a = await answerData("channel", Q, src({ connected: true, agencyClient: false, agencyName: null }), INDEX);
    assert.match(a.text, /^Google Business Profile is connected for Summit Lawn\. Your listing, reviews and performance are on Digital Presence → Google Business Profile → Overview\./);
    assert.equal(a.pages[0].open, "Open Google Business Profile");
  });
  test("nothing could be read: says so, the steps still come", async () => {
    for (const s of [src(new Error("500")), src(undefined)]) {
      const a = await answerData("channel", Q, s, INDEX);
      assert.match(a.text, /^I couldn't check whether Google Business Profile is connected just now\. To connect it:\n1\./);
    }
  });
  test("a plan without Business Profile says which plan has it", () => {
    const a = googleBusinessAnswer({ connected: false, agencyClient: false, agencyName: null }, { features: { arion_business_overview: { allowed: false, needs: "ARION Free" } } });
    assert.match(a.text, /^Your plan doesn't include Google Business Profile yet\. It comes with ARION Free/);
    assert.equal(a.tone, "warn");
    assert.equal(a.pages[0].needs, "ARION Free");
  });
  test("the steps name the buttons on the screen", () => {
    const screen = read("src/arion/pages/business/BusinessOverview.tsx");
    for (const words of ["I already have a Google Business Profile", "Connect Google", "Choose your business listing", "Use this listing", "I need one created", "Get started", "Connect Google & Create"]) {
      assert.ok(screen.includes(words), words);
      assert.ok(googleBusinessSteps().join(" ").includes(words), words);
    }
  });
});

describe("2. an agency's client is connected by its agency", () => {
  test("not connected: the agency connects it, Talk to someone", async () => {
    const a = await answerData("channel", Q, src({ connected: false, agencyClient: true, agencyName: "Intelligent Analytics" }), INDEX);
    assert.match(a.text, /^Intelligent Analytics connects your Google Business Profile for you\. Press Talk to someone and they'll set it up with you\./);
    assert.deepEqual(a.suggestions, ["Talk to someone"]);
    assert.doesNotMatch(a.text, /1\. /);
  });
  test("connected: the agency looks after it", () => {
    const a = googleBusinessAnswer({ connected: true, agencyClient: true, agencyName: "Intelligent Analytics" }, { business: "Briarwood Dental" });
    assert.match(a.text, /^Google Business Profile is connected for Briarwood Dental\. Intelligent Analytics looks after the connection for you\./);
  });
  test("an agency with no recorded name is 'Your service provider'", () => {
    assert.match(googleBusinessAnswer({ connected: false, agencyClient: true, agencyName: null }).text, /^Your service provider connects/);
  });
});

describe("3. the reader", () => {
  test("the reader: connected from any website, agencyClient only when the answer says true or false", () => {
    assert.deepEqual(googleBusinessStateFrom({ sites: [{ integrations: { googleBusinessProfile: false } }, { integrations: { googleBusinessProfile: true } }] }, { name: "IA", agencyClient: true }), { connected: true, agencyClient: true, agencyName: "IA" });
    assert.deepEqual(googleBusinessStateFrom({ sites: [] }, { name: null, agencyClient: false }), { connected: false, agencyClient: false, agencyName: null });
    assert.deepEqual(googleBusinessStateFrom(null, null), { connected: null, agencyClient: null, agencyName: null });
    assert.equal(googleBusinessStateFrom(null, { agencyClient: "yes" }).agencyClient, null);
    const hook = read("src/hooks/useGoogleBusinessReader.ts");
    assert.match(hook, /getArionSetupSignals/);
    assert.match(hook, /getAgencyIdentity/);
    assert.ok(!/method:\s*"(POST|PUT|PATCH|DELETE)"|anthropic|openai/i.test(hook));
    assert.match(read("src/hooks/useFreeAnswers.ts"), /googleBusiness,/);
  });
});

describe("4. the screens", () => {
  test("Settings card: the real card, no Coming soon, no master account auto-provision; an agency's client gets the line", () => {
    const s = read("src/pages/settings/TenantSettings.tsx");
    assert.doesNotMatch(s, /GBP_PICKER_ENABLED/);
    assert.doesNotMatch(s, /Improved integration coming soon/);
    assert.doesNotMatch(s, /handleAutoProvision|master Google account/);
    assert.match(s, /function GbpIntegrationCard\([^)]*\)[^{]*\{\s*return <GbpIntegrationCardFull/);
    assert.match(s, /agencyClient === true\) setAgencyNote\(gbpAgencyNote/);
    assert.match(s, /Create my Business Profile/);
  });
  test("Business Profile: an agency's client sees the Talk to card above Connect it yourself", () => {
    const s = read("src/arion/pages/business/BusinessOverview.tsx");
    assert.match(s, /\{agencyClient && \([\s\S]{0,200}?<div data-tour="gbp-agency-card">\s*<ConsultingUpsell\s*headline="\{agency\} connects your Google Business Profile for you\."/);
  });
  test("the connect prompts are on, and the Get Started step opens Business Profile", () => {
    assert.match(read("src/config/featureFlags.ts"), /export const GBP_ENABLED = true;/);
    assert.match(read("src/components/command/GetStartedCard.tsx"), /label: "Connect Google Business Profile", description: "[^"]+", route: "\/app\/services\/arion_business_overview"/);
  });
  test("the status card never sends a business to Google Cloud Console", () => {
    for (const e of ["gbp_quota_exceeded", "gbp_api_disabled", "gbp_auth_expired"]) {
      const words = gbpErrorTitle(e) + " " + gbpErrorBody(e, "overview");
      assert.doesNotMatch(words, /Cloud Console|APIs & Services|quota|API|authentication/, e);
    }
    assert.match(gbpErrorBody("gbp_quota_exceeded", "overview"), /there's nothing for you to do/);
  });
});

describe("5. Gate B: Tour, Self Guided and How To", () => {
  test("the How To topic, its Tour and Self Guided, and the stops point at markers on the page", async () => {
    const { topicById } = await import("../src/help/topics.ts");
    const t = topicById("google-business-profile");
    assert.ok(t, "the topic is listed");
    assert.deepEqual(t.path, ["Digital Presence", "Google Business Profile", "Overview"]);
    assert.ok(t.tour.includes("arion.arion_business_overview"));
    assert.deepEqual(t.selfGuided, ["arion.arion_business_overview"]);
    const how = t.sections.map((s) => [s.heading, ...(s.text || []), ...(s.steps || [])].join(" ")).join(" ");
    for (const words of ["Connect Google", "Choose your business listing", "Use this listing", "I need one created", "Connect Google & Create", "Select Business", "agency"]) assert.ok(how.includes(words), words);
    assert.doesNotMatch(how, /[\u2013\u2014]|tenant|credits|OAuth|GBP/);
    const pages = read("src/journeys/content/arionPages.ts");
    const screen = read("src/arion/pages/business/BusinessOverview.tsx");
    for (const m of ["gbp-connect-have", "gbp-connect-create"]) {
      assert.ok(pages.includes(`[data-tour="${m}"]`), m);
      assert.ok(screen.includes(`data-tour="${m}"`), m);
    }
    const idx = JSON.parse(read("src/help/helpIndex.json"));
    assert.ok(JSON.stringify(idx).includes("google-business-profile"), "the help index was rebuilt with the topic");
  });
});
