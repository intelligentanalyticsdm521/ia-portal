// Command Center load (15 Nov 2026): LUMEN /walkthrough/tasks and /leadgen/access were each
// asked twice at the same moment by two parts of one screen. lib/sharedGet.ts makes the second
// identical GET join the first while it is in flight; sparkApi routes every GET through it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sharedGet, sharedGetInflight } from "../src/lib/sharedGet.ts";

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

test("two identical GETs in flight at once make ONE network read and both get the answer", async () => {
  let reads = 0;
  const d = deferred();
  const read = () => { reads += 1; return d.promise; };
  const a = sharedGet("k1", read);
  const b = sharedGet("k1", read);
  assert.equal(reads, 1);
  d.resolve({ ok: true, status: 200, text: '{"data":[1]}' });
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ra.text, '{"data":[1]}');
  assert.equal(rb.text, '{"data":[1]}');
});

test("a different key (another business, another URL) is its own read", async () => {
  let reads = 0;
  const read = () => { reads += 1; return Promise.resolve({ ok: true, status: 200, text: "{}" }); };
  await Promise.all([sharedGet("tenant-A", read), sharedGet("tenant-B", read)]);
  assert.equal(reads, 2);
});

test("nothing is kept once the answer arrives: the next ask is a fresh read", async () => {
  let reads = 0;
  const read = () => { reads += 1; return Promise.resolve({ ok: true, status: 200, text: "{}" }); };
  await sharedGet("k2", read);
  assert.equal(sharedGetInflight(), 0);
  await sharedGet("k2", read);
  assert.equal(reads, 2);
});

test("a failed read is shared while in flight, then forgotten (a retry asks again)", async () => {
  let reads = 0;
  const read = () => { reads += 1; return Promise.reject(new Error("network")); };
  const a = sharedGet("k3", read);
  const b = sharedGet("k3", read);
  await assert.rejects(a, /network/);
  await assert.rejects(b, /network/);
  assert.equal(reads, 1);
  await assert.rejects(sharedGet("k3", read), /network/);
  assert.equal(reads, 2);
});

test("sparkApi: GETs go through sharedGet keyed by URL + headers; writes never do; each caller parses its own copy", () => {
  const src = readFileSync(new URL("../src/lib/sparkApi.ts", import.meta.url), "utf8");
  assert.match(src, /method === "GET"\s*\?\s*await sharedGet\(`\$\{url\}\\n\$\{JSON\.stringify\(headers\)\}`, read\)\s*:\s*await read\(\)/);
  // the parsed object is never shared: readSparkResponse parses the shared TEXT per caller
  assert.match(src, /const json = JSON\.parse\(res\.text\);/);
  assert.doesNotMatch(src, /await res\.json\(\)/);
});
