#!/usr/bin/env node
// train-ida-basic.mjs - trains IDA Basic's intent classifier (multinomial naive Bayes,
// src/lib/idaBasic/classifier.ts) from the question bank's TRAINING split and writes
// src/lib/idaBasic/intentModel.json. Every fifth question (split "test") is held out,
// so the checker's held-out accuracy is honest (test/ida-basic-checker.test.mjs).
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/train-ida-basic.mjs
//       (--check only compares, and exits 1 when the committed model is stale)
// No outside service: everything here runs in this process.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { train } from "../src/lib/idaBasic/classifier.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BANK_PATH = path.join(ROOT, "test", "fixtures", "ida-basic-questions.json");
export const MODEL_PATH = path.join(ROOT, "src", "lib", "idaBasic", "intentModel.json");

/** The bank written FROM THE CODE, one file per part of the platform (17 Nov 2026, D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER). */
export const BANK_DIR = path.join(ROOT, "test", "fixtures", "ida-basic-bank");

/** How To sections that give the same answer to the same question (set from the documents, before tuning). */
export const EQUIVALENTS_PATH = path.join(ROOT, "test", "fixtures", "ida-basic-equivalents.json");

/** Section id -> the ids that are as right as it (its group, itself included). */
export function equivalents() {
  const out = new Map();
  if (!existsSync(EQUIVALENTS_PATH)) return out;
  for (const g of JSON.parse(readFileSync(EQUIVALENTS_PATH, "utf8")).groups || []) for (const id of g) out.set(id, g);
  return out;
}

/**
 * The split of a question in the code-written bank: a third is held out ("test"), chosen by the question's
 * own words (FNV-1a), so it is set before anything is tuned and never moves when the bank grows.
 */
export function splitOf(q) {
  const s = String(q || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % 3 === 0 ? "test" : "train";
}

/** The first bank (16 Nov 2026, hand-tuned): every fifth one is held out. */
export function loadFirstBank() {
  const bank = JSON.parse(readFileSync(BANK_PATH, "utf8"));
  return bank.questions.map((q, i) => ({ ...q, split: i % 5 === 4 ? "test" : "train", bank: "first" }));
}

/** The code-written bank: each question graded on its exact section (`strict`), split by its words. */
export function loadCodeBank() {
  if (!existsSync(BANK_DIR)) return [];
  const out = [];
  for (const f of readdirSync(BANK_DIR).filter((x) => x.endsWith(".json")).sort()) {
    const doc = JSON.parse(readFileSync(path.join(BANK_DIR, f), "utf8"));
    for (const q of doc.questions || []) out.push({ ...q, split: splitOf(q.q), bank: f.replace(/\.json$/, ""), strict: true });
  }
  return out;
}

/** Both banks with each question's split. */
export function loadBank() {
  return [...loadFirstBank(), ...loadCodeBank()];
}

export function trainedModel() {
  return train(loadBank().filter((q) => q.split === "train").map((q) => ({ q: q.q, intent: q.intent })));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const json = `${JSON.stringify(trainedModel())}\n`;
  if (process.argv.includes("--check")) {
    const now = readFileSync(MODEL_PATH, "utf8");
    if (now !== json) { console.error("intentModel.json is stale: run scripts/train-ida-basic.mjs"); process.exit(1); }
    console.log("intentModel.json is current");
  } else {
    writeFileSync(MODEL_PATH, json);
    console.log(`wrote ${path.relative(ROOT, MODEL_PATH)} (${json.length} bytes)`);
  }
}
