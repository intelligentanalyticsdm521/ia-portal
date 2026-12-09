// Rest r5 (Codex, 9 Dec 2026): ONE At a glance row on Home (score chips + the invoicing numbers); a month picked at 1 mo
// is still the month at 3 mo; Search caps each heading at 5 with Show N more and puts the best match on top; Consulting
// Home's Needs you and Coming up are two counts with links at the top.
// Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scoreChips, invoicingStripItems } from "../src/pages/command/CommandDashboard.tsx";
import { biHref, parseBIAddress } from "../src/analytics/insightsBI.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// -- 1. At a glance ----------------------------------------------------------------------------------------
test("the score chips are Pulse, ARION, SPARK, OLIVER, ARGUS, each linking to its Insights; no score says why", () => {
  const chips = scoreChips({ pulse: 61, components: { arion: 68, spark: 72, oliver: 61, argus: null } }, { show: false, score: null });
  assert.deepEqual(chips.map((c) => c.key), ["pulse", "arion", "spark", "oliver", "argus"]);
  assert.deepEqual(chips.map((c) => c.score), [61, 68, 72, 61, null]);
  assert.ok(chips.every((c) => c.href.startsWith("/app/services/")));
  assert.equal(chips.find((c) => c.key === "spark").href, "/app/services/spark_ia_insights_health");
  assert.equal(chips.find((c) => c.key === "spark").why, null);
  assert.match(chips.find((c) => c.key === "argus").why, /Needs a month of ARION, SPARK and OLIVER numbers/);
  const withStella = scoreChips(null, { show: true, score: null });
  assert.match(withStella.find((c) => c.key === "stella").why, /bank lines/);
  assert.ok(withStella.every((c) => c.score == null));
});

test("Home has ONE At a glance row under the greeting holding the chips and the invoicing numbers, wrapping to a column, with no second score section", () => {
  const dash = read("src/pages/command/CommandDashboard.tsx");
  const row = dash.slice(dash.indexOf("export function HomeAtAGlance"));
  assert.match(row, /data-home-at-a-glance/);
  assert.ok(row.indexOf("data-home-score-chips") > 0 && row.indexOf("data-home-invoicing-strip") > row.indexOf("data-home-score-chips"), "both in the one row");
  assert.match(row, /flex flex-col[^"]*lg:flex-row/, "a column on a narrow screen, a row on a wide one");
  assert.match(row, /flex flex-wrap/);
  assert.doesNotMatch(dash, /IAInsightsStrip|ProductScoreCard|Business Health/, "the old low section is gone, not repeated");
  const home = read("src/pages/OverviewPage.tsx");
  assert.ok(home.indexOf("<HomeAtAGlance />") > home.indexOf("</section>") && home.indexOf("<HomeAtAGlance />") < home.indexOf("<ArgusDailySummary"));
  assert.equal(invoicingStripItems({ overdue_invoices: 1 }, { outstanding: 5, draft_count: 2 }).length, 4);
});

// -- 2. the month carries from 1 mo to 3 mo ----------------------------------------------------------------------
test("a month picked at 1 mo is still in the address when 3 mo is pressed, and back again", () => {
  const at1 = parseBIAddress("stella_ia_insights_trends", "?range=1&month=2026-11&basis=cash");
  assert.equal(at1.range, 1);
  const to3 = biHref({ ...at1, range: 3 });
  assert.match(to3, /month=2026-11/);
  assert.match(to3, /basis=cash/);
  assert.doesNotMatch(to3, /range=/, "3 mo is the default range");
  const back = parseBIAddress("stella_ia_insights_trends", `?${to3.split("?")[1]}`);
  assert.equal(back.range, 3);
  assert.match(biHref({ ...back, range: 1 }), /range=1/);
  assert.match(biHref({ ...back, range: 1 }), /month=2026-11/);
  const reset = biHref({ ...at1, range: 3, compare: "prev", sel: undefined, fa: undefined, fb: undefined });
  assert.match(reset, /month=2026-11/);
});

// -- 3. Search caps and best match -----------------------------------------------------------------------------
test("Search shows at most 5 rows under a heading with Show N more, and puts the best match on top", () => {
  const s = read("src/components/GlobalSearch.tsx");
  assert.match(s, /SEARCH_GROUP_CAP = 5;/);
  assert.match(s, /nodes\.slice\(0, SEARCH_GROUP_CAP\)/);
  assert.match(s, /Show \{more\} more/);
  assert.match(s, /data-search-show-more/);
  assert.match(s, />Best match</);
  assert.match(s, /data-search-best/);
  assert.ok(s.indexOf("data-search-best-block") < s.indexOf("data-search-all"), "the best match is above the headed lists");
});

// -- 4. Consulting Home counts -----------------------------------------------------------------------------------
test("Consulting Home's Needs you and Coming up are two counts with links above the lists", () => {
  const s = read("src/pages/consulting/v2/ClientHomePage.tsx");
  assert.match(s, /data-consulting-home-counts/);
  assert.match(s, /home\.needs_you\.length/);
  assert.match(s, /href="#consulting-needs-you"/);
  assert.match(s, /href="#consulting-coming-up"/);
  assert.ok(s.indexOf("data-consulting-home-counts") < s.indexOf('id="consulting-needs-you"'));
  assert.match(s, /id="consulting-coming-up"/);
});
