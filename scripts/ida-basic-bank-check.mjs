#!/usr/bin/env node
// ida-basic-bank-check.mjs - checks the question bank written FROM THE CODE (test/fixtures/ida-basic-bank/*.json,
// D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER, Brandon 17 Nov 2026): every question's expected answer is a real place.
//
//   expect   a How To section id ("set-up-lead-gen#1-create-your-cold-email-sender": it must exist in the How To
//            corpus, lib/idaBasic/corpus.ts), "trouble:<area>" (an area in lib/idaBasic/areas.ts), "channel" (the
//            connect answer with live state), "data:<intent>", "choose" or "ticket"
//   also     other answers that are as right as `expect` (one job on two pages, or words two writers read two ways)
//   intent   howto | whereis | troubleshoot | account | data | followup
//   split    "test" for the held-out third (never tuned against), else "train"; set by --stamp from the question's
//            own words (a hash), so it never moves when the bank grows
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-bank-check.mjs [file.json ...] [--stamp]
// Exits 1 on a problem. Never calls the answer engine: the bank is written from the screens, not from its answers.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { AREAS } from "../src/lib/idaBasic/areas.ts";
import { BANK_DIR, EQUIVALENTS_PATH, splitOf } from "./train-ida-basic.mjs";

const INTENTS = new Set(["howto", "whereis", "troubleshoot", "account", "data", "followup"]);
const key = (q) => String(q || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function bankFiles() {
  return readdirSync(BANK_DIR).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(BANK_DIR, f));
}

export function problemsIn(files = bankFiles(), stamping = false) {
  const corpus = buildCorpus();
  const problems = [];
  const seen = new Map();
  const counts = [];
  for (const file of files) {
    const name = path.basename(file);
    let doc;
    try { doc = JSON.parse(readFileSync(file, "utf8")); } catch (e) { problems.push(`${name}: not JSON (${e.message})`); continue; }
    const qs = Array.isArray(doc.questions) ? doc.questions : [];
    if (!qs.length) problems.push(`${name}: no questions`);
    let test = 0;
    for (const [i, q] of qs.entries()) {
      const at = `${name}[${i}] "${q.q}"`;
      if (!q.q || typeof q.q !== "string" || q.q.trim().length < 6) { problems.push(`${at}: no question`); continue; }
      if (!INTENTS.has(q.intent)) problems.push(`${at}: intent "${q.intent}"`);
      const real = (e) => (e.includes("#") ? corpus.byId.has(e)
        : e.startsWith("trouble:") ? !!AREAS[e.slice(8)]
          : e === "channel" || e === "choose" || e === "ticket" || /^data:[a-z_]+$/.test(e));
      const e = String(q.expect || "");
      if (!real(e)) problems.push(`${at}: expect "${e}" is not a How To section, an area or an answer kind`);
      // also: other answers that are as right (two writers read the same words two ways, or one job has two pages).
      for (const a of q.also || []) if (!real(String(a))) problems.push(`${at}: also "${a}" is not a How To section, an area or an answer kind`);
      const k = key(q.q);
      if (seen.has(k)) problems.push(`${at}: asked twice (also ${seen.get(k)})`); else seen.set(k, name);
      if (!stamping && q.split !== splitOf(q.q)) problems.push(`${at}: split "${q.split}" is not the one its words give (${splitOf(q.q)}): run this script with --stamp`);
      if (splitOf(q.q) === "test") test += 1;
    }
    counts.push(`${name}: ${qs.length} questions (${test} held out)`);
  }
  // The sections that give the same answer (test/fixtures/ida-basic-equivalents.json) must all be real.
  try {
    const eq = JSON.parse(readFileSync(EQUIVALENTS_PATH, "utf8"));
    for (const g of eq.groups || []) for (const id of g) if (!corpus.byId.has(id)) problems.push(`ida-basic-equivalents.json: "${id}" is not a How To section`);
  } catch (e) { problems.push(`ida-basic-equivalents.json: ${e.message}`); }
  return { problems, counts, total: seen.size };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const files = args.length ? args.map((a) => path.resolve(a)) : bankFiles();
  if (process.argv.includes("--stamp")) {
    for (const file of files) {
      const doc = JSON.parse(readFileSync(file, "utf8"));
      for (const q of doc.questions) q.split = splitOf(q.q);
      const lines = doc.questions.map((q) => `    ${JSON.stringify(q)}`).join(",\n");
      writeFileSync(file, `{\n  "about": ${JSON.stringify(doc.about || "")},\n  "questions": [\n${lines}\n  ]\n}\n`);
    }
  }
  const r = problemsIn(files);
  for (const c of r.counts) console.log(c);
  console.log(`total ${r.total} questions; ${r.problems.length} problems`);
  for (const p of r.problems) console.log(`PROBLEM ${p}`);
  process.exit(r.problems.length ? 1 : 0);
}
