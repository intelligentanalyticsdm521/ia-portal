// Brandon 2 Nov 2026: the status after OK, set up is simple and never about
// buying or payment: "success, we're setting up your new domain and mailboxes,
// this could take up to 48 hours".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/lib/sendingDomain.ts", import.meta.url), "utf8");
const FN = SRC.slice(SRC.indexOf("export function statusLabel("), SRC.indexOf("\n}\n", SRC.indexOf("export function statusLabel(")));

test("no status line says bought, purchase or payment", () => {
  const lines = [...FN.matchAll(/return "([^"]*)"/g)].map((m) => m[1]).concat([...FN.matchAll(/SETTING_UP = "([^"]*)"/g)].map((m) => m[1]));
  for (const l of lines) assert.doesNotMatch(l, /bought|purchas|payment/i, l);
});

test("every setting-up status reads the one simple sentence", () => {
  assert.match(FN, /const SETTING_UP = "Success! We're setting up your new domain and mailboxes\. This can take up to 48 hours\.";/);
  for (const s of ["payment_pending", "purchased", "dns_set", "needs_mail_order"]) assert.match(FN, new RegExp(`case "${s}":`));
});
