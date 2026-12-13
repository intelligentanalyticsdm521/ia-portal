// pbp-s6-fixes-1129.test.mjs - the 29 Nov 2026 pre-walk findings of stage 6 (Settings, your account, Automations and the
// rest; MASTER_DEFECT_REGISTER D-PBP-S6-*, stamped 2026-11-29T13:35Z). Each test fails without its fix.
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s6-fixes-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { findStepForPath } from "../src/components/PageHelpButton.tsx";
import { stepForBusiness } from "../src/journeys/businessRules.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { helpExcerptsFor } from "../src/lib/idaHelpContext.ts";
import { doRoute } from "../src/lib/argusDo.ts";
import { finderSeesOnlyGeneric } from "../src/lib/askArgusBubble.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const DEPS = { index: INDEX, features: null, flowNames: [], business: "Summit Lawn & Landscape" };
const client = { features: null, crewApp: undefined, hestiaPlan: null, consultingAudience: "client" };
const agency = { ...client, consultingAudience: "agency" };
const stepById = (id) => ALL_JOURNEYS.flatMap((j) => j.steps).find((s) => s.id === id);
const section = (q) => {
  const r = basicRoute(q, [], DEPS);
  assert.equal(r.kind, "answer", q);
  return r.result.kind === "answer" ? r.result.doc : null;
};

test("D-PBP-S6-CONSULT-PHONE: the client's Consulting menu shows only while Consulting is picked, and for a client from any page", () => {
  const src = read("src/components/AppShell.tsx");
  const memo = src.slice(src.indexOf("const subNavConfig = useMemo(() => {"), src.indexOf("const mainRef = useRef<HTMLElement>(null);"));
  assert.match(memo, /if \(activeProduct === "consulting" && clientConsultingMenu\(onClientConsultingSurface, effectiveIsFounder, agencyWorkspace\)\) \{\s*return clientConsultingSubNav;/);
  assert.doesNotMatch(memo, /if \(onClientConsultingSurface\) return clientConsultingSubNav;/, "a Consulting page no longer holds the menu when another product is picked");
  // The rule itself, as defaultRouteFor sends people: IA as itself and an agency's own people get the agency menu.
  const fn = src.slice(src.indexOf("export function clientConsultingMenu("), src.indexOf("/** Quick add puts"));
  const clientConsultingMenu = new Function("onClientSurface", "effectiveIsFounder", "agencyWorkspace", fn.slice(fn.indexOf("{") + 1, fn.lastIndexOf("}")));
  assert.equal(clientConsultingMenu(false, false, false), true, "a client picking Consulting from Home gets Home, Requests, Projects, Files, Access");
  assert.equal(clientConsultingMenu(true, false, false), true);
  assert.equal(clientConsultingMenu(false, true, false), false, "IA as itself keeps Overview, Work, Projects ...");
  assert.equal(clientConsultingMenu(false, false, true), false, "an agency's own people keep their Clients menu");
});

test("D-PBP-S6-TEAM-PHONE: Team Members on a phone is the base structure's DataTable cards with Role, Product access and Remove on each card", () => {
  const src = read("src/pages/settings/PlatformTeamAccess.tsx");
  assert.match(src, /import \{ DataTable, type Column \} from "..\/..\/components\/oliver\/ui\/DataTable";/);
  assert.match(src, /users\.length > 0 && isPhone && \(\s*<div data-testid="team-members-cards">\s*<DataTable rows=\{users\} columns=\{phoneColumns\}/);
  assert.match(src, /users\.length > 0 && !isPhone && \(\s*<table/);
  const cols = src.slice(src.indexOf("const phoneColumns"), src.indexOf("];", src.indexOf("const phoneColumns")));
  for (const [key, cell] of [["role", "roleCell"], ["products", "productsCell"], ["remove", "removeCell"]]) {
    assert.match(cols, new RegExp(`key: "${key}"[^\\n]*phone: "full"[^\\n]*${cell}\\(u\\)`), key);
  }
  // The Self Guided's Remove stop still finds its button on both.
  assert.match(src.slice(src.indexOf("const removeCell"), src.indexOf("const phoneColumns")), /data-tour="team-remove"/);
});

test("D-PBP-S6-TEAM-PHONE: a client's Team Members has Explain this page and Self Guided (the agency's step on the same address no longer wins and vanishes)", () => {
  const shownTo = (b) => (s) => stepForBusiness(s, b);
  // The bug: the first step on the address was the agency's, and a client is not shown it.
  const firstOnly = findStepForPath("/app/settings/team-members");
  assert.equal(firstOnly?.id, "consulting.agency_team");
  assert.equal(stepForBusiness(firstOnly, client), null);
  const forClient = findStepForPath("/app/settings/team-members", "", shownTo(client));
  assert.equal(forClient?.id, "settings.settings_team_members");
  assert.ok(forClient.doIt?.length > 0, "Self Guided offered");
  assert.equal(findStepForPath("/app/settings/team-members", "", shownTo(agency))?.id, "consulting.agency_team");
  const src = read("src/components/PageHelpButton.tsx");
  assert.match(src, /findStepForPath\(pathname, search, \(s\) => stepForBusiness\(s, business\)\)/);
});

test("D-PBP-S6-PLAN-FORGE: the FORGE card is HESTIA's when the business has HESTIA with no subscription row (Manage plan, the plan's name)", () => {
  const src = read("src/pages/settings/TenantSettings.tsx");
  assert.match(src, /const ownsHestia = !!ownedProducts\?\.has\?\.\('forge_hestia'\);/);
  assert.match(src, /const \{ plan: forgeHestiaPlan \} = useForgePlanState\(ownsHestia\);/);
  assert.match(src, /: hestiaOwnedOnly \? "active" : "never";/, "the badge says Active, not Not subscribed");
  assert.match(src, /\(hestiaLive \|\| ownsHestia\) && !isOwner \? \(/, "Manage plan, not See FORGE plans");
  assert.match(src, /\$\{hestiaPlanLabel\(forgeHestiaPlan\)\} is on your plan\./);
  assert.match(src, /\{canBill && hestiaLive && \(/, "Payment method & invoices only with a subscription to open");
});

test("D-PBP-S6-AUTOMATIONS / WEBHOOKCONN: Workflows, Automations and Webhook connections have a page title, and Automations and Webhook connections a Self Guided", () => {
  for (const [file, title] of [["src/pages/argus/ArgusWorkflowsPage.tsx", "Workflows"], ["src/pages/argus/ArgusAutomationsPage.tsx", "Automations"], ["src/pages/flows/WebhookConnectionsPage.tsx", "Webhook connections"]]) {
    const src = read(file);
    assert.match(src, new RegExp(`<PageHeader\\s+title="${title}"`), file);
    assert.match(src, /eyebrow=\{AUTOMATIONS_EYEBROW\}/, file);
  }
  for (const id of ["argus.argus_automations", "argus.flow_custom_steps"]) {
    const s = stepById(id);
    assert.ok(s?.doIt?.length >= 2, `${id} has a Self Guided`);
    assert.ok(s?.onPage?.length >= 2, `${id} has Tour stops`);
  }
  const conn = stepById("argus.flow_custom_steps").doIt;
  assert.ok(!conn.some((d) => d.targetSelector.includes("connections-make") && d.advance === "click"), "the practice never presses Make the address");
  const page = read("src/pages/flows/WebhookConnectionsPage.tsx");
  for (const m of ['data-connections-name="in"', 'data-connections-make="in"', 'data-connections-cancel="in"']) assert.ok(page.includes(m), m);
  const argus = HELP_TOPICS.find((t) => t.id === "argus-basics");
  for (const id of ["argus.argus_automations", "argus.flow_custom_steps"]) assert.ok(argus.selfGuided.includes(id), id);
});

test("D-PBP-S6-NO-SELFGUIDED: Data & Privacy and Account Settings have a Self Guided that never presses Request data export or Save changes", () => {
  for (const id of ["settings.settings_data_privacy", "settings.settings_account"]) {
    const s = stepById(id);
    assert.ok(s?.doIt?.length >= 3, id);
    assert.ok(s.doIt.every((d) => d.advance !== "click"), `${id}: every practice step is Next`);
  }
  const ts = read("src/pages/settings/TenantSettings.tsx");
  for (const m of ['data-tour="privacy-export"', 'data-tour="privacy-retention"', 'data-tour="privacy-contact"']) assert.ok(ts.includes(m), m);
  const ps = read("src/pages/settings/PersonalSettings.tsx");
  for (const m of ['data-tour="account-first-name"', 'data-tour="account-last-name"', 'data-tour="account-save"']) assert.ok(ps.includes(m), m);
  assert.ok(HELP_TOPICS.find((t) => t.id === "choose-your-plans").selfGuided.includes("settings.settings_data_privacy"));
  assert.ok(HELP_TOPICS.find((t) => t.id === "find-your-way-around").selfGuided.includes("settings.settings_account"));
});

test("D-PBP-S6-INSIGHTS-NARROW: Insights re-reads its own width (the Ask IDA panel) and a phone wraps the question", () => {
  const src = read("src/components/insights/InsightsBI.tsx");
  const hook = src.slice(src.indexOf("function useLayout("), src.indexOf("// ── tooltip"));
  assert.match(hook, /new ResizeObserver\(\(\) => read\(\)\)/);
  assert.match(hook, /ro\?\.disconnect\(\)/);
  // The phone wrap itself came in from fix/pbp-s5-1129 (the same finding on another stage): the question is a block on a
  // phone and the title truncates only from sm up.
  assert.match(src, /<h1 className="m-0 mt-px text-\[19px\][^"]*sm:truncate">/);
  assert.match(src, /<em className="block [^"]*sm:inline">\{question\}<\/em>/);
});

test("D-PBP-S6-HOWTO-FIRSTLOGIN: the first-login How To and Tour name Consulting on the rail and say which menus start with Dashboard", () => {
  const topic = HELP_TOPICS.find((t) => t.id === "find-your-way-around");
  const all = JSON.stringify(topic.sections);
  assert.doesNotMatch(all, /Dashboard and Insights at the top/);
  // rail label "Automations & Integrations" (Brandon 12 Dec 2026)
  assert.match(all, /Custom Software and Automations & Integrations\. Then Consulting/);
  assert.match(all, /Automations & Integrations has Workflows, Connections and Insights/);
  const consult = topic.sections.find((s) => s.heading.startsWith("Where to find: the consulting workspace"));
  assert.match(consult.text.join(" "), /Home, Requests, Projects, Files and Access/);
  const start = read("src/journeys/startJourney.ts");
  assert.doesNotMatch(start, /Dashboard and Insights sit at the top/);
  assert.match(start, /then Consulting \(your work with your agency/);
});

test("Ask IDA, stage 6: each question answers with the page's own section and its Open", () => {
  const cases = [
    ["which workflows are waiting for me", "argus-basics#steps-see-which-workflows-are-waiting-for-you-needs-you", "/app/services/argus_workflows?tab=needs-you"],
    ["what things run on their own in my business", "argus-basics#steps-see-everything-that-runs-by-itself-automations", "/app/services/argus_automations"],
    ["can I tell another system when a new contact is added", "argus-basics#steps-tell-another-system-when-something-happens-webhook", "/app/services/argus/webhooks"],
    ["where do I tell you what my business does and who I work for", "business-profile-brand-kit#steps-fill-in-your-business-what-your-agents-know-and-set-your-time-zone", "/app/settings/your-business"],
    ["I want to close my account", "choose-your-plans#steps-close-your-account", "/app/settings/close-account"],
    ["how do I build my own custom report", "custom-reports#build-and-save-a-report", null],
  ];
  for (const [q, id, route] of cases) {
    const doc = section(q);
    assert.equal(doc?.id, id, q);
  }
  // Each section carries its own Open.
  const open = (topicId, heading) => HELP_TOPICS.find((t) => t.id === topicId).sections.find((s) => s.heading === heading)?.open?.route;
  assert.equal(open("choose-your-plans", "Steps: close your account"), "/app/settings/close-account");
  assert.equal(open("argus-basics", "Steps: see which workflows are waiting for you (Needs you)"), "/app/services/argus_workflows?tab=needs-you");
});

test("D-PBP-S6-VISANALYTICS: the custom reports How To says the real way in (STELLA's Reports link), not a software picker entry no business has", () => {
  const what = HELP_TOPICS.find((t) => t.id === "custom-reports").sections.find((s) => s.heading === "What it is").text.join(" ");
  assert.doesNotMatch(what, /pick it in the software picker/);
  assert.match(what, /Ledger & Reporting → Insights → Reports, then at the foot of the report list press Your own reports, dashboards and schedules/);
});

test("Ask IDA, stage 6: the pieces sent to IDA's AI carry their page's Open (LUMEN shows it when the answer names the page)", () => {
  const lead = (q) => helpExcerptsFor(q, INDEX)[0];
  assert.deepEqual(lead("which workflows are waiting for me").open, { label: "Open Workflows", href: "/app/services/argus_workflows?tab=needs-you" });
  assert.deepEqual(lead("what things run on their own in my business").open, { label: "Open Automations", href: "/app/services/argus_automations" });
  assert.deepEqual(lead("can I tell another system when a new contact is added").open, { label: "Open Webhooks", href: "/app/services/argus/webhooks" });
  assert.deepEqual(lead("I want to close my account").open, { label: "Open Close account", href: "/app/settings/close-account" });
});

test("D-PBP-S6-YOURBIZ-IDA: a long where-question the page finder reads as one word ('business') is IDA Basic's: Your business, not All businesses", () => {
  const deps = { matchIntent: () => ({ intent: null, score: 0, smalltalk: null }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] }, business: "Summit Lawn & Landscape", turns: [] };
  const r = doRoute("where do I tell you what my business does and who I work for", "/app/services/argus_health", deps);
  assert.equal(r.kind, "free");
  assert.deepEqual((r.route.message.pages || []).map((p) => p.route), ["/app/settings/your-business"]);
  assert.equal(finderSeesOnlyGeneric("where do I tell you what my business does and who I work for"), true);
  // Short questions keep the page finder: "where are all my businesses" is All businesses.
  assert.equal(finderSeesOnlyGeneric("where are all my businesses"), false);
  const all = doRoute("where are all my businesses", "/app/services/argus_health", deps);
  assert.deepEqual((all.route.message.pages || []).map((p) => p.route), ["/app/businesses"]);
});
