// D-PHONE390-S4 and D-S4-IDA-* (29 Nov 2026): CRM & Marketing pages at 390 wide, and Ask IDA on those pages. One test per defect.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/s4-phone-ida-1129.test.mjs
//
// Structure copied from test/phone390-fixes-1129.test.mjs: a list on a phone is DataTable's cards and a long list
// pages ten at a time with the shared Pager; a tablet or a computer (>= 768) keeps what it had.
//
// GATE D. The feature lists below were read from the OLD code (review/1117 187efd71) before it changed: every
// column and every control of each table that became cards. All rows are PORT.
//
// MUTATION CHECKS (run by hand when this was written; each went red):
//   - Proposals: the phone "Update information" button removed from phoneColumns -> test 2 (Gate D)
//   - Call list: the Filters panel's "hidden" class dropped                      -> test 7
//   - QR codes: delete's "max-md:order-first max-md:mr-auto" removed             -> test 9
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const between = (src, from, to) => {
  const i = src.indexOf(from);
  assert.ok(i >= 0, `marker not found: ${from}`);
  const j = src.indexOf(to, i + from.length);
  assert.ok(j > i, `end marker not found: ${to}`);
  return src.slice(i, j);
};
const SP = "src/pages/spark";

test("1. Insights > Overview > Growth scorecard: a phone gets cards, a computer keeps the 640px table (Gate D)", () => {
  const src = read("src/components/insights/GrowthScorecardCard.tsx");
  const phone = between(src, "data-growth-phone-cards", ") : card.rows.length ?");
  // OLD table: seven columns, each with its tone colour; the row hook.
  for (const f of ['header: "Channel"', 'header: "New customers"', 'header: "Plan"', 'header: "Revenue"', 'header: "Spend"', 'header: "Cost per customer"', 'header: "Plan cost"',
    "rowCells(r).plan", "rowCells(r).spend", "rowCells(r).cost", "rowCells(r).planCost", "dollars(r.revenue)", "r.customers", "toneStyle", "data-growth-row"]) {
    assert.ok(phone.includes(f), `Gate D: the phone cards lost ${f}`);
  }
  assert.match(src, /card\.rows\.length && isPhone \?/, "the cards are phone only");
  assert.ok(src.includes("min-w-[640px]"), "the computer's table is untouched");
});

test("2. Sales > Proposals: cards with every column and both buttons, ten a page on a phone (Gate D)", () => {
  const src = read(`${SP}/SparkProposalsPage.tsx`);
  const phone = between(src, "const phoneColumns: Column<PRow>[]", "const phonePage");
  const table = between(src, '<table className="w-full text-xs">', "</table>");
  // OLD table: Customer, Proposal, Deal, Total, Status chip, Sent, Preview, Update information (not on a draft), row click opens.
  for (const f of ["W.head[0]", "W.head[1]", "W.head[2]", "W.head[3]", "W.head[4]", "W.head[5]", "r.customer", "r.title", "r.dealTitle || W.noDeal",
    "r.amountWords || W.perEvent", "money(r.total)", "CHIP[r.chip.tone]", "data-proposal-chip", "r.sent", "data-preview-proposal={r.id}", "data-refresh-proposal={r.id}",
    'r.chip.key !== "draft"', 'setReviewStart("refresh")', "setReviewStart(null); setReviewId(r.id)", "min-h-[44px]"]) {
    assert.ok(phone.includes(f), `Gate D: the phone cards lost ${f}`);
  }
  assert.match(src, /onRowClick=\{\(r\) => setOpen\(r\.id\)\}/, "a tap opens the proposal");
  assert.match(src, /usePhonePaging\(shown, phoneColumns, null, tab\)/, "ten a page, back to page 1 on a new tab");
  assert.match(src, /<Pager \{\.\.\.phonePage\.pager\}/);
  assert.ok(table.includes("data-preview-proposal") && table.includes("data-refresh-proposal"), "the computer's table still has its buttons");
});

test("3. Leads > Lead Inbox: ten cards a page on a phone across the whole inbox, back to the first page on a new filter, search or sort", () => {
  const src = read(`${SP}/SparkLeadInboxPage.tsx`);
  assert.match(src, /useEffect\(\(\) => \{ setPhoneSub\(1\); setSearchPhonePage\(1\); \}, \[filterParams, sortMode, search\]\)/, "reset");
  assert.match(src, /isPhone \? pageSlice\(filteredLeads, phoneSlicePage, PHONE_PAGE_SIZE\) : filteredLeads/, "a computer keeps all fifty rows");
  assert.match(src, /rows=\{tableLeads\}/);
  assert.match(src, /\(page - 1\) \* \(50 \/ PHONE_PAGE_SIZE\) \+ phoneSub/, "phone page = across the server's pages of fifty");
  assert.match(src, /setPage\(Math\.ceil\(g \/ per\)\); setPhoneSub\(/, "the 6th phone page asks the server for its 2nd");
  assert.match(src, /\{isPhone \? \(\s*<Pager \{\.\.\.phonePagerProps\}[\s\S]*?\) : meta && meta\.total_pages > 1 && \(/, "the computer's own pager stays");
  assert.ok(src.includes("selectedIds={pickedIds}") && src.includes("sort={headerFromLeadSort(sortMode)}"), "selection and sort kept");
});

test("4. Leads > Lead sources: the long lists page on a phone; the sections stay as they were", () => {
  const src = read(`${SP}/SparkLeadSourcesPage.tsx`);
  assert.match(src, /isPhone && \(index < \(sitesPage - 1\) \* PHONE_SITES_PER_PAGE \|\| index >= sitesPage \* PHONE_SITES_PER_PAGE\)\) return null/, "websites five a page on a phone (re-click 390)");
  assert.match(src, /const PHONE_SITES_PER_PAGE = 5;/);
  assert.match(src, /playbooks\.filter\(\(_, i\) => !isPhone \|\| \(i >= \(workflowsPage - 1\) \* PHONE_WORKFLOWS_PER_PAGE/, "chat workflows three a page");
  assert.ok(src.includes("PHONE_WORKFLOWS_PER_PAGE = 3"));
  assert.equal((src.match(/<Pager /g) || []).length, 2, "two pagers, phone only");
  for (const h of ["Inbound: your own website", "Website chat", "Intake: platforms you connect"]) assert.ok(src.includes(h), `section kept: ${h}`);
});

test("5. Sales > Property Maps: ten cards a page on a phone, Show more kept", () => {
  const src = read(`${SP}/SparkPropertyMapsPage.tsx`);
  assert.ok(src.includes("usePhonePaging(shown, mapColumns, null, `${find}|${unquoted}`)"), "reset on a new search or filter");
  assert.match(src, /rows=\{mapsPage\.rows\}/);
  assert.match(src, /mapsPage\.isPhone && shown\.length > 0 && <Pager/);
  assert.ok(src.includes("data-property-maps-more"), "Show more kept");
});

test("6. Outreach > Campaigns: ten cards a page on a phone, 25 on a computer", () => {
  const src = read(`${SP}/SparkCampaignsPage.tsx`);
  assert.match(src, /const perPage = isPhone \? PHONE_PAGE_SIZE : CAMPAIGN_PAGE_SIZE;/);
  assert.match(src, /pageSlice\(sortedRows, page, perPage\)/);
  assert.match(src, /perPage=\{perPage\}/);
  assert.match(src, /useEffect\(\(\) => \{ setPage\(1\); \}, \[tab, status, search, sort\]\)/, "a new filter, search or tab starts at page 1");
});

test("7. Outreach > Call list: ten filters fold behind one Filters button with a count, on a phone only", () => {
  const src = read(`${SP}/SparkCallListPage.tsx`);
  const panel = between(src, "filters={(", "{notice &&");
  assert.match(panel, /isPhone && \(\s*<button[\s\S]*?data-call-filters-button/, "the button is phone only");
  assert.ok(panel.includes("filtersButtonWords(filtersSet)"), "with the count of filters set");
  assert.match(panel, /setFiltersOpen\(\(v\) => !v\)/, "opens and closes");
  assert.match(panel, /isPhone && !filtersOpen \? "hidden" : ""/, "the panel is folded on a phone");
  // Gate D: every control that was in the panel is still in it.
  for (const f of ['label="Workflow"', 'label="Source or saved search"', 'label="Score"', "Score at least", 'label="Lifecycle status"', 'label="Due"', 'label="Priority"', 'label="Tag"', 'label="Fit"', "Sort by", "data-call-clear"]) {
    assert.ok(panel.includes(f), `Gate D: the panel lost ${f}`);
  }
});

test("8. Outreach > Conversations: the kind chips wrap on a phone and are unchanged on a computer", () => {
  const src = read(`${SP}/SparkConversationsPage.tsx`);
  assert.ok(src.includes('className="contents max-md:flex max-md:w-full max-md:flex-wrap max-md:items-center max-md:gap-2" data-conversation-tabs'));
  assert.doesNotMatch(src, /FilterChipRow/, "the sideways-scrolling row is gone from this page");
  for (const w of ["Texts", "Website chats", "Calls & voicemails", "Waiting on your reply", "Taken by someone"]) assert.ok(src.includes(w), w);
  const chip = read("src/components/spark/FilterChip.tsx");
  assert.ok(!/max-md:flex-wrap\b/.test(between(chip, "export const CHIP_ROW", ";\n")), "the shared row is untouched (its own test wants it nowrap)");
});

test("9. Capture > QR Codes: 44 x 44 tap targets, Delete on the left of the card's action row", () => {
  const src = read(`${SP}/SparkQrCodesPage.tsx`);
  const cell = between(src, 'key: "actions", header: ""', "]}\n      />");
  assert.match(cell, /phone: "full"/, "the buttons are the card's foot row, not the checkbox slot");
  assert.equal((cell.match(/max-md:min-h-\[44px\] max-md:min-w-\[44px\]/g) || []).length, 3, "all three are 44 x 44");
  const del = between(cell, "deleteQr(q)", "</button>");
  assert.ok(del.includes("max-md:order-first") && del.includes("max-md:mr-auto"), "Delete first, apart from View and Edit");
  for (const w of ['title="View" aria-label="View"', 'title="Edit" aria-label="Edit"', 'title="Delete" aria-label="Delete"']) assert.ok(cell.includes(w), w);
  assert.ok(cell.includes("h-3.5 w-3.5"), "the icons keep their size");
  const tbl = read("src/components/spark/SparkTable.tsx");
  assert.ok(tbl.includes('c.phone !== "full" && (c.key === "select" || c.header === "")'), "a foot column is not the checkbox slot");
  assert.ok(tbl.includes("full.length === 1 && !rowActions"), "a lone foot control fills the row so justify works");
});

test("10. CRM > Contacts: no empty gutter on a card without a checkbox; the checkbox stays on a person", () => {
  const tbl = read("src/components/spark/SparkTable.tsx");
  assert.ok(tbl.includes("const pickCells = (row: T) =>"), "the slot is decided per row");
  assert.match(tbl, /pickCells\(row\)\.length > 0 && \(/, "an empty select cell draws no 44px column");
  const contacts = read(`${SP}/SparkContactsPage.tsx`);
  assert.ok(contacts.includes('c.customer_kind === "company" ? null : ('), "a company row has no checkbox (the cause of the blank gutter)");
  assert.ok(contacts.includes("aria-label={`Select ${c.name}`}"), "a person keeps the select checkbox");
});

test("Gate B: the How To lines exist", () => {
  const lines = [
    ["src/help/howto/growth-scorecard.ts", "On a phone each channel is a card"],
    ["src/help/howto/pipeline-deals.ts", "On a phone each proposal is a card"],
    ["src/help/howto/first-lead-run.ts", "On a phone the leads show ten at a time"],
    ["src/help/howto/first-lead-run.ts", "a long list of websites shows five at a time"],
    ["src/help/howto/property-maps.ts", "On a phone each map is a card and the list shows ten at a time"],
    ["src/help/howto/email-campaign.ts", "A phone shows ten campaigns at a time"],
    ["src/help/howto/set-up-lead-gen.ts", "folded behind one Filters button"],
    ["src/help/howto/spark-basics.ts", "the kinds and filters wrap onto a second row"],
    ["src/help/howto/spark-basics.ts", "with Delete on the left and View and Edit on the right"],
    ["src/help/howto/contacts-companies.ts", "uses the full width"],
  ];
  for (const [f, w] of lines) assert.ok(read(f).includes(w), `${f}: ${w}`);
});

// ── Ask IDA on the CRM & Marketing pages (D-S4-IDA-*, 29 Nov 2026) ────────────────────────────────────────────────
// Cause: only the Insights pages sent what the owner sees (ON_SCREEN_PAGES), so on NPS, Referrals, Proposals, Call list,
// Conversations, Tasks or Deals IDA's AI had nothing of the page ("I can't see the list from here"), no piece carried the
// page's own Open (Overview, Trends, Intelligence, Service Category had none; NPS got Open Reviews), and the How Tos had no
// section for the owners' own words (segments by booking, a form on a website, what the Dashboard shows).
// MUTATION CHECKS (by hand): ON_SCREEN_PAGES back to the Insights-only pattern -> "every page sends its screen" red;
// the piece's open line removed -> "Open by its on-screen name" red; the Segments asks removed -> the segments row red.
import { onScreenExcerpt, pageTextOf, withOnScreen, helpExcerptsFor, ON_SCREEN_TITLE, HELP_EXCERPTS_MAX } from "../src/lib/idaHelpContext.ts";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";

const HELP_INDEX = JSON.parse(read("src/help/helpIndex.json"));
const S = (k) => `/app/services/${k}`;

test("IDA: every page sends its screen with what the page is for and its Open by its on-screen name", () => {
  for (const [k, name] of [["spark_nps", "NPS"], ["spark_referrals", "Referrals"], ["spark_sales_quote_tracking", "Proposals"], ["spark_call_list", "Call list"], ["spark_conversations", "Conversations"], ["spark_tasks", "Tasks"], ["spark_deals", "Deals"], ["spark_ia_insights_health", "Insights Overview"], ["spark_ia_insights_trends", "Trends"], ["spark_ia_insights_intelligence", "Intelligence"], ["spark_service_category", "Service Category"], ["spark_overview", "Dashboard"]]) {
    const p = onScreenExcerpt(`${S(k)}?tab=x`, name, "NPS Score\n\n42\nPromoters 3", "What the page is for.");
    assert.equal(p.title, ON_SCREEN_TITLE, k);
    assert.deepEqual(p.open, { label: `Open ${name}`, href: S(k) }, k);
    assert.match(p.text, new RegExp(`^${name} is for: What the page is for\.\nNPS Score\n42`), k);
  }
  // The Ask IDA page itself is the chat, not a page to read; nothing off the app.
  assert.equal(onScreenExcerpt(S("argus_chat"), "Ask IDA", "chat words"), null);
  assert.equal(onScreenExcerpt("/login", "x", "words"), null);
  assert.equal(onScreenExcerpt(S("spark_nps"), "NPS", "   "), null);
  // The screen rides on top of the help pieces, never taking one of their places.
  const help = [1, 2, 3, 4].map((n) => ({ title: `h${n}`, path: "", text: "t" }));
  assert.equal(withOnScreen(help, onScreenExcerpt(S("spark_nps"), "NPS", "x")).length, HELP_EXCERPTS_MAX + 1);
  assert.equal(withOnScreen(help, null).length, HELP_EXCERPTS_MAX);
});

test("IDA: the page's words leave the menus out", () => {
  const main = { innerText: "CRM & Marketing\nContacts\nNPS\nNPS Score\n42", querySelectorAll: () => [{ innerText: "CRM & Marketing\nContacts\nNPS" }] };
  assert.equal(pageTextOf(main).trim(), "NPS Score\n42");
  assert.equal(pageTextOf(null), "");
  // The chat reads the page through it, with the page's write-up.
  const chat = read("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(chat, /onScreenExcerpt\(pathname, entry\?\.name \?\? null, [^\n]*pageTextOf\(document\.querySelector\("main"\)[^\n]*entry\?\.answer \?\? null\)/);
});

test("IDA: the owners' questions lead with the page's own section (the register's words, on the page asked)", () => {
  const corpus = buildCorpus();
  const titleOf = (id) => { const d = corpus.docs.find((x) => x.id === id); assert.ok(d, id); return `${d.topicTitle}: ${d.heading}`; };
  const rows = [
    ["spark_overview", "what is on the SPARK dashboard", "spark-basics#what-the-crm-marketing-dashboard-shows", "Open Dashboard"],
    ["spark_nps", "how are my customers rating us", "spark-basics#steps-ask-customers-how-you-did-nps-surveys", "Open NPS"],
    ["spark_leadgen_new", "how do I find new leads near me", "first-lead-run#start-a-lead-run", "Open Find leads"],
    ["spark_conversations", "has anyone replied to my messages", "spark-basics#steps-read-and-answer-conversations", "Open Conversations"],
    ["spark_segments", "how do I group customers who have not booked this year", "contacts-companies#steps-make-a-segment-that-fills-itself-or-delete-one", "Open Segments"],
    ["spark_forms", "how do I put a contact form on my website", "spark-basics#steps-put-a-contact-form-on-your-website", "Open Forms"],
  ];
  for (const [k, q, id, open] of rows) {
    const h = helpExcerptsFor(q, HELP_INDEX, null, S(k));
    assert.equal(h[0].title, titleOf(id), `${k}: ${q}`);
    assert.equal(h[0].open?.label, open, `${k}: ${q}`);
  }
  // Companies: what they are is among the pieces (with the page's own Open on the screen piece).
  assert.ok(helpExcerptsFor("what are companies for", HELP_INDEX, null, S("spark_accounts")).some((p) => p.title === titleOf("contacts-companies#what-they-are")));
});

test("IDA: the How To says what the screens say", () => {
  const sb = read("src/help/howto/spark-basics.ts");
  // The form builder's own labels and the website editor's publish button.
  assert.match(sb, /type a URL slug \(optional, for example contact-us\), click Save form, then click Copy beside Hosted form URL/);
  assert.match(read("src/pages/spark/SparkFormBuilderPage.tsx"), /URL slug \(optional\)[\s\S]*Hosted form URL \(no JS \/ public\)[\s\S]*Direct submit URL/);
  assert.match(read("src/arion/sites/SitePublishBar.tsx"), /'Publish now'/);
  // NPS: the summary's labels.
  assert.match(read("src/pages/spark/SparkNpsPage.tsx"), /label: "NPS Score"[\s\S]*label: "Promoters"[\s\S]*label: "Passives"[\s\S]*label: "Detractors"/);
  // Segments: no booking-date rule exists, Last activity is the record's last change.
  const rules = read("src/components/spark/SegmentRuleBuilder.tsx");
  assert.doesNotMatch(rules, /key: "[a-z_]*book[a-z_]*"/);
  assert.match(rules, /key: "last_seen_days", label: "Last activity \(days ago\)"/);
  assert.match(read("src/help/howto/contacts-companies.ts"), /There is no rule for the date of a booking/);
  // The Dashboard's parts, in the page's order.
  assert.match(read("src/pages/spark/SparkOverviewPage.tsx"), /title="SPARK Overview"[\s\S]*<EngagementAlertCallout[\s\S]*<SuggestionsCard[\s\S]*<SparkSetupChecklist[\s\S]*<SetupHints/);
});

test("IDA: the screen piece carries up to 3000 characters (the Call list showed IDA one row of eight at 1500)", () => {
  const p = onScreenExcerpt(S("spark_call_list"), "Call list", "y".repeat(5000));
  assert.equal(p.text.length, 3000);
});

// ── Re-click follow-ups at 390 (29 Nov 2026) ────────────────────────────────────────────────────────────────────
// MUTATION CHECKS (by hand): "&& !isPhone" removed -> Lead sources red; the QR view foot back in the grid -> QR red.
test("re-click 390: Lead sources' chat settings start closed on a phone (16 screens with them open)", () => {
  const src = read(`${SP}/SparkLeadSourcesPage.tsx`);
  assert.match(src, /\(lookOpen\[site\.site_id\] \?\? \(index === 0 && !isPhone\)\)/);
  assert.match(src, /\(chatSites\.length > 1 \|\| isPhone\) && \(/);
  assert.match(read("src/help/howto/website-chat.ts"), /on a phone every website's start closed, so tap Chat look and replies/);
});

test("re-click 390: a proposal's total is a line, so the customer's name keeps the card's width", () => {
  const src = read(`${SP}/SparkProposalsPage.tsx`);
  assert.match(src, /\{ key: "total", header: W\.head\[3\], render:/);
  assert.doesNotMatch(src, /key: "total"[^\n]*phone: "amount"/);
});

test("re-click 390: QR Codes' view window keeps Delete on the left, apart from Edit, 44px tall", () => {
  const src = read(`${SP}/SparkQrCodesPage.tsx`);
  const foot = between(src, "<div className=\"mt-2 flex items-center justify-between gap-2\" data-qr-view-foot", "</div>");
  assert.match(foot, /justify-between/);
  assert.ok(foot.indexOf("data-qr-view-delete") < foot.indexOf("openEdit(viewing)"), "Delete first (left)");
  assert.match(foot, /min-h-\[44px\][\s\S]*min-h-\[44px\]/);
  const grid = between(src, '<div className="grid grid-cols-2 gap-2">', "data-qr-view-foot");
  assert.doesNotMatch(grid, /deleteQr|openEdit/);
});

test("re-click 390: the lead window's tabs wrap on a phone (Conversation was cut at the edge)", () => {
  assert.match(read("src/components/spark/SparkLeadModal.tsx"), /overflow-x-auto max-md:flex-wrap max-md:overflow-x-visible[^"]*" data-lead-window-tabs/);
});

test("Tasks' write-up is the page's own words (IDA called tasks follow-ups with a due date)", () => {
  const e = HELP_INDEX.entries.find((x) => x.id === "spark_tasks");
  assert.match(e.answer, /A task is a short set of steps you save once and reuse/);
  assert.match(read(`${SP}/SparkTasksPage.tsx`), /A task is a short set of steps you save once and reuse/);
});

test("re-click 390: Lead sources on a phone is three panes behind one row of buttons; a computer shows all three", async () => {
  const src = read(`${SP}/SparkLeadSourcesPage.tsx`);
  const { LEAD_SOURCE_PANES } = await import("../src/pages/spark/SparkLeadSourcesPage.tsx").catch(() => ({ LEAD_SOURCE_PANES: null }));
  if (LEAD_SOURCE_PANES) assert.deepEqual(LEAD_SOURCE_PANES.map((p) => p.label), ["Website chat", "Texts & calls", "Platforms you connect"]);
  assert.match(src, /\{isPhone && \(\s*<div className="flex flex-wrap gap-2" role="tablist" aria-label="Lead sources parts" data-lead-sources-panes>/);
  assert.match(src, /const paneHidden = \(pane: LeadSourcePane\) => \(isPhone && phonePane !== pane \? "hidden" : ""\);/);
  for (const pane of ["website", "texts", "platforms"]) assert.ok(src.includes(`\${paneHidden("${pane}")}\`} data-lead-sources-pane="${pane}"`), pane);
  // Gate D: every part is still on the page (only hidden on a phone until its button is pressed).
  for (const part of ["Inbound: your own website", "Website chat</h3>", "Texts &amp; calls</h3>", "Intake: platforms you connect"]) assert.ok(src.includes(part), part);
  assert.match(read("src/help/howto/first-lead-run.ts"), /three buttons at the top, Website chat, Texts & calls and Platforms you connect/);
});
