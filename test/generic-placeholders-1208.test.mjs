// 8 Dec 2026, Brandon: placeholders are generic words (yourbusiness, Your city), never a real place
// or a made-up business. Fails if an input placeholder in src/ names one.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "src");
const BANNED = /summitlawn|summit lawn|springfield|riverside|fairview|des moines/i;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

test("no placeholder in src/ names a real place or sample business", () => {
  const bad = [];
  for (const f of walk(ROOT)) {
    const rel = path.relative(ROOT, f).split(path.sep).join("/");
    if (rel.startsWith("arion/build/")) continue;
    const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
    lines.forEach((ln, i) => {
      if (/placeholder\s*(=|:)/.test(ln) && BANNED.test(ln)) bad.push(`${rel}:${i + 1}: ${ln.trim().slice(0, 120)}`);
    });
  }
  assert.deepEqual(bad, []);
});

test("generic words are in place", () => {
  const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
  assert.match(read("pages/settings/YourBusinessPage.tsx"), /placeholder="The towns or areas you serve"/);
  assert.match(read("arion/pages/iainsights/ArionServiceAreaPage.tsx"), /placeholder="Your city"/);
  assert.match(read("pages/settings/TenantSettings.tsx"), /placeholder="Your business name"/);
});
