// test/social-channels-linkedin.test.mjs
//
// 16 Nov 2026 (Brandon: "Lets also go to linked in ... so we can start posting
// there"). LinkedIn approved Community Management API (Development Tier) for
// app 266666528, and platform-api now asks only the scopes the app holds
// (e0efa45). The Social Channels LinkedIn card was hard-wired "Coming soon",
// so nobody could press Connect. Now it connects like Facebook and Instagram,
// behind its own catalog key, and the How To says how.
//
// MUTATIONS (each made, red here, restored):
//   M1 comingSoon back on the LinkedIn row        -> "LinkedIn card connects" red
//   M2 LinkedIn row hidden: true                   -> "LinkedIn card connects" red
//   M3 the How To section removed                  -> "How To" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("the LinkedIn card connects: no Coming soon, not hidden, its own catalog key", () => {
  const src = read("src/pages/myBrand/SocialChannelsPage.tsx");
  const row = src.split("\n").find((l) => /key:\s*"linkedin"/.test(l));
  assert.ok(row, "LinkedIn row present in PLATFORMS");
  assert.ok(!/comingSoon/.test(row), "LinkedIn row carries comingSoon");
  assert.ok(!/hidden:\s*true/.test(row), "LinkedIn row is hidden");
  assert.match(row, /featureKey:\s*"my_brand_social_connect_linkedin"/);
  assert.ok(!/partner approval/i.test(src), "the old Coming soon words are still on the page");
  // Connect opens the same platform-api start as every other network.
  assert.match(src, /\/social-oauth\/\$\{platform\}\/start\?tenantId=/);
});

test("How To: Social Hub help says how to connect LinkedIn, in screen words", () => {
  const src = read("src/help/howto/creative-studio-posts.ts");
  assert.match(src, /heading: "Steps: connect your LinkedIn company page"/);
  assert.match(src, /On the LinkedIn card, press Connect\./);
  assert.match(src, /"connect linkedin"/);
  assert.ok(!/[–—]/.test(src.split("connect your LinkedIn company page")[1].split("Steps: write and schedule")[0]), "no em or en dash in the new steps");
});

test("the help index is rebuilt: Search and Ask IDA find the topic by 'connect linkedin'", () => {
  const idx = read("src/help/helpIndex.json");
  assert.match(idx, /"connect linkedin"/);
});
