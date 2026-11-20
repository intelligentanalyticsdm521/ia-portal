// The 5 cents (Brandon, 13 Nov 2026): "lets do the 5 cents. I think for
// business on oliver I also want to charge 5 cents. that pays for the upkeep
// and connections with stripe."
// The screens say the new rule: OLIVER Business reads "$0.05 per payment" on
// the Fees pages (never "None", never "0% + $0.05"); gifts through the donate
// button read one fee on every plan ("$0.05 per gift" on /fees, the total
// "Gifts, every plan: 2.9% + 35c per gift" on plan surfaces), no longer by
// ARION plan. The numbers come from oliver-api (lib/iaFee.js); these are the
// words around them.
//
// RED on rel/ida-candidate-1112 54199961, GREEN here.
// MUTATION-TESTED 13 Nov 2026 (scripts/dev/fees-5c-mutation-check.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// A namespace import, so the file loads on the old code too and each test shows its own red.
import * as fees from "../src/lib/publicFees.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const STRIPE = { percent: 2.9, flat: 0.3 };
const GIFTS = {
  summary: "Gifts, every plan: 2.9% + 35¢ per gift", label: "Gifts, every plan", total: "2.9% + 35¢ per gift",
  stripe: STRIPE, ours: { percent: 0, flat: 0.05, cap: null, line: "$0.05 per gift" },
};

test("OLIVER Business reads $0.05 per payment on both Fees pages; Enterprise None; Payments keeps its cap in its own column", () => {
  assert.equal(typeof fees.ourFeeCell, "function", "the signed-in Fees page's fee words");
  assert.equal(fees.ourFeeCell({ percent: 0, flat: 0.05, cap: null }), "$0.05 per payment");
  assert.equal(fees.ourFeeCell({ percent: 0, flat: 0.15, cap: null }), "$0.15 per payment");
  assert.equal(fees.ourFeeCell({ percent: 0.75, flat: 0.15, cap: 4 }), "0.75% + $0.15 per payment");
  assert.equal(fees.ourFeeCell({ percent: 0, flat: 0, cap: null }), "None");
  const rows = fees.publicFeeRows({ payments_terms: "x", stripe_rate: "y", plans: [
    { tier: "business", ia: { percent: 0, flat: 0.05, cap: null }, stripe: STRIPE },
  ] });
  assert.equal(rows[0].ours, "$0.05 per payment");
});

test("the signed-in Fees page shows one total, never our fee on its own, a 0% + or its own None rule", () => {
  const page = code(read("src/pages/oliver/OliverFeesPage.tsx"));
  // 20 Nov 2026 (Brandon's Pricing walk, 18 Nov): one total per plan, the split is gone.
  assert.equal((page.match(/\{ourFeeCell\((r|mine)\.ia\)\}/g) || []).length, 0, "no our-part cell in the table or What you pay today");
  assert.doesNotMatch(page, /\.ia\.percent\}% \+/);
  assert.doesNotMatch(page, /ia\.flat === 0/);
});

test("/fees: gifts are one row on every plan, $0.05 per gift of ours, Stripe's as Stripe's", () => {
  assert.equal(typeof fees.giftFeeRow, "function");
  assert.deepEqual(fees.giftFeeRow({ payments_terms: "", stripe_rate: "", plans: [], gifts: GIFTS }), {
    plan: "gifts", label: "Gifts, every plan", total: "2.9% + 35¢ per gift", ours: "$0.05 per gift", stripe: "2.9% + $0.30 per card payment",
  });
  assert.equal(fees.giftFeeRow({ payments_terms: "", stripe_rate: "", plans: [] }), null, "an older API: no gifts row");
  const page = read("src/pages/public/PublicFeesPage.tsx");
  assert.match(page, /giftFeeRow\(body\)/);
  assert.match(page, /\.\.\.shopFeeRows\(body\), \.\.\.\(giftRow \? \[giftRow\] : \[\]\)/);
  assert.doesNotMatch(page, /each sale or gift costs at each plan/, "gifts no longer cost by plan");
  assert.match(page, /what each gift costs on every plan/);
});

test("plan surfaces: the Shop's per-plan totals, then the gifts total, linked to /fees", () => {
  const totals = code(read("src/arion/pages/website/shop/ShopFeeTotals.tsx"));
  assert.match(totals, /gifts\?\.summary/);
  assert.match(totals, /\{summary\}\.\{gifts \? ` \$\{gifts\}\.` : ''\} <a href="\/fees"/);
  const sf = code(read("src/arion/pages/website/shop/ShopStorefront.tsx"));
  const donations = sf.slice(sf.indexOf('<Card title="Donations">'), sf.indexOf("{msg && "));
  assert.match(donations, /\{status\.gift_fees_line\}\. <Link to=\{status\.fees_href\}[^>]*>\{status\.fees_link_label\}<\/Link>/);
  assert.doesNotMatch(donations, /\d+(\.\d+)?% \+|\$0\.0?5|\$0\.15/, "the words come from the server");
  assert.match(read("src/lib/shopApi.ts"), /gift_fees_line\?: string;/);
});

test("the changed words carry no em dash and name no company", () => {
  const changed = [
    read("src/pages/public/PublicFeesPage.tsx").match(/Part of ARION Pro and up\.[\s\S]*?card processing included\./)?.[0] || "",
    fees.ourFeeCell ? fees.ourFeeCell({ percent: 0, flat: 0.05, cap: null }) : "",
    fees.giftFeeRow ? JSON.stringify(fees.giftFeeRow({ payments_terms: "", stripe_rate: "", plans: [], gifts: GIFTS })) : "",
  ];
  for (const s of changed) {
    assert.ok(s.length > 0);
    assert.doesNotMatch(s, /—/);
    assert.doesNotMatch(s, /\bIA\b|\bIDA\b|Intelligence Layers/);
  }
});
