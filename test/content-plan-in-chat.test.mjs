// test/content-plan-in-chat.test.mjs - D-IDA-CONTENT-PLAN-NOT-IN-CHAT (20 Nov 2026), the Portal's half.
//
// Brandon, 20 Nov 2026: "I should just be able to tell IDA in the chat to do my posts and instead she sent a plan
// December and I had to hit approve there then it did nothing ... now ARION is spinning." Then: "I can't view these
// I can edit them, it didn't ask me anything for the co-authored pieces", "is this just the topics? Why doesn't it
// say that", "It's literally supposed to work just like me working with you or chatgpt or gemini".
//   A  the chat reads the content_plan part and draws ContentPlanChatCard (no other screen needed)
//   B  progress is never idle: Planning ... Blog Posts... done, 15 posts. Social Media... planning now
//   C  it says what it is: "Topics for January 2027: nothing is written yet", each row "Topic only"
//   D  rows are VIEWABLE (View opens every detail read-only; Edit is its own button) and say how they follow his direction
//   E  Write these drafts: his pieces (co-authored, Take) first; their questions asked in the chat one at a time;
//      the rewrite and every draft shown for his yes; Take topics: 3 to 5 offered, 2 or 3 picked
//   F  the Plan tab never plans twice: it waits for Ask IDA's run, and Plan again is what replaces
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readPart } from "../src/lib/argusDo.ts";
import { normalizePlanItem, planStatusWords, directionFitOf, DIRECTION_FIT_LEAD } from "../src/lib/agentKnowledge.ts";
import {
  readPlanStatus, progressLines, progressHead, planHeading, keptByDefault, writeOrder, ownerPieces, readTakeTopics, takePickWords,
  readEarlyNote, writeAnswerWords, isTakeRow, askingRows, pollsNow, draftExcerpt,
} from "../src/lib/contentPlanChat.ts";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const row = (id, over = {}) => normalizePlanItem({ id, role_key: "arion.blog", status: "proposed", topic: `Topic ${id}`, keyword: `kw ${id}`, planned_at: "2027-01-12T15:00:00Z", label: "How-To", ...over });

test("A: the chat reads the content_plan part (January, blog then social); anything else is left out", () => {
  assert.deepEqual(readPart({ type: "content_plan", month: "2027-01", roles: ["arion.social", "arion.blog"] }), { type: "content_plan", month: "2027-01", roles: ["arion.blog", "arion.social"] });
  assert.equal(readPart({ type: "content_plan", month: "2027-13", roles: ["arion.blog"] }), null);
  assert.equal(readPart({ type: "content_plan", month: "2027-01", roles: ["spark.bulk"] }), null);
  const parts = read("src/components/argus/do/ArgusDoParts.tsx");
  assert.match(parts, /case "content_plan":\s*\/\/[^\n]*\n\s*return <ContentPlanChatCard month=\{p\.month\} roles=\{p\.roles\} \/>;/);
  // The card list grew (docs_filter, 8 Dec 2026): content_plan is one of its types, whatever follows it.
  assert.match(parts, /const card = [^;]*\|\| p\.type === "content_plan"[^;]*;/, "drawn as a card of its own");
});

test("B: progress says each part, never idle; a failure is said with what to do", () => {
  const status = readPlanStatus({ data: { planning: { running: true, started_at: "2026-11-20T16:00:00Z", roles: [
    { roleKey: "arion.blog", name: "Blog Posts", state: "done", rows: 15 }, { roleKey: "arion.social", name: "Social Media", state: "planning" }] } } });
  const lines = progressLines(["arion.blog", "arion.social"], status, { "arion.blog": Array.from({ length: 15 }, (_, i) => row(`b${i}`)), "arion.social": [] });
  assert.deepEqual(lines.map((l) => l.text), ["Blog Posts... done, 15 posts.", "Social Media... planning now"]);
  assert.equal(progressHead("2027-01", lines), "Planning January 2027");
  const failed = progressLines(["arion.social"], readPlanStatus({ planning: { running: false, roles: [{ roleKey: "arion.social", state: "failed", words: "ARION - Social has no Playbook yet." }] } }), {});
  assert.equal(failed[0].text, "Social Media... couldn't plan it. ARION - Social has no Playbook yet.");
  assert.equal(progressLines(["arion.blog"], null, { "arion.blog": [] })[0].state, "none");
  assert.equal(readPlanStatus({ data: { planning: null } }), null);
  assert.equal(pollsNow(status, []), true);
  assert.equal(pollsNow(null, [row("a", { status: "drafting" })]), true);
  assert.equal(pollsNow(null, [row("a", { status: "questions" })]), false, "waiting for him is not polling");
});

test("C: it says what it is: topics, nothing written yet; each row is Topic only until drafted", () => {
  assert.equal(planHeading("2027-01", [row("a"), row("b")]), "Topics for January 2027: nothing is written yet");
  assert.equal(planHeading("2027-01", [row("a", { status: "drafted", output_id: "o1" }), row("b")]), "January 2027: 1 of 2 written so far");
  assert.equal(planStatusWords("proposed"), "Topic only");
  assert.equal(planStatusWords("questions"), "Waiting for your answers");
  assert.match(read("src/components/argus/knowledge/ContentPlanPanel.tsx"), /planHeading\(month, shown\)/, "the Plan tab says it too");
});

test("D: a row opens read-only with every detail; Edit is its own button; it says how it follows his direction", () => {
  const panel = read("src/components/argus/knowledge/ContentPlanPanel.tsx");
  assert.match(panel, /data-plan-view-button=\{item\.item_id\}><Eye className="h-3 w-3" \/>\{viewing \? "Hide" : "View"\}/);
  assert.match(panel, /data-plan-details=\{item\.item_id\}/);
  for (const field of ["When", "Type", "Title", "Keyword", "State", "Brief"]) assert.match(panel, new RegExp(`<dt className="font-semibold text-slate-600">${field}</dt>`));
  assert.match(panel, /data-plan-brief>\{item\.brief \|\| "No brief\."\}/, "the whole brief, his direction included");
  assert.match(panel, /data-plan-edit><Pencil className="h-3 w-3" \/>Edit</);
  assert.equal(directionFitOf(`${DIRECTION_FIT_LEAD} Built on the getida.ai SEO video.\n\nEmbed it.`), "Built on the getida.ai SEO video.");
  assert.equal(directionFitOf("Embed it."), null);
  assert.match(panel, /Your direction: \{fit\}/);
});

test("E: Write these drafts sends his pieces first; questions one at a time in the chat; Take topics 3 to 5, pick 2 or 3", () => {
  const coauthored = row("c", { label: "Co-authored series - SEO", owner_input: true, planned_at: "2027-01-20T15:00:00Z" });
  const take = row("t", { label: "Brandon's Take", owner_input: true, planned_at: "2027-01-28T15:00:00Z" });
  const howTo = row("h", { planned_at: "2027-01-05T15:00:00Z" });
  const takeDay = row("s", { role_key: "arion.social", label: "Brandon's Take day" });
  assert.equal(isTakeRow(take), true);
  assert.equal(isTakeRow(takeDay), false);
  assert.deepEqual(keptByDefault([coauthored, take, howTo], false), ["c", "h"], "a Take row waits for its topic");
  assert.deepEqual(keptByDefault([coauthored, take, howTo], true), ["c", "t", "h"]);
  assert.deepEqual(writeOrder(["h", "t", "c"], [coauthored, take, howTo]), ["c", "t", "h"], "his pieces first, by date");
  assert.deepEqual(ownerPieces([coauthored, take, howTo], ["h", "t", "c"]).map((i) => i.item_id), ["c", "t"]);
  const asking = normalizePlanItem({ id: "q", status: "questions", owner_input: true, first_draft: "Draft", questions: [{ q: "What happened?", a: null }, { q: "Why?" }] });
  assert.deepEqual(asking.questions, [{ q: "What happened?", a: null }, { q: "Why?", a: null }]);
  assert.deepEqual(askingRows([asking, howTo]).map((i) => i.item_id), ["q"]);
  const drafted = normalizePlanItem({ id: "d", status: "drafted", draft_status: "pending", draft_title: "T", draft_body: "x".repeat(900), output_id: "o" });
  assert.equal(drafted.draft_status, "pending");
  assert.equal(draftExcerpt(drafted.draft_body).cut, true);
  assert.deepEqual(readTakeTopics({ data: { options: [{ title: "A", keyword: "a", angle: "why" }, { title: "" }], picked: null, slots: 2, label: "Brandon's Take" } }), { ready: true, options: [{ title: "A", keyword: "a", angle: "why" }], picked: null, slots: 2, label: "Brandon's Take" });
  assert.deepEqual([1, 2, 3, 4].map((n) => takePickWords(n).ok), [false, true, true, false]);
  assert.equal(takePickWords(2).words, "Use these 2 topics");
  assert.deepEqual(writeAnswerWords({ data: { accepted: ["h"], refused: [{ id: "t", words: "Pick your Take topics first." }] } }), { started: 1, held: ["Pick your Take topics first."] });

  const card = read("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(card, /Your words, piece \{step\} of \{total\}/, "each piece clearly labeled");
  // ask-ida-owner-words-1208: one Send for his notes and answers.
  assert.match(card, /data-plan-send-answers>\{busy \? OWNER_WORDS\.sending : OWNER_WORDS\.send\}</);
  assert.match(card, /api\.answer\(item\.item_id, answers, notes\)/);
  assert.match(read("src/components/ida/ChatPane.tsx"), /data-doc-approve>\{approveLabel\}</, "his yes in the chat, on the draft's document card (20 Nov 2026: documents, not inline previews)");
  assert.match(read("src/components/argus/knowledge/DraftReader.tsx"), /data-plan-approve=\{item\.item_id\}>\{PANE_WORDS\.approve\}</, "and on the opened draft, in the right pane");
  assert.match(card, /api\.approveDraft\(item\.output_id\)/);
  assert.match(card, /api\.offerTakeTopics\(month\)/);
  assert.match(card, /api\.pickTakeTopics\(month, picks\)/);
  assert.match(card, /if \(started\) \{[\s\S]*takeRows\(out\.items\)[\s\S]*await write\(ids\)/, "picked Take pieces start at once when writing already began");
  assert.match(card, /api\.write\(writeOrder\(ids, all\)\)/);
  assert.match(card, /api\.plan\(r, month, \{ withDrafts: true \}\)/);
  assert.match(card, /Open the full plan/, "the Plan tab is the optional full view");
});

test("F: the Plan tab waits for Ask IDA's run (no Plan next month while it plans) and only Plan again replaces", () => {
  const panel = read("src/components/argus/knowledge/ContentPlanPanel.tsx");
  assert.match(panel, /shown\.length === 0 && !planning && !runRunning && \(/);
  assert.match(panel, /ARION is planning \{when\} now \(asked in Ask IDA\)/);
  assert.match(panel, /again \? await api\.propose\(role, month, \{ replace: true \}\) : await api\.propose\(role, month\)/);
  const hook = read("src/hooks/useAgentKnowledge.ts");
  assert.match(hook, /planning: readPlanStatus\(body\)/);
  const api = read("src/lib/arionApi.ts");
  assert.match(api, /\.\.\.\(params\.replace \? \{ replace: true \} : \{\}\)/);
});

test("A2: the older Ask IDA chats (Research) draw the same card after the yes", async () => {
  const { contentPlanOf, actionDoneWords } = await import("../src/lib/askArgus.ts");
  assert.deepEqual(contentPlanOf({ month: "2027-01", roles: ["arion.social", "arion.blog"] }), { month: "2027-01", roles: ["arion.blog", "arion.social"] });
  assert.equal(contentPlanOf({ month: "January", roles: ["arion.blog"] }), null);
  const out = actionDoneWords({ answer: "ARION is planning January 2027 now.", content_plan: { month: "2027-01", roles: ["arion.blog"] } }, { words: "Plan January" });
  assert.deepEqual(out.contentPlan, { month: "2027-01", roles: ["arion.blog"] });
  const page = read("src/pages/argus/AskArgusPage.tsx");
  assert.match(page, /if \(out\.contentPlan\) say\(chatId, \{ text: "Here is the plan as it comes in\.", contentPlan: out\.contentPlan \}\)/);
  assert.match(page, /m\.contentPlan && <div className="mt-2"><ContentPlanChatCard month=\{m\.contentPlan\.month\} roles=\{m\.contentPlan\.roles\} \/><\/div>/);
});

test("D-EARLY-MONTH-RUN: the early-month line is read from the plan, shown on the chat card and the Plan tab, never invented", () => {
  const line = "You're doing December early. The automatic run on Mon, Nov 30 will skip December.";
  assert.equal(readEarlyNote({ data: { early_note: line } }), line);
  assert.equal(readEarlyNote({ data: { early_note: null } }), null);
  assert.equal(readEarlyNote({}), null);
  assert.match(read("src/components/argus/knowledge/ContentPlanChatCard.tsx"), /data-plan-early-note/);
  assert.match(read("src/components/argus/knowledge/ContentPlanPanel.tsx"), /data-plan-early-note/);
});
