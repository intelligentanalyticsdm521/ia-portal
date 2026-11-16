#!/usr/bin/env node
// ida-basic-coverage.mjs - the help coverage audit, FROM THE CODE (D-ASKIDA-BASIC-MISSES-HOWTO-AND-
// TROUBLESHOOTING, Brandon 16 Nov 2026: "Everything we have from set up to how tos to disconnect, to close
// the account, plus troubleshooting ... needs to be in our documentation so that IDA basic can answer").
//
// For every menu row (components/SubNav.tsx, read by scripts/gen-help-index.mjs menuRows) it finds the
// page's component (pages/ServiceRouter.tsx: case 'key' -> <Component>, and the import or lazy import that
// names its file), reads the buttons and links that DO something on that screen (a verb a person would ask
// IDA about: Connect, Disconnect, Remove, Delete, Cancel, Export, Import, Invite, Send, Add, New, Change,
// Publish, Refund, Reset, Archive, Download...), and checks each against the How To sections (help/howto,
// the documents IDA Basic answers from): covered when a section's words name that button.
//
// Prints a Markdown report: the totals, each page with its actions and the How To section that covers each,
// and the actions no How To names yet (the work list). Writes nothing.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-coverage.mjs > coverage.md
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { menuRows } from "./gen-help-index.mjs";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { AREAS } from "../src/lib/idaBasic/areas.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => { try { return readFileSync(path.join(ROOT, rel), "utf8"); } catch { return ""; } };

/** The verbs that make a button something to ask IDA how to do. */
export const ACTION_VERB = /^(\+ ?)?(connect|disconnect|reconnect|remove|delete|cancel|close|export|import|upload|download|invite|send|resend|add|new|create|change|edit|publish|unpublish|refund|reset|archive|restore|duplicate|merge|schedule|reschedule|approve|reject|mark|convert|assign|dispatch|pay|charge|void|move|switch|turn|sync|request|update|upgrade|downgrade|keep|re-?subscribe|sign out|start|stop|pause|resume|book|record|clear|install|choose|use a different)\b/i;

/** ServiceRouter: key -> component file. */
export function routerFiles() {
  const src = read("src/pages/ServiceRouter.tsx");
  const imports = new Map();
  for (const m of src.matchAll(/import \{ ([^}]+) \} from ['"](\.[^'"]+)['"]/g)) for (const n of m[1].split(",").map((s) => s.trim().split(" as ").pop())) imports.set(n, m[2]);
  for (const m of src.matchAll(/const (\w+) = lazyNamed\(\(\) => import\(['"](\.[^'"]+)['"]\)/g)) imports.set(m[1], m[2]);
  for (const m of src.matchAll(/const (\w+) = lazy\(\(\) => import\(['"](\.[^'"]+)['"]\)/g)) imports.set(m[1], m[2]);
  const out = new Map();
  for (const m of src.matchAll(/case ['"]([\w-]+)['"]:\s*\w*[pP]age = <(\w+)/g)) {
    const rel = imports.get(m[2]);
    if (!rel) continue;
    const base = path.join("src/pages", rel);
    const file = [".tsx", ".ts", "/index.tsx"].map((e) => base + e).find((f) => existsSync(path.join(ROOT, f)));
    if (file) out.set(m[1], file.split(path.sep).join("/"));
  }
  return out;
}

/** The action buttons and links on one screen file: their visible words. */
export function actionsIn(file) {
  const src = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const labels = new Set();
  for (const m of src.matchAll(/<(?:button|Button|Link|a)\b[^>]*>\s*(?:<[^>]+\/>\s*)?([^<{}]{3,48}?)\s*</g)) {
    const t = m[1].replace(/\s+/g, " ").trim();
    if (ACTION_VERB.test(t) && !/[=;]/.test(t)) labels.add(t.replace(/[…]+$/, ""));
  }
  for (const m of src.matchAll(/\b(?:label|title)[=:]\s*["']([^"']{3,48})["']/g)) if (ACTION_VERB.test(m[1])) labels.add(m[1]);
  return [...labels].sort();
}

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9+ ]+/g, " ").replace(/\s+/g, " ").trim();

/** The How To section that names a button on a page (the page's own How To first). */
export function sectionFor(label, page, corpus) {
  const want = norm(label).replace(/^\+ ?/, "");
  if (want.length < 3) return null;
  const hits = corpus.docs.filter((d) => norm([d.heading, ...d.steps, ...d.text].join(" ")).includes(want));
  if (!hits.length) return null;
  const onPage = hits.find((d) => d.path.toLowerCase().includes(String(page).toLowerCase()));
  return (onPage || hits[0]).id;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const corpus = buildCorpus();
  const files = routerFiles();
  const rows = menuRows();
  const seen = new Set();
  let actions = 0, covered = 0;
  const lines = [];
  const gaps = [];
  for (const r of rows) {
    if (seen.has(r.key)) continue;
    seen.add(r.key);
    const file = files.get(r.key);
    const pageWhere = `${r.product} > ${r.section ? `${r.section} > ` : ""}${r.label}`;
    const pageSections = corpus.docs.filter((d) => d.path.toLowerCase().endsWith(String(r.label).toLowerCase())).map((d) => d.id);
    const acts = file ? actionsIn(file) : [];
    if (!acts.length) {
      lines.push(`| ${pageWhere} | (no action buttons read from ${file ? "its screen" : "the router"}) | ${pageSections[0] || "-"} | ${pageSections.length ? "page in a How To" : "page not in a How To"} |`);
      continue;
    }
    for (const a of acts) {
      actions += 1;
      const s = sectionFor(a, r.label, corpus);
      if (s) covered += 1; else gaps.push(`${pageWhere}: ${a}`);
      lines.push(`| ${pageWhere} | ${a} | ${s || "-"} | ${s ? "covered" : "missing"} |`);
    }
  }
  const trouble = Object.entries(AREAS).map(([k, a]) => `| ${k} | ${a.label} | ${a.section} | ${corpus.byId.get(a.section) ? "written" : "MISSING"} |`);
  console.log(`# Help coverage, from the code (${new Date().toISOString().slice(0, 10)})\n`);
  console.log(`Menu rows read: ${seen.size}. Action buttons and links read from their screens: ${actions}. Named by a How To section: ${covered} (${actions ? Math.round((100 * covered) / actions) : 0}%). How To sections IDA Basic answers from: ${corpus.docs.length}.\n`);
  console.log("## Troubleshooting, per area\n\n| area | about | How To section | status |\n|---|---|---|---|");
  console.log(trouble.join("\n"));
  console.log("\n## Every page and its actions\n\n| page | action (as the screen says it) | How To section | status |\n|---|---|---|---|");
  console.log(lines.join("\n"));
  console.log(`\n## Not yet in a How To (${gaps.length})\n`);
  for (const g of gaps) console.log(`- ${g}`);
}
