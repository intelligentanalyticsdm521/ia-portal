// The lead-search options and score v2's labels (Brandon, 21 Oct 2026):
//   · Local only (on by default) with its help text, up to two ideal-customer
//     questions, "Who do you sell to?" (a list plus typed roles), and the typed
//     topics shown apart from the ones the system adds — on the saved search
//     and on the New B2B Lead Search form, and carried by the run.
//   · Every lead screen names the score parts Fit / Reachability / Place /
//     Freshness (never Contact / Health / Findability / Enrichment), in the
//     hover help too, and a capped lead says why first.
//   · The dev founder header is only asked for on a private dev build.
//
// MUTATION-TESTED (each break made, the named test went red, reverted):
//   · rolesPayload: drop the six-role cap            -> "roles: the picked ones in list order..."
//   · idealQuestionsPayload: drop the two cap        -> "ideal questions: two at most..."
//   · splitTopics: typed nothing -> all "added"      -> "the typed topics apart from the added ones"
//   · prefillFromSaved: local_only read as truthy    -> "a saved search opens with its options"
//   · scoreTip: cap last                             -> "a capped lead's hover says the cap first"
//   · SparkLeadModal: back to "Contact" label        -> "no lead screen names the old parts"
//   · devAuth.ts: DEV_FOUNDER without the literal    -> "the dev founder header folds at build time"
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as opts from "../src/lib/leadSearchOptions.ts";
import * as parts from "../src/lib/leadScoreParts.ts";
import * as saved from "../src/lib/leadgenSavedSearch.ts";

const ROOT = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8").replace(/\r\n/g, "\n");

/* ── the options ─────────────────────────────────────────────────────────── */

test("roles: the picked ones in list order, then the typed ones, no repeats, six at most", () => {
  assert.deepEqual(opts.rolesPayload(["owner", "facilities manager"], "School business manager, owner;  head custodian "),
    ["facilities manager", "owner", "School business manager", "head custodian"]);
  assert.equal(opts.rolesPayload(opts.ROLE_CHOICES.map((r) => r.value), "a, b, c").length, 6);
  assert.deepEqual(opts.rolesPayload([], ""), []);
  assert.deepEqual(opts.ROLE_CHOICES.map((r) => r.value), ["facilities manager", "property manager", "office manager", "owner", "operations manager"]);
});

test("ideal questions: two at most, blanks dropped, trimmed", () => {
  assert.deepEqual(opts.idealQuestionsPayload(["  Does this property have a parking lot?  ", "", "Third?"]), ["Does this property have a parking lot?", "Third?"]);
  assert.deepEqual(opts.idealQuestionsPayload(["a", "b", "c"]), ["a", "b"]);
  assert.equal(opts.IDEAL_QUESTION_EXAMPLE, "Does this property have a parking lot or large paved area?");
  assert.match(opts.LOCAL_ONLY_HELP, /national chains and directories are left out/i);
});

test("the typed topics apart from the added ones; nothing typed, every topic an equal", () => {
  const kw = [{ term: "property management" }, { term: "HOA management" }, { term: "apartment leasing" }];
  const s = opts.splitTopics(kw, ["Property Management", "hoa management"]);
  assert.deepEqual(s.primary.map((k) => k.term), ["property management", "HOA management"]);
  assert.deepEqual(s.added.map((k) => k.term), ["apartment leasing"]);
  const none = opts.splitTopics(kw, []);
  assert.equal(none.primary.length, 3);
  assert.equal(none.added.length, 0);
});

test("a saved search opens with its options (Local only off stays off; typed topics back in the box)", () => {
  const p = {
    id: "9", name: "PM - WDM", last_run_at: null, last_run_lead_count: null, created_at: "2026-10-21",
    categories: [{ id: 12, name: "Property management", custom: false, terms: ["property management", "apartment leasing"] }],
    expanded_terms: ["property management", "apartment leasing", "snow plow"],
    primary_terms: ["snow plow"],
    local_only: false,
    ideal_questions: ["Does this property have a parking lot or large paved area?"],
    target_roles: ["facilities manager", "Head custodian"],
  };
  const f = saved.prefillFromSaved(p);
  assert.equal(f.localOnly, false);
  assert.deepEqual(f.idealQuestions, ["Does this property have a parking lot or large paved area?", ""]);
  assert.deepEqual(f.targetRoles, ["facilities manager"]);
  assert.equal(f.rolesOther, "Head custodian");
  assert.deepEqual(f.terms.map((t) => t.term), ["snow plow"]);
  assert.equal(saved.prefillFromSaved({ ...p, local_only: undefined }).localOnly, true, "an older row: on");
  assert.equal(saved.prefillFromSaved({ ...p, local_only: null }).localOnly, true);
});

test("the saved search's row says its options and its typed topics", () => {
  assert.equal(opts.optionsLine({ local_only: true, ideal_questions: ["q1"], target_roles: ["owner", "facilities manager"] }),
    "Local only · 1 ideal-customer question · sells to owner, facilities manager");
  assert.equal(opts.optionsLine({ local_only: false }), "Chains and directories included");
  assert.equal(opts.primaryTopicsLine({ primary_terms: ["snow plow"], expanded_terms: ["snow plow", "a", "b"] }), "Your topics: snow plow · 2 added");
  assert.equal(opts.primaryTopicsLine({ primary_terms: [], expanded_terms: ["a"] }), null);
});

test("the form and the run carry the options (the payload the Save and Start Search both send)", () => {
  const src = read("src/pages/spark/SparkLeadGenNewPage.tsx");
  assert.match(src, /local_only: form\.localOnly,/);
  assert.match(src, /ideal_questions: idealQuestionsPayload\(form\.idealQuestions\),/);
  assert.match(src, /target_roles: rolesPayload\(form\.targetRoles, form\.rolesOther\),/);
  assert.match(src, /localOnly: true,/, "Local only is on by default");
  assert.match(src, /Who do you sell to\?/);
  assert.match(src, /post<JobsResp>\("\/api\/v1\/leadgen\/jobs", buildPayload\(\)\)/, "Start Search sends the same payload");
  assert.match(src, /const body = \{ name, \.\.\.buildPayload\(\) \};/, "Save sends the same payload");
  assert.match(src, /Your topics, searched first/);
  assert.match(src, /Topics we added, searched after yours/);
});

/* ── the score labels ────────────────────────────────────────────────────── */

// 17 Nov 2026: the part once called Fit is Match, so "Fit" is one thing on the
// screen, the lead fit check's verdict (test/lead-score-includes-fit.test.mjs).
test("the four parts are Match, Reachability, Place and Freshness, each with hover help, on the stored columns", () => {
  assert.deepEqual(parts.SCORE_PARTS.map((p) => p.label), ["Match", "Reachability", "Place", "Freshness"]);
  assert.deepEqual(parts.SCORE_PARTS.map((p) => p.key).sort(), ["score_business_health", "score_contact_accessibility", "score_enrichment_depth", "score_findability"]);
  for (const p of parts.SCORE_PARTS) assert.ok(p.help.startsWith(`${p.label}:`) && p.help.length > 40, p.label);
});

test("a capped lead's hover says the cap first; an uncapped one starts with the score", () => {
  const row = {
    composite_score: 23, score_contact_accessibility: 9, score_business_health: 4, score_findability: 6, score_enrichment_depth: 4,
    score_reasons_json: JSON.stringify(["Capped at cold. Not checked: its website could not be read.", "a named contact"]),
  };
  assert.equal(parts.capReasonOf(row.score_reasons_json), "Capped at cold. Not checked: its website could not be read.");
  assert.equal(parts.scoreTip(row), "Capped at cold. Not checked: its website could not be read. · Score 23 · Match 4 · Reachability 9 · Place 6 · Freshness 4");
  assert.equal(parts.scoreTip({ ...row, score_reasons_json: "[\"does the work\"]" }), "Score 23 · Match 4 · Reachability 9 · Place 6 · Freshness 4");
  assert.equal(parts.capReasonOf("not json"), null);
});

test("no lead screen names the old parts; every one reads the shared labels", () => {
  const old = /"(Contact|Health|Findability|Enrichment)"|· (Contact|Health|Findability|Enrich) \$\{|enrichment depth\)/;
  for (const f of ["src/components/spark/SparkLeadModal.tsx", "src/pages/spark/SparkLeadInboxPage.tsx", "src/pages/spark/SparkLeadsPage.tsx"]) {
    const src = read(f);
    assert.ok(!old.test(src), `${f} still names an old part: ${(src.match(old) || [])[0]}`);
    assert.match(src, /leadScoreParts/, `${f} reads lib/leadScoreParts`);
  }
  const modal = read("src/components/spark/SparkLeadModal.tsx");
  assert.match(modal, /title=\{s\.help\}/, "the hover help on each part");
  assert.match(modal, /data-testid="lead-score-cap"/, "the cap shown first, above the why line");
  assert.ok(modal.indexOf('data-testid="lead-score-cap"') < modal.indexOf('data-testid="lead-score-why"'));
});

/* ── the dev founder header ──────────────────────────────────────────────── */

test("the dev founder header folds at build time and is only an ask", () => {
  const src = read("src/lib/devAuth.ts");
  assert.match(src, /export const DEV_FOUNDER = import\.meta\.env\.VITE_DEV_AUTH === '1' && import\.meta\.env\.VITE_DEV_FOUNDER === '1';/);
  assert.match(src, /if \(asksDevFounder\(url\)\) headers\.set\('x-dev-founder', '1'\);/);
  assert.match(src, /if \(!DEV_FOUNDER\) return false;[\s\S]{0,120}=== lumenOrigin\(\)/, "LUMEN only: the other backends' CORS refuse the header");
  const env = fs.existsSync(new URL(".env.production", ROOT)) ? read(".env.production") : "";
  assert.ok(!/VITE_DEV_FOUNDER/.test(env), "never in the production env");
});

test("a typed topic never replaces a category's topics in the preview: the typed topics get their own call", () => {
  // Dev click 21 Oct 2026: "Real Estate Agents and Brokers" (14 topics) plus a
  // typed "property management" previewed ONE keyword; the typed topics rode on
  // the first category's call and the server answered for them alone.
  const src = read("src/pages/spark/SparkLeadGenNewPage.tsx");
  assert.match(src, /const keywords = cat && cat\.custom \? \[cat\.name\] : \(!cat \? debouncedKw\.termTexts : \[\]\);/);
  assert.match(src, /\.\.\.debouncedKw\.cats\.map\(\(c\) => expandFor\(c\)\),\s*\.\.\.\(debouncedKw\.termTexts\.length \|\| !debouncedKw\.cats\.length \? \[expandFor\(null\)\] : \[\]\),/);
});
