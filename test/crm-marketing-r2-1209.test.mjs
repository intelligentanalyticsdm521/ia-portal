// Codex SPARK regrade (CRM & Marketing r2, 9 Dec 2026): the seven findings under 4.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/crm-marketing-r2-1209.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { callCountWords } from "../src/lib/callList.ts";
import { WAITING_CONVERSATIONS_PATH, WAITING_INQUIRIES_PATH, conversationRows, inquiryRows, mergeWaiting, waitingWords } from "../src/lib/waitingOnReply.ts";
import { primaryPills, waitingLeadIds, WAITING_PILL, WEBSITE_SOURCE_KEYS, websiteInquiryCounts } from "../src/lib/leadInboxView.ts";
import { pickerPeople, recentPeopleWords, dealMadeWords, RECENT_PEOPLE_COUNT } from "../src/lib/salesBoard.ts";
import { groupRecipientLists, isArgusMadeList } from "../src/lib/campaignAudience.ts";
import { cardFor } from "../src/lib/customers/duplicateModel.ts";
import { lastCallWords } from "../src/lib/salesGrowth.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = new Date(2026, 11, 9, 10, 0, 0).getTime();
const day = (n) => new Date(2026, 11, 9 + n, 9, 0, 0).toISOString();

test("1 Call list heading says it by due status and agrees with the Due filter", () => {
  const seven = Array.from({ length: 7 }, (_, i) => day(-(i + 2)));
  assert.equal(callCountWords(seven, NOW), "7 calls overdue, none due today");
  assert.equal(callCountWords([day(-1)], NOW), "1 call overdue, none due today");
  assert.equal(callCountWords([day(0), day(0), day(3)], NOW), "2 calls due today, 1 later");
  assert.equal(callCountWords([day(-1), day(0), day(0)], NOW), "1 call overdue, 2 due today");
  assert.equal(callCountWords([], NOW), "No calls to make");
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /callTodayWords\(rows\.map/);
  assert.doesNotMatch(page, /to make\$\{filtersSet/);
});

test("1 Call list rows are compact: one-line cells, so all seven are on one screen", () => {
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /data-call-compact/);
  assert.match(page, /flex flex-nowrap whitespace-nowrap|flex-nowrap items-center gap-x-1\.5 whitespace-nowrap/);
  assert.match(page, /data-call-outcomes/);
  assert.match(page, /hidden flex-nowrap gap-1 whitespace-nowrap 2xl:flex/);
  assert.match(page, /px-3 py-1\.5/);
});

test("2 Lead Inbox: Waiting on your reply is the first pill, with its number, even at 0", () => {
  const pills = primaryPills(true, { all: 247, hot: 52, warm: 66, cold: 129 }, { count: 7 }, { count: 1 });
  assert.deepEqual(pills.slice(0, 2).map((p) => [p.key, p.label, p.count]), [[WAITING_PILL, "Waiting on your reply", 1], ["all", "All", 247]]);
  assert.equal(primaryPills(true, null, undefined, { count: 0 })[0].count, 0);
  assert.equal(primaryPills(false, null, undefined, { count: 2 })[0].key, WAITING_PILL, "without scoring too");
  assert.equal(primaryPills(true, null).some((p) => p.key === WAITING_PILL), false, "the plain call is unchanged");
});

test("2 the waiting leads are the ones with an unread conversation, once each", () => {
  assert.deepEqual(waitingLeadIds([
    { unread: true, lead_id: 11573 }, { unread: true, lead_id: 11573 }, { unread: false, lead_id: 11230 },
    { unread: true, lead_id: null }, { unread: true, lead_id: 7761 }, { unread: true },
  ]), [11573, 7761]);
  assert.deepEqual(waitingLeadIds(null), []);
});

test("2 the Lead Inbox asks the list for those leads (?ids=) and the page says so when nobody waits", () => {
  const page = src("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(page, /qs\.set\("ids", waitingIds\.length \? waitingIds\.join\(","\) : "0"\)/);
  assert.match(page, /WAITING_CONVERSATIONS_PATH/);
  assert.match(page, /WAITING_INQUIRIES_PATH/);
  assert.match(page, /waitingOnly \? WAITING_NONE_WORDS/);
});

test("2 Website inquiries counts the website_form source too (the key the website's forms really write)", () => {
  assert.ok(WEBSITE_SOURCE_KEYS.includes("website_form"));
  assert.deepEqual(websiteInquiryCounts({ website_form: 4, web_chat: 2, arion_form: 1, hunter_discover: 28 }), { keys: ["website_form", "web_chat", "arion_form"], count: 7 });
});

test("2 Conversations says waiting on your reply, not unread", () => {
  const page = src("src/pages/spark/SparkConversationsPage.tsx");
  assert.match(page, /\$\{counts\.total\} waiting on your reply/);
  assert.match(page, /Waiting on your reply\s*<\/FilterChip>/);
  assert.doesNotMatch(page, /Unread only/);
});

test("3 the deal picker opens on the eight most recent people, search finds everyone", () => {
  const people = Array.from({ length: 20 }, (_, i) => ({ id: i, name: `P${i}`, at: new Date(2026, 10, 1 + i).toISOString() }));
  const a = pickerPeople(people, "");
  assert.equal(a.shown.length, RECENT_PEOPLE_COUNT);
  assert.equal(a.shown[0].id, 19, "newest first");
  assert.equal(a.recent, true);
  assert.equal(a.more, 15);
  const b = pickerPeople(people, "p1");
  assert.equal(b.shown.length, 20);
  assert.equal(b.recent, false);
  assert.match(recentPeopleWords(12), /Your 5 most recent customers\. Type a name or email to find any of the other 12\./);
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /autoFocus data-tour="deal-person-search"/);
  assert.match(page, /groupByOpenDeal\(pickerList\.shown/);
});

test("3 after Make the deal the board scrolls to the new deal, rings it and says where it is", () => {
  assert.equal(dealMadeWords("Spring Cleanup", "Lead"), 'Made the deal "Spring Cleanup" in Lead. It is highlighted on the board.');
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /setFreshDealId\(madeId\)/);
  assert.match(page, /scrollIntoView/);
  assert.match(page, /askedDeal === d\.id \|\| freshDealId === d\.id/);
});

test("4 Recipients: smart audiences on top, your lists, then ARGUS's dated lists, newest of each name", () => {
  const lists = [
    { id: 3, name: "ARGUS: Customers 2026-12-09", created_at: "2026-12-09T10:00:00Z" },
    { id: 2, name: "ARGUS: Customers 2026-12-09", created_at: "2026-12-09T09:00:00Z" },
    { id: 1, name: "ARGUS: Customers 2026-12-09", created_at: "2026-12-09T08:00:00Z" },
    { id: 9, name: "Win-back cohort" },
    { id: 8, name: "DEV smoke list" },
  ];
  const g = groupRecipientLists(lists, "");
  assert.deepEqual(g.own.map((l) => l.id), [8, 9].sort((a, b) => lists.find((l) => l.id === a).name.localeCompare(lists.find((l) => l.id === b).name)));
  assert.deepEqual(g.argus.map((l) => l.id), [3]);
  assert.equal(g.hidden, 2);
  assert.deepEqual(groupRecipientLists(lists, 1).argus.map((l) => l.id), [3, 1], "the list already picked is always offered");
  assert.equal(isArgusMadeList("ARGUS: Everyone 2026-12-09"), true);
  assert.equal(isArgusMadeList("My ARGUS list"), false);
  const modal = src("src/components/spark/SparkCampaignComposerModal.tsx");
  const at = (s) => modal.indexOf(s);
  assert.ok(at('<optgroup label="Smart audiences">') > 0 && at('<optgroup label="Smart audiences">') < at('<optgroup label="Your lists">'));
  assert.ok(at('<optgroup label="Your lists">') < at("Made by ARGUS"));
});

test("5 Campaigns > Sent opens newest first and the Last sent heading shows the arrow", () => {
  const page = src("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(page, /status === "sent" \? \{ key: "lastSent", direction: "desc" \}/);
  assert.match(page, /sort=\{effectiveSort\}/);
});

test("6 the same-email match names the person to use", () => {
  const m = { case: "already_customer", slot: "person", kind: "person", id: 4, name: "Jordan Price", email: "jordan.price@example.com" };
  assert.deepEqual(cardFor(m, { product: "spark" }).buttons.map((b) => b.label), ["Add these details to Jordan Price", "Open it"]);
  assert.equal(cardFor({ ...m, name: null }, { product: "spark" }).buttons[0].label, "Add these details to this record");
  assert.equal(cardFor(m, { product: "oliver" }).buttons[0].label, "Use Jordan Price (existing)");
});

test("7 the call form opens with the last call and its next step", () => {
  const calls = [
    { outcome: "connected", next_step: "Follow up next week to send the quote", created_at: "2026-12-08T10:00:00" },
    { outcome: "voicemail", next_step: null, created_at: "2026-12-01T10:00:00" },
  ];
  assert.equal(lastCallWords(calls), "Last call: Connected, Dec 8. Next: Follow up next week to send the quote");
  assert.equal(lastCallWords([{ outcome: "voicemail", created_at: "2026-12-01T10:00:00" }]), "Last call: Voicemail, Dec 1.");
  assert.equal(lastCallWords([]), null);
  const d = src("src/components/spark/salesGrowth/DealOutreachDrawer.tsx");
  assert.match(d, /data-call-last/);
  assert.ok(d.indexOf("data-call-last") < d.indexOf("data-call-dial"), "above the dial button and the log");
});

test("Gate B: the How Tos and Tours carry the new words", () => {
  assert.match(src("src/help/howto/set-up-lead-gen.ts"), /Who to call today: 7 calls \(7 overdue, none due today\)/);
  assert.match(src("src/help/howto/first-lead-run.ts"), /Waiting on your reply is the first pill/);
  assert.match(src("src/help/howto/spark-basics.ts"), /Waiting on your reply/);
  assert.match(src("src/help/howto/pipeline-deals.ts"), /eight people added most recently/);
  assert.match(src("src/help/howto/pipeline-deals.ts"), /Last call line/);
  assert.match(src("src/help/howto/email-campaign.ts"), /Smart audiences/);
  assert.match(src("src/journeys/content/sparkPages.ts"), /Waiting on your reply, shows who has not had your answer/);
});

test("follow-up 1: one rule for who is waiting: an unread conversation OR an unanswered website inquiry, same leads on Home and the Lead Inbox", () => {
  assert.equal(WAITING_INQUIRIES_PATH, "/api/v1/leads?awaiting_reply=1&limit=100");
  assert.equal(WAITING_CONVERSATIONS_PATH, "/api/v1/conversations/inbox?unread=1&limit=100");
  const convs = [{ key: "chat:1", who: "Sam", preview: null, channel: "web_chat", unread: true, lead_id: 11573, last_activity_at: "2026-12-08T10:00:00Z" },
    { key: "chat:2", who: "Dana", preview: null, channel: "web_chat", unread: false, lead_id: 11230, last_activity_at: "2026-12-07T10:00:00Z" }];
  const inquiries = [{ id: 11573, first_name: "Sam", last_name: "Test", intake_message: "Please call me", created_at: "2026-12-01T10:00:00Z" },
    { id: 13709, business_name: "Bea Booked", intake_message: "Please call me", created_at: "2026-10-20T18:39:00Z" }];
  const ids = waitingLeadIds(convs, inquiries);
  assert.deepEqual(ids, [11573, 13709], "a lead in both is counted once; a read conversation alone is not waiting");
  const rows = mergeWaiting(conversationRows(convs), inquiryRows(inquiries));
  const homeLeads = rows.filter((r) => r.leadId).map((r) => r.leadId).sort();
  assert.deepEqual(homeLeads, [...ids].sort(), "Home's rows are the Lead Inbox's leads");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].who, "Bea Booked", "the one waiting longest first");
  assert.deepEqual(waitingWords(rows), { title: "2 people are waiting on your reply", words: "1 in Conversations, 1 in your Lead Inbox" });
  assert.match(src("src/components/WaitingOnReply.tsx"), /WAITING_INQUIRIES_PATH/);
  assert.match(src("src/pages/spark/SparkLeadInboxPage.tsx"), /waitingLeadIds\(conv, inq\)/);
});

test("follow-up 2: the Lead Inbox opens on Waiting on your reply when somebody waits, on All when nobody does", () => {
  const page = src("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(page, /if \(ids\.length > 0\) setWaitingOnly\(true\)/);
  assert.match(page, /if \(!ready \|\| !waitingReady\) return;/, "the first list waits for the first look, so it never flashes All");
  assert.match(page, /const \[waitingOnly, setWaitingOnly\] = useState\(false\)/, "All is the start, and Waiting only when the count is above 0");
  assert.match(page, /openedOnce\.current/, "only once: the owner's own pill choice stays");
});

// ---- Codex r3 (9 Dec 2026) ----
import { openingStatus } from "../src/lib/campaignListView.ts";
import { totalsTiles, DELIVERY_NOT_REPORTED_HINT } from "../src/lib/campaignWindow.ts";

test("r3 see-who-opened effort: Campaigns opens on Sent when anything was sent, else All", () => {
  assert.equal(openingStatus({ all: 5, draft: 2, ready: 1, sent: 2, archived: 0 }), "sent");
  assert.equal(openingStatus({ all: 3, draft: 3, ready: 0, sent: 0, archived: 0 }), "all");
  const page = src("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(page, /openingStatus\(campaignStatusCounts\(channelRows\)\)/);
  assert.match(page, /if \(!loadedOnce \|\| openedOn\.current\) return;/);
});

test("r3 see-who-opened trust: 0 delivered with no word from the mail service reads Not reported yet, with where it comes from", () => {
  const base = { people: 10, sent: 10, delivered: 0, bounced: 0, opened: 0, clicked: 0, replied: 0, unsubscribed: 0, tracked: 10, open_rate: 0, click_rate: 0 };
  const d = totalsTiles(base).find((t) => t.label === "Delivered");
  assert.equal(d.value, "Not reported yet");
  assert.equal(d.hint, DELIVERY_NOT_REPORTED_HINT);
  assert.match(DELIVERY_NOT_REPORTED_HINT, /webhook/);
  assert.equal(totalsTiles({ ...base, delivered: 9, bounced: 1 }).find((t) => t.label === "Delivered").value, "9", "a real count stays a count");
  assert.equal(totalsTiles({ ...base, bounced: 3 }).find((t) => t.label === "Delivered").value, "0", "the service did report (bounces), so 0 is a real 0");
  assert.equal(totalsTiles({ ...base, sent: 0, people: 0 }).find((t) => t.label === "Delivered").value, "0");
});

test("r3 see-who-opened layout: the list comes first, the performance chart after it", () => {
  const page = src("src/pages/spark/SparkCampaignsPage.tsx");
  assert.ok(page.indexOf("<DataTable") < page.indexOf("<EmbeddedReportChart"), "the list is above the chart");
  assert.ok(page.indexOf('<FilterBar') < page.indexOf("<EmbeddedReportChart"));
});

test("r3 call-list layout: a row leads with the person and the reason; secondary columns are smaller", () => {
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  const thead = page.slice(page.indexOf("<thead"), page.indexOf("</thead>"));
  assert.match(thead, />Who and why now</);
  assert.doesNotMatch(thead, />Why now</, "the reason is in the first column, not a column of its own");
  const who = page.slice(page.indexOf('data-call-why'), page.indexOf('data-call-why') + 40);
  assert.ok(page.indexOf("data-call-why") < page.indexOf("data-call-phone"), "the reason sits right under the name, before the phone");
  assert.equal((page.match(/data-call-secondary/g) || []).length, 3, "lifecycle, call and from are the small columns");
  assert.ok(who.length);
});

// ---- Codex r4 (9 Dec 2026) ----
import { callTodayWords, sortBy as sortCalls, CALL_TODAY_ORDER_WORDS, readFilters as readCallFilters } from "../src/lib/callList.ts";

test("r4 call-list: the heading answers Who to call today (overdue plus due today, then the count)", () => {
  const D = (n) => new Date(NOW + n * 86400000).toISOString();
  assert.equal(callTodayWords(Array.from({ length: 7 }, (_, i) => D(-(i + 2))), NOW), "Who to call today: 7 calls (7 overdue, none due today)");
  assert.equal(callTodayWords([D(-1), D(0), D(0), D(5)], NOW), "Who to call today: 3 calls (1 overdue, 2 due today), 1 later");
  assert.equal(callTodayWords([D(5)], NOW), "Who to call today: nobody is due, 1 later");
  assert.equal(callTodayWords([], NOW), "Who to call today: nobody, no calls to make");
  assert.match(src("src/pages/spark/SparkCallListPage.tsx"), /callTodayWords\(rows\.map/);
});

test("r4 call-list: Not a fit never ranks first; the order is said in words", () => {
  const row = (id, score, verdict, dueDays) => ({ task_id: id, contact_id: id, name: `P${id}`, score, last_engagement: null, due_at: new Date(NOW + dueDays * 86400000).toISOString(), priority: null, flow_name: null, fit: verdict ? { verdict, opener: null, reasons: [] } : null });
  const rows = [row(1, 90, "not_a_fit", -3), row(2, 40, "strong", -3), row(3, 60, null, -3), row(4, 99, "strong", 9)];
  assert.deepEqual(sortCalls(rows, "today", NOW).map((r) => r.task_id), [2, 3, 1, 4], "due first, then fit, a high-scoring Not a fit behind the others; later calls last");
  assert.deepEqual(sortCalls(rows, "score", NOW).map((r) => r.task_id)[0], 4, "Sort by Score still works as before");
  assert.equal(readCallFilters("").sort, "today", "opens on Call today first");
  assert.match(CALL_TODAY_ORDER_WORDS, /^Sorted by: overdue and due today first, then fit/);
  assert.match(src("src/pages/spark/SparkCallListPage.tsx"), /data-call-order/);
});

test("r4 find-new-leads: the lead's message is the first block of the Overview", () => {
  const m = src("src/components/spark/SparkLeadModal.tsx");
  const overview = m.slice(m.indexOf('{tab === "overview" && lead && ('));
  const at = overview.indexOf('data-testid="lead-intake-message"');
  assert.ok(at > 0);
  assert.ok(at < overview.indexOf('label="Person"'), "before the person and business fields");
  assert.ok(at < overview.indexOf('Is it a fit'), "before the fit panel and the score");
  assert.equal((m.match(/What they told you/g) || []).length, 1, "once, not copied");
});

import { listPickerMatches, LIST_PICKER_MATCHES } from "../src/lib/customers/listPicker.ts";
import { savesOnPress } from "../src/lib/customers/duplicateModel.ts";

test("r4 add-a-contact: Add to lists is a search with chips, not every list as a button", () => {
  const lists = Array.from({ length: 120 }, (_, i) => ({ id: i + 1, name: i % 2 ? `ARGUS: Customers 2026-12-${String(i % 28 + 1).padStart(2, "0")}` : `Garden club ${i}` }));
  const none = listPickerMatches(lists, "", []);
  assert.equal(none.shown.length, LIST_PICKER_MATCHES);
  assert.equal(none.shown.length + none.more, 60 + 14, "lists that share a name show once");
  assert.deepEqual(listPickerMatches(lists, "garden 10", []).shown.map((l) => l.id).slice(0, 2), [11, 101]);
  assert.equal(listPickerMatches(lists, "GARDEN", [1]).shown.some((l) => l.id === 1), false, "a picked list leaves the matches (it is a chip)");
  assert.equal(listPickerMatches(lists, "zzz", []).shown.length, 0);
  const ui = src("src/components/customers/SparkExtras.tsx");
  assert.match(ui, /data-testid="add-lists-search"/);
  assert.match(ui, /data-testid="add-lists-chips"/);
  assert.doesNotMatch(ui, /lists\.map\(\(l\) =>/, "the whole list is never drawn");
});

test("r4 add-a-contact: pressing 'Add these details' on a same-email match IS the save (one save)", () => {
  const m = { case: "already_customer", slot: "person", kind: "person", id: 4, name: "Jordan Price" };
  assert.equal(savesOnPress(m, "use"), true);
  assert.equal(savesOnPress({ ...m, case: "spark_contact" }, "use"), true);
  assert.equal(savesOnPress({ ...m, case: "same_phone" }, "same_person"), false, "a phone-only match never saves by itself");
  assert.equal(savesOnPress(m, "different"), false);
  const d = src("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /savesOnPress\(m, a\)/);
  assert.match(d, /void save\(next\)/);
  assert.doesNotMatch(src("src/lib/customers/duplicateModel.ts"), /"create_anyway"\s*,\s*"Create new anyway"/, "17 Nov: still no Create new anyway");
});

import { dealViewPills, isNewLeadDeal, dealMadeCard } from "../src/lib/salesBoard.ts";

test("r4 deals: a New leads view, with its count", () => {
  const deals = [
    { id: 1, status: "open", person_kind: "lead_inbox", title: "A", value: 100 },
    { id: 2, status: "open", person_kind: "contact", title: "B", value: 200 },
    { id: 3, status: "won", person_kind: "lead_inbox", title: "C", value: 300 },
  ];
  assert.deepEqual(dealViewPills(deals), [{ key: "all", label: "All deals", count: 2 }, { key: "new_leads", label: "New leads", count: 1 }]);
  assert.equal(isNewLeadDeal(deals[0]), true);
  assert.equal(isNewLeadDeal(deals[1]), false);
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /dealViewPills\(deals\)/);
  assert.match(page, /dealsShow === "all" \|\| isNewLeadDeal\(d\)/);
});

test("r4 deals: stage headers stay visible and carry count and value; cards are two lines", () => {
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /sticky top-0 z-10[^"]*" data-stage-header/);
  assert.match(page, /data-stage-count>\{open\.length\} · \{money\(totalVal\)\}/);
  const card = page.slice(page.indexOf("data-deal-card={d.id}"), page.indexOf("<DealSignalChips"));
  assert.equal((card.match(/<div className="(?:flex items-baseline|flex items-center)/g) || []).length, 2, "two lines: deal and amount, then person, close date, win chance, owner");
  assert.doesNotMatch(card, /flex flex-wrap items-center gap-x-2 text-xs/, "the old third row is gone");
});

test("r4 deals: after Make the deal, a focused confirmation with the lead, amount and stage", () => {
  const c = dealMadeCard({ title: "Spring cleanup", person: "Ada Lane (Lead Inbox)", amount: 1500, stage: "Proposal" });
  assert.equal(c.heading, "Deal made: Spring cleanup");
  assert.deepEqual(c.rows.map((r) => r.label), ["For", "Amount", "Stage"]);
  assert.equal(c.rows[0].value, "Ada Lane (Lead Inbox)");
  assert.match(c.rows[1].value, /1,500/);
  assert.equal(c.rows[2].value, "Proposal");
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /setMadeDeal\(\{ id: madeId/);
  assert.match(page, /data-deal-made=\{madeDeal\.id\}/);
});

// ---- Codex r5 (9 Dec 2026) ----
import { displayPhone } from "../src/lib/formatPhone.ts";
import { savedOpenLink, ADD_DOORS } from "../src/lib/customers/addCustomerModel.ts";
import { openDealsWords } from "../src/lib/salesBoard.ts";
import { dealActionLabel, dealNextStep } from "../src/lib/dealCard.ts";
import { newestWaitingLead } from "../src/lib/waitingOnReply.ts";
import { foundWords } from "../src/lib/leadInboxView.ts";
import { latestSendSummary } from "../src/lib/campaignListView.ts";
import { deliveryNote } from "../src/lib/campaignWindow.ts";

test("r5 add-a-contact: the phone shown is never cut into a wrong shape (table)", () => {
  const table = [
    ["555-0142", "555-0142"], ["5550142", "555-0142"], ["(555) 014-2", "555-0142"], ["555 0142", "555-0142"],
    ["5555550142", "(555) 555-0142"], ["555-555-0142", "(555) 555-0142"], ["(555) 555-0142", "(555) 555-0142"],
    ["12345", "12345"], ["+44 20 7946 0958", "+44 20 7946 0958"], ["555-0142 ext 4", "555-0142 ext 4"], ["", ""], ["call after 5", "call after 5"],
  ];
  for (const [typed, shown] of table) assert.equal(displayPhone(typed), shown, `"${typed}"`);
  for (const f of ["src/components/spark/SparkContactModal.tsx", "src/components/customers/ContactPointsCard.tsx"]) assert.match(src(f), /displayPhone\(/, f);
});

test("r5 add-a-contact: the Saved drawer has Open <name>, straight to the profile", () => {
  const spark = ADD_DOORS.spark_contacts || Object.values(ADD_DOORS).find((d) => d.product === "spark");
  assert.deepEqual(savedOpenLink(spark, { kind: "person", contact_id: 77 }, "Jordan Price"), { label: "Open Jordan Price", to: "/app/services/spark_contacts?contactId=77" });
  assert.equal(savedOpenLink(spark, { kind: "company", account_id: 5 }, "Northgate").to, "/app/services/spark_accounts?company=5");
  assert.equal(savedOpenLink(spark, { kind: "person" }, "X"), null);
  assert.match(src("src/components/customers/AddCustomerDrawer.tsx"), /data-testid="add-open-saved"/);
});

test("r5 follow-up-a-lead: Log a call is on the card and the window; Make a proposal asks first, has Undo, and Open deal is separate", () => {
  assert.equal(dealActionLabel("call", {}), "Log a call");
  assert.equal(dealNextStep({}, "viewed_again").label, "Log a call");
  const card = src("src/components/spark/sales/DealCardActions.tsx");
  assert.match(card, /data-deal-log-call=\{deal\.id\}/);
  assert.match(card, /data-deal-open=\{deal\.id\}/);
  const drawer = src("src/components/spark/salesGrowth/DealOutreachDrawer.tsx");
  assert.match(drawer, /data-call-just-logged/);
  assert.match(src("src/lib/salesGrowth.ts"), /logSaved: "Call logged\./);
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /case "proposal": askProposal\(d\)/);
  assert.match(page, /This moves \{\(confirmProposal\.person_name/);
  assert.match(page, /data-proposal-undo/);
  assert.match(page, /data-proposal-open-deal/);
  assert.match(page, /undo-proposal-person/);
});

test("r5 start-a-deal: the picker row shows the person's open deals before Make the deal", () => {
  const deals = [{ id: 1, status: "open", lead_id: 9, title: "Spring cleanup", value: 1200 }, { id: 2, status: "won", lead_id: 9, title: "Old", value: 5 }, { id: 3, status: "open", contact_id: 4, title: "A", value: 10 }, { id: 4, status: "open", contact_id: 4, title: "B", value: 20 }];
  assert.equal(openDealsWords(deals, { kind: "lead", id: 9 }), "1 open deal: Spring cleanup $1,200");
  assert.equal(openDealsWords(deals, { kind: "contact", id: 4 }), "2 open deals: A $10 and 1 more");
  assert.equal(openDealsWords(deals, { kind: "lead", id: 99 }), "");
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /data-person-open-deals/);
  assert.match(page, /data-picked-open-deals/);
});

test("r5 find-new-leads: Home links the newest waiting lead; the inbox says how long ago it was found", () => {
  const rows = [{ key: "a", from: "inquiry", leadId: 11, who: "Old", what: "", when: "2026-10-01T00:00:00Z", href: "/x" }, { key: "b", from: "conversation", leadId: 12, who: "New", what: "", when: "2026-12-08T00:00:00Z", href: "/x" }, { key: "c", from: "request", who: "Req", what: "", when: "2026-12-09T00:00:00Z", href: "/x" }];
  assert.deepEqual(newestWaitingLead(rows), { leadId: 12, who: "New", to: "/app/services/spark_lead_inbox?lead=12" });
  assert.equal(newestWaitingLead([rows[2]]), null);
  assert.match(src("src/components/WaitingOnReply.tsx"), /Newest lead waiting/);
  const NOW = Date.parse("2026-12-09T12:00:00Z");
  assert.equal(foundWords("2026-12-09T01:00:00Z", NOW), "today");
  assert.equal(foundWords("2026-12-08T01:00:00Z", NOW), "yesterday");
  assert.equal(foundWords("2026-12-04T01:00:00Z", NOW), "5 days ago");
  assert.equal(foundWords("2026-11-14T01:00:00Z", NOW), "3 weeks ago");
  assert.equal(foundWords("2026-10-05T18:00:00Z", NOW), "2 months ago");
  assert.match(src("src/pages/spark/SparkLeadInboxPage.tsx"), /data-lead-found/);
});

test("r5 see-who-opened: the Sent list has the newest send summarized on top; Delivered not reported is explained plainly", () => {
  const rows = [{ id: 1, name: "Old", nums: { sent: 5, opened: 1, clicked: 0, tracked: 5, lastSentAt: "2026-10-01T10:00:00Z" } }, { id: 2, name: "Newest", nums: { sent: 10, opened: 2, clicked: 1, tracked: 10, lastSentAt: "2026-10-22T10:00:00Z" } }, { id: 3, name: "Draft", nums: { sent: 0, opened: 0, clicked: 0, tracked: null, lastSentAt: null } }];
  const s = latestSendSummary(rows);
  assert.equal(s.id, 2);
  assert.match(s.text, /^Newest send: Newest, Oct 22, 2026\. 10 sent, 2 opened, 1 clicked\.$/);
  assert.equal(latestSendSummary([rows[2]]), null);
  const note = deliveryNote({ people: 10, sent: 10, delivered: 0, bounced: 0, opened: 0, clicked: 0, unsubscribed: 0, tracked: 10, open_rate: 0, click_rate: 0 });
  assert.match(note, /a 0 cannot tell unread from not delivered/);
  assert.equal(deliveryNote({ people: 10, sent: 10, delivered: 9, bounced: 1, opened: 0, clicked: 0, unsubscribed: 0, tracked: 10, open_rate: 0, click_rate: 0 }), null);
  assert.match(src("src/components/spark/SparkCampaignWindow.tsx"), /data-delivery-note/);
  assert.match(src("src/pages/spark/SparkCampaignsPage.tsx"), /data-latest-send/);
});

test("r5 call-list: filters fold on every screen, the table scrolls under a sticky header, the order line stays in view", () => {
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.doesNotMatch(page, /\{isPhone && \(\s*<button type="button" onClick=\{\(\) => setFiltersOpen/);
  assert.match(page, /\$\{!filtersOpen \? "hidden" : ""\}/);
  assert.match(page, /max-h-\[calc\(100vh-17rem\)\] overflow-auto/);
  assert.match(page, /<thead className="sticky top-0 z-10/);
  assert.ok(page.indexOf("data-call-order") < page.indexOf('id="call-filters-panel"'), "the order line is outside the folded panel");
});
