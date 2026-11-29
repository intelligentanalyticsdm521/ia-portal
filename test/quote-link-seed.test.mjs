// D-QUOTE-FOR-CUSTOMER-LINK-IGNORED (28 Nov 2026): the customer window's "+ Quote" and Service Requests'
// "Create quote" link to Quotes & Proposals with ?for_customer / ?from_job, and the page ignored both.
// MUTATION CHECKS (broken on purpose, seen red, restored): quoteLinkSeed ignores for_customer -> test 1 RED;
// the page stops passing initialContactId -> test 3 RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { quoteLinkSeed } from "../src/lib/oliver/quoteLinkSeed.ts";

const C = "8ad840c0-841d-4f82-beb9-43b65202e37b";
const J = "ba5d8b3e-f36b-1410-8a8d-00c2cdf2fc83";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the link's customer or job is read", () => {
  assert.deepEqual(quoteLinkSeed(new URLSearchParams(`for_customer=${C}`)), { contactId: C });
  assert.deepEqual(quoteLinkSeed(new URLSearchParams(`from_job=${J}`)), { jobId: J });
  assert.deepEqual(quoteLinkSeed(new URLSearchParams(`from_job=${J}&for_customer=${C}`)), { jobId: J }, "a job names its own customer");
});

test("no link, or something that is not an id, opens nothing", () => {
  assert.equal(quoteLinkSeed(new URLSearchParams("")), null);
  assert.equal(quoteLinkSeed(new URLSearchParams("for_customer=undefined")), null);
  assert.equal(quoteLinkSeed(new URLSearchParams("edit=" + C)), null);
});

test("the page opens Create a quote on that customer or job, and the two buttons still link here", () => {
  const page = read("src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(page, /const seed = quoteLinkSeed\(linkParams\);\s+if \(!seed\) return;\s+setQuoteFor\(seed\);\s+setCreateOpen\("quote"\);/);
  assert.match(page, /initialContactId=\{quoteFor\.contactId\}\s+initialJobId=\{quoteFor\.jobId\}/);
  assert.match(page, /next\.delete\("for_customer"\);\s+next\.delete\("from_job"\);/, "the address is cleaned, so a reload does not reopen it");
  assert.match(read("src/pages/oliver/OliverContactsPage.tsx"), /oliver_quotes\?for_customer=\$\{contactId\}/);
  assert.match(read("src/pages/oliver/OliverServiceRequestsPage.tsx"), /oliver_quotes\?from_job=\$\{jobId\}/);
});
