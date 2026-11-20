// 20 Nov 2026, SPARK end-to-end walk (D-SPARK-FORM-LINKS-PORTAL-HOST): the form
// builder's Hosted form URL, Direct submit URL and QR code pointed at the
// Portal's own address (it answered the Portal's page, the QR was a broken
// image), and the Forms list's Hosted button used a bare /api/v1 path with the
// word "tenant" in place of the business. The links are LUMEN-API's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formLinks } from "../src/lib/formLinks.ts";

const LUMEN = "https://app-lumen-api-prod.example.net/";

test("a form without a slug: hosted, submit and QR are on LUMEN-API by its number", () => {
  const l = formLinks(LUMEN, { id: 1002, tenant_id: "b0000002-0000-0000-0000-000000000002", slug: null });
  assert.equal(l.hosted, "https://app-lumen-api-prod.example.net/api/v1/forms/1002/hosted");
  assert.equal(l.submit, "https://app-lumen-api-prod.example.net/api/v1/forms/1002/submit");
  assert.equal(l.qr, "https://app-lumen-api-prod.example.net/api/v1/forms/1002/qr.svg?size=200");
});

test("a form with a slug: the hosted link names its business, never the word tenant", () => {
  const l = formLinks(LUMEN, { id: 7, tenant_id: "b0000002-0000-0000-0000-000000000002", slug: "new-patient" });
  assert.equal(l.hosted, "https://app-lumen-api-prod.example.net/api/v1/f/b0000002-0000-0000-0000-000000000002/new-patient");
  assert.ok(!/\/f\/tenant\//.test(l.hosted));
});

test("a slug without the business falls back to the numbered page (it always opens)", () => {
  assert.equal(formLinks(LUMEN, { id: 7, slug: "x" }).hosted, "https://app-lumen-api-prod.example.net/api/v1/forms/7/hosted");
});

test("the builder and the Forms list build the links from the LUMEN-API base, not the Portal's address", () => {
  const read = (p) => readFileSync(new URL(`../src/pages/spark/${p}`, import.meta.url), "utf8");
  const builder = read("SparkFormBuilderPage.tsx");
  const list = read("SparkFormsPage.tsx");
  for (const [name, src] of [["builder", builder], ["list", list]]) {
    assert.match(src, /formLinks\(SPARK_API_BASE,/, `${name} uses formLinks with SPARK_API_BASE`);
    assert.ok(!/window\.location\.origin[^\n]*api\/v1/.test(src), `${name} never builds an /api/v1 link on the Portal's address`);
    assert.ok(!/href=\{?["`]\/api\/v1/.test(src), `${name} has no bare /api/v1 link`);
  }
  assert.ok(!/encodeURIComponent\("tenant"\)/.test(list));
});
