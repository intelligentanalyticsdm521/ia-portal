// ask-ida-pass9-1209 (9 Dec 2026; Codex content r13 + general r10). Each test goes red when its fix is reverted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DO_SLOW_MS, DO_STILL_WORKING, DO_TRY_AGAIN, readPart } from "../src/lib/argusDo.ts";
import { OWNER_WORDS } from "../src/lib/ownerWords.ts";
import { hiddenNamed, DOCS_LIST_KEY, PANE_WORDS } from "../src/lib/chatDocuments.ts";
import { plainLeftOut, usedWords } from "../src/lib/contentState.ts";
import { planPreviewHref } from "../src/lib/contentPlanLinks.ts";
import { dayAtPoint } from "../src/lib/calendarDay.ts";
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("pass9 1 what-needs-me-content: a send that hears nothing in 20 s says Still working, a failure offers Try again, the question stays above a tall answer", () => {
  assert.equal(DO_SLOW_MS, 20000);
  assert.match(DO_STILL_WORKING, /^Still working/);
  assert.equal(DO_TRY_AGAIN, "Try again");
  const s = src("src/components/argus/do/ArgusDoChat.tsx");
  assert.match(s, /window\.setTimeout\(\(\) => setSlow\(true\), DO_SLOW_MS\)/);
  assert.match(s, /slow \? DO_STILL_WORKING : DO_BUSY_WORDS/);
  assert.match(s, /data-do-try-again/);
  assert.match(s, /e\.tone === "bad" && lastQuestion/);
  // The pass 8 scroll (tall answers open at their first line) keeps the question that was asked in view above it.
  assert.match(s, /mine\.previousElementSibling/);
  assert.match(s, /asked\.hasAttribute\("data-do-you"\)/);
  assert.match(s, /mine\.offsetHeight > box\.clientHeight \* 0\.85/, "pass 8's tall-answer scroll is still there");
});

test("pass9 2 Documents: each card says its state in words a screen reader reads, and the hidden ones are named", () => {
  const pane = src("src/components/ida/ChatPane.tsx");
  assert.match(pane, /aria-label=\{`\$\{previewLabel\}: \$\{doc\.title\}\. \$\{doc\.status\}`\}/);
  assert.equal(
    hiddenNamed([{ title: "Snow mold", status: "Approved, goes out Dec 21" }]),
    '1 approved or sent is hidden: "Snow mold" (Approved, goes out Dec 21).',
  );
  assert.equal(hiddenNamed([{ title: "A", status: "Went out Dec 1" }, { title: "B", status: "Approved" }]), '2 approved or sent are hidden: "A" (Went out Dec 1); "B" (Approved).');
  assert.equal(hiddenNamed([]), "");
  assert.match(pane, /hiddenNamed\(hiddenDocs\)/);
});

test("pass9 3 ask-again / take-drafts: the first draft is whole in the chat, Write your notes under it, the panel is a second place", () => {
  const s = src("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(s, /data-plan-article-whole/);
  assert.doesNotMatch(s, /articleStart\(item\.first_draft\)/, "no cut-off excerpt");
  assert.match(s, /ownerDraftHtml\(item\.first_draft\)/);
  assert.match(s, /data-plan-write-notes/);
  assert.match(s, /data-plan-read-whole/, "pass 7's button to the panel stays");
  assert.equal(OWNER_WORDS.openInDocuments, "Open it in Documents");
});

test("pass9 5 documents-panel-clear-approved: the request acts on the Documents list, says which scope, names what it hid", () => {
  assert.equal(DOCS_LIST_KEY, "list:documents");
  assert.match(PANE_WORDS.empty, /Every chat's pieces are together under Documents on the left/);
  const p = readPart({ type: "docs_filter", hide: true, titles: [], at: null, scope: "all" });
  assert.equal(p.scope, "all");
  assert.equal(readPart({ type: "docs_filter", hide: true, titles: ["A"], at: null }).scope, undefined);
  const pane = src("src/components/ida/ChatPane.tsx");
  assert.match(pane, /scope === "all"\) return <DocsListFilterLine/);
  assert.match(pane, /setDocsListHide\(hide/);
  const view = src("src/components/ida/IdaDocuments.tsx");
  assert.match(view, /pane\?\.hideDone/, "the Documents list itself hides the approved ones");
  assert.match(view, /data-ida-documents-hidden/);
  assert.match(src("src/pages/argus/AskArgusPage.tsx"), /view === "documents" \? DOCS_LIST_KEY/);
});

test("pass9 6 notes-then-answers: a later card for the same draft is collapsed 'Same draft as above'; offers are in plain words", () => {
  const card = src("src/components/argus/knowledge/ContentPlanChatCard.tsx");
  assert.match(card, /export const DraftClaims = createContext/);
  assert.match(card, /SAME_DRAFT_WORDS = "Same draft as above\."/);
  assert.match(src("src/components/argus/do/ArgusDoChat.tsx"), /<DraftClaims\.Provider value=\{draftClaims\}>/);
  assert.match(src("src/components/argus/knowledge/ContentActionCard.tsx"), /useFirstShow\(item\.item_id, cardId, "body"\)/);
  assert.equal(plainLeftOut("Left out from your notes: the fall aeration special is not in the approved offers list."), "Left out from your notes: the fall aeration special is not in the offers you allow.");
  assert.equal(plainLeftOut("Left out from your notes: not in the approved offers."), "Left out from your notes: not in the offers you allow.");
  assert.match(usedWords({ notes: "n", questions: [], draft_left_out: "Left out from your notes: x is not in the approved offers list." }), /offers you allow/);
});

test("pass9 7 preview-a-document: Preview is its own button on a plan row and opens the piece in Documents; Social Hub links there", () => {
  assert.equal(planPreviewHref("drafted", "abc"), "/app/services/argus_chat?view=documents&doc=abc");
  assert.equal(planPreviewHref("questions", "abc"), "/app/services/argus_chat?view=documents&doc=abc");
  assert.equal(planPreviewHref("proposed", "abc"), null);
  assert.equal(planPreviewHref("drafted", null), null);
  const row = src("src/components/argus/knowledge/ContentPlanPanel.tsx");
  assert.match(row, /data-plan-preview-button=/);
  assert.match(row, /data-plan-view-button=/, "View stays for the details");
  assert.match(src("src/components/ida/IdaDocuments.tsx"), /params\.get\("doc"\)/);
  assert.match(src("src/components/myBrand/SocialDraftsTab.tsx"), /data-drafts-open-documents/);
});

test("pass9 8 schedule-next-week: a click outside the day dialog opens the day under it; the date is the day's own button; a job chip still opens the job", () => {
  const fake = (keys) => ({ elementsFromPoint: () => keys.map((k) => ({ dataset: k ? { dayKey: k } : {} })) });
  assert.equal(dayAtPoint(1, 1, fake([null, "2026-12-15", "2026-12-16"])), "2026-12-15");
  assert.equal(dayAtPoint(1, 1, fake([null])), null);
  assert.equal(dayAtPoint(1, 1, undefined), null);
  const g = src("src/components/UnifiedCalendarGrid.tsx");
  assert.match(g, /data-day-key=\{dayKey\}/);
  assert.match(g, /data-day-open=\{dayKey\}/);
  assert.match(g, /onOutsideClick=\{\(x, y\) => \{ nextDay\.current = dayAtPoint\(x, y\); \}\}/);
  assert.match(g, /onClose=\{\(\) => \{ setOpenDay\(nextDay\.current\); nextDay\.current = null; \}\}/);
  assert.match(g, /ev\.stopPropagation\(\); onEventClick\(e\)/, "a job chip opens the job");
  assert.match(src("src/components/IadmModal.tsx"), /onOutsideClick\?\.\(e\.clientX, e\.clientY\); requestClose\(\)/);
});
