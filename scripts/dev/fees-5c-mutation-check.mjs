// scripts/dev/fees-5c-mutation-check.mjs
//
// The 5 cents on the screens (Brandon, 13 Nov 2026). Each mutation breaks one
// piece of wording, runs test/fees-5c-1113.test.mjs, and must turn it RED; the
// file is put back byte for byte and the restore is checked. A survivor is
// printed and exits 1 (feedback_mutation_test_your_guards).
//
//   node scripts/dev/fees-5c-mutation-check.mjs

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const abs = (p) => path.join(REPO, p);
const TEST = "test/fees-5c-1113.test.mjs";

const MUTATIONS = [
  { id: "P1", what: "the Fees page cell keeps the cap (Payments reads max $4 twice)", file: "src/lib/publicFees.ts",
    find: "  return ourFeeWords({ ...ia, cap: null });", to: "  return ourFeeWords(ia);" },
  { id: "P2", what: "the signed-in Fees page back to 0% + $0.05", file: "src/pages/oliver/OliverFeesPage.tsx",
    find: '<div className="font-medium">{ourFeeCell(r.ia)}</div>',
    to: '<div className="font-medium">{r.ia.percent === 0 && r.ia.flat === 0 ? "None" : `${r.ia.percent}% + ${money(r.ia.flat)}`}</div>' },
  { id: "P3", what: "What you pay today back to its own words", file: "src/pages/oliver/OliverFeesPage.tsx",
    find: '<div className="text-lg font-bold text-slate-800 mt-1">{ourFeeCell(mine.ia)}</div>',
    to: '<div className="text-lg font-bold text-slate-800 mt-1">{`${mine.ia.percent}% + ${money(mine.ia.flat)}`}</div>' },
  { id: "P4", what: "the gifts row reads our fee as None", file: "src/lib/publicFees.ts",
    find: '    ours: g.ours?.line || (g.ours && g.ours.flat ? `$${g.ours.flat.toFixed(2)} per gift` : "None"),',
    to: '    ours: "None",' },
  { id: "P5", what: "/fees drops the gifts row", file: "src/pages/public/PublicFeesPage.tsx",
    find: "[...shopFeeRows(body), ...(giftRow ? [giftRow] : [])]", to: "[...shopFeeRows(body)]" },
  { id: "P6", what: "/fees says gifts cost by plan again", file: "src/pages/public/PublicFeesPage.tsx",
    find: "What each sale costs at each plan, what each gift costs on every plan, and how",
    to: "What each sale or gift costs at each plan, and how" },
  { id: "P7", what: "the plan surface drops the gifts total", file: "src/arion/pages/website/shop/ShopFeeTotals.tsx",
    find: "{summary}.{gifts ? ` ${gifts}.` : ''} <a", to: "{summary}. <a" },
  { id: "P8", what: "the Donations card drops the gifts line", file: "src/arion/pages/website/shop/ShopStorefront.tsx",
    find: "{status.gift_fees_line}. <Link", to: "<Link" },
  { id: "P9", what: "the gifts row loses Stripe's processing", file: "src/lib/publicFees.ts",
    find: "    stripe: stripeWords(g.stripe),\n  };\n}\n", to: '    stripe: "",\n  };\n}\n' },
];

function runTest() {
  const r = spawnSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "--test", TEST], { cwd: REPO, encoding: "utf8" });
  return r.status === 0;
}

let survivors = 0;
if (!runTest()) { console.error("baseline is red: fix the test first"); process.exit(1); }
for (const m of MUTATIONS) {
  const file = abs(m.file);
  const before = fs.readFileSync(file);
  const text = before.toString("utf8");
  if (!text.includes(m.find)) { console.error(`${m.id} anchor missing in ${m.file}: harness failure`); process.exit(1); }
  try {
    fs.writeFileSync(file, text.replace(m.find, m.to));
    const green = runTest();
    console.log(`${green ? "SURVIVED" : "killed  "} ${m.id} ${m.what}`);
    if (green) survivors += 1;
  } finally {
    fs.writeFileSync(file, before);
  }
  if (!fs.readFileSync(file).equals(before)) { console.error(`${m.id}: restore failed for ${m.file}`); process.exit(1); }
}
if (!runTest()) { console.error("red after restore"); process.exit(1); }
console.log(survivors ? `${survivors} survivor(s)` : `all ${MUTATIONS.length} mutations killed; restored and green`);
process.exit(survivors ? 1 : 0);
