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

test("Connect builds a start address from the business id ONLY when platform-api has no start link (404)", () => {
  const uses = PAGE.match(/start\?tenantId=/g) || [];
  assert.equal(uses.length, 1, "one legacy start address, the deploy-order fallback");
  const launch = PAGE.slice(PAGE.indexOf("function launchOAuthPopup("), PAGE.indexOf("const platformHeaders"));
  assert.match(launch, /if \(res\.status === 404\) \{\s*popup\.location\.replace\(`\$\{platformBase\}\/social-oauth\/\$\{platform\}\/start\?tenantId=/,
    "the legacy address is used only on a 404 from start-link");
});

test("Connect opens the window on the click, then asks the signed-in start-link", () => {
  const launch = PAGE.slice(PAGE.indexOf("function launchOAuthPopup("), PAGE.indexOf("const platformHeaders"));
  assert.match(launch, /window\.open\(\s*"about:blank"/);
  assert.match(launch, /\/social-oauth\/\$\{platform\}\/start-link`, \{\s*method: "POST",\s*headers: await platformHeaders\(\)/);
  assert.match(launch, /startPath\.startsWith\("\/api\/v1\/social-oauth\/"\)/, "only a social-oauth start address on our API host");
  assert.match(launch, /popup\.location\.replace\(`\$\{platformHost\}\$\{startPath\}`\)/);
  assert.ok(launch.indexOf("window.open(") < launch.indexOf("await fetch("), "the window opens before the request, so no popup blocker stops it");
});
