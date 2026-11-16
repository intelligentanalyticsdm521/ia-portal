// test/ask-argus-help-safety.test.mjs - nothing from the knowledge base or the
// platform's insides ships in the help index (src/help/helpIndex.json).
//
// The index is product facts in plain words. Never a business's name (the dev
// database's businesses, test/fixtures/help-banned-names.json, and the client
// list test/client-names.mjs), an email address, a dollar figure, an internal
// address, a key vault or secret's name or shape, "tenant", a person, a defect
// or a decision, a model or data vendor's name, "stage" for lifecycle status,
// or British spelling (scripts/help-safety.mjs UNSAFE).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { unsafeHits, stringsIn, CODE_FIELDS, UNSAFE } from "../scripts/help-safety.mjs";
import { CLIENT_NAMES } from "./client-names.mjs";
import { forgeSoftwareNames } from "../scripts/gen-help-index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const INDEX_TEXT = read("src/help/helpIndex.json");
const INDEX = JSON.parse(INDEX_TEXT);
const BANNED = JSON.parse(read("test/fixtures/help-banned-names.json"));
// A FORGE software's own name (HESTIA) is a product in the menu, not a client (gen-help-index.mjs bannedNames;
// 16 Nov 2026, HESTIA on the pricing page).
const PRODUCTS = new Set(forgeSoftwareNames().map((n) => n.toLowerCase()));
const NAMES = [...new Set([...BANNED.dev, ...BANNED.clients, ...CLIENT_NAMES])].filter((n) => !PRODUCTS.has(n.toLowerCase()));
test("only the FORGE software names are let through, and every other client name is still banned", () => {
  assert.deepEqual([...PRODUCTS], ["hestia"]);
  assert.ok(NAMES.includes("MS Moments") && !NAMES.some((n) => n.toLowerCase() === "hestia"));
});

test("the index names no business, person, address, secret, price, defect or vendor (every string scanned)", () => {
  const hits = [];
  for (const [where, s] of stringsIn(INDEX)) {
    for (const h of unsafeHits(s, NAMES, { code: CODE_FIELDS.test(where) })) hits.push(`${where}: ${h.why} ("${h.match}")`);
  }
  assert.deepEqual(hits, []);
});

test("the raw file holds no email address, key vault name or web address either", () => {
  assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/.test(INDEX_TEXT));
  assert.ok(!/\bkv-[a-z0-9]/i.test(INDEX_TEXT));
  assert.ok(!/https?:\/\//.test(INDEX_TEXT));
  assert.ok(!/tenant/i.test(JSON.stringify(INDEX.entries)), "no entry says tenant (the excluded list may name the route that does)");
});

test("the guard catches what it should (mutation: each rule fires on a planted string)", () => {
  const planted = {
    "an internal word (tenant)": "Pick the tenant first.",
    "an email address": "Write to owner@example.com.",
    "a dollar figure": "It costs $49 a month.",
    "a web address": "Open https://portal.example.com now.",
    "a key vault or secret name": "Read kv-iadm-prod for it.",
    "a person's name": "Brandon set this up.",
    "an AI model or data vendor's name": "Claude writes the draft.",
    "a defect or internal note": "This is a known defect.",
    "lifecycle wording (say lifecycle status, never stage)": "Set the lifecycle stage.",
    "British spelling": "Pick your colours.",
  };
  for (const u of UNSAFE.filter((x) => x.why in planted)) assert.ok(unsafeHits(planted[u.why]).some((h) => h.why === u.why), u.why);
  assert.ok(unsafeHits("Summit Lawn & Landscape uses it.", NAMES).some((h) => h.why === "a business's name"));
  assert.ok(unsafeHits("Rolling In It uses it.", NAMES).length > 0);
});

test("the generator refuses unsafe hand-kept words (it throws, it never ships them)", () => {
  const gen = read("scripts/gen-help-index.mjs");
  assert.match(gen, /function requireSafe\(where, text\) \{\n  const hits = unsafeHits\(text, NAMES\);\n  if \(hits\.length\) throw new Error/);
  assert.match(gen, /for \(const \[k, t\] of Object\.entries\(\{ \.\.\.terms\.PAGE_TERMS, \.\.\.terms\.FEATURE_TERMS \}\)\)/);
});
