// test/usage-model-screens.test.mjs — the AI usage model on screen (Brandon
// approved, 21 Oct 2026; SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21 s.2).
//
//   * NO screen says "credits" for AI usage: the whole of src/ is swept (not a
//     list of files), string literals and JSX text. The word stays only where
//     it means money in the books (debit and credit, a credit card, a credit
//     note, a referral's account credit, a chargeback reason), where it is a
//     search keyword nobody reads, and on the founder's own admin screens;
//   * before a big job the share of the month is said ("A full site build uses
//     about N% of your monthly AI usage"), or that there is no history yet;
//   * the builder's cost line says the share when the server knows it;
//   * a model's chat answer carries its logged call, for the thumbs.
//
// Mutations run (edit, run, restore), each turns this file red:
//   M1 put "credits" back in team.ts RUN_NO_CREDITS_WORDS     -> "no screen says credits"
//   M2 jobShareWords drops the percent                        -> "before a big job"
//   M3 costLine ignores the share                              -> "the builder's cost line"
//   M4 normalizeAnswer drops call_id                           -> "the thumbs"
//   M5 ratingPath accepts anything                             -> "the thumbs"
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { costLine } from "../src/arion/utils/siteBuilderCopy.ts";
import { jobShareWords, BIG_JOBS } from "../src/lib/usagePlan.ts";
import { normalizeAnswer, ratingPath } from "../src/lib/askArgus.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The customer-facing text of a source file: string literals and JSX text, comments stripped, `${code}` dropped. */
function screenText(src) {
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const out = [];
  for (const m of noComments.matchAll(/"([^"\\\n]*(?:\\.[^"\\\n]*)*)"|'([^'\\\n]*(?:\\.[^'\\\n]*)*)'|`([^`]*)`/g)) out.push(m[1] ?? m[2] ?? m[3] ?? "");
  for (const m of noComments.matchAll(/[>}]([^<>{}();=\n]+)(?=[<{\n])/g)) out.push(m[1]);
  // A template's ${...} is code, not words; a ternary between tags is code too.
  return out.map((t) => t.replace(/\$\{[^}]*\}/g, " ")).filter((t) => !/\?[^:]*:/.test(t) || /[.!]\s*$/.test(t.trim()));
}
// A name, not a sentence: an underscore, a dot or a slash in it, or camelCase.
const NOT_ON_SCREEN = /^(?:[\w]*_[\w]*|[\w./-]*[./][\w./-]*|[a-z]+[A-Z]\w*)$/;

// Where "credit" is money in the books, a card, a referral reward, a chargeback reason or marketing attribution.
const BOOKS = [
  "src/pages/stella/", "src/analytics/reportNotes.ts", "src/analytics/stellaDashboards.ts", "src/analytics/sparkDashboards.ts",
  "src/lib/quickbooksConnection.ts", "src/pages/oliver/OliverDisputesPage.tsx", "src/pages/spark/SparkReferralsPage.tsx", "src/lib/referrals.ts" /* 16 Nov 2026: the new Referrals page's reward kinds */,
  "src/journeys/content/sparkPages.ts", "src/builder/widgets/",
  // 31 Oct 2026: a credit card in the bank and statement How Tos; debits and credits in STELLA's tour.
  "src/help/howto/bank-inbox.ts", "src/help/howto/import-statement.ts", "src/journeys/content/stellaPages.ts",
  // 17 Nov 2026 (the How To gaps, D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): a journal entry's debit and credit and a credit card's
  // opening balance in the books How To; a refund sent to QuickBooks "as a credit note" in the QuickBooks card's own words.
  "src/help/howto/stella-basics.ts", "src/help/howto/oliver-basics.ts",
  // 16 Nov 2026: the Debit and Credit columns of a payroll run's entry (ARGUS payroll connections).
  "src/lib/payrollRuns.ts",
  // 19 Nov 2026 (the Integrations hub): a refund sent to QuickBooks "as credit memos" (the approved mockup's words) and
  // "credit card" in the bank tiles' search words.
  "src/lib/integrationsHub.ts",
];
// Search keywords (what a person may type), never shown as a sentence.
// 16 Nov 2026: IDA Basic's thesaurus (src/lib/idaBasic/vocab.ts): how people type a credit card account, never shown.
const KEYWORDS = ["src/lib/helpAnswer.ts", "src/help/helpTerms.ts", "src/components/argus/argusIntents.ts", "src/lib/idaBasic/vocab.ts"];
// The founder's own screens (internal: credits are our unit there).
const FOUNDER = ["src/pages/admin/"];
const allowed = (rel) => [...BOOKS, ...KEYWORDS, ...FOUNDER].some((p) => rel === p || (p.endsWith("/") && rel.startsWith(p)));

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(tsx?|jsx?)$/.test(e.name) ? [p] : [];
  });
}

test("no screen says credits: the whole of src/, string literals and JSX text (MUTATION guard)", () => {
  const hits = [];
  const files = walk(path.join(ROOT, "src"));
  assert.ok(files.length > 500, `the sweep must cover the whole of src/ (saw ${files.length} files)`);
  for (const f of files) {
    const rel = path.relative(ROOT, f).split(path.sep).join("/");
    if (allowed(rel)) continue;
    for (const t of screenText(fs.readFileSync(f, "utf8"))) {
      if (/credit/i.test(t) && !NOT_ON_SCREEN.test(t.trim())) hits.push(`${rel}: ${t.trim().slice(0, 100)}`);
    }
  }
  assert.deepEqual(hits, [], "AI usage is said as a share of the month, never in credits");
  assert.equal(fs.readFileSync(path.join(ROOT, "src/lib/team.ts"), "utf8").includes("ran out of credits"), false);
});

test("no screen says AI Credits anywhere in src/", () => {
  for (const f of walk(path.join(ROOT, "src"))) {
    assert.doesNotMatch(fs.readFileSync(f, "utf8"), /AI Credits/, path.relative(ROOT, f));
  }
});

test("before a big job: the share of the month from past real cost, or that there is no history yet", () => {
  assert.equal(BIG_JOBS.site_build.action, "site_initial_build");
  assert.equal(jobShareWords("A full site build", { percent: 12, basis: "history" }), "A full site build uses about 12% of your monthly AI usage.");
  assert.match(jobShareWords("A full site build", { percent: null, basis: "no_history" }), /^A full site build uses some of your monthly AI usage\. We'll show how much/);
  assert.equal(jobShareWords("A full site build", { percent: null, basis: "no_pool" }), null);
  assert.equal(jobShareWords("A full site build", null), null);
  const page = fs.readFileSync(path.join(ROOT, "src/pages/sites/AddSiteFlow.tsx"), "utf8");
  assert.match(page, /usage\.expectedShare\(BIG_JOBS\.site_build\.action\)/);
  assert.match(page, /data-job-share/);
});

test("the builder's cost line: the share when known, the usage when not, included when free; never a number of credits", () => {
  assert.equal(costLine(1, 3), "This uses about 3% of your monthly AI usage.");
  assert.equal(costLine(1, null), "This uses your AI and agent usage.");
  assert.equal(costLine(0, 5), "This one is included.");
  assert.equal(costLine(null, 5), null);
  const builder = fs.readFileSync(path.join(ROOT, "src/arion/sites/WebsitePageStudio.tsx"), "utf8");
  assert.match(builder, /setShare\(typeof pageAct\?\.share_percent === "number"/);
  assert.match(builder, /share=\{share\}/);
});

test("the thumbs: a model's answer carries its logged call; only a call id makes a rating path", () => {
  const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
  assert.equal(normalizeAnswer({ data: { answer: "Here.", call_id: id, tier: "model" } }).callId, id);
  assert.equal(normalizeAnswer({ data: { answer: "Here." } }).callId, null);
  assert.equal(normalizeAnswer({ data: { answer: "Here.", call_id: "nope" } }).callId, null);
  assert.equal(ratingPath(id), `/api/v1/argus/calls/${id}/rating`);
  assert.equal(ratingPath("../../x"), null);
  assert.equal(ratingPath(null), null);
  const page = fs.readFileSync(path.join(ROOT, "src/pages/argus/AskArgusPage.tsx"), "utf8");
  assert.match(page, /callId: answer\.callId/);
  assert.match(page, /aria-label="Helpful"/);
  assert.match(page, /aria-label="Not helpful"/);
  assert.match(page, /await spark\.post<unknown>\(path, \{ rating: next \}\)/);
});
