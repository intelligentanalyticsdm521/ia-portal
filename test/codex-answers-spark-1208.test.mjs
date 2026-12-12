// Brandon's answers, 8 Dec 2026 (BUILD_BRIEF_1208): SPARK items Q4, Q6, Q9, Q10, Q11, Q12, Q13, Q15 and the Codex re-test fixes.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/codex-answers-spark-1208.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initialAddState, ADD_DOORS, toSaveBody, typedNote } from "../src/lib/customers/addCustomerModel.ts";
import { allCustomersWords, allCustomersOptionLabel, allCustomersSendQuestion, ALL_CUSTOMERS_FILTERS, isAllCustomersSegment } from "../src/lib/campaignAudience.ts";
import { primaryPills, websiteInquiryCounts, leftThisMonthWords, summaryParts, coldLeadsLine } from "../src/lib/leadInboxView.ts";
import { followUpDaysOf, calledFollowUpNote, followUpSetWords, canFollowUp } from "../src/lib/callList.ts";
import { openedWords, clickedWords, appOriginOf, statusBadgeOf } from "../src/lib/campaignListRow.ts";
import { campaignStatusCounts, filterCampaigns } from "../src/lib/campaignListView.ts";
import { renewalsButtonWords, overdueDates } from "../src/lib/dealCard.ts";
import { senderHeaderLine } from "../src/lib/senderHeader.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Q4 New contact has a Notes box, saved with the contact (not sent in the customer body)", () => {
  const s = initialAddState(ADD_DOORS["spark-contacts"]);
  assert.equal(s.notes, "");
  assert.equal(typedNote({ ...s, notes: "  Prefers calls  " }), "Prefers calls");
  assert.equal("notes" in toSaveBody({ ...s, notes: "x" }, ADD_DOORS["spark-contacts"]), false);
  assert.match(src("src/components/customers/SparkExtras.tsx"), /data-testid="add-notes"/);
  const drawer = src("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(drawer, /\/api\/v1\/customers\/\$\{added\.kind\}\/\$\{noteOwner\}\/notes/);
  assert.match(drawer, /!oliver \? typedNote\(s\)/);
});

test("Q6 a deal's person name opens that person", () => {
  assert.match(src("src/components/spark/sales/DealWindow.tsx"), /data-deal-window-person-link/);
  const page = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /onOpenPerson=/);
  assert.match(page, /<SparkContactModal[\s\S]*contactId=\{openPerson\?\.kind === "contact"/);
  assert.match(page, /<SparkLeadModal[\s\S]*leadId=\{openPerson\?\.kind === "lead"/);
});

test("Q9 All customers in Recipients, with the count before sending", () => {
  assert.match(allCustomersWords(41), /^41 people will get this/);
  assert.match(allCustomersWords(1), /^1 person will get this/);
  assert.match(allCustomersWords(0), /nobody would get this/);
  assert.equal(allCustomersOptionLabel(null), "All customers");
  assert.equal(allCustomersOptionLabel(12), "All customers (12)");
  assert.equal(allCustomersSendQuestion(12), "Send this campaign now to all 12 of your customers?");
  assert.deepEqual(ALL_CUSTOMERS_FILTERS.rules[0].value, ["active_customer", "repeat_customer", "past_customer"]);
  assert.equal(isAllCustomersSegment({ name: " all Customers " }), true);
  const c = src("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(c, /data-all-customers-count/);
  assert.match(c, /\/api\/v1\/segments\/preview/);
  assert.match(c, /payload\.recipient_segment_id = allSegId/);
});

test("Q10 Website inquiries pill apart from the B2B prospects", () => {
  const w = websiteInquiryCounts({ web_chat: 4, arion_form: 3, spark_leadgen: 90, brave_search: 5 });
  assert.deepEqual(w, { keys: ["web_chat", "arion_form"], count: 7 });
  const pills = primaryPills(true, { all: 100, hot: 1, warm: 2, cold: 3 }, w);
  assert.deepEqual(pills.at(-1), { key: "website", label: "Website inquiries", count: 7, title: pills.at(-1).title });
  assert.match(pills.find((p) => p.key === "cold").title, /Score under 55/);
  assert.equal(primaryPills(true, null, { count: 0 }).some((p) => p.key === "website"), false, "no pill when there are none");
  assert.equal(primaryPills(true, null).some((p) => "title" in p), false, "the plain call is unchanged");
  const page = src("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(page, /qs\.set\("source", websiteInquiries\.keys\.join\(","\)\)/);
});

test("Q11 Called with follow up in N days makes the lead's follow-up", () => {
  assert.equal(followUpDaysOf("7"), 7);
  assert.equal(followUpDaysOf(""), null);
  assert.equal(followUpDaysOf("0"), null);
  assert.equal(followUpDaysOf("900"), 365);
  assert.equal(calledFollowUpNote("Ada Lane", 1), "Called Ada Lane. Follow up in 1 day.");
  assert.match(followUpSetWords(7, Date.UTC(2026, 11, 8)), /^Follow-up set for Dec 1[45], in 7 days/);
  assert.equal(canFollowUp({ kind: "lead", lead_id: 3 }), true);
  assert.equal(canFollowUp({ kind: "contact", lead_id: null }), false);
  const page = src("src/pages/spark/SparkCallListPage.tsx");
  assert.match(page, /\/api\/v1\/leads\/\$\{t\.lead_id\}\/notes[\s\S]*follow_up_days: days/);
  assert.match(page, /outcome === "called" && canFollowUp\(t\)/);
});

test("Q12 the top line says how many new leads are left this month", () => {
  assert.equal(leftThisMonthWords(103), "103 left this month");
  assert.equal(leftThisMonthWords(0), "0 left this month");
  assert.equal(leftThisMonthWords(null), null);
  assert.ok(summaryParts({ total: 5, leftThisMonth: 103 }).includes("103 left this month"));
  assert.ok(!summaryParts({ total: 5 }).some((p) => /left this month/.test(p)));
  assert.match(src("src/pages/spark/SparkLeadInboxPage.tsx"), /"\/api\/v1\/usage"[\s\S]*lead_gen/);
});

test("Q13 counts beside the rates", () => {
  const n = { sent: 48, opened: 12, clicked: 3, tracked: 48, lastSentAt: null };
  assert.equal(openedWords(n), "12 opened (25%)");
  assert.equal(clickedWords(n), "3 clicked (6%)");
  assert.equal(openedWords({ ...n, sent: 0 }), "—");
  assert.equal(clickedWords({ ...n, tracked: 0 }), "Not tracked");
});

test("Q15 a draft from the owner's own AI app wears a small label", () => {
  assert.deepEqual(appOriginOf("Fall aeration (From ChatGPT)"), { label: "From ChatGPT", name: "Fall aeration" });
  assert.deepEqual(appOriginOf("Fall aeration (From Claude)"), { label: "From Claude", name: "Fall aeration" });
  assert.deepEqual(appOriginOf("Spring sale"), { label: null, name: "Spring sale" });
  assert.match(src("src/pages/spark/SparkCampaignsPage.tsx"), /data-campaign-app-origin/);
});

test("Codex: a sent campaign's badge reads Sent, Ready means not sent, counts agree", () => {
  const sent = { life: "ready", nums: { lastSentAt: "2026-12-01T15:00:00Z" } };
  const fresh = { life: "ready", nums: { lastSentAt: null } };
  assert.equal(statusBadgeOf(sent, null).label, "Sent");
  assert.equal(statusBadgeOf(fresh, null).label, "Ready");
  assert.equal(statusBadgeOf({ life: "archived", nums: { lastSentAt: "2026-12-01T00:00:00Z" } }, null).label, "Archived");
  assert.equal(statusBadgeOf(sent, "Sending now").note, "Sending now");
  const rows = [{ name: "a", life: "ready", nums: sent.nums }, { name: "b", life: "ready", nums: fresh.nums }, { name: "c", life: "draft", nums: { lastSentAt: null } }];
  assert.deepEqual(campaignStatusCounts(rows), { all: 3, draft: 1, ready: 1, sent: 1, archived: 0 });
  assert.deepEqual(filterCampaigns(rows, "ready", "").map((r) => r.name), ["b"]);
  assert.deepEqual(filterCampaigns(rows, "sent", "").map((r) => r.name), ["a"]);
});

test("Codex: Deals renewals say overdue; the New deal button says why it is grey", () => {
  const today = new Date(2026, 11, 8);
  assert.deepEqual(overdueDates(["2026-11-12", "2026-11-04", "2027-01-05"], today), ["Nov 4", "Nov 12"]);
  assert.equal(renewalsButtonWords(2, 0, ["2026-11-04", "2026-11-12"], today), "2 renewals due, both overdue: Nov 4 and Nov 12");
  assert.equal(renewalsButtonWords(2, 0, ["2026-11-04", "2027-01-12"], today), "2 renewals due, 1 overdue: Nov 4");
  assert.equal(renewalsButtonWords(1, 0, ["2026-11-04"], today), "1 renewal due, overdue: Nov 4");
  assert.equal(renewalsButtonWords(2, 1), "2 renewals due · 1 upsell suggested");
  assert.match(src("src/pages/spark/SparkDealsPage.tsx"), /Pick a customer first/);
});

test("Codex: Senders header names both kinds of sending; Lead Inbox words are distinct", () => {
  const cold = { domain: { domain: "x.example", status: "active" }, mailboxes: [{}, {}] };
  assert.equal(senderHeaderLine([], cold), "Everyday sending: 0 addresses. Cold email: 2 of 2 mailboxes can send now");
  assert.match(coldLeadsLine(5), /untouched for 90 days/);
  const page = src("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(page, /Move untouched leads/);
  assert.doesNotMatch(page, /Suppress domain/);
  assert.match(src("src/components/spark/SparkLeadModal.tsx"), /Block email domain/);
  assert.match(page, /sourceFacets\.length > 0/);
});

test("Gate B: the How Tos name the new words", () => {
  assert.match(src("src/help/howto/contacts-companies.ts"), /Notes \(anything worth remembering/);
  assert.match(src("src/help/howto/pipeline-deals.ts"), /Pick a customer first/);
  assert.match(src("src/help/howto/email-campaign.ts"), /All customers is at the top, under Smart audiences/);
  assert.match(src("src/help/howto/first-lead-run.ts"), /Website inquiries pill/);
  assert.match(src("src/help/howto/first-lead-run.ts"), /103 left this month/);
});
