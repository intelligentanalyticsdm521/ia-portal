// test/agents-phaseB-fixround6-portal.test.mjs - the Portal's part of phase B
// fix round 6 (MASTER_DEFECT_REGISTER 2026-10-16 06:24Z, the round-5 skeptic's
// minors D-RAW-RECORD-KEY and D-DAYS-NOTICE-ON-LOAD):
//
//   (a) a record-keyed run ("record:quote:<id>", "record:booking:<id>": the
//       chasers and OLIVER's Customer Outreach) never prints its raw key on
//       History or the Needs you card: it reads as the kind of record in words
//       ("a quote"), or as nothing when the kind is unknown, so the line names
//       only the workflow. No raw person key of any shape reaches the screen.
//   (b) OLIVER's trimmed-days sentence (GET /agents/settings data.notice, fix
//       round 5) shows on the Customer Outreach door when the page loads, not
//       only after a save.
//
//   EXECUTED (pure): lib/flowDefinition.ts runSubjectWords, recordSubjectWords.
//   SOURCE-PINNED (React): JobRow renders door.note; ArgusAgentPage sets note
//   from settings.oliver.notice for the qtc door only.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (P32, P33 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { runSubjectWords, recordSubjectWords } from "../src/lib/flowDefinition.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("MUTATION guard P32: a record-keyed run reads as the kind of record, never the key", () => {
  assert.equal(runSubjectWords({ person_key: "record:quote:5f3a0c1e-0000-0000-0000-000000000001", person_name: null }), "a quote");
  assert.equal(runSubjectWords({ person_key: "record:invoice:abc", person_name: null }), "an invoice");
  assert.equal(runSubjectWords({ person_key: "record:booking:abc", person_name: null }), "a booking");
  assert.equal(runSubjectWords({ person_key: "record:job:abc", person_name: null }), "a job");
  assert.equal(runSubjectWords({ person_key: "RECORD:QUOTE:abc", person_name: null }), "a quote");
  const unknown = runSubjectWords({ person_key: "record:widget:abc", person_name: null });
  assert.equal(unknown, null, "an unknown record kind reads as nothing, never the key");
});

test("no person key of any shape reaches the screen raw", () => {
  for (const key of ["record:quote:abc", "record:zzz:abc", "business:abc", "lead:12", "something:else", "plain"]) {
    const words = runSubjectWords({ person_key: key, person_name: null });
    assert.ok(words === null || !words.includes(key), `${key} -> ${words}`);
    assert.ok(words === null || !/[0-9a-f]{8}-/i.test(words), `${key} -> ${words}`);
  }
  assert.equal(runSubjectWords({ person_key: "contact:12", person_name: null }), "Contact 12");
  assert.equal(runSubjectWords({ person_key: "record:quote:abc", person_name: "Dana Ruiz" }), "Dana Ruiz", "a name still wins");
});

test("recordSubjectWords reads only record keys", () => {
  assert.equal(recordSubjectWords("record:service_request:abc"), "a service request");
  assert.equal(recordSubjectWords("record:review:abc"), "a Google review");
  assert.equal(recordSubjectWords("contact:12"), null);
  assert.equal(recordSubjectWords(""), null);
});

test("MUTATION guard P33 (source pin): the Customer Outreach door shows OLIVER's trimmed-days sentence on load", () => {
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.ok(page.includes('note: door.section === "qtc" && typeof settings.oliver?.notice === "string" && settings.oliver.notice.trim() ? settings.oliver.notice.trim() : null,'),
    "the qtc door's note comes from settings.oliver.notice");
  const row = read("src/components/argus/team/JobRow.tsx");
  assert.ok(row.includes("note?: string | null;"), "DoorView carries the note");
  assert.ok(row.includes("{door.note && <p className=\"text-[11px] text-slate-600\">{door.note}</p>}"), "DoorControls renders the note");
});
