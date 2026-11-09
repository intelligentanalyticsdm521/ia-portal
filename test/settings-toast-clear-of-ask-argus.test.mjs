// The Settings "Saved" toast sat bottom-right, under the Ask ARGUS button (clicked 9 Nov 2026 on
// Personal settings > Notifications: "Saved. New Goog..." was covered). It now sits top center.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const file of ["PersonalSettings.tsx", "TenantSettings.tsx"]) {
  test(`${file}: the saved toast is top center, never in the Ask ARGUS corner`, () => {
    const src = readFileSync(new URL(`../src/pages/settings/${file}`, import.meta.url), "utf8");
    const m = src.match(/data-settings-toast className="([^"]*)"/);
    assert.ok(m, "the toast is marked");
    assert.match(m[1], /\bleft-1\/2\b/);
    assert.match(m[1], /\btop-20\b/);
    assert.match(m[1], /-translate-x-1\/2/);
    assert.doesNotMatch(m[1], /\bbottom-|\bright-/);
  });
}
