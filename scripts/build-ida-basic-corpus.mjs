#!/usr/bin/env node
// build-ida-basic-corpus.mjs - writes the How To sections LUMEN's meaning model embeds (src/lib/idaBasic/serverCorpus.ts)
// to <outDir>/ida-basic-corpus.json, for LUMEN's scripts/ida-basic-meaning-build.js (which turns them into the numbers
// LUMEN keeps, data/ida-basic/meaning/vectors.bin). Re-run both whenever the How Tos change. Nothing is fetched or sent.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/build-ida-basic-corpus.mjs [outDir=dist] [--print]
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serverCorpus } from "../src/lib/idaBasic/serverCorpus.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function corpusJson() {
  return `${JSON.stringify(serverCorpus())}\n`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const json = corpusJson();
  if (process.argv.includes("--print")) { process.stdout.write(json); process.exit(0); }
  const outDir = path.resolve(ROOT, process.argv.slice(2).find((a) => !a.startsWith("--")) || "dist");
  mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, "ida-basic-corpus.json");
  writeFileSync(file, json);
  const c = JSON.parse(json);
  console.log(`wrote ${file}: ${c.sections.length} How To sections, ${c.sections.reduce((n, s) => n + s.asks.length, 0)} asks, version ${c.version} (${json.length} bytes)`);
}
