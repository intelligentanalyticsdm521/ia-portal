// test/campaigns-system-rows-and-journey-sends.test.mjs — SPARK -> Campaigns
// (Email), two defects Brandon found on production, 27 Oct 2026.
//
// D-CAMPAIGNS-SYSTEM-ROWS: 12 "TRANSACTIONAL — Lead search complete (job N)"
// rows (and the "Welcome — <business>" platform sends) listed as campaigns.
// D-CAMPAIGN-JOURNEY-VISIBILITY: "New Leads - Email 1" (A of an A/B test) read
// draft / 39 / — / — after the Leads Marketing journey sent it to 50 (39 + 11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { isSystemCampaign, rowNumbers, openRateText } from "../src/lib/campaignListRow.ts";
import { lifecycleOf, usedByText } from "../src/lib/campaignWindow.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const EMAIL_1 = {
  id: 57, name: "New Leads - Email 1", status: "draft", sent_at: null, total_sent: 0, total_opened: 0, recipient_count: 39,
  sent_count: 39, opened_count: 0, tracked_count: 0, last_sent_at: "2026-10-27T15:33:49.700Z",
  journeys: [{ flow_id: "f1", name: "Leads Marketing", status: "paused" }],
  pair_totals: { sent_count: 50, opened_count: 0, tracked_count: 0, last_sent_at: "2026-10-27T15:33:49.700Z" },
};

test("system sends never list as campaigns; the business's own campaigns do", () => {
  assert.equal(isSystemCampaign({ name: "TRANSACTIONAL — Lead search complete (job 13)", status: "sent" }), true);
  assert.equal(isSystemCampaign({ name: "Welcome — Rolling In It", status: "sent", recipient_list_id: null, recipient_segment_id: null }), true);
  assert.equal(isSystemCampaign({ name: "Welcome — spring offer", status: "sent", recipient_list_id: 3 }), false);
  assert.equal(isSystemCampaign({ name: "New Leads - Email 1", status: "draft" }), false);
  const page = read("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(page, /!isSystemCampaign\(c\)/, "the Campaigns list filters system rows out");
});

test("a journey's A/B campaign reads Ready, used by the journey, sent to 50, last sent today", () => {
  const folded = rowNumbers(EMAIL_1, true);
  assert.equal(folded.sent, 50, "both halves: 39 to A + 11 to B");
  assert.equal(folded.lastSentAt, "2026-10-27T15:33:49.700Z");
  assert.equal(rowNumbers(EMAIL_1, false).sent, 39, "A on its own row counts only A");
  // 27 Oct 2026 (D-CAMPAIGN-SENDS-DESIGN): the status is Ready (it went out, never
  // Draft) and the journeys have their own Used by column.
  assert.equal(lifecycleOf(EMAIL_1), "ready");
  assert.equal(usedByText(EMAIL_1.journeys), "Leads Marketing (paused)");
  assert.equal(usedByText([{ flow_id: "f", name: "Leads Marketing", status: "active" }]), "Leads Marketing");
});

test("the open rate comes from the sends, and says when opens cannot be known", () => {
  assert.equal(openRateText({ sent: 0, opened: 0, tracked: 0, lastSentAt: null }), "—");
  assert.equal(openRateText({ sent: 50, opened: 0, tracked: 0, lastSentAt: null }), "Not tracked", "no message id on any send (Graph mailbox): never a false 0%");
  assert.equal(openRateText({ sent: 40, opened: 10, tracked: 40, lastSentAt: null }), "25%");
  // a list from an older LUMEN still reads the campaign's own counters
  assert.deepEqual(rowNumbers({ id: 1, name: "x", status: "sent", total_sent: 4, total_opened: 1, sent_at: "2026-01-01" }, false),
    { sent: 4, opened: 1, clicked: 0, tracked: null, lastSentAt: "2026-01-01" });
});

test("the list row is wired to the real sends, not recipient_count and status", () => {
  const page = read("src/pages/spark/SparkCampaignsPage.tsx");
  assert.match(page, /rowNumbers\(c, !!t0 && foldedB\.has\(Number\(t0\.variant_b_campaign_id\)\)\)/, "the A row of a folded test counts both halves");
  assert.match(page, /usedByText\(c\.journeys\)/, "the Used by cell names the journey");
  assert.match(page, /data-tour="campaign-in-journey"/);
  assert.match(page, /openRateText\(nums\)/);
  assert.doesNotMatch(page, /c\.recipient_count \?\? 0/, "the old recipients cell is gone");
  assert.doesNotMatch(page, /function openRate\(/, "the old counter-only open rate is gone");
});

test("opening the campaign shows what went out: journeys, each half's subject and body, the people", () => {
  const modal = read("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(modal, /<SparkCampaignSentPanel campaignId=\{editCampaignId\} \/>/, "the campaign's own view carries the panel");
  const panel = read("src/components/spark/SparkCampaignSentPanel.tsx");
  assert.match(panel, /\/api\/v1\/campaigns\/\$\{campaignId\}\/recipients\?pair=1/, "the people, both halves");
  assert.match(panel, /d\.ab_test\?\.variants/, "each half of the A/B test");
  assert.match(panel, /srcDoc=\{v\.content_html\}/, "the body as sent");
  assert.match(panel, /v\.subject/, "the subject as sent");
  for (const col of ["Sent", "Opened", "Clicked", "Bounced"]) assert.ok(panel.includes(`>${col}</th>`), `${col} column`);
  assert.match(panel, /In use by/, "the journeys that send it");
});
