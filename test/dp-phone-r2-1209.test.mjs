// Codex phone (390x844) regrade of Digital Presence, 9 Dec 2026: six findings scored 3. Pure helpers are run; screens are read as source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cwvCounts, inpNeedsVisitors } from "../src/arion/pages/website/cwvSummary.ts";
import { isThisMonthOrLater, monthRangeLong, monthRangeShort, socialMeters } from "../src/lib/socialLimits.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const band = (k, v) => (k === "lcp" ? (v <= 2500 ? "Good" : "Poor") : k === "inp" ? (v <= 200 ? "Good" : "Poor") : v <= 0.1 ? "Good" : "Poor");
const metrics = [{ key: "lcp", label: "LCP", value: 2380 }, { key: "inp", label: "INP", value: 145 }, { key: "cls", label: "CLS", value: 0.02 }];
const labOnly = { status: "ok", source: "lab", metrics: { lcp: { p75: 2380 }, inp: { p75: null }, cls: { p75: 0.02 } } };

test("1 site speed: the count matches its source (a lab test cannot measure INP)", () => {
  assert.equal(inpNeedsVisitors(labOnly), true);
  const c = cwvCounts(metrics, band, labOnly);
  assert.deepEqual([c.goodCount, c.measuredCount, c.totalCount, c.missingNote], [2, 2, 3, "INP needs real visitors"]);
  // real-visitor numbers for all three: all 3 count, no note
  const field = { status: "ok", source: "field_page", metrics: { inp: { p75: 150 } } };
  const f = cwvCounts(metrics, band, field);
  assert.deepEqual([f.goodCount, f.measuredCount, f.missingNote], [3, 3, ""]);
  assert.equal(cwvCounts(metrics, band, null).measuredCount, 3);
});

test("1 site speed: the page headline and tile say what was measured", () => {
  const s = src("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(s, /cwvCounts\(metricsSummary, cwvBand, cwvData\)/);
  assert.match(s, /Core Web Vitals measured, and/);
  assert.match(s, /delta=\{missingNote \|\| undefined\}/);
  assert.match(s, /Needs real visitors: a lab test cannot measure it/);
});

test("2 social hub: Posts this month names the days it counts", () => {
  const dec9 = Date.UTC(2026, 11, 9, 12);
  assert.equal(monthRangeShort(dec9), "Dec 1–9");
  assert.equal(monthRangeLong(dec9), "December 1–9");
  assert.equal(monthRangeShort(Date.UTC(2026, 11, 1, 5)), "Dec 1");
  const m = socialMeters({ networksUsed: 0, networksLimit: null, postsUsed: 0, postsLimit: null }, dec9);
  assert.equal(m[1].label, "Posts this month");
  assert.equal(m[1].range, "Dec 1–9");
  assert.match(m[1].hover, /December 1–9/);
  assert.match(src("src/components/myBrand/SocialLimitsChip.tsx"), /m\.range \? `\$\{m\.label\} \(\$\{m\.range\}\)`/);
});

test("2 social hub: Posts and results opens on this month and later, earlier ones behind Show earlier", () => {
  const dec9 = Date.UTC(2026, 11, 9, 12);
  assert.equal(isThisMonthOrLater("2026-11-19T18:55:00Z", dec9), false);
  assert.equal(isThisMonthOrLater("2026-12-01T00:00:00Z", dec9), true);
  assert.equal(isThisMonthOrLater("2026-12-20T10:00:00Z", dec9), true);
  const s = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(s, /showEarlier \? chipOnly\(filtered\) : chipOnly\(filtered\)\.filter\(\(p\) => isThisMonthOrLater/);
  assert.match(s, /Show earlier \(\$\{earlierCount\}\)/);
  assert.match(s, /and upcoming: /);
  assert.match(src("src/styles/index.css"), /spark-usage-pill\[data-usage-meter="posts"\] \{ grid-column: 1 \/ -1; \}/);
});

test("3 traffic: not connected says the status and the period", () => {
  const s = src("src/arion/analytics/AnalyticsNotConnected.tsx");
  assert.match(s, /Google Analytics: not connected\. Reporting period: the last 30 days once connected/);
  assert.match(s, /data-testid="analytics-status"/);
});

test("4 set-up items: a phone shows a compact checklist, one row each, Not done and an arrow", () => {
  const s = src("src/components/insights/EngagementAlertCallout.tsx");
  assert.match(s, /const \{ isPhone \} = useBreakpoint\(\)/);
  assert.match(s, /data-setup-checklist/);
  assert.match(s, /NOT DONE/);
  assert.match(s, /ChevronRight/);
  assert.match(s, /filter\(\(a\) => !\(isPhone && a\.severity === "setup"\)\)/);
});

test("5 hosting: the phone menu has Hosting overview as a row of its own; the desktop menu does not repeat it", () => {
  const s = src("src/components/SubNav.tsx");
  assert.match(s, /label: "", menuOnly: true,\s+items: \[\s+\{ key: "arion_hosting_overview", label: "Hosting overview"/);
  assert.match(s, /if \(group\.menuOnly && !inMenu\) return null;/);
});

test("6 new post on a phone: only the draft-setup fields, with the note kept and Ask IDA to draft", () => {
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /\{!phone && \(\s+<>\s+<label style=\{label\}>Address/);
  assert.match(s, /data-testid="post-setup-site"/);
  assert.match(s, /data-testid="post-setup-ask-ida"/);
  assert.match(s, /Or ask IDA to draft it/);
  assert.match(s, /data-testid="post-phone-note"/);
  assert.match(s, /export const PHONE_POST_WORDS = "On a phone: write the title and text and save a draft with the standard post layout. Finishing the layout on a computer is optional, or ask IDA."/);
});
