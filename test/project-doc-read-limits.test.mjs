// test/project-doc-read-limits.test.mjs - D-ASKIDA-PROJECT-DOC-CUT-SILENT (17 Nov 2026).
// IDA's answer model reads the first 20,000 characters of each project document and 60,000 across them
// (LUMEN src/services/argus/research.js PROJECT_DOC_MAX / PROJECT_TEXT_MAX); a project keeps 2,000 characters
// of instructions. The owner is told: the Documents part says what IDA reads, a long document's line says
// IDA reads only its start, documents past 60,000 together get a warning, and the Instructions box stops
// at 2,000 with a count. Brandon's 59 KB growth plan would otherwise have been read to its first third.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  IDA_READS_DOC_CHARS, IDA_READS_ALL_CHARS, INSTRUCTIONS_MAX, DOC_READS_WORDS,
  documentLine, docsTooLongLine, instructionsCount, createProject,
} from "../src/lib/askArgus.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), rel), "utf8").replace(/\r\n/g, "\n");
const DOC = { document_id: "d1", filename: "plan.md", content_type: "text/markdown", file_bytes: 6000, text_chars: 6000, size_words: "6 KB", uploaded_by: null, created_at: "2026-10-27T12:00:00Z" };

test("the read limits match LUMEN's and the 2,000 instructions the Portal saves", () => {
  assert.equal(IDA_READS_DOC_CHARS, 20000);
  assert.equal(IDA_READS_ALL_CHARS, 60000);
  assert.equal(INSTRUCTIONS_MAX, 2000);
  assert.equal(DOC_READS_WORDS, "IDA reads the first 20,000 characters of each document and 60,000 across them, newest first. Split a long document into parts.");
});

test("MUTATION guard: a document past 20,000 characters says IDA reads only its start; a short one does not", () => {
  assert.equal(documentLine(DOC), "6 KB · Oct 27, 2026");
  assert.equal(documentLine({ ...DOC, text_chars: 20000 }), "6 KB · Oct 27, 2026");
  assert.equal(documentLine({ ...DOC, size_words: "59 KB", text_chars: 59020 }), "59 KB · Oct 27, 2026 · IDA reads only its first 20,000 characters");
});

test("MUTATION guard: documents past 60,000 together are warned; each counts at most 20,000", () => {
  assert.equal(docsTooLongLine([{ text_chars: 19000 }, { text_chars: 19000 }, { text_chars: 19000 }]), null);
  assert.equal(docsTooLongLine([{ text_chars: 90000 }, { text_chars: 30000 }, { text_chars: 10000 }]), null, "20,000 + 20,000 + 10,000 is read whole");
  assert.equal(docsTooLongLine([{ text_chars: 20000 }, { text_chars: 20000 }, { text_chars: 20000 }, { text_chars: 500 }]),
    "Together these are 60,500 characters. IDA stops at 60,000, so the oldest are left out. Remove or shorten some.");
});

test("MUTATION guard: the Instructions box stops at 2,000 with a count, and a saved project keeps 2,000", () => {
  assert.equal(instructionsCount("a".repeat(1430)), "1,430 of 2,000 characters");
  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.match(page, /maxLength=\{INSTRUCTIONS_MAX\} data-tour="argus-project-instructions"/);
  assert.match(page, /data-instructions-count>\{instructionsCount\(instructions\)\}/);
  const st = createProject({ chats: [], projects: [], deleted: [] }, { id: "proj_1", name: "Plan", instructions: "x".repeat(2500), now: "2026-11-17T00:00:00Z" });
  assert.equal(st.projects.find((p) => p.id === "proj_1").instructions.length, 2000);
});

test("MUTATION guard: the Documents part draws the read words and the too-long warning", () => {
  const ui = read("src/components/argus/ProjectDocuments.tsx");
  assert.match(ui, /data-documents-reads>\{DOC_READS_WORDS\}/);
  assert.match(ui, /docsTooLongLine\(docs\) && <p[^>]*data-documents-too-long>\{docsTooLongLine\(docs\)\}/);
});
