// The sign-in gate's words and its own retry (15 Oct 2026, after the platform
// database pool wedged for 54 minutes with a green /health; Brandon: "neither
// retry or clear state and retry work. Those have never worked and are useless
// buttons"). Pure parts executed; the gate's wiring source-pinned.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   G1 gateWords: drop the 503 branch                          -> "a stuck database" RED
//   G2 probePlatformHealth: return reachable on a thrown fetch  -> "an unreachable service" RED
//   G3 AppGate: take retryTick out of the effect deps            -> "Retry restarts the check" RED
//   G4 AppGate: put back "check your internet"                  -> "never blames the internet" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gateWords, probePlatformHealth, AUTO_RETRY_MS, AUTO_RETRY_MAX } from "../src/lib/gateWords.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const gate = readFileSync(path.join(ROOT, "src/app/AppGate.tsx"), "utf8").replace(/\r\n/g, "\n");

test("a stuck database (our /health answers 503) is named as ours, with the retry countdown (G1)", () => {
  const w = gateWords("timeout", { reachable: true, status: 503, db: "stuck" }, 1);
  assert.match(w, /^Our database connection is stuck on our side; the service's own health check is reporting it\. This is not your internet or your browser\. Trying again in 15 seconds \(try 1 of 8\)\.$/);
});

test("a service that is up but whose sign-in check hangs says so; an unreachable service says it is restarting", () => {
  assert.match(gateWords("timeout", { reachable: true, status: 200, db: "ok" }, 2), /^Our service is up, but your sign-in check did not come back in time\. This is on our side, not your internet or your browser\. Trying again in 15 seconds \(try 2 of 8\)\.$/);
  assert.match(gateWords("network", { reachable: true, status: 200, db: null }, 3), /could not be read\. This is on our side/);
  assert.match(gateWords("timeout", { reachable: false, reason: "fetch failed" }, 1), /^Our service could not be reached\. It is most likely restarting after an update, which takes about two minutes\. Trying again in 15 seconds/);
  assert.match(gateWords("timeout", { reachable: true, status: 200, db: "ok" }, 9), /Still not through after 8 tries\. Click Retry to try again, or Clear & Retry to reset this browser's sign-in\.$/);
  for (const w of [gateWords("timeout", { reachable: true, status: 200, db: "ok" }, 1), gateWords("network", { reachable: false, reason: "x" }, 1)]) {
    assert.equal(/internet/.test(w.replace(/not your internet/g, "")), false, "never tells the person to check their internet");
  }
  assert.equal(AUTO_RETRY_MS, 15000); assert.equal(AUTO_RETRY_MAX, 8);
});

test("the probe reads our /health: ok, 503 with db, unreachable on a thrown fetch, unreachable on a hang (G2)", async () => {
  const ok = await probePlatformHealth("https://api.example/", async () => ({ status: 200, json: async () => ({ ok: true, db: "ok" }) }));
  assert.deepEqual(ok, { reachable: true, status: 200, db: "ok" });
  const stuck = await probePlatformHealth("https://api.example", async () => ({ status: 503, json: async () => ({ ok: false, db: "stuck" }) }));
  assert.deepEqual(stuck, { reachable: true, status: 503, db: "stuck" });
  const down = await probePlatformHealth("https://api.example", async () => { throw new TypeError("fetch failed"); });
  assert.deepEqual(down, { reachable: false, reason: "fetch failed" });
  const t0 = Date.now();
  const hung = await probePlatformHealth("https://api.example", (_url, init) => new Promise((_, reject) => { init.signal.addEventListener("abort", () => reject(new Error("aborted"))); }), 100);
  assert.equal(hung.reachable, false);
  assert.ok(Date.now() - t0 < 1000, "a hanging /health is given up within the cap");
  assert.deepEqual(await probePlatformHealth(undefined), { reachable: false, reason: "no platform-api address" });
  let url = "";
  await probePlatformHealth("https://api.example/", async (u) => { url = String(u); return { status: 200, json: async () => ({}) }; });
  assert.match(url, /^https:\/\/api\.example\/health\?t=\d+$/, "one slash, the health route, a cache-buster");
});

test("Retry restarts the sign-in check: the bootstrap effect depends on the retry tick and every button bumps it (G3)", () => {
  assert.match(gate, /\}, \[isAuthenticated, activeAccount, retryTick(?:, linkScreenKey)?\]\);/, "the bootstrap effect re-runs on retryTick (and once the several-sign-ins link screen is answered, 8 Dec 2026)");
  assert.match(gate, /const \[retryTick, setRetryTick\] = useState\(0\);/);
  assert.match(gate, /function startOver\(\) \{[\s\S]*?setRetryTick\(\(t\) => t \+ 1\);[\s\S]*?\}/);
  assert.match(gate, /onClick=\{\(\) => \{ autoRetriesRef\.current = 0; startOver\(\); \}\}\s*>\s*Retry/, "Retry");
  assert.match(gate, /appState\.setBootstrap\(null\);\s*autoRetriesRef\.current = 0;\s*startOver\(\);/, "Switch Tenant");
  assert.match(gate, /Session not established[\s\S]{0,600}startOver\(\); \}\}\s*>\s*Retry/, "the Session not established screen has Retry too");
  assert.match(gate, /autoRetryTimerRef\.current = setTimeout\(\(\) => \{[\s\S]*?setRetryTick\(\(t\) => t \+ 1\);[\s\S]*?\}, AUTO_RETRY_MS\);/, "the gate retries on its own");
  assert.match(gate, /const probe = await probePlatformHealth\(import\.meta\.env\.VITE_PLATFORM_API_BASE_URL\);/, "it asks /health first");
  assert.match(gate, /setError\(gateWords\(isTimeout \? 'timeout' : 'network', probe, attempt, AUTO_RETRY_MAX\)\);/);
  assert.match(gate, /autoRetriesRef\.current = 0; \/\/ the check came back/, "a successful check starts the count over");
});

test("the gate never blames the internet or a warm-up any more (G4)", () => {
  assert.equal(/check your internet/.test(gate), false);
  assert.equal(/taking a moment to wake up/.test(gate), false);
  assert.equal(/did not return any bootstrap information/.test(gate), false);
});
