#!/usr/bin/env node
// sync-scheduling-calendar.mjs: copy the ONE scheduling calendar (7 Dec 2026)
// from the Portal, its source, into the booking site or the customer app, and
// print the hash every repo's scheduling-calendar test pins.
//
//   node scripts/sync-scheduling-calendar.mjs                 # print the hash only
//   node scripts/sync-scheduling-calendar.mjs C:\dev\iadm\w33-oliver-ops
//   node scripts/sync-scheduling-calendar.mjs C:\dev\iadm\w33-customer-portal
//
// The repo is told apart by its package.json name: oliver-ops (book.getida.ai)
// keeps the files in src/booking/components/scheduling/, oliver-customer-portal
// in src/components/scheduling/. Line endings are written as LF.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(ROOT, "src", "components", "oliver", "scheduling");
export const SHARED_FILES = ["calendarLib.ts", "SchedulingCalendar.tsx"];
const TARGET_DIRS = {
  "oliver-ops": ["src", "booking", "components", "scheduling"],
  "oliver-customer-portal": ["src", "components", "scheduling"],
};

const lf = (s) => s.replace(/\r\n/g, "\n");

/** One hash over both files, LF line endings, in SHARED_FILES order. */
export function sharedHash(dir) {
  const h = createHash("sha256");
  for (const f of SHARED_FILES) h.update(lf(readFileSync(join(dir, f), "utf8"))).update("\0");
  return h.digest("hex");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const target = process.argv[2];
  if (target) {
    const name = JSON.parse(readFileSync(join(target, "package.json"), "utf8")).name;
    const rel = TARGET_DIRS[name];
    if (!rel) { console.error(`Unknown repo "${name}": expected ${Object.keys(TARGET_DIRS).join(" or ")}.`); process.exit(1); }
    const out = join(target, ...rel);
    mkdirSync(out, { recursive: true });
    for (const f of SHARED_FILES) writeFileSync(join(out, f), lf(readFileSync(join(SRC_DIR, f), "utf8")));
    console.log(`Copied ${SHARED_FILES.join(", ")} to ${out}`);
  }
  console.log(`SCHEDULING_CALENDAR_SHA256 = ${sharedHash(SRC_DIR)}`);
}
