// Codex base-structure r2 -> r3 (9 Dec 2026): a campaign search looks in every status, Invoices has a Biggest unpaid chip,
// the Ledger Inbox empty state gives the next step. Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchesAllStatuses, filterCampaigns } from "../src/lib/campaignListView.ts";
import { BIGGEST_UNPAID, isBiggestUnpaid, invoiceListQuery } from "../src/lib/invoiceList.ts";
import { inboxEmptyWords, NEEDS_REVIEW_ROUTE } from "../src/pages/stella/transactionsRows.ts";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("b3-1. a typed campaign search is across all statuses", () => {
  assert.equal(searchesAllStatuses("spring"), true);
  assert.equal(searchesAllStatuses("   "), false);
  assert.equal(searchesAllStatuses(""), false);
  const rows = [
    { name: "Spring sale", subject: "s", life: "sent", nums: { lastSentAt: "2026-03-01" } },
    { name: "Spring draft", subject: "d", life: "draft", nums: {} },
  ];
  assert.equal(filterCampaigns(rows, "sent", "spring").length, 1, "the Sent pill alone misses the draft");
  assert.equal(filterCampaigns(rows, searchesAllStatuses("spring") ? "all" : "sent", "spring").length, 2);
  const s = rd("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(s, /filterCampaigns\(channelRows, searchingAll \? "all" : status, search\)/);
  assert.match(s, /data-campaign-search-all[^>]*>Searching all statuses</);
  assert.match(s, /activePill=\{status\}/, "the picked pill stays");
});

test("b3-2. Invoices has a Biggest unpaid chip: unpaid, amount high to low", () => {
  assert.equal(BIGGEST_UNPAID.status, "owed");
  assert.equal(isBiggestUnpaid("owed", { key: "amount", direction: "desc" }), true);
  assert.equal(isBiggestUnpaid("owed", { key: "amount", direction: "asc" }), false);
  assert.equal(isBiggestUnpaid("paid", { key: "amount", direction: "desc" }), false);
  assert.match(invoiceListQuery({ status: BIGGEST_UNPAID.status, sort: BIGGEST_UNPAID.sort }), /status=owed&sort=amount&dir=desc/);
  const s = rd("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(s, /data-invoice-biggest-unpaid/);
  assert.match(s, /setFilter\(BIGGEST_UNPAID\.status\); setSort\(\{ \.\.\.BIGGEST_UNPAID\.sort \}\)/);
});

test("b3-3. an empty Ledger Inbox says how many lines need a category and offers the button; none says so", () => {
  const some = inboxEmptyWords(4);
  assert.equal(some.title, "Nothing new here. 4 lines still need a category");
  assert.equal(some.button, "Open lines that need a category");
  assert.equal(inboxEmptyWords(1).title, "Nothing new here. 1 line still needs a category");
  const none = inboxEmptyWords(0);
  assert.equal(none.button, null);
  assert.match(none.title, /no lines need a category/);
  assert.match(NEEDS_REVIEW_ROUTE, /needs=1/);
  const s = rd("src/pages/stella/StellaLedgerInboxPage.tsx");
  assert.match(s, /inboxEmptyWords\(elsewhere\)/);
  assert.match(s, /<Link to=\{NEEDS_REVIEW_ROUTE\}[^>]*data-inbox-open-needs/);
});
