// D-PLATFORM-SOCIAL-START-OPEN (10 Dec 2026): platform-api's GET /social-oauth/<network>/start no
// longer takes a bare ?tenantId= (anyone could attach their own social account to any business).
// Connect opens the window blank on the click, asks the signed-in POST /start-link for the start
// address (platform-api checks membership there), then sends the window to it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = fs.readFileSync(path.join(ROOT, "src/pages/myBrand/SocialChannelsPage.tsx"), "utf8");

// 13 Dec 2026: the start lives in ONE helper (src/lib/socialConnect.ts socialStartAddress) shared with
// Automations & Integrations > Connections > Reconnect, which still opened the bare address.
const HELPER = fs.readFileSync(path.join(ROOT, "src/lib/socialConnect.ts"), "utf8");
const START = HELPER.slice(HELPER.indexOf("export async function socialStartAddress("));

test("Connect builds a start address from the business id ONLY when platform-api has no start link (404)", () => {
  assert.equal((PAGE.match(/start\?tenantId=/g) || []).length, 0, "the page builds no start address itself");
  assert.equal((START.match(/start\?tenantId=/g) || []).length, 1, "one legacy start address, the deploy-order fallback");
  assert.match(START, /if \(res\.status === 404\) return `\$\{base\}\/social-oauth\/\$\{network\}\/start\?tenantId=/,
    "the legacy address is used only on a 404 from start-link");
});

test("Connect opens the window on the click, then asks the signed-in start-link", () => {
  const launch = PAGE.slice(PAGE.indexOf("function launchOAuthPopup("), PAGE.indexOf("const platformHeaders"));
  assert.match(launch, /window\.open\(\s*"about:blank"/);
  assert.match(launch, /popup\.location\.replace\(await socialStartAddress\(platformHost, platform, activeTenantId \|\| "", await platformHeaders\(\)\)\)/);
  assert.ok(launch.indexOf("window.open(") < launch.indexOf("socialStartAddress("), "the window opens before the request, so no popup blocker stops it");
  assert.match(START, /\/social-oauth\/\$\{network\}\/start-link`, \{ method: "POST", headers \}/);
  assert.match(START, /startPath\.startsWith\("\/api\/v1\/social-oauth\/"\)/, "only a social-oauth start address on our API host");
  assert.match(START, /return `\$\{platformHost\}\$\{startPath\}`/);
});
