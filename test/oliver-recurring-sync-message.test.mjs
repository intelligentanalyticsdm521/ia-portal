// "[object Object] subs" (2 Nov 2026): the Stripe import answers each count as
// { imported, updated?, relinked?, total }; the Subscriptions page must print
// the numbers, never the object.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the Subscriptions sync message reads the counts, not the object", () => {
  const s = readFileSync(new URL("../src/pages/oliver/OliverRecurringPage.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(s, /\$\{result\?\.subscriptions\} subs/);
  assert.match(s, /const added = Number\(c\?\.imported \|\| 0\)/);
  assert.match(s, /say\(result\?\.subscriptions, "subscriptions"\)/);
  assert.doesNotMatch(s, /Sync complete — nothing new/);
});
