// test/campaign-sends-design.test.mjs — SPARK -> Campaigns -> Email: the list
// and the campaign window (27 Oct 2026, SCOPE_CAMPAIGNS_AND_SENDS_2026-10-27,
// register D-CAMPAIGN-SENDS-DESIGN).
//
// Brandon, 27 Oct 2026: "I don't understand why it just says draft ... I just
// want to see if anyone has opened or clicked my email ... keep the most recent
// campaign on top and then you open it and you can see total stats, plus each
// send ... Then we can track revisions."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  lifecycleOf, lifecycleActions, usedByText, rateText, sendDayText, sendSourceText, sendTitle, versionsLine,
  copyNote, revisionLine, totalsTiles,
} from "../src/lib/campaignWindow.ts";
import { rowNumbers, clickRateText } from "../src/lib/campaignListRow.ts";
import { journeyCampaignChoices } from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const SEND = {
  id: 41, source: "journey", flow_name: "Leads Marketing", send_day: "2026-10-27", started_at: "2026-10-27T15:32:01Z",
  last_sent_at: "2026-10-27T15:33:49Z", people: 50, sent: 50, opened: 4, clicked: 1, bounced: 0, replied: 0, unsubscribed: 0,
  tracked: 50, open_rate: 8, click_rate: 2,
  versions: [
    { variant: "A", campaign_id: 57, sent: 39, opened: 3, clicked: 1, tracked: 39, open_rate: 7.7 },
    { variant: "B", campaign_id: 58, sent: 11, opened: 1, clicked: 0, tracked: 11, open_rate: 9.1 },
  ],
};

test("Status is Draft / Ready / Archived, and a campaign that went out never reads Draft", () => {
  assert.equal(lifecycleOf({ lifecycle_status: "draft", status: "draft", sent_count: 39 }), "ready", "a journey's campaign (send status draft) with sends");
  assert.equal(lifecycleOf({ status: "draft", pair_totals: { sent_count: 11 } }), "ready", "the other half went out");
  assert.equal(lifecycleOf({ lifecycle_status: "archived", sent_count: 3 }), "archived");
  assert.equal(lifecycleOf({ lifecycle_status: "draft", status: "draft", sent_count: 0 }), "draft");
  assert.deepEqual(lifecycleActions("ready", true).map((a) => a.to), ["archived"], "a sent campaign never goes back to Draft");
  assert.deepEqual(lifecycleActions("draft", false).map((a) => a.to), ["ready", "archived"]);
  assert.deepEqual(lifecycleActions("archived", true).map((a) => a.to), ["ready"]);
});

test("the list columns: Used by names the journeys; click rate by the open rate's rule (never a false 0%)", () => {
  assert.equal(usedByText([{ name: "Leads Marketing", status: "paused" }]), "Leads Marketing (paused)");
  assert.equal(usedByText([]), "—");
  const nums = rowNumbers({ id: 57, name: "x", status: "draft", sent_count: 39, opened_count: 3, clicked_count: 1, tracked_count: 39, pair_totals: { sent_count: 50, opened_count: 4, clicked_count: 1, tracked_count: 50 } }, true);
  assert.equal(nums.sent, 50);
  assert.equal(clickRateText(nums), "2%");
  assert.equal(clickRateText({ ...nums, tracked: 0 }), "Not tracked");
  assert.equal(rateText(0, 0, null), "—");
});

test("the page: Name · Status · Used by · Sent to · Open rate · Click rate · Last sent; a Ready campaign opens its window", () => {
  const page = read("src/pages/spark/SparkCampaignsPage.tsx");
  // 28 Nov 2026 (base structure, BASE-4): the list is the shared DataTable, so its
  // columns are read from the column list (all seven kept, phone cards included).
  const heads = [...page.matchAll(/key: "[a-zA-Z]+", header: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["Name", "Status", "Used by", "Sent to", "Open rate", "Click rate", "Last sent"]);
  assert.match(page, /lifecycleOf\(/, "the status cell reads Draft / Ready / Archived");
  assert.match(page, /usedByText\(c\.journeys\)/);
  assert.match(page, /clickRateText\(nums\)/);
  assert.match(page, /<SparkCampaignWindow/, "a sent / Ready campaign opens the campaign window");
  assert.doesNotMatch(page, /statusText\(/, "the old 'In use by' status cell is gone");
  assert.doesNotMatch(page, /SparkNewsletter|EmailStudio/, "nothing of Newsletter Studio is touched");
});

test("the window: Totals (sent, delivered, bounced, opened, clicked, replied, unsubscribed) with A/B in real numbers", () => {
  const tiles = totalsTiles({ people: 50, sent: 50, delivered: 49, bounced: 1, opened: 4, clicked: 1, replied: 0, unsubscribed: 0, tracked: 50, open_rate: 8, click_rate: 2 });
  assert.deepEqual(tiles.map((t) => t.label), ["Sent", "Delivered", "Bounced", "Opened", "Clicked", "Replied", "Unsubscribed"]);
  assert.equal(tiles.find((t) => t.label === "Opened").value, "4 (8%)");
  const untracked = totalsTiles({ people: 2, sent: 2, delivered: 0, bounced: 0, opened: 0, clicked: 0, replied: 0, unsubscribed: 0, tracked: 0, open_rate: null, click_rate: null });
  assert.equal(untracked.find((t) => t.label === "Opened").value, "Not tracked");
  assert.equal(versionsLine(SEND.versions), "A 39 sent · 8% opened | B 11 sent · 9% opened");
});

test("Sends, newest first: the scope's own line, where it came from, and its people", () => {
  assert.equal(sendTitle("New Leads - Email 1", SEND), "New Leads - Email 1 · Tue, Oct 27 · Leads Marketing · 50 people");
  assert.equal(sendSourceText(SEND), "Journey: Leads Marketing");
  assert.equal(sendSourceText({ source: "one_off", flow_name: null }), "One-off send");
  assert.equal(sendDayText("2026-10-28"), "Wed, Oct 28");
  const win = read("src/components/spark/SparkCampaignWindow.tsx");
  for (const p of ["/sends`", "/sends/${", "/recipients", "/revisions`", "/status`"]) assert.ok(win.includes(p), `the window reads ${p}`);
  for (const tab of ["Totals", "Sends", "What went out", "Revisions"]) assert.ok(win.includes(`"${tab}"`), `${tab} section`);
  for (const col of ["Sent", "Opened", "Clicked", "Bounced"]) assert.ok(win.includes(`>${col}</th>`), `${col} column on a send's people`);
  assert.match(win, /srcDoc=\{c\.content_html/, "what went out, as sent");
});

test("What went out and Revisions say what they are", () => {
  assert.match(copyNote("backfill_current"), /may differ/);
  assert.equal(copyNote("at_send"), null);
  assert.deepEqual(revisionLine({ kind: "edited", variant: "B", fields_words: "Subject, Body", changed_by_name: "Pat Owner", changed_by: "p@x", changed_by_organization: null }), { what: "Version B: Changed Subject, Body", who: "Pat Owner" });
});

test("a journey's Send a campaign step picks Ready campaigns only; the one it already names stays", () => {
  const rows = [
    { id: 57, name: "New Leads - Email 1", type: "email", lifecycle_status: "ready" },
    { id: 70, name: "Half-written", type: "email", lifecycle_status: "draft" },
    { id: 71, name: "Old", type: "email", lifecycle_status: "archived" },
    { id: 72, name: "From an older LUMEN", type: "email" },
  ];
  const ids = journeyCampaignChoices(rows, []).map((c) => c.id);
  assert.deepEqual(ids, [57, 72], "Draft and Archived are left out; a row with no status (older LUMEN) is kept");
  const modal = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(modal, /Only Ready email campaigns are listed/);
  assert.match(modal, /if \(value && !options\.some\(\(o\) => o\.value === value\)\)/, "the campaign a step already names stays in the list");
});

test("a Draft opened in the composer can be marked Ready there", () => {
  const modal = read("src/components/spark/SparkCampaignComposerModal.tsx");
  assert.match(modal, /<SparkCampaignStatusStrip campaignId=\{editCampaignId\}/);
});
