// Codex 8 Dec 2026, SPARK area: each fix, read from the source or run as a pure function.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openDealsLine, sameOpenDeal } from "../src/lib/salesBoard.ts";
import { finishLocalNumber } from "../src/components/PhoneInput.tsx";
import { summaryParts } from "../src/lib/leadInboxView.ts";
import { searchHelpTree } from "../src/components/HelpMenuPanel.tsx";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("open deals line: count, total and the largest", () => {
  const d = [
    { id: 1, status: "open", title: "A", value: 100 }, { id: 2, status: "open", title: "Big", value: "2950" },
    { id: 3, status: "won", title: "Won one", value: 9000 },
  ];
  assert.equal(openDealsLine(d), "2 open deals worth $3,050. Largest: Big, $2,950.");
  assert.equal(openDealsLine([]), "No open deals.");
});
test("same open deal for the same person is spotted", () => {
  const d = [{ id: 1, status: "open", title: "Spring Cleanup", value: 1200, contact_id: null, lead_id: 7 }];
  assert.ok(sameOpenDeal(d, { kind: "lead_inbox", id: 7 }, " spring cleanup ", 1200));
  assert.equal(sameOpenDeal(d, { kind: "lead_inbox", id: 7 }, "Spring Cleanup", 900), null);
  assert.equal(sameOpenDeal(d, { kind: "contact", id: 7 }, "Spring Cleanup", 1200), null);
});
test("Deals page: Open filter on the list and the open line", () => {
  const p = src("src/pages/spark/SparkDealsPage.tsx");
  assert.match(p, /label: "Open" \}/);
  assert.match(p, /listShow === "open" \? deals\.filter/);
  assert.match(p, /data-open-deals-line/);
  assert.match(p, /data-deal-duplicate/);
});
test("a 7-digit phone is shown as 555-0142, not (555) 014-2", () => {
  assert.equal(finishLocalNumber("(555) 014-2"), "555-0142");
  assert.equal(finishLocalNumber("(555) 123-4567"), "(555) 123-4567");
  assert.equal(finishLocalNumber("+44 20 7946 0958"), "+44 20 7946 0958");
});
test("Contacts opens the person from ?contactId (the duplicate box's Open it)", () => {
  const p = src("src/pages/spark/SparkContactsPage.tsx");
  assert.match(p, /searchParams\.get\("contactId"\)/);
  assert.match(p, /setDetailId\(wanted\); setDrawer\("detail"\)/);
});
test("Lead Inbox line carries the 90-day untouched count", () => {
  assert.deepEqual(summaryParts({ total: 247, untouched: 123 }), ["247 leads", "123 untouched for 90 days"]);
  assert.deepEqual(summaryParts({ total: 5, untouched: 0 }), ["5 leads"]);
  const p = src("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(p, /untouched: coldCount/);
  assert.match(p, /useEffect\(\(\) => \{ void refreshColdCount\(\); \}, \[refreshColdCount\]\)/);
});
test("Sender setup says the cold mailboxes are counted apart", () => {
  assert.match(src("src/lib/senderHeader.ts"), /Cold email: /);
  assert.match(src("src/pages/spark/SparkSenderDomainsPage.tsx"), /data-cold-not-counted/);
});
test("NPS score is explained beside the score, with a good range", () => {
  const p = src("src/pages/spark/SparkNpsPage.tsx");
  assert.match(p, /above 0 is good, above 50 is excellent/);
});
test("Explain this page on a How To guide opens that guide's own Tour", () => {
  const p = src("src/components/PageHelpButton.tsx");
  assert.match(p, /matchPath\("\/app\/help\/docs\/:group\/:section\?"/);
  assert.match(p, /launchJourneyStep\(docWalk\.tourStepId, "explain"/);
});
test("Help list can be searched by a page name like NPS", () => {
  const tree = [{ key: "spark", label: "CRM & Marketing", tagline: "SPARK", sections: [{ label: "Customer Success", pages: ["NPS", "Reviews"] }, { label: "Deals", pages: ["Deals"] }] }];
  const r = searchHelpTree(tree, "nps");
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].sections.map((s) => s.label), ["Customer Success"]);
  assert.equal(searchHelpTree(tree, "zzz").length, 0);
  assert.equal(searchHelpTree(tree, "").length, 1);
});

test("round 3: phone typed whole stays 555-0142; stored 7 digits read 555-0142", async () => {
  const { formatPhone } = await import("../src/components/PhoneInput.tsx");
  assert.equal(formatPhone("555-0142"), "555-0142");
  assert.equal(formatPhone("5550142"), "(555) 014-2");
  const { formatPhone: stored } = await import("../src/lib/formatPhone.ts");
  assert.equal(stored("5550142"), "555-0142");
  assert.equal(stored("5551234567"), "+1 (555) 123-4567");
});
test("round 3: Contacts search checks every word of a full name", () => {
  const p = src("src/pages/spark/SparkContactsPage.tsx");
  assert.match(p, /words\.length > 1 \? words\[0\] : search/);
  assert.match(p, /words\.every\(\(w\) => JSON\.stringify\(r\)/);
});
test("round 3: Campaigns has a Sent pill, newest send first", async () => {
  const { filterCampaigns, campaignStatusCounts } = await import("../src/lib/campaignListView.ts");
  const rows = [
    { name: "a", life: "ready", nums: { lastSentAt: "2026-01-01" } }, { name: "b", life: "draft", nums: {} },
    { name: "c", life: "ready", nums: { lastSentAt: "2026-07-16" } },
  ];
  assert.deepEqual(filterCampaigns(rows, "sent", "").map((r) => r.name), ["c", "a"]);
  assert.equal(campaignStatusCounts(rows).sent, 2);
});
test("round 3: the deal's person search says to search by person, not service", () => {
  assert.match(src("src/lib/salesBoard.ts"), /Search by their name or email \(not the deal or service name\)/);
});

test("round 4: Sent pill opens newest send first; Help search finds How To titles", () => {
  assert.match(src("src/pages/spark/SparkCampaignsPage.tsx"), /status === "sent" \? \{ key: "lastSent", direction: "desc" \}/);
  // 8 Dec 2026 (Codex fix 6): Search also reads How To body text (howToSaysIt), still title first.
  assert.match(src("src/components/HelpMenuPanel.tsx"), /\(s\.howTos \|\| \[\]\)\.some\(\(h\) => has\(h\.title\)( \|\| howToSaysIt\(h, query\))?\)/);
});
