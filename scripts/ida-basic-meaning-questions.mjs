#!/usr/bin/env node
// ida-basic-meaning-questions.mjs - every bank question as IDA Basic reads it (a follow-up with its subject named),
// keyed by meaningKey, for LUMEN's scripts/ida-basic-meaning-near.js. That script writes the model's nearest sections
// for each to test/fixtures/ida-basic-meaning-near.json, so test/ida-basic-meaning.test.mjs grades the bank WITH the
// meaning model and no LUMEN running. Prints a count only, never a question.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-meaning-questions.mjs <out.json>
import { writeFileSync } from "node:fs";
import { loadBank } from "./train-ida-basic.mjs";
import { semanticBody } from "../src/lib/idaBasic/semanticClient.ts";
import { meaningKey } from "../src/lib/idaBasic/serverCorpus.ts";

const out = process.argv[2];
if (!out) { console.error("usage: ... scripts/ida-basic-meaning-questions.mjs <out.json>"); process.exit(1); }
const bank = loadBank();
const questions = bank.map((b) => ({ key: meaningKey(b.q, b.turns || []), asked: semanticBody(b.q, b.turns || [])?.q || b.q }));
writeFileSync(out, JSON.stringify({ questions }));
console.log(`wrote ${questions.length} questions`);
