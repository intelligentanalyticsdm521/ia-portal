// D-IDA-NEEDS-YOU-STALE-AFTER-SEND (found clicking "IDA works in a client business", Request 1, 19 Nov 2026, on
// :5193 as the consultant): Ask IDA said "Sent to Dana for approval", then Ask IDA > Needs you said "Nothing is
// waiting for your OK right now", because the list had been read when the bubble opened and is only read again
// once that read is a minute old. Pressing Needs you now always reads it again; opening the bubble keeps the
// one-minute rule.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

test("the bubble's Needs you button reads the list again, whatever its age", () => {
  const panel = read("components", "argus", "AskArgusPanel.tsx");
  assert.match(panel, /onClick=\{\(\) => \{ setList\(s\.key\); setListHidden\(false\); if \(s\.key === "needs"\) needs\.refresh\(0\); \}\}/);
});

test("refresh takes the age it accepts; with none it is the one-minute rule", () => {
  const hook = read("hooks", "useIdaNeedsYou.ts");
  assert.match(hook, /refresh: \(maxAgeMs\?: number\) => void;/);
  assert.match(hook, /const refresh = useCallback\(\(maxAgeMs: number = NEEDS_FRESH_MS\) => \{ if \(ready\) void store\.load\(readers, maxAgeMs\); \}, \[ready, store, readers\]\);/);
});

test("a read of age 0 reads again; the store's rule itself", async () => {
  const { needsStoreFor } = await import("../src/lib/idaNeedsYou.ts");
  const store = needsStoreFor("needs-you-reads-again-test");
  let reads = 0;
  const readers = { waiting: async () => { reads++; return []; }, agents: async () => ({ rows: [], failures: [] }), flows: null, chatWorkflows: async () => [], chats: () => [] };
  await store.load(readers, Number.POSITIVE_INFINITY);
  await store.load(readers, 60_000);
  assert.equal(reads, 1, "a fresh list is not read again by the one-minute rule");
  await store.load(readers, 0);
  assert.equal(reads, 2, "the press reads it again");
});
