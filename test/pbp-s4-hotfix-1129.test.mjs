// pbp-s4-hotfix-1129.test.mjs - the three 29 Nov 2026 pre-walk findings shipped to production direct (MASTER_DEFECT_REGISTER
// D-PBP-S4-DEALS-WINRATE: Pipelines' Won and Lost; D-PBP-S5-PAGES-PHONE; D-PBP-S4-LEADSOURCES-PHONE).
//
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s4-hotfix-1129.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pipelineTotals } from "../src/pages/spark/SparkPipelinesPage.tsx";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("D-PBP-S4-DEALS-WINRATE: Pipelines' Won and Lost are the deals' own status, not the Won stage's open deals", () => {
  const stages = [{ id: 1, is_won: false, is_lost: false }, { id: 2, is_won: false, is_lost: false }, { id: 3, is_won: true, is_lost: false }];
  const funnel = [
    { stage_id: 1, stage_name: "Lead", sort_order: 0, deal_count: 13, total_value: 13206.09 },
    { stage_id: 2, stage_name: "Proposal", sort_order: 1, deal_count: 1, total_value: 554.58 },
    { stage_id: 3, stage_name: "Won", sort_order: 2, deal_count: 0, total_value: 0 },
  ];
  const t = pipelineTotals(funnel, stages, { won_count: 15, lost_count: 1 });
  assert.deepEqual([t.openCount, t.wonCount, t.lostCount], [14, 15, 1], "the DEV Summit pipeline: 14 open, 15 won, 1 lost (Deals: 94%)");
  assert.equal(Math.round(t.openValue), 13761);
  assert.deepEqual([pipelineTotals(funnel, stages, null).wonCount, pipelineTotals(funnel, stages, null).lostCount], [0, 0]);
});

test("D-PBP-S5-PAGES-PHONE: Website > Pages on a phone is the base structure's DataTable cards with What to fix and Edit on each card", () => {
  const src = read("src/arion/sites/PlatformPages.tsx");
  assert.match(src, /import \{ DataTable, type Column \} from '..\/..\/components\/oliver\/ui\/DataTable'/);
  assert.match(src, /if \(isPhone\) \{/);
  const phone = src.slice(src.indexOf("if (isPhone) {"), src.indexOf("<div className=\"wpp-scroll\">"));
  // 9 Dec 2026 (pages draft/publish, M4; Brandon: "It should always just have edit | view/publish"): the card's foot is the
  // two actions, Edit and View or Publish, side by side; What to fix moved into the SEO line.
  assert.match(phone, /\{ key: 'actions', header: 'Actions', phone: 'full', render: actions \}/, "both actions sit in the card's full-width foot");
  assert.match(phone, /<span>\{seoBadge\(r\)\}\{fixButton\(r\)\}<\/span>/, "What to fix is on each card");
  assert.match(phone, /data-tour=\{r\.path === rows\[0\]\.path \? 'pages-first-page'/, "the Tour's first-page mark is on the phone card too");
  assert.match(src, /data-testid="platform-page-edit" data-tour=\{r\.path === first \? 'pages-row-edit' : undefined\}/);
});

test("D-PBP-S4-LEADSOURCES-PHONE: the WE HOST THIS pill wraps under a long name instead of being cut off", () => {
  const src = read("src/pages/spark/SparkLeadSourcesPage.tsx");
  const at = src.indexOf("We host this");
  const around = src.slice(at - 700, at);
  assert.match(around, /flex min-w-0 flex-wrap items-center/, "the name row can wrap");
  assert.match(around, /<span className="min-w-0 max-w-full truncate">\{name\}<\/span>/, "only the name shortens");
  assert.match(around, /shrink-0 whitespace-nowrap rounded-full/, "the pill keeps its own width");
  assert.ok(!/<div className="truncate text-sm font-medium text-slate-900">\s*\{name\}/.test(src), "the pill is no longer inside a truncating line");
});
