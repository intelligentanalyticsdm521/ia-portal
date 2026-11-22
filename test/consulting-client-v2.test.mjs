// test/consulting-client-v2.test.mjs - the rules of a client's redesigned Consulting
// (approved client mockup, 17 Nov 2026; recommended answers C1-C10), from
// src/lib/consultingClient.ts. Each guard has a mutation check below it.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as C from "../src/lib/consultingClient.ts";

const read = (rel) => readFileSync(path.join(process.cwd(), rel), "utf8").replace(/\r\n/g, "\n");

describe("C1, C5: the menu and where Consulting opens", () => {
  test("Home / Requests / Projects / Files / Access with the switch on; the old three with it off", () => {
    assert.deepEqual(C.CLIENT_MENU_V2.map((r) => r.label), ["Home", "Requests", "Projects", "Files", "Access"]);
    assert.deepEqual(C.CLIENT_MENU_V1.map((r) => r.label), ["Service Requests", "Deliverables", "Projects"]);
    assert.equal(C.clientConsultingLanding(true), "/app/consulting/home");
    assert.equal(C.clientConsultingLanding(false), "/app/consulting/projects");
  });
  test("locked rows leave the menu (C1.3) and the numbers sit beside Home, Requests and Projects", () => {
    const rows = C.clientMenuRows({ unlock: { requests: true, projects: false, files: true }, counts: { home: 3, requests: 5, projects: 2 } });
    assert.deepEqual(rows.map((r) => r.label), ["Home", "Requests", "Files", "Access"]);
    assert.equal(rows.find((r) => r.label === "Home").count, 3);
    assert.equal(rows.find((r) => r.label === "Requests").count, 5);
    assert.equal(rows.find((r) => r.label === "Files").count, undefined);
    const none = C.clientMenuRows({ unlock: { requests: true, projects: true, files: true }, counts: { home: 0 } });
    assert.equal(none[0].count, undefined, "no number for 0");
  });
  test("a locked page goes to Home (C1.4-C1.6), an open one stays", () => {
    const shut = { unlock_projects: false, unlock_service_requests: false, unlock_deliverables: false };
    const open = { unlock_projects: true, unlock_service_requests: true, unlock_deliverables: true };
    for (const p of ["/app/consulting/projects", "/app/consulting/projects/abc", "/app/consulting/requests", "/app/consulting/files"]) {
      assert.equal(C.lockedRedirect(p, shut), "/app/consulting/home", p);
      assert.equal(C.lockedRedirect(p, open), null, p);
    }
    assert.equal(C.lockedRedirect("/app/consulting/access", shut), null, "Access is never locked by the gate");
  });
  test("old addresses send a client to the new pages (C11.8)", () => {
    assert.equal(C.clientConsultingRedirect("consulting_overview", true), "/app/consulting/home");
    assert.equal(C.clientConsultingRedirect("consulting_calendar", true), "/app/consulting/home");
    assert.equal(C.clientConsultingRedirect("consulting_deliverables", true), "/app/consulting/files");
    assert.equal(C.clientConsultingRedirect("consulting_access_log", true), "/app/consulting/access");
    assert.equal(C.clientConsultingRedirect("consulting_deliverables", false), "/app/consulting/deliverables");
    assert.equal(C.clientConsultingRedirect("consulting_overview", false), "/app/consulting/projects");
  });
});

describe("C2, C3: one set of words, the board in the client's stage names", () => {
  test("the board's six columns hold every stage but canceled, each once", () => {
    assert.deepEqual(C.CLIENT_BOARD_COLUMNS.map((c) => c.label), ["Submitted", "In progress", "Your review", "In revision", "Approved", "Done"]);
    const stages = ["new", "in_progress", "client_review", "client_revision_review", "revision", "approved", "completed"];
    for (const s of stages) assert.ok(C.boardColumnOf(s), s);
    assert.equal(C.boardColumnOf("cancelled"), null);
    assert.equal(C.boardColumnOf("client_revision_review"), "your_review", "a re-review is still Your review");
  });
  test("no old words: no 'deploying soon', no 'Awaiting', no 'phases'", () => {
    const all = [...Object.values(C.CLIENT_STAGE_WORDS), ...Object.values(C.PROJECT_STATUS_WORDS), ...Object.values(C.FILE_STATE_WORDS), C.stepWords("awaiting_client")].join(" | ");
    assert.doesNotMatch(all, /deploying soon|awaiting|phase|pending/i);
    assert.equal(C.projectStatusWords("awaiting_client_response"), "Waiting on you");
    assert.equal(C.stepWords("client_review"), "Waiting on you");
    assert.equal(C.FILE_STATE_WORDS.waiting, "Waiting on you");
    assert.equal(C.stageWords("approved"), "Approved");
    assert.equal(C.stepsWords(2, 4), "2 of 4 steps");
    assert.equal(C.projectStatusWords("weird_raw_value"), "Active", "a raw value is never printed (C3.2)");
  });
  test("it is the client's turn only in Your review", () => {
    assert.equal(C.isClientTurn("client_review"), true);
    assert.equal(C.isClientTurn("client_revision_review"), true);
    for (const s of ["new", "in_progress", "revision", "approved", "completed", "cancelled"]) assert.equal(C.isClientTurn(s), false, s);
  });
  test("List is the default on phones (C2)", () => {
    assert.equal(C.defaultRequestView(375), "list");
    assert.equal(C.defaultRequestView(1280), "board");
  });
  test("Active / All / Completed / Canceled, and search over title, details, project and step", () => {
    assert.equal(C.requestShown("in_progress", "active"), true);
    assert.equal(C.requestShown("completed", "active"), false);
    assert.equal(C.requestShown("cancelled", "cancelled"), true);
    assert.equal(C.matchesSearch("logo spring", "Logo concepts", null, "Spring Brand Refresh"), true);
    assert.equal(C.matchesSearch("logo menu", "Logo concepts", null, "Spring Brand Refresh"), false);
    assert.equal(C.matchesSearch("  ", "anything"), true);
  });
});

describe("X18: Waiting on you first", () => {
  test("projects sort by the client's turn first, then newest update", () => {
    const rows = [
      { id: "done", status: "completed", updated_at: "2026-11-17" },
      { id: "act-old", status: "active", updated_at: "2026-11-01" },
      { id: "you", status: "awaiting_client_response", updated_at: "2026-10-01" },
      { id: "act-new", status: "active", updated_at: "2026-11-16" },
    ];
    assert.deepEqual(C.sortProjectsForClient(rows).map((r) => r.id), ["you", "act-new", "act-old", "done"]);
  });
  test("mutation: the old weight table (no awaiting_client_response) put it last; this one never does", () => {
    assert.ok(C.projectSortWeight("awaiting_client_response") < C.projectSortWeight("active"));
  });
});

describe("C7, C8: files, filters and payment words", () => {
  const f = (o) => ({ title: "Logo v2.pdf", project_name: "Spring Brand Refresh", state: "waiting", ...o });
  test("search, Project (incl. Not in a project) and State filters", () => {
    assert.equal(C.fileShown(f({}), { q: "logo", project: "", state: "" }), true);
    assert.equal(C.fileShown(f({}), { q: "", project: "Spring Brand Refresh", state: "waiting" }), true);
    assert.equal(C.fileShown(f({}), { q: "", project: "Holiday", state: "" }), false);
    assert.equal(C.fileShown(f({ project_name: null }), { q: "", project: C.NO_PROJECT, state: "" }), true);
    assert.equal(C.fileShown(f({}), { q: "", project: C.NO_PROJECT, state: "" }), false);
    assert.equal(C.fileShown(f({}), { q: "", project: "", state: "approved" }), false);
  });
  test("a request's file approves the whole request; a payment step says the invoice; Pay now is never offered", () => {
    assert.equal(C.fileApproveLabel({ onRequest: true }), "Approve the request");
    assert.equal(C.fileApproveLabel({ onRequest: false, paymentStep: true, paymentCents: 125000 }), "Approve & generate invoice ($1,250.00)");
    assert.equal(C.fileApproveLabel({ onRequest: false }), "Approve");
    assert.equal(C.INVOICE_SENT_WORDS, "Invoice sent to your email.");
    assert.doesNotMatch(read("src/components/consulting/v2/ClientApproval.tsx"), /deliverables\/\$\{[^}]+\}\/pay/);
  });
});

describe("C4: Approve asks once; Request changes always needs a note", () => {
  const src = read("src/components/consulting/v2/ClientApproval.tsx");
  test("Approve opens an in-place confirm (Yes, approve / Not yet) before anything is sent", () => {
    const click = src.indexOf('onClick={() => { setMode("confirm"); setError(null); }}');
    assert.notEqual(click, -1, "Approve only opens the confirm");
    assert.match(src, /Yes, approve/);
    assert.match(src, /Not yet/);
    assert.match(src, /onClick=\{approve\}/, "only Yes, approve calls the API");
  });
  test("Send change request is off without a note, and the API is never called with an empty note", () => {
    assert.match(src, /disabled=\{busy \|\| !note\.trim\(\)\} onClick=\{sendChanges\}/);
    assert.match(src, /if \(!n\) \{ setError\("Please tell us what to change\."\); return; \}/);
  });
  test("a file on a request is decided on the request; a step or standalone file on its own", () => {
    assert.match(src, /if \(requestId\) await patch\(`\/consulting\/requests\/\$\{requestId\}`, \{ action: "approve" \}\);\n\s*else await patch\(`\/consulting\/deliverables\/\$\{target\.id\}\/approve`, \{\}\);/);
    assert.match(src, /action: "request_revision", note: n/);
  });
});

describe("C5: the Access page in plain English", () => {
  test("actions read as words, never codes", () => {
    assert.equal(C.accessActionWords("consulting.access_portal"), "Opened your portal");
    assert.equal(C.accessActionWords("consulting.access", "consultant GET /arion/sites/1"), "Looked at your website");
    assert.equal(C.accessActionWords("consulting.access", "consultant PATCH /lumen/campaigns/9"), "Made a change in your marketing");
    assert.equal(C.accessActionWords("consulting.access", "project_manager DELETE /stella/rules/2"), "Removed something in your books");
    assert.equal(C.accessActionWords("consulting.managed_toggled", "Managed consulting disabled"), "Managed consulting turned off");
    assert.equal(C.accessActionWords("consulting.grant_created"), "Was given access");
    assert.doesNotMatch(C.accessActionWords("consulting.something_new"), /consulting\./);
    assert.equal(C.accessDetailWords("consulting.access", "consultant GET /arion/sites/1"), "", "the raw request line is not shown");
    assert.equal(C.accessDetailWords("consulting.grant_created", "Grant for priya@x (consultant/full)"), "Grant for priya@x (consultant/full)");
  });
  test("names read as a sentence", () => {
    assert.equal(C.namesWords(["Priya Shah", "Jordan Lee"]), "Priya Shah and Jordan Lee");
    assert.equal(C.namesWords(["A", "B", "C"]), "A, B and C");
    assert.equal(C.namesWords(["Solo"]), "Solo");
  });
  test("Turn off asks once in the page (C11.4)", () => {
    const page = read("src/pages/consulting/v2/ClientAccessPage.tsx");
    assert.match(page, /onClick=\{\(\) => setConfirming\(true\)\}/, "the first press only asks");
    assert.match(page, /Turn off managed consulting\?/);
    assert.match(page, /Yes, turn it off/);
    assert.match(page, /Keep it on/);
    assert.ok(page.indexOf("void toggle(false)") > page.indexOf("Turn off managed consulting?"), "turning off happens only from the confirm");
  });
});

describe("C1, C10: Home's lines", () => {
  const now = new Date("2026-11-17T15:00:00");
  test("a review's line names its project, step, files and when it was sent; a form its questions and minutes", () => {
    assert.equal(C.needLine({ kind: "review", id: "1", title: "Logo concepts", project_name: "Spring Brand Refresh", milestone_name: "Concepts", file_count: 2, at: "2026-11-17T10:00:00" }, now), "Spring Brand Refresh · Concepts · 2 files · sent today");
    assert.equal(C.needLine({ kind: "form", id: "2", title: "Brand voice", project_name: "Spring Brand Refresh", question_count: 12, minutes: 10, draft_saved: true }, now), "Spring Brand Refresh · 12 questions · about 10 minutes · draft saved");
    assert.equal(C.needLine({ kind: "file", id: "3", title: "Palette.png", project_name: "Spring Brand Refresh", milestone_name: "Concepts" }, now), "Spring Brand Refresh · Concepts · waiting on you");
    assert.equal(C.needPill("review"), "Review");
  });
  test("Coming up says what is due, the target date, and the call with whom and how long", () => {
    assert.deepEqual(C.comingWords({ kind: "step", title: "Concepts", project_name: "Spring Brand Refresh", at: "x" }), { title: "Concepts step due", line: "Spring Brand Refresh" });
    assert.deepEqual(C.comingWords({ kind: "target", title: "Spring Brand Refresh", at: "x" }), { title: "Spring Brand Refresh finishes", line: "Target date" });
    assert.deepEqual(C.comingWords({ kind: "call", title: "Content review call", at: "x", with_name: "Priya Shah", duration_minutes: 30 }), { title: "Content review call", line: "With Priya Shah · 30 min" });
    assert.equal(C.workingLine("new"), "Submitted, we'll look at it today");
    assert.equal(C.workingLine("approved"), "Approved, starts next");
  });
});

describe("C9: the form, client side", () => {
  test("the score stays on the agency side; picks are counted", () => {
    assert.equal(C.FORM_THANKS_WORDS, "Thanks, we have your answers. Your project owner has been notified.");
    assert.equal(C.pickedWords(2, 3), "2 of 3 picked");
    const page = read("src/pages/consulting/ConsultingIntakeFormPage.tsx");
    const v2 = page.slice(page.indexOf("if (result && clientV2) {"), page.indexOf("// Post-submit success panel"));
    assert.doesNotMatch(v2, /score/i, "the client's result panel never shows the score");
    assert.match(v2, /\/consulting\/intake-submissions\/\$\{submissionId\}\/pdf/, "the PDF comes through the API");
    assert.match(v2, /\/app\/consulting\/projects\/\$\{encodeURIComponent\(result\.project_id\)\}/, "Open your project opens the client's own project");
    assert.match(page, /unanswered \? "Not answered yet: move the slider"/);
  });
  test("the agency's view of the form is unchanged: its score panel and its project link stay", () => {
    const page = read("src/pages/consulting/ConsultingIntakeFormPage.tsx");
    assert.match(page, /Your score/);
    assert.match(page, /\/app\/admin\/consulting\/projects\?open=/);
    assert.match(page, /const clientV2 = CONSULTING_CLIENT_V2 && !\(founder && !isActingAsClient\(/);
  });
});

describe("Gate B+: IDA Basic reads the client's own Consulting Home", () => {
  test("\"what needs me in consulting\" is a data question, answered from GET /consulting/client-home", async () => {
    const { dataIntentOf, consultingAnswer, DATA_PAGE } = await import("../src/lib/askArgusData.ts");
    const INDEX = JSON.parse(read("src/help/helpIndex.json"));
    assert.equal(dataIntentOf("what needs me in consulting")?.intent, "consulting");
    assert.equal(dataIntentOf("what needs my approval in consulting")?.intent, "consulting");
    assert.equal(dataIntentOf("what needs me")?.intent, "approvals", "the drafts queue question is unchanged");
    assert.equal(DATA_PAGE.consulting, "consulting_client_home");
    let asked = null;
    const a = await consultingAnswer({
      features: null, lumenGet: async () => ({}), flows: null, usage: null,
      oliverGet: async (p) => { asked = p; return { needs_you: [{ kind: "review", title: "Logo concepts" }, { kind: "form", title: "Brand voice" }], working_on: [{ title: "Colour palette" }], working_on_total: 1, coming_up: [{ kind: "step", title: "Concepts", at: "2026-11-24T12:00:00Z" }] }; },
    }, INDEX);
    assert.equal(asked, "/consulting/client-home");
    assert.match(a.text, /^2 things wait on you: 1 review, 1 form to fill in\. The first is Logo concepts\./);
    assert.match(a.text, /Your agency is working on Colour palette\./);
    assert.match(a.text, /Coming up: Concepts, /);
    assert.equal(a.pages?.[0]?.name, "Consulting Home");
    const empty = await consultingAnswer({ features: null, lumenGet: async () => ({}), flows: null, usage: null, oliverGet: async () => ({ needs_you: [], working_on: [], coming_up: [] }) }, INDEX);
    assert.match(empty.text, /^Nothing from your agency is waiting on you right now\./);
  });
});

describe("review/1117 walk fix (22 Nov 2026): the Access page gets its token from the shared seam", () => {
  test("ClientAccessPage uses acquireApiToken, never a raw acquireTokenSilent (a dev-auth stack threw authority_mismatch on the page)", () => {
    const src = read("src/pages/consulting/v2/ClientAccessPage.tsx");
    assert.match(src, /acquireApiToken\(instance, account\)/);
    assert.doesNotMatch(src, /acquireTokenSilent/);
  });
});
