#!/usr/bin/env node
// ida-basic-eval.mjs - grades IDA Basic on the question bank (test/fixtures/ida-basic-questions.json):
// for each question, the answer path (lib/idaBasic/route.ts basicRoute, the same door the bubble and
// the doer chat use) and whether it landed on the right How To section, troubleshooting area, data
// answer or connect answer. Prints top-1 accuracy (all, and the held-out split), the intent
// classifier's held-out accuracy, the "Do you mean" rate and every miss.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-eval.mjs [--json]
// No outside service. test/ida-basic-checker.test.mjs runs the same grading and fails on a miss.
import path from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basicRoute } from "../src/lib/idaBasic/route.ts";
import { intentOf, setSemanticWeight, SEMANTIC_DEFAULT } from "../src/lib/idaBasic/engine.ts";
import { semanticSpace } from "../src/lib/idaBasic/semantic.ts";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { loadBank, equivalents } from "./train-ida-basic.mjs";

const EQUIV = equivalents();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const INDEX = JSON.parse(readFileSync(path.join(ROOT, "src", "help", "helpIndex.json"), "utf8"));

/** What the answer path did with one bank question, and whether that is right. */
export function grade(item, deps = { index: INDEX, features: null, flowNames: [], business: "Cold Start Test Co" }) {
  const r = basicRoute(item.q, item.turns || [], deps);
  const res = r.kind === "answer" ? r.result : null;
  let got;
  if (r.kind === "data") got = r.intent === "channel" ? "channel" : `data:${r.intent}`;
  else if (r.kind === "ticket") got = "ticket";
  else if (r.kind === "pass") got = "pass";
  else if (res.kind === "answer") got = res.doc.id;
  else if (res.kind === "trouble") got = `trouble:${res.area}`;
  else if (res.kind === "choose") got = "choose";
  else got = res.kind;
  const options = res && res.kind === "choose" ? res.options.map((d) => d.id) : [];
  // "Where is X" asks for a place: any section of the right How To gives its path and its Open button.
  const topicOf = (id) => String(id || "").split("#")[0];
  // The answers that are right: the expected one, the ones written beside it (`also`), and a section that gives the same
  // answer (ida-basic-equivalents.json). The code-written bank (`strict`) is graded on the exact section, "where is" too.
  const right = new Set([item.expect, ...(item.also || [])]);
  for (const id of [...right]) for (const e of EQUIV.get(id) || []) right.add(e);
  let ok = right.has(got) || (!item.strict && item.intent === "whereis" && item.expect.includes("#") && res?.kind === "answer" && topicOf(got) === topicOf(item.expect));
  if (ok && item.step && res?.kind === "trouble") ok = res.step === item.step && !res.ticket;
  if (ok && item.ticket) ok = res?.kind === "trouble" && res.ticket === true && r.message.basic?.ticket != null;
  // A "Do you mean" that offers the right section counts as a disambiguation, not a hit.
  const disambiguated = got === "choose" && options.some((o) => right.has(o));
  return { q: item.q, expect: item.expect, got, ok, disambiguated, options, split: item.split, bank: item.bank, route: r };
}

export function evaluate(deps) {
  const bank = loadBank();
  const rows = bank.map((b) => grade(b, deps));
  const acc = (xs) => (xs.length ? xs.filter((x) => x.ok).length / xs.length : 1);
  const part = (xs) => {
    const t = xs.filter((x) => x.split === "test");
    const tr = xs.filter((x) => x.split !== "test");
    return { total: xs.length, top1: acc(xs), train: tr.length, top1Train: acc(tr), heldOut: t.length, top1HeldOut: acc(t), choose: xs.filter((x) => x.got === "choose").length, chooseRight: xs.filter((x) => x.disambiguated).length };
  };
  const test = rows.filter((x) => x.split === "test");
  const intentTest = bank.filter((b) => b.split === "test");
  const intentHits = intentTest.filter((b) => {
    const i = intentOf(b.q, b.turns || []).intent;
    const want = b.intent === "followup" ? ["followup", "feedback_bad", "feedback_good", "howto", "account", "whereis"] : [b.intent];
    return want.includes(i) || (b.intent === "troubleshoot" && i === "troubleshoot");
  }).length;
  return {
    total: rows.length,
    top1: acc(rows),
    top1HeldOut: acc(test),
    heldOut: test.length,
    disambiguation: rows.filter((x) => x.got === "choose").length / rows.length,
    disambiguatedRight: rows.filter((x) => x.disambiguated).length,
    intentHeldOut: intentTest.length ? intentHits / intentTest.length : 1,
    // The first bank (16 Nov, hand-tuned) and the bank written from the code (17 Nov), each with its held-out split.
    first: part(rows.filter((x) => x.bank === "first")),
    code: part(rows.filter((x) => x.bank !== "first")),
    byBank: Object.fromEntries([...new Set(rows.map((x) => x.bank))].map((b) => [b, part(rows.filter((x) => x.bank === b))])),
    misses: rows.filter((x) => !x.ok).map(({ q, expect, got, options, split, bank, disambiguated }) => ({ q, expect, got, options, split, bank, disambiguated })),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain && process.argv.includes("--compare")) {
  const pct = (x) => `${(100 * x).toFixed(1)}%`;
  const c0 = performance.now(); const corpus = buildCorpus(); const corpusMs = performance.now() - c0;
  const space = semanticSpace(corpus);
  console.log(`corpus ${corpus.docs.length} sections built in ${corpusMs.toFixed(0)} ms; meaning space k=${space.k} built in ${space.buildMs.toFixed(0)} ms (${((space.docs.length + space.u.length) * 8 / 1024).toFixed(0)} KB in memory)`);
  for (const w of [0, 0.25, 0.5, 0.75, 1, 1.5]) {
    setSemanticWeight(w);
    const t0 = performance.now(); const r = evaluate(); const ms = (performance.now() - t0) / r.total;
    console.log(`weight ${w}${w === 0 ? " (BM25 only)" : ""}${w === SEMANTIC_DEFAULT ? " (default)" : ""}: top-1 ${pct(r.top1)}, held-out ${pct(r.top1HeldOut)}, "Do you mean" ${pct(r.disambiguation)}, misses ${r.misses.length}, ${ms.toFixed(1)} ms a question`);
  }
  process.exit(0);
}
if (isMain) {
  const t0 = performance.now();
  const r = evaluate();
  const ms = (performance.now() - t0) / r.total;
  if (process.argv.includes("--json")) { console.log(JSON.stringify({ ...r, msPerQuestion: ms }, null, 2)); process.exit(0); }
  const pct = (x) => `${(100 * x).toFixed(1)}%`;
  console.log(`questions ${r.total}; top-1 ${pct(r.top1)}; held-out top-1 ${pct(r.top1HeldOut)} (${r.heldOut}); intent held-out ${pct(r.intentHeldOut)}; "Do you mean" ${pct(r.disambiguation)}; ${ms.toFixed(1)} ms a question`);
  for (const [name, p] of [["first bank (16 Nov)", r.first], ["bank from the code (17 Nov)", r.code], ...Object.entries(r.byBank).filter(([b]) => b !== "first")]) {
    if (p.total) console.log(`  ${name}: ${p.total} questions, top-1 ${pct(p.top1)}; tuned split ${pct(p.top1Train)} (${p.train}); held-out ${pct(p.top1HeldOut)} (${p.heldOut}); "Do you mean" ${p.choose} (${p.chooseRight} offering a right one)`);
  }
  // The held-out misses are never read while tuning: by default only the first bank's and the tuned split's are listed.
  const show = process.argv.includes("--misses") ? r.misses : r.misses.filter((m) => m.split !== "test" || m.bank === "first");
  if (show.length < r.misses.length) console.log(`(${r.misses.length} misses; the ${r.misses.length - show.length} held-out ones of the code-written bank are listed only with --misses)`);
  for (const m of show) console.log(`MISS [${m.split}] ${m.q}\n   want ${m.expect}\n   got  ${m.got}${m.options.length ? ` (${m.options.join(" | ")})` : ""}`);
}
