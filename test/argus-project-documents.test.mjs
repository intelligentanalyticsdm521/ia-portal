// test/argus-project-documents.test.mjs - ARGUS AI projects hold documents
// (27 Oct 2026; platform-api routes/me/argusProjectDocs.js), and long answers
// with numbered lists read well.
//
//   EXECUTED (pure): lib/askArgus.ts paths, the browser's file check with the
//   server's sentences, the answers read (documents, the added one, usage), the
//   meter line, a document's line, a refusal's sentence.
//   DRAWN (react-dom/server, bundled with esbuild): components/argus/
//   ProjectDocuments.tsx for a new project (save first) and its help line;
//   AskArgusDraft.tsx AnswerText (a numbered list in its own column).
//   SOURCE-PINNED: the page gives the editor the documents, saves before an
//   add, opens the ticket filled in for more storage; no browser confirm in
//   the documents; the hook uses the chats' sign-in pattern.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import {
  STORAGE_PATH, projectDocsPath, projectDocPath, DOC_MAX_BYTES, DOC_ACCEPT, DOC_TOO_BIG_WORDS, DOC_BAD_TYPE_WORDS,
  DOC_HELP_WORDS, DOC_SAVE_FIRST_WORDS, DOC_FAILED_WORDS, MORE_STORAGE_TICKET,
  docContentType, docFileProblem, normalizeDocuments, normalizeAdded, usageOf, storageLine, documentLine, docRefusal,
} from "../src/lib/askArgus.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/argus/AskArgusPage.tsx");
const docsUi = read("src/components/argus/ProjectDocuments.tsx");
const hooks = read("src/hooks/useTeam.ts");
const api = read("src/lib/platformApi.ts");

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      export { AnswerText } from "./src/components/argus/AskArgusDraft.tsx";
      export { ProjectDocuments } from "./src/components/argus/ProjectDocuments.tsx";
      export const render = (C, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(C, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);

const USAGE = { used_chars: 62000, limit_chars: 5000000, percent: 1, used_words: 12400, limit_words: 1000000, state: "ok", warning: null };
const DOC = { document_id: "0b8f7a52-6c1e-4a7e-9d43-2f6f1c1e9a10", filename: "Spring menu.pdf", content_type: "application/pdf", file_bytes: 81234, text_chars: 6000, size_words: 1200, uploaded_by: "owner@example.com", created_at: "2026-10-27T15:00:00Z" };

test("the addresses are platform-api's", () => {
  assert.equal(STORAGE_PATH, "/me/argus/storage");
  assert.equal(projectDocsPath("proj_1"), "/me/argus/projects/proj_1/documents");
  assert.equal(projectDocPath("proj 1", DOC.document_id), `/me/argus/projects/proj%201/documents/${DOC.document_id}`);
});

test("MUTATION guard: a file is checked in the browser first, with the server's own sentences", () => {
  assert.equal(DOC_MAX_BYTES, 10 * 1024 * 1024);
  assert.equal(DOC_ACCEPT, ".pdf,.docx,.txt,.md,.csv");
  assert.equal(DOC_TOO_BIG_WORDS, "That file is over 10 MB. Add a smaller file, or split it into parts.");
  assert.equal(docFileProblem({ name: "big.pdf", size: DOC_MAX_BYTES + 1 }), DOC_TOO_BIG_WORDS);
  assert.equal(docFileProblem({ name: "ok.pdf", size: DOC_MAX_BYTES }), null);
  assert.equal(docFileProblem({ name: "photo.jpg", size: 10 }), DOC_BAD_TYPE_WORDS);
  assert.equal(docFileProblem({ name: "old.doc", size: 10 }), DOC_BAD_TYPE_WORDS);
  for (const [n, t] of [["a.PDF", "application/pdf"], ["b.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], ["c.txt", "text/plain"], ["d.md", "text/markdown"], ["e.csv", "text/csv"]]) {
    assert.equal(docContentType(n), t, n);
  }
});

test("the server's answers are read: the documents, the one added, the usage", () => {
  const list = normalizeDocuments({ data: { documents: [DOC, { filename: "no id" }], usage: USAGE } });
  assert.equal(list.documents.length, 1, "a row with no id is not drawn");
  assert.equal(list.documents[0].filename, "Spring menu.pdf");
  assert.equal(list.usage.state, "ok");
  const added = normalizeAdded({ data: { document: DOC, usage: { ...USAGE, state: "near", warning: "Your document storage is 82% full." } } });
  assert.equal(added.document.document_id, DOC.document_id);
  assert.equal(added.usage.warning, "Your document storage is 82% full.");
  assert.equal(usageOf({ data: USAGE }).used_words, 12400, "GET /me/argus/storage");
  assert.equal(usageOf({ data: { removed: true, usage: { ...USAGE, used_words: 0 } } }).used_words, 0, "DELETE's usage");
  assert.equal(usageOf({ data: { removed: true } }), null);
  assert.equal(normalizeDocuments({ data: { documents: [], usage: { ...USAGE, state: "weird" } } }).usage.state, "ok");
});

test("the meter and a document's line say words and a date, never characters", () => {
  assert.equal(storageLine(USAGE), "Documents: 12,400 of 1,000,000 words");
  assert.equal(documentLine(DOC), "1,200 words · Oct 27, 2026");
  assert.equal(documentLine({ ...DOC, size_words: 1, created_at: "" }), "1 word");
});

test("MUTATION guard: a refusal's sentence is shown as is; anything else is the plain failed line", () => {
  const full = { status: 409, body: { error: "storage_full", message: "Your document storage is full. Remove old documents you no longer need, or ask for more storage." } };
  assert.equal(docRefusal(full), full.body.message);
  assert.equal(docRefusal({ status: 413, body: { error: "too_large", message: DOC_TOO_BIG_WORDS } }), DOC_TOO_BIG_WORDS);
  assert.equal(docRefusal(new TypeError("Failed to fetch")), DOC_FAILED_WORDS);
  assert.equal(docRefusal({ status: 0, body: null }), DOC_FAILED_WORDS);
});

test("MUTATION guard: a new project says to save it first and shows the help line; it offers no add", () => {
  const apiStub = { ready: true, storage: async () => ({}), list: async () => ({}), add: async () => ({}), remove: async () => ({}) };
  const html = ui.render(ui.ProjectDocuments, { projectId: null, api: apiStub, ensureSaved: async () => {}, onRequestStorage: () => {} });
  assert.match(html, /data-documents-save-first[^>]*>Save the project first, then add documents\.</);
  assert.equal(DOC_SAVE_FIRST_WORDS, "Save the project first, then add documents.");
  assert.ok(html.includes(DOC_HELP_WORDS.replace(/'/g, "&#x27;")), "the help line");
  assert.equal(DOC_HELP_WORDS, "Documents you add here are read by ARGUS AI and its agents whenever you work in this project. Keep them current; remove old ones you no longer need.");
  assert.doesNotMatch(html, /data-add-document/);
  const saved = ui.render(ui.ProjectDocuments, { projectId: "proj_1", api: apiStub, ensureSaved: async () => {}, onRequestStorage: () => {} });
  assert.match(saved, /data-add-document/);
  assert.match(saved, /accept="\.pdf,\.docx,\.txt,\.md,\.csv"/);
});

test("MUTATION guard: Remove asks inline, never in a browser dialog; near or full shows the warning and Request more storage", () => {
  const code = docsUi.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /window\.confirm|confirm\(/);
  assert.match(code, /Remove it\? ARGUS AI stops reading it\./);
  assert.match(code, /Yes, remove it/);
  assert.match(code, /Keep it/);
  assert.match(code, /usage\.state !== "ok" && \(/);
  assert.match(code, /\{usage\.warning && <span>\{usage\.warning\} <\/span>\}/);
  assert.match(code, /data-request-storage>Request more storage</);
  assert.match(code, /await ensureSaved\(\);\s*const out = normalizeAdded\(await api\.add\(/, "the project is saved before a document is added");
  assert.match(code, /const problem = docFileProblem\(file\);\s*if \(problem\) \{ setError\(problem\); return; \}/, "checked before it is read or sent");
  assert.match(code, /readAsDataURL/);
});

test("MUTATION guard: the page gives the editor the documents, saves first, and opens the ticket filled in for more storage", () => {
  assert.match(page, /const docsApi = useArgusDocumentsApi\(businessId\);/);
  assert.match(page, /<ProjectDocuments projectId=\{project\?\.id \|\| null\} api=\{docsApi\}/);
  assert.match(page, /ensureSaved=\{async \(\) => \{ await saver\.current\?\.flushNow\(\); \}\}/);
  assert.match(page, /onRequestStorage=\{\(\) => \{ setEditing\(null\); openTicket\(MORE_STORAGE_TICKET\); \}\}/);
  assert.match(page, /prefill=\{ticketPrefill\}/);
  assert.equal(MORE_STORAGE_TICKET.description, "Please add more document storage for our ARGUS AI projects.");
  assert.match(page, /setEditing\(createProject\(EMPTY_STATE, opts\)\.projects\[0\] \|\| null\);/, "a new project stays open once saved, for its documents");
  assert.match(hooks, /export function useArgusDocumentsApi\(businessId: string \| null\)/);
  assert.match(hooks, /bearerToken: t\.accessToken, tenantId: businessId/);
  assert.match(api, /teamRequest<unknown>\(params, projectDocsPath\(params\.projectId\), \{\s*method: 'POST',\s*body: \{ filename: params\.filename, content_base64: params\.contentBase64, content_type: params\.contentType \}/);
});

test("MUTATION guard: a long answer with a numbered list keeps each number in its own column", () => {
  const text = "ARION's Social Media wrote this draft.\n\nMy questions for you:\n1. Which day is the sale?\n2. Should it name the price, or only the percent off?";
  const html = ui.render(ui.AnswerText, { text });
  assert.match(html, /data-answer-list/);
  assert.match(html, /<span class="w-5 flex-shrink-0 text-right">1\.<\/span><span class="min-w-0 flex-1">Which day is the sale\?<\/span>/);
  assert.match(html, /My questions for you:/);
  const plain = ui.render(ui.AnswerText, { text: "Just words.\nTwo lines." });
  assert.match(plain, /whitespace-pre-line/);
  assert.doesNotMatch(plain, /data-answer-list/);
  assert.match(page, /<AnswerText text=\{m\.text\} \/>/);
});

test("plain words: no 'tenant' on the documents screen, no color outside productTheme", () => {
  const code = docsUi.replace(/\/\/.*$/gm, "");
  const shown = [...code.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]).join(" ");
  assert.doesNotMatch(shown, /\btenant\b/i);
  assert.doesNotMatch(code, /#[0-9A-Fa-f]{6}\b/);
});
