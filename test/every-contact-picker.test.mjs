// D-QUOTE-PICKER-FIRST-50-CUSTOMERS (money loop walk, Summit Lawn & Landscape, 20 Nov 2026).
//
// New quote's Customer list read GET /contacts once: the first 50 customers by
// last name. Summit has 96, so a customer added a minute earlier (Dana
// Whitfield) could not be quoted. New job and New subscription had the same
// one-page read. The pickers now read every page (lib/oliver/everyContact.ts).
//
// MUTATION CHECK: everyContact stopping after page 1 -> "every page" RED;
// QuoteCreateForm back to get("/contacts") -> "the pickers" RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { everyContact, CONTACT_PAGE } from "../src/lib/oliver/everyContact.ts";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("every page of customers, not the first 50", async () => {
  const people = Array.from({ length: 230 }, (_, i) => ({ contact_id: `c${i}` }));
  const asked = [];
  const get = async (path) => {
    asked.push(path);
    const u = new URL(path, "http://x");
    const per = Number(u.searchParams.get("per_page") || 50);
    const page = Number(u.searchParams.get("page") || 1);
    return people.slice((page - 1) * per, page * per);
  };
  const all = await everyContact(get);
  assert.equal(all.length, 230);
  assert.equal(asked.length, 3);
  assert.ok(asked.every((p) => p.includes(`per_page=${CONTACT_PAGE}`)));
});

test("a business with exactly one full page asks once more and stops", async () => {
  const people = Array.from({ length: CONTACT_PAGE }, (_, i) => ({ contact_id: `c${i}` }));
  let n = 0;
  const all = await everyContact(async () => (++n === 1 ? people : []));
  assert.equal(all.length, CONTACT_PAGE);
  assert.equal(n, 2);
});

test("the pickers read every customer", () => {
  for (const f of ["pages/oliver/QuoteCreateForm.tsx", "pages/oliver/JobCreateForm.tsx", "pages/oliver/OliverRecurringPage.tsx"]) {
    const s = src(f);
    assert.ok(!/get<[^>]*>\(\s*"\/contacts"\s*\)/.test(s), `${f} still reads one page of /contacts`);
    assert.ok(/everyContact(<[^>]*>)?\(/.test(s), `${f} does not use everyContact`);
  }
});
