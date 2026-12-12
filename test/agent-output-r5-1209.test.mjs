// 9 Dec 2026 - Codex agent-output r11 + new-builds r3 (needs-you-held-edit), Portal side. Each check goes red when its fix is reverted.
//  1 Approve says what you are doing on a held draft   3 Home links go where their words say   4 Next walks the queue from a review
//  5 the whole social post is read before approving    6 Email Studio opens on the held words    N2 edit just the held sentence
//  N3 the re-check result shows in place ("Hold cleared" / "Still held: ...")
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { approveLabelFor, approveAllowed } from "../src/lib/team.ts";
import { heldSentenceIn, replaceSentenceInHtml, heldSentences, holdResult, plainOf } from "../src/lib/heldEdit.ts";
import { widgetWithWords, siteHoldsWords } from "../src/design/email/heldWords.ts";
import { recheckSaid } from "../src/lib/draftPreview.ts";
import { AGENT_QUEUE_ROUTE, AGENT_QUEUE_LABEL } from "../src/lib/idaNeedsYou.ts";
import { IDA_AGENTS_ROUTE } from "../src/lib/idaSettings.ts";
import { cutCaption } from "../src/lib/draftPreview.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8");

const quality = { held: true, held_words: "This didn't pass my own quality check, so it waited for you. It is 275 words, and a post under 300 gives search engines little to rank. Add a paragraph, or approve it as it is if short suits.", decide: { approve: { label: "Approve", edits: ["title", "body"] } } };
const hard = { held: true, held_words: "This offer isn't in the offers you allow.", decide: { approve: { label: "Change the words, then approve", edits: ["body"], edits_required: true } } };

test("1. a draft held by its own quality check says what Approve does: Approve anyway (275 of 300 words)", () => {
  assert.equal(approveLabelFor(quality, quality.decide.approve), "Approve anyway (275 of 300 words)");
  assert.equal(approveLabelFor({ ...quality, decide: { approve: { label: "Approve and schedule", edits: ["body"] } } }, { label: "Approve and schedule" }), "Approve anyway and schedule (275 of 300 words)");
  assert.equal(approveLabelFor({ held: true, held_words: "It has a stock phrase." }, { label: "Approve" }), "Approve anyway");
  assert.equal(approveLabelFor({ held: false }, { label: "Approve" }), "Approve", "a draft that is not held keeps its label");
});

test("1. a hard hold (an invented fact, an offer that is not allowed) keeps its own label and stays blocked until the words change", () => {
  assert.equal(approveLabelFor(hard, hard.decide.approve), "Change the words, then approve");
  assert.equal(approveAllowed(hard.decide.approve, false), false);
  assert.equal(approveAllowed(hard.decide.approve, true), true);
  assert.match(read("components", "argus", "team", "NeedsYouCard.tsx"), /approveLabel=\{approveLabelFor\(row, approve\)\}/);
});

test("3. Home: each link goes where its words say", () => {
  assert.equal(AGENT_QUEUE_ROUTE, "/app/services/argus_chat?view=needs&from=agent");
  assert.equal(IDA_AGENTS_ROUTE.includes("agents"), true);
  const needs = read("components", "argus", "do", "ProfitPlanNeedsYou.tsx");
  assert.match(needs, /data-summary-agent-queue-link/);
  assert.match(needs, /to=\{AGENT_QUEUE_ROUTE\}/);
  assert.ok(AGENT_QUEUE_LABEL.length > 0);
  const sum = read("components", "argus", "do", "ArgusDailySummary.tsx");
  assert.match(sum, /data-summary-agents-link/);
  assert.match(sum, /to=\{IDA_AGENTS_ROUTE\}/);
  assert.match(sum, /data-summary-content-plan-link/);
  assert.match(sum, /contentPlanLinks\(/);
  const mm = read("components", "argus", "do", "ManagerMorningLines.tsx");
  assert.match(mm, />Open the business plan</);
  assert.doesNotMatch(mm, />Open the plan</);
});

test("3. the agents list is one link from Needs you and from Automations & Integrations > Workflows", () => {
  assert.match(read("components", "ida", "IdaNeedsYou.tsx"), /data-needs-agents-link/);
  const wf = read("pages", "argus", "ArgusWorkflowsPage.tsx");
  assert.match(wf, /data-workflows-agents-link/);
  assert.match(wf, /to=\{IDA_AGENTS_ROUTE\}/);
});

test("4. a review of one draft walks the queue with Previous and Next, without going back to the list", () => {
  const l = read("components", "argus", "team", "NeedsYouList.tsx");
  assert.match(l, /data-needs-single-nav/);
  assert.match(l, /onPickItem\(String\(byAgent\[at \+ 1\]\.id\)\)/);
  assert.match(read("pages", "argus", "ArgusAgentPage.tsx"), /onPickItem=\{\(id\) => setParams\(\{ role: roleKey, item: id \}/);
});

test("5. the whole social post is shown, with a marker where the network would cut it (no See more to press)", () => {
  const long = `${"word ".repeat(120)}end`;
  const cut = cutCaption(long, "facebook");
  assert.equal(cut.cut, true);
  const d = read("components", "argus", "team", "DraftPreview.tsx");
  assert.match(d, /data-cut-marker/);
  assert.match(d, /data-after-cut/);
  assert.doesNotMatch(d, /data-see-more/);
});

const HTML = `<h2>Tune-up</h2><p>Spring is near. Book your tune-up before April and your first mow of the season is free. It's <strong>worth</strong> it &amp; easy.</p>`;
const HELD = 'Held before it went out. In the post, "Book your tune-up before April and your first mow of the season is free.": it mentions an offer, discount or free item that is not in the allowed offers.';

test("N2. the held sentence is found in the post and replaced alone, tags and entities around it kept", () => {
  const sentence = "Book your tune-up before April and your first mow of the season is free.";
  assert.equal(heldSentenceIn(HTML, "first mow of the season is free"), sentence);
  assert.deepEqual(heldSentences(HTML, HELD), [{ quote: sentence, sentence }]);
  assert.equal(replaceSentenceInHtml(HTML, sentence, "Book your tune-up early."), "<h2>Tune-up</h2><p>Spring is near. Book your tune-up early. It's <strong>worth</strong> it &amp; easy.</p>");
  assert.equal(replaceSentenceInHtml(HTML, "It's worth it & easy.", ""), "<h2>Tune-up</h2><p>Spring is near. Book your tune-up before April and your first mow of the season is free. </p>");
  assert.equal(replaceSentenceInHtml(HTML, "A sentence that is not there.", "x"), null);
  assert.equal(plainOf("<p>A &amp; B</p>"), "A & B");
  const e = read("components", "argus", "team", "DraftEditor.tsx");
  for (const a of ["data-held-sentence", "data-replace-sentence", "Replace this sentence", "keepOpen: true"]) assert.ok(e.includes(a), a);
  assert.match(read("components", "argus", "team", "NeedsYouCard.tsx"), /if \(!s\.keepOpen\) setBuilding\(false\)/);
});

test("N3. after a save the result is said in place: Hold cleared, or Still held with the words", () => {
  assert.deepEqual(holdResult({ held: false, words: null }), { ok: true, words: "Hold cleared" });
  assert.deepEqual(holdResult({ held: true, words: 'In the post, "free mow": an offer.' }), { ok: false, words: 'Still held: In the post, "free mow": an offer.' });
  assert.equal(holdResult(null), null);
  assert.match(recheckSaid({ held: false, cleared: true, words: null }, true).words, /^Hold cleared\./);
  assert.match(recheckSaid({ held: true, cleared: false, words: "The words: x." }, true).words, /^Still held: The words: x\./);
  assert.match(read("components", "argus", "team", "DraftEditor.tsx"), /data-hold-result/);
});

const widget = (id, text) => ({ id, type: "text", content: { text } });
const site = (...widgets) => ({ pages: [{ sections: [{ id: "main", columns: [{ widgets }] }] }] });

test("6. Email Studio opens on the block that holds the flagged words (not an empty Divider), and a design without them is not what was held", () => {
  const s = site({ id: "d1", type: "divider", content: {} }, widget("t1", "<p>Hi there</p>"), widget("t2", "<p>Book this week and take <b>20% off</b> your first visit.</p>"));
  assert.equal(widgetWithWords(s.pages[0].sections, ["20% off"]), "t2");
  assert.equal(widgetWithWords(s.pages[0].sections, ["nothing like it"]), null);
  assert.equal(siteHoldsWords(s, ["20% off"]), true);
  assert.equal(siteHoldsWords(site(widget("t1", "Hi")), ["20% off"]), false);
  const b = read("design", "ui", "DesignBuilder.tsx");
  assert.match(b, /widgetWithWords\(start\.site\.pages\[start\.page\]/);
  assert.match(b, /markWordsIn\(d, held\)/);
  assert.match(read("design", "email", "fromDraft.ts"), /heldInHtmlOnly/);
  assert.match(read("components", "argus", "team", "DraftEditor.tsx"), /heldWords=\{heldQuotes\(held\)\}/);
});
