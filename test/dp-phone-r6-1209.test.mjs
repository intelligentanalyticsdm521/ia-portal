// Codex phone r5 (9 Dec 2026): set-up card first, site picker search + New, sticky New post footer, Social Hub month chips, Keywords & Rankings after Menu.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pickerOptions, SITE_SEARCH_FROM } from "../src/arion/siteLabel.ts";
import { monthStatusCounts } from "../src/lib/socialLimits.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1 Dashboard on a phone: the set-up card (first three, Show all) sits above the site picker", () => {
  const w = src("src/arion/ArionPageWrapper.tsx");
  assert.match(w, /phone && key === 'arion_dashboard' && <EngagementAlertCallout platform="arion" variant="top" \/>/);
  assert.ok(w.indexOf('variant="top"') < w.indexOf("<ArionPageHeader"));
  const c = src("src/components/insights/EngagementAlertCallout.tsx");
  assert.match(c, /PHONE_SETUP_VISIBLE = 3/);
  assert.match(c, /data-setup-show-all/);
  assert.match(c, /Show all \(\$\{setupItems\.length\}\)/);
  assert.match(src("src/pages/arion/ArionOverviewPage.tsx"), /<EngagementAlertCallout platform="arion" hideSetupOnPhone \/>/);
});

test("1 Home on a phone: a Digital Presence row links straight to the Dashboard list", () => {
  assert.match(src("src/pages/OverviewPage.tsx"), /<EngagementAlertCallout platform="arion" variant="homeLink" \/>/);
  assert.match(src("src/components/insights/EngagementAlertCallout.tsx"), /to="\/app\/services\/arion_dashboard" data-home-setup-link/);
});

const mk = (n) => Array.from({ length: n }, (_, i) => ({ siteId: `S${i}`, primaryDomain: `site${i}.example.com`, wpUrl: null, createdAt: `2026-0${(i % 9) + 1}-01T00:00:00Z` }));

test("2 Site picker: the newest site is first and marked New; the rest follow newest to oldest", () => {
  const sites = mk(12);
  const o = pickerOptions(sites, "S3", "S3", "");
  assert.equal(o.length, 12);
  assert.equal(o[0].isNew, true);
  assert.equal(o.filter((x) => x.isNew).length, 1);
  assert.equal(o.find((x) => x.siteId === "S3").isMain, true);
  const at = (id) => Date.parse(sites.find((s) => s.siteId === id).createdAt || "") || -Infinity;
  for (let i = 1; i < o.length; i++) assert.ok(at(o[i - 1].siteId) >= at(o[i].siteId));
});

test("2 Site picker: a search narrows by name and keeps the picked site", () => {
  const o = pickerOptions(mk(12), null, "S5", "site1");
  assert.ok(o.every((x) => x.label.includes("site1") || x.siteId === "S5"));
  assert.ok(o.some((x) => x.siteId === "S5"));
  assert.ok(SITE_SEARCH_FROM < 12);
  const h = src("src/arion/components/ArionPageHeader.tsx");
  assert.match(h, /data-site-search/);
  assert.match(h, /sites\.length > SITE_SEARCH_FROM/);
});

test("2 New post on a phone: Cancel, Ask IDA and Save draft sit in a sticky footer", () => {
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /data-post-setup-footer=\{phone \? 'sticky' : undefined\}/);
  assert.match(s, /position: 'sticky', bottom: 0/);
});

test("3 Social Hub: this month's posts by status, counted in the month of their date", () => {
  const now = Date.parse("2026-12-09T12:00:00Z");
  const c = monthStatusCounts([
    { status: "scheduled", scheduled_for: "2026-12-17T10:00:00Z" },
    { status: "published", published_at: "2026-12-02T10:00:00Z" },
    { status: "published", published_at: "2026-11-30T10:00:00Z" },
    { status: "failed", scheduled_for: "2026-12-05T10:00:00Z" },
    { status: "draft", created_at: "2026-12-08T10:00:00Z" },
  ], now);
  assert.deepEqual(c, { total: 4, scheduled: 1, posted: 1, failed: 1 });
});

test("3 Social Hub on a phone: the strip's chips narrow the list in place", () => {
  const s = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(s, /data-social-month-strip/);
  assert.match(s, /This month: \{monthCounts\.total\}</);
  for (const k of ["scheduled", "published", "failed"]) assert.ok(s.includes(`["${k}", "`));
  assert.match(s, /chipOnly\(posts\)/);
  assert.ok(s.includes("{hubTabs}" + String.fromCharCode(10) + "      {monthStrip}"), "r7: the strip sits right under the tabs");
});

test("4 phone Menu: Keywords & Rankings is a direct row beside Dashboard, only in the menu", () => {
  const s = src("src/components/SubNav.tsx");
  const i = s.indexOf('label: "", menuOnly: true,');
  assert.ok(i > 0);
  const grp = s.slice(i, s.indexOf("],", i));
  assert.match(grp, /key: "arion_seo_rankings", label: "Keywords & Rankings"/);
  assert.match(grp, /key: "arion_hosting_overview"/);
});

test("1 Home on a phone: the row sits right under the greeting; 3 the strip says how many it is showing", () => {
  assert.match(src("src/pages/OverviewPage.tsx"), /order-\[-1\] md:order-none"><EngagementAlertCallout platform="arion" variant="homeLink" \/>/);
  assert.match(src("src/pages/myBrand/SocialCalendarPage.tsx"), /data-social-month-showing/);
});
