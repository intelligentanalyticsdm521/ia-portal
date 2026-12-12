// test/ida-settings-parity.test.mjs - Gate D for the simple Settings > IDA menu (WORK_PROCESS section 9;
// Brandon, 12 Nov 2026: the redesign never drops a feature).
//
// The old screens are feat/ida-settings at 2611315f: the Settings > IDA menu (IDA settings, Agents, 12 job
// rows, each with its Needs you count), the IDA settings page (All settings, the IDA band, five tabs) and
// its five tabs, and a job's page. Every control and every piece of information they had is one row below,
// with where it is now: port (same place, same control), moved (named where), or later (his yes needed).
// Nothing is dropped. The same table is the knowledge base's
// projects/PARITY_IDA_SETTINGS_MENU_2026-11-13.md; a row that goes missing from the screens turns this red.
//
// MUTATION RUN (12 Nov 2026): making the brief card read nothing (briefEssentials(null)) in
// IdaSettingsPage.tsx turned "every feature of the old screens is still on the new ones" RED (row D3); restored.
// test/ida-settings.test.mjs M1 to M5 went RED the same day (its header), and its section 6 checks were RED
// on the old code (2611315f: 14 rows, a tab strip, no Back to Agents, no Needs you total).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readMenus } from "../scripts/gen-help-index.mjs";
import { ROLE_NAV, navRowActive } from "../src/lib/agentNav.ts";
import { IDA_PAGES, idaOldLinkTarget, idaTabRoute, IDA_AGENTS_ROUTE, IDA_PERMISSIONS_ROUTE } from "../src/lib/idaSettings.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { journeyToTour } from "../src/journeys/types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const PAGE = read("src/pages/ida/IdaSettingsPage.tsx");
const VIEW = read("src/pages/ida/IdaPermissionsView.tsx");
const ROLE_PAGE = read("src/pages/argus/ArgusAgentPage.tsx");
const NAV = read("src/components/SubNav.tsx");
const IDA = readMenus().settings.groups.find((g) => g.label === "IDA");
const SETTINGS = ALL_JOURNEYS.find((j) => j.product === "settings");
const STEP = (id) => SETTINGS.steps.find((s) => s.id === `settings.${id}`);
const has = (src, s) => src.includes(s);

/** [row, feature on the old screens, port | moved | later, where it is now, check]. */
const PARITY = [
  // A. the menu
  ["A1", "Menu row IDA settings (opened What IDA may do)", "moved", "Settings > IDA > What IDA may do (same address, same tour id)", () => IDA.items.some((i) => !i.merged && i.id === "ida_settings" && i.route === IDA_PERMISSIONS_ROUTE)],
  ["A2", "Menu row Agents", "port", "Settings > IDA > Agents", () => IDA.items.some((i) => !i.merged && i.id === "ida_agents" && i.route === IDA_AGENTS_ROUTE)],
  ["A3", "12 job rows (ARION - Social ... ARGUS - Research), each opening its page", "moved", "a card per agent on Settings > IDA > Agents; each job opens the same page (key, address and tour stop kept)", () => ROLE_NAV.every((r) => IDA.items.some((i) => i.merged && i.id === `role_${r.role}` && i.openFrom)) && has(PAGE, "<Link to={roleNavRoute(page)}")],
  ["A4", "Needs you count beside each job row", "moved", "each job's count on its card; the total on the Agents row", () => has(PAGE, "data-ida-job-need={c.key}") && has(NAV, 'data-need-count="all"')],
  ["A5", "A job's row lit while its page is open", "moved", "the Agents row is lit on any job's page", () => IDA.items.find((i) => i.id === "ida_agents").activeRoutes?.includes("/app/services/argus_agent_")],
  ["A6", "STELLA agent page opens in Settings (merged)", "port", "unchanged (merged row)", () => IDA.items.some((i) => i.merged && i.key === "argus_agent_stella")],
  ["A7", "The IDA group opens on its pages and on a job's page", "port", "unchanged (settings_ida by ?view=ida and by every argus_agent_ path)", () => has(NAV, 'get("view") === "ida" ? "settings_ida" : "settings_argus";')],
  // B. the page frame
  ["B1", "All settings link, top left", "port", "unchanged", () => has(PAGE, '<Link to="/app/settings"') && has(PAGE, "All settings")],
  ["B2", "Title IDA and Settings > IDA in a dark band with the IDA orb", "moved", "the crumb Settings > IDA above the page's own name (the approved mockup's header)", () => has(PAGE, "{IDA_SETTINGS_CRUMB}") && has(PAGE, "{idaPageLabel(tab)}")],
  ["B3", "Five tabs: What IDA may do, Agents, How IDA works for you, Usage and limits, What IDA did", "moved", "five menu rows, same addresses (?tab=do|agents|about|usage|log)", () => IDA_PAGES.every((p) => IDA.items.some((i) => !i.merged && i.route === idaTabRoute(p.key) && i.label === p.label))],
  ["B4", "The open tab lit", "moved", "the open row lit (each row on its own page only)", () => IDA_PAGES.every((p) => navRowActive(idaTabRoute(p.key), "/app/services/argus_settings", `?view=ida&tab=${p.key}`))],
  ["B5", "No ?tab= (or an unknown one) opens What IDA may do", "port", "unchanged", () => navRowActive(IDA_PERMISSIONS_ROUTE, "/app/services/argus_settings", "?view=ida")],
  ["B6", "Old addresses: ?view=permissions and argus_agents land on the pages", "port", "unchanged", () => idaOldLinkTarget("argus_settings", "?view=permissions") === IDA_PERMISSIONS_ROUTE && idaOldLinkTarget("argus_agents", "") === IDA_AGENTS_ROUTE],
  // C. What IDA may do (the view is unchanged)
  ["C1", "Intro, one block per agent with its counts, open/close", "port", "unchanged (IdaPermissionsView)", () => has(VIEW, "{PERMISSIONS_PAGE_INTRO}") && has(VIEW, "data-ida-product-toggle={block.product}") && has(VIEW, "{blockWords(block)}")],
  ["C2", "Always / Ask first / Never on a live line; guarded line never Always", "port", "unchanged", () => has(VIEW, "data-rule-mode-button={m}") && has(VIEW, 'disabled={readOnly || saving || (m === "always" && (!!line.guard || !!line.noAlways))}')],
  ["C3", "Limit box and Save; the line's problem and Saved words", "port", "unchanged", () => has(VIEW, "data-rule-max") && has(VIEW, "data-rule-save") && has(VIEW, "data-rule-problem") && has(VIEW, "data-rule-said")],
  ["C4", "Coming chip, fixed Always, Default / set by", "port", "unchanged", () => has(VIEW, "data-rule-coming") && has(VIEW, "data-rule-fixed") && has(VIEW, "data-rule-set")],
  ["C5", "Not switched on, load error, the owner note", "port", "unchanged", () => has(VIEW, "data-permissions-off") && has(VIEW, "data-permissions-error") && has(VIEW, "data-owner-always")],
  // D. Agents
  ["D1", "The intro line", "port", "the approved mockup's words (Moved here from ARGUS > Agents left with the move)", () => has(PAGE, "{AGENTS_PAGE_INTRO}")],
  ["D2", "Tell your agents about the business, with the link to Your business", "port", "the card, its line and Open the brief (the same address)", () => has(PAGE, "{BRIEF_TITLE}") && has(PAGE, "<Link to={YOUR_BUSINESS_ROUTE}")],
  ["D3", "The four answers, Done / Not yet, each a link to its box", "port", "unchanged, on the brief card", () => has(PAGE, "const essentials = briefEssentials(brief);") && has(PAGE, "<Link to={`${YOUR_BUSINESS_ROUTE}#${e.anchor}`}") && has(PAGE, '{e.done ? "Done" : "Not yet"}')],
  ["D4", "Brief: Loading... and the failed-read words", "port", "unchanged", () => has(PAGE, "We couldn&rsquo;t read Your business just now.") && has(PAGE, "Loading...")],
  ["D5", "Each agent: color, name, what it does, switched on or not", "moved", "the agent's card header", () => has(PAGE, "data-ida-agent={a}") && has(PAGE, "{IDA_AGENT_LINE[a]}") && has(PAGE, "{SWITCH_WORDS[sw.state]}") && has(PAGE, "productColor(a)")],
  ["D6", "Each job: its name, linked to its page", "moved", "a row on its agent's card, linked (a job with no page yet, STELLA's, is listed without a link: the old link opened ARION Social)", () => has(PAGE, "<Link to={roleNavRoute(page)}") && has(PAGE, "{c.name}")],
  ["D7", "Each job: what it does (Does column)", "moved", "the job row's tooltip, and the line under the job page's title", () => has(PAGE, "title={c.line}") && has(ROLE_PAGE, '{(job?.description_plain || "").trim() || roleDef(roleKey)?.line || ""}')],
  ["D8", "Each job: On / Off / Coming / In Ask IDA, nothing said before it is read", "port", "the job row's chip", () => has(PAGE, 'const status = jobs === null ? "" : c.key === CHAT_ROLE_KEY ? IN_ASK_IDA_WORDS : c.soon || !built ? COMING_WORDS : isOn ? "On" : "Off";')],
  ["D9", "No jobs yet (FORGE)", "port", "on FORGE's card", () => has(PAGE, "{NO_JOBS_WORDS}")],
  ["D10", "Couldn't read which jobs are on", "port", "unchanged", () => has(PAGE, "We couldn&rsquo;t read which jobs are on just now.")],
  ["D11", "ARGUS Research opens its page", "port", "kept as a link (the mockup drew it greyed out; greying it would drop the page from the screens, so it waits for his yes)", () => has(PAGE, "page: roleNavOf(c.key)") && ROLE_NAV.some((r) => r.role === "argus.research")],
  // E. How IDA works for you, Usage and limits, What IDA did (unchanged, each its own row)
  ["E1", "Your IDA plan, Open AI and agent usage", "port", "How IDA works for you", () => has(PAGE, "{IDA_PLAN_WORDS.basic}") && has(PAGE, "{IDA_PLAN_WORDS.advanced}") && has(PAGE, "<Link to={USAGE_PLAN_ROUTE}")],
  ["E2", "How IDA talks, Open Brand kit, voice coming soon", "port", "How IDA works for you", () => has(PAGE, "{IDA_TALKS_WORDS}") && has(PAGE, '<Link to="/app/services/my_brand_voice"') && has(PAGE, "{IDA_VOICE_WORDS}")],
  ["E3", "What IDA can see", "port", "How IDA works for you", () => has(PAGE, "{IDA_SEES_WORDS}")],
  ["E4", "This month's meter, the words, the failed read, the 100% rule, the link", "port", "Usage and limits", () => has(PAGE, 'role="meter"') && has(PAGE, "{USAGE_FULL_RULE}") && has(PAGE, "We couldn’t read your usage just now.")],
  ["E5", "What IDA did: off, error, loading, empty, When / What IDA did / Allowed by, Undone / Not done", "port", "What IDA did", () => has(PAGE, "{offWords || DO_OFF_WORDS}") && has(PAGE, "{HISTORY_EMPTY_WORDS}") && has(PAGE, "{whenWords(r.at)}") && has(PAGE, "{r.allowedBy}") && (has(PAGE, '" Undone."') || (has(PAGE, "historyWords(r)") && readFileSync(path.join(ROOT, "src/lib/idaSettings.ts"), "utf8").includes('" Undone."')))], // PBP-31 (29 Nov 2026): the row's words moved to lib/idaSettings.ts historyWords
  // F. a job's page
  ["F1", "Breadcrumb Settings > IDA > Agents > the job", "port", "unchanged, with Back to Agents above it", () => has(ROLE_PAGE, "data-breadcrumb") && has(ROLE_PAGE, "<Link to={IDA_AGENTS_ROUTE}")],
  // G. tutorials
  ["G1", "Tour and Self Guided: IDA settings (What IDA may do), Agents", "port", "the same step ids (settings.ida_settings, settings.ida_agents)", () => !!STEP("ida_settings")?.doIt?.length && !!STEP("ida_agents")?.doIt?.length],
  ["G2", "Tour stop per job (12)", "moved", "each job's stop starts on Agents, at its card", () => ROLE_NAV.every((r) => STEP(`role_${r.role}`)?.explain.route === IDA_AGENTS_ROUTE)],
  ["G3", "Tour stop Five tabs", "moved", "Five rows (the menu group)", () => STEP("ida_settings").onPage.some((o) => o.targetSelector === '[data-subnav-group="settings_ida"]')],
  ["G4", "Self Guided: press What IDA did (the tab)", "moved", "press What IDA did (the row)", () => STEP("ida_settings").doIt.some((d) => d.targetSelector === `a[href='${idaTabRoute("log")}']`)],
];

describe("Gate D: the simple Settings > IDA menu drops nothing", () => {
  test("every row says where its feature is now, and nothing is dropped", () => {
    for (const [id, feature, now, where] of PARITY) {
      assert.ok(["port", "moved", "later"].includes(now), `${id} ${feature}: ${now}`);
      assert.ok(where && where.length > 3, `${id} says where`);
    }
    assert.equal(new Set(PARITY.map((r) => r[0])).size, PARITY.length, "each row once");
  });
  test("every feature of the old screens is still on the new ones", () => {
    const missing = PARITY.filter(([, , , , check]) => !check()).map(([id, feature]) => `${id} ${feature}`);
    assert.deepEqual(missing, []);
  });
  test("the tour still walks every page: five rows, then each job from Agents", () => {
    const tour = journeyToTour(SETTINGS).steps.filter((s) => s.sectionLabel === "IDA");
    for (const p of IDA_PAGES) assert.ok(tour.some((s) => s.route === idaTabRoute(p.key)), p.key);
  });
});

export { PARITY };
