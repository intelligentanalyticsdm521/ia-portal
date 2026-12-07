// scripts/who-to-chase-parity.mjs — Gate D (WORK_PROCESS section 9) for the 7 Dec 2026
// Who to chase rebuild: the OLD screens' feature lists, GENERATED from their code at a
// commit (never typed from memory), written to test/fixtures/who-to-chase-parity-1207.json.
// Each row is then marked port / kept / drop / later by hand in that file's "decision";
// test/who-to-chase-parity-1207.test.mjs fails while a "port" or "kept" row is missing.
// Run: node scripts/who-to-chase-parity.mjs <base-commit>   (default review/1117 before the build)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const base = process.argv[2] || "dde99aac";
const show = (p) => execFileSync("git", ["show", `${base}:${p}`], { encoding: "utf8", maxBuffer: 64 << 20 }).replace(/\r\n/g, "\n");
const uniq = (a) => [...new Set(a)];

// 1. The old Who to chase: the Invoices page's report button and what its report modal drew.
const inv = show("src/pages/oliver/OliverInvoicesPage.tsx");
const cfg = show("src/analytics/deepConfigs.ts");
const view = show("src/components/insights/DeepReportView.tsx");
const block = cfg.slice(cfg.indexOf("oliver_overdue_invoices: {"), cfg.indexOf("oliver_subscription_health"));
const chase = [];
if (/id: 'oliver_overdue_invoices', label: 'Who to chase'/.test(inv)) chase.push("entry: Invoices > Full reports > Who to chase");
for (const m of block.matchAll(/label: "([^"]+)"/g)) chase.push(`band or segment: ${m[1]}`);
for (const m of block.matchAll(/title: "([^"]+)"/g)) chase.push(`opportunity: ${m[1]}`);
if (/flag: \(it/.test(block)) chase.push("flag: over 60 days late (warning sign on the row)");
for (const m of view.matchAll(/>\s*(What this means for you|Movement analysis|Segments|Opportunities)\s*</gi)) chase.push(`section: ${m[1]}`);
if (/AskArgusButton/.test(view)) chase.push("action: Ask about this month");
if (/stats\.map/.test(view)) chase.push("section: headline stats");
if (/distribution/.test(view)) chase.push("section: chart (invoices by band, 12 months)");
if (/onClick=\{\(\) => !isFeed && setOpen/.test(view)) chase.push("table: every invoice, click a row for its year");
chase.push("table column: Customer", "table column: Days overdue", "table column: Was due", "table column: Status", "table column: Owed");
chase.push("tab: Receivables Aging in the same Collections window");

// 2. The old OLIVER customer window.
const cm = show("src/components/oliver/customer/CustomerModal.tsx");
const win = [];
for (const m of cm.matchAll(/className=\{`ptab\$\{tab === "(\w+)"/g)) win.push(`tab: ${m[1]}`);
for (const m of cm.matchAll(/>\s*(\+ New [a-z]+)\s*</g)) win.push(`button: ${m[1]}`);
for (const m of cm.matchAll(/<(CardOnFileBadge|BillingCard|ContactPointsCard|RolesCard|LocationsCard|NotesCard|FilesCard|ActivityCard|CustomerInfoCard|PreferredCrewCard|PaymentMethodsCard|LocationPanel|JobDetailPanel|SubscriptionDetailPanel|InvoiceRowActions|ProposalRowActions|ProposalFlow|QuoteDetailDrawer|ProposalDetailDrawer|InvoiceDetailDrawer|PaymentDetailDrawer)\b/g)) win.push(`part: ${m[1]}`);
for (const m of cm.matchAll(/data-testid="([^"]+)"/g)) win.push(`control: ${m[1]}`);
for (const m of cm.matchAll(/<div className="stat-lbl">([^<]+)</g)) win.push(`stat: ${m[1]}`);

const out = "test/fixtures/who-to-chase-parity-1207.json";
const prev = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : { rows: [] };
const decided = new Map((prev.rows || []).map((r) => [r.feature, r]));
const rows = [
  ...uniq(chase).map((f) => ({ screen: "Who to chase (old report)", feature: f })),
  ...uniq(win).map((f) => ({ screen: "OLIVER customer window", feature: f })),
].map((r) => {
  const d = decided.get(r.feature) || {};
  return { ...r, decision: d.decision || "port", where: d.where || "", file: d.file || "", pattern: d.pattern || "" };
});
writeFileSync(out, JSON.stringify({ generated_from: base, generated_by: "scripts/who-to-chase-parity.mjs", rows }, null, 2) + "\n");
console.log(`${rows.length} rows -> ${out}`);
