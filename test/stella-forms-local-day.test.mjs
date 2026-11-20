// D-STELLA-FORMS-DATE-UTC (money loop walk, Summit Lawn & Landscape, 19 Nov 2026 7 PM Central).
//
// Ledger & Reporting > Bills > Record a bill opened on 11/20/2026 and the bill's
// Pay this bill > Paid on said 11/20/2026 on the evening of 19 Nov: every STELLA
// money form started on the UTC day. They start on the owner's own day now
// (src/lib/localDay.ts).
//
// MUTATION CHECK: StellaBillsPage back to toISOString().slice(0, 10) -> "no
// STELLA money form" RED; localDayIso returning the UTC day -> "the owner's
// own day" RED (when the test runs where the two days differ, and always on
// the fixed evening date below).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { localDayIso } from "../src/lib/localDay.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the owner's own day", () => {
  assert.equal(localDayIso(new Date(2026, 10, 19, 19, 25)), "2026-11-19");
  assert.equal(localDayIso(new Date(2026, 10, 30, 23, 59)), "2026-11-30");
});

test("no STELLA money form starts on the UTC day", () => {
  const dir = path.join(ROOT, "src/pages/stella");
  const files = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(n)) files.push(p); } };
  walk(dir);
  const bad = [];
  for (const f of files) {
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((l, i) => {
      if (!l.includes("new Date().toISOString().slice(0, 10)")) return;
      // A file name stamped on a download is not a date the owner books.
      if (/\.(csv|pdf|xlsx)|fileBase|filename|download|\$\{format\}/i.test(l)) return;
      bad.push(`${path.relative(ROOT, f)}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, [], "these start a booked date on the UTC day");
});
