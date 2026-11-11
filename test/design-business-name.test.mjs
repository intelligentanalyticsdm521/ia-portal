// test/design-business-name.test.mjs — the studios' starters carry the
// business's real name (found clicking Media Studio > + New Media > Start from
// a Template on the dev copy, 3 Nov 2026: every logo starter said "YOUR
// BUSINESS"). The signed-in business holds its name as tenantFullName /
// tenantName (src/app/AppGate.tsx); the starters read only a `name` nothing
// sets.
//
// Mutations that turn these red (checked by hand, 3 Nov 2026):
//   · businessNameOf back to reading only `name`              → "reads the session's names" fails
//   · MediaStudioNew back to `.name ?? "Your Business"`        → "every studio door uses businessNameOf" fails
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { businessNameOf } from "../src/design/businessName.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

test("reads the session's names: full name first, then the short name", () => {
  assert.equal(businessNameOf({ tenantFullName: "Summit Lawn & Landscape", tenantName: "summit" }), "Summit Lawn & Landscape");
  assert.equal(businessNameOf({ tenantName: "Summit Lawn" }), "Summit Lawn");
  assert.equal(businessNameOf({ name: "Old shape" }), "Old shape");
});

test("falls back only when there is no name at all", () => {
  assert.equal(businessNameOf(undefined), "Your Business");
  assert.equal(businessNameOf({ tenantFullName: "  " }), "Your Business");
  assert.equal(businessNameOf(null, "My website"), "My website");
});

test("every studio door uses businessNameOf, none reads a bare `name`", () => {
  for (const f of [
    "src/design/ui/MediaStudioNew.tsx",
    "src/design/ui/PostPictureStudio.tsx",
    "src/pages/myBrand/TemplateStudioPage.tsx",
    "src/design/ui/DesignHubDoor.tsx",
    "src/design/ui/DesignBuilderDoor.tsx",
  ]) {
    const src = read(f);
    assert.match(src, /businessNameOf\(active\?\.tenant/, f);
    assert.doesNotMatch(src, /\(active\?\.tenant as \{ name\?: string[^}]*\} \| undefined\)\?\.name/, f);
  }
});

import { markAdvance } from "../src/design/canvas.ts";

// A long name in heavy CAPITALS fits the Badge (600 wide) and Emblem (720 wide)
// starters: the estimated width at the chosen size stays inside the box.
// Mutation: markAdvance back to the plain ADVANCE (0.55) → this fails.
test("a long name in heavy capitals fits the logo starters' boxes", () => {
  const name = "SUMMIT LAWN & LANDSCAPE";
  for (const [w, spacingEm] of [[600, 0.02], [720, 0.04]]) {
    const per = markAdvance(true, 800) + spacingEm;
    const size = (w * 0.94) / (name.length * per);
    // Measured in the browser, 3 Nov 2026 (canvas measureText, weight 800, this name):
    // Inter 0.649 em a letter, system-ui 0.653, Arial 0.718. Arial, the widest, is the check.
    const realWidth = name.length * size * (0.718 + spacingEm);
    assert.ok(realWidth <= w, `${w}px box: ${Math.round(realWidth)}px wide`);
  }
});
