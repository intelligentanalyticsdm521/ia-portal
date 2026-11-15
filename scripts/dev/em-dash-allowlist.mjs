import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const root = process.argv[2];
const require = createRequire(path.join(root, "package.json"));
const ts = require("typescript");
const SHOWN = new Set([ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral, ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail, ts.SyntaxKind.JsxText]);
const SKIP = new Set(["node_modules", "test", "tests", "__tests__", "dist", "build", "coverage", ".git"]);
const out = {};
const visit = (rel) => {
  for (const e of fs.readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) { if (!SKIP.has(e.name)) visit(r); continue; }
    if (!/\.(ts|tsx)$/.test(e.name) || /\.d\.ts$|\.test\.|\.spec\./.test(e.name)) continue;
    const text = fs.readFileSync(path.join(root, r), "utf8");
    if (!text.includes("\u2014")) continue;
    const sf = ts.createSourceFile(e.name, text, ts.ScriptTarget.Latest, true, e.name.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    let n = 0;
    (function walk(node) { if (SHOWN.has(node.kind)) n += (node.getText(sf).match(/\u2014/g) || []).length; ts.forEachChild(node, walk); })(sf);
    if (n) out[r] = n;
  }
};
visit("src");
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(path.join(root, "test/fixtures/em-dash-allowlist.json"), JSON.stringify(sorted, null, 2) + "\n");
console.log("files", Object.keys(sorted).length, "dashes", Object.values(sorted).reduce((a, b) => a + b, 0));
