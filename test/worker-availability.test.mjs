// D-OLIVER-WORKER-AVAILABILITY-SAVE-WRONG-VERB (17 Nov 2026): OLIVER > Team > Workers > a worker > Weekly
// availability > Save sent POST /availability/workers/:id; oliver-api serves GET and PUT there and nothing else,
// so the save failed after the worker row itself had saved. The save is a PUT (src/lib/workerAvailability.ts).
//
// Failed first on review/1117 df70b039: the page had two `api.post(\`/availability/workers/` calls.
// MUTATION: saveWorkerAvailability calling api.post -> "the save is a PUT" RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { saveWorkerAvailability, availabilityBody, availabilityPath } from "../src/lib/workerAvailability.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = "99999999-9999-4999-8999-999999999999";
const SLOTS = [{ day_of_week: 1, start_time: "08:00", end_time: "17:00" }, { day_of_week: 5, start_time: "09:00", end_time: "12:00" }];

test("the save is a PUT to /availability/workers/:id with the body oliver-api reads", async () => {
  const calls = [];
  const api = { put: async (p, b) => { calls.push(["PUT", p, b]); }, post: async (p, b) => { calls.push(["POST", p, b]); } };
  await saveWorkerAvailability(api, W, SLOTS);
  assert.deepEqual(calls, [["PUT", `/availability/workers/${W}`, { slots: [{ dayOfWeek: 1, startTime: "08:00", endTime: "17:00" }, { dayOfWeek: 5, startTime: "09:00", endTime: "12:00" }] }]]);
  assert.equal(availabilityPath(W), `/availability/workers/${W}`);
  assert.deepEqual(availabilityBody([]), { slots: [] }, "clearing the week is a save too");
});

test("the Workers page saves the week through that one function, never with a POST", () => {
  const src = readFileSync(path.join(ROOT, "src/pages/oliver/OliverWorkersPage.tsx"), "utf8");
  assert.doesNotMatch(src, /api\.post\(\s*`\/availability\/workers\//, "POST /availability/workers/:id is not a route");
  assert.equal((src.match(/saveWorkerAvailability\(api, workerIdForSync, slots\)/g) || []).length, 2, "a new worker with hours, and an edit");
});

test("oliver-api serves PUT there (when oliver-api is beside this repo)", (t) => {
  const here = path.basename(ROOT);
  const sibling = ["oliver-api", here.replace(/portal$/i, "oliver")].map((d) => path.join(ROOT, "..", d, "routes", "availability.js")).find((p) => existsSync(p));
  if (!sibling) return t.skip("oliver-api is not beside this repo");
  const api = readFileSync(sibling, "utf8");
  assert.match(api, /router\.put\("\/workers\/:id"/);
  assert.doesNotMatch(api, /router\.post\("\/workers\/:id"/);
});
