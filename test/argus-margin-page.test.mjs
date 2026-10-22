// The founder margin page under the real-cost peg (22 Oct 2026, SCOPE_ARION_
// REDESIGN step 1 defect): no $0.10 credit price, no Credits/call editor; the
// real cost per call type and the margin by plan, coloured by the 50% floor
// and the 60% aim.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { money, pct, marginTone } from "../src/lib/argusMargin.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = readFileSync(path.join(ROOT, "src/pages/admin/ArgusMarginPage.tsx"), "utf8");

test("no credit price editor and no $0.10 anywhere on the page", () => {
  assert.doesNotMatch(page, /Credits\/call/);
  assert.doesNotMatch(page, /patchArgusPricing|credits_per_call|draftCredits/);
  assert.doesNotMatch(page, /0\.10/);
});

test("it draws the margin by plan and the real cost per call type from GET /argus/margin", () => {
  assert.match(page, /data-margin-by-plan/);
  assert.match(page, /data-margin-by-call-type/);
  assert.match(page, /margin_at_real_cost/);
  assert.match(page, /margin_at_peg/);
  assert.match(page, /cost_per_credit/);
  assert.match(page, /unbilled_cost/);
});

test("colours follow the floor (50%) and the aim (60%)", () => {
  assert.equal(marginTone(0.45), "text-red-700");
  assert.equal(marginTone(0.55), "text-amber-700");
  assert.equal(marginTone(0.62), "text-emerald-700");
  assert.equal(marginTone(null), "text-slate-400");
  assert.equal(pct(0.5862), "58.6%");
  assert.equal(money(0.0035), "$0.0035");
  assert.equal(money(null), "—");
});
