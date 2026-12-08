// pbp-s5-fixes-1129.test.mjs - the 29 Nov 2026 12:56Z pre-walk findings D-PBP-S5-* (Digital Presence, MASTER_DEFECT_REGISTER):
// one check per fix, worded as what the owner sees.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s5-fixes-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { basicRoute, comingSoonLine } from "../src/lib/idaBasic/route.ts";
import { idaBasic, isHere, setHereBoost, HERE_BOOST } from "../src/lib/idaBasic/engine.ts";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { helpExcerptsFor } from "../src/lib/idaHelpContext.ts";
import { semanticMap } from "../src/lib/idaBasic/serverCorpus.ts";
import { storageMeter, STORAGE_LABEL } from "../src/lib/socialLimits.ts";
import { siteLabels } from "../src/arion/siteLabel.ts";
import { primaryLocationId } from "../src/arion/pages/business/BusinessLocations.tsx";
import { gbpErrorBody, gbpOffersOverview } from "../src/arion/pages/business/GbpStatusCard.tsx";
import { dnsEmptyWords } from "../src/arion/pages/hosting/HostingDomainDns.tsx";
import { ANALYTICS_CONNECT_WORDS, ANALYTICS_CONNECT_HREF } from "../src/arion/analytics/AnalyticsNotConnected.tsx";
import { TOPIC as GBP } from "../src/help/howto/google-business-profile.ts";
import { TOPIC as ARION } from "../src/help/howto/arion-basics.ts";
import { TOPIC as BRAND } from "../src/help/howto/business-profile-brand-kit.ts";
import { TOPIC as CREATIVE } from "../src/help/howto/creative-studio-posts.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
/** The file without its comments: a fix's note may quote the old words. */
const code = (p) => read(p).replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const index = JSON.parse(read("src/help/helpIndex.json"));
const DEPS = { index, features: null, flowNames: [] };
const INSIGHTS = "/app/services/arion_ia_insights_health";
const LOCATIONS = "/app/services/arion_business_locations";
const section = (topic, heading) => topic.sections.find((s) => s.heading === heading);

test("D-PBP-S5-INSIGHTS-ANSWER: asked on ARION Insights > Overview, 'why is my insights page blank' is this page's blank-page steps with Open Insights Overview, never STELLA's reports", () => {
  const b = basicRoute("why is my insights page blank", [], { ...DEPS, here: INSIGHTS });
  assert.equal(b.kind, "answer");
  assert.equal(b.result.kind, "answer");
  assert.equal(b.result.doc.id.startsWith("insights-basics#steps-when-a-score-or-a-page-says-not-connected-yet"), true, b.result.doc?.id);
  assert.doesNotMatch(b.message.text, /Cash basis|Ledger & Reporting/);
  const card = b.message.pages.find((p) => p.route);
  assert.equal(card.route, INSIGHTS, "Open goes to the page the owner is on");
  // The page boost is what does it: off, the same question is STELLA's reports troubleshooting again.
  setHereBoost(1);
  try {
    const off = basicRoute("why is my insights page blank", [], { ...DEPS, here: INSIGHTS });
    assert.notEqual(off.result.doc?.id?.startsWith("insights-basics#steps-when-a-score"), true, "mutation: no page boost, no page answer");
  } finally { setHereBoost(null); }
  assert.equal(HERE_BOOST, 1.5);
});

test("page context only moves an answer when the chat says where it is (the question banks name no page)", () => {
  const corpus = buildCorpus();
  const blank = corpus.byId.get([...corpus.byId.keys()].find((k) => k.startsWith("insights-basics#steps-when-a-score")));
  assert.equal(isHere(blank, INSIGHTS), true);
  assert.equal(isHere(blank, `${INSIGHTS}?siteId=E68A`), true, "the query string is not the page");
  assert.equal(isHere(blank, "/app/services/stella_ia_insights_trends"), false);
  assert.equal(isHere(blank, null), false);
  const a = idaBasic("how do i send an invoice", [], { corpus });
  const b = idaBasic("how do i send an invoice", [], { corpus, here: null });
  assert.equal(a.kind, b.kind);
  assert.equal(a.doc?.id, b.doc?.id);
  // The help IDA's AI gets leads with the page's own section too.
  const help = helpExcerptsFor("why is my insights page blank", index, null, INSIGHTS);
  assert.match(help[0].title, /^Insights basics/);
});

test("D-PBP-S5-LOCATIONS-IDA: on Business Profile > Locations, 'how do I add a second location' asks which: OLIVER's branches or this page's Google locations", () => {
  const b = basicRoute("how do I add a second location", [], { ...DEPS, here: LOCATIONS });
  assert.equal(b.result.kind, "choose");
  const ids = b.result.options.map((d) => d.id);
  assert.ok(ids.some((id) => id.startsWith("oliver-basics#steps-add-change-or-close-a-location")));
  assert.ok(ids.some((id) => id.startsWith("google-business-profile#steps-see-your-google-locations")));
  // With the meaning model (LUMEN's real answer for this question, clicked on :5173): OLIVER's word-for-word ask is near 1,
  // the Google locations 0.74; on this page it is still a "Do you mean" (the page band, DECIDE_DEFAULT.doubtClose).
  const meaning = semanticMap({ mean: 0.2115, max: 1, scores: [
    { id: "oliver-basics#steps-add-change-or-close-a-location-a-branch-of-your-business", cos: 1 },
    { id: "google-business-profile#steps-see-your-google-locations-and-set-the-primary-one-business-profile-locatio", cos: 0.7415 },
    { id: "add-a-website#who-it-is-for-step-1", cos: 0.7345 },
  ] });
  assert.equal(basicRoute("how do I add a second location", [], { ...DEPS, here: LOCATIONS, meaning }).result.kind, "choose");
  assert.equal(basicRoute("how do I add a second location", [], { ...DEPS, meaning }).result.kind, "answer");
  // Asked anywhere else it is still OLIVER's branches (the bank's answer).
  assert.equal(basicRoute("how do I add a second location", [], DEPS).result.doc.id.startsWith("oliver-basics#steps-add-change-or-close-a-location"), true);
  const steps = section(GBP, "Steps: see your Google locations and set the primary one (Google Business Profile, Locations)").steps.join(" ");
  assert.match(steps, /added on Google itself[\s\S]*Re-sync from Google/);
  assert.match(steps, /Settings \(the gear\) → OLIVER → Locations/);
});

test("D-PBP-S5-MAILBOXES-IDA: 'does my plan come with email' says Business mailboxes are coming soon before the plan counts", () => {
  const b = basicRoute("does my plan come with email", [], { ...DEPS, here: "/app/services/arion_mailboxes" });
  assert.equal(b.result.doc.id, "business-mailboxes#what-you-get");
  assert.match(b.message.text, /^Coming soon: Business mailboxes\./);
  assert.match(b.message.text, /Standard 1, Pro 3, Business 10/, "the How To's own words follow");
  // A business whose answer says it is live gets no line.
  assert.equal(comingSoonLine({ topicId: "business-mailboxes" }, { index, features: { arion_mailboxes: { allowed: true, availability: "live" } } }), null);
  assert.equal(comingSoonLine({ topicId: "creative-studio-posts" }, { index, features: null }), null);
  // IDA's AI (a business where IDA does work) gets the same line in the help that goes with the question.
  const help = helpExcerptsFor("does my plan come with email", index, null, "/app/services/arion_mailboxes");
  const mail = help.find((h) => /business mailbox on your own domain: What you get/.test(h.title));
  assert.ok(mail, help.map((h) => h.title).join(" | "));
  assert.match(mail.text, /^Coming soon: Business mailboxes is not switched on yet/);
});

test("D-PBP-S5-SOCIALHUB-IDA: a plan-limit question is the business's own numbers (free, Social channels card) even when it says 'social' and 'plan'", () => {
  const src = read("src/lib/argusDo.ts");
  const at = src.indexOf("if (!basicTurn && !multiPart(t) && accountQuestion(t))");
  const work = src.indexOf("if (isWorkMessage(t, { inContent: deps.inContent === true })");
  assert.ok(at > 0 && at < work, "the plan question is asked before the work test");
});

test("D-PBP-S5-SECURITY-ANSWER: the Security How To says what 'No security plugin detected' means", () => {
  const s = section(ARION, "Steps: check your website's security and switch a protection on (Hosting, Security)").steps.join(" ");
  assert.match(s, /If Overview says No security plugin detected[\s\S]*cannot say whether your website is being attacked/);
  assert.match(read("src/arion/pages/website/SecurityOverview.tsx"), /No security plugin detected on \{domain\}/);
});

test("D-PBP-S5-LOCATIONS-PRIMARY: exactly one location is Primary, even when two rows are flagged", () => {
  const rows = [
    { location_id: "A", is_primary: true },
    { location_id: "B", is_primary: true },
    { location_id: "C", is_primary: false },
  ];
  assert.equal(primaryLocationId(rows, "B"), "B", "the API's meta.primary wins");
  assert.equal(primaryLocationId(rows, null), "A", "else the first flagged in the API's order");
  assert.equal(primaryLocationId(rows, "C"), "A", "a meta.primary that is not flagged is ignored");
  assert.equal(primaryLocationId([{ location_id: "Z", is_primary: false }], null), null);
  const src = read("src/arion/pages/business/BusinessLocations.tsx");
  assert.doesNotMatch(src, /Business Overview, Reviews, Posts, and Insights tabs/, "no Posts tab that does not exist");
  assert.match(src, /Overview, Reviews, Performance and Services pages/);
});

test("D-PBP-S5-LOCATIONS-PHONE: Locations is the base structure's DataTable (cards on a phone, Set as primary on each)", () => {
  const src = read("src/arion/pages/business/BusinessLocations.tsx");
  assert.match(src, /import \{ DataTable, type Column \} from '..\/..\/..\/components\/oliver\/ui\/DataTable'/);
  assert.match(src, /<DataTable rows=\{locations\} columns=\{columns\}/);
  assert.match(src, /key: 'actions', header: 'Actions', align: 'right', phone: 'full'/);
  assert.doesNotMatch(src, /<table style=\{\{ width: '100%'/);
});

test("D-PBP-S5-BIZPROFILE-CONNECT: Reviews, Performance and Services name ONE connect path (Business Profile > Overview, Connect Google) with a button there", () => {
  for (const s of ["insights", "reviews", "services"]) {
    const w = gbpErrorBody(null, s);
    assert.match(w, /Business Profile → Overview \(press Connect Google\)/, s);
    assert.doesNotMatch(w, /Settings → Connected Accounts/, s);
    assert.equal(gbpOffersOverview(null, s), true, s);
  }
  assert.equal(gbpOffersOverview(null, "overview"), false, "Overview has its own Connect Google");
  assert.equal(gbpOffersOverview("gbp_quota_exceeded", "reviews"), false, "nothing to do on Overview while Google is the hold-up");
  assert.match(gbpErrorBody("gbp_location_not_selected", "reviews"), /Choose your business listing/);
  assert.match(gbpErrorBody("gbp_auth_expired", "reviews"), /Account menu \(top right\) → Business settings → Connected Accounts/);
  assert.match(read("src/arion/pages/business/BusinessServices.tsx"), /surface="services"/);
  for (const f of ["src/arion/pages/business/BusinessLocations.tsx", "src/arion/pages/business/BusinessPosts.tsx", "src/arion/pages/business/GbpStatusCard.tsx"]) {
    assert.doesNotMatch(code(f), /in Settings → Connected Accounts/, f);
  }
});

test("D-PBP-S5-MEDIA-METERS / BRANDKIT-METERS / CANVAS-HEADER: each header shows its own page's meter or none, never SPARK's", () => {
  const m = storageMeter({ data: { usedBytes: 1.5 * 1024 ** 3, limitBytes: null, limitGb: 10, full: false } });
  assert.deepEqual([m.label, m.used, m.limit], [STORAGE_LABEL, 1.5, 10]);
  assert.match(m.hover, /1\.5 GB of the 10 GB your plan keeps/);
  assert.equal(storageMeter({ data: {} }), null, "not read: no meter, never a made-up 0");
  // The DEV Summit library on :5173 (41,563,530 bytes) read "0 / 200": under 1 GB it keeps two decimals and says MB.
  const small = storageMeter({ data: { usedBytes: 41563530, limitGb: 200 } });
  assert.equal(small.used, 0.04);
  assert.match(small.hover, /^39\.6 MB of the 200 GB/);
  assert.equal(storageMeter(null), null);
  assert.equal(storageMeter({ data: { usedBytes: 0, limitGb: null } }).limit, null);
  assert.match(read("src/pages/myBrand/AssetLibraryPage.tsx"), /meters=\{<StorageLimitsChip \/>\}/);
  assert.match(read("src/pages/myBrand/BrandKitPage.tsx"), /meters=\{false\}/);
  assert.match(read("src/pages/myBrand/TemplateStudioPage.tsx"), /meters=\{<SocialLimitsChip \/>\}/, "Canvas keeps the decided RR-a5.1 meters");
  const shell = read("src/components/spark/SparkPageShell.tsx");
  assert.match(shell, /\{meters \?\? <UsageChip \/>\}/, "false is not null: no meters, SPARK's chip only when left out");
  const intro = section(CREATIVE, "What Social Hub and Creative Studio are").text.join(" ");
  assert.match(intro, /Canvas Studio's header shows the same Networks and Posts this month as Social Hub/);
  assert.match(intro, /a design marked Old editor/);
  assert.match(intro, /Media Studio's header shows Storage \(GB\)/);
});

test("D-PBP-S5-MEDIA-WEBSITE: Website > Media names no Hosting Plugins page", () => {
  const src = code("src/arion/pages/website/PerformanceImages.tsx");
  assert.doesNotMatch(src, /Hosting → Plugins/);
  assert.match(src, /Image optimization is not switched on for your website/);
});

test("D-PBP-S5-HOSTING-AGENCY-CARD: the DNS list says No DNS records to show yet when nothing was searched", () => {
  assert.match(dnsEmptyWords("", 0), /^No DNS records to show yet\./);
  assert.match(dnsEmptyWords("mx", 0), /^No DNS records to show yet\./);
  assert.equal(dnsEmptyWords("mx", 4), "No DNS records match your search.");
});

test("D-PBP-S5-ANALYTICS-CONNECT: every Website Analytics page has one Connect Google button and its own sentence", () => {
  const words = Object.values(ANALYTICS_CONNECT_WORDS);
  assert.equal(new Set(words).size, words.length, "no two pages share a sentence");
  assert.equal(ANALYTICS_CONNECT_HREF, "/app/settings/integrations");
  for (const [f, page] of [["AnalyticsOverview", "overview"], ["AnalyticsTraffic", "traffic"], ["AnalyticsAudience", "audience"], ["AnalyticsContent", "content"], ["AnalyticsConversions", "conversions"]]) {
    const src = read(`src/arion/pages/analytics/${f}.tsx`);
    assert.match(src, new RegExp(`<AnalyticsNotConnected page="${page}" />`), f);
    assert.doesNotMatch(src, /Go to Settings/, f);
  }
  assert.doesNotMatch(JSON.stringify(ARION.sections), /Go to Settings/);
});

test("D-PBP-S5-SETTINGS-JARGON: plain words on Service Area and Plugin Provisioning; two sites with one name are told apart", () => {
  assert.doesNotMatch(code("src/arion/pages/iainsights/ArionServiceAreaPage.tsx"), /trend engine uses this|Insights engines compare|Visibility &amp; Reach engine|Visibility & Reach engine/);
  const prov = code("src/pages/arion/ArionPluginProvisioningPage.tsx");
  assert.doesNotMatch(prov, /Mint a one-time code|"Mint code"|WP-CLI snippet|Magic link/);
  assert.match(prov, /"Make code"/);
  const sites = [
    { siteId: "1", primaryDomain: "localhost:8084", wpUrl: null, createdAt: "2026-07-22T10:00:00Z" },
    { siteId: "2", primaryDomain: "localhost:8084", wpUrl: null, createdAt: "2026-10-22T10:00:00Z" },
    { siteId: "3", primaryDomain: "summitlawn.example", wpUrl: null, createdAt: "2026-10-22T10:00:00Z" },
  ];
  const labels = siteLabels(sites);
  assert.equal(new Set(labels).size, 3, labels.join(" | "));
  assert.match(labels[0], /^localhost:8084, created Jul 2\d, 2026$/);
  assert.equal(labels[2], "summitlawn.example");
});

test("D-PBP-S5-BIZPROFILE-DUP: Business Profile shows the logo and colors with Edit on Brand Identity and never writes them", () => {
  const src = read("src/pages/settings/TenantSettings.tsx");
  assert.match(src, /data-testid="business-profile-brand-borrowed"/);
  assert.match(src, /Edit on Brand Identity/);
  const save = src.slice(src.indexOf("const updated = await patch<OrgProfile>('/settings', {"), src.indexOf("const updated = await patch<OrgProfile>('/settings', {") + 1500);
  assert.doesNotMatch(save, /logoUrl: draft\.logoUrl|brandColor: draft\.brandColor/);
  assert.doesNotMatch(src, /<label className="block text-sm font-medium text-gray-700">Brand Colors<\/label>/);
  assert.match(read("src/pages/settings/BrandIdentityPage.tsx"), /This page is its ONE writer/);
  const steps = section(BRAND, "Steps: change your address, phone or logo").steps.join(" ");
  assert.match(steps, /one home, Brand Identity/);
  assert.match(read("src/journeys/content/accountPages.ts"), /targetSelector: '\[data-tour="business-profile-brand"\]'/);
});

test("D-PBP-S5-INSIGHTS-NAMES / INSIGHTS-PHONE: no repeated Overview breadcrumb; tabs wrap and the question drops under the title on a phone", () => {
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /crumbs = \[\];\n/);
  assert.match(bi, /\{crumbs\.length > 0 && <Crumbs parts=\{crumbs\} \/>\}/);
  assert.doesNotMatch(bi, /crumbs = \[\{ label: m\.name \}, \{ label: "Insights" \}, \{ label: "Overview" \}\]/);
  for (const f of ["src/components/insights/InsightsBI.tsx", "src/pages/insights/ManagerPlanPage.tsx"]) {
    const s = read(f);
    assert.match(s, /className="flex max-w-full flex-shrink-0 flex-wrap gap-0\.5 rounded-\[9px\]/, f);
    assert.match(s, /<em className="block text-\[12\.5px\] font-normal not-italic text-slate-500 sm:ml-2\.5 sm:inline">/, f);
  }
  assert.match(read("src/pages/insights/ManagerPlanPage.tsx"), /flex min-h-\[42px\] flex-wrap items-center gap-x-3/);
  assert.match(bi, /mode === "phone" \? "flex-wrap gap-y-0\.5" : "h-4 overflow-hidden whitespace-nowrap"/, "a chart's legend wraps on a phone");
  assert.match(read("src/help/howto/reading-insights.ts"), /The first tile is the product's score, named for it \(ARION score on Digital Presence/);
});
