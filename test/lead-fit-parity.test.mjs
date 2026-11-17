// GATE D parity for the lead fit check (18 Nov 2026; WORK_PROCESS section 9,
// scope SCOPE_LEAD_FIT_CHECK_2026-11-18.md sections 9.5 and 10).
//
// No screen is rewritten or replaced: the Lead Inbox list, the lead window's
// Overview, Find leads' "Who is a good customer?" and the Call list each GAIN a
// column, a section, a block or a pill. This test lists, by name, every column,
// chip, sort, row action, tab and Overview section the scope's section 2b names
// on those screens, and fails if an addition drops one; then it checks the new
// Fit pieces are there.
//
// Read from the source, the way the other Portal screen tests read it (these
// pages pull in MSAL and the router; tsc and the live click cover the rest).
// The two new components are also drawn for real in test/lead-fit-render.test.mjs.
//
// Where the scope's 2b names differ from the code, the CODE wins (noted here):
//   * Find leads: 2b says "Roles you sell to"; the code's label is "Who do you sell to?".
//   * Find leads also has "Local only" in the same section (not named in 2b); pinned too.
//   * Lead Inbox: 2b's "Show (verified)" chips read "Show:" All / Verified only / Failed verification;
//     the row menu also has "Move to contacts" and the chips "Flagged for review" (not named in 2b); pinned too.
//   * Call list filters in code: Workflow, Source or saved search, Score, Score at least, Lifecycle status,
//     Due, Priority, Tag, and Sort by (2b: "workflow, source or saved search, score, lifecycle, due, priority, tag").
//
// MUTATION CHECK (17 Nov 2026): dropping the "Verified" header button from the
// Lead Inbox -> "Lead Inbox: every column" RED; moving <LeadFitPanel> below the
// Score section -> "the lead window: Is it a fit? sits between" RED. Both restored.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const INBOX = read("pages/spark/SparkLeadInboxPage.tsx");
const MODAL = read("components/spark/SparkLeadModal.tsx");
const PANEL = read("components/spark/LeadFitPanel.tsx");
const FIND = read("pages/spark/SparkLeadGenNewPage.tsx");
const QUESTIONS = read("components/spark/LeadFitQuestions.tsx");
const CALLS = read("pages/spark/SparkCallListPage.tsx");
const CALL_LIB = read("lib/callList.ts");

/** The Lead Inbox table's header row, in order (desktop). */
function inboxHeaders() {
  const head = INBOX.slice(INBOX.indexOf("<thead className=\"bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500\">"));
  const thead = head.slice(0, head.indexOf("</thead>"));
  const out = [];
  for (const th of thead.split(/<th[\s>]/).slice(1)) {
    const body = th.slice(th.indexOf(">") + 1, th.indexOf("</th>"));
    if (/aria-label="Pick every lead on this page"/.test(body)) { out.push("pick box"); continue; }
    const words = body.replace(/<[^>]+>/g, " ").replace(/\{[^}]*\}/g, " ").replace(/\s+/g, " ").trim();
    out.push(words.split(" ").filter((w) => /^[A-Z][a-z]+$|^status$/.test(w)).join(" "));
  }
  return out;
}

test("Lead Inbox: every column, in order, with Fit right after Score", () => {
  assert.deepEqual(inboxHeaders(), ["pick box", "Business", "Score", "Fit", "Email", "Phone", "City", "Lifecycle status", "Source", "Found", "Verified", "Actions"]);
  // Score and Fit are Pro and up, the same rule (meta.lead_intelligence).
  assert.match(INBOX, /\{showIntel && <th className="px-4 py-3">\s*<button[\s\S]{0,900}?Score\s*<ArrowUpDown/);
  assert.match(INBOX, /\{showIntel && <th className="px-4 py-3">\s*<button[\s\S]{0,900}?\n\s*Fit\s*<ArrowUpDown/);
  assert.match(INBOX, /colSpan=\{showIntel \? 12 : 10\}/, "the empty row spans every column");
});

test("Lead Inbox: every row action is still in the row menu and the phone sheet, plus Check fit", () => {
  for (const words of ["Make a deal", "Add to call list", "Modify lifecycle", "Suppress domain", "Dismiss", "Check fit"]) {
    assert.ok(INBOX.includes(`label: "${words}"`), `phone sheet: ${words}`);
  }
  assert.ok(INBOX.includes(`label: l.contact_id ? "In your contacts" : "Move to contacts"`), "phone sheet: Move to contacts");
  const menu = INBOX.slice(INBOX.indexOf("{actionMenuOpen === l.id && ("), INBOX.indexOf("{!loading && filteredLeads.length === 0 && (\n              <tr>"));
  for (const words of ["Make a deal", "Add to call list", "Modify lifecycle", "Suppress domain", "Dismiss", "Check fit"]) {
    assert.match(menu, new RegExp(`>\\s*${words}\\s*<`), `row menu: ${words}`);
  }
  assert.match(menu, /"Move to contacts"/);
  // Order in the row menu: Make a deal, Add to call list, Check fit, Modify lifecycle, Suppress domain, Dismiss.
  const at = (w) => menu.search(new RegExp(`>\\s*${w}\\s*<`));
  assert.ok(at("Make a deal") < at("Add to call list") && at("Add to call list") < at("Check fit") && at("Check fit") < at("Modify lifecycle") && at("Modify lifecycle") < at("Suppress domain") && at("Suppress domain") < at("Dismiss"));
});

test("Lead Inbox: every chip row, every sort, and the bulk bar's buttons are still there, plus Fit", () => {
  assert.match(INBOX, /\(showIntel \? \(\["all", "hot", "warm", "cold"\] as const\) : \(\["all"\] as const\)\)/, "Hot / Warm / Cold");
  for (const words of ["Show:", "Verified only", "Failed verification", "Source:", "All sources", "Lifecycle status:", "Any lifecycle status", "Flagged for review"]) {
    assert.ok(INBOX.includes(words), `chip: ${words}`);
  }
  for (const mode of ['"score"', '"newest"', '"verification"', '"fit"']) {
    assert.ok(INBOX.includes(`useState<"newest" | "score" | "verification" | "fit">`) && INBOX.includes(mode), `sort ${mode}`);
  }
  assert.match(INBOX, /Found\s*<ArrowUpDown/);
  assert.match(INBOX, /Verified\s*<ArrowUpDown/);
  for (const hook of ["data-bulk-move", "data-bulk-stage", "data-bulk-call-list", "data-bulk-fit-check"]) assert.ok(INBOX.includes(hook), hook);
  // The new Fit chips: Pro and up, from the server's counts, filtering the server list (?fit=).
  assert.match(INBOX, /\{showIntel && \(\s*<div[^>]*data-lead-fit-chips>/);
  assert.match(INBOX, /Fit:<\/span>/);
  assert.match(INBOX, /fitChipLabel\(k, meta\?\.fit_counts\)/);
  assert.match(INBOX, /if \(fit\) qs\.set\("fit", fit\);/);
  assert.match(INBOX, /bulkCostLine\(picked\.size, fitCostPerLead\)/);
  assert.match(INBOX, /meta\?\.fit_check\?\.cost_per_lead/);
  assert.match(INBOX, /for \(const ids of chunkIds\(/, "the bulk calls go 25 ids at a time");
  assert.match(INBOX, /"\/api\/v1\/leads\/fit-check", \{ ids \}/);
  assert.match(INBOX, /`\/api\/v1\/leads\/\$\{lead\.id\}\/fit-check`/);
  assert.match(INBOX, /title=\{fitTip\(l\.fit_json\) \|\| undefined\}/, "hover = the reasons");
});

test("the lead window: every tab, every Overview section, and Is it a fit? sits between About this business and Score", () => {
  const tabs = [...MODAL.matchAll(/\{ key: "(\w+)", label: [^,]*?"([^"]+)"/g)].map((m) => m[2]);
  assert.deepEqual(tabs, ["Overview", "Contacts", "Notes", "Conversation", "Texts & calls", "Responder", "Activity", "Actions"]);
  const about = MODAL.indexOf(">About this business</h3>");
  const fit = MODAL.indexOf("<LeadFitPanel");
  const score = MODAL.indexOf(">Score</h3>");
  assert.ok(about > 0 && fit > about && score > fit, "About this business, then Is it a fit?, then Score");
  for (const words of ["Services on their website", "From their website:", "SPARK Pro", "Lifecycle status", "Follow-ups"]) {
    assert.ok(MODAL.includes(words), `Overview: ${words}`);
  }
  for (const label of ['label="Business"', 'label="Domain"', 'label="Phone"', 'label="Address"', 'label="Source"', 'label="Found"', 'label="Run"']) {
    assert.ok(MODAL.includes(label), label);
  }
  assert.match(MODAL, /<LeadCorrectionButtons/);
  assert.match(MODAL, /<LeadRuleChip/);
  assert.match(MODAL, /<CallListPanel/);
  // The panel itself.
  for (const words of [">Is it a fit?</h3>", ">Why</div>", ">What their website shows</div>", ">Open the call with</span>", "Check again", "Check fit"]) {
    assert.ok(PANEL.includes(words), `panel: ${words}`);
  }
  assert.match(PANEL, /const fit = showIntel \? parseFitJson\(lead\.fit_json\) : null;/, "verdict, reasons and opener: Pro and up");
  assert.match(PANEL, /const shows = parseFitShows\(lead\.fit_shows_json\);/, "what their website shows: every plan");
});

test("Find leads: Who is a good customer? keeps Local only, Who do you sell to? and the two ideal questions exactly, then Strong fit questions", () => {
  const section = FIND.slice(FIND.indexOf('title="Who is a good customer?"'), FIND.indexOf('<Section title="Search Mode">'));
  assert.ok(section.length > 100);
  for (const words of ["Local only", "Who do you sell to?", "Ideal customer questions (up to two)"]) assert.ok(section.includes(words), words);
  assert.ok(section.includes('A yes/no question about the business. Its website is checked for the answer before a lead is kept; a clear &quot;no&quot; is left out.'));
  assert.match(section, /\{\[0, 1\]\.map\(\(i\) => \(/, "still two ideal question boxes");
  assert.ok(section.indexOf("Ideal customer questions (up to two)") < section.indexOf("<LeadFitQuestions"), "the new block is under the ideal questions");
  assert.match(FIND, /ideal_questions: idealQuestionsPayload\(form\.idealQuestions\),/);
  assert.match(FIND, /fit_questions: fitQuestionsPayload\(form\.fitRows, form\.fitAsk, form\.fitPreset\),/, "saved with the search and sent with a run");
  for (const words of ["Strong fit questions (up to five)", "Ask IDA to suggest", "Start from a preset", "Suggested by IDA", "Accept", "Edit", "Remove", "Undo", "Add a question", "The question you close the call opener with"]) {
    assert.ok(QUESTIONS.includes(words), `block: ${words}`);
  }
  assert.match(QUESTIONS, /\/api\/v1\/leads\/fit-questions\/suggest/);
});

test("Call list: every column and filter is still there, plus the Fit pill, the Fit filter and the opener", () => {
  const thead = CALLS.slice(CALLS.indexOf("<thead"), CALLS.indexOf("</thead>"));
  const cols = [...thead.matchAll(/<th className="px-3 py-2">([^<]+)<\/th>/g)].map((m) => m[1]);
  assert.deepEqual(cols, ["Who", "Phone and email", "Score", "Lifecycle status", "Why now", "Call", "From", "How did it go?"]);
  for (const label of ["Workflow", "Source or saved search", "Score", "Lifecycle status", "Due", "Priority", "Tag", "Fit"]) {
    assert.ok(CALLS.includes(`<FilterSelect label="${label}"`), `filter: ${label}`);
  }
  assert.ok(CALLS.includes("Score at least"));
  assert.ok(CALLS.includes("Sort by"));
  assert.match(CALLS, /<FitPill fit=\{t\.fit\} \/>/);
  assert.match(CALLS, /<Opener fit=\{t\.fit\} \/>/);
  assert.match(CALLS, /Open the call with/);
  // The Fit filter is kept in the address like the others.
  assert.match(CALL_LIB, /tag: "tag", fit: "fit",/);
});
