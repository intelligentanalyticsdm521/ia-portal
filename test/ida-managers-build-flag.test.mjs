// test/ida-managers-build-flag.test.mjs - D-SBP-NOT-VISIBLE-1120 (Brandon, 20 Nov 2026, production: "I don't see the
// business plan at all"). Ask IDA's left list draws "Strategic Business Plan" only when the build has
// VITE_IDA_MANAGERS on (pages/argus/AskArgusPage.tsx, config/featureFlags.ts). The DevOps variable group sets it to 1,
// but a defect fix deploys DIRECT from a local `vite build`, which reads only the committed .env.production; that file
// did not name it, so every direct deploy on 20 Nov (93d5d262 .. 4cdf623c) shipped a bundle with the managers OFF and
// overwrote the 08:00Z release build that had them on. The committed file now names it, so both builds agree.
//   1. .env.production sets VITE_IDA_MANAGERS to a value the Portal's own reader (lib/managers.ts) reads as on
//   2. the Ask IDA left list's Strategic Business Plan entry is gated by that flag and nothing else on the client
// MUTATION (20 Nov 2026): VITE_IDA_MANAGERS=0 in .env.production -> case 1 RED; removed line -> case 1 RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { idaManagersFlag } from "../src/lib/managers.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/** The KEY=value lines of a dotenv file, comments and blanks skipped (Vite's own parse for these plain lines). */
function dotenv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trim().startsWith("#")) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

test("1. the production build file switches the IDA managers (and the Strategic Business Plan) on", () => {
  const env = dotenv(read(".env.production"));
  assert.ok("VITE_IDA_MANAGERS" in env, ".env.production names VITE_IDA_MANAGERS (a direct deploy builds from this file only)");
  assert.equal(idaManagersFlag(env), true, `.env.production VITE_IDA_MANAGERS=${env.VITE_IDA_MANAGERS} must read as on`);
});

test("2. Ask IDA's left list draws Strategic Business Plan behind IDA_MANAGERS_ENABLED", () => {
  const src = read("src/pages/argus/AskArgusPage.tsx");
  const at = src.indexOf("data-ida-plan-head");
  assert.ok(at > 0, "the left list has the plan entry");
  const before = src.slice(Math.max(0, at - 700), at);
  assert.match(before, /\{IDA_MANAGERS_ENABLED && \(/, "the entry sits behind the build flag");
  assert.match(read("src/config/featureFlags.ts"), /IDA_MANAGERS_ENABLED: boolean = idaManagersFlag\(/, "the flag is read by lib/managers idaManagersFlag");
});
