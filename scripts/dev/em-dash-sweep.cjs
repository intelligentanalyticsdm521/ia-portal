// Em dash sweep over the Portal's on-screen strings (string literals, template parts, JSX text).
// usage: node scripts/dev/em-dash-sweep.cjs . [--dry] [--files=<list>]   then: node scripts/dev/em-dash-allowlist.mjs .
// Run it when a merge brings in new words; test/em-dash-guard.test.mjs is the guard (D8, 13 Nov 2026).
// Read the diff after every run: a sentence can need a better word than the rule picks.
// Rules:
//   * a string that is only dashes/space (the blank-cell mark, or a separator between two JSX expressions)
//     is left alone (a decision, kept on the guard's allowlist);
//   * a string literal used as data, not words, is left alone: an argument of split/join/includes/startsWith/
//     endsWith/indexOf/lastIndexOf/replace/replaceAll/match/matchAll/test/search/RegExp, an operand of ===/!==/==/!=,
//     a case label, a property name, an index, an import/export path;
//   * "\u2014 Pick one \u2014" (dash at both ends of a quoted string) loses both; a dash at the start or end of a quoted
//     string goes;
//   * a dash at the edge of JSX text (next to an element or {expression}) becomes a colon on that side;
//   * in each sentence: a dash before a joining word (and, but, or ...) becomes ", "; otherwise one dash becomes
//     ": " and two or more (a paired aside) become ", ".
const path = require("path");
const fs = require("fs");
const root = path.resolve(process.argv[2]);
const dry = process.argv.includes("--dry");
const ts = require(path.join(root, "node_modules", "typescript"));
const EM = "\u2014";
// Files whose dashes stay on purpose (13 Nov 2026): the SPARK Leads terms match the signed terms word for word;
// renderer output and the section schema copy stay identical with LUMEN's fixtures; a catalogue line's name is
// stored in documents.
const KEEP = new Set([
  "src/pages/spark/SparkLeadGenTermsPage.tsx", "src/builder/adapters/landing/landingRender.ts",
  "src/builder/widgets/productCard.ts", "src/components/oliver/ProposalCatalogPicker.tsx",
  "src/builder/registry.ts", "src/builder/adapters/website/siteTemplates.ts",
]);
const DATA_CALLS = new Set(["split", "join", "includes", "startsWith", "endsWith", "indexOf", "lastIndexOf", "replace", "replaceAll", "match", "matchAll", "test", "search", "padStart", "padEnd"]);
const JOINERS = /^(and|but|or|so|because|which|while|then|not|plus|yet|though|although|including|unless|until)\b/;

function isData(node) {
  const p = node && node.parent;
  if (!p) return false;
  if (ts.isCallExpression(p) && p.arguments.includes(node)) {
    const callee = p.expression;
    const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : "";
    if (DATA_CALLS.has(name) || name === "RegExp") return true;
  }
  if (ts.isNewExpression(p) && ts.isIdentifier(p.expression) && p.expression.text === "RegExp") return true;
  if (ts.isBinaryExpression(p)) {
    const k = p.operatorToken.kind;
    if ([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(k)) return true;
  }
  if (ts.isCaseClause(p) && p.expression === node) return true;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p)) && p.name === node) return true;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  return false;
}

/** One sentence's dashes. */
function sentenceSweep(sentence) {
  const n = (sentence.match(/\u2014/g) || []).length;
  if (!n) return sentence;
  // A sentence that already has a colon gets commas (never "baked in: typical lift: 40-60").
  const by = n === 1 && !/:(?!\/\/)/.test(sentence.replace(/\$\{[^}]*\}/g, "")) ? ": " : ", ";
  return sentence.replace(/[ \t]*\u2014+[ \t]*/g, (m, off, whole) => {
    const after = whole.slice(off + m.length);
    // Right before a mark (".", ",", ...) the dash simply goes. (No global tidy: on 13 Nov one mangled CSS, "opacity: .45".)
    if (/^[.,;:!?]/.test(after)) return "";
    return JOINERS.test(after) ? ", " : by;
  });
}

/** The words of one literal's raw source text (quotes/backticks/${ } braces included), dashes swept. */
function sweep(raw) {
  if (!raw.includes(EM)) return raw;
  // A dash that only separates two ${values} in a template ("${code} \u2014 ${name}") reads as a colon.
  if (/^\}[ \t]*\u2014+[ \t]*\$\{$/.test(raw)) return "}: ${";
  if (/^`[ \t]*\u2014+[ \t]*\$\{$/.test(raw)) return "`: ${";
  if (/^\}[ \t]*\u2014+[ \t]*`$/.test(raw)) return "}`";
  const inner = raw.replace(/^["'`}]|["'`]$|\$\{$/g, "");
  if (/^[\s\u2014]*$/.test(inner)) return raw;
  let s = raw;
  // "\u2014 Pick one \u2014" as the whole quoted string: both go.
  s = s.replace(/^(["'`])[ \t]*\u2014+[ \t]+(.*?)[ \t]+\u2014+[ \t]*(["'`])$/, "$1$2$3");
  // A dash at the start of a quoted string: with a space before it, the string is a suffix (" \u2014 last changed")
  // and the dash becomes ": "; with none ("\u2014 none"), it goes.
  s = s.replace(/^(["'`])([ \t]*)\u2014+[ \t]*/, (m, q, sp) => (sp ? `${q}: ` : q));
  // A dash at the end of a quoted string ("Saved \u2014 " + n) becomes a colon, keeping the space after it.
  s = s.replace(/[ \t]*\u2014+([ \t]*)(["'`])$/, (m, sp, q) => `:${sp}${q}`);
  // Sentence by sentence.
  s = s.replace(/[^.!?\n]*(?:[.!?]+|\n|$)/g, sentenceSweep);
  return s;
}

/** JSX text: a dash at an edge sits beside an element or {expression}; it becomes a colon on that side. */
function sweepJsx(raw) {
  const lead = raw.match(/^\s*/)[0];
  const tail = raw.match(/\s*$/)[0];
  const mid = raw.slice(lead.length, raw.length - tail.length);
  if (/^[\s\u2014]*$/.test(mid)) return raw;
  let m2 = mid; let lead2 = lead; let tail2 = tail;
  // "\u2014 pick an account \u2014" (a placeholder option): both dashes go.
  if (m2.startsWith(EM) && m2.endsWith(EM)) return lead + m2.replace(/^\u2014+[ \t]*/, "").replace(/[ \t]*\u2014+$/, "") + tail;
  if (m2.startsWith(EM)) {
    m2 = m2.replace(/^\u2014+[ \t]*/, "");
    lead2 = /\n/.test(lead) ? `${lead}: ` : ": ";
  }
  if (m2.endsWith(EM)) {
    m2 = m2.replace(/[ \t]*\u2014+$/, ":");
    if (!/^[ \t]/.test(tail2)) tail2 = ` ${tail2}`;
  }
  const swept = sweep(`"${m2}"`).slice(1, -1);
  return lead2 + swept + tail2;
}

const changes = [];
function visitFile(abs) {
  const text = fs.readFileSync(abs, "utf8");
  if (!text.includes(EM)) return;
  const kind = /\.(mjs|js)$/.test(abs) ? ts.ScriptKind.JS : abs.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(abs, text, ts.ScriptTarget.Latest, true, kind);
  const edits = [];
  (function walk(node) {
    const k = node.kind;
    const isStr = k === ts.SyntaxKind.StringLiteral || k === ts.SyntaxKind.NoSubstitutionTemplateLiteral;
    const isPart = k === ts.SyntaxKind.TemplateHead || k === ts.SyntaxKind.TemplateMiddle || k === ts.SyntaxKind.TemplateTail;
    const isJsx = k === ts.SyntaxKind.JsxText;
    if (isStr || isPart || isJsx) {
      const start = isJsx ? node.pos : node.getStart(sf);
      const end = node.getEnd();
      const raw = text.slice(start, end);
      // A template part belongs to its TemplateExpression (head) or TemplateSpan (middle/tail); the expression is what is used.
      const owner = isPart ? (k === ts.SyntaxKind.TemplateHead ? node.parent : node.parent.parent) : node;
      if (raw.includes(EM) && !(isStr && isData(node)) && !(isPart && isData(owner))) {
        const out = isJsx ? sweepJsx(raw) : sweep(raw);
        if (out !== raw) edits.push({ start, end, out, raw });
      }
    }
    ts.forEachChild(node, walk);
  })(sf);
  if (!edits.length) return;
  let next = text;
  for (const e of edits.sort((a, b) => b.start - a.start)) next = next.slice(0, e.start) + e.out + next.slice(e.end);
  changes.push({ file: path.relative(root, abs).split(path.sep).join("/"), edits: edits.length, all: edits.map((e) => `${e.raw.replace(/\s+/g, " ").slice(0, 140)}  =>  ${e.out.replace(/\s+/g, " ").slice(0, 140)}`) });
  if (!dry) fs.writeFileSync(abs, next);
}
function visit(dir) {
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e);
    const st = fs.lstatSync(p);
    if (st.isDirectory()) { if (!["node_modules", "test", "__tests__"].includes(e)) visit(p); continue; }
    if (!/\.(ts|tsx)$/.test(e) || /\.test\.|\.d\.ts$/.test(e)) continue;
    if (!KEEP.has(path.relative(root, p).split(path.sep).join("/"))) visitFile(p);
  }
}
if (process.argv.includes("--selftest")) {
  module.exports = { sweep, sweepJsx };
} else {
  const only = process.argv.find((a) => a.startsWith("--only="));
  const list = process.argv.find((a) => a.startsWith("--files="));
  if (list) for (const f of fs.readFileSync(list.slice(8), "utf8").split("\n").map((x) => x.trim()).filter(Boolean)) { if (!KEEP.has(f)) visitFile(path.join(root, f)); }
  else if (only) visitFile(path.join(root, only.slice(7)));
  else visit(path.join(root, "src"));
  const total = changes.reduce((a, c) => a + c.edits, 0);
  console.log(`files ${changes.length}, strings ${total}`);
  fs.writeFileSync(path.join(require("os").tmpdir(), "em-dash-sweep-log.txt"), changes.map((c) => `${c.file} (${c.edits})\n  ${c.all.join("\n  ")}`).join("\n"));
}
