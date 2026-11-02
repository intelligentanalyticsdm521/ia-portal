// D-OLIVER-RAW-409-TEXT (2 Nov 2026): a refused subscription change (for
// example the catalog rule "can't be combined with", 409 PRODUCT_EXCLUSION)
// showed "OLIVER API 409: {...}". New Subscription, the recurring job path and
// Edit items must show the server's sentence through apiErrorMessage.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Edit items shows the server's sentence", () => {
  const s = read("src/components/oliver/customer/SubscriptionDetailPanel.tsx");
  assert.match(s, /api\.patch\(`\/subscriptions\/\$\{subscriptionId\}`[\s\S]{0,400}catch \(e\) \{\s*setErr\(apiErrorMessage\(e\)\)/);
  assert.doesNotMatch(s, /setErr\(\(e as Error\)\.message \|\| "Update failed"\)/);
});

test("New Subscription and the recurring job path show the server's sentence", () => {
  const s = read("src/components/oliver/customer/CreatePanels.tsx");
  assert.doesNotMatch(s, /Create failed: \$\{\(e as Error\)\.message\}/);
  assert.ok((s.match(/Create failed: \$\{apiErrorMessage\(e\)\}/g) || []).length >= 2);
});
