// test/sales-into-plans-help.test.mjs - Brandon, 3 Nov 2026: the SPARK Sales add-on is
// retired and its features are in SPARK Pro, SPARK Business, OLIVER Pro (smart pricing)
// and any Pro plan (Property Maps). No How To, Tour, Self Guided step or help term may
// name the add-on again. SPARK Leads keeps its own Essentials, Growth and Authority.
import { test } from "node:test";
import assert from "node:assert/strict";

import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { PAGE_TERMS, FEATURE_TERMS, CONTROLS, EXTRA_PAGES, ROUTER_PAGES } from "../src/help/helpTerms.ts";

const RETIRED = /SPARK Sales|Sales add-on|Sales Essentials|Sales Growth|Sales Authority|Sales \+ Leads/i;

/** Every string inside a value, with where it came from. */
function strings(value, where, out = []) {
  if (typeof value === "string") out.push([where, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${where}[${i}]`, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) strings(v, `${where}.${k}`, out);
  return out;
}

function retiredHits(pairs) {
  return pairs
    .filter(([where, s]) => !/\.keywords\[|\.asks\[|\.synonyms\[/.test(where)) // what a person may type stays findable
    .filter(([, s]) => RETIRED.test(s))
    .map(([where, s]) => `${where}: ${s.slice(0, 90)}`);
}

test("no How To names the retired SPARK Sales add-on", () => {
  assert.deepEqual(retiredHits(HELP_TOPICS.flatMap((t) => strings(t, `howto ${t.id}`))), []);
});

test("no Tour or Self Guided step names the retired SPARK Sales add-on", () => {
  assert.deepEqual(retiredHits(ALL_JOURNEYS.flatMap((j) => strings(j.steps, `journey ${j.id || j.product}`))), []);
});

test("no help term names the retired SPARK Sales add-on", () => {
  const all = [
    ...strings(PAGE_TERMS, "PAGE_TERMS"), ...strings(FEATURE_TERMS, "FEATURE_TERMS"), ...strings(CONTROLS, "CONTROLS"),
    ...strings(EXTRA_PAGES, "EXTRA_PAGES"), ...strings(ROUTER_PAGES, "ROUTER_PAGES"),
  ];
  assert.deepEqual(retiredHits(all), []);
});

test("the guard catches the old words and lets SPARK Leads tiers through", () => {
  assert.equal(retiredHits([["x.body", "With SPARK Sales Authority, round robin"]]).length, 1);
  assert.equal(retiredHits([["x.body", "Buy the Sales add-on"]]).length, 1);
  assert.equal(retiredHits([["x.body", "SPARK Leads Essentials, Growth and Authority"]]).length, 0);
  assert.equal(retiredHits([["x.keywords[0]", "sales add-on"]]).length, 0, "a search word may still be the old name");
});

test("the Sales tutorials name the plans that unlock each part", () => {
  const t = HELP_TOPICS.find((x) => x.id === "sales-addon");
  const words = strings(t, "t").map(([, s]) => s).join(" ");
  for (const w of ["SPARK Pro", "SPARK Business", "OLIVER Pro", "Property Maps", "Property Maps (SPARK Pro)"]) assert.ok(words.includes(w), w);
  assert.ok(!words.includes("any Pro plan"), "Property Maps is SPARK Pro since 6 Nov 2026");
  assert.equal(t.updated, "2026-11-11");
  // 25 Nov 2026 (docs/page-by-page-1207): pipeline-deals gained the Proposals page section, so its date follows.
  assert.equal(HELP_TOPICS.find((x) => x.id === "pipeline-deals").updated, "2026-11-25");
});
