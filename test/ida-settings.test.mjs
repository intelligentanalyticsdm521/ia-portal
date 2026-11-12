// test/ida-settings.test.mjs - Settings > IDA and the IDA / agents / ARGUS / FORGE line
// (Brandon, 11 Nov 2026, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html; "IDA's helpers" is
// "Agents"). Each block goes red when that comes apart:
//   1. the page: five tabs, its address (a view of argus_settings), old links land on its tabs
//   2. What IDA may do: one list per agent, live lines merged with the server's rules, Coming
//      lines with no switch, a new server line shown in its area, the counts in the heading
//   3. the Portal's copy of the registry is LUMEN's (when the LUMEN worktree is beside this one)
//   4. the moves: ARGUS rail "Automations" keeps Workflows, Connections, Insights; FORGE's rail name
//      is one constant and FORGE keeps custom software only; every old key still routes
//   5. What IDA did and the words
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  IDA_TABS, IDA_SETTINGS_ROUTE, IDA_PERMISSIONS_ROUTE, IDA_AGENTS_ROUTE, IDA_PRODUCTS, IDA_REGISTRY, OWNER_ALWAYS, OWNER_ALWAYS_NOTE,
  IDA_AGENTS, IDA_AGENT_LINE, idaTabFrom, idaTabRoute, idaOldLinkTarget, idaBlocks, blockWords, guardWords, registryLines, readHistory, whenWords,
  PERMISSIONS_PAGE_INTRO, AGENTS_TAB_INTRO, IDA_PLAN_WORDS, IDA_TALKS_WORDS, IDA_VOICE_WORDS, IDA_SEES_WORDS, USAGE_FREE_WORDS, USAGE_FULL_RULE, HISTORY_EMPTY_WORDS,
} from "../src/lib/idaSettings.ts";
import { readRule, readRules, DO_PATHS } from "../src/lib/argusDo.ts";
import { ARGUS_RAIL_LABEL, FORGE_RAIL_LABEL } from "../src/config/railLabels.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const MENUS = readMenus();

const rule = (kind, extra = {}) => readRule({ kind, label: kind, mode: "ask", limit: null, setBy: null, setAt: null, default: true, ...extra });

describe("1. the page and its address", () => {
  test("five tabs, in the mockup's order; IDA's helpers is titled Agents", () => {
    assert.deepEqual(IDA_TABS.map((t) => t.label), ["What IDA may do", "Agents", "How IDA works for you", "Usage and limits", "What IDA did"]);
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
  test("Settings > IDA is the first Settings group: IDA settings, Agents, then each role (the same keys and addresses as ARGUS > Agents had)", () => {
    const ida = MENUS.settings.groups[0];
    assert.equal(ida.label, "IDA");
    const shown = ida.items.filter((i) => !i.merged);
    assert.deepEqual(shown.slice(0, 2).map((i) => i.route), [IDA_PERMISSIONS_ROUTE, IDA_AGENTS_ROUTE]);
    assert.ok(shown.slice(2).every((i) => /^\/app\/services\/argus_agent_(arion|spark|oliver|argus)\?role=/.test(i.route)));
    // Every agent page key is a Settings key, so a role page opens in Settings with IDA open.
    for (const k of ["argus_agents", "argus_agent_arion", "argus_agent_spark", "argus_agent_oliver", "argus_agent_stella", "argus_agent_argus"]) {
      assert.ok(ida.items.some((i) => i.key === k), k);
    }
  });
});

describe("1b. the open row and the open group (one address, two Settings groups)", () => {
  test("IDA settings is the open row on every tab but Agents; ARGUS settings steps back while either is open", async () => {
    const { navRowActive, plainRowShadowed } = await import("../src/lib/agentNav.ts");
    const P = "/app/services/argus_settings";
    for (const q of ["?view=ida", "?view=ida&tab=do", "?view=ida&tab=about", "?view=ida&tab=usage", "?view=ida&tab=log"]) {
      assert.equal(navRowActive(IDA_PERMISSIONS_ROUTE, P, q), true, q);
      assert.equal(navRowActive(IDA_AGENTS_ROUTE, P, q), false, q);
    }
    assert.equal(navRowActive(IDA_AGENTS_ROUTE, P, "?view=ida&tab=agents"), true);
    assert.equal(navRowActive(IDA_PERMISSIONS_ROUTE, P, "?view=ida&tab=agents"), false);
    const routes = [IDA_PERMISSIONS_ROUTE, IDA_AGENTS_ROUTE, P];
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
      "read", "draft", "helpers.turn_on", "website.edit", "send.campaign", "send.inquiry_reply", "send.proposal", "send.invoice", "send.invoice_reminder", "internal.bank_lines",
    ]);
    assert.equal(registryLines().find((l) => l.kind === "money.refund").live, false);
    assert.equal(registryLines().find((l) => l.kind === "stella.bills_pay").guard, "bank");
  });
  test("the server's rule fills the line; the server can make a line Coming but never make a Coming line live", () => {
    const blocks = idaBlocks([
      rule("send.invoice", { mode: "always", limit: { maxAmountCents: 250000 }, default: false, setBy: "o@x.com", product: "oliver", area: "Invoices and payments", live: true }),
      rule("send.campaign", { live: false }),
      rule("arion.social_post", { live: true }),
    ]);
    const line = (k) => blocks.flatMap((b) => b.areas.flatMap((a) => a.lines)).find((l) => l.kind === k);
    assert.equal(line("send.invoice").rule.mode, "always");
    assert.equal(line("send.invoice").live, true);
    assert.equal(line("send.campaign").live, false, "the server says not yet: Coming");
    assert.equal(line("arion.social_post").live, false, "the Portal's copy says Coming: no switch");
    assert.equal(line("read").live, true, "a live line the server did not send still shows, at its default");
    const oliver = blocks.find((b) => b.product === "oliver");
    // send.invoice (set) and payment reminders (the mockup's default Always) are on Always.
    assert.equal(blockWords(oliver), "3 things IDA can do, 2 on Always, 4 coming");
    assert.equal(blockWords(blocks.find((b) => b.product === "stella")), "1 thing IDA can do, 1 on Always, 4 coming", "bank lines: Always by default");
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
    assert.match(read("src/pages/ida/IdaPermissionsView.tsx"), /disabled=\{readOnly \|\| saving \|\| \(m === "always" && !!line\.guard\)\}/);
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
  const lumen = ["is-lumen", "ic-lumen", "LUMEN-API"].map((d) => path.resolve(ROOT, "..", d, "src", "services", "argus", "doer", "registry.js")).find((f) => existsSync(f));
  const reg = lumen ? createRequire(import.meta.url)(lumen) : null;
  const skip = reg ? false : "no LUMEN worktree with the registry beside this one";
  test("the same products, areas, kinds, live lines, defaults and guards, in the same order", { skip }, () => {
    const theirs = reg.allActions().map((a) => [a.product, a.area, a.kind, a.live !== false, a.default, a.guard || null]);
    const ours = registryLines().map((l) => [l.product, l.area, l.kind, l.live, l.default, l.guard || null]);
    assert.deepEqual(ours, theirs);
  });
});

describe("4. the moves", () => {
  test("the rail: ARGUS is Automations, FORGE is Custom Software, both from one constant each", () => {
    assert.equal(ARGUS_RAIL_LABEL, "Automations");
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
    assert.ok(forgeKeys.every((k) => k.startsWith("forge_hestia_")), forgeKeys.join(","));
    // The keys and addresses stay; the rail stays on ARGUS on those pages.
    for (const k of ["forge_integrations", "flow_custom_steps", "argus_settings", "argus_agents"]) assert.ok(SERVICE_CATALOG.some((s) => s.key === k), k);
    assert.match(read("src/components/AppShell.tsx"), /const PLATFORM_PAGE_PRODUCT: Record<string, ProductKey> = \{ flow_custom_steps: "argus", forge_integrations: "argus" \};/);
    // The Integrations page is a real page now, not the placeholder.
    assert.match(read("src/pages/ServiceRouter.tsx"), /if \(service\.key === 'forge_integrations'\) \{[\s\S]{0,200}<ArgusConnectionsPage \/>/);
  });
  test("the Agents tab lists every platform agent, FORGE and ARGUS included, with what each does", () => {
    assert.deepEqual(IDA_AGENTS, ["arion", "spark", "oliver", "stella", "forge", "argus"]);
    assert.match(IDA_AGENT_LINE.forge, /custom software built for your business, like HESTIA/);
    assert.match(IDA_AGENT_LINE.argus, /workflows, webhooks, health and security, and your outside apps/);
    assert.match(IDA_AGENT_LINE.arion, /Social Hub/, "Social Studio is Social Hub (Brandon, 11 Nov 2026)");
    assert.match(AGENTS_TAB_INTRO, /Moved here from ARGUS > Agents/);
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
      PERMISSIONS_PAGE_INTRO, AGENTS_TAB_INTRO, IDA_PLAN_WORDS.basic, IDA_PLAN_WORDS.advanced, IDA_TALKS_WORDS, IDA_VOICE_WORDS, IDA_SEES_WORDS,
      USAGE_FREE_WORDS, USAGE_FULL_RULE, HISTORY_EMPTY_WORDS, OWNER_ALWAYS_NOTE, ...Object.values(IDA_AGENT_LINE),
      ...registryLines().flatMap((l) => [l.label, l.area, l.note || "", l.limitLabel || ""]), ...IDA_TABS.map((t) => t.label),
    ];
    for (const w of words) {
      assert.doesNotMatch(w, /—/, w);
      assert.doesNotMatch(w, /\btenant|\bcredits\b/i, w);
      assert.doesNotMatch(w, /\b(colour|organis|behaviour|cancell)/i, w);
    }
  });
});
