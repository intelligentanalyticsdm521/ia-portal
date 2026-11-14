// test/em-dash-guard.test.mjs: the em dash sweep's global guard (D8, 13 Nov 2026).
//
// The rule: no em dashes in what the Portal shows. Found again recording IDA's video
// series (13 Nov 2026): "One guided walkthrough — business profile, ..." on Home's
// Finish setup card, "Google Business Profile — Not Connected", "Rank tracking — our
// checks ...". The sweep that day changed every on-screen sentence (about 2,700
// strings); what is left is counted here, file by file, in
// test/fixtures/em-dash-allowlist.json:
//   * the blank-cell mark "—" (a table cell or stat with no value) and " — " join
//     separators between values: their replacement is Brandon's call (decision D8-2);
//   * data, not words: a format the screen parses back (businessProfileForm
//     PAIR_SEPARATOR), a server name it matches ("Welcome — "), legal text that must
//     match its signed document word for word, and renderer output kept
//     byte-identical with LUMEN's.
// Only what is shown is scanned: string literals, template text and JSX text in
// src/**/*.ts(x), read with the TypeScript parser (comments are never shown, so
// never counted). Counts are exact both ways, like the brand guard: a new em dash
// fails; a file that drops one must lower its count, so the list only shrinks.
//
// Mutation check (13 Nov 2026): putting "One guided walkthrough — business profile"
// back in UnifiedSetupCard.tsx turns this red (a file over its count).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ALLOWLIST = "test/fixtures/em-dash-allowlist.json";
const EM = "—";
const SKIP_DIR = new Set(["node_modules", "test", "tests", "__tests__", "dist", "build", "coverage", ".git"]);
const SHOWN = new Set([
  ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail, ts.SyntaxKind.JsxText,
]);

/** Em dashes in one file's strings and JSX text (never its comments). */
export function countEmDashes(text, fileName = "x.tsx") {
  if (!text.includes(EM)) return 0;
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let n = 0;
  (function walk(node) {
    if (SHOWN.has(node.kind)) n += (node.getText(sf).match(/—/g) || []).length;
    ts.forEachChild(node, walk);
  })(sf);
  return n;
}

export function scanRepo(root = ROOT) {
  const found = {};
  const visit = (rel) => {
    const abs = path.join(root, rel);
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) visit(r); continue; }
      if (!/\.(ts|tsx)$/.test(e.name) || /\.d\.ts$|\.test\.|\.spec\./.test(e.name)) continue;
      const n = countEmDashes(fs.readFileSync(path.join(root, r), "utf8"), e.name);
      if (n) found[r] = n;
    }
  };
  visit("src");
  return found;
}

export function compareToAllowlist(found, allow) {
  const problems = [];
  for (const [file, n] of Object.entries(found)) {
    const a = allow[file];
    if (a == null) problems.push(`${file}: ${n} em dash(es) in what the screen shows. Use a colon, a comma or a period instead.`);
    else if (n > a) problems.push(`${file}: ${n} em dashes, the allowlist says ${a}. Use a colon, a comma or a period for the new one.`);
    else if (n < a) problems.push(`${file}: ${n} em dashes, the allowlist says ${a}. Lower the count in ${ALLOWLIST}.`);
  }
  for (const file of Object.keys(allow)) if (!found[file]) problems.push(`${file}: listed in ${ALLOWLIST} but has none. Remove the entry.`);
  return problems;
}

test("counting: strings, template text and JSX text are counted; comments are not", () => {
  const src = [
    "// a comment — never shown",
    "/* a block — never shown */",
    "const a = \"Saved — version 1\";",
    "const b = `Hello — ${name} — there`;",
    "const c = <p>Rank tracking — our checks</p>;",
  ].join("\n");
  assert.equal(countEmDashes(src, "x.tsx"), 4);
  assert.equal(countEmDashes("const ok = \"Saved: version 1\";", "x.ts"), 0);
});

test("no em dash on screen beyond the allowlist, and the allowlist is exact", () => {
  const allow = JSON.parse(fs.readFileSync(path.join(ROOT, ALLOWLIST), "utf8"));
  assert.deepEqual(compareToAllowlist(scanRepo(), allow), []);
});

test("the strings the series video found are clean (13 Nov 2026)", () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const checks = [
    ["src/components/command/UnifiedSetupCard.tsx", "One guided walkthrough: business profile"],
    ["src/arion/pages/seo/SeoRankings.tsx", "Rank tracking: our checks and the history moved in"],
    ["src/arion/pages/business/GbpStatusCard.tsx", "Google Business Profile: Not Connected"],
    ["src/arion/pages/business/BusinessPosts.tsx", "Google Business Profile: Not Connected"],
    ["src/arion/pages/business/BusinessOverview.tsx", "Business Profile, owned by"],
    ["src/arion/pages/seo/SeoAiSearch.tsx", "AI Search Results: ${"],
  ];
  for (const [f, words] of checks) {
    assert.ok(read(f).includes(words), `${f} says "${words}"`);
    assert.equal(countEmDashes(read(f), f).toString(), String(JSON.parse(read(ALLOWLIST))[f] ?? 0), `${f}: only allowlisted marks are left`);
  }
});
