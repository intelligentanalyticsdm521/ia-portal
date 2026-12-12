// test/base-structure-1128.test.mjs — Wave 2 of the design decisions of 28 Nov
// 2026 (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, BASE-1 to BASE-9,
// BASE-16, BASE-17): one page header, one loading and error state, one empty
// card, one button, one table with sort and phone cards, one filter bar, one
// pager, one bulk bar, one number tile. SPARK Campaigns moves onto them.
//
// Brandon, 28 Nov 2026: "OLIVER invoices and STELLA ledger should feel the same
// and that design should also still feel the same as email campaigns."
//
// GATE D (WORK_PROCESS section 9): Campaigns keeps every feature it had. The
// feature list below was written from the page's code BEFORE the move
// (review/1117 at 13497fea); each row is checked against the page after it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

import { pageRangeLabel, pageSlice, lastPage } from "../src/lib/paging.ts";
import {
  CAMPAIGN_STATUS_PILLS, CAMPAIGN_CHANNEL_PILLS, CAMPAIGN_PAGE_SIZE, LIFECYCLE_ORDER,
  campaignStatusCounts, campaignMatchesSearch, filterCampaigns, lastSentSortValue, noCampaignsTitle,
} from "../src/lib/campaignListView.ts";
import { invoicePageLabel } from "../src/lib/invoiceList.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");

const PAGE = "src/pages/spark/SparkCampaignsPage.tsx";
const UI = "src/components/oliver/ui";

// ── BASE-6: one paging pattern ──────────────────────────────────────────────
test("BASE-6: the page label is OLIVER Invoices' own, and a list in memory is cut the same way", () => {
  for (const [page, total] of [[1, 26], [2, 26], [3, 112], [1, 25], [1, 0]]) {
    assert.equal(pageRangeLabel(page, total, 25), invoicePageLabel(page, total, 25), `page ${page} of ${total}`);
  }
  assert.equal(pageRangeLabel(2, 40, 25), "26-40 of 40");
  assert.equal(pageRangeLabel(1, 25, 25), null, "one page: no pager");
  const rows = Array.from({ length: 52 }, (_, i) => i);
  assert.deepEqual(pageSlice(rows, 1, 25), rows.slice(0, 25));
  assert.deepEqual(pageSlice(rows, 3, 25), [50, 51]);
  assert.deepEqual(pageSlice(rows, 9, 25), [50, 51], "a page past the end shows the last page");
  assert.equal(lastPage(0, 25), 1);
  const pager = read(`${UI}/Pager.tsx`);
  for (const w of [">Previous<", ">Next<", 'className="flex items-center justify-end gap-2 mt-3"', 'variant="secondary"']) assert.ok(pager.includes(w), w);
});

// ── BASE-5 and BASE-7 on Campaigns ──────────────────────────────────────────
const row = (name, life, subject = null, lastSentAt = null) => ({ name, life, subject, nums: { sent: 0, opened: 0, clicked: 0, tracked: null, lastSentAt } });

test("BASE-5: status pills All, Draft, Ready, Archived with counts; search matches name or subject; Email / SMS stays first", () => {
  assert.deepEqual(CAMPAIGN_STATUS_PILLS.map((p) => p.label), ["All", "Draft", "Ready", "Sent", "Archived"]);
  assert.deepEqual(CAMPAIGN_CHANNEL_PILLS.map((p) => p.label), ["Email", "SMS"]);
  const rows = [row("Spring tune-up", "ready", "Book your spring visit"), row("Fall promo", "draft"), row("Old one", "archived"), row("Welcome back", "ready")];
  assert.deepEqual(campaignStatusCounts(rows), { all: 4, draft: 1, ready: 2, sent: 0, archived: 1 });
  assert.equal(campaignMatchesSearch(rows[0], "SPRING VISIT".split(" ")[1]), true, "subject, any case");
  assert.equal(campaignMatchesSearch(rows[0], "  "), true, "blank search keeps everything");
  assert.deepEqual(filterCampaigns(rows, "ready", "").map((r) => r.name), ["Spring tune-up", "Welcome back"]);
  assert.deepEqual(filterCampaigns(rows, "all", "promo").map((r) => r.name), ["Fall promo"]);
  assert.deepEqual(filterCampaigns(rows, "draft", "spring"), [], "both have to match");
  assert.equal(noCampaignsTitle("email"), "No email campaigns yet");
  assert.equal(noCampaignsTitle("sms"), "No SMS campaigns yet");
});

test("BASE-7: Campaigns sorts by Name, Status and Last sent; the whole list is sorted before a page is cut", () => {
  assert.ok(LIFECYCLE_ORDER.draft < LIFECYCLE_ORDER.ready && LIFECYCLE_ORDER.ready < LIFECYCLE_ORDER.archived);
  assert.equal(lastSentSortValue({ lastSentAt: null }), null, "never sent sorts last");
  assert.equal(lastSentSortValue({ lastSentAt: "2026-10-22T10:00:00Z" }), Date.parse("2026-10-22T10:00:00Z"));
  const page = strip(read(PAGE));
  for (const k of ['key: "name", header: "Name", sortable: true', 'key: "status", header: "Status", sortable: true', 'key: "lastSent", header: "Last sent", sortable: true']) {
    assert.ok(page.includes(k), k);
  }
  // 8 Dec 2026 (SPARK round 4): the sort the page holds, or Last sent newest first on the Sent pill until a header is clicked.
  assert.ok(page.includes('const effectiveSort: SortState = sort ?? (status === "sent" ? { key: "lastSent", direction: "desc" } : null);'), "Sent opens newest first");
  assert.ok(page.includes("const sortedRows = pinFirst(sortRows(shownRows, columns, effectiveSort),"), "the page sorts every matching campaign");
  assert.ok(page.indexOf("sortRows(shownRows, columns, effectiveSort)") < page.indexOf("pageSlice(sortedRows, page, perPage)"), "sort, then cut the page");
  assert.match(page, /sort=\{effectiveSort\}\s*onSortChange=\{setSort\}/, "the table draws the arrows the page holds, Last sent newest first on the Sent pill too (Codex r2, 9 Dec)");
  assert.equal(CAMPAIGN_PAGE_SIZE, 25);
  const dt = read(`${UI}/DataTable.tsx`);
  assert.match(dt, /const sortedRows = useMemo\(\(\) => \(held \? rows : sortRows\(rows, columns, sort\)\)/, "a held sort leaves the rows as given");
  assert.match(dt, /\{\.\.\.rowAttrs\?\.\(row\)\}\s*key=\{id\}\s*data-card-row/, "row hooks reach the phone card");
  assert.match(dt, /<tr\s*\{\.\.\.rowAttrs\?\.\(row\)\}/, "and the table row");
});

// ── BASE-1: one header; OLIVER and STELLA look exactly as before ────────────
test("BASE-1: one PageHeader with a product; OLIVER's and STELLA's looks are what they drew before 28 Nov", () => {
  const h = read(`${UI}/PageHeader.tsx`);
  // OLIVER (Invoices) before: eyebrow 14 / 600 / #0B1C24, border rgba(45,156,219,0.12), gap 12, title block 1 1 240px.
  assert.match(h, /oliver: \{\s*eyebrow: "OLIVER", eyebrowColor: "#0B1C24", eyebrowSize: 14, eyebrowWeight: 600,\s*border: "rgba\(45,156,219,0\.12\)", gap: 12, titleFlex: "1 1 240px", compactOnPhone: false,/);
  // STELLA (Ledger) before: eyebrow 12 / 700 / Raspberry / 0.4, Petal border, gap 10, 12px 14px on a phone.
  assert.match(h, /stella: \{\s*eyebrow: "STELLA", eyebrowColor: "#C2367F", eyebrowSize: 12, eyebrowWeight: 700, eyebrowSpacing: 0\.4,\s*border: "#FCE8F2", gap: 10, compactOnPhone: true, actionsAlign: "center",/);
  assert.match(h, /spark: \{\s*eyebrow: "SPARK", eyebrowColor: PRODUCT_COLORS\.spark/, "SPARK's eyebrow is SPARK's colour");
  assert.match(h, /fontSize: 18, fontWeight: 700, color: "#0B1C24", marginTop: 2/, "18 px title");
  assert.match(h, /fontSize: 11, color: "#5A7A8A", marginTop: 2/, "11 px subtitle");
  assert.match(h, /padding: compact \? "12px 14px" : "14px 18px", marginBottom: compact \? 12 : 16/);
  // Found on the 28 Nov click-through: with the meters beside the buttons, SPARK's five
  // meters filled the right-hand side and + New campaign dropped to its own row on the left.
  assert.ok(h.indexOf("{meta && <div data-page-meta") < h.indexOf("{actions && ("), "the meters sit under the subtitle; the actions keep the right");
  assert.ok(!/\{meta\}\s*\{actions\}/.test(h), "never in the actions row");
  const stella = strip(read("src/pages/stella/StellaShell.tsx"));
  assert.match(stella, /<PageHeader\s*product="stella"\s*eyebrow=\{eyebrow\}/, "StellaShell draws it");
  assert.ok(stella.includes('actionsClassName="stella-no-print"'), "the controls still stay off a printed P&L");
  assert.ok(stella.includes("{showRecord && <RecordSplitButton onRecorded={onRecorded} />}"), "+ Record stays last in the header");
  const shell = strip(read("src/components/spark/SparkPageShell.tsx"));
  assert.match(shell, /<PageHeader\s*product="spark"/, "SparkPageShell's base frame draws it");
  assert.match(shell, /meta=\{isTierGateError\(error\) \? undefined : <UsageChip \/>\}/, "the usage meters stay in the header");
  assert.match(read("src/pages/oliver/OliverInvoicesPage.tsx"), /<PageHeader\s*title="Invoices"/, "Invoices still draws PageHeader with no product (OLIVER)");
});

// ── BASE-8: one loading, one error ──────────────────────────────────────────
test("BASE-8: one loading state (Still loading + Reload after 8 seconds) and one error box (what failed + Reload page), drawn by all three shells", () => {
  const st = read(`${UI}/PageState.tsx`);
  assert.match(st, /export const STALL_AFTER_MS = 8000;/);
  for (const w of ["Loading…", "Still loading…", ">Reload<", 'title = "Something went wrong loading this page."', ">Reload page<"]) assert.ok(st.includes(w), w);
  const oliver = strip(read("src/components/OliverPageWrapper.tsx"));
  assert.ok(oliver.includes("<PageError error={error} />") && oliver.includes("<PageLoading />"), "OLIVER");
  assert.ok(!oliver.includes("Failed to load"), "the old OLIVER error card is gone");
  const stella = strip(read("src/pages/stella/StellaShell.tsx"));
  assert.ok(stella.includes("<PageError error={error} />") && stella.includes("<PageLoading />"), "STELLA");
  const spark = strip(read("src/components/spark/SparkPageShell.tsx"));
  assert.ok(spark.includes("<PageError error={error} />") && spark.includes("<PageLoading />"), "SPARK");
  assert.ok(!spark.includes("function LoadingWithTimeout"), "SPARK's own copy is gone (the shared one is that copy)");
  assert.ok(spark.includes('title="Something went wrong loading this part of the page." reload={false}'), "a page drawn inside another keeps its own words");
});

// ── BASE-3, BASE-9, BASE-16, BASE-17 ────────────────────────────────────────
test("BASE-3/9/16/17: one button (primary = platform colour), the empty card, the bulk bar in the page flow, the number tile", () => {
  assert.match(read(`${UI}/Button.tsx`), /primary:\s+\{ background: brandColor\("#0C4A60"\), color: "#fff" \}/);
  const page = strip(read(PAGE));
  assert.ok(!/bg-blue-600/.test(page), "no raw Tailwind blue on Campaigns");
  assert.match(page, /<Button variant="primary" data-tour="new-campaign"/);
  assert.match(page, /<EmptyState\s*title=\{noCampaignsTitle\(tab\)\}[\s\S]*?action=\{<Button variant="primary" onClick=\{newCampaign\}>\+ New campaign<\/Button>\}/);
  assert.match(page, /emptyMessage="No campaigns match these filters\."/, "a filter with no rows: one grey line");
  const bulk = read(`${UI}/BulkBar.tsx`);
  assert.ok(!/sticky/.test(strip(bulk)), "never sticky over the list");
  for (const w of ["<strong>{count}</strong> selected", ">Clear<", 'background: "#E8F4FB"']) assert.ok(bulk.includes(w), w);
  const tile = read(`${UI}/KPICard.tsx`);
  for (const w of ['className="stat-lbl"', 'className="stat-val"', 'className="stat-delta neu"', "stat-card number-tile"]) assert.ok(tile.includes(w), w);
  assert.match(read("src/styles/index.css"), /\.number-tile:not\(\.arion-page \.number-tile\) \{ background: #fff; border: 1px solid rgba\(45,156,219,0\.14\); border-top: 2px solid #2D9CDB;/, "the same tile outside .arion-page");
  const idx = read(`${UI}/index.ts`);
  for (const e of ["Pager", "BulkBar", "PageLoading", "PageError", "NumberRow", "FilterPills", "sortRows"]) assert.ok(idx.includes(e), `the kit exports ${e}`);
});

// ── GATE D: every feature SPARK Campaigns had on 28 Nov ─────────────────────
// Written from review/1117 (13497fea) before the move. [feature, proof in the page after the move]
const FEATURES = [
  ["Report links: Campaign results, Best send times, Bounces by domain", /<ReportBar product="spark"[\s\S]*?'spark_campaigns'[\s\S]*?'spark_send_times'[\s\S]*?'spark_bounce_domains'/],
  ["Email send capacity banner (60/75/90)", /<SparkUsageCapacityBanner metric="emails"/],
  ["AI hand-off batches bar (?batch=)", /<HandoffHomeBar home="email_campaign"/],
  ["Campaign performance chart: channel, date toggles, four metrics, View full report", /<EmbeddedReportChart[\s\S]*?fetcher=\{fetchPerf\}[\s\S]*?metrics=\{perfMetrics\}[\s\S]*?fullReportRoute="\/app\/services\/spark_ia_insights_trends\?area=campaign_performance"/],
  ["The chart follows Email / SMS", /campaigns\/perf\?days=\$\{days\}&channel=\$\{channel\}/],
  ["Email / SMS switch", /CAMPAIGN_CHANNEL_PILLS[\s\S]*?onChange=\{\(k\) => setTab\(k as "email" \| "sms"\)\}/],
  ["Templates opens the template library", /data-tour="campaign-templates"[\s\S]*?navigate\("\/app\/services\/spark_templates"\)/],
  ["+ New campaign opens the composer", /data-tour="new-campaign" onClick=\{newCampaign\}/],
  ["?new=1 opens New campaign once", /params\.get\("new"\) !== "1"/],
  ["?campaign=<id>&open=1 opens that campaign once", /const id = campaignToOpen\(params\);/],
  ["Every page of campaigns is read", /setCampaigns\(await loadAllCampaigns<Campaign>\(get\)\)/],
  ["A/B tests are read; B folds under A when the statuses match", /get<\{ data: AbTestRow\[\] \}>\("\/api\/v1\/ab-tests"\)[\s\S]*?if \(sa === sb\) foldedB\.add\(b\)/],
  ["System sends never list", /!isSystemCampaign\(c\)/],
  ["The A row of a folded test counts both halves", /rowNumbers\(c, !!t0 && foldedB\.has\(Number\(t0\.variant_b_campaign_id\)\)\)/],
  ["Name column: A/B badge, both subjects, winner metric, Results link", /data-tour="campaign-ab-badge"[\s\S]*?winner by \{t\.winner_metric === "click_rate" \? "clicks" : "opens"\}[\s\S]*?spark_ab_tests\?test=\$\{t\.id\}/],
  ["Name column: the B half that did not go out says so", /data-tour="campaign-ab-b-unsent"/],
  ["A campaign that went out is never Draft", /lifecycleOf\(\{ \.\.\.c, sent_count: nums\.sent \}\)/],
  ["Status column: Draft / Ready / Archived and the send-state note", /statusBadgeOf\(c, sendStateNote\(c\)\)[\s\S]*?data-tour="campaign-status"[\s\S]*?badge\.label/],
  ["Used by column (journeys)", /data-tour="campaign-in-journey"[\s\S]*?usedByText\(c\.journeys\)/],
  ["Sent to column", /data-tour="campaign-sent-count">\{nums\.sent\.toLocaleString\(\)\}/],
  ["Open rate column with the not-tracked hover", /data-tour="campaign-open-rate"[\s\S]*?carried no open or click tracking[\s\S]*?openedWords\(nums\)/],
  ["Click rate column", /data-tour="campaign-click-rate">\{clickedWords\(nums\)\}/],
  ["Last sent column", /nums\.lastSentAt \? new Date\(nums\.lastSentAt\)\.toLocaleDateString\(\) : "—"/],
  ["A draft opens the composer; Ready / Archived open the campaign window", /if \(c\.life === "draft"\) \{ setEditCampaignId\(c\.id\); setComposerOpen\(true\); \}\s*else setWindowId\(c\.id\);/],
  ["Row hover words", /"Open to edit \+ send" : "Open to see its sends, what went out and its revisions"/],
  ["The draft just made carries the Self Guided hook", /"data-tour": c\.status === "draft" && c\.id === justCreatedId \? "campaign-open" : undefined/],
  ["Composer: closing reloads; a new draft is remembered", /onCreated=\{\(id\) => \{[\s\S]*?setJustCreatedId\(id\);[\s\S]*?load\(\);/],
  ["Campaign window with Edit and status moves reloading the list", /<SparkCampaignWindow[\s\S]*?onEdit=\{\(id\) => \{ setWindowId\(null\); setEditCampaignId\(id\); setComposerOpen\(true\); \}\}[\s\S]*?onChanged=\{load\}/],
  ["Error and the plan card come from the shell; Loading is the list's own line so the chart starts at once (7 Dec 2026)", /error=\{error\}\s*loading=\{false\}/],
  ["Empty channel: a card with + New campaign", /channelRows\.length === 0 \? \(\s*<EmptyState/],
];

test("GATE D: SPARK Campaigns keeps every feature it had (page)", () => {
  const page = read(PAGE);
  for (const [what, proof] of FEATURES) assert.match(page, proof, what);
});

test("GATE D: the campaign window keeps its four tabs, status moves and Edit; the shell keeps its banners and meters", () => {
  const win = read("src/components/spark/SparkCampaignWindow.tsx");
  assert.match(win, /const SECTIONS: Section\[\] = \["Totals", "Sends", "What went out", "Revisions"\];/);
  assert.match(win, /lifecycleActions\(life, hasSends\)\.map/, "status moves");
  assert.match(win, /data-tour="campaign-window-edit"/, "Edit");
  assert.match(win, /size="info"/, "the standard record window");
  const shell = strip(read("src/components/spark/SparkPageShell.tsx"));
  const base = shell.slice(shell.indexOf('if (frame === "base" && !embedded)'), shell.indexOf("if (embedded) {"));
  for (const k of ["<NewLeadsBanner />", "<NewLeadsToast />", "<SendingPausedBanner />", "<UsageChip />", "<OliverUpgradeGate", "{above}", "{stats}", "{filters}"]) {
    assert.ok(base.includes(k), `the base frame keeps ${k}`);
  }
});

test("Campaigns' Delete draft asks with ConfirmDialog, not a hand-built overlay; the Self Guided hook is on its yes", () => {
  const c = strip(read("src/components/spark/SparkCampaignComposerModal.tsx"));
  assert.ok(!c.includes("absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40"), "the overlay is gone");
  assert.match(c, /<ConfirmDialog\s*product="spark"/);
  for (const w of ['confirmLabel: "Delete draft"', 'cancelLabel: "Keep it"', 'confirmTour: "campaign-delete-confirm"', "deleted permanently"]) assert.ok(c.includes(w), w);
  assert.match(c, /data-tour="campaign-delete"/, "the Delete draft button is still there");
  assert.match(read("src/components/ConfirmDialog.tsx"), /data-tour=\{ask\.confirmTour\}/);
});

test("Gate B: the Campaigns Tour, Self Guided and How To say what the page now shows", () => {
  const sp = read("src/journeys/content/sparkPages.ts");
  const camp = sp.slice(sp.indexOf("spark_campaigns: {"), sp.indexOf("spark_newsletter: {"));
  assert.ok(camp.includes('"+ New campaign, top right"'));
  assert.ok(camp.includes("targetSelector: '[data-tour=\"campaign-status-pills\"], [data-tour=\"new-campaign\"]'"));
  assert.ok(camp.includes("targetSelector: '[data-tour=\"campaign-open\"]'"), "the reopen step finds a row or a phone card");
  assert.ok(!camp.includes("tr[data-tour=\"campaign-open\"]"));
  assert.match(camp, /targetSelector: '\[data-tour="campaign-open"\]',\s*advance: "click",\s*waitForMs: 8000,/, "the reopen step waits for the list to read the new draft");
  assert.ok(camp.includes("A Just checking window asks first."));
  const how = read("src/help/howto/email-campaign.ts");
  assert.ok(how.includes('heading: "Find a campaign: pills, search, sort and pages"'));
  assert.ok(how.includes('updated: "2026-11-28"'));
  assert.ok(!how.includes("A campaign has no Delete button."), "the old line said there was no delete at all");
  assert.ok(existsSync(path.join(ROOT, "src/help/helpIndex.json")));
});

// D-STELLA-RECORD-MENU-OFF-SCREEN (found on the 28 Nov click-through at 390 wide):
// the + Record menu was anchored right of a button that sits at the left on a
// phone, so Record income / Record expense / Import a statement opened off screen.
test("STELLA + Record: on a phone the menu opens from the button's left edge", () => {
  const s = strip(read("src/pages/stella/StellaShell.tsx"));
  const menu = s.slice(s.indexOf("function RecordSplitButton"));
  assert.match(menu, /const \{ isPhone \} = useBreakpoint\(\);/);
  assert.match(menu, /\.\.\.\(isPhone \? \{ left: 0 \} : \{ right: 0 \}\)/);
});

// D-CAMPAIGNS-NEW-DRAFT-OFF-PAGE-1 (found on the 28 Nov click-through): a new draft
// sorts after the sent campaigns, so with pages of 25 it was on page 2 and the Self
// Guided step that clicks it had nothing to light.
test("a draft just made is first on page 1, with every status, no search and its own channel", async () => {
  const { pinFirst } = await import("../src/lib/paging.ts");
  assert.deepEqual(pinFirst([1, 2, 3, 4], (n) => n === 3), [3, 1, 2, 4]);
  assert.deepEqual(pinFirst([1, 2], (n) => n === 9), [1, 2], "nothing made: the order stands");
  const page = strip(read(PAGE));
  assert.match(page, /const sortedRows = pinFirst\(sortRows\(shownRows, columns, effectiveSort\), \(c\) => c\.id === justCreatedId\);/);
  assert.match(page, /setJustCreatedId\(id\);\s*setStatus\("all"\);\s*setSearch\(""\);\s*setPage\(1\);/);
  assert.match(page, /if \(madeChannel !== tab\) setTab\(madeChannel\);/);
});

test("Campaigns: Loading replaces the list (not the page) on the first read only; the pill counts follow the search", () => {
  const page = strip(read(PAGE));
  assert.match(page, /loading=\{false\}/);
  assert.match(page, /!loadedOnce && !error \? \(/);
  assert.match(page, /setLoading\(false\);\s*setLoadedOnce\(true\);/);
  assert.match(page, /const counts = campaignStatusCounts\(filterCampaigns\(channelRows, "all", search\)\);/);
});

test("Campaigns: a deleted draft's row goes at once", () => {
  assert.match(read(PAGE), /onDeleted=\{\(id\) => setCampaigns\(\(prev\) => prev\.filter\(\(c\) => c\.id !== id\)\)\}/);
  assert.match(read("src/components/spark/SparkCampaignComposerModal.tsx"), /setDeleteConfirmOpen\(false\);\s*onDeleted\?\.\(effectiveCampaignId\);/);
});

// D-CAMPAIGN-WINDOW-NO-PADDING (found on the 28 Nov click-through at 390): the campaign
// window's tiles and tabs sat flush against the window's edge.
test("the campaign window's body has its own padding", () => {
  assert.match(read("src/components/spark/SparkCampaignWindow.tsx"), /<div className="p-4 sm:p-5" data-campaign-window-body>/);
});
