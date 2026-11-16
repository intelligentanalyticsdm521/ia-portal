// The IDA address shows IDA AI's own mailboxes, never IA's (Brandon 16 Nov 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src = fs.readFileSync(new URL("../src/config/brand.ts", import.meta.url), "utf8");
test("IDA brand support and contact addresses are getida.ai mailboxes", () => {
  assert.match(src, /supportEmail: "support@getida\.ai"/, "MUTATION guard: IDA support address");
  assert.match(src, /contactEmail: "info@getida\.ai"/, "MUTATION guard: IDA contact address");
  assert.doesNotMatch(src, /TODO\(Brandon\): IDA (support|contact) address/);
});
