// Rest r7 (9 Dec 2026): a STELLA score names its basis (71 cash is 64 accrual), and the Insights hint says Tap on a phone.
// Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basisNote, pointVerb } from "../src/lib/stellaPeriod.ts";
import { scoreChips } from "../src/pages/command/CommandDashboard.tsx";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("basisNote and pointVerb say what they say", () => {
  assert.equal(basisNote("accrual"), "accrual basis");
  assert.equal(basisNote("cash"), "cash basis");
  assert.equal(basisNote(undefined), "cash basis");
  assert.equal(pointVerb(true), "Tap");
  assert.equal(pointVerb(false), "Click");
});

test("Home's STELLA chip carries the basis; the others do not", () => {
  const pulse = { pulse: 61, components: { arion: 68, spark: 54, oliver: 62, argus: 59 } };
  const cash = scoreChips(pulse, { show: true, score: 71, basis: "cash" }).find((c) => c.key === "stella");
  const acc = scoreChips(pulse, { show: true, score: 64, basis: "accrual" }).find((c) => c.key === "stella");
  assert.equal(cash.basis, "cash basis");
  assert.equal(acc.basis, "accrual basis");
  for (const c of scoreChips(pulse, { show: true, score: 71, basis: "cash" })) if (c.key !== "stella") assert.equal(c.basis, undefined, c.key);
});

test("Home reads the basis picked in Insights, shows it and puts it in the chip title", () => {
  const hook = read("src/hooks/useStellaScore.ts");
  assert.match(hook, /basis: kept\?\.basis \|\| "cash"|const basis = kept\?\.basis \|\| "cash"/);
  assert.match(hook, /ready: true, basis/);
  const home = read("src/pages/command/CommandDashboard.tsx");
  assert.match(home, /basis: stellaScore\.basis/);
  assert.match(home, /data-home-chip-basis/);
  assert.match(home, /STELLA score on the \$\{c\.basis\}/);
});

test("the STELLA Insights hero names the basis in its label and tip", () => {
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /m\.product === "stella" \? \{ basis: basisNote\(a\.keep\?\.basis\) \}/);
  assert.match(bi, /data-bi-hero-basis/);
  assert.match(bi, /\$\{t\.hero\.label\}\$\{t\.hero\.basis \?/);
});

test("the Insights hint says Tap on a phone and Click on desktop, never a fixed Click", () => {
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /pointVerb\(mode === "phone"\)\} a bar in Score by area to filter the page/);
  assert.doesNotMatch(bi, /"Click a bar in Score by area/);
  assert.doesNotMatch(bi, /"Click a bar or slice/);
  assert.doesNotMatch(bi, /"Click a number for its trend"/);
});

// -- search: say so when nothing holds every word ----------------------------------------------------------------
import { noMatchAllLine, wordsIn } from "../src/lib/searchMatch.ts";

test("the no-match-all line names every typed word and the word the closest results hold", () => {
  assert.equal(noMatchAllLine(["visual", "analytics"], ["analytics"]), "Nothing matches both 'visual' and 'analytics'. Closest matches for 'analytics':");
  assert.equal(noMatchAllLine(["a", "b", "c"], ["b", "c"]), "Nothing matches all of 'a', 'b' and 'c'. Closest matches for 'b' and 'c':");
  assert.equal(noMatchAllLine(["analytics"], ["analytics"]), null, "one word: nothing to say");
  assert.equal(noMatchAllLine(["visual", "analytics"], []), null, "no partial rows: the empty state speaks");
  assert.deepEqual(wordsIn("Reading your Analytics", ["visual", "analytics"]), ["analytics"]);
});

test("the search box draws that line above the results and each partial row names its word", () => {
  const s = read("src/components/GlobalSearch.tsx");
  assert.match(s, /noMatchAllLine\(words, closestWords\)/);
  assert.match(s, /strongResults\.length === 0 && help\.groups\.length === 0 && helpStrong\.length === 0/);
  assert.match(s, /data-search-no-all/);
  assert.ok(s.indexOf("data-search-no-all") < s.indexOf("data-search-best-block"), "above the results");
  assert.match(s, /data-search-matched-word/, "How To rows name their word");
  assert.match(read("src/lib/searchMatch.ts"), /where: `name, only "/, "page rows say which word they matched");
});
