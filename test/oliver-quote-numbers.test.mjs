// Quotes & Proposals: a quote by the business's own number, and every quote (video series batch 2, 13 Nov 2026).
//
// A quote's number on the list was String(q.id).slice(0, 8): "DA7A97BE".
// oliver-api now stores the business's quote number (migration 303) and GET
// /quotes answers it as quoteNumber. The page also read only the API's first
// 25 quotes.
//
// MUTATION CHECK (13 Nov 2026): quoteNumberOf back to the id slice -> "the
// business's own number" RED; loadAllQuotes stopping after page 1 -> "every
// quote" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { quoteNumberOf, loadAllQuotes } from "../src/lib/quoteNumber.ts";

const page = readFileSync(new URL("../src/pages/oliver/OliverQuotesProposalsPage.tsx", import.meta.url), "utf8");

test("the business's own number, never an id fragment", () => {
  assert.equal(quoteNumberOf({ id: "da7a97be-1111-2222-3333-444455556666", quoteNumber: "QTE-00012" }), "QTE-00012");
  assert.equal(quoteNumberOf({ id: "da7a97be-1111-2222-3333-444455556666", quoteNumber: null }), "DA7A97BE", "an unnumbered old quote");
  assert.match(page, /number: quoteNumberOf\(q\),/);
  assert.doesNotMatch(page, /String\(q\.id\)\.slice\(0, 8\)/);
});

test("every quote, not the API's first 25", async () => {
  const rows = Array.from({ length: 130 }, (_, i) => ({ id: String(i), quoteNumber: `QTE-${String(i + 1).padStart(5, "0")}` }));
  const get = async (path) => {
    const u = new URL(path, "http://x");
    const per = Math.min(100, parseInt(u.searchParams.get("per_page")) || 25);
    const p = parseInt(u.searchParams.get("page")) || 1;
    return rows.slice((p - 1) * per, p * per); // the oliver client hands back data only
  };
  const all = await loadAllQuotes(get);
  assert.equal(all.length, 130);
  assert.match(page, /loadAllQuotes\(get\)/);
});
