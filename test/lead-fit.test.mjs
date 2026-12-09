// The lead fit check, the pure half (src/lib/leadFit.ts), 18 Nov 2026.
// Scope: knowledge-base\scopes-and-research\SCOPE_LEAD_FIT_CHECK_2026-11-18.md
// Mockup: knowledge-base\walks\MOCKUP_LEAD_FIT_CHECK_2026-11-18.html (screens 1-4).
//
// Every business, name and web address below is made up (the mockup's sample
// lawn care businesses around Des Moines, on .example addresses).
//
// MUTATION CHECKS (break on purpose -> this file RED -> restore -> GREEN), run 17 Nov 2026:
//   M1 acceptRow: drop the five-in-use cap (`|| acceptedCount(rows) >= FIT_MAX_QUESTIONS`)
//      -> "five questions at most" RED
//   M2 fitQuestionsPayload: keep suggested rows (filter on `status !== "removed"`)
//      -> "only the questions in use are saved" RED
//   M3 isHomeownerLead: only 'person' is a homeowner (`k === "person"`)
//      -> "a homeowner or a lead with no website gets no verdict" RED
//   M4 chunkIds: 50 a call (FIT_BULK_CHUNK = 50) -> "the bulk check sends 25 ids a call" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as fit from "../src/lib/leadFit.ts";
import * as calls from "../src/lib/callList.ts";

const FIT_JSON = JSON.stringify({
  version: 1, verdict: "strong", depth: "deep",
  summary: "Their website shows every must have this search asks for.",
  reasons: [
    { tone: "yes", text: "Their Team page lists 6 crew members.", source: { label: "prairieedgelawn.example/our-team", url: "https://prairieedgelawn.example/our-team" } },
    { tone: "yes", text: "Their website's \"Book a service\" button goes to Jobber.", source: { label: "prairieedgelawn.example (homepage)", url: "javascript:alert(1)" } },
    { tone: "missing", text: "", source: null },
  ],
  answers: [{ question: "Has a crew or team?", weight: "must", answer: "yes", quote: "Our crew of 6", page: "/our-team" }],
  opener: "I noticed your website's booking button goes to Jobber. Would a 10-minute cost check against one system be useful?",
  checked_at: "2026-11-18T15:00:00.000Z", pages_read: 3, questions_asked: 3,
});
const SHOWS = JSON.stringify({ chips: [{ key: "books", label: "Books online", on: true }, { key: "hunter", label: "3 people with email", on: false }, { key: "x", label: "" }], checked_at: "2026-11-18T15:00:00.000Z", depth: "deep" });

test("the four verdicts, their words and their pills (Q5: Strong fit / Maybe / Not a fit / Not checked)", () => {
  assert.deepEqual([...fit.FIT_VERDICTS], ["strong", "maybe", "not_a_fit", "not_checked"]);
  assert.deepEqual(fit.FIT_VERDICTS.map((v) => fit.FIT_LABEL[v]), ["Strong fit", "Maybe", "Not a fit", "Not checked"]);
  assert.match(fit.fitPill("strong").className, /emerald/, "Strong fit is green");
  assert.match(fit.fitPill("maybe").className, /amber/, "Maybe is amber");
  assert.match(fit.fitPill("not_a_fit").className, /slate/, "Not a fit is gray");
  assert.match(fit.fitPill("not_checked").className, /border-dashed/, "Not checked is a dashed outline");
  assert.equal(fit.fitPill(null), null, "null draws nothing (no website, a homeowner, Standard)");
  assert.equal(fit.fitPill("great"), null, "an unknown word draws nothing");
  assert.equal(fit.verdictOf(" MAYBE "), "maybe");
});

test("fit_json is read and checked: reasons without words are dropped, only a plain web address is a link", () => {
  const f = fit.parseFitJson(FIT_JSON);
  assert.equal(f.verdict, "strong");
  assert.equal(f.depth, "deep");
  assert.equal(f.reasons.length, 2, "the reason with no words is dropped");
  assert.equal(f.reasons[0].source.url, "https://prairieedgelawn.example/our-team");
  assert.equal(f.reasons[1].source.url, null, "a javascript: address is never a link");
  assert.equal(f.reasons[1].source.label, "prairieedgelawn.example (homepage)");
  assert.equal(f.pages_read, 3);
  assert.equal(f.answers[0].weight, "must");
  assert.equal(fit.parseFitJson(null), null);
  assert.equal(fit.parseFitJson("not json"), null);
  assert.equal(fit.parseFitJson("[1,2]"), null);
  assert.equal(fit.fitTip(FIT_JSON), "Their Team page lists 6 crew members. Their website's \"Book a service\" button goes to Jobber.", "the hover is the reasons");
  assert.equal(fit.fitTip(null), "");
});

test("fit_shows_json: the chips, on ones green, a chip with no words dropped", () => {
  const s = fit.parseFitShows(SHOWS);
  assert.deepEqual(s.chips, [{ key: "books", label: "Books online", on: true }, { key: "hunter", label: "3 people with email", on: false }]);
  assert.equal(s.depth, "deep");
  assert.equal(fit.parseFitShows(""), null);
});

test("a homeowner or a lead with no website gets no verdict and no Check fit", () => {
  assert.equal(fit.canCheckFit({ kind: "business", domain: "greenwayturf.example" }), true);
  assert.equal(fit.canCheckFit({ kind: null, domain: "greenwayturf.example" }), true, "an older row with no kind is a business");
  assert.equal(fit.canCheckFit({ kind: "person", domain: null }), false);
  assert.equal(fit.canCheckFit({ kind: "household", domain: "x.example" }), false, "a household is a homeowner lead");
  assert.equal(fit.canCheckFit({ kind: "b2c", domain: "x.example" }), false);
  assert.equal(fit.canCheckFit({ kind: "business", domain: "  " }), false, "no website, no check");
  assert.equal(fit.FIT_NOT_FOR_THIS_LEAD, "Fit is checked for business leads with a website. Homeowner leads get no verdict.");
});

test("the footer: Checked <date> from N pages after the deeper read; the free-only line after the free check", () => {
  const deep = fit.fitFooter(fit.parseFitJson(FIT_JSON), fit.parseFitShows(SHOWS), null, "en-US");
  assert.equal(deep.deep, true);
  assert.equal(deep.text, "Checked 11/18/2026 from 3 pages");
  const free = fit.fitFooter(null, fit.parseFitShows(JSON.stringify({ chips: [], depth: "free" })), null);
  assert.deepEqual(free, { deep: false, text: "Free check only. Check fit reads up to 3 more pages of their website (About, Team, Careers): about half a cent, paid by IA." });
  assert.equal(fit.fitFooter(null, null, null).text, fit.FIT_NEVER_CHECKED_LINE, "never checked says so, not 'free check only'");
  assert.equal(fit.fitFooter(fit.parseFitJson(JSON.stringify({ depth: "deep", pages_read: 1, checked_at: "2026-11-18T15:00:00Z" })), null, null, "en-US").text, "Checked 11/18/2026 from 1 page");
});

test("the cost line: N x the server's per-lead cost, two decimals, paid by IA (scope section 6: 25 leads, about $0.13)", () => {
  assert.equal(fit.costShort(25, 0.005), "25 leads, about $0.13");
  assert.equal(fit.bulkCostLine(25, 0.005), "25 picked. Check fit reads up to 3 more pages of each website: about $0.13 in all, paid by IA.");
  assert.equal(fit.bulkCostLine(1, 0.005), "1 picked. Check fit reads up to 3 more pages of each website: about $0.01 in all, paid by IA.");
  assert.equal(fit.costDollars(300, 0.005), "1.50", "the daily cap's most");
  assert.equal(fit.costDollars(3, 0.0005), "0.00");
});

test("the Fit chips: All is the four added up; no counts draw no numbers; All sends no ?fit=", () => {
  const counts = { strong: 2, maybe: 4, not_a_fit: 1, not_checked: 1 };
  assert.deepEqual(fit.FIT_FILTERS.map((k) => fit.fitChipLabel(k, counts)), ["All (8)", "Strong fit (2)", "Maybe (4)", "Not a fit (1)", "Not checked (1)"]);
  assert.deepEqual(fit.FIT_FILTERS.map((k) => fit.fitChipLabel(k, null)), ["All", "Strong fit", "Maybe", "Not a fit", "Not checked"]);
  assert.equal(fit.fitQueryValue("all"), null);
  assert.equal(fit.fitQueryValue("not_a_fit"), "not_a_fit");
});

test("the bulk check sends 25 ids a call, and the result line adds the chunks up with the server's sentence", () => {
  const ids = Array.from({ length: 60 }, (_, i) => i + 1);
  const chunks = fit.chunkIds(ids);
  assert.deepEqual(chunks.map((c) => c.length), [25, 25, 10]);
  assert.deepEqual(chunks.flat(), ids, "every id once, in order");
  assert.equal(fit.FIT_BULK_CHUNK, 25);
  assert.equal(fit.bulkResultLine([{ checked: 25, refused: 0 }, { checked: 3, refused: 2, message: "Today's 300 fit checks are used. More tomorrow." }]),
    "Checked the fit of 28 leads. 2 could not be checked. Today's 300 fit checks are used. More tomorrow.");
  assert.equal(fit.bulkResultLine([{ checked: 1, refused: 0, message: null }]), "Checked the fit of 1 lead.");
  assert.equal(fit.singleResultLine("maybe"), "Fit checked: Maybe.");
});

/* ── Find leads: the strong fit questions ─────────────────────────────────── */

const SUGGEST = {
  suggestions: [
    { text: "Offers recurring service plans?", weight: "nice", why: "Your best-earning job type is a monthly plan.", origin: "ida" },
    { text: "Commercial only?", weight: "dealbreaker", why: "None of your won deals were commercial only.", origin: "ida" },
    { text: "", weight: "must" },
  ],
  enough_data: true, note: null,
  based_on: { won_deals: 11, paid_invoices: 38, job_types: 6 },
  presets: [{ key: "crew_owners", label: "Service owners with a crew", ask: "Would a 10-minute cost check be useful?",
    questions: [
      { text: "Has a crew or team?", weight: "must", why: "Preset." },
      { text: "Takes payments or books online?", weight: "must", why: "Preset." },
      { text: "Shows a scheduling or books tool?", weight: "must", why: "Preset." },
    ] }],
};

test("IDA's suggestions arrive as dashed rows; the same words are not added twice", () => {
  const s = fit.parseSuggest(SUGGEST);
  assert.equal(s.suggestions.length, 2, "a suggestion with no words is dropped");
  assert.equal(fit.basedOnLine(s.based_on), "IDA read your own data: 11 won deals, 38 paid invoices, 6 kinds of job.");
  const one = fit.addSuggestions([], s.suggestions);
  assert.equal(one.added, 2);
  assert.deepEqual(one.rows.map((r) => [r.status, r.origin, r.weight]), [["suggested", "ida", "nice"], ["suggested", "ida", "dealbreaker"]]);
  assert.equal(fit.addSuggestions(one.rows, s.suggestions).added, 0, "asking again adds nothing new");
  const thin = fit.parseSuggest({ suggestions: [], enough_data: false, note: "IDA needs at least 5 won deals of your own to suggest questions." });
  assert.equal(thin.enough_data, false);
  assert.equal(thin.note, "IDA needs at least 5 won deals of your own to suggest questions.");
});

test("only the questions in use are saved: accepted, with words, five at most; the ask and the preset ride along", () => {
  let rows = fit.addSuggestions([], fit.parseSuggest(SUGGEST).suggestions).rows;
  rows = fit.acceptRow(rows, 0);
  const p = fit.fitQuestionsPayload(rows, "  Would a quick look be useful?  ", null);
  assert.deepEqual(p, { questions: [{ text: "Offers recurring service plans?", weight: "nice", origin: "ida", why: "Your best-earning job type is a monthly plan." }], ask: "Would a quick look be useful?", preset: null });
  assert.deepEqual(fit.fitQuestionsPayload([], "", null), { questions: [], ask: null, preset: null });
  const blank = fit.addQuestion([]);
  assert.equal(fit.fitQuestionsPayload(blank, "", null).questions.length, 0, "a question with no words yet is not saved");
});

test("five questions at most: Accept and Add a question are refused once five are in use", () => {
  let rows = [];
  for (let i = 0; i < 5; i++) rows = fit.finishEdit(fit.addQuestion(rows), rows.length, `Question ${i + 1}?`);
  assert.equal(fit.acceptedCount(rows), 5);
  assert.equal(fit.canAddQuestion(rows), false);
  assert.equal(fit.addQuestion(rows), rows, "no sixth row");
  const withSugg = fit.addSuggestions(rows, [{ text: "A sixth?", weight: "nice" }]).rows;
  assert.equal(fit.acceptRow(withSugg, 5), withSugg, "a sixth cannot be accepted");
  assert.equal(fit.fitQuestionsPayload(withSugg, "", null).questions.length, 5);
  assert.equal(fit.roomLine(rows.slice(0, 3)), "2 more questions can be added.");
  assert.equal(fit.roomLine(rows.slice(0, 4)), "1 more question can be added.");
});

test("Remove, then Undo puts it back; edit words, and it is the business's own question", () => {
  let rows = fit.applyPreset([], fit.parseSuggest(SUGGEST).presets[0]);
  assert.deepEqual(rows.map((r) => [r.status, r.origin]), [["accepted", "preset"], ["accepted", "preset"], ["accepted", "preset"]]);
  rows = fit.removeRow(rows, 1);
  assert.equal(rows[1].status, "removed");
  assert.equal(fit.fitQuestionsPayload(rows, "", "crew_owners").questions.length, 2, "a removed question is not saved");
  rows = fit.undoRemove(rows, 1);
  assert.equal(rows[1].status, "accepted", "Undo brings it back in use");
  rows = fit.setWeight(rows, 2, "nice");
  assert.equal(rows[2].weight, "nice");
  rows = fit.finishEdit(fit.startEdit(rows, 0), 0, "Has a crew of 3 or more?");
  assert.deepEqual([rows[0].text, rows[0].origin, rows[0].editing], ["Has a crew of 3 or more?", "you", false]);
  rows = fit.finishEdit(fit.startEdit(rows, 1), 1, "  ");
  assert.deepEqual([rows[1].text, rows[1].origin], ["Takes payments or books online?", "preset"], "blank words keep the old ones and where it came from");
  assert.equal(fit.finishEdit(rows, 0, "x".repeat(400))[0].text.length, fit.FIT_QUESTION_MAX_CHARS);
});

test("Start from a preset: its questions in use; what was in use before is kept as removed rows (Undo)", () => {
  const mine = fit.finishEdit(fit.addQuestion([]), 0, "Has a parking lot?");
  const rows = fit.applyPreset(mine, fit.parseSuggest(SUGGEST).presets[0]);
  assert.deepEqual(rows.map((r) => [r.text, r.status]), [
    ["Has a crew or team?", "accepted"], ["Takes payments or books online?", "accepted"],
    ["Shows a scheduling or books tool?", "accepted"], ["Has a parking lot?", "removed"],
  ]);
  assert.equal(fit.undoRemove(rows, 3)[3].status, "accepted");
});

test("a saved search's fit_questions read back into the form, every saved one in use", () => {
  const back = fit.fitRowsFromSaved({ questions: [{ text: "Has a crew?", weight: "must", origin: "preset", why: "Preset." }, { text: "", weight: "nice" }, { text: "Commercial only?", weight: "dealbreaker", origin: "ida" }], ask: "Would a quick look help?", preset: "crew_owners" });
  assert.deepEqual(back.rows.map((r) => [r.text, r.weight, r.origin, r.status]), [["Has a crew?", "must", "preset", "accepted"], ["Commercial only?", "dealbreaker", "ida", "accepted"]]);
  assert.equal(back.ask, "Would a quick look help?");
  assert.equal(back.preset, "crew_owners");
  assert.deepEqual(fit.fitRowsFromSaved(null), { rows: [], ask: "", preset: null });
  const round = fit.fitRowsFromSaved(fit.fitQuestionsPayload(back.rows, back.ask, back.preset));
  assert.deepEqual(round.rows.map((r) => r.text), ["Has a crew?", "Commercial only?"], "saved and read back, the same questions");
});

/* ── the Call list ────────────────────────────────────────────────────────── */

const row = (task_id, verdict, extra = {}) => calls.normalizeCallTask({
  task_id, contact_id: null, kind: "lead", lead_id: task_id, name: `Lead ${task_id}`, score: 70, status: "open",
  fit: verdict ? { verdict, opener: verdict === "strong" ? "I saw your customers can pay invoices online. Would a quick cost check be useful?" : null, reasons: ["Their Careers page says they are hiring."] } : null,
  ...extra,
});

test("the Call list: a row's fit is read; the Fit filter keeps only that verdict and lives in the address", () => {
  const list = [row(1, "strong"), row(2, "maybe"), row(3, null), row(4, "strong")];
  assert.deepEqual(list[0].fit, { verdict: "strong", opener: "I saw your customers can pay invoices online. Would a quick cost check be useful?", reasons: ["Their Careers page says they are hiring."] });
  assert.equal(list[2].fit, null);
  assert.equal(calls.normalizeCallTask({ task_id: 9, fit: { verdict: "superb" } }).fit, null, "an unknown verdict is no fit");
  const f = { ...calls.NO_FILTERS, fit: "strong" };
  assert.deepEqual(calls.filterCallTasks(list, f).map((r) => r.task_id), [1, 4]);
  const facets = calls.facetCounts(list, calls.NO_FILTERS);
  assert.deepEqual(facets.fit.map((o) => [o.value, o.label, o.count]), [["strong", "Strong fit", 2], ["maybe", "Maybe", 1]]);
  assert.equal(facets.totals.fit, 4);
  const search = calls.writeFilters(f, "today", "");
  assert.equal(search, "?fit=strong");
  assert.deepEqual(calls.readFilters(search).filters, f);
  assert.equal(calls.readFilters("?fit=superb").filters.fit, null, "an unreadable fit is no filter");
});

// Walk 18 Nov 2026 (review/1125): the Fit "All" chip said "All (240)" beside an inbox of 250: the 10 leads with no
// website (or that are a person) have no verdict bucket. The server now sends `all`; the chip uses it.
test("the Fit All chip counts every lead the list shows (the server's all), not only the four verdicts", () => {
  const counts = { strong: 0, maybe: 0, not_a_fit: 0, not_checked: 240, all: 250 };
  assert.equal(fit.fitChipCount(counts, "all"), 250);
  assert.equal(fit.fitChipLabel("all", counts), "All (250)");
  assert.equal(fit.fitChipCount({ strong: 1, maybe: 2, not_a_fit: 3, not_checked: 4 }, "all"), 10, "an older server: the four added up");
  assert.equal(fit.fitChipCount(null, "all"), null);
});

// D-LEAD-FIT-PILL-BLANK-NEVER-CHECKED (walk 17 Nov 2026): the "Not checked (240)" chip counted 240 leads and the
// list under it showed an empty Fit cell on 239 of them. A business lead with a website that the check has never
// reached shows the Not checked pill, the same rule LUMEN counts and filters by; no website or a homeowner stays empty.
test("a never-checked business lead with a website shows Not checked, like the chip counts it", () => {
  assert.equal(fit.listFitVerdict({ fit_verdict: null, domain: "b9-mvii8rl4.example", kind: null }), "not_checked");
  assert.equal(fit.listFitVerdict({ fit_verdict: null, domain: "b9-mvii8rl4.example", kind: "business" }), "not_checked");
  assert.equal(fit.listFitVerdict({ fit_verdict: "strong", domain: "a.example", kind: null }), "strong", "a stored verdict wins");
  assert.equal(fit.listFitVerdict({ fit_verdict: null, domain: "", kind: null }), null, "no website: nothing");
  assert.equal(fit.listFitVerdict({ fit_verdict: null, domain: "a.example", kind: "person" }), null, "a homeowner: nothing");
  const page = readFileSync(new URL("../src/pages/spark/SparkLeadInboxPage.tsx", import.meta.url), "utf8");
  assert.equal((page.match(/fitPill\(l\.fit_verdict\)/g) || []).length, 0, "the list never draws the pill from the stored verdict alone");
  assert.ok((page.match(/fitPill\(listFitVerdict\(l\)\)/g) || []).length >= 2, "the table and the phone card both use the list verdict");
});
