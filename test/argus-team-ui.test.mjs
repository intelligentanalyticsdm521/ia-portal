// ARGUS → Agents, the screens (scope SCOPE_PLATFORM_AGENTS_2026-10-15 §2.5-2.6;
// contract CONTRACT_ARGUS_EMPLOYEES_PHASE1_2026-10-08 §F, §E.2, §F.5, §H.5 for
// the parts the agent pages keep). Source-pinned: which page each route lands
// on, which old route redirects where, what each control calls, the words, and
// that nothing on these screens names a business.
//
// 15 Oct: the three employee pages (the web person, the marketer, the office
// administrator) became one page per agent (ARION, SPARK, OLIVER, STELLA,
// ARGUS) plus an Overview; their routes, catalog rows and menu rows are
// deleted and their links redirect. The pure half (every sentence, every
// request body) is test/argus-team-lib; Settings → Usage plan is
// test/usage-plan; the Brief is test/business-profile-form.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (every line must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const page = read("src/pages/argus/ArgusAgentPage.tsx");
// 11 Nov 2026 (approved Settings > IDA): the Agents Overview is Settings > IDA > Agents (its old address redirects there).
const overview = read("src/pages/ida/IdaSettingsPage.tsx");
const jobRow = read("src/components/argus/team/JobRow.tsx");
// 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): each role has its own page; its card at the top is the banner.
const banner = read("src/components/argus/team/RoleBanner.tsx");
const bannerLib = read("src/lib/roleBanner.ts");
const agentNav = read("src/lib/agentNav.ts");
// The drawer is the role page's Settings tab since 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION).
const drawer = read("src/components/argus/team/RoleSettingsPanel.tsx");
const list = read("src/components/argus/team/NeedsYouList.tsx");
const cardSrc = read("src/components/argus/team/NeedsYouCard.tsx");
const voice = read("src/components/argus/team/LearnedVoice.tsx");
const doors = read("src/components/argus/team/doors.ts");
const lib = read("src/lib/team.ts");
const useTeam = read("src/hooks/useTeam.ts");
const useNeeds = read("src/hooks/useNeedsYou.ts");
const workflows = read("src/pages/argus/ArgusWorkflowsPage.tsx");
const router = read("src/pages/ServiceRouter.tsx");
const catalog = read("src/config/serviceCatalog.ts");
const subnav = read("src/components/SubNav.tsx");
const settingsRoutes = read("src/pages/settings/SettingsRoutes.tsx");
const yourBusiness = read("src/pages/settings/YourBusinessPage.tsx");
const responder = read("src/pages/settings/ResponderSettingsPage.tsx");
const reviews = read("src/arion/pages/business/BusinessReviews.tsx");
const arionApi = read("src/lib/arionApi.ts");
const arionCtx = read("src/arion/useArionContext.ts");
const platformApi = read("src/lib/platformApi.ts");
const guide = read("src/journeys/content/argusPages.ts");
const approvalCard = read("src/components/agents/AgentApprovalCard.tsx");
const knobs = read("src/lib/automationKnobs.ts");
const productAccess = read("src/lib/productAccess.ts");

const AGENT_PAGES = [
  ["argus_agent_arion", "ARION"], ["argus_agent_spark", "SPARK"], ["argus_agent_oliver", "OLIVER"],
  ["argus_agent_stella", "STELLA"], ["argus_agent_argus", "ARGUS"],
];

/* ── where it lives ──────────────────────────────────────────────────── */

test("the Overview and five agent pages are in the catalog; the agent pages are all the same page, one role at a time", () => {
  assert.match(catalog, /\{ key: 'argus_agents', displayName: 'Agents: Overview', section: 'ARGUS', route: '\/app\/services\/argus_agents'/);
  for (const [key, name] of AGENT_PAGES) {
    assert.match(catalog, new RegExp(`\\{ key: '${key}', displayName: '${name}', section: 'ARGUS', route: '/app/services/${key}'`));
  }
  assert.match(router, /const ArgusAgentPage = lazyNamed\(\(\) => import\('\.\/argus\/ArgusAgentPage'\), 'ArgusAgentPage'\);/);
  // 11 Nov 2026: the Overview's address opens Settings > IDA > Agents, before the catalog lookup.
  assert.match(router, /const idaMovedTo = idaOldLinkTarget\(serviceKey, search\);\s*if \(idaMovedTo\) return <Navigate to=\{idaMovedTo\} replace \/>;/);
  assert.match(router, /const agentPage = agentFromServiceKey\(service\.key\);/);
  // An address with no role (an old menu row, an alert, an email) lands on a role's page first.
  assert.match(router, /const roleTarget = agentPageRedirect\(agentPage, search\);\s*if \(roleTarget\) return <Navigate to=\{roleTarget\} replace \/>;/);
  assert.match(router, /<ArgusAgentPage key=\{`\$\{agentPage\}:\$\{new URLSearchParams\(search\)\.get\('role'\)\}`\} agent=\{agentPage\} \/>/);
});

test("replace means delete: the employee page, its routes, catalog rows, menu rows, knobs and guides are gone", () => {
  assert.equal(existsSync(path.join(ROOT, "src/pages/argus/ArgusEmployeePage.tsx")), false);
  for (const k of ["argus_team_web", "argus_team_marketer", "argus_team_office"]) {
    assert.equal(new RegExp(`key: '${k}'`).test(catalog), false, `${k} catalog row`);
    assert.equal(new RegExp(`key: "${k}"`).test(subnav), false, `${k} menu row`);
    assert.equal(new RegExp(`key: "${k}"`).test(knobs), false, `${k} Automations knob`);
    assert.equal(new RegExp(`${k}: \\{`).test(guide), false, `${k} page guide`);
    assert.equal(productAccess.includes(`'${k}'`), false, `${k} kept open`);
  }
  for (const w of ["The web person", "The marketer", "The office administrator"]) {
    assert.equal(stripComments(catalog + subnav + guide).includes(w), false, `"${w}" is not on any menu or guide`);
  }
  assert.equal(/employeeFromServiceKey|EMPLOYEE_NAME|EMPLOYEE_KEYS|yourEmployee/.test(stripComments(lib + router + list + workflows)), false);
});

// 12 Nov 2026 (approved simple Settings > IDA menu): five rows; the role rows stay written out, merged (no row of their own).
test("the menu (12 Nov 2026, approved simple Settings > IDA): Settings > IDA holds five rows, Agents among them, and each role merged; ARGUS keeps Workflows; no Your team group", () => {
  const argus = subnav.slice(subnav.indexOf("const ARGUS_NAV"), subnav.indexOf("export const SUB_NAV_CONFIGS"));
  // Approved Ask IDA mockup (11 Nov 2026): the chats and projects are Ask IDA's full page, at the top of the rail.
  assert.equal(argus.includes('label: "AI Projects and Chat"'), false, "AI Projects and Chat left the ARGUS menu");
  assert.equal(argus.includes('label: "Agents"'), false, "the Agents section left the ARGUS menu");
  assert.ok(argus.indexOf('label: "Workflows"') > 0);
  assert.equal(/label: "Your team"/.test(argus), false);
  const settings = subnav.slice(subnav.indexOf("const SETTINGS_NAV"), subnav.indexOf("export const SETTINGS_KEYS"));
  const ida = settings.slice(settings.indexOf('label: "IDA"'), settings.indexOf('label: "ARION"'));
  assert.match(ida, /\{ key: "argus_agents", id: "ida_agents", label: "Agents", route: "\/app\/services\/argus_settings\?view=ida&tab=agents", needAll: true, activeRoutes: \["\/app\/services\/argus_agent_"\] \}/);
  // Each role row is gated by its product's agent page key, as the agent rows were.
  for (const [k] of AGENT_PAGES.filter(([k]) => k !== "argus_agent_stella")) assert.match(ida, new RegExp(`key: "${k}", id: "role_`), k);
  assert.equal(/STELLA \(coming soon\)/.test(argus), false, "STELLA has no role to show yet: its old address opens the Overview");
  assert.equal(/key: "(arion|oliver|spark)_agents"/.test(subnav), false);
  assert.equal(/\/app\/services\/(arion|oliver|spark)_agents/.test(settingsRoutes), false, "the Settings index has no Agents tiles");
});

test("every old link redirects to the agent that does that work, with its query kept, before the catalog lookup", () => {
  assert.match(router, /if \(serviceKey && OLD_TEAM_PAGES\[serviceKey\]\) \{\s*return <Navigate to=\{`\/app\/services\/\$\{OLD_TEAM_PAGES\[serviceKey\]\}\$\{search\}`\} replace \/>;/);
  const redirect = router.indexOf("if (serviceKey && OLD_TEAM_PAGES[serviceKey])");
  assert.ok(redirect > 0 && redirect < router.indexOf("  if (!service) {"), "it runs before 'Service not found' (the old catalog rows are gone)");
  assert.match(router, /const \{ pathname, search \} = useLocation\(\);/);
  assert.equal(/OLD_AGENTS_PAGES/.test(router), false, "one redirect map, in lib/team.ts");
});

test("the router calls every hook before its first redirect (one instance redirects, then renders)", () => {
  // Found on the dev pane 8 Oct: /oliver_agents → /argus_team_office kept the
  // same ServiceRouterInner, which had returned <Navigate> before its catalog
  // useMemo; the next render had one more hook and React drew nothing.
  const inner = router.slice(router.indexOf("function ServiceRouterInner()"));
  const lookup = inner.indexOf("const service: PortalService | null = useMemo(");
  const firstReturn = inner.indexOf("return <Navigate");
  assert.ok(lookup > 0 && lookup < firstReturn, "the catalog useMemo sits above the first early return");
  const body = inner.slice(firstReturn, inner.indexOf("\nfunction ", 10) > 0 ? inner.indexOf("\nfunction ", 10) : undefined);
  assert.equal(/\buse(Memo|State|Effect|Callback|Ref)\(/.test(body), false, "no hook after an early return");
});

test("each agents page has its page guide; the Automations list points at the agent pages", () => {
  // 11 Nov 2026: the Overview's guide is Settings > IDA > Agents' (ida_agents).
  for (const k of ["ida_agents", ...AGENT_PAGES.map(([k]) => k)]) assert.match(guide, new RegExp(`${k}: \\{`), k);
  for (const k of ["argus_agent_arion", "argus_agent_spark", "argus_agent_oliver"]) {
    assert.match(knobs, new RegExp(`key: "${k}", product: "argus"[^\\n]*route: "/app/services/${k}", feature_key: "${k}"`));
  }
});

/* ── the agent page ──────────────────────────────────────────────────── */

// 12 Nov 2026 (approved simple Settings > IDA menu): the jobs left the menu, so Back to Agents is the first thing top left.
test("Back to Agents is the first thing top left, then the breadcrumb: Settings > IDA > Agents > the role; the role and tab are in the address, so Back works", () => {
  const ret = page.slice(page.indexOf("  return (\n    <OliverPageWrapper"));
  const crumb = ret.indexOf("data-breadcrumb");
  const back = ret.indexOf("data-back-to-agents");
  assert.ok(back > 0 && back < crumb, "Back to Agents comes before the breadcrumb");
  assert.match(ret, /<Link to=\{IDA_AGENTS_ROUTE\}[^>]*data-back-to-agents>[\s\S]*?\{BACK_TO_AGENTS_WORDS\}\s*<\/Link>/);
  assert.ok(crumb > 0 && crumb < ret.indexOf("<header"), "the breadcrumb comes before the header");
  assert.match(ret, />Settings<\/Link>[\s\S]*<Link to=\{IDA_SETTINGS_ROUTE\}[^>]*>IDA<\/Link>[\s\S]*<Link to=\{IDA_AGENTS_ROUTE\}[^>]*>Agents<\/Link>[\s\S]*aria-current="page">\{label\}<\/span>/);
  assert.match(page, /const nav = roleNavOf\(params\.get\("role"\)\) \|\| rolesOf\(agent\)\[0\] \|\| null;/);
  assert.match(page, /const tab = roleTabFrom\(params\.get\("tab"\)\);/);
});

test("six tabs, in the address: Needs you (count) | Plan | History | Playbook | Learnings | Settings; the banner card sits above them", () => {
  assert.match(agentNav, /\{ key: "needs-you", label: "Needs you" \},\s*\{ key: "plan", label: "Plan" \},\s*\{ key: "history", label: "History" \},\s*\{ key: "playbook", label: "Playbook" \},\s*\{ key: "learnings", label: "Learnings" \},\s*\{ key: "settings", label: "Settings" \},/);
  assert.match(page, /\{t\.key === "needs-you" \? `Needs you \(\$\{myRows\.length\}\)` : t\.label\}/);
  const bannerAt = page.indexOf("<RoleBanner");
  const tabs = page.indexOf('role="tablist"');
  assert.ok(bannerAt > 0 && bannerAt < tabs, "the banner card comes before the tabs");
  assert.match(page, /const setTab = \(t: RoleTab\) => setParams\(t === "needs-you" \? \{ role: roleKey \} : \{ role: roleKey, tab: t \}, \{ replace: true \}\);/);
});

test("the header: the role's menu name (ARION - Social) and its line; the Overview keeps the product's name and line", () => {
  assert.match(page, /const label = nav \? roleNavLabel\(nav\) : agentName\(agent\);/);
  assert.match(page, /<h1 className="text-xl font-bold text-slate-900">\{label\}<\/h1>/);
  assert.match(page, /\{\(job\?\.description_plain \|\| ""\)\.trim\(\) \|\| roleDef\(roleKey\)\?\.line \|\| ""\}/);
  assert.match(overview, /<b className="text-slate-900">\{IDA_AGENT_NAME\[a\]\}<\/b>/);
  assert.match(overview, /\{IDA_AGENT_LINE\[a\]\}/);
});

test("one role per page: its job rows by role (old keys too), a role with no job says coming soon, the banner carries its run and its state", () => {
  assert.match(page, /const roleJobs = useMemo\(\(\) => jobs\.filter\(\(j\) => sameRole\(j\.job_key, roleKey\)\), \[jobs, roleKey\]\);/);
  assert.match(page, /const soon = !job && !isChat;/);
  assert.match(page, /This role is coming soon\./);
  assert.match(page, /<RoleBanner\s+roleName=\{label\}\s+job=\{job\}/);
  assert.match(page, /when=\{when\}/);
  assert.match(page, /status=\{statusLines\}/);
  assert.match(page, /doors=\{doorControls\}/);
  assert.match(page, /onRunNow=\{canRun \? \(\) => void runNow\(\) : null\}/);
  assert.equal(existsSync(path.join(ROOT, "src/components/argus/team/JobDrawer.tsx")), false, "the drawer is the Settings tab (replace means delete)");
  assert.equal(/export function JobRow\b/.test(jobRow), false, "the role card is the banner card (replace means delete)");
});

test("the banner card: How it works is Off | Ask me first | Automatic; How it learns; When it writes with the next run", () => {
  assert.match(bannerLib, /off: "Off",\s*ask: "Ask me first",\s*automatic: "Automatic",/);
  assert.match(bannerLib, /how: "How it works",\s*learns: "How it learns your business",\s*when: "When it writes",/);
  assert.match(banner, /data-how-it-works/);
  assert.match(banner, /\{p\.when\.next && <p[^>]*data-next-run>\{BANNER_WORDS\.nextRun\}: \{p\.when\.next\}<\/p>\}/);
  assert.equal(/Send me first/.test(stripComments(banner + bannerLib + jobRow)), false, "Brandon's words: Ask me first");
});

test("the page finds the agent by the key the server knows, and reads the rows of every agent that may hold its roles", () => {
  assert.match(page, /const homes = AGENT_JOB_HOMES\[agent\];/);
  assert.match(page, /const settled = await Promise\.allSettled\(homes\.map\(\(h\) => team\.employee\(serverKeyFor\(h, list\)\)\)\);/);
  assert.match(page, /if \(own\.status === "rejected" && statusOfError\(own\.reason\) !== 404\) throw own\.reason;/, "an agent the server doesn't have yet (404) is not an error");
  assert.match(page, /const mine = all\.filter\(\(j, i\) => agentOfJobView\(j\) === agent/, "only this agent's roles, once each");
  assert.match(useTeam, /for \(const key of teamKeysFor\(agent\)\) \{/, "the in-place doors try the new key, then the old");
  assert.match(useTeam, /if \(statusOfError\(err\) !== 404\) throw err;/);
});

test("show, don't hide: coming soon, product not owned, not switched on, below its plan and not on the team each say so once", () => {
  assert.match(page, /\{comingSoonWords\(agent\)\}/);
  assert.match(page, /\{productNotOwnedWords\(agent\)\}\{" "\}\s*<Link to=\{PLAN_PRICING_ROUTE\}/);
  assert.match(page, /<p className="font-semibold">\{NOT_SWITCHED_ON_WORDS\}<\/p>/, "not bought: the heading the Overview and Usage plan use");
  assert.match(page, /\{notBoughtWords\(agent, switchOn\?\.needs, trial\?\.state === "ended" \? trial\.endsAt : null\)\}\{" "\}\s*<Link to=\{USAGE_PLAN_ROUTE\}/);
  assert.match(page, /\{needsPlanWords\(agent, switchOn\?\.needs\)\}/);
  assert.match(page, /\{notOnTeamWords\(agent\)\}/);
  // The plan answer's agents (platform-api lib/agents.js), else the catalog's agent_<key> row.
  assert.match(page, /const switchOn = payload\?\.agents\?\.\[agent\] \|\| features\?\.\[AGENT_FEATURE_KEY\[agent\]\] \|\| null;/);
  assert.match(page, /const standing = agentStanding\(agent, listed \? row : null, jobs, switchOn\);/);
  assert.match(page, /setListed\(list\);/, "GET /me/team is read: the only answer with product_owned and on_team");
});

test("a business without the product: its doors and its History say so, never 'couldn't read'", () => {
  assert.match(page, /const view = doorRowView\(doorName \? \{ \.\.\.j, display_name: doorName \} : j, state, notOwned \? productNotOwnedWords\(agent\) : null\);/);
  assert.match(page, /\{runsError && !notOwned && \(/);
  assert.match(page, /emptyBody=\{notOwned\s*\? productNotOwnedWords\(agent\)/);
  assert.match(jobRow, /\{view\.control === "locked" && \(/);
  assert.match(jobRow, /\{view\.control === "unread" && \(/);
  assert.match(page, /setDoorRefusal\(\(r\) => \(\{ \.\.\.r, \[id\]: doorRefusalWords\(err, j\) \}\)\);/, "a door's refusal is a plain sentence, on its own part");
});

test("one load on arrival; the role's flow line and its Playbook's source once its job is known; the learned voice on Learnings' first open; no polling", () => {
  assert.match(page, /const \[list\] = await Promise\.all\(\[\s*team\.list\(\)[^\n]*\n\s*loadRuns\(\), loadSettings\(\),\s*\]\);/);
  assert.match(page, /loadFlow\(roleJob\),\s*loadSource\(\),/);
  assert.match(page, /if \(!ready \|\| tab !== "learnings" \|\| agent !== "arion" \|\| voiceAsked\.current\) return;/);
  for (const [name, src] of [["page", page], ["overview", overview], ["useNeedsYou", useNeeds], ["useTeam", useTeam], ["RoleSettingsPanel", drawer], ["RoleBanner", banner]]) {
    assert.equal(/setInterval\s*\(/.test(stripComments(src)), false, `${name} must not poll`);
  }
  assert.match(useTeam, /return useMemo\(\s*\(\) => \(\{ ready, list, employee, jobs, jobsOn, putJob, changes, roleChanges, undo \}\),\s*\[ready, list, employee, jobs, jobsOn, putJob, changes, roleChanges, undo\],/, "a stable api object");
});

test("runs and waiting items come from every product the agent's roles run in (OLIVER reads SPARK for the Virtual Assistant)", () => {
  assert.match(page, /const sources = AGENT_SOURCES\[agent\];/);
  assert.match(page, /const needs = useNeedsYou\(sources\);/);
  assert.match(page, /const settled = await Promise\.allSettled\(sources\.map\(\(s\) => runsFrom\(s\)\)\);/);
  // A role's page: this agent's waiting items for this role only (old job keys read as their role).
  assert.match(page, /const myRows = useMemo\(\(\) => needs\.rows\.filter\(\(r\) => agentOfRow\(r\) === agent && belongsTo\(r, jobKeys\)\), \[needs\.rows, agent, jobKeys\]\);/);
  assert.match(page, /const myRuns = useMemo\(\(\) => \(runs \|\| \[\]\)\.filter\(\(r\) => belongsTo\(r, jobKeys\)\), \[runs, jobKeys\]\);/);
});

test("the old Today's parts have one home each: an old ?tab=today opens Needs you, What I did is History, What I changed is Learnings", async () => {
  const { roleTabFrom } = await import("../src/lib/agentNav.ts");
  assert.equal(roleTabFrom("today"), "needs-you");
  assert.equal(roleTabFrom("know"), "settings");
  assert.match(page, /tab === "learnings"[\s\S]*data-what-i-changed[\s\S]*<RoleChanges job=\{job\} onChanged=\{replaceJob\} onNotice=\{setNotice\} \/>/);
  assert.match(page, /tab === "history"[\s\S]*<AgentRunHistoryPanel\s+runs=\{runsPayload\}/);
});

test("Run it now: what came of it is green only when it worked, rose otherwise; the button follows canRunNow", () => {
  // A held run (verdict M8) goes to the warn tone; every other ok:false to rose.
  assert.match(page, /const result = runResult\(out\);\s*if \(result\.ok\) setNotice\(result\.words\);\s*else if \(result\.tone === "warn"\) setPageHold\(result\.words\);\s*else setPageAlert\(result\.words\);/);
  assert.equal(/setNotice\(runResult/.test(page), false);
  assert.match(page, /const canRun = !!job && canRunNow\(\{ hasRunRoute: !!call, isOn, paused: !!st\?\.paused, halted: !!halted, problem: job\.problem, held: held \|\| null \}\);/);
  assert.match(page, /onRunNow=\{canRun \? \(\) => void runNow\(\) : null\}/);
});

test("Run it now refused or broken: the page says runNowFailure's sentence, never the server's body", () => {
  const body = page.slice(page.indexOf("const runNow = async"), page.indexOf("const saveFounderKnob"));
  assert.match(body, /\} catch \(err\) \{\s*(?:\/\/[^\n]*\n\s*)*setPageAlert\(runNowFailure\(err\)\);/);
  assert.equal(/apiErrorMessage\(/.test(body), false, "a 500's text never reaches the alert through apiErrorMessage");
});

test("On, but it can't read its job description: the row and the drawer say the server's sentence in rose", () => {
  assert.match(jobRow, /export function ProblemLine\(\{ words \}: \{ words: string \}\) \{\s*return \(\s*<div className="[^"]*bg-rose-50[^"]*text-rose-800[^"]*" role="alert" data-job-problem>\s*<AlertTriangle[^>]*\/>\s*<span>\{words\}<\/span>/);
  assert.match(jobRow, /\{st\.problemLine && !hideSwitch && <ProblemLine words=\{st\.problemLine\} \/>\}/, "on the switch, wherever the switch is shown");
  assert.match(banner, /\{st\?\.problemLine && <ProblemLine words=\{st\.problemLine\} \/>\}/, "on the role's banner card, a door role's too");
  assert.match(drawer, /const problem = jobProblem\(job\);/);
  assert.match(drawer, /\{problem && \(\s*<div className="[^"]*bg-rose-50[^"]*text-rose-800[^"]*" role="alert" data-job-problem>\s*<AlertTriangle[^>]*\/>\s*<span>\{problem\}<\/span>/);
});

test("What I never do: the drawer shows the server's sentences as sent and writes none of its own", () => {
  assert.match(drawer, /\{pb\.never\.length \? <ul className="space-y-0\.5">\{pb\.never\.map\(\(w, i\) => <li key=\{i\}>· \{w\}<\/li>\)\}<\/ul>/);
  assert.equal(/never to mention|competitor|proof you allow|is enforced/i.test(stripComments(drawer)), false,
    "no rule sentence is written in the Portal: whether a list is empty is the server's to say");
});

test("Run it now: the runners' own routes; a campaign from one line asks in the app's dialog", () => {
  assert.match(page, /const call = runNowCall\(job\.job_key, brief\);/);
  assert.match(page, /if \(call\.asksBrief && !brief\) \{ setAskingBrief\(true\); return; \}/);
  assert.match(page, /title="What should it be about\?"/);
  assert.match(page, /<NameBlockDialog/);
  assert.equal(/(?<![.\w$])(?:window\s*\.\s*)?(confirm|prompt|alert)\s*\(/.test(stripComments(page)), false);
});

test("the founder's knobs show only for the founder, on ARION's page", () => {
  assert.match(page, /\{agent === "arion" && plannedRole && isFounder && contentAgent && \(/, "on ARION's Blog and Social pages, in Settings");
  assert.match(page, /saveFounderKnob\(\{ price_usd_monthly:/);
  assert.match(page, /saveFounderKnob\(\{ keyword_provider: e\.target\.value \}\)/);
});

test("What I know is each role's Settings: the answers it reads, set or not set, each linked to its box; the hard rules never move", () => {
  assert.match(drawer, /<Section title="What I read about your business">/);
  assert.match(drawer, /<Link to=\{briefFieldRoute\(r\.field\)\} className="font-semibold underline">Change it<\/Link>/);
  assert.match(drawer, /Your hard rules on Your business never change by themselves\./);
  assert.match(page, /\{agent === "arion" && plannedRole && <LearnedVoice voice=\{voice\} \/>\}/);
  assert.match(voice, /What I&apos;ve learned about your writing/);
});

/* ── the Overview ────────────────────────────────────────────────────── */

// 11 Nov 2026 (approved Settings > IDA, "IDA's helpers" titled Agents): each platform agent with its jobs
// underneath; the week's runs and usage share live on each job's History and on Usage and limits.
// 12 Nov 2026 (approved simple menu): one card per agent with its jobs inside (no table); a job with its own page opens it.
test("Settings > IDA > Agents: every agent, FORGE included, switched on or not, its jobs On, Off or Coming, each opening its page", () => {
  assert.match(overview, /\{IDA_AGENTS\.map\(\(a: IdaAgent\) => \{/);
  assert.match(overview, /const sw = a === "forge" \? null : agentSwitchOn\(a as AgentKey, payload\?\.agents\?\.\[a\] \|\| features\?\.\[AGENT_FEATURE_KEY\[a as AgentKey\]\] \|\| null, payload\?\.products \|\| null, agentRow\(a as AgentKey, listed\)\?\.on_team\?\.yes \?\? null\);/);
  assert.match(overview, /const cards = a === "forge" \? \[\] : roleCards\(a as AgentKey, \(jobs \|\| \[\]\)\.filter\(\(j\) => agentOfJobView\(j\) === a\)\);/);
  // Agents phase B: ARGUS's Research role is the chat, said as such, never "coming soon"; a role not built yet is Coming.
  assert.match(overview, /const status = jobs === null \? "" : c\.key === CHAT_ROLE_KEY \? IN_ASK_IDA_WORDS : c\.soon \|\| !built \? COMING_WORDS : isOn \? "On" : "Off";/);
  // Never the word on screen (the usage hook is named useCredits; the screen says AI usage).
  assert.doesNotMatch(overview.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n"), /credits this month|[0-9] credits|"[^"\n]*\bcredits\b[^"\n]*"|>[^<{}\n=]*\bcredits\b[^<{}\n]*</);
  assert.match(overview, /return \{ c, status, need: counts\[c\.key\] \|\| 0, page: roleNavOf\(c\.key\) \};/);
  assert.match(overview, /<Link to=\{roleNavRoute\(page\)\}/);
  assert.match(overview, /const settled = await Promise\.allSettled\(list\.map\(\(e\) => team\.employee\(e\.employee_key\)\)\);/, "each agent's roles, doors included, by the server's own key");
});

test("the Overview's card: the four answers the agents can't work without, done or not, each opening its box", () => {
  assert.match(overview, /Tell your agents about the business/);
  assert.match(overview, /const essentials = briefEssentials\(brief\);/);
  assert.match(overview, /<Link to=\{`\$\{YOUR_BUSINESS_ROUTE\}#\$\{e\.anchor\}`\}/);
  assert.match(overview, /\{e\.done \? "Done" : "Not yet"\}/);
  assert.match(overview, /We couldn&rsquo;t read Your business just now\./, "a failed read is said, never shown as Not yet");
  assert.match(overview, /\{!read && <p className="mt-1 text-xs text-slate-500" role="status">Loading\.\.\.<\/p>\}/, "nothing is said Not yet before it is read");
});

/* ── the role card and the switch ────────────────────────────────────── */

test("the card decides through jobRowState; the mode select exists only when it says so (M19)", () => {
  // The banner decides through jobRowState too, with the plan's answer (lib/roleBanner.ts howItWorks).
  assert.match(bannerLib, /const st = jobRowState\(job, planAutomatic\);/);
  assert.match(bannerLib, /if \(st\.modeControl\) \{/, "a role that always asks never shows Automatic (M19)");
  assert.match(jobRow, /\{st\.modeControl && !hideMode \? \(/);
  assert.match(jobRow, /const blocked = m\.value === "automatic" && !!st\.automaticLine;/);
  assert.match(jobRow, /disabled=\{busy \|\| blocked\}/);
  assert.match(jobRow, /disabled=\{busy \|\| st\.switchLocked\}/);
});

test("one writer: the switch and the mode PUT /me/team/jobs/:key and show what the server answered", () => {
  assert.match(jobRow, /const out = await writer\.write\(job, patch\);/);
  assert.match(jobRow, /if \(out\.ok\) \{\s*onChanged\(out\.job\);/);
  assert.equal((stripComments(jobRow).match(/onChanged\(/g) || []).length, 1,
    "the card changes only to what the server answered, never an optimistic guess first");
  assert.match(useTeam, /const next = await team\.putJob\(job\.job_key, patch\);/);
  assert.match(platformApi, /return teamRequest<JobView & \{ changed\?: boolean \}>\(params, `\/me\/team\/jobs\/\$\{encodeURIComponent\(params\.jobKey\)\}`, \{\s*method: 'PUT',/);
  assert.match(useTeam, /return \{ ok: true, job: next, words: jobWriteWords\(job\.display_name, patch, next\) \};/, "the toast is built from the server's answer");
  assert.equal(/setJobs\(\(list\) => list\.map\(\(j\) => \(j\.job_key === job\.job_key \? \{ \.\.\.j, enabled/.test(page), false, "no optimistic switch");
});

test("a refusal shows in rose on the card; the green notice is only for what worked", () => {
  assert.match(jobRow, /setRefusal\(out\.words\);/);
  assert.match(jobRow, /bg-rose-50[^"]*" role="alert">\s*<AlertTriangle[^>]*\/>\s*<span>\{refusal\}<\/span>/);
});

test("the drawer's parts have homes: Settings holds How much, what it reads and the notes; the Playbook tab the steps, allowed / never and the version; History the runs", () => {
  for (const t of ["How much", "What I read about your business", "Notes and activity"]) assert.match(drawer, new RegExp(`title="${t}"`), t);
  for (const t of ["When I do it", "The steps", "What I'm allowed to do", "What I never do"]) {
    assert.match(drawer.slice(drawer.indexOf("export function RoleSteps"), drawer.indexOf("export function RoleSettingsPanel")), new RegExp(`title="${t}"`), t);
  }
  assert.match(drawer, /versionLine\(pb\)/);
  assert.match(drawer, /const checked = varsPayload\(defs, only\);/);
  assert.match(drawer, /const out = await writer\.write\(job, \{ vars: checked\.vars \}\);/);
  assert.match(drawer, /loadChanges\(job\.job_key\)/);
  assert.match(drawer, /<DoorKnobs knobs=\{door\.state\.knobs\}/, "a door role shows its door's knobs");
  assert.match(drawer, /\{doors\.map\(\(door\) => \(/, "every door of the role, each part under its name");
  assert.match(drawer, /\{door\.label && <p className="mb-1 text-xs font-semibold text-slate-800">\{door\.label\}<\/p>\}/);
  // The schedule's settings are the Schedule window's, never offered twice.
  assert.match(drawer, /\.filter\(\(\[k\]\) => !SCHEDULE_VAR_KEYS\.has\(k\)\)/);
  assert.match(page, /tab === "playbook"[\s\S]*<RoleSteps job=\{job\} \/>/);
});

test("doors write the home the switch already has, never the team table: OLIVER's agent settings, or the review ask's flow (flow phase 3)", () => {
  assert.match(page, /const next = await fns\.current\.oliver\.put<AgentSettingsResponse>\(w\.path, w\.body\);/);
  assert.match(page, /await flowsRef\.current\.switchSetting\(w\.body as \{ source_ref: string; template_key: string; on: boolean \}\);/);
  assert.match(page, /if \(door\.rule_key\) await loadRule\(door\.rule_key\);/, "the card reads the flow again after the switch, never the asked value");
  assert.match(doors, /return \{ method: "PUT", path: "\/agents\/settings", body: \{ \[section\]: patch \} \};/);
});

/* ── Needs you ───────────────────────────────────────────────────────── */

test("Needs you asks each product's own endpoint at once, and a failure is never silent (M20)", () => {
  assert.match(useNeeds, /const settled = await Promise\.allSettled\(list\.map\(\(s\) => fetchSource\(s, held\)\)\);/);
  assert.match(useNeeds, /const merged = mergeNeedsYou\(list\.map\(\(s, i\) => sourceResult\(s, settled\[i\]\)\)\);/);
  assert.match(useNeeds, /setFailures\(merged\.failures\);/);
  assert.match(list, /\{failures\.map\(\(f\) => \(/);
  assert.match(list, />\s*Try again\s*</);
});

test("each button calls the route the row names, after checking it belongs to that product", () => {
  assert.match(useNeeds, /if \(!decidePathOk\(source, path\)\) \{/);
  assert.match(useNeeds, /approveBody\(row\.source, d\.approve\.path, d\.approve, input\.edits \|\| null, input\.scheduledFor, input\.approveAnyway\)/);
  assert.match(arionApi, /if \(!decidePathOk\('arion', params\.path\)\) \{/);
  assert.match(useNeeds, /const result = decisionResult\(which, out\);/, "a 2xx that says it failed is not said in green");
});

test("the card answers four things before any button, and says which Brief it was written from", () => {
  assert.match(cardSrc, /const shown = cardRow\(row, jobName\);/, "the products' attribution line is blanked (lib cardRow)");
  assert.equal(/row\.attribution/.test(stripComments(cardSrc)), false, "the card never draws row.attribution");
  assert.match(cardSrc, /row=\{shown\}/);
  assert.match(cardSrc, /approveLabel=\{approveLabelFor\(row, approve\)\}/);
  assert.match(cardSrc, /const cited = briefCitedLine\(row\.brief_cited\);/);
  assert.match(cardSrc, /secondaryLabel="Skip"/);
  assert.match(cardSrc, /declinePrompt=\{skipPrompt\(d\.skip\?\.reason\)\}/);
  assert.match(cardSrc, /declineNoteOptional=\{d\.skip\?\.reason !== "required"\}/);
  // A held draft's Approve opens once a builder saved a change (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT, 27 Oct 2026).
  assert.match(cardSrc, /requireEditsToApprove=\{!approveAllowed\(approve, !!saved && !saved\.stillHeld\)\}/);
  // A draft from the month plan goes out at its planned time (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING 3.3); any other, tomorrow at ten.
  assert.match(cardSrc, /const \[when, setWhen\] = useState\(\(\) => \(plan\?\.plannedAt \? isoToZoneInput\(plan\.plannedAt, null\) : ""\) \|\| tomorrowAtTen\(\)\);/);
  assert.match(cardSrc, /type="datetime-local"/);
  assert.equal(/approve all/i.test(stripComments(cardSrc + list + page + workflows)), false, "no approve-all for anything that reaches a customer");
});

test("a row whose only decision is Skip has a Skip button wired to the row's skip route", () => {
  assert.match(cardSrc, /const kind = cardKind\(d\);/);
  const branch = cardSrc.slice(cardSrc.indexOf('if (kind === "skip" && d.skip) {'), cardSrc.indexOf('if (kind !== "approve" || !d.approve) {'));
  assert.ok(branch.length > 100, "the skip-only branch exists, before the no-buttons branch");
  assert.match(branch, /void run\("skip", \{ reason: r \}\)/);
  assert.match(branch, /disabled=\{skipBusy \|\| \(required && !reason\.trim\(\)\)\}/, "a required reason is required");
  assert.match(branch, /placeholder=\{skipPrompt\(d\.skip\.reason\)\}/);
  assert.match(branch, /<Trash2 className="h-3 w-3" \/>Skip/);
});

test("a social post's time picker shows while editing too: Save & approve never uses a hidden time", () => {
  const editing = approvalCard.slice(approvalCard.indexOf("{editing ? ("), approvalCard.indexOf(") : (\n          <>"));
  assert.ok(editing.length > 50);
  assert.match(editing, /\{extra\}\s*<button\s*onClick=\{\(\) => \{ onApprove\(row, \{ subject, body \}\); setEditing\(false\); \}\}/);
  assert.match(cardSrc, /extra=\{extra\}/);
});

test("the drawer's When I do it and choice options are words", () => {
  assert.match(drawer, /\{whenWords\(job\)\}/);
  assert.match(drawer, /<option key=\{o\} value=\{o\}>\{choiceLabel\(name, o\)\}<\/option>/);
  assert.match(reviews, /\{reviewRepliesIntro\(job \? job\.enabled : null\)\}/);
});

/* ── ARGUS → Workflows ───────────────────────────────────────────────── */

test("All: one row per switched-on role, made by which agent and role, with the same controls; Open goes to the agent's page with the role open", () => {
  assert.match(workflows, /const r = await team\.jobsOn\(\);/);
  assert.match(workflows, /<span>· \{madeByWords\(j\)\}<\/span>/);
  assert.match(workflows, /<JobControls job=\{j\} onChanged=\{replaceJob\} onNotice=\{setNotice\} \/>/);
  assert.match(workflows, /<Link to=\{agentRoute\(agentOfJobView\(j\) as AgentKey, null, j\.job_key\)\}[^>]*>Open<\/Link>/);
  assert.match(workflows, /const picked: AgentKey \| null = agentKeyOf\(params\.get\("from"\)\);/, "the chip reads ?from=arion and an old ?from=web alike");
});

test("a business without SPARK still sees its roles and its agents' Needs you", () => {
  // 23 Oct 2026: ?tag=stella (one product's flows) shows only that product's flow list.
  assert.match(workflows, /\{!loading && tab === "all" && !productFilter && show !== "workflows" && \(\s*<div className="mb-3 space-y-3"( data-workflows-agents)?>/, "the role rows are not behind noSpark");
  assert.match(workflows, /\{!loading && tab === "needs-you" && \(\s*<div className="mb-3">\s*<NeedsYouList/, "nor is the agents' Needs you");
  assert.match(workflows, /chips=\{\{ picked, onPick: pick \}\}/);
  assert.match(workflows, /const needsCount = needsYou\.length \+ needs\.rows\.length \+ flowNeeds(?: \+ batchNeeds)?;/, "the tab count is the sum (review/1117 adds the AI hand-off batches)");
  assert.match(list, /export const CHIP_AGENTS: readonly AgentKey\[\] = AGENT_KEYS\.filter\(\(k\) => AGENT_SOURCES\[k\]\.length > 0\);/);
});

/* ── doors in place: the Responder and ARION → Reviews ───────────────── */

test("Settings → The Responder: draft and send-by-itself are OLIVER's Virtual Assistant role's switch and mode", () => {
  assert.match(responder, /const reply = useTeamJob\('oliver', 'oliver\.assistant'\);/);
  assert.match(responder, /<JobControls job=\{reply\.job\} hideMode onChanged=\{reply\.setJob\} onNotice=\{setJobNotice\} \/>/);
  assert.match(responder, /<JobControls job=\{reply\.job\} hideSwitch onChanged=\{reply\.setJob\} onNotice=\{setJobNotice\} \/>/);
  assert.match(responder, /<Link to=\{agentRoute\('oliver', null, 'oliver\.assistant'\)\}/, "the Virtual Assistant's own page");
});

test("ARION → Reviews: the Reviews role's switch, mode and star limit; the old auto-reply is gone", () => {
  assert.match(reviews, /const reply = useTeamJob\('arion', 'arion\.reviews'\);/);
  assert.match(reviews, /<JobControls job=\{job\} onChanged=\{reply\.setJob\} onNotice=\{setNotice\} \/>/);
  assert.match(reviews, /writer\.write\(job, \{ vars: \{ automatic_min_stars: n \} \}\)/);
  assert.match(reviews, /<Link to=\{agentRoute\('arion', 'needs-you', 'arion\.reviews'\)\}/, "the Reviews role's own Needs you");
  for (const [name, src] of [["BusinessReviews", reviews], ["arionApi", arionApi], ["useArionContext", arionCtx]]) {
    assert.equal(/GbpAutoReply|reviews\/auto-reply/.test(src), false, `${name} must not keep the old auto-reply`);
  }
});

/* ── Your business → What your agents may use ────────────────────────── */

test("the team answers keep their anchors, saved by the one Save; the deny-list's anchor lands on the confidentiality rule", () => {
  assert.match(yourBusiness, /<h2 className="text-base font-semibold text-gray-900">What your agents may use<\/h2>/);
  for (const f of ["offersAllowed", "proofAllowed", "namesYouMayMention", "competitors", "customerWords"]) {
    assert.match(yourBusiness, new RegExp(`<div id="${f}">`), `${f} has its anchor`);
    assert.match(yourBusiness, new RegExp(`label=\\{FIELD_LABELS\\.${f}\\}`), `${f} uses its label`);
  }
  assert.match(yourBusiness, /<div id="namesNeverMention">\s*<HardRule/, "an old 'Change it' link lands on the rule that replaced the list");
  assert.equal((yourBusiness.match(/updateBusinessProfile\(/g) || []).length, 1, "one Save for the whole page");
  for (const f of ["businessKind", "services", "servicesSummary", "serviceArea", "brandVoice", "doNotSay", "noGoList", "idealCustomer", "differentiators", "responsePromiseText", "escalation", "rulesPlainText", "languages"]) {
    assert.match(yourBusiness, new RegExp(`ids=\\{\\[[^\\]]*'${f}'`), `"Change it" for ${f} has somewhere to land`);
  }
  assert.match(yourBusiness, /const el = document\.getElementById\(decodeURIComponent\(hash\.slice\(1\)\)\);/);
  assert.match(yourBusiness, /saveRefusalWords\(body, \(e as Error\)\.message\)/);
});

test("the kind of business is the first question, and the words follow it", () => {
  const first = yourBusiness.indexOf("<Question n={next()}");
  assert.ok(first > 0 && yourBusiness.slice(first, first + 120).includes('title="What kind of business are you?"'), "kind first");
  assert.match(yourBusiness, /const w = kindWords\(draft\.businessKind\);/);
  assert.match(yourBusiness, /\{w\.busy && \(/, "a business whose kind isn't busy-by-capacity is never asked");
  assert.match(yourBusiness, /title=\{`Who is your best \$\{w\.customer\}, and what work do you love or never take\?`\}/);
});

/* ── the words, and no business named ────────────────────────────────── */

const SCREENS = [
  "src/pages/argus/ArgusAgentPage.tsx",
  "src/pages/ida/IdaSettingsPage.tsx",
  "src/components/argus/team/JobRow.tsx",
  "src/components/argus/team/RoleSettingsPanel.tsx",
  "src/components/argus/team/RoleBanner.tsx",
  "src/components/argus/team/RoleSchedule.tsx",
  "src/components/argus/team/NeedsYouList.tsx",
  "src/components/argus/team/NeedsYouCard.tsx",
  "src/components/argus/team/LearnedVoice.tsx",
  "src/components/argus/team/doors.ts",
  "src/lib/team.ts",
];

test("the words checklist: no jargon, no account-record word, no vendor or model name, no old employee name", () => {
  const slices = [
    yourBusiness.slice(yourBusiness.indexOf("What your agents may use. One Save"), yourBusiness.indexOf("Borrowed basics, for completeness")),
    responder.slice(responder.indexOf("OLIVER's Virtual Assistant role (On / Off)"), responder.indexOf("How you want it to sound")),
    reviews.slice(reviews.indexOf("function ReviewRepliesCard"), reviews.indexOf("function Stars")),
    guide.slice(guide.indexOf("argus_agents:"), guide.indexOf("argus_settings:")),
  ];
  // The extractor reads JSX text between > and <, which also catches a TypeScript
  // generic spanning code (get<{ … }>(…) … get<); those fragments are code, not words.
  const isCode = (w) => /;\s*\n|\bawait\b|\)\)\.|: [A-Z][A-Za-z]+(\[\])? \| null;/.test(w);
  const words = [...SCREENS.map(read), ...slices].flatMap(screenWords).filter((w) => !isCode(w));
  assert.ok(words.some((w) => w.includes("This role is coming soon")), "the extractor must see the page's words");
  assert.ok(words.some((w) => w.includes("What your agents may use")));
  // 12 Nov 2026: the brief card's words are lib/idaSettings.ts constants (BRIEF_TITLE), drawn by the page.
  assert.ok(words.some((w) => w.includes("Tell your agents about the business")) || (read("src/lib/idaSettings.ts").includes('export const BRIEF_TITLE = "Tell your agents about the business";') && overview.includes("{BRIEF_TITLE}")));
  // "Agents" is Brandon's word for the menu and the pages now (13 and 15 Oct); the rest stay banned.
  // The role's own document shows as "How I work" (scope
  // SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 3.3). Since 27 Oct 2026 the screens call a role's rules its Playbook (Brandon), so that word is allowed.
  const BANNED = /\b(tenant|skills?|guardrails?|JSON|toggle|queue|runner|escalated)\b|web person|the marketer|office administrator|anthropic|claude|openai|gpt-|gemini|sonnet|haiku|opus|llama/i;
  assert.deepEqual(words.filter((w) => BANNED.test(w)), []);
});

test("no business is named and no id is written in this build's code", () => {
  const BAD = /Intelligent Analytics|intelligentanalyticsdm|ia-dm\.com|Web Design|Website audit|walkthrough|Des Moines|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const NEW = [...SCREENS, "src/hooks/useTeam.ts", "src/hooks/useNeedsYou.ts", "src/hooks/useCredits.ts", "src/lib/usagePlan.ts",
    "src/pages/settings/UsagePlanPage.tsx", "src/pages/settings/YourBusinessPage.tsx", "src/lib/businessProfileForm.ts"];
  for (const f of NEW) {
    const hit = stripComments(read(f)).split("\n").find((l) => BAD.test(l));
    assert.equal(hit, undefined, `${f}: ${hit}`);
  }
  // Shared files this build changed: every hit must be one that was there before
  // this build (findings, not this build's to fix), named here exactly.
  const PRE_EXISTING = [
    "Intelligent Analytics only</h2>",
    '"https://intelligentanalyticsdm.com/forge",',
    "xxx.customer.ia-dm.com",
    "whether Intelligent Analytics manages this account",
    // arionApi.ts, since b6086bb (2026-04-19): an example in a trailing comment on a type.
    '// long: "Google USA · Des Moines, Iowa · EN"',
  ];
  for (const f of [
    "src/pages/settings/ResponderSettingsPage.tsx",
    "src/arion/pages/business/BusinessReviews.tsx", "src/pages/argus/ArgusWorkflowsPage.tsx",
    "src/pages/ServiceRouter.tsx", "src/components/SubNav.tsx", "src/config/serviceCatalog.ts",
    "src/pages/settings/SettingsRoutes.tsx", "src/lib/chatWorkflows.ts",
    "src/components/agents/AgentApprovalCard.tsx", "src/components/agents/types.ts",
    "src/journeys/content/argusPages.ts", "src/lib/platformApi.ts",
    "src/lib/arionApi.ts", "src/arion/useArionContext.ts",
  ]) {
    const hits = stripComments(read(f)).split("\n").filter((l) => BAD.test(l));
    for (const h of hits) {
      assert.ok(PRE_EXISTING.some((p) => h.includes(p)), `${f} gained a business name or an id: ${h.trim()}`);
    }
  }
});

test("the guard itself catches a name (presence)", () => {
  const BAD = /Intelligent Analytics|Des Moines|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  assert.equal(BAD.test(stripComments('const x = "Des Moines";')), true);
  assert.equal(BAD.test(stripComments("const id = '6f616b42-0ed8-571e-823f-ee4aca6b7ce9';")), true);
  assert.equal(BAD.test(stripComments("// Intelligent Analytics in a comment\nconst y = 1;")), false);
});

test("no color outside the product theme: the agent page and the Overview take each agent's color from productTheme", () => {
  for (const [name, src] of [["agent page", page], ["overview", overview], ["usage plan", read("src/pages/settings/UsagePlanPage.tsx")], ["your business", yourBusiness]]) {
    assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(stripComments(src)), false, `${name} writes a hex color`);
  }
  assert.match(page, /const accent = productColor\(agent\);/);
  assert.match(overview, /style=\{\{ background: productColor\(a\) \}\}/);
});

/* ── phase A fixes (15 Oct verdict): the trial, Automatic on the plan, Customer Outreach's two doors ── */

test("the trial: 'ARION is on a two-week trial until <date>', and after it 'Not switched on' with the contact line", () => {
  assert.match(page, /const trial = agentTrial\(switchOn\);/);
  assert.match(page, /\{standing === "trial" && trial && \(/);
  assert.match(page, /data-agent-standing="trial">\s*\{trialWords\(agent, trial\.endsAt\)\}/);
  assert.match(overview, /trial: "On trial"/, "Settings > IDA > Agents says it too");
  assert.match(read("src/pages/settings/UsagePlanPage.tsx"), /st\.state === 'trial' \? 'On trial'/, "and Settings → Usage plan");
});

test("a role card whose plan keeps it on Ask me first says 'Automatic needs the Business plan' (roles[role].automatic_allowed)", () => {
  assert.match(jobRow, /const \{ payload \} = useProductAccess\(\);/);
  assert.match(jobRow, /const st = jobRowState\(job, planAutomaticFor\(payload\?\.agents, job\.job_key\)\);/,
    "the one control reads the plan answer, so the agent page, Workflows, the Responder and Reviews agree");
  assert.match(jobRow, /\{st\.automaticLine && !hideMode && \(/);
});

test("Customer Outreach's door points at both its homes: quote and invoice follow-ups, and review asks", () => {
  assert.match(page, /const list = roleDoors\(j\);/);
  assert.match(page, /return list\.map\(\(door\) => doorView\(j, door, list\.length > 1 \? doorLabel\(door\) : null\)\);/);
  assert.match(page, /const ruleDoor = \(roleJob \? roleDoors\(roleJob\) : \[\]\)\.find\(\(d\) => d\.kind === "oliver_rule"\);/,
    "the review ask's flow is read wherever its door hangs");
  assert.match(page, /const id = `\$\{j\.job_key\}\|\$\{doorId\(door\)\}`;/, "each part is busy and refused on its own");
  assert.match(page, /\{doorList\.map\(\(part\) => \(/);
  assert.match(page, /<DoorControls job=\{job!\} door=\{part\} \/>/);
  assert.match(page, /const isOn = st\?\.control === "door" \? doorList\.some\(\(d\) => d\.state\.enabled === true\) : job\?\.enabled === true;/);
  assert.match(jobRow, /aria-label=\{`\$\{door\.label \|\| job\.display_name\} on`\}/, "each part's switch has its own name");
});

test("no old employee words on screen: the web person, the marketer, the office administrator", () => {
  const files = [
    "src/pages/argus/ArgusAgentPage.tsx", "src/pages/ida/IdaSettingsPage.tsx", "src/pages/argus/ArgusWorkflowsPage.tsx",
    "src/components/argus/team/JobRow.tsx", "src/components/argus/team/RoleSettingsPanel.tsx", "src/components/argus/team/doors.ts",
    "src/components/flows/FlowsActivity.tsx", "src/lib/team.ts", "src/lib/usagePlan.ts", "src/pages/settings/UsagePlanPage.tsx",
  ];
  for (const f of files) {
    const words = stripComments(read(f));
    for (const w of [/web person/i, /\bthe marketer\b/i, /your marketer/i, /office administrator/i, /web writer/i, /your team's list/i]) {
      assert.equal(w.test(words), false, `${f}: ${w}`);
    }
  }
});

// Dev click 15 Oct 2026 (D-ARGUS-CHANGES-STALE): after a role's switch or mode is
// written, the card's "What it changed" line and the "What I changed" list showed
// the old row until the page was reloaded. replaceJob now re-reads the role's
// newest change. MUTATION: drop the team.changes call from replaceJob -> red.
test("after a switch, a mode change or a save, the role's Notes and activity read its newest change again (source pin)", () => {
  assert.match(drawer, /const stamp = `\$\{job\.job_key\}\|\$\{job\.enabled\}\|\$\{job\.mode\}\|\$\{JSON\.stringify\(job\.vars \|\| \{\}\)\}`;/);
  assert.match(drawer, /if \(asked\.current === stamp\) return;\s*asked\.current = stamp;[\s\S]{0,120}loadChanges\(job\.job_key\)/);
  assert.match(page, /const replaceJob = \(next: JobView\) => setJobs\(\(list\) => list\.map\(\(j\) => \(j\.job_key === next\.job_key \? next : j\)\)\);/);
});
