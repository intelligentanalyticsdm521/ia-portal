// test/signup-brand-portal.test.mjs: brand by host, part 2 (Brandon, 10 Nov 2026).
// Every self-serve sign-up step tells oliver-api the brand of the address the
// page is on (ADDRESS_BRAND_KEY: portal.getida.ai = "ida"; 11 Nov 2026 T18: the
// address's brand, not the app's, which is IDA everywhere with the switch ON), so the new business keeps
// it (core.tenants.signup_brand) and its later email says IDA. oliver-api
// checks it against the request's address and refuses any other value.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(ROOT, "src/lib/signupCheckout.ts"), "utf8");

test("the sign-up client names the page's brand on checkout, cart checkout and complete", () => {
  assert.match(src, /import \{ ADDRESS_BRAND_KEY \} from "\.\.\/config\/brand";/);
  // 11 Nov 2026: the same body also carries the Talk to IDA demo visit when there is one (lib/demoVisit.ts).
  assert.match(src, /const withSignupBrand = <T extends object>\(body: T\) => withDemoVisit\(\{ \.\.\.body, signup_brand: ADDRESS_BRAND_KEY \}\);/);
  assert.match(src, /"\/signup\/checkout", \{\n\s+method: "POST",\n\s+body: JSON\.stringify\(withSignupBrand\(input\)\),/);
  assert.match(src, /"\/signup\/checkout-cart", \{\n\s+method: "POST",\n\s+body: JSON\.stringify\(withSignupBrand\(input\)\),/);
  assert.match(src, /"\/signup\/complete",\n\s+\{ method: "POST", body: JSON\.stringify\(withSignupBrand\(\{ session_id: sessionId, profile \}\)\) \},/);
  assert.equal((src.match(/JSON\.stringify\(withSignupBrand\(/g) || []).length, 3);
});
