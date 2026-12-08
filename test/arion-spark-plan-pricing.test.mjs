// ARION Plan & Pricing follows the approved catalog (Brandon, 10 Nov 2026, SCOPE_ARION_CATALOG_2026-11-10):
// Free / 49.99 / 99.99 / 199.99, the Free column named Free, the numbers the catalog states; and the
// ARION / SPARK help says the same without dollar figures (the help index refuses them).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(ROOT, "src", "pages", "arion", "ArionUsagePage.tsx"), "utf8");
const tiers = page.slice(page.indexOf("const BASE_TIERS"), page.indexOf("];", page.indexOf("const BASE_TIERS")));

test("ARION tiers: Free 0 / Standard 49.99 / Pro 99.99 / Business 199.99", () => {
  const got = [...tiers.matchAll(/\{ key: "(\w+)", name: "(\w+)", monthly: ([\d.]+)/g)].map((m) => [m[1], m[2], Number(m[3])]);
  assert.deepEqual(got, [["lite", "Free", 0], ["standard", "Standard", 49.99], ["pro", "Pro", 99.99], ["business", "Business", 199.99]]);
  assert.match(page, /<th className="text-center px-2 font-semibold">Free<\/th>/);
});

test("ARION numbers on the page: 5 pages on Free, storage 1/10/50/200 GB, 3 websites; no Google profile or social on Free", () => {
  assert.match(tiers, /Up to 5 pages/);
  for (const gb of ["1 GB storage", "10 GB storage", "50 GB storage", "200 GB storage"]) assert.ok(tiers.includes(gb), gb);
  // The extra website by plan (Brandon approved the add-on purchase mockup 16 Nov 2026, question 7: Standard $29.99,
  // Pro $24.99, Business 3 included then $19.99; catalog row arion_extra_website, platform migration 177).
  assert.match(tiers, /3 websites included, \$19\.99 a month each extra/);
  assert.match(page, /Websites: 1 \/ 1 \/ 1 \/ 3 \(another: Standard \$29\.99, Pro \$24\.99, Business \$19\.99 a month\)/);
  assert.doesNotMatch(page, /another on Business: \$29\.99/);
  // SEO add-on (getida.ai Pricing, the IDA retail prices, 16 Nov 2026): Essentials $49.99, Growth $99.99, Authority
  // $149.99; SEO Starter ($24.99) is retired in Stripe and IA's catalog, so no card and no upsell offers it.
  const seo = page.slice(page.indexOf("const SEO_TIERS"), page.indexOf("];", page.indexOf("const SEO_TIERS")));
  assert.deepEqual([...seo.matchAll(/\{ key: "(\w+)", name: "[^"]+", monthly: ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]), [["essentials", 49.99], ["growth", 99.99], ["authority", 149.99]]);
  for (const f of ["SeoCompetitors", "SeoKeywords", "SeoOverview", "SeoRankings", "SeoReports", "SeoSiteAudit"]) {
    const src = fs.readFileSync(path.join(ROOT, "src", "arion", "pages", "seo", `${f}.tsx`), "utf8");
    assert.doesNotMatch(src, /price="\$24\.99"|planName="Starter/, f);
    assert.match(src, /price="\$49\.99"\s+planName="Essentials/, f);
  }
  // 8 Dec 2026 (Brandon's ARION Free decisions, platform-api 216): F1 no Google profile line on Free; F2 Creative
  // Studio from Pro (test/arion-free-decisions-1208.test.mjs).
  assert.doesNotMatch(tiers, /connect and view|10 posts a month/);
  assert.doesNotMatch(tiers, /—|tenant|credits/i);
});

// When arion-api is beside this repo, the page's prices are its ARION_PLANS prices.
const ARION = ["ic-arion", "cB-arion", "arion-api"].map((d) => path.resolve(ROOT, "..", d, "lib", "pricing.js")).find((p) => fs.existsSync(p));
test("the page's prices are arion-api's ARION_PLANS (when arion-api is beside this repo)", async (t) => {
  if (!ARION) { t.skip("arion-api is not beside this repo"); return; }
  const { getCatalog } = await import(new URL(`file:///${ARION.split(path.sep).join("/")}`).href);
  const want = getCatalog("arion").map((p) => [p.key, p.pricing.monthly_usd]);
  const got = [...tiers.matchAll(/\{ key: "(\w+)", name: "\w+", monthly: ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(got, want);
});

test("help: ARION and SPARK basics say what each plan includes, with no dollar figures", () => {
  // SPARK's section was renamed 12 Nov 2026 (SCOPE_SPARK_PLANS_SIGNUP_2026-11-12): Free, or the volume
  // slider plus a feature tier; the tiers no longer carry their own contacts and emails.
  for (const [f, heading] of [["arion-basics.ts", "Your plan: what each one includes"], ["spark-basics.ts", "Your plan: Free, or how much you send plus the features you want"]]) {
    const s = fs.readFileSync(path.join(ROOT, "src", "help", "howto", f), "utf8");
    const sec = s.slice(s.indexOf(`heading: "${heading}"`));
    assert.ok(s.includes(`heading: "${heading}"`) && sec.length > 100, f);
    assert.doesNotMatch(sec.slice(0, sec.indexOf("],")), /\$\d/, `${f}: no dollar figures`);
  }
  const spark = fs.readFileSync(path.join(ROOT, "src", "help", "howto", "spark-basics.ts"), "utf8");
  assert.match(spark, /Free costs nothing and needs no card: 500 contacts and 1,000 emails a month, no texts and no inbox\./);
  assert.match(spark, /Pro and Business are each a flat monthly amount on top, for features only; they never change your contacts or emails\./);
  assert.match(spark, /A Leads package \(Essentials, Growth or Authority\) also opens the Lead Inbox on Free/, "12 Nov 2026: Free + Leads gets the Lead Inbox");
  assert.doesNotMatch(spark, /Standard 2,500 contacts and 10,000 emails/, "the 10 Nov per-plan amounts are gone");
  const arion = fs.readFileSync(path.join(ROOT, "src", "help", "howto", "arion-basics.ts"), "utf8");
  assert.match(arion, /up to 5 pages/);
});
