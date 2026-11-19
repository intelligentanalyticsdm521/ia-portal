// The "Emails and phones" card on a record (shared Add contact drawer, mockup section 3:
// "Extra emails and phones ... Where you see it afterwards: the record's contact box").
// Pure rules: lib/customers/contactPointsCard.ts. The first row of each kind is Main and
// is what every send and invoice uses, so the PUT body must keep that order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { printedRows, editFrom, putBody, editProblem } from "../src/lib/customers/contactPointsCard.ts";

const saved = [
  { id: 1, kind: "email", label: "Work", value: "dana@example.com", is_main: true, sort_order: 0 },
  { id: 2, kind: "email", label: "Personal", value: "dana.home@example.com", is_main: false, sort_order: 1 },
  { id: null, kind: "phone", label: "Mobile", value: "(515) 555-0177", is_main: true, sort_order: 0 },
  { id: 3, kind: "phone", label: "After hours", value: "(515) 555-0190", is_main: false, sort_order: 1 },
];

test("a record prints every labeled row, Main marked once per kind", () => {
  const rows = printedRows(saved);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.filter((r) => r.main).map((r) => r.value), ["dana@example.com", "(515) 555-0177"]);
  assert.equal(rows[1].label, "Personal");
});

test("an old record with only the columns prints one Main row per column", () => {
  const rows = printedRows([{ id: null, kind: "email", label: null, value: "old@example.com", is_main: true, sort_order: 0 }]);
  assert.deepEqual(rows, [{ kind: "email", label: "Email", value: "old@example.com", main: true }]);
});

test("a person's edit keeps emails and phones apart and round-trips with labels, Main first", () => {
  const edit = editFrom(saved, "person");
  assert.equal(edit.emails.length, 2);
  assert.equal(edit.phones.length, 2);
  const body = putBody(edit, "person");
  assert.deepEqual(body.points.map((p) => [p.kind, p.label, p.value]), [
    ["email", "Work", "dana@example.com"],
    ["email", "Personal", "dana.home@example.com"],
    ["phone", "Mobile", "(515) 555-0177"],
    ["phone", "After hours", "(515) 555-0190"],
  ]);
});

test("moving a row to the top makes it the Main one", () => {
  const edit = editFrom(saved, "person");
  edit.emails = [edit.emails[1], edit.emails[0]];
  assert.equal(putBody(edit, "person").points[0].value, "dana.home@example.com");
});

test("a business edits one mixed list; a Billing email goes as an email, the office line as a phone", () => {
  const edit = editFrom([
    { id: null, kind: "phone", label: null, value: "(515) 555-0100", is_main: true, sort_order: 0 },
    { id: 9, kind: "email", label: "Billing email", value: "ap@northgate.example", is_main: true, sort_order: 0 },
  ], "company");
  assert.deepEqual(edit.mixed.map((r) => r.label), ["Office phone", "Billing email"]);
  const body = putBody(edit, "company");
  assert.deepEqual(body.points, [
    { kind: "email", label: "Billing email", value: "ap@northgate.example" },
    { kind: "phone", label: "Office phone", value: "(515) 555-0100" },
  ]);
});

test("blank rows are dropped and a broken email stops Save with a sentence", () => {
  const edit = { emails: [{ label: "Work", value: "nope" }, { label: "Other", value: " " }], phones: [{ label: "Mobile", value: "" }], mixed: [] };
  assert.equal(putBody(edit, "person").points.length, 1);
  assert.match(editProblem(edit, "person"), /complete email address/);
  assert.equal(editProblem({ emails: [{ label: "Work", value: "a@b.co" }], phones: [], mixed: [] }, "person"), null);
});

test("an empty record opens with one empty row to type in", () => {
  const p = editFrom([], "person");
  assert.equal(p.emails.length, 1);
  assert.equal(p.phones.length, 1);
  assert.deepEqual(editFrom([], "company").mixed, [{ label: "Office phone", value: "" }]);
});
