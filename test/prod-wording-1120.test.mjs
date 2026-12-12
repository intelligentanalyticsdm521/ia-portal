// test/prod-wording-1120.test.mjs: the wording defects from the 20 Nov 2026 production health analysis.
//   D-PROD-1120-ARION-WP-SCREENS-ON-STUDIO-SITE  Menus, Media and Domain & DNS showed WordPress plugin checks on a Studio site.
//   D-PROD-1120-RAW-CODES-ON-SCREEN              Customers tags (job_completed), Schedule job status (In_progress).
//   D-PROD-1120-SEGMENT-FILTER-UNREADABLE        the 40 seeded segments said "Filter could not be read".
//   D-PROD-1120-EM-DASH-SPARK                    em dashes in SPARK Lead sources wording.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { plainCode } from "../src/lib/plainCode.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("plainCode says a stored code in plain words and leaves typed text alone", () => {
  assert.equal(plainCode("job_completed"), "Job Completed");
  assert.equal(plainCode("in_progress"), "In Progress");
  assert.equal(plainCode("engagement:cold"), "Engagement: Cold");
  assert.equal(plainCode("source:stripe_sync"), "Source: Stripe Sync");
  assert.equal(plainCode("nps_detractor"), "NPS Detractor");
  assert.equal(plainCode("source:csv_import"), "Source: CSV Import");
  assert.equal(plainCode("called: 2nd attempt"), "called: 2nd attempt");
  assert.equal(plainCode("not interested"), "not interested");
  assert.equal(plainCode("e2e-tag-1775682565556"), "e2e-tag-1775682565556");
  assert.equal(plainCode(""), "");
});

test("Customers tag chips and the Schedule rail show codes in words", () => {
  assert.match(read("src/components/oliver/customer/CustomerListActions.tsx"), /\{plainCode\(name\)\}/);
  // The rail no longer prints the stored status code at all (phone r6): it says "No date yet" in words.
  assert.match(read("src/components/oliver/NeedsSchedulingRail.tsx"), /No date yet/);
});

test("Menus, Media and Domain & DNS do not run WordPress checks on a Studio site", () => {
  const menus = read("src/arion/pages/website/WebsiteMenus.tsx");
  assert.match(menus, /!isPluginSite\(selectedSite as any\)[\s\S]{0,200}<StudioSiteNotice/);
  assert.match(menus, /return <PluginMenus \/>/);
  const media = read("src/arion/pages/website/PerformanceImages.tsx");
  // 8 Dec 2026: a Studio site's Media page is its own picture library (StudioMedia: the notice, then the pictures and Upload).
  assert.match(media, /!isPluginSite\(selectedSite as any\)\) return <StudioMedia /);
  assert.match(media, /function StudioMedia[\s\S]{0,1400}<StudioSiteNotice title="Media">/);
  assert.match(media, /return <PluginMedia \/>/);
  const dns = read("src/arion/pages/hosting/DomainHealthPanel.tsx");
  assert.match(dns, /studio=\{studio\}/);
  assert.match(dns, /Your domain points at \$\{r\.found\.join\(', '\)\}\./);
});

test("the seeded segments' old filter shape is read in words", () => {
  const src = read("src/pages/spark/SparkSegmentsPage.tsx");
  assert.match(src, /export function describeLegacyFilters/);
  assert.match(src, /const legacy = describeLegacyFilters\(parsed\)/);
});

test("OLIVER and SPARK screens: no em dash written as an entity or an escape (test/em-dash-guard only sees the typed character)", () => {
  const bad = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) { walk(rel); continue; }
      if (!/\.tsx?$/.test(e.name)) continue;
      read(rel).split("\n").forEach((l, i) => {
        if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)) return;
        if (/&mdash;|&#8212;|&#x2014;|\\u2014|\\u\{2014\}/i.test(l)) bad.push(`${rel}:${i + 1}`);
      });
    }
  };
  for (const d of ["src/pages/oliver", "src/pages/spark", "src/components/oliver", "src/components/spark"]) walk(d);
  assert.deepEqual(bad, []);
});
