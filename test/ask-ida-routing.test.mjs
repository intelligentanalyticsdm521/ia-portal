// test/ask-ida-routing.test.mjs - Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html,
// Brandon 11 Nov 2026: "Approved"): where IDA sent each part of a request, the chat's three sizes,
// and a product the business does not have. The screens are rendered and clicked in
// test/argus-do-render.test.mjs (describe I) and test/argus-runs-it-chats.test.mjs (B to E).
//
//   A  routesOfTurn: a look-up says "IDA asked"; work says "IDA sent this to", per product,
//      with its status, the line opening the item in its product
//   B  chatRouting / keptChatRouting: the "Where this went" column, a later word winning
//   C  missingProductFor / notOwnedMessage: only when EVERY product named is one the business lacks
//   D  the sizes and the words (askIda.ts), the twin of LUMEN's tool products
//   E  where the screens are wired (the panel docks in the page's row; the rail entry; brand tokens)
//
// MUTATION GUARDS (each test names the break it catches): M1 an answered card stays "waiting";
// M2 a look-up reads as work; M3 one locked product blocks a request that also needs one the
// business has; M4 the panel is drawn over the page instead of in its row.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ROUTED_PRODUCTS, PRODUCT_NAMES, TOOL_PRODUCT, STATUS_WORDS, productOfHref, productOfTool, routesOfTurn, routeHeading,
  askedProducts, chatRouting, keptChatRouting, productsForAsk, missingProductFor, notOwnedMessage,
} from "../src/lib/idaRouting.ts";
import {
  ASK_IDA_TITLE, ASK_IDA_ROUTE, PANEL_LISTS, createChatSizeStore, isChatPage, notePage, pageBeforeChat, shortWhen,
  IDA_BASIC, IDA_ADVANCED,
} from "../src/lib/askIda.ts";
import { planPagePath } from "../src/lib/productAccess.ts";
import { sisterFile, LUMEN } from "./helpers/sisterRepo.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const perm = (id, tool, kind, title, href = null) => ({ type: "permission", request: { id, kind, tool, title, bullets: [], previews: href ? [{ label: "See it", href }] : [], usageText: "", undoText: "", alwaysLabel: null, limit: null } });

describe("A. one turn: where IDA sent it", () => {
  test("a look-up only: IDA asked OLIVER (M2: a look-up never reads as work)", () => {
    const hops = routesOfTurn([{ type: "text", text: "3 are past due." }, { type: "link", label: "Open Invoices", href: "/app/services/oliver_invoices" }]);
    assert.deepEqual(hops, [{ product: "oliver", what: "Open Invoices", status: "done", href: "/app/services/oliver_invoices", lookup: true }]);
    assert.equal(routeHeading(hops), "asked");
    assert.deepEqual(askedProducts(hops), ["oliver"]);
    // M2: the same turn with work in it is "sent", and the look-up line folds into the work.
    const mixed = routesOfTurn([{ type: "link", label: "Open Invoices", href: "/app/services/oliver_invoices" }, perm("r1", "send_invoice_reminders", "send.invoice_reminder", "Send 3 reminders")]);
    assert.equal(routeHeading(mixed), "sent");
  });
  test("work: one line per product and item, in its product, Waiting for your OK until answered (M1)", () => {
    const parts = [perm("r1", "draft_campaign", "draft", "Email to last year's snow customers", "/app/services/spark_campaigns?campaign=7"), perm("r2", "add_website_page", "draft", "Post: Now booking snow routes")];
    const waiting = routesOfTurn(parts);
    assert.deepEqual(waiting.map((h) => [h.product, h.status, h.href]), [["spark", "waiting", "/app/services/spark_campaigns?campaign=7"], ["arion", "waiting", null]]);
    assert.equal(STATUS_WORDS.waiting, "Waiting for your OK");
    // M1: an answer moves the line on.
    assert.deepEqual(routesOfTurn(parts, { r1: { choice: "allow_once" }, r2: { choice: "no" } }).map((h) => h.status), ["allowed", "declined"]);
    assert.deepEqual(routesOfTurn(parts, { r1: { choice: "allow_once", sending: true } }).map((h) => h.status), ["waiting", "waiting"], "still sending: still waiting");
  });
  test("an unknown tool falls back to its kind; a kind with no product and no link is not a route", () => {
    assert.equal(productOfTool("campaign.schedule", "send.campaign"), "spark");
    assert.equal(productOfTool("something_new", "money.refund"), "oliver");
    assert.equal(productOfTool("x", "read"), null);
    assert.deepEqual(routesOfTurn([perm("r", "x", "read", "Look")]), []);
  });
  test("done: the step and its done card are one line, Done or Not done, opening the work", () => {
    const hops = routesOfTurn([
      { type: "steps", items: [{ label: "Send 3 reminders", state: "done" }, { label: "Sort bank lines", state: "failed" }] },
      { type: "done", summary: "3 reminders sent.", links: [{ label: "Open Invoices", href: "/app/services/oliver_invoices" }], undo: null, ok: true },
      { type: "done", summary: "Could not sort.", links: [{ label: "Open Inbox", href: "/app/services/stella_ledger_inbox" }], undo: null, ok: false },
    ]);
    assert.deepEqual(hops.map((h) => [h.product, h.what, h.status, h.href]), [
      ["oliver", "Send 3 reminders", "done", "/app/services/oliver_invoices"],
      ["stella", "Sort bank lines", "failed", "/app/services/stella_ledger_inbox"],
    ]);
  });
  test("a playbook card (the proposal job) is OLIVER's, one line per job", () => {
    const card = (id) => ({ type: "card", card: { id, job: "Proposal", kind: "draft", lead: "", options: [], picked: null, fields: [], items: [], lines: [], totals: [], suggestion: null, quote: null, theme: null, note: null, problem: null, usage: null, open: { label: "Open", href: "/app/services/oliver_quotes" }, map: null, words: {} } });
    assert.deepEqual(routesOfTurn([card("j.1"), card("j.2")]).map((h) => [h.product, h.what, h.status]), [["oliver", "Proposal", "waiting"]]);
    assert.equal(routesOfTurn([card("j.1")], {}, { "j.1": { words: "x" } })[0].status, "allowed");
  });
  test("a page's key names its product; anything else names none", () => {
    assert.equal(productOfHref("/app/services/arion_website_pages"), "arion");
    assert.equal(productOfHref("/app/services/my_brand_calendar"), "arion");
    assert.equal(productOfHref("/app/services/argus_agents"), "argus");
    assert.equal(productOfHref("/app/oliver/templates"), "oliver");
    assert.equal(productOfHref("https://example.com/x"), null);
    assert.equal(productOfHref("/app/overview"), null);
  });
});

describe("B. the chat: Where this went", () => {
  test("every product the chat reached, in order, a later word on the same item winning", () => {
    const entries = [
      { from: "you", text: "Snow season starts Dec 1." },
      { from: "argus", parts: [perm("r1", "draft_campaign", "draft", "Email draft"), perm("r2", "add_website_page", "draft", "Social post draft"), { type: "link", label: "Snow income", href: "/app/services/stella_reports" }] },
      { from: "help" },
      { from: "argus", parts: [{ type: "steps", items: [{ label: "Email draft", state: "done" }] }, { type: "done", summary: "Scheduled.", links: [{ label: "Open it", href: "/app/services/spark_campaigns" }], undo: null, ok: true }] },
    ];
    const r = chatRouting(entries, { r2: { choice: "allow_once" } });
    assert.equal(r.idaLine, "Read the request: 3 things to do");
    assert.deepEqual(r.hops.map((h) => [h.product, h.what, h.status]), [["spark", "Email draft", "done"], ["arion", "Social post draft", "allowed"], ["stella", "Snow income", "done"]]);
    assert.equal(r.hops[0].href, "/app/services/spark_campaigns", "the done card's link opens it");
    assert.equal(chatRouting([{ from: "you", text: "hi" }]), null, "nothing reached a product yet");
  });
  test("a chat kept in the document: the agent that answered and the work it proposed", () => {
    const r = keptChatRouting([
      { from: "you", text: "Write a post" },
      { from: "argus", text: "Draft:", by: "ARION, Social Media", action: { words: "Save to Social Content", state: "asking" } },
      { from: "argus", text: "Here.", links: [{ label: "Campaigns", to: "/app/services/spark_campaigns" }] },
    ]);
    assert.deepEqual(r.hops.map((h) => [h.product, h.what, h.status, h.lookup]), [["arion", "Save to Social Content", "waiting", false], ["spark", "Campaigns", "done", true]]);
    assert.equal(keptChatRouting([{ from: "argus", text: "Free help." }]), null);
  });
});

describe("C. a product the business does not have: a plain answer and its plans, nothing bought", () => {
  test("the words name the products, in the mockup's table", () => {
    assert.deepEqual(productsForAsk("Chase my late invoices"), ["oliver"]);
    assert.deepEqual(productsForAsk("Make a proposal for Billy Joe"), ["oliver"]);
    assert.deepEqual(productsForAsk("Write this month's posts"), ["arion"]);
    assert.deepEqual(productsForAsk("Email my leads a campaign"), ["spark"]);
    assert.deepEqual(productsForAsk("What's in my bank inbox"), ["stella"]);
    assert.deepEqual(productsForAsk("Remind me every Friday who hasn't answered"), ["argus"]);
    assert.deepEqual(productsForAsk("What are my projected sales next quarter?"), []);
  });
  test("only when EVERY product named is not the business's (M3); unknown (null) goes ahead", () => {
    const lacks = (set) => (p) => (set.includes(p) ? true : false);
    assert.equal(missingProductFor("Chase my late invoices", lacks(["oliver"])), "oliver");
    assert.equal(missingProductFor("Chase my late invoices", lacks([])), null);
    assert.equal(missingProductFor("Chase my late invoices", () => null), null, "no one knows yet: go ahead");
    // M3: a request that also needs a product the business has goes ahead (IDA does the part it can).
    assert.equal(missingProductFor("Email my leads about the invoices", lacks(["oliver"])), null);
    assert.equal(missingProductFor("Email my leads about the invoices", lacks(["oliver", "spark"])), "oliver", "the first in the table's order");
    assert.equal(missingProductFor("How are we doing?", lacks(ROUTED_PRODUCTS)), null);
  });
  test("the answer says it plainly and links to that product's plans; it never offers to buy in the chat", () => {
    const m = notOwnedMessage("oliver", planPagePath("oliver"));
    assert.equal(m.cta.to, "/app/services/oliver_usage");
    assert.equal(m.cta.label, "See OLIVER's plans");
    assert.match(m.text, /your business doesn't have OLIVER yet, so IDA can't do it for you\./);
    assert.match(m.text, /Nothing was used or charged\.$/);
    assert.doesNotMatch(m.text, /\b(buy|add it now|subscribe|upgrade now|credits?|tenant)\b/i);
    assert.equal(notOwnedMessage("stella", planPagePath("stella")).cta.to, "/app/settings/plan-pricing");
  });
});

describe("D. the sizes and the words", () => {
  test("one size for the page load: closed, small (A) or panel (B); the full page is a page", () => {
    const s = createChatSizeStore();
    let n = 0;
    s.subscribe(() => { n += 1; });
    assert.equal(s.get(), "closed");
    s.set("small"); s.set("small"); s.set("panel"); s.set("closed");
    assert.equal(n, 3, "a change tells its readers once");
    assert.equal(isChatPage(ASK_IDA_ROUTE), true);
    assert.equal(isChatPage(`${ASK_IDA_ROUTE}/`), true);
    assert.equal(isChatPage("/app/services/argus_agents"), false);
    notePage("/app/services/oliver_quotes?x=1");
    notePage(`${ASK_IDA_ROUTE}?view=chats`);
    assert.equal(pageBeforeChat(), "/app/services/oliver_quotes?x=1", "Panel goes back to the page you came from");
  });
  test("the mockup's words", () => {
    assert.equal(ASK_IDA_TITLE, "Ask IDA");
    // v2 (16 Nov 2026): "This chat" reads Recent (question 8); Needs you is new (question 3).
    assert.deepEqual(PANEL_LISTS.map((l) => l.label), ["Recent", "Chats", "Projects", "Needs you"]);
    assert.deepEqual([IDA_BASIC, IDA_ADVANCED], ["IDA Basic", "IDA Advanced"]);
    const now = new Date(2026, 10, 11, 12, 0);
    assert.deepEqual([
      shortWhen(new Date(2026, 10, 11, 11, 59, 30).toISOString(), now),
      shortWhen(new Date(2026, 10, 11, 8, 0).toISOString(), now),
      shortWhen(new Date(2026, 10, 9, 8, 0).toISOString(), now),
      shortWhen(new Date(2026, 10, 1, 8, 0).toISOString(), now),
    ], ["now", "today", "Mon", "Nov 1"]);
    assert.deepEqual(Object.values(PRODUCT_NAMES), ["ARION", "SPARK", "OLIVER", "STELLA", "ARGUS", "FORGE"]);
  });
  test("TOOL_PRODUCT is LUMEN's tool list, product for product (the twin, when a LUMEN checkout is beside this one)", (t) => {
    // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the LUMEN named like this repo (int-portal > int-lumen) is looked for first, so a review tree meets its own LUMEN.
    // 27 Nov 2026 (D-TESTS-RED-ON-MAIN-1127): the generic LUMEN-API tree here was 1,048 commits behind, so 'website_posts is a LUMEN tool' failed on a stale copy; test/helpers/sisterRepo.mjs now reads LUMEN's origin/main when no sister named like this repo exists.
    const lumen = sisterFile(ROOT, LUMEN, ["LUMEN-API", "ic-lumen"], "src/services/argus/doer/tools.js");
    if (!lumen) { t.skip("no LUMEN checkout beside this one"); return; }
    const social = sisterFile(ROOT, LUMEN, ["LUMEN-API", "ic-lumen"], "src/services/argus/doer/socialTools.js");
    // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): plan_content_month is defined in doer/socialTools.js (not tools.js), so the twin reads both files.
    // 9 Dec 2026 (IDA jobs + weather): plan_job_moves, jobs_weather and move_jobs are defined in doer/jobTools.js.
    const jobs = sisterFile(ROOT, LUMEN, ["LUMEN-API", "ic-lumen"], "src/services/argus/doer/jobTools.js");
    const src = [lumen, social, jobs].filter((f) => f && existsSync(f)).map((f) => readFileSync(f, "utf8")).join("\n");
    const theirs = {};
    let name = null;
    for (const line of src.split(/\r?\n/)) {
      const def = /^ {2}([a-z_]+): \{/.exec(line) || /^const ACTION_TOOLS = \{\s+([a-z_]+): \{/.exec(line);
      if (def) name = def[1];
      const p = /product: ("([a-z]+)"|null)/.exec(line);
      if (p && name) { theirs[name] = p[2] || null; name = null; }
    }
    for (const [tool, product] of Object.entries(theirs)) {
      if (product) assert.equal(TOOL_PRODUCT[tool], product, `${tool} is ${product}'s`);
    }
    assert.equal(TOOL_PRODUCT.turn_on_helper, "argus", "a helper is an automation: ARGUS");
    for (const tool of Object.keys(TOOL_PRODUCT)) assert.ok(tool in theirs, `${tool} is a LUMEN tool`);
  });
});

describe("E. where the screens are wired", () => {
  test("the chat is drawn in the page's row, after <main>, so the docked panel narrows the page (M4)", () => {
    const shell = read("src/components/AppShell.tsx");
    const main = shell.indexOf("</main>");
    const chat = shell.indexOf("<ArgusChatbot />");
    assert.ok(main > 0 && chat > main && chat < shell.indexOf("{isPhoneNav && ("), "in the row, after the page");
    assert.equal((shell.match(/<ArgusChatbot \/>/g) || []).length, 1);
    const panel = read("src/components/argus/AskArgusPanel.tsx");
    // M4: docked is in the row (relative, its own width), never fixed over the page.
    // v2: the bigger panel is 460 wide (PANEL_WIDTH), still in the row.
    assert.match(panel, /: docked\n\s*\? "relative z-\[45\] flex h-full flex-none flex-col/);
    assert.match(panel, /\? \{ width: PANEL_WIDTH, display: open \? undefined : "none" \}/);
    assert.match(panel, /const frame = isPhone\n\s*\? "fixed inset-0 z-\[9000\]/, "a phone: the whole screen");
  });
  test("the bubble keeps its corner, steps aside for modals and builders, and never shows on the chat page", () => {
    const bot = read("src/components/argus/ArgusChatbot.tsx");
    assert.match(bot, /className="fixed bottom-\[calc\(1\.25rem\+var\(--iadm-tabbar-h,0px\)\)\] right-5 z-\[9000\]/);
    assert.match(bot, /&& !modalOpen && !onChatPage;/);
    assert.match(bot, /if \(builderOpen\) return null;/);
    // Render check 11 Nov 2026: the full page's Panel set the size before the bubble was ever opened and
    // nothing showed. The chat is mounted once a size is set, wherever it was set.
    assert.match(bot, /\{\(opened \|\| size !== "closed"\) && !onChatPage && \(/);
  });
  test("the rail: Ask IDA first, open to every business, its own page with no sub-menu", () => {
    const rail = read("src/components/IconRail.tsx");
    assert.ok(rail.indexOf('{ key: "ida", label: "Ask IDA"') < rail.indexOf('{ key: "overview", label: "Home"'));
    assert.match(rail, /if \(p\.key === "ida" \|\| p\.key === "overview" \|\| p\.key === "consulting"\) return \{ \.\.\.p, enabled: true \};/);
    assert.match(read("src/components/SubNav.tsx"), /\n {2}ida: null,/);
    assert.match(read("src/components/AppShell.tsx"), /if \(keyMatch && keyMatch\[1\] === ASK_IDA_KEY\) return "ida";/);
  });
  test("IDA is its own brand on every address (Brandon, walk 11 Nov 2026): Midnight / Ultraviolet / Aqua and the HD IDA node, never IA orange or a plain dot", () => {
    const parts = read("src/components/ida/IdaParts.tsx");
    assert.match(parts, /export const IDA_DARK = "#0F1630";/);
    assert.match(parts, /export const IDA_ACCENT = "#8B3DFF";/);
    assert.match(parts, /export const IDA_GLOW = "#22C3D6";/);
    assert.doesNotMatch(parts, /PLATFORM_ACCENT|PLATFORM_BLUE|brandColor\(/, "IDA's colors never follow the address's brand");
    const orb = parts.slice(parts.indexOf("export function IdaOrb"), parts.indexOf("export interface HeadButton"));
    assert.match(orb, /<img[\s\S]*src=\{IDA_NODE_SRC\}/, "the orb is the HD node image");
    assert.doesNotMatch(orb, /radial-gradient/, "never the old plain gradient dot");
    assert.ok(existsSync(new URL("../public/ida-node.png", import.meta.url)), "the HD node ships with the Portal");
    for (const f of ["src/components/argus/AskArgusPanel.tsx", "src/components/argus/ArgusChatbot.tsx", "src/pages/argus/AskArgusPage.tsx", "src/components/argus/do/ArgusDoChat.tsx", "src/components/argus/do/ArgusDoParts.tsx"]) {
      assert.doesNotMatch(read(f), /#8B3DFF|#0F1630|#22C3D6|PLATFORM_ACCENT/i, `${f}: IDA's colors come from IdaParts only`);
    }
  });
});

test("Panel: a prominent line between the lists and the chat, and between Projects and Recent chats (Brandon, walk 11 Nov 2026, step 1.3)", () => {
  const panel = readFileSync(new URL("../src/components/argus/AskArgusPanel.tsx", import.meta.url), "utf8");
  // v2: four lists (Recent, Chats, Projects, Needs you), every one in LISTS_BOX, which ends in the strong line.
  const lists = panel.match(/data-ida-lists="(recent|chats|projects|needs)"/g) || [];
  assert.equal(lists.length, 4);
  assert.match(panel, /const LISTS_BOX = "flex flex-col gap-1 border-b-2 bg-slate-100 /);
  assert.equal((panel.match(/style=\{LISTS_EDGE\} data-ida-lists=/g) || []).length, 4, "all four lists end in the strong line");
  assert.match(panel, /const LISTS_EDGE = \{ borderBottomColor: `\$\{IDA_DARK\}99` \}/);
  assert.doesNotMatch(panel, /border-b border-slate-200 bg-slate-50 px-3 py-2\.5" data-ida-lists=/, "never the old faint line");
  assert.match(panel, /data-ida-lists-divider/, "Projects and Recent chats are divided");
});
