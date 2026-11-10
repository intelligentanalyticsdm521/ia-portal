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

test("ARION numbers on the page: 5 pages on Free, storage 1/10/50/200 GB, 3 websites, Google profile view on Free", () => {
  assert.match(tiers, /Up to 5 pages/);
  for (const gb of ["1 GB storage", "10 GB storage", "50 GB storage", "200 GB storage"]) assert.ok(tiers.includes(gb), gb);
  assert.match(tiers, /3 websites included, \$29\.99 a month each extra/);
  assert.match(tiers, /Google Business Profile: connect and view/);
  assert.match(tiers, /1 social network, 10 posts a month/);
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
  for (const f of ["arion-basics.ts", "spark-basics.ts"]) {
    const s = fs.readFileSync(path.join(ROOT, "src", "help", "howto", f), "utf8");
    const sec = s.slice(s.indexOf('heading: "Your plan: what each one includes"'));
    assert.ok(sec.length > 100, f);
    assert.doesNotMatch(sec.slice(0, sec.indexOf("],")), /\$\d/, `${f}: no dollar figures`);
  }
  const spark = fs.readFileSync(path.join(ROOT, "src", "help", "howto", "spark-basics.ts"), "utf8");
  assert.match(spark, /Free 500 contacts and 1,000 emails; Standard 2,500 contacts and 10,000 emails; Pro 10,000 contacts, 50,000 emails and 500 texts; Business 25,000 contacts, 150,000 emails and 1,500 texts/);
  const arion = fs.readFileSync(path.join(ROOT, "src", "help", "howto", "arion-basics.ts"), "utf8");
  assert.match(arion, /up to 5 pages/);
});
