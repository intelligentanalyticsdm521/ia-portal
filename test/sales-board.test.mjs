// test/sales-board.test.mjs — SPARK Sales' board on real records
// (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 section 6). The pure half
// (src/lib/salesBoard.ts) is executed; the pages are source-pinned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  openStages, dealsIn, winChanceOf, money, closeWords, personWords, proposalButtonLabel, pipelineRefusalWords, SALES_WORDS,
} from "../src/lib/salesBoard.ts";

const STAGES = [
  { id: 3, name: "Won", sort_order: 3, win_probability: 100, is_won: true, is_lost: false },
  { id: 2, name: "Proposal", sort_order: 1, win_probability: 60, is_won: false, is_lost: false },
  { id: 1, name: "New", sort_order: 0, win_probability: 10, is_won: 0, is_lost: 0 },
  { id: 4, name: "Lost", sort_order: 4, win_probability: 0, is_won: 0, is_lost: 1 },
];
const deal = (o) => ({ id: 1, pipeline_id: 1, stage_id: 1, contact_id: null, title: "Roof", value: 9000, status: "open", expected_close_date: null, ...o });

test("the columns are the open stages in order; Won and Lost close a deal", () => {
  assert.deepEqual(openStages(STAGES).map((s) => s.name), ["New", "Proposal"]);
  const deals = [deal({ id: 1 }), deal({ id: 2, status: "won" }), deal({ id: 3, stage_id: 2 })];
  assert.deepEqual(dealsIn(deals, 1).map((d) => d.id), [1]);
});

test("a card says who, how much, when and how likely, from the records", () => {
  assert.equal(winChanceOf(deal({ win_chance: 75 }), STAGES), 75);
  assert.equal(winChanceOf(deal({ win_chance: null, stage_id: 2 }), STAGES), 60, "the stage's when the deal has none");
  assert.equal(winChanceOf(deal({ win_chance: 0 }), STAGES), 0, "a 0 is a 0");
  assert.equal(money(9000), "$9,000");
  assert.equal(closeWords("2026-11-14"), "Closes Nov 14");
  assert.equal(closeWords(null), "No close date");
  assert.equal(personWords(deal({ person_name: "Ada Lane", person_kind: "lead_inbox" })), "Ada Lane (Lead Inbox)");
  assert.equal(personWords(deal({ person_name: "Bo Rae", person_kind: "contact" })), "Bo Rae");
  assert.equal(personWords(deal({ person_name: null })), "No person yet");
  assert.equal(proposalButtonLabel(deal({})), "Make a proposal");
  assert.equal(proposalButtonLabel(deal({ proposal_id: "x" })), "Open the proposal");
});

test("the pipeline limit's own words (the forecast's words are lib/salesForecast, test/sales-leads-menu)", () => {
  assert.equal(pipelineRefusalWords({ error: "pipeline_limit", message: "Your SPARK Sales plan includes 1 pipeline, and you have 1." }), "Your SPARK Sales plan includes 1 pipeline, and you have 1.");
  assert.equal(pipelineRefusalWords({ error: "other" }), null);
});

test("the pages: a deal from a Lead Inbox person, the proposal from the card, the limit's words (source pins)", () => {
  const board = readFileSync(new URL("../src/pages/spark/SparkDealsPage.tsx", import.meta.url), "utf8");
  assert.match(board, /lead_id: person\.id/, "a deal is made from the Lead Inbox person, not typed");
  assert.match(board, /contact_id: person\.id/);
  assert.match(board, /\/api\/v1\/deals\/\$\{d\.id\}\/proposal-person/, "the card asks LUMEN for the person the proposal goes to");
  assert.match(board, /<ProposalStudio[\s\S]*deal=\{\{ dealId: proposalFor\.deal_id/, "OLIVER's one builder, with the deal");
  // The forecast on top (2 Nov 2026): one card, its two calls through lib/salesApi.
  assert.match(board, /<DealsForecastCard get=\{get\} pipelineId=\{pipelineId\}/);
  assert.match(readFileSync(new URL("../src/lib/salesApi.ts", import.meta.url), "utf8"), /\/api\/v1\/deals\/forecast/);
  assert.match(board, /new URLSearchParams\(search\)\.get\("lead_id"\)/, "Make a deal from the Lead Inbox opens with that person");
  const inbox = readFileSync(new URL("../src/pages/spark/SparkLeadInboxPage.tsx", import.meta.url), "utf8");
  assert.match(inbox, /navigateToDeal\(`\/app\/services\/spark_deals\?lead_id=\$\{l\.id\}`\)/);
  assert.match(inbox, /\{ key: "deal", label: "Make a deal",/, "the row menu and the phone sheet (one list since Wave 5)");
  const builder = readFileSync(new URL("../src/builder/proposal/ProposalStudio.tsx", import.meta.url), "utf8");
  assert.match(builder, /deal \? \{ \.\.\.body, deal_id: deal\.dealId \} : body/, "the proposal keeps its deal");
  const pipes = readFileSync(new URL("../src/pages/spark/SparkPipelinesPage.tsx", import.meta.url), "utf8");
  assert.match(pipes, /setPipelineError\(apiSentence\(err\)\)/, "the limit's sentence is shown, not swallowed");
  assert.doesNotMatch(SALES_WORDS.boardSubtitle, /\btenant\b|credits?/i);
});
