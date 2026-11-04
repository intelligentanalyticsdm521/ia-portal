// The Add/Edit Client form must keep a Street box. From 26 Aug 2026 the
// Clients list folded street/city/state/ZIP into one Address column and marked
// it inForm: false, which took the only street input off the form: MS Moments'
// new clients saved city, state and ZIP but never a street (4 Nov 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORGE_ENTITIES } from "../src/pages/forge/forgeConfig.ts";

const formFields = (entity) => FORGE_ENTITIES[entity].fields.filter((f) => f.inForm);

test("Add/Edit Client has Street, City, State, ZIP and County boxes", () => {
  const keys = formFields("clients").map((f) => f.key);
  for (const k of ["street", "city", "state_province", "postal_code", "county"]) {
    assert.ok(keys.includes(k), `client form is missing ${k}`);
  }
});

test("the client form labels the street box Street, not Address", () => {
  const street = formFields("clients").find((f) => f.key === "street");
  assert.equal(street.formLabel ?? street.label, "Street");
});

test("no FORGE form shows the same column twice", () => {
  for (const entity of Object.keys(FORGE_ENTITIES)) {
    const keys = formFields(entity).map((f) => f.key);
    assert.equal(new Set(keys).size, keys.length, `${entity} form repeats a field`);
  }
});
