// test/spark-contacts-banner-counts.test.mjs - SPARK Contacts against the approved plan limits mockup
// (walks/MOCKUP_PLAN_LIMITS_2026-11-16 section 5a) and two defects from the coordinator's DEV click
// (17 Nov 2026, Walk PL SPARK Free 395). Fixed on fix/mockup-parity-1117.
//
//   D-SPARK-BANNER-NO-LEFT-NO-CLOSE   the banner had no "100 contacts left" line and no x, and rounded 79.6%
//                                     up: at 398 of 500 it said "80% full" (Question 2: from 80%)
//   D-USAGE-STRIP-STALE-AFTER-SAVE    the usage strip ("CONTACTS n / 500") and the banner kept the old number
//                                     after Save contact until a reload
//   D-CONTACTS-ALL-COUNT-OFF          the All pill counted the list's ROWS (companies + people with no
//                                     company), so a contact added at a company never moved it (396 while
//                                     there were 397, then 398); LUMEN meta now carries people_total
//
// MUTATIONS (17 Nov 2026, each made once, this file red, restored):
//   M1 capacityPct back to Math.round: 1 red          M2 limitBand back to Math.round: 1 red
//   M3 the banner's left line not drawn: 1 red         M4 UsageChip drops `version` from its effect: 1 red
//   M5 contactsCounts.all back to meta.total: 1 red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { limitBand, leftWords } from "../src/lib/planLimit.ts";
import { contactsCounts } from "../src/lib/customerModel.ts";
import { refreshSparkUsage, sparkUsageVersion, subscribeSparkUsage } from "../src/lib/sparkUsageRefresh.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      export { SparkCapacityBanner, capacityPct, contactNearSentence, bandFor } from "./src/components/spark/SparkCapacityBanner.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(C, props));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

test("no banner below 80%, never rounded up: 398 of 500 is 79.6%", () => {
  assert.equal(ui.bandFor(ui.capacityPct(398, 500)), null);
  assert.equal(ui.bandFor(ui.capacityPct(400, 500)), "high");
  assert.equal(ui.bandFor(ui.capacityPct(449, 500)), "high");
  assert.equal(ui.bandFor(ui.capacityPct(450, 500)), "critical");
  assert.equal(ui.render(ui.SparkCapacityBanner, { label: "Your contact plan", used: 398, cap: 500 }), "");
  assert.equal(limitBand(398, 500), null, "the shared banner (PlanLimitBanner) too");
  assert.equal(limitBand(400, 500), "high");
  assert.equal(limitBand(449.6, 500), "high", "89.9% stays orange");
  // A forced banner below 80% says the whole percent rounded down.
  assert.match(ui.render(ui.SparkCapacityBanner, { label: "Your contact plan", used: 398, cap: 500, alwaysShow: true }), /79% full/);
});

test("the mockup's banner at 400 of 500: the sentence, the x, 100 contacts left, the way up", () => {
  const sentence = ui.contactNearSentence(400, 500, true);
  assert.equal(sentence, "You have 400 contacts of the 500 your SPARK plan includes. Upgrade to a paid SPARK plan for more.");
  assert.equal(ui.contactNearSentence(1, 500, false), "You have 1 contact of the 500 your SPARK plan includes. Choose a bigger contact volume on Plan & Pricing for more.");
  const left = leftWords({ setting: "CAP_SPARK_CONTACTS_ENFORCE", limit: 500, used: 400, unit: "contacts", wayUp: { kind: "upgrade", label: "" }, sentence });
  assert.equal(left, "100 contacts left");
  const html = ui.render(ui.SparkCapacityBanner, { label: "Your contact plan", used: 400, cap: 500, sentence, left, onClose: () => {}, action: "WAYUP" });
  assert.ok(html.includes(sentence));
  assert.match(html, /data-testid="spark-capacity-left"[^>]*>100 contacts left</);
  assert.match(html, /data-testid="spark-capacity-close"/);
  assert.equal((html.match(/WAYUP/g) || []).length, 1, "the button once, on the left line's row");
  assert.ok(html.indexOf("100 contacts left") < html.indexOf("WAYUP"));
});

test("the contacts banner always passes the sentence, the left line and the x", () => {
  const src = read("src/components/spark/SparkCapacityBanner.tsx");
  assert.match(src, /const words = note\?\.sentence \|\| \(isContacts && !unlimited && cap > 0 \? contactNearSentence\(used, cap, free\) : undefined\);/);
  assert.match(src, /left=\{leftWords\(shape\) \|\| undefined\}/);
  assert.match(src, /onClose=\{\(\) => \{ setClosedAt\(used\); if \(note\) dismissLimitNote\(note\); \}\}/);
});

test("D-USAGE-STRIP-STALE-AFTER-SAVE: a save reads the usage again (the strip and the banner)", () => {
  let heard = 0;
  const off = subscribeSparkUsage(() => { heard += 1; });
  const v = sparkUsageVersion();
  refreshSparkUsage();
  assert.equal(sparkUsageVersion(), v + 1);
  assert.equal(heard, 1);
  off();
  refreshSparkUsage();
  assert.equal(heard, 1, "unsubscribed");
  for (const f of ["src/components/spark/UsageChip.tsx", "src/components/spark/SparkCapacityBanner.tsx"]) {
    const src = read(f);
    assert.match(src, /useSyncExternalStore\(subscribeSparkUsage, sparkUsageVersion, sparkUsageVersion\)/, f);
    assert.match(src, /\}, \[get, ready, version\]\);/, `${f}: the usage read runs again on a refresh`);
  }
  const page = read("src/pages/spark/SparkContactsPage.tsx");
  // review/1117 (D-OLIVER-RECORD-CLOSES-ON-ADD, SPARK half): reload may be quiet (opts), still reads the usage again.
  assert.match(page, /const reload = useCallback\(async \((?:opts\?: \{ quiet\?: boolean \})?\) => \{\s*await load\((?:opts)?\);\s*refreshSparkUsage\(\);/);
  // Save contact, the import, bulk add, the drawer and the modal all reload through it.
  assert.ok((page.match(/await reload\(\);/g) || []).length >= 6, "the page's saves call reload()");
  assert.doesNotMatch(page, /await load\(\);(?![\s\S]{0,40}refreshSparkUsage)/, "no save reloads the list alone");
  assert.match(page, /onSaved=\{\(\) => \{ reload\(\); \}\}/);
});

test("D-CONTACTS-ALL-COUNT-OFF: All counts every contact, from the list's meta", () => {
  const rows = [
    { customer_kind: "company", customer_id: "1", name: "Summit", contact_count: 3 },
    { customer_kind: "person", customer_id: "9", name: "Pat" },
  ];
  // Walk PL SPARK Free: 396 rows, but 398 contacts once two were added at a company.
  assert.deepEqual(contactsCounts({ total: 396, people_total: 398, companies_total: 40, loose_people_total: 356 }, rows), { all: 398, companies: 40, notAtACompany: 356 });
  assert.deepEqual(contactsCounts({ total: 2 }, rows), { all: 2, companies: 1, notAtACompany: 1 }, "an older answer: what the page can see");
  const page = read("src/pages/spark/SparkContactsPage.tsx");
  assert.match(page, /\{ key: "all", label: "All", count: stats\.all \}/);
  assert.match(page, /setListMeta\(raw\.meta \|\| null\);/);
});
