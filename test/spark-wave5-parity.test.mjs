// test/spark-wave5-parity.test.mjs — GATE D for Wave 5 of the design decisions of 28 Nov 2026
// (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, section 3 items 18-19: RR-k4 New deal pickers,
// RR-k3 deal card, RR-k2 Deals board, RR-k1 Lead Inbox, PBP-46 Senders, PBP-44 phone rows).
//
// Brandon, 28 Nov 2026: "OLIVER invoices and STELLA ledger should feel the same and that design should
// also still feel the same as email campaigns. The modal pop ups when selecting a record and what to do
// with it."
//
// WORK_PROCESS section 9 (Gate D): a redesigned screen never drops a feature. Each list below was written
// from the screen's code BEFORE the change (review/1117 at 0404f6e6); every row names where the feature
// lives now and is checked against the source after the change. A row may only move (behind a tab, a
// button, a menu or the record window), never go.
//
// MUTATION CHECK (29 Nov 2026): taking "booking_link" out of the card menu's "Reach out" group -> "Deals:
// the card's twelve actions" RED; taking <BillingTab /> out of Lead settings -> "Lead Inbox page" RED;
// both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DEALS = read("pages/spark/SparkDealsPage.tsx");
const CARD = read("components/spark/sales/DealCardActions.tsx");
const WINDOW = read("components/spark/sales/DealWindow.tsx");
const DEAL_LIB = read("lib/dealCard.ts");
const INBOX = read("pages/spark/SparkLeadInboxPage.tsx");
const INBOX_LIB = read("lib/leadInboxView.ts");
const MODAL = read("components/spark/SparkLeadModal.tsx");
const SENDERS = read("pages/spark/SparkSenderDomainsPage.tsx");
const MAPS = read("pages/spark/SparkPropertyMapsPage.tsx");
const APPROVALS = read("pages/spark/SparkApprovalsPage.tsx");
const BI = read("components/insights/InsightsBI.tsx");

/** [feature, where it is now, the source to look in, what must be there]. */
function check(rows) {
  const missing = [];
  for (const [feature, now, src, want] of rows) {
    const ok = want instanceof RegExp ? want.test(src) : src.includes(want);
    if (!ok) missing.push(`${feature} (now: ${now})`);
  }
  assert.deepEqual(missing, []);
}

// ── RR-k2 Deals board, RR-k4 New deal ───────────────────────────────────────
test("Deals page: every feature of 28 Nov 2026 is still there", () => {
  check([
    ["pipeline pills", "pills above the board (one pipeline: no pill)", DEALS, /FilterPills pills=\{pipelines\.map/],
    ["Board / List", "the view pills", DEALS, /\{ key: "board", label: SIGNAL_WORDS\.boardView \}, \{ key: "list", label: SIGNAL_WORDS\.listView \}/],
    ["Sales settings button", "header", DEALS, /data-open-sales-settings=""/],
    ["Sales settings: quiet days", "under the button", DEALS, /showSettings && signals\?\.settings && \(\s*<SalesSettingsCard/],
    ["Sales settings: booking page", "under the button", DEALS, /showSettings && <SalesBookingPageCard/],
    ["Sales settings: Authority", "under the button", DEALS, /showSettings && \(\s*<AuthoritySettingsCard/],
    ["Tour opens Sales settings", "same", DEALS, "wantsSalesSettings(currentTourTarget())"],
    ["New deal (off with no stages)", "header, primary", DEALS, /variant="primary" onClick=\{\(\) => setDrawerOpen\(true\)\} disabled=\{!columns\.length\} data-new-deal=""/],
    ["the notice line", "above the board", DEALS, "data-sales-notice"],
    ["approvals waiting (approvers only)", "the approvals button's panel", DEALS, /panel === "approvals" && approverHere && <ApprovalsWaiting/],
    ["forecast card", "the Forecast button's panel", DEALS, /panel === "forecast" && pipelines\.length > 0 && <DealsForecastCard/],
    ["renewals and upsells panel", "the Renewals button's panel", DEALS, /panel === "renewals" && pipelines\.length > 0 && <AccountGrowthPanel/],
    ["no pipeline: Make your pipeline", "empty card", DEALS, "Make your pipeline →"],
    ["no stages: Add its stages", "empty card", DEALS, "Add its stages →"],
    ["list: Deal, Person, Stage, Value, Proposal, Activity", "the shared table", DEALS, /header: "Deal"[\s\S]*header: "Value"[\s\S]*header: "Person"[\s\S]*header: "Stage"[\s\S]*header: "Proposal"[\s\S]*header: "Activity"/],
    ["column head: stage, count and total", "board", DEALS, "{open.length} · {money(totalVal)}"],
    ["empty column: No deals", "board", DEALS, ">No deals</div>"],
    ["card: title, person, growth badge and reason", "card", DEALS, /data-deal-person[\s\S]*data-deal-growth=/],
    ["card: value, close date, win chance", "card", DEALS, /\{money\(d\.value\)\}<\/span>\s*<span className="text-slate-500">\{closeWords\(d\.expected_close_date\)\}[\s\S]*% win chance/],
    ["card: owner", "card, by name (RR-k4.2)", DEALS, "data-deal-owner"],
    ["card: proposal and quiet chips", "card", DEALS, "<DealSignalChips signal={signals?.data?.[String(d.id)]} dealId={d.id} />"],
    ["card: ringed from ?deal=", "card", DEALS, 'askedDeal === d.id || freshDealId === d.id ? "ring-2 ring-amber-300" : ""'],
    ["New deal: who (Lead Inbox and contacts, searched)", "New deal", DEALS, /\/api\/v1\/leads\?limit=100[\s\S]*\/api\/v1\/contacts\?limit=25/],
    ["New deal: the picked person and Change", "New deal", DEALS, /data-picked-person[\s\S]{0,600}>Change<\/button>/],
    ["New deal: Deal, Value, Close date, Win chance", "New deal", DEALS, /data-tour="deal-title"[\s\S]*data-tour="deal-value"[\s\S]*data-tour="deal-close"[\s\S]*Win chance \(%\), empty = the stage's/],
    ["New deal: Owner", "New deal: the team, set to you; the typed box when the team cannot be read", DEALS, /team\.length > 0 \? \([\s\S]*data-deal-owner-select[\s\S]*placeholder="rep@yourbusiness\.com"/],
    ["New deal: Cancel and Make the deal", "New deal footer", DEALS, /onClick=\{\(\) => setDrawerOpen\(false\)\} className="spark-btn spark-btn-secondary"( data-deal-cancel)?>Cancel<\/button>[\s\S]{0,500}data-create-deal>Make the deal/],
    ["New deal: Starting stage and the error line", "New deal", DEALS, /data-tour="deal-stage"[\s\S]*data-deal-error/],
    ["?lead_id= opens New deal with that person", "same", DEALS, 'new URLSearchParams(search).get("lead_id")'],
    ["?deal=&proposal= opens the proposal", "same", DEALS, "void openProposal(askedDeal, askedProposal)"],
    ["the dialogs: booking, outreach, close reason, history, assistant, proposal", "same", DEALS, /<BookingLinkDrawer[\s\S]*<DealOutreachDrawer[\s\S]*<CloseReasonDialog[\s\S]*<DealHistoryDialog[\s\S]*<DealAssistantDialog[\s\S]*<ProposalStudio/],
  ]);
});

// ── RR-k3 the deal card and its record window ───────────────────────────────
test("Deals: the card's twelve actions are all on the card's menu and in the deal's window", () => {
  // The twelve of 28 Nov 2026: two stage moves (now Move to), Won, Lost, History, Summarize this deal,
  // Draft my next email, Make a proposal, Call, Follow up, Measure, Booking link.
  const groups = DEAL_LIB.slice(DEAL_LIB.indexOf("export const DEAL_MENU_GROUPS"), DEAL_LIB.indexOf("/** What the plan lets"));
  for (const k of ["won", "lost", "history", "summarize", "draft_email", "proposal", "call", "follow_up", "measure", "booking_link"]) {
    assert.match(groups, new RegExp(`"${k}"`), `the ... menu holds ${k}`);
    assert.match(DEALS, new RegExp(`case "${k}": `), `the page runs ${k}`);
  }
  assert.match(CARD, /aria-label=\{`Move \$\{deal\.title\} to another stage`\}/, "Move to on the card");
  assert.match(WINDOW, /aria-label=\{`Move \$\{deal\.title\} to another stage`\}/, "Move to in the window");
  assert.match(WINDOW, /const menu = dealMenuGroups\(gates\)\.flatMap\(\(g\) => g\.actions\);/, "the window offers the menu's actions");
  // Plan-gated ones stay gated.
  assert.match(DEALS, /const gates = \{ ai: isOn\(authority, AUTHORITY_KEYS\.ai\), booking: !!signals\?\.features\?\.booking_links\?\.allowed \};/);
  assert.match(DEALS, /measureLocked=\{mapsLocked\}/);
  // On a phone the ... is the bottom sheet the phone board always used.
  assert.match(CARD, /isPhone && \(\s*<Sheet open=\{open\}/);
});

test("Deals: the deal's window follows the one record-window rule", () => {
  assert.match(WINDOW, /<IadmModal[\s\S]*product="spark"[\s\S]*eyebrow=\{DEAL_WORDS\.windowEyebrow\}[\s\S]*size="info"/);
  assert.match(WINDOW, /<RecordWindowFooter\s+product="spark"/);
  assert.match(WINDOW, /tone: "accent", onClick: run\(next\.action\)/, "the next step is the one accent button");
  assert.match(WINDOW, /tone: k === "lost" \? "danger" : undefined/, "Lost sits on the left");
  assert.match(DEALS, /onClick=\{\(\) => setOpenDealId\(d\.id\)\}/, "a click on a card opens it");
  assert.match(DEALS, /onRowClick=\{\(d\) => setOpenDealId\(d\.id\)\}/, "a click on a list row opens it");
});

// ── RR-k1 Lead Inbox ────────────────────────────────────────────────────────
test("Lead Inbox page: every tab, its (?) and its address are still there", () => {
  check([
    ["Lead Inbox tab", "page tab", INBOX_LIB, /PAGE_TABS[^\n]*"inbox", "saved"/],
    ["Saved Searches tab (lead-search businesses only)", "page tab", INBOX, 'PAGE_TABS.filter((t) => t !== "saved" || leadgen.allowed === true)'],
    ["Suppressed Domains", "Lead settings", INBOX, '{settingsTab === "suppressed" && <SuppressedDomainsTab />}'],
    ["Territories", "Lead settings", INBOX, '{settingsTab === "territories" && <TerritoriesTab />}'],
    ["Billing", "Lead settings", INBOX, '{settingsTab === "billing" && <BillingTab />}'],
    ["each tab's (?) explainer", "beside each tab, on the page and in Lead settings", INBOX, /onClick=\{\(\) => setInfoOpenFor\(t\)\}[\s\S]*TAB_INFO\[infoOpenFor\]\.body/],
    ["?tab= opens a tab (old addresses too)", "?tab=suppressed|territories|billing opens Lead settings", INBOX, /isSettingsTab\(asked\) \? asked : null/],
    ["?tab= follows the tab", "same", INBOX, 'url.searchParams.set("tab", shown)'],
    ["Conversations", "header", INBOX, '"/app/services/spark_conversations"'],
    ["lead-gen terms", "header", INBOX, "<LeadGenTermsLink />"],
    ["New B2B Lead Run", "header, primary", INBOX, /variant="primary" onClick=\{\(\) => navigate\(NEW_SEARCH_PATH\)\}/],
  ]);
});

test("Lead Inbox tab: every banner, chip, button, column, action and window is still there", () => {
  check([
    ["room in the inbox (60/75/90%) and Move untouched leads", "Details", INBOX, /<SparkCapacityBanner[\s\S]*Move untouched leads/],
    ["Last re-scored", "Details (and the line's tone)", INBOX, "Last re-scored {lastRescoredAt.toLocaleDateString()}"],
    ["N new since your last visit (mark as seen)", "the line, and Details", INBOX, /data-lead-mark-seen[\s\S]*new leads since your last visit/],
    ["the run banner: delivered, cached, flagged, skipped, not checked, stop sentence, dismiss", "Details", INBOX, /complete: [\s\S]*cached[\s\S]*flagged for review[\s\S]*Skipped:[\s\S]*run-not-checked[\s\S]*run-diminishing-returns[\s\S]*Under-delivered[\s\S]*dismissRecentRun/],
    ["Hot / Warm / Cold with the server's counts", "pills on the page", INBOX_LIB, /\["all", "hot", "warm", "cold"\]/],
    ["Show: All / Verified only / Failed verification", "Filters (pills on the page without scoring)", INBOX, /Verified only[\s\S]*Failed verification/],
    ["Source chips", "Filters", INBOX, ">All sources</FilterChip>"],
    ["Lifecycle status chips with counts", "Filters", INBOX, "Any lifecycle status</FilterChip>"],
    ["Fit chips (Pro)", "Filters", INBOX, "data-lead-fit-chips"],
    ["Flagged for review", "Filters", INBOX, 'dataTour="lead-flagged-chip"'],
    ["search", "filter bar", INBOX, 'searchPlaceholder="Search business, domain, email…"'],
    ["Export (the filters applied)", "filter bar", INBOX, /onClick=\{onExport\}[\s\S]{0,300}data-lead-export/],
    ["the stage notice", "above the list", INBOX, "data-lead-stage-notice"],
    ["bulk: cost line, Move to contacts, Modify lifecycle, Add to call list, Check fit, Clear", "the one bulk bar", INBOX, /<BulkBar count=\{picked\.size\}[\s\S]*data-lead-fit-cost[\s\S]*data-bulk-stage[\s\S]*data-bulk-call-list[\s\S]*data-bulk-fit-check[\s\S]*data-bulk-move/],
    ["12 columns (pick, Business, Score, Fit, Email, Phone, City, Lifecycle status, Source, Found, Verified, Actions)", "the shared table", INBOX, /header: "Business"[\s\S]*header: "Score"[\s\S]*header: "Fit"[\s\S]*header: "Email"[\s\S]*header: "Phone"[\s\S]*header: "City"[\s\S]*header: "Lifecycle status"[\s\S]*header: "Source"[\s\S]*header: "Found"[\s\S]*header: "Verified"[\s\S]*header: "Actions"/],
    ["sorts: score, fit, found (newest), verified", "column heads", INBOX, "setSortMode(leadSortFromHeader(st))"],
    ["row badges: Review, Flagged, Cached, Locked", "Business column", INBOX, /Review<\/span>[\s\S]*Flagged for review[\s\S]*Cached<\/span>[\s\S]*Locked/],
    ["masked email and phone note", "Email and Phone columns", INBOX, "Pay the invoice to view"],
    ["Verified, Failed, Unverified, not yet verified", "Verified column", INBOX, /Verified\n?[\s\S]*Failed\n?[\s\S]*Unverified[\s\S]*Not yet verified/],
    ["row menu (7)", "row menu and phone sheet", INBOX, /key: "move"[\s\S]*key: "deal"[\s\S]*key: "call"[\s\S]*key: "fit"[\s\S]*key: "stage"[\s\S]*key: "suppress"[\s\S]*key: "dismiss"/],
    ["phone: Call / Text / Email", "phone card", INBOX, "<ContactActions phone={l.phone} email={l.email} compact />"],
    ["empty: no leads yet, with New B2B Lead Run", "empty card", INBOX, /<EmptyState\s+title=\{LEAD_INBOX_WORDS\.emptyTitle\}/],
    ["empty: nobody matches these filters / no match for the search", "grey line", INBOX, /LEAD_INBOX_WORDS\.noMatch\) : `No leads match "\$\{search\}"\.`/],
    ["pager", "shared pager", INBOX, /<Pager page=\{page\} total=\{meta\.total\} perPage=\{50\}/],
    ["the lead window", "row click", INBOX, "<SparkLeadModal"],
    ["Make them a Prospect too? and Set the stage", "dialogs", INBOX, /<MoveToContactsDialog[\s\S]*<SetStageDialog/],
    ["Suppress asks first", "the platform's question", INBOX, "<ConfirmDialog ask={suppressAsk}"],
    ["Move untouched leads out: count, Move to Contacts, Remove, result", "its window", INBOX, /title="Move untouched leads out"[\s\S]*Move to Contacts[\s\S]*Remove[\s\S]*coldResult/],
    ["?lead= opens that lead", "same", INBOX, 'new URLSearchParams(window.location.search).get("lead")'],
    ["?verified= follows the Show chip", "same", INBOX, 'url.searchParams.set("verified", verifiedFilter)'],
  ]);
});

test("the lead window keeps every tab and Actions row and gains the standard footer", () => {
  const tabList = MODAL.slice(MODAL.indexOf('{ key: "overview"'), MODAL.indexOf("] as Array<{ key: Tab"));
  assert.deepEqual([...tabList.matchAll(/\{ key: "(\w+)"/g)].map((m) => m[1]), ["overview", "contacts", "notes", "conversation", "textscalls", "responder", "activity", "actions"]);
  for (const title of ['title="Move to contacts"', 'title="Modify lifecycle"', 'title="Block email domain"', "LEAD_SPAM_TITLE", 'title="Dismiss"']) assert.ok(MODAL.includes(title), title);
  assert.match(MODAL, /<RecordWindowFooter\s+product="spark"/);
  assert.match(MODAL, /key: "move"[^\n]*tone: "accent"/, "Move to contacts is the next step");
  assert.match(MODAL, /key: "suppress"[^\n]*tone: "danger"/);
  assert.match(MODAL, /key: "dismiss"[^\n]*tone: "danger"/);
  assert.match(MODAL, /key: "spam"[^\n]*inMore: true/);
  assert.doesNotMatch(MODAL, /\bconfirm\(/, "Suppress asks with the platform's question");
});

// ── PBP-46 Senders, PBP-44 phone rows ───────────────────────────────────────
test("Senders, Property Maps, Approvals and Insights keep every feature", () => {
  check([
    ["Senders: header line", "counts the addresses and names the cold domain", SENDERS, "senderHeaderLine(senders, coldState)"],
    ["Senders: Check deliverability, Add sender", "header", SENDERS, /Check deliverability[\s\S]*data-tour="sender-add"/],
    ["Senders: the cold email card and the walkthrough", "same", SENDERS, /<SendingDomainCard onState=\{setColdState\} \/>[\s\S]*<LeadJourneyWalkthrough \/>/],
    ["Senders: addresses, domains, the detail", "same", SENDERS, /Your sending addresses[\s\S]*Domains they send from[\s\S]*pickSenderHint\(listBeside\)/],
    ["Property Maps: six columns, Open, Start a quote", "shared table (cards on a phone)", MAPS, /key: "property"[\s\S]*key: "who"[\s\S]*key: "measured"[\s\S]*key: "used"[\s\S]*key: "on"[\s\S]*key: "actions"[\s\S]*data-property-map-open[\s\S]*data-property-map-start-quote/],
    ["Property Maps: find, not in a quote, empty words, Show more", "same", MAPS, /data-property-maps-find[\s\S]*data-property-maps-unquoted[\s\S]*W\.emptyFiltered : W\.empty[\s\S]*data-property-maps-more/],
    ["Approvals: four tiles, five filters", "same", APPROVALS, /\["pending", "approved", "declined", "cancelled"\][\s\S]*\["all", "pending", "approved", "declined", "cancelled"\]/],
    ["Approvals: seven columns, a click opens the request", "shared table", APPROVALS, /header: "Status"[\s\S]*header: "Title"[\s\S]*header: "Resource"[\s\S]*header: "Requested by"[\s\S]*header: "Requested at"[\s\S]*header: "Decided"[\s\S]*onRowClick=\{\(row\) => setSelected\(row\)\}/],
    ["Insights: every tile, slicer and footer", "on screen on a phone (no sideways strip)", BI, /tiles\.map\(\(t, i\) => <KpiTile[\s\S]*<Seg label="Date range"[\s\S]*<Seg label="Compare to"/],
  ]);
});
