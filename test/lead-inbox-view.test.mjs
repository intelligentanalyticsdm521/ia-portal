// test/lead-inbox-view.test.mjs — Wave 5 of the design decisions of 28 Nov 2026: the Lead Inbox on the
// base list page (RR-k1.1 to k1.4) and the Senders header (PBP-46). Both libs are pure.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PAGE_TABS, LEAD_SETTINGS_TABS, LEAD_INBOX_WORDS, isSettingsTab, primaryPills, hiddenFilterCount, filtersButtonWords,
  summaryParts, summaryTone, leadSortFromHeader, headerFromLeadSort, settingsTabForSelector,
} from "../src/lib/leadInboxView.ts";
import { senderHeaderLine, coldDomainReady, pickSenderHint } from "../src/lib/senderHeader.ts";

test("RR-k1.2: two tabs on the page, three behind Lead settings, and the old addresses open it", () => {
  assert.deepEqual([...PAGE_TABS], ["inbox", "saved"]);
  assert.deepEqual([...LEAD_SETTINGS_TABS], ["suppressed", "territories", "billing"]);
  for (const t of LEAD_SETTINGS_TABS) assert.equal(isSettingsTab(t), true);
  assert.equal(isSettingsTab("saved"), false);
  assert.equal(LEAD_INBOX_WORDS.settingsButton, "Lead settings");
  assert.equal(settingsTabForSelector('[data-tour="lead-tab-territories"], .x'), "territories");
  assert.equal(settingsTabForSelector("[data-lead-settings-window]"), "suppressed");
  assert.equal(settingsTabForSelector('[data-tour="lead-tab-inbox"]'), null);
});

test("RR-k1.3: the line under the title", () => {
  assert.equal(LEAD_INBOX_WORDS.subtitle, "People and businesses who might buy from you.");
});

test("RR-k1.1: Hot / Warm / Cold on the page with scoring; All / Verified / Not verified without", () => {
  assert.deepEqual(primaryPills(true, { all: 250, hot: 12, warm: 61, cold: 177 }), [
    { key: "all", label: "All", count: 250 }, { key: "hot", label: "Hot", count: 12 }, { key: "warm", label: "Warm", count: 61 }, { key: "cold", label: "Cold", count: 177 },
  ]);
  assert.ok(primaryPills(true, null).every((p) => !("count" in p)), "no number rather than a made-up one");
  assert.deepEqual(primaryPills(false, null).map((p) => [p.key, p.label]), [["all", "All"], ["true", "Verified"], ["false", "Not verified"]]);
});

test("RR-k1.1: Filters counts what is set behind it", () => {
  const base = { showIntel: true, verified: "all", source: "all", stage: "all", flagged: false, fit: "all" };
  assert.equal(hiddenFilterCount(base), 0);
  assert.equal(filtersButtonWords(0), "Filters");
  assert.equal(hiddenFilterCount({ ...base, source: "Website form", flagged: true, fit: "strong" }), 3);
  assert.equal(filtersButtonWords(3), "Filters (3)");
  assert.equal(hiddenFilterCount({ ...base, showIntel: false, verified: "true", fit: "strong" }), 0, "without scoring Verified is on the page and Fit is not offered");
});

test("RR-k1.4: one line for the three banners, in the capacity banner's own colours", () => {
  assert.deepEqual(summaryParts({ capacity: { used: 250, cap: 500 }, sinceLastVisit: 14, lastRun: { delivered: 48, target: 50 } }), ["250 of 500 leads", "14 new since your last visit", "last run delivered 48 of 50"]);
  assert.deepEqual(summaryParts({ total: 1, capacity: { used: 1, cap: null, unlimited: true } }), ["1 lead"]);
  assert.deepEqual(summaryParts({}), []);
  assert.equal(summaryTone({ used: 250, cap: 500 }), "plain");
  assert.equal(summaryTone({ used: 300, cap: 500 }), "yellow");
  assert.equal(summaryTone({ used: 380, cap: 500 }), "orange");
  assert.equal(summaryTone({ used: 460, cap: 500 }), "red");
  assert.equal(summaryTone({ used: 10, cap: 500, full: true }), "red");
  assert.equal(summaryTone({ used: 9, cap: null, unlimited: true }), "plain");
});

test("the column heads ask the server for the same four sorts", () => {
  assert.equal(leadSortFromHeader(null), "newest");
  assert.equal(leadSortFromHeader({ key: "score", direction: "asc" }), "score");
  assert.equal(leadSortFromHeader({ key: "fit", direction: "desc" }), "fit");
  assert.equal(leadSortFromHeader({ key: "verification", direction: "asc" }), "verification");
  assert.equal(leadSortFromHeader({ key: "found", direction: "asc" }), "newest");
  assert.deepEqual(headerFromLeadSort("newest"), { key: "found", direction: "desc" });
  assert.deepEqual(headerFromLeadSort("score"), { key: "score", direction: "desc" });
});

test("PBP-46: the Senders header counts addresses and names the cold email domain", () => {
  // The pre-walk's screen: no addresses, a cold domain ready to send with two mailboxes.
  const cold = { domain: { domain: "summitlawn-mail.example", status: "active" }, setup: { state: "ready" }, mailboxes: [{ address: "a@x" }, { address: "b@x" }] };
  assert.equal(senderHeaderLine([], cold), "0 sending addresses · 0 ready to send · cold email ready, 2 mailboxes");
  assert.equal(senderHeaderLine([{ domain_status: "verified" }, { domain_status: "pending" }], null), "2 sending addresses · 1 ready to send");
  assert.equal(senderHeaderLine([{ domain_status: "verified" }]), "1 sending address · 1 ready to send");
  assert.equal(coldDomainReady({ domain: { domain: "x", status: "setting_up" }, setup: { state: "waiting_owner" } }), true);
  assert.equal(coldDomainReady({ domain: { domain: "x", status: "setting_up" }, setup: { state: "setting_up" } }), false);
  assert.equal(coldDomainReady(null), false);
  assert.match(senderHeaderLine([], { domain: { domain: "x.example", status: "pending" }, setup: null, mailboxes: [] }), /cold email setting up$/);
  assert.equal(pickSenderHint(true), 'Pick a sender on the left, or click "Add sender".');
  assert.equal(pickSenderHint(false), 'Pick a sender above, or click "Add sender".');
});

test("D-LEAD-INBOX-COUNT-248-OF-250: returning inquiries the list shows but the room count leaves out are named", () => {
  assert.deepEqual(summaryParts({ capacity: { used: 248, cap: 350, returning_listed: 2 } }), ["248 of 350 leads (plus 2 already in your contacts)"]);
  assert.deepEqual(summaryParts({ capacity: { used: 248, cap: 350, returning_listed: 0 } }), ["248 of 350 leads"]);
  assert.deepEqual(summaryParts({ capacity: { used: 248, cap: 350 } }), ["248 of 350 leads"]);
});
