// test/flow-card-template-and-history-names.test.mjs: the workflow builder never shows a
// template key or a contact id (demo videos 14 Nov 2026, MASTER_DEFECT_REGISTER 23:51Z).
//
// Found: an existing journey's email card read "Template marketing.win_bac..." (the raw
// template key); History listed people as "Contact 90293915".
//
// MUTATION CHECK (run by hand when written, all RED): stepSummary's send_email line
// back to `Template ${key}`; runSubjectWords back to `Contact ${id}`; the builder not
// passing `template` in its card names (summaryNames).
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stepSummary, templateNameFor, runSubjectWords } from "../src/lib/flowDefinition.ts";

const SEND_EMAIL = { step_key: "spark.send_email", connector_key: "spark", kind: "action", display_name: "Send an email", description: "Sends one email to this person, from a template or written here.", form: [] };
const ROWS = [
  { template_key: "marketing.win_back_90day", name: "My own win-back" },
  { template_key: "marketing.win_back_90day", name: "Win-back: 90 days quiet" },
  { template_key: "marketing.welcome", name: "Welcome: new contact" },
];

describe("a Send an email card names its template", () => {
  test("by the template's name (the business's own row first)", () => {
    const names = { template: (k) => templateNameFor(ROWS, k) };
    assert.equal(stepSummary(SEND_EMAIL, { template_key: "marketing.win_back_90day" }, names), 'Sends the "My own win-back" email');
    assert.equal(stepSummary(SEND_EMAIL, { template_key: "marketing.welcome" }, names), 'Sends the "Welcome: new contact" email');
  });
  test("a template it cannot name reads as words, never the key", () => {
    for (const names of [{}, { template: () => null }, { template: (k) => templateNameFor([], k) }]) {
      const line = stepSummary(SEND_EMAIL, { template_key: "marketing.win_back_90day" }, names);
      assert.equal(line, "Sends a saved email template");
      assert.doesNotMatch(line, /marketing\.|win_back/);
    }
  });
  test("a subject still wins, and an empty step still asks", () => {
    assert.equal(stepSummary(SEND_EMAIL, { subject: "Hi", template_key: "marketing.welcome" }, { template: () => "X" }), '"Hi"');
    assert.equal(stepSummary(SEND_EMAIL, {}, {}), "Write the email");
  });
  test("templateNameFor ignores blank names and blank keys", () => {
    assert.equal(templateNameFor([{ template_key: "a", name: "  " }, { template_key: "a", name: "Real" }], "a"), "Real");
    assert.equal(templateNameFor(ROWS, ""), null);
    assert.equal(templateNameFor(ROWS, "nope"), null);
  });
  test("the builder loads SPARK's email templates and hands the cards their names", () => {
    const src = readFileSync(new URL("../src/components/flows/FlowBuilderModal.tsx", import.meta.url), "utf8");
    assert.match(src, /spark\.get<\{ items\?: Lookups\["templates"\] \}>\("\/api\/v1\/email-templates\?include_inactive=true"\)/);
    assert.match(src, /template: \(key: unknown\) => templateNameFor\(lookups\.templates, key\),/);
  });
});

describe("History names people, never their id", () => {
  test("the name (or email) platform-api sends wins", () => {
    assert.equal(runSubjectWords({ person_key: "contact:90293915", person_name: "Dana Ruiz" }), "Dana Ruiz");
    assert.equal(runSubjectWords({ person_key: "contact:90293915", person_name: "dana@example.com" }), "dana@example.com");
  });
  test("a person it could not name reads A contact / A lead, with no digits", () => {
    for (const [key, want] of [["contact:90293915", "A contact"], ["contact:3684|invoice:bb63453e-f36b-1410-8a75-00c2cdf2fc83", "A contact"], ["lead:1007", "A lead"], ["lead:12|call_task:abc", "A lead"]]) {
      const words = runSubjectWords({ person_key: key, person_name: null });
      assert.equal(words, want, key);
      assert.doesNotMatch(words, /\d/, key);
    }
  });
  test("a business run still names the business, and nothing else changes", () => {
    assert.equal(runSubjectWords({ person_key: "business:abc", person_name: null, business_name: "Green Lawns" }), "Green Lawns");
    assert.equal(runSubjectWords({ person_key: "", person_name: null }), null);
  });
});
