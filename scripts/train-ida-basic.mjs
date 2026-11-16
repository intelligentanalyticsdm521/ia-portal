#!/usr/bin/env node
// train-ida-basic.mjs - trains IDA Basic's intent classifier (multinomial naive Bayes,
// src/lib/idaBasic/classifier.ts) from the question bank's TRAINING split and writes
// src/lib/idaBasic/intentModel.json. Every fifth question (split "test") is held out,
// so the checker's held-out accuracy is honest (test/ida-basic-checker.test.mjs).
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/train-ida-basic.mjs
//       (--check only compares, and exits 1 when the committed model is stale)
// No outside service: everything here runs in this process.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { train } from "../src/lib/idaBasic/classifier.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BANK_PATH = path.join(ROOT, "test", "fixtures", "ida-basic-questions.json");
export const MODEL_PATH = path.join(ROOT, "src", "lib", "idaBasic", "intentModel.json");

/** The bank with each question's split: every fifth one is held out. */
export function loadBank() {
  const bank = JSON.parse(readFileSync(BANK_PATH, "utf8"));
  return bank.questions.map((q, i) => ({ ...q, split: i % 5 === 4 ? "test" : "train" }));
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
