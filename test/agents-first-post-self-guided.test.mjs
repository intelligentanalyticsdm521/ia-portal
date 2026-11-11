// Brandon 1 Nov 2026: the agent walkthrough includes "write your first post".
// The Self Guided of the chat page's step walks New chat -> type -> Send on hooks the
// page really has, and never sends for the owner. 11 Nov 2026: the chat page is Ask
// IDA's full page, so the step is Ask IDA's (journeys/askIdaJourney.ts askida.page).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = readFileSync(new URL("../src/journeys/askIdaJourney.ts", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/pages/argus/AskArgusPage.tsx", import.meta.url), "utf8");

test("the chat page carries the three hooks the steps use", () => {
  for (const h of ["argus-new-chat", "argus-message", "argus-send"]) assert.match(page, new RegExp(`data-tour="${h}"`), h);
});

test("Ask IDA's full page has a Write your first post Self Guided: New chat, type, Send, then read", () => {
  const i = pages.indexOf('id: "askida.page"');
  const block = pages.slice(i, pages.indexOf('id: "askida.projects"', i));
  const d = block.indexOf("doIt: [");
  assert.ok(i > 0 && d > 0, "has doIt");
  const doIt = block.slice(d);
  assert.match(doIt, /Write your first post/);
  const order = ["argus-new-chat", "argus-message", "argus-send"].map((h) => doIt.indexOf(h));
  assert.ok(order.every((x) => x > 0) && order[0] < order[1] && order[1] < order[2], "in order");
  assert.match(doIt, /advance: "input"/);
});
