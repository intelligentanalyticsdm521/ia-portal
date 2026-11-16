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

/** Resolve a relative import to a source file under src/ (".tsx", ".ts", "/index.tsx"), or null. */
function resolveImport(fromFile, rel) {
  if (!rel.startsWith(".")) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), rel));
  return [".tsx", ".ts", "/index.tsx", "/index.ts"].map((e) => base + e).find((f) => existsSync(path.join(ROOT, f))) || null;
}

/** ServiceRouter: key -> component file. Reads `case 'k':` (stacked cases too) and `key === 'k'` (|| lists too):
 *  every key waits until the next imported component appears in the JSX, and gets that component. */
export function routerFiles() {
  const file = "src/pages/ServiceRouter.tsx";
  const src = read(file);
  const imports = new Map();
  for (const m of src.matchAll(/import \{ ([^}]+) \} from ['"](\.[^'"]+)['"]/g)) for (const n of m[1].split(",").map((s) => s.trim().split(" as ").pop())) imports.set(n, m[2]);
  for (const m of src.matchAll(/import (\w+) from ['"](\.[^'"]+)['"]/g)) imports.set(m[1], m[2]);
  for (const m of src.matchAll(/const (\w+) = lazyNamed\(\(\) => import\(['"](\.[^'"]+)['"]\)/g)) imports.set(m[1], m[2]);
  for (const m of src.matchAll(/const (\w+) = lazy\(\(\) => import\(['"](\.[^'"]+)['"]\)/g)) imports.set(m[1], m[2]);
  const out = new Map();
  const tokenRe = /(?:case\s+|===\s*)['"]([\w-]+)['"]|<([A-Z]\w*)/g;
  let pending = [];
  let lastKeyAt = -1;
  for (const m of src.matchAll(tokenRe)) {
    if (m[1]) { if (m.index - lastKeyAt > 700) pending = []; pending.push(m[1]); lastKeyAt = m.index; continue; }
    const rel = imports.get(m[2]);
    if (!rel || !pending.length) continue;
    const f = resolveImport(file, rel);
    if (f) for (const k of pending) if (!out.has(k)) out.set(k, f);
    pending = [];
  }
  // Pages the router hands to a route of their own (App.tsx) or to a page that reads its key.
  const own = {
    spark_webhooks: "src/pages/argus/ArgusWebhooksPage.tsx",
    spark_webhook_deliveries: "src/pages/argus/ArgusWebhooksPage.tsx",
    argus_settings: "src/pages/argus/ArgusSettingsPage.tsx",
    argus_agents: "src/pages/argus/ArgusAgentPage.tsx",
    argus_agent_arion: "src/pages/argus/ArgusAgentPage.tsx",
    argus_agent_spark: "src/pages/argus/ArgusAgentPage.tsx",
    argus_agent_oliver: "src/pages/argus/ArgusAgentPage.tsx",
    argus_agent_argus: "src/pages/argus/ArgusAgentPage.tsx",
    argus_agent_stella: "src/pages/argus/ArgusAgentPage.tsx",
    stella_report_library: "src/pages/forge/ForgeCustomReportsRoute.tsx",
    stella_report_builder: "src/pages/forge/ForgeCustomReportsRoute.tsx",
    stella_report_dashboards: "src/pages/forge/ForgeCustomReportsRoute.tsx",
    stella_report_scheduled: "src/pages/forge/ForgeCustomReportsRoute.tsx",
    stella_report_exports: "src/pages/forge/ForgeCustomReportsRoute.tsx",
  };
  for (const [k, f] of Object.entries(own)) if (!out.has(k) && existsSync(path.join(ROOT, f))) out.set(k, f);
  return out;
}

/** The files a screen is made of: its own file plus the components it imports, two levels down (src/ only). */
export function screenFiles(file, depth = 2, seen = new Set()) {
  if (!file || seen.has(file)) return [...seen];
  seen.add(file);
  if (depth <= 0) return [...seen];
  const src = read(file);
  for (const m of src.matchAll(/(?:from\s+|import\()\s*['"](\.[^'"]+)['"]/g)) {
    const f = resolveImport(file, m[1]);
    if (!f || /\/(ui|layout|icons|journeys|consulting)\//.test(f) || /\.test\.|\/lib\/|\/hooks?\/|\/api\//.test(f)) continue;
    screenFiles(f, depth - 1, seen);
  }
  return [...seen];
}

/** Words on a button that are a title, a sentence or a metric, not a control. */
// Not buttons: sentences and titles, a number on a chart ("Change in cash"), a status colour's name ("New request").
const NOT_A_CONTROL = /[?.:;=(),]|^(?:change in cash|new contacts by source|new leads by source|update available|send volume|new request)$|^close (?:picker|without)|^keep the |^mark links|^stop showing|^remove this button|\sbutton$|\s(?:is|are|was|were|for|this|these)\s.*\s|^(?:new|update) (?:users|backlinks|vs|backlog)\b|^close without saving|^schedule, next/i;

/** The action buttons and links on one screen (its file and the components it uses): their visible words. */
export function actionsIn(file, shared = new Set()) {
  const labels = new Set();
  for (const f of screenFiles(file)) {
    if (f !== file && shared.has(f)) continue;
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
    for (const m of src.matchAll(/<(?:button|Button|Link|a|MenuItem|DropdownMenuItem)\b[^>]*>\s*(?:<[^>]+\/>\s*)?([^<{}]{3,48}?)\s*</g)) {
      const t = m[1].replace(/\s+/g, " ").trim();
      if (ACTION_VERB.test(t) && !NOT_A_CONTROL.test(t)) labels.add(t.replace(/[…]+$/, "").replace(/\s*→$/, ""));
    }
    for (const m of src.matchAll(/\b(?:label|title|aria-label)[=:]\s*["']([^"']{3,48})["']/g)) if (ACTION_VERB.test(m[1]) && !NOT_A_CONTROL.test(m[1])) labels.add(m[1]);
  }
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
  // A component that 3 or more screens pull in (a feedback box, a tag picker, a report filter) is read once,
  // under "shared", not once per page: the same button is one question, not forty.
  const use = new Map();
  for (const f of new Set(files.values())) for (const x of screenFiles(f)) if (x !== f) use.set(x, (use.get(x) || 0) + 1);
  const shared = new Set([...use].filter(([, n]) => n >= 3).map(([x]) => x));
  const sharedActs = new Set();
  for (const x of shared) for (const a of actionsIn(x)) sharedActs.add(a);
  for (const r of rows) {
    if (seen.has(r.key)) continue;
    seen.add(r.key);
    const file = files.get(r.key);
    const pageWhere = `${r.product} > ${r.section ? `${r.section} > ` : ""}${r.label}`;
    // A page is "in a How To" when a topic's own path ends at it, or a step or paragraph names the page by its menu name ("... and look for Contact 360°").
    const lab = String(r.label).toLowerCase();
    const pageSections = corpus.docs.filter((d) => d.path.toLowerCase().endsWith(lab) || [...d.steps, ...d.text].some((x) => x.toLowerCase().includes(lab))).map((d) => d.id);
    const acts = file ? actionsIn(file, shared) : [];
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
  for (const a of [...sharedActs].sort()) {
    actions += 1;
    const s = sectionFor(a, "", corpus);
    if (s) covered += 1; else gaps.push(`shared on many pages: ${a}`);
    lines.push(`| shared on many pages | ${a} | ${s || "-"} | ${s ? "covered" : "missing"} |`);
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
