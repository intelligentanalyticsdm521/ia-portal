// test/ida-settings.test.mjs - Settings > IDA and the IDA / agents / ARGUS / FORGE line
// (Brandon, 11 Nov 2026, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html; "IDA's helpers" is
// "Agents"; 12 Nov 2026 the simple menu, walks/MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11.html: five
// rows, no tabs, the jobs on the Agents page). Each block goes red when that comes apart:
//   1. the pages: five, each its own menu row, its address (a view of argus_settings), old links land on them
//   2. What IDA may do: one list per agent, live lines merged with the server's rules, Coming
//      lines with no switch, a new server line shown in its area, the counts in the heading
//   3. the Portal's copy of the registry is LUMEN's (when the LUMEN worktree is beside this one)
//   4. the moves: ARGUS rail "Automations" keeps Workflows, Connections, Insights; FORGE's rail name
//      is one constant and FORGE keeps custom software only; every old key still routes
//   5. What IDA did and the words
//   6. the simple menu (12 Nov 2026): no more than 6 rows, row for row the mockup's; no tab strip; the
//      Agents page's cards with the jobs inside, the Needs you total on the Agents row, Back to Agents
//
// MUTATIONS RUN (12 Nov 2026; edit -> this file -> restore), each went RED:
//   M1 SubNav: the 12 role rows shown again (merged removed)          -> 6 "no more than 6 rows" RED
//   M2 IdaSettingsPage: the tab strip back (role="tablist")             -> 6 "no tab strip" RED
//   M3 agentNav navRowActive: tab=about lights What IDA may do again    -> 1b "each row is open on its own page" RED
//   M4 idaSettings needsTotal: counts only the first role               -> 6 "Needs you total" RED
//   M5 ArgusAgentPage: Back to Agents removed                           -> 6 "Back to Agents" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  IDA_PAGES, IDA_SETTINGS_ROUTE, IDA_PERMISSIONS_ROUTE, IDA_AGENTS_ROUTE, IDA_PRODUCTS, IDA_REGISTRY, OWNER_ALWAYS, OWNER_ALWAYS_NOTE,
  IDA_AGENTS, IDA_AGENT_LINE, idaTabFrom, idaTabRoute, idaPageLabel, idaOldLinkTarget, idaBlocks, blockWords, guardWords, registryLines, readHistory, whenWords,
  PERMISSIONS_PAGE_INTRO, AGENTS_PAGE_INTRO, IDA_PLAN_WORDS, IDA_TALKS_WORDS, IDA_VOICE_WORDS, IDA_SEES_WORDS, USAGE_FREE_WORDS, USAGE_FULL_RULE, HISTORY_EMPTY_WORDS,
  BRIEF_TITLE, BRIEF_LINE, BRIEF_OPEN_WORDS, BACK_TO_AGENTS_WORDS, IN_ASK_IDA_WORDS, NO_JOBS_WORDS, jobsWords, needsTotal,
} from "../src/lib/idaSettings.ts";
import { ROLE_NAV } from "../src/lib/agentNav.ts";
import { readRule, readRules, DO_PATHS } from "../src/lib/argusDo.ts";
import { ARGUS_RAIL_LABEL, FORGE_RAIL_LABEL } from "../src/config/railLabels.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const MENUS = readMenus();

/**
 * The LUMEN registry.js of the same line as the Portal folder `root` (see section 3), or null.
 * `exists` is injectable so the choice itself is tested without the folders.
 */
function lumenRegistryFor(root, exists = existsSync) {
  const dir = path.dirname(root);
  const base = path.basename(root);
  const names = [];
  const dash = /^(.+)-portal$/i.exec(base);
  if (dash) names.push(`${dash[1]}-lumen`);
  const old = /^Portal(-.+)?$/.exec(base);
  if (old) names.push(`LUMEN-API${old[1] || ""}`);
  names.push("int-lumen", "LUMEN-API");
  for (const n of names) {
    const f = path.join(dir, n, "src", "services", "argus", "doer", "registry.js");
    if (exists(f)) return f;
  }
  return null;
}

const rule = (kind, extra = {}) => readRule({ kind, label: kind, mode: "ask", limit: null, setBy: null, setAt: null, default: true, ...extra });

describe("1. the pages and their address", () => {
  test("seven pages, in the mockups' order (Connect your AI under What IDA may do, 16 Nov 2026; Voice under How IDA works for you, 10 Dec 2026); IDA's helpers is titled Agents", () => {
    assert.deepEqual(IDA_PAGES.map((t) => t.label), ["What IDA may do", "Connect your AI", "Agents", "How IDA works for you", "Voice", "Usage and limits", "What IDA did"]);
    // What IDA may do keeps the IDA settings row's id (tour links, Ask IDA answers): settings.ida_settings.
    assert.deepEqual(IDA_PAGES.map((t) => t.id), ["ida_settings", "ida_connect", "ida_agents", "ida_about", "ida_voice", "ida_usage", "ida_log"]);
    assert.equal(idaPageLabel("usage"), "Usage and limits");
    assert.equal(idaTabFrom(null), "do");
    assert.equal(idaTabFrom("agents"), "agents");
    assert.equal(idaTabFrom("helpers"), "do", "an unknown tab opens the first");
    assert.equal(IDA_SETTINGS_ROUTE, "/app/services/argus_settings?view=ida");
    assert.equal(idaTabRoute("log"), "/app/services/argus_settings?view=ida&tab=log");
  });
  test("old links land on the tabs: ?view=permissions and the Agents Overview", () => {
    assert.equal(idaOldLinkTarget("argus_settings", "?view=permissions"), IDA_PERMISSIONS_ROUTE);
    assert.equal(idaOldLinkTarget("argus_agents", ""), IDA_AGENTS_ROUTE);
    assert.equal(idaOldLinkTarget("argus_agents", "?tab=today"), IDA_AGENTS_ROUTE);
    assert.equal(idaOldLinkTarget("argus_settings", ""), null, "ARGUS settings itself stays");
    assert.equal(idaOldLinkTarget("argus_settings", "?view=ida"), null);
    // The router asks before the catalog lookup, so the redirect beats "Service not found".
    const router = read("src/pages/ServiceRouter.tsx");
    const at = router.indexOf("const idaMovedTo = idaOldLinkTarget(serviceKey, search);");
    assert.ok(at > 0 && at < router.indexOf("  if (!service) {"));
    assert.match(read("src/pages/argus/ArgusSettingsPage.tsx"), /if \(params\.get\("view"\) === IDA_SETTINGS_VIEW\) \{ return <IdaSettingsPage \/>; \}/);
  });
  test("Settings > IDA is the first Settings group: its five pages, then each role merged (the same keys and addresses as ARGUS > Agents had)", () => {
    const ida = MENUS.settings.groups[0];
    assert.equal(ida.label, "IDA");
    const shown = ida.items.filter((i) => !i.merged);
    assert.deepEqual(shown.map((i) => i.route), IDA_PAGES.map((p) => idaTabRoute(p.key)));
    assert.deepEqual(shown.slice(0, 3).map((i) => i.route), [IDA_PERMISSIONS_ROUTE, idaTabRoute("connect"), IDA_AGENTS_ROUTE]);
    // Connect your AI shows only where its switch is on (connectAi: SubNav filters it on LUMEN's answer).
    assert.equal(shown[1].connectAi, true);
    const merged = ida.items.filter((i) => i.merged);
    assert.ok(merged.every((i) => /^\/app\/services\/argus_agent_(arion|spark|oliver|stella|argus)(\?role=|$)/.test(i.route)));
    // Every agent page key is a Settings key, so a role page opens in Settings with IDA open.
    for (const k of ["argus_agents", "argus_agent_arion", "argus_agent_spark", "argus_agent_oliver", "argus_agent_stella", "argus_agent_argus"]) {
      assert.ok(ida.items.some((i) => i.key === k), k);
    }
  });
});

describe("1b. the open row and the open group (one address, two Settings groups)", () => {
  test("each row is open on its own page only (no ?tab=, or an unknown one, is What IDA may do); ARGUS settings steps back while one is open", async () => {
    const { navRowActive, plainRowShadowed } = await import("../src/lib/agentNav.ts");
    const P = "/app/services/argus_settings";
    for (const page of IDA_PAGES) {
      for (const other of IDA_PAGES) {
        assert.equal(navRowActive(idaTabRoute(other.key), P, `?view=ida&tab=${page.key}`), other.key === page.key, `${other.key} on ${page.key}`);
      }
    }
    for (const q of ["?view=ida", "?view=ida&tab=helpers"]) {
      assert.equal(navRowActive(IDA_PERMISSIONS_ROUTE, P, q), true, q);
      assert.equal(navRowActive(idaTabRoute("about"), P, q), false, q);
    }
    const routes = [...IDA_PAGES.map((p) => idaTabRoute(p.key)), P];
    assert.equal(plainRowShadowed(P, routes, P, "?view=ida&tab=about"), true);
    assert.equal(plainRowShadowed(P, routes, P, "?view=ida&tab=agents"), true);
    assert.equal(plainRowShadowed(P, routes, P, ""), false, "ARGUS settings is open on its own address");
    // The chat rows keep their own default (no ?view= is the chats).
    assert.equal(navRowActive("/app/services/argus_chat?view=chats", "/app/services/argus_chat", ""), true);
  });
  test("the open Settings group follows ?view=: IDA for Settings > IDA, ARGUS for ARGUS settings", () => {
    const nav = read("src/components/SubNav.tsx");
    assert.ok(nav.includes('get("view") === "ida" ? "settings_ida" : "settings_argus";'));
    assert.ok(nav.includes("}, [location.pathname, location.search, hasSectionIds]);"), "it follows the query too");
  });
});

describe("2. What IDA may do", () => {
  test("one list per agent, IDA's own first; each area has lines; every kind once", () => {
    assert.deepEqual(IDA_PRODUCTS, ["ida", "arion", "spark", "oliver", "stella", "forge", "argus"]);
    const kinds = registryLines().map((l) => l.kind);
    assert.equal(new Set(kinds).size, kinds.length);
    for (const p of IDA_PRODUCTS) assert.ok(IDA_REGISTRY[p].length && IDA_REGISTRY[p].every((a) => a.lines.length), p);
  });
  test("the live lines are exactly what IDA can do today; everything else is Coming", () => {
    assert.deepEqual(registryLines().filter((l) => l.live).map((l) => l.kind), [
      "read", "draft", "ida.morning_summary", "draft.handoff", "draft.rewrite", "helpers.turn_on", "manager.plan_save", "website.edit", "website.post_terms", "arion.social_post", "social.plan_save", "content.plan_month", "social.post_now",
      "send.campaign", "spark.campaign_archive", "send.inquiry_reply", "send.proposal", "send.invoice", "send.invoice_reminder",
      // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): LUMEN add_contractor and invite_crew.
      "crew.add_contractor", "crew.invite",
      // 9 Dec 2026 (IDA jobs + weather, "Build it with the approval card"): moving jobs, Ask first, never Always.
      "oliver.job_schedule", "internal.bank_lines", "books.close_month",
    ]);
    // Asked EVERY time (LUMEN eachTime): no Always, no standing rule; the page says so instead of a switch.
    assert.deepEqual(registryLines().filter((l) => l.eachTime).map((l) => l.kind), ["draft.rewrite", "manager.plan_save", "social.plan_save", "content.plan_month", "social.post_now", "books.close_month"]);
    assert.ok(registryLines().filter((l) => l.eachTime).every((l) => l.live && l.default === "ask"));
    // IDA runs your social media (Brandon 16 Nov 2026, question 7): live, Ask me first.
    const social = registryLines().find((l) => l.kind === "arion.social_post");
    assert.deepEqual([social.live, social.default, social.note], [true, "ask", "Approve the week, or each post"]);
    assert.equal(registryLines().find((l) => l.kind === "money.refund").live, false);
    assert.equal(registryLines().find((l) => l.kind === "stella.bills_pay").guard, "bank");
  });
  test("the server's rule fills the line; the server can make a line Coming but never make a Coming line live", () => {
    const blocks = idaBlocks([
      rule("send.invoice", { mode: "always", limit: { maxAmountCents: 250000 }, default: false, setBy: "o@x.com", product: "oliver", area: "Invoices and payments", live: true }),
      rule("send.campaign", { live: false }),
      rule("arion.review_reply", { live: true }),
    ]);
    const line = (k) => blocks.flatMap((b) => b.areas.flatMap((a) => a.lines)).find((l) => l.kind === k);
    assert.equal(line("send.invoice").rule.mode, "always");
    assert.equal(line("send.invoice").live, true);
    assert.equal(line("send.campaign").live, false, "the server says not yet: Coming");
    assert.equal(line("arion.review_reply").live, false, "the Portal's copy says Coming: no switch");
    assert.equal(line("read").live, true, "a live line the server did not send still shows, at its default");
    const oliver = blocks.find((b) => b.product === "oliver");
    // send.invoice (set) and payment reminders (the mockup's default Always) are on Always.
    // 17 Nov 2026: OLIVER gained Add crew members and contractors and Invite crew (live) and Create proposal templates (Coming).
    // 9 Dec 2026: Move jobs to another day is live (it was Coming as Schedule and reschedule jobs).
    assert.equal(blockWords(oliver), "6 things IDA can do, 2 on Always, 4 coming");
    assert.equal(blockWords(blocks.find((b) => b.product === "stella")), "2 things IDA can do, 1 on Always, 4 coming", "bank lines: Always by default; Close a month's books asks each time");
    // The three ask-each-time lines: live, never on Always, and the server sends no rule for them.
    for (const k of ["manager.plan_save", "social.plan_save", "books.close_month"]) {
      assert.deepEqual([line(k).live, line(k).eachTime, line(k).rule], [true, true, null], k);
    }
  });
  test("a line the server adds (a new feature) shows in its product and area without a new screen; one with no product is not shown", () => {
    const blocks = idaBlocks([rule("spark.tag_new", { label: "Tag new contacts", product: "spark", area: "Contacts", live: true }), rule("x.y", { product: "nowhere", area: "A" })]);
    const spark = blocks.find((b) => b.product === "spark");
    assert.ok(spark.areas.find((a) => a.area === "Contacts").lines.some((l) => l.kind === "spark.tag_new" && l.live));
    assert.equal(blocks.flatMap((b) => b.areas.flatMap((a) => a.lines)).some((l) => l.kind === "x.y"), false);
  });
  test("the four things IDA never does on her own are said on the page, and a guarded line says it always asks", () => {
    assert.deepEqual(Object.values(OWNER_ALWAYS), ["Users and sign-in", "Deleting data", "Paying out of the bank", "Plans and billing"]);
    assert.equal(OWNER_ALWAYS_NOTE, "Always asks the owner, whatever is set: users and sign-in, deleting data, paying out of the bank, plans and billing.");
    assert.equal(guardWords("bank"), "Always asks you");
    assert.equal(guardWords(null), null);
    // The view never offers Always on a guarded line.
    // 7.6: nor on a line that waits for the owner's Approve each time (Publish website changes).
    assert.match(read("src/pages/ida/IdaPermissionsView.tsx"), /disabled=\{readOnly \|\| saving \|\| \(m === "always" && \(!!line\.guard \|\| !!line\.noAlways\)\)\}/);
  });
  test("the rules carry where they sit (LUMEN since 11 Nov 2026) and an older answer still reads", () => {
    const r = readRule({ kind: "send.invoice", label: "Send invoices", mode: "ask", product: "oliver", area: "Invoices and payments", live: true, guard: null, limitField: "maxAmountCents", limitLabel: "Most per invoice" });
    assert.deepEqual([r.product, r.area, r.live, r.limitLabel], ["oliver", "Invoices and payments", true, "Most per invoice"]);
    const old = readRules({ data: { rules: [{ kind: "draft", label: "x", mode: "always" }] } })[0];
    assert.equal(old.product, null);
    assert.equal("live" in old, false, "no live field when the server sent none (the Portal's copy decides)");
    assert.equal(DO_PATHS.history, "/api/v1/argus/do/actions?limit=50");
  });
});

describe("3. the Portal's copy of the registry is LUMEN's", () => {
  // D-IDA-SETTINGS-REGISTRY-DRIFT (19 Nov 2026): this block used to take the FIRST LUMEN folder it found
  // (is-lumen, a stale line), so the Portal copy drifted from its own line's LUMEN (38 rows against 41)
  // and nothing went red. It compares against the LUMEN sibling of the SAME line now: <x>-portal ->
  // <x>-lumen, Portal-<x> -> LUMEN-API-<x>, then the review line (int-lumen), then LUMEN-API.
  const lumen = lumenRegistryFor(ROOT);
  const reg = lumen ? createRequire(import.meta.url)(lumen) : null;
  const skip = reg ? false : "no LUMEN worktree with the registry beside this one";
  test("the sibling is the same line's LUMEN, never the first folder found", () => {
    const has = (...dirs) => (f) => dirs.some((d) => f.startsWith(path.join("C:", "dev", d) + path.sep));
    const at = (d) => path.join("C:", "dev", d);
    const reg = (d) => path.join(at(d), "src", "services", "argus", "doer", "registry.js");
    assert.equal(lumenRegistryFor(at("w21x-portal"), has("is-lumen", "int-lumen", "w21x-lumen")), reg("w21x-lumen"));
    assert.equal(lumenRegistryFor(at("int-portal"), has("is-lumen", "ic-lumen", "int-lumen")), reg("int-lumen"));
    assert.equal(lumenRegistryFor(at("Portal-septa"), has("is-lumen", "LUMEN-API-septa", "LUMEN-API")), reg("LUMEN-API-septa"));
    assert.equal(lumenRegistryFor(at("w21y-portal"), has("is-lumen", "int-lumen")), reg("int-lumen"), "no sibling of its own: the review line");
    assert.equal(lumenRegistryFor(at("Portal"), has("is-lumen", "LUMEN-API")), reg("LUMEN-API"));
    assert.equal(lumenRegistryFor(at("w21y-portal"), has("is-lumen", "ic-lumen")), null, "never a stray line");
  });
  test("the same products, areas, kinds, live lines, defaults, guards and ask-each-time lines, in the same order", { skip }, () => {
    const theirs = reg.allActions().map((a) => [a.product, a.area, a.kind, a.live !== false, a.default, a.guard || null, !!a.eachTime]);
    const ours = registryLines().map((l) => [l.product, l.area, l.kind, l.live, l.default, l.guard || null, !!l.eachTime]);
    assert.deepEqual(ours, theirs);
  });
});

describe("4. the moves", () => {
  test("the rail: ARGUS is Automations, FORGE is Custom Software, both from one constant each", () => {
    assert.equal(ARGUS_RAIL_LABEL, "Automations & Integrations");
    assert.equal(FORGE_RAIL_LABEL, "Custom Software");
    const rail = read("src/components/IconRail.tsx");
    assert.match(rail, /\{ key: "forge", label: FORGE_RAIL_LABEL, tagline: "FORGE", icon: PRODUCT_ICONS\.forge \}/);
    assert.match(rail, /\{ key: "argus", label: ARGUS_RAIL_LABEL, tagline: "ARGUS", icon: PRODUCT_ICONS\.argus \}/);
    assert.match(read("src/components/SubNav.tsx"), /productName: FORGE_RAIL_LABEL,/);
  });
  test("ARGUS keeps Workflows, Connections (Integrations, Webhook connections) and Insights; FORGE keeps custom software only", () => {
    assert.deepEqual(MENUS.argus.groups.map((g) => g.label), ["Workflows", "Connections", "Insights"]);
    // 12 Nov 2026 (Brandon): SPARK's Webhooks (and its merged Deliveries tab) moved in beside Webhook connections.
    assert.deepEqual(MENUS.argus.groups[1].items.map((i) => i.key), ["forge_integrations", "flow_custom_steps", "spark_webhooks", "spark_webhook_deliveries"]);
    const forgeKeys = MENUS.forge.groups.flatMap((g) => g.items.map((i) => i.key));
    // 16 Nov 2026 (Brandon): STELLA's custom reports live in FORGE too, as IDA Visual Analytics & Custom Reports (keys kept).
    assert.ok(forgeKeys.every((k) => k.startsWith("forge_hestia_") || k.startsWith("stella_report_")), forgeKeys.join(","));
    // The keys and addresses stay; the rail stays on ARGUS on those pages.
    for (const k of ["forge_integrations", "flow_custom_steps", "argus_settings", "argus_agents"]) assert.ok(SERVICE_CATALOG.some((s) => s.key === k), k);
    assert.match(read("src/components/AppShell.tsx"), /const PLATFORM_PAGE_PRODUCT: Record<string, ProductKey> = \{ flow_custom_steps: "argus", forge_integrations: "argus" \};/);
    // The Integrations page is a real page now, not the placeholder: since 19 Nov 2026 the hub (approved redesign).
    assert.match(read("src/pages/ServiceRouter.tsx"), /if \(service\.key === 'forge_integrations'\) \{[\s\S]{0,200}<IntegrationsHubPage \/>/);
  });
  test("the Agents page lists every platform agent, FORGE and ARGUS included, with what each does", () => {
    assert.deepEqual(IDA_AGENTS, ["arion", "spark", "oliver", "stella", "forge", "argus"]);
    assert.match(IDA_AGENT_LINE.forge, /custom software built for your business, like HESTIA/);
    assert.match(IDA_AGENT_LINE.argus, /workflows, webhooks, health and security, and your outside apps/);
    assert.match(IDA_AGENT_LINE.arion, /Social Hub/, "Social Studio is Social Hub (Brandon, 11 Nov 2026)");
    // 12 Nov 2026: the approved simple mockup's words (no "Moved here from ARGUS > Agents").
    assert.equal(AGENTS_PAGE_INTRO, "IDA hands steady work to an agent's job. Each job follows the rules in What IDA may do. Open a job to switch it on and to choose Ask me first or Automatic.");
  });
});

describe("5. What IDA did, and the words", () => {
  test("the rows read defensively, with when in plain words", () => {
    const rows = readHistory({ data: { rows: [
      { id: "1", at: "2026-11-11T15:12:00Z", what: "I sent 3 payment reminders.", product: "oliver", status: "done", allowedBy: "Always, you set it" },
      { id: "2", what: "", product: "oliver" },
      { id: "3", at: null, what: "Proposed new words for Contact.", product: "zzz", status: "weird", allowedBy: "Always (the default)" },
    ] } });
    assert.deepEqual(rows.map((r) => [r.id, r.product, r.status]), [["1", "oliver", "done"], ["3", null, "not_done"]]);
    const now = new Date(2026, 10, 11, 18, 0);
    assert.match(whenWords(new Date(2026, 10, 11, 9, 12).toISOString(), now), /^Today 9:12 AM$/);
    assert.equal(whenWords(new Date(2026, 10, 10, 9, 0).toISOString(), now), "Yesterday");
    assert.equal(whenWords(new Date(2026, 10, 2, 9, 0).toISOString(), now), "Nov 2");
    assert.equal(whenWords(null, now), "");
  });
  test("no em dash, never tenant or credits, American spelling, on every word of the page", () => {
    const words = [
      PERMISSIONS_PAGE_INTRO, AGENTS_PAGE_INTRO, BRIEF_TITLE, BRIEF_LINE, BRIEF_OPEN_WORDS, BACK_TO_AGENTS_WORDS, IN_ASK_IDA_WORDS, NO_JOBS_WORDS, jobsWords(2, 1), IDA_PLAN_WORDS.basic, IDA_PLAN_WORDS.advanced, IDA_TALKS_WORDS, IDA_VOICE_WORDS, IDA_SEES_WORDS,
      USAGE_FREE_WORDS, USAGE_FULL_RULE, HISTORY_EMPTY_WORDS, OWNER_ALWAYS_NOTE, ...Object.values(IDA_AGENT_LINE),
      ...registryLines().flatMap((l) => [l.label, l.area, l.note || "", l.limitLabel || ""]), ...IDA_PAGES.map((t) => t.label),
    ];
    for (const w of words) {
      assert.doesNotMatch(w, /—/, w);
      assert.doesNotMatch(w, /\btenant|\bcredits\b/i, w);
      assert.doesNotMatch(w, /\b(colour|organis|behaviour|cancell)/i, w);
    }
  });
});

describe("6. the simple menu (12 Nov 2026, approved MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11)", () => {
  // Brandon, 11 Nov 2026: "IDA Settings are way to big on the navigation ... We don't have more then what 6
  // things in a sub nav, 8 if you have too ... Redesign and think simple." Passed the mockup 12 Nov 2026.
  const ida = MENUS.settings.groups.find((g) => g.label === "IDA");
  const shown = ida.items.filter((i) => !i.merged);
  // 10 Dec 2026: Voice is the seventh row (IDA voice phase 2); "6 things in a sub nav, 8 if you have too".
  test("no more than 8 rows in the IDA group, row for row the mockup's five plus Connect your AI (behind its switch) and Voice", () => {
    assert.ok(shown.length <= 8, `${shown.length} rows`);
    assert.deepEqual(shown.map((i) => i.label), ["What IDA may do", "Connect your AI", "Agents", "How IDA works for you", "Voice", "Usage and limits", "What IDA did"]);
    assert.deepEqual(shown.map((i) => i.id), IDA_PAGES.map((p) => p.id), "each row's id is its page's (and its tour stop's)");
    assert.equal(shown.some((i) => i.label === "IDA settings"), false, "the IDA settings row is gone (the five pages are the rows)");
    assert.equal(shown.some((i) => /^(ARION|SPARK|OLIVER|STELLA|FORGE|ARGUS) - /.test(i.label)), false, "no job rows in the menu");
  });
  test("every job still has its key, address and tour stop, opened from its card on Agents; the Agents row is lit on a job's page", () => {
    const jobs = ida.items.filter((i) => i.merged && i.id && i.id.startsWith("role_"));
    assert.deepEqual(jobs.map((i) => i.id.slice(5)), ROLE_NAV.map((r) => r.role));
    for (const j of jobs) assert.deepEqual(j.openFrom, { route: IDA_AGENTS_ROUTE, selector: `[data-ida-job="${j.id.slice(5)}"] a` }, j.id);
    const agents = shown.find((i) => i.label === "Agents");
    assert.deepEqual(agents.activeRoutes, ["/app/services/argus_agent_"]);
    assert.equal(agents.needAll, true);
    // The tour keeps one stop per job, and that stop starts on the Agents page at the job's link.
    const guide = read("src/journeys/pageGuide.ts");
    assert.match(guide, /if \(item\.merged && !item\.openFrom\) continue;/);
    assert.match(guide, /targetSelector: item\.openFrom \? item\.openFrom\.selector : c\.target \|\| `a\[href='\$\{item\.route\}'\]`,/); // 7 Dec 490709c1: a stop's own target first
    assert.match(read("src/journeys/types.ts"), /route: s\.explain\.route \?\? s\.route,/);
  });
  test("no tab strip: the menu row is the page, and the page says its name", () => {
    const page = read("src/pages/ida/IdaSettingsPage.tsx");
    assert.doesNotMatch(page, /role="tablist"|data-ida-tab=|IDA_TABS/);
    assert.match(page, /<p className="text-xs text-slate-500" data-ida-crumb>\{IDA_SETTINGS_CRUMB\}<\/p>\s*<h1 className="text-xl font-bold text-slate-900">\{idaPageLabel\(tab\)\}<\/h1>/);
    for (const [k, c] of [["do", "IdaPermissionsView api={api} enabled={enabled} offWords={basicOnly}"], ["agents", "IdaAgentsPage"], ["about", "IdaAboutPage"], ["usage", "IdaUsagePage"], ["log", "IdaHistoryPage api={api} enabled={enabled} offWords={basicOnly}"]]) {
      assert.ok(page.includes(`{tab === "${k}" && <${c} />}`), k);
    }
  });
  test("Agents: the brief card, then one card per agent with its jobs inside, each job's Needs you count and status, a job with a page opens it", () => {
    const page = read("src/pages/ida/IdaSettingsPage.tsx");
    assert.match(page, /<h3 className="text-sm font-bold text-slate-900">\{BRIEF_TITLE\}<\/h3>\s*<p className="text-xs text-slate-600">\{BRIEF_LINE\}<\/p>/);
    assert.match(page, /<Link to=\{YOUR_BUSINESS_ROUTE\}[^>]*data-brief-open>\{BRIEF_OPEN_WORDS\}<\/Link>/);
    assert.equal(BRIEF_OPEN_WORDS, "Open the brief");
    assert.match(page, /<section key=\{a\} className="[^"]*" data-ida-agent=\{a\}>/);
    assert.match(page, /<div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">/, "3 across, 2 on a tablet, 1 on a phone");
    assert.match(page, /\{jobsWords\(cards\.length, rows\.filter\(\(r\) => r\.status === "On"\)\.length\)\}/);
    assert.match(page, /<li key=\{c\.key\} className="[^"]*" data-ida-job=\{c\.key\}>/);
    assert.match(page, /\{need > 0 && <span [^>]*data-ida-job-need=\{c\.key\}/);
    assert.match(page, /const counts: Record<string, number> = needs\.loading \? \{\} : waitingByJob\(needs\.rows, ROLE_NAV\.map\(\(r\) => r\.role\)\);/);
    assert.match(page, /\{page \? \(\s*<Link to=\{roleNavRoute\(page\)\} title=\{c\.line\}/);
    assert.doesNotMatch(page, /<table className="w-full min-w-\[560px\]/, "the Agents table is gone (cards)");
    assert.equal(jobsWords(2, 1), "2 jobs, 1 on");
    assert.equal(jobsWords(1, 0), "1 job, 0 on");
  });
  test("Needs you total: one number on the Agents row, every job's added up", () => {
    const roles = ROLE_NAV.map((r) => r.role);
    assert.equal(needsTotal({ "arion.social": 2, "oliver.outreach": 1, "x.y": 9 }, roles), 3, "only the roles' counts");
    assert.equal(needsTotal({}, roles), 0);
    assert.equal(needsTotal({ "arion.social": -1, "arion.blog": 4 }, roles), 4);
    const nav = read("src/components/SubNav.tsx");
    assert.match(nav, /data-need-count="all"/);
  });
  test("Back to Agents: a job's page has it top left, before the breadcrumb", () => {
    const agentPage = read("src/pages/argus/ArgusAgentPage.tsx");
    const ret = agentPage.slice(agentPage.indexOf("<OliverPageWrapper title={label}"));
    const back = ret.indexOf("data-back-to-agents");
    assert.ok(back > 0 && back < ret.indexOf("data-breadcrumb"));
    assert.match(ret, /<Link to=\{IDA_AGENTS_ROUTE\}[^>]*data-back-to-agents>/);
    assert.equal(BACK_TO_AGENTS_WORDS, "Back to Agents");
  });
});
