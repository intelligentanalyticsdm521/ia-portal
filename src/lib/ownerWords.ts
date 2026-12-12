// ownerWords.ts - a piece that needs the owner's own words, in Ask IDA's chat (ask-ida-owner-words-1208, 8 Dec 2026).
//
// Brandon, 8 Dec 2026 (IA production): "you sent me questions but you didn't send me any of the articles. Can you
// please write the articles first for me to read and add notes then send me the questions for the articles.
// Preferably one article > notes > questions | second article > notes > questions in that output order". So the card
// (QuestionsBox) shows, one piece at a time: the first draft as a readable article, "Your notes on this draft", then
// the questions with ONE number each, then "Send my notes and answers".
//
//   ownerDraftHtml   the first draft's markdown as safe HTML (draftPreview.markdownToHtml: every word escaped, only web
//                    links), with each "[Brandon: your personal hook goes here ...]" drawn as a highlighted prompt
//   questionWords    a question without a number it may already carry ("1. Of the three ..." read "1. 1. Of ...")
//   ownerSendWords   the button and the count under it
// PURE.
import { markdownToHtml } from "./draftPreview";

export const OWNER_WORDS = Object.freeze({
  draftHead: "The first draft",
  notesHead: "Your notes on this draft",
  notesHint: "What to change, cut or add. ARION follows your notes when it rewrites the piece.",
  questionsHead: "Then your questions",
  slotLead: "For you:",
  send: "Send my notes and answers",
  sending: "Sending...",
  noDraft: "The first draft isn't here yet. ARION writes it before the questions; read the plan again in a minute.",
  // ask-ida-pass2-1208: the article one tap away, another piece one tap away, one question at a time in the chat.
  readArticle: "Read the article",
  hideArticle: "Hide the article",
  // Codex r11 take-drafts-readable: a long article does not sit in the chat column; its start does, with this button.
  readWhole: "Read the whole article",
  // Codex r13: the whole article is in the chat; the Documents panel is a second place to read it, beside the chat.
  openInDocuments: "Open it in Documents",
  // Codex r12 notes-then-answers: one press from the article to the notes and answers.
  writeNotes: "Write your notes",
  // Codex r11 notes-then-answers: the notes and the questions are one step.
  wordsHead: "Your notes and answers",
  readNow: "Read it now",
  answerInChat: "Answer it in the chat box below. IDA saves it here with the others; nothing is sent until you press Send my notes and answers.",
  rewriting: "ARION is rewriting it with your notes and answers.",
  newVersion: "The new version",
});

/**
 * The line after "Still writing (N s)..." (Ask IDA pass 5, Codex 8 Dec 2026 notes-then-answers: at 39 s the card still
 * said only "It shows here when it's done", with no word of how long or what to do). A rewrite takes about a minute;
 * past 90 seconds the card says it is taking longer and that the owner can leave. PURE.
 */
export function rewriteWaitWords(seconds: number): string {
  return seconds > 90
    ? "It's taking longer than usual. You can leave this chat: the new version shows here, and in Needs you, when it's done."
    : `${seconds ? `${seconds} s so far. ` : ""}A rewrite usually takes under a minute. It shows here when it's done.`;
}

/** The prompt line ARION leaves where the owner's part goes ("[Brandon: your personal hook goes here ...]"). */
const SLOT = /\[([^\]\n]{6,600})\]/g;

/**
 * The first draft as HTML for the chat, with the owner's places marked. Brackets left after markdown links were made
 * are the draft's prompts for the owner (a markdown link is already an <a> by then). PURE.
 */
export function ownerDraftHtml(md: string | null | undefined): string {
  const html = markdownToHtml(md);
  return html.replace(SLOT, (_m, inner: string) => {
    const words = inner.replace(/^\s*(?:[A-Z][\w'’.-]{0,40}\s*:\s*)/, "").trim();
    return `<mark class="ida-owner-slot" data-owner-slot><b>${OWNER_WORDS.slotLead}</b> ${words}</mark>`;
  });
}

/** How many places in the draft wait for the owner's words. PURE. */
export function ownerSlotCount(md: string | null | undefined): number {
  return (ownerDraftHtml(md).match(/data-owner-slot/g) || []).length;
}

/**
 * The start of an article for the chat: whole paragraphs up to about `max` characters (the first paragraph cut at a sentence
 * when it alone is longer), and whether anything was left out. PURE.
 */
export function articleStart(md: string | null | undefined, max = 700): { md: string; cut: boolean } {
  const text = String(md || "").trim();
  if (text.length <= max) return { md: text, cut: false };
  const paras = text.split(/\n{2,}/);
  let out = "";
  for (const p of paras) {
    if (out && out.length + p.length + 2 > max) break;
    out += `${out ? "\n\n" : ""}${p}`;
    if (out.length >= max) break;
  }
  if (out.length > max * 1.4) {
    const head = out.slice(0, max);
    const at = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "), head.lastIndexOf("! "));
    out = at > max * 0.4 ? head.slice(0, at + 1) : head.replace(/\s+\S*$/, "");
  }
  // Never end on a heading with nothing under it.
  out = out.replace(/(\n+|^)#{1,6} [^\n]*$/, "").trimEnd();
  return { md: out, cut: out.length < text.length };
}

/** A question as shown under its one number: any number or bullet it already starts with is dropped. PURE. */
export function questionWords(q: string | null | undefined): string {
  const s = String(q || "").replace(/^\s*(?:(?:\d+\s*[.)]\s*)+|[-*•]\s+)/, "").trim();
  // A question stored without its question mark (IA's Dec 11 piece, 8 Dec 2026: "What's one quiet win ... noticed it")
  // gets it back; anything already ending in punctuation, or not asked as a question, stays as written.
  if (!s || /[.?!:)"'”]$/.test(s) || s.split(/\s+/).length < 3) return s;
  const QW = "what|what's|whats|how|why|who|whom|whose|which|when|where|is|are|was|were|do|does|did|can|could|would|should|will|have|has|had";
  // Asked at the start ("What's one quiet win...") or after a lead-in and a comma ("Looking back at the year, what word...").
  return new RegExp(`^(${QW}|any|anything|tell me|in your)\\b|,\\s*(${QW})\\b`, "i").test(s) ? `${s}?` : s;
}

/** The button's count: "0 of 8 answered", "notes and 3 of 8 answered". PURE. */
export function ownerSendWords(answered: number, total: number, hasNotes: boolean): { ready: boolean; count: string } {
  const count = `${hasNotes ? "Notes and " : ""}${answered} of ${total} answered`;
  return { ready: hasNotes || answered > 0, count: hasNotes ? count : count.charAt(0).toUpperCase() + count.slice(1) };
}

/**
 * Which piece this is: "piece 2 of 2" counts the owner's pieces this card covers that are already past their
 * questions (sent) before the one asked now. PURE.
 */
export function ownerPieceStep(rows: ReadonlyArray<{ item_id: string; owner_input?: boolean; status: string }>, currentId: string): { step: number; total: number } {
  const mine = rows.filter((r) => r.owner_input);
  const total = Math.max(1, mine.length);
  const done = mine.filter((r) => r.item_id !== currentId && r.status !== "questions" && r.status !== "proposed").length;
  return { step: Math.min(total, done + 1), total };
}

/** ", ending with Brandon's Take" for a Take series piece (the rewrite's closing section), else "". PURE. */
export function takeEnding(label: string | null | undefined): string {
  const l = String(label || "").replace(/’/g, "'").trim();
  return /'s take\b/i.test(l) && !/take[- ]?day/i.test(l) ? `, ending with ${l}` : "";
}
