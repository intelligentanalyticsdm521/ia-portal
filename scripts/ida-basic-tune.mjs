#!/usr/bin/env node
// ida-basic-tune.mjs - fits the search weights of IDA Basic (src/lib/idaBasic/engine.ts TUNE_DEFAULT) on the TUNED
// split of the question bank (17 Nov 2026, D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER).
//
// One weight at a time (coordinate descent): each is tried at a few values around where it is, and a change is kept
// only when more of the tuned split's questions land on their own How To section at rank 1. Passes repeat until a
// whole pass changes nothing. The held-out third (split "test") is never loaded here: scripts/ida-basic-eval.mjs
// reports it apart, and it is the only honest number.
//
// Prints the fitted weights; copy them into TUNE_DEFAULT by hand (a person reads them before they ship).
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-tune.mjs [--passes 2] [--every 1]
// No outside service.
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { resolve, retrieve, intentOf, setTune, TUNE_DEFAULT } from "../src/lib/idaBasic/engine.ts";
import { loadBank, equivalents } from "./train-ida-basic.mjs";

const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const PASSES = arg("passes", 2);
const EVERY = arg("every", 1);

const corpus = buildCorpus();
const EQ = equivalents();
// The tuned split only, the questions whose answer is a section, asked cold (no conversation before them).
const bank = loadBank().filter((b) => b.split !== "test" && b.expect.includes("#") && !(b.turns || []).length).filter((_, i) => i % EVERY === 0);
const rows = bank.map((b) => {
  const right = new Set([b.expect, ...(b.also || [])]);
  for (const id of [...right]) for (const e of EQ.get(id) || []) right.add(e);
  const it = intentOf(b.q, []).intent;
  // A question the intent rules read as a problem is still searched as a how-to here: this fits the search, not the intent.
  return { q: resolve(b.q, [], corpus), intent: it === "troubleshoot" || it === "data" || it === "insight" ? "howto" : it, right };
});

function hitsAtOne(tune) {
  setTune(tune);
  let n = 0;
  for (const r of rows) { const top = retrieve(r.q, corpus, { intent: r.intent, limit: 1 })[0]; if (top && r.right.has(top.doc.id)) n += 1; }
  return n;
}

// --neutral: start with every rule off (multipliers 1, added weights 0) and let the fit add back what helps.
const ADDED = new Set(["semantic", "pair", "order", "objEach"]);
const tune = { ...TUNE_DEFAULT };
if (process.argv.includes("--neutral")) for (const k of Object.keys(tune)) if (k !== "label" && k !== "troubleWant" && k !== "troubleNotWant") tune[k] = ADDED.has(k) ? (k === "semantic" || k === "pair" ? 0.5 : 0) : 1;
let best = hitsAtOne(tune);
console.log(`tuned split: ${rows.length} questions; start ${best} at rank 1 (${(100 * best / rows.length).toFixed(1)}%)`);
// "order" and the additive weights move in steps; the multipliers are tried toward and away from 1 (1 = the rule is off).
const candidates = (k, v) => {
  if (ADDED.has(k)) return [...new Set([0, v * 0.5, v * 0.75, v * 1.5, v * 2, v + 0.25, v + 0.1])].filter((x) => x >= 0 && x !== v);
  return [...new Set([0.5, 0.7, 0.85, 1, 1.15, 1.3, 1.6, 2, Number((1 + (v - 1) * 0.75).toFixed(3)), Number((1 + (v - 1) * 1.25).toFixed(3))])].filter((x) => x !== v);
};
for (let pass = 1; pass <= PASSES; pass++) {
  let changed = 0;
  for (const k of Object.keys(tune)) {
    // The label rules answer a button IDA offered; no bank question is one, so they are not fitted.
    if (k === "label" || k === "troubleWant" || k === "troubleNotWant") continue;
    let bestV = tune[k];
    for (const v of candidates(k, tune[k])) {
      const n = hitsAtOne({ ...tune, [k]: v });
      if (n > best) { best = n; bestV = v; }
    }
    if (bestV !== tune[k]) { console.log(`  pass ${pass}: ${k} ${tune[k]} -> ${Number(bestV.toFixed(3))}  (${best}, ${(100 * best / rows.length).toFixed(1)}%)`); tune[k] = Number(bestV.toFixed(3)); changed += 1; }
  }
  if (!changed) break;
}
setTune(null);
console.log(`fitted: ${best} at rank 1 (${(100 * best / rows.length).toFixed(1)}%)`);
console.log(JSON.stringify(tune));
