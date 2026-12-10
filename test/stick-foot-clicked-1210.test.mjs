// test/stick-foot-clicked-1210.test.mjs - two defects found by clicking the save bars on DEV (10 Dec 2026, 1366 and 390).
//
// D-STICK-FOOT-NEVER-STUCK: SPARK > Customer lifecycle. .spark-page has overflow: hidden (for its rounded corners), which
// made the card the sticky bar's scroll container, a box that never scrolls, so the Save bar sat at the very end of a long
// page instead of on the foot of the screen. overflow: clip cuts the corners the same way and is not a scroll container.
//
// D-STICK-FOOT-WEBHOOK-DRAWER: ARGUS Settings > Connections > Webhooks > New webhook. The drawer is fixed full height, so
// Ask IDA's bubble sat over the right end of its Create webhook / Cancel bar. The drawer is now a sheet (the bubble steps
// aside, as for every sheet), and the bar's <main> offsets are zero inside it (its scroller is the drawer, not <main>).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const CSS = read("src/styles/index.css");
const HOOKS = read("src/pages/spark/SparkWebhooksPage.tsx");
const LIFECYCLE = read("src/pages/spark/SparkCustomerLifecyclePage.tsx");

test("F1 a SPARK card that holds a sticky bar clips instead of hiding, so the bar sticks to the screen's foot", () => {
  assert.match(CSS, /\.spark-page \{[\s\S]*?overflow: hidden;/, "the card still rounds its corners");
  assert.match(CSS, /\.spark-page:has\(\.iadm-stick-foot\) \{ overflow: clip; \}/);
  assert.match(LIFECYCLE, /className="iadm-stick-foot /);
});

test("F2 the webhook drawer is a sheet: Ask IDA steps aside while it is open", () => {
  assert.match(CSS, /body:has\(\[data-sheet\]\) \[data-ask-argus-bubble\] \{ display: none; \}/);
  assert.match(HOOKS, /<div className="fixed inset-0 z-50 flex justify-end bg-black\/30" data-sheet="drawer"/);
});

test("F3 inside the drawer the bar's <main> offsets are zero, so it sits on the drawer's own foot", () => {
  assert.match(HOOKS, /max-w-md overflow-y-auto bg-white shadow-xl" style=\{\{ \["--iadm-main-pad" as string\]: "0px", \["--iadm-tabbar-h" as string\]: "0px" \}\}/);
  const drawer = HOOKS.slice(HOOKS.indexOf('data-sheet="drawer"'));
  assert.match(drawer, /className="iadm-stick-foot /, "the drawer's Create webhook bar is the sticky one");
});
