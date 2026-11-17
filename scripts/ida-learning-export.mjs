#!/usr/bin/env node
// ida-learning-export.mjs - what the IDA Learning night job reads (PLAN_IDA_LEARNING_OPEN_MODELS_BUILD
// 2026-11-17, approved by Brandon 17 Nov 2026). Reads only; changes nothing under src/.
//
// Writes three files to --out (default <temp>/ida-learning-export, outside the repository):
//   howto-sections.json    every How To section IDA Basic answers from (lib/idaBasic/corpus.ts buildCorpus,
//                          from src/help/howto/*.ts): id, topic, heading, path, steps, text, asks. IDA's own
//                          documents: no business, no person.
//   ida-known-words.txt    every word IDA Basic knows (the same set lib/idaBasic/misses.ts anonymize keeps).
//                          LUMEN's log scrub keeps these beside the public dictionary list.
//   ida-basic-grader.mjs   scripts/ida-learning-grader-entry.mjs bundled with the answer path, one file,
//                          run by the job with plain node (no TypeScript, no node_modules).
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-learning-export.mjs [--out dir] [--selfcheck]
//   --selfcheck  also runs the bundle on every plain How To question in the bank and fails (exit 1) when its
//                verdict differs from scripts/ida-basic-eval.mjs grade() on any of them.
// The upload to the storage account's "inputs" container is a separate az step (the plan's build log).
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import os from "node:os";
import { buildCorpus } from "../src/lib/idaBasic/corpus.ts";
import { conceptWords, STOP, LEMMAS } from "../src/lib/idaBasic/text.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : dflt; };
const OUT = path.resolve(arg("--out", path.join(os.tmpdir(), "ida-learning-export")));

const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return null; } };

/** The sections, as plain data. */
export function sectionsExport() {
  const corpus = buildCorpus();
  return corpus.docs.filter((d) => d.source === "howto" && d.audience === "customer").map((d) => ({
    id: d.id, topicId: d.topicId, topicTitle: d.topicTitle, heading: d.heading, label: d.label, kind: d.kind,
    path: d.path, steps: d.steps, text: d.text, asks: d.asks, area: d.area, overview: d.overview, software: d.software,
  }));
}

/** Every word IDA Basic knows: the corpus and vocabulary, the concept words, stop words and lemmas. */
export function knownWords() {
  const all = new Set([...buildCorpus().known, ...conceptWords(), ...STOP, ...Object.keys(LEMMAS), ...Object.values(LEMMAS)]);
  return [...all].map((w) => String(w).toLowerCase().trim()).filter((w) => /^[a-z0-9][a-z0-9'-]*$/.test(w)).sort();
}

async function bundleGrader(outFile) {
  const require = createRequire(import.meta.url);
  const esbuild = require("esbuild");
  await esbuild.build({
    entryPoints: [path.join(ROOT, "scripts", "ida-learning-grader-entry.mjs")],
    bundle: true, platform: "node", format: "esm", target: "node20", outfile: outFile, logLevel: "warning",
    loader: { ".json": "json" }, legalComments: "none",
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  mkdirSync(OUT, { recursive: true });
  const sections = sectionsExport();
  const meta = {
    what: "IDA's own How To sections (Portal src/help/howto/*.ts through lib/idaBasic/corpus.ts). No business, no person.",
    branch: git("rev-parse", "--abbrev-ref", "HEAD"), commit: git("rev-parse", "HEAD"),
    exportedAt: new Date().toISOString(), sections: sections.length,
    topics: new Set(sections.map((s) => s.topicId)).size,
  };
  writeFileSync(path.join(OUT, "howto-sections.json"), JSON.stringify({ meta, sections }));
  const words = knownWords();
  writeFileSync(path.join(OUT, "ida-known-words.txt"), `${words.join("\n")}\n`);
  const graderFile = path.join(OUT, "ida-basic-grader.mjs");
  await bundleGrader(graderFile);
  console.log(`wrote ${meta.sections} sections from ${meta.topics} How Tos, ${words.length} known words, and the grader (${(readFileSync(graderFile).length / 1024).toFixed(0)} KB) to ${OUT}`);

  if (process.argv.includes("--selfcheck")) {
    const { grade } = await import("./ida-basic-eval.mjs");
    const { loadBank } = await import("./train-ida-basic.mjs");
    const bank = loadBank().filter((b) => String(b.expect).includes("#") && !(b.turns && b.turns.length) && b.intent !== "whereis" && !b.step && !b.ticket);
    const out = JSON.parse(execFileSync(process.execPath, [graderFile], { input: JSON.stringify(bank), encoding: "utf8", maxBuffer: 1 << 28 }));
    let differ = 0;
    bank.forEach((b, i) => { const want = grade(b); if (want.ok !== out[i].ok || want.got !== out[i].got) { differ++; console.error(`DIFFERS: "${b.q}" eval=${want.got} bundle=${out[i].got}`); } });
    const right = out.filter((r) => r.ok).length;
    console.log(`selfcheck: ${bank.length} How To questions from the bank, bundle right on ${right} (${(100 * right / bank.length).toFixed(1)}%), ${differ} differ from ida-basic-eval`);
    if (differ || !bank.length) process.exit(1);
  }
}
