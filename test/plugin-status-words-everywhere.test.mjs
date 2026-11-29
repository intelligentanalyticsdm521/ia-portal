// 29 Nov 2026: no page prints a raw plugin / site status code to the owner; all go through src/arion/pluginStatusWords.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pluginStatusWords, siteStatusLabel, sslStatusLabel, updateLogStatusLabel } from "../src/arion/pluginStatusWords.ts";

function walk(d) {
  return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) ? [p] : []; });
}
const files = [...walk("src/arion"), ...walk("src/pages/arion")];

test("no page renders a raw status field inside JSX", () => {
  const bad = [];
  const re = /\{\s*(pluginStatus|plugin_status|[\w.?]*\.(siteStatus|sslStatus|plugin_status))\b[^}]*\}|\{\s*e\.status\s*\}|\|\|\s*'unknown'\)\s*\}/;
  for (const f of files) {
    readFileSync(f, "utf8").split(/\r?\n/).forEach((l, i) => {
      if (/^\s*(\/\/|\*)/.test(l)) return;
      if (/pluginStatusWords\(|siteStatusLabel\(|sslStatusLabel\(|updateLogStatusLabel\(/.test(l)) return;
      if (/>\s*\{[^}]*(pluginStatus|plugin_status|siteStatus|sslStatus)[^}]*\}\s*</.test(l) || /\(status: \{/.test(l) || /\{\s*e\.status\s*\}/.test(l) || /\[\s*'(Site status|SSL|Certificate)'\s*,\s*data\?\.hosting\.\w+\s*\|\|/.test(l)) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});

test("the pages that showed raw codes use the words", () => {
  const upd = readFileSync("src/arion/pages/website/WebsiteUpdates.tsx", "utf8");
  assert.ok(upd.includes("pluginStatusWords(pluginStatus)") && upd.includes("updateLogStatusLabel(e.status)"));
  assert.ok(!/status: \{pluginStatus/.test(upd));
  const ov = readFileSync("src/pages/arion/ArionOverviewPage.tsx", "utf8");
  assert.ok(ov.includes("siteStatusLabel(data?.hosting.siteStatus)") && ov.includes("sslStatusLabel(data?.hosting.sslStatus)"));
  assert.ok(readFileSync("src/arion/pages/website/WebsiteOverview.tsx", "utf8").includes("sslStatusLabel(health.sslStatus)"));
});

test("words never show an underscore code", () => {
  for (const s of ["not_installed", "token_invalid", "unreachable", "timeout", "disconnected", "unknown", "weird_code", "", null, undefined]) {
    assert.doesNotMatch(pluginStatusWords(s), /_/);
  }
  for (const s of ["active", "down", "provisioning", "some_new_state", null]) assert.doesNotMatch(siteStatusLabel(s), /_/);
  for (const s of ["valid", "expiring_soon", "expired", "odd_state", null]) assert.doesNotMatch(sslStatusLabel(s), /_/);
  for (const s of ["success", "failure", "rolled_back", "other_thing"]) assert.doesNotMatch(updateLogStatusLabel(s), /_/);
  assert.equal(sslStatusLabel("odd_state"), "Odd state");
});
