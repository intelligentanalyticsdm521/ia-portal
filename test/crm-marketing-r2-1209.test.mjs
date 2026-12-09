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
  assert.match(page, /callCountWords\(rows\.map/);
  assert.doesNotMatch(page, /to make\$\{filtersSet/);
});

test("1 Call list rows are compact: one-line cells, so all seven are on one screen", () => {
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /data-call-compact/);
  assert.match(page, /flex flex-nowrap whitespace-nowrap|flex-nowrap items-center gap-x-1\.5 whitespace-nowrap/);
  assert.match(page, /data-call-outcomes/);
  assert.match(page, /flex flex-nowrap gap-1 whitespace-nowrap/);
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
  assert.equal(a.more, 12);
  const b = pickerPeople(people, "p1");
  assert.equal(b.shown.length, 20);
  assert.equal(b.recent, false);
  assert.match(recentPeopleWords(12), /Most recent 8\. Type a name or email to find any of the other 12\./);
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /autoFocus data-tour="deal-person-search"/);
  assert.match(page, /pickerList\.shown\.map/);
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
  assert.deepEqual(cardFor(m, { product: "spark" }).buttons.map((b) => b.label), ["Use Jordan Price (existing)", "Open it"]);
  assert.equal(cardFor({ ...m, name: null }, { product: "spark" }).buttons[0].label, "Use this record (existing)");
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
  assert.match(src("src/help/howto/set-up-lead-gen.ts"), /7 calls overdue, none due today/);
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
