// D-STELLA-1099-THRESHOLD-2026 (16 Nov 2026): the 1099-NEC threshold is no
// longer a fixed $600 (One Big Beautiful Bill Act section 70433: $2,000 for
// payments from 1 Jan 2026, indexed by the IRS from 2027). The amount for the
// year comes from oliver-api (GET /ledger/ten99 returns `threshold`), so no
// Portal screen words may name a fixed 1099 dollar amount.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|json)$/.test(name)) out.push(p);
  }
  return out;
}

test("no Portal source pairs a fixed dollar amount with the 1099 threshold", () => {
  const offenders = [];
  for (const file of walk(join(ROOT, "src"))) {
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      if (/1099|W-9/i.test(line) && /\$\s?(600|2,?000)\b/.test(line)) offenders.push(`${file}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test("the three screens that named $600 now name the year's threshold", () => {
  const read = (p) => readFileSync(join(ROOT, p), "utf8");
  assert.match(read("src/analytics/reportNotes.ts"), /paid enough this year to need a 1099/);
  assert.match(read("src/components/argus/argusIntents.ts"), /against that year's IRS 1099 threshold/);
  assert.match(read("src/pages/stella/StellaVendorsPage.tsx"), /over the year's IRS 1099 threshold/);
});
