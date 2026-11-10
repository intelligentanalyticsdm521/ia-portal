#!/usr/bin/env node
// scripts/howto-video/check-tours.mjs - re-record when a screen changes (HH4,
// SCOPE_HOWTO_VIDEO_MAKER_2026-11-10 s4.6). Compares every Help topic's Tour
// fingerprint now with the one its stored video was made from (howto/index.json in
// the store), and lists what must be re-recorded and what must come off the Help page.
//
//   node scripts/howto-video/check-tours.mjs --store <dir>                 list only (exit 1 when anything is stale)
//   node scripts/howto-video/check-tours.mjs --store <dir> --record --base-url <portal> --storage <state.json> --out <dir>
//                                                                           re-record only the stale topics
//
// Store: Azure Blob when HOWTO_VIDEO_CONTAINER_URL + HOWTO_VIDEO_SAS are set, else the folder.
// When it runs (nightly or on a release that changes a Tour) is Brandon's question 3; this
// script is the same either way.

import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tourHash, staleTopics } from "./lib.mjs";
import { storeFromEnv, readIndex } from "./store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
}

function allTours() {
  const out = execFileSync(process.execPath, ["--import", "./scripts/test-ts-loader.mjs", "scripts/howto-video/export-tour.mjs", "--all"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return JSON.parse(out);
}

async function main() {
  const storeDir = arg("store");
  if (!storeDir || storeDir === true) throw new Error("Pass --store <dir> (the folder store; Blob when its settings are set).");
  const store = storeFromEnv(process.env, String(storeDir));
  const tours = allTours();
  const index = await readIndex(store);
  const result = staleTopics(tours.map((t) => ({ topicId: t.topicId, tourHash: tourHash(t.steps) })), index);
  console.log(JSON.stringify({ store: { kind: store.kind, where: store.where }, topicsWithTour: tours.length, ...result }, null, 2));

  if (arg("record")) {
    const baseUrl = typeof arg("base-url") === "string" ? arg("base-url") : null;
    if (!baseUrl) throw new Error("Re-recording records the real app: pass --base-url <a running Portal> and --storage <signed-in state>.");
    const { recordTopic } = await import("./record-tour.mjs");
    const outRoot = path.resolve(String(arg("out", path.join(ROOT, "howto-video-out"))));
    const storage = typeof arg("storage") === "string" ? arg("storage") : null;
    const byId = new Map(tours.map((t) => [t.topicId, t]));
    const failed = [];
    for (const r of result.toRecord) {
      try {
        await recordTopic({ topic: r.topicId, tour: byId.get(r.topicId), outDir: path.join(outRoot, r.topicId), baseUrl, storage, store, log: () => {} });
        console.log(`re-recorded ${r.topicId} (${r.reason})`);
      } catch (e) {
        // One topic's failure never stops the others; it stays stale and is listed.
        failed.push({ topicId: r.topicId, error: e.message });
      }
    }
    if (failed.length) { console.error(JSON.stringify({ failed }, null, 2)); process.exit(2); }
    return;
  }
  if (result.toRecord.length || result.gone.length) process.exit(1);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
