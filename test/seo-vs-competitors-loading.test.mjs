// test/seo-vs-competitors-loading.test.mjs - D-SEO-RANKINGS-LOADING-FOREVER (page-by-page pre-walk, fifth pass,
// 27 Nov 2026): Digital Presence > SEO > Keywords & Rankings > Rankings, "You and your competitors", said
// "Loading…" and never stopped for a business without the SEO Tools add-on (GET /arion/seo/competitors answers
// 403, the panel turned the failure into "no data", and "no data and no error" was shown as Loading). The same
// happened with no website picked. Loading… now shows only while the read is running.
// Also the foot line read "Places from our latest rank check;: means not in the results read."
// MUTATION-TESTED: the fetcher's .catch back to `() => null` -> test 2 red; `busy` back to
// `(loading || (!data && !error))` -> test 3 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/arion/pages/seo/SeoVsCompetitors.tsx", import.meta.url), "utf8").replace(/\r/g, "");

// The two helpers are plain values: run them without the React imports.
function load() {
  const body = src
    .slice(src.indexOf("export const NOT_READ"), src.indexOf("/** How many competitors get a column"))
    .replace(/export /g, "")
    .replace(" as const", "")
    .replace("(loading: boolean, read: unknown, error: unknown): boolean", "(loading, read, error)");
  return new Function(`${body}; return { NOT_READ, vsCompetitorsBusy };`)();
}
const { NOT_READ, vsCompetitorsBusy } = load();

test("Loading shows before the first answer and while a read runs, never after it ended", () => {
  assert.equal(vsCompetitorsBusy(false, null, null), true, "first paint, before the read starts");
  assert.equal(vsCompetitorsBusy(true, null, null), true, "the read is running");
  assert.equal(vsCompetitorsBusy(true, { competitors: [] }, null), true, "a re-read is running");
  assert.equal(vsCompetitorsBusy(false, NOT_READ, null), false, "the read failed (add-on off): not Loading");
  assert.equal(vsCompetitorsBusy(false, { competitors: [] }, null), false, "the read answered");
  assert.equal(vsCompetitorsBusy(false, null, "Failed to load data"), false, "an error is not Loading");
});

test("a failed read, an empty answer and no website all end as NOT_READ, never as null", () => {
  const fetcher = src.slice(src.indexOf("useArionData<"), src.indexOf("[activeSiteId]"));
  assert.match(fetcher, /\.catch\(\(\) => NOT_READ\)/);
  assert.match(fetcher, /\.then\(\(r\) => r \|\| NOT_READ\)/);
  assert.match(fetcher, /: Promise\.resolve\(NOT_READ\)/);
  assert.doesNotMatch(fetcher, /=> null|resolve\(null\)/);
});

test("the Loading line follows the read, not 'no data'", () => {
  const line = src.split("\n").find((l) => l.includes("Loading…</div>"));
  assert.ok(line, "the Loading line is there");
  assert.match(line, /\{busy && /);
  assert.match(src, /const busy = vsCompetitorsBusy\(loading, read, error\);/);
  assert.doesNotMatch(src, /!data && !error\)\) &&/);
  // What is shown from the answer still reads the real answer only.
  assert.match(src, /const data = read && read !== NOT_READ \? \(read as SeoCompetitorsResponse\) : null;/);
});

test("the foot line says what the dash means", () => {
  assert.match(src, /Places from our latest rank check\. A dash means not in the results read\./);
  assert.doesNotMatch(src, /rank check;:/);
});
