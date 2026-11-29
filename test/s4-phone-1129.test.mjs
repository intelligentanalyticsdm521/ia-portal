// D-PHONE390-S4 (29 Nov 2026): CRM & Marketing pages at 390 wide. One test per defect.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/s4-phone-1129.test.mjs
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
  assert.match(src, /isPhone && \(index < \(sitesPage - 1\) \* PHONE_PAGE_SIZE \|\| index >= sitesPage \* PHONE_PAGE_SIZE\)\) return null/, "websites ten a page, index kept for the first one's open look");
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
  for (const w of ["Texts", "Website chats", "Calls & voicemails", "Unread only", "Taken by someone"]) assert.ok(src.includes(w), w);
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
    ["src/help/howto/first-lead-run.ts", "a long list of websites shows ten at a time"],
    ["src/help/howto/property-maps.ts", "On a phone each map is a card and the list shows ten at a time"],
    ["src/help/howto/email-campaign.ts", "A phone shows ten campaigns at a time"],
    ["src/help/howto/set-up-lead-gen.ts", "folded behind one Filters button"],
    ["src/help/howto/spark-basics.ts", "the kinds and filters wrap onto a second row"],
    ["src/help/howto/spark-basics.ts", "with Delete on the left and View and Edit on the right"],
    ["src/help/howto/contacts-companies.ts", "uses the full width"],
  ];
  for (const [f, w] of lines) assert.ok(read(f).includes(w), `${f}: ${w}`);
});
