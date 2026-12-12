// chatDocuments.ts - what a chat made, as documents (approved mockup walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html,
// decisions 3 and 6; Brandon 20 Nov 2026: "Most people don't care about the how she did this so that right pane can be
// multi-purpose. The left pane stays, same with the middle that will also be able to have the buttons and clickable
// documents." And, on his December posts the same day: "I just need the article to be like this is done preview it and
// it pulls up a preview this is unreadable").
//
// The model, for EVERY Ask IDA chat:
//   middle   each thing IDA made is one small document card (number, title, type, date, status; Preview and Approve).
//            Never a full preview stacked in the conversation.
//   right    one pane, three buttons: Documents (default: everything this chat made, each opening its preview) |
//            How IDA did this | Hide. An opened document has All documents, Back and Next, and its own buttons.
//   phone    the pane is the whole screen while a document is open.
//
// PURE: no React, no fetch.
import { formatInZone, type PlanItem } from "./agentKnowledge";
import { SHAPE_WORDS, shapeOf } from "./chatPreview";

/** The pane's hide setting for the Documents list (every chat's pieces), kept apart from any one chat's. */
export const DOCS_LIST_KEY = "list:documents";

export const PANE_WORDS = Object.freeze({
  docs: "Documents",
  how: "How IDA did this",
  // The plan interview's own tab (approved mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT v6): waiting, running, done, after this.
  prog: "What's happening",
  hide: "Hide",
  show: "Documents",
  all: "All documents",
  back: "Back",
  next: "Next",
  preview: "Preview",
  approve: "Approve",
  change: "Change it",
  download: "Download",
  empty: "Documents from this chat show here: drafts, a newsletter, your brief, your plan. Ask IDA for one and it lands here. Every chat's pieces are together under Documents on the left.",
  closePhone: "Back to the chat",
  // ask-ida-owner-words-1208 (8 Dec 2026): "can you clear the documents section for anything that has been approved".
  hideDone: "Hide approved and sent",
  showAll: "Show all",
  // Codex r12 write-this-months-posts: which documents this request made and which were already there.
  originNew: "New from this request",
  originEarlier: "Was already there",
});

/** "3 approved or sent are hidden." under the list while they are. PURE. */
export function hiddenWords(n: number): string {
  return n ? `${n} approved or sent ${n === 1 ? "is" : "are"} hidden.` : "";
}

/**
 * The hidden ones named, with their state in the same words the cards use (Codex r13 what-needs-me-content and
 * documents-panel-clear-approved: "1 approved or sent hidden" did not say which). PURE.
 */
export function hiddenNamed(docs: ReadonlyArray<Pick<ChatDoc, "title" | "status">>): string {
  if (!docs.length) return "";
  return `${docs.length} approved or sent ${docs.length === 1 ? "is" : "are"} hidden: ${docs.map((d) => `"${d.title}" (${d.status})`).join("; ")}.`;
}

/** A document that is done: approved (goes out on its date), sent or went out. Nothing else is ever hidden. PURE. */
export function isDoneDoc(d: Pick<ChatDoc, "tone">): boolean {
  return d.tone === "ok";
}

/** The list the pane shows: all, or without the done ones. PURE. */
export function visibleDocs<T extends Pick<ChatDoc, "tone">>(docs: ReadonlyArray<T>, hideDone: boolean): T[] {
  return hideDone ? docs.filter((d) => !isDoneDoc(d)) : [...docs];
}

/** The pane's hide setting: kept per chat in this browser, and said by IDA in the chat; the newer one wins. */
export interface DocsHide { hide: boolean; at: number }

/** The newer of two hide settings (null: none). PURE. */
export function newerHide(a: DocsHide | null, b: DocsHide | null): DocsHide | null {
  if (!a) return b;
  if (!b) return a;
  return b.at >= a.at ? b : a;
}

/** The documents as IDA reads them with a message (titles and status only; at most 60). PURE. */
export function documentsState(docs: ReadonlyArray<ChatDoc>, hideDone: boolean): Array<{ title: string; status: string; done: boolean; hidden: boolean }> {
  return docs.slice(0, 60).map((d) => ({ title: d.title.slice(0, 160), status: d.status.slice(0, 80), done: isDoneDoc(d), hidden: hideDone && isDoneDoc(d) }));
}

export type PaneTab = "docs" | "prog" | "how";

/** One thing a chat made. `key` is stable for the thing itself (a draft, an issue, a brief), not for the card. */
export interface ChatDoc {
  key: string;
  title: string;
  /** "Blog post", "Social post", "Reel", "Carousel", "Newsletter", "Brief", "Report", "Plan". */
  type: string;
  /** The small second line: its date, or what it was made from. */
  sub: string;
  /** "Written, waiting for your yes" / "Approved, goes out Dec 4". */
  status: string;
  tone: "wait" | "ok" | "plain";
  /** The number the owner can say in the chat ("approve 3"), when it has one. */
  n?: number;
  /** Which came from the request this chat made (new) and which were already on the plan (earlier); unset when not known. */
  origin?: "new" | "earlier";
}

const shortDay = (iso: string | null, tz: string | null): string => {
  if (!iso) return "";
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "";
  try { return at.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(tz ? { timeZone: tz } : {}) }); } catch { return at.toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
};

/** A written draft's status in the owner's words. PURE. */
export function draftDocStatus(item: Pick<PlanItem, "draft_status" | "status" | "planned_at" | "published_at">, tz: string | null): { words: string; tone: ChatDoc["tone"] } {
  const s = String(item.draft_status || "");
  const day = shortDay(item.planned_at, tz);
  if (item.published_at) return { words: day ? `Went out ${day}` : "Went out", tone: "ok" };
  // A first draft waiting for the owner's notes and answers is a document too (Ask IDA pass 5, Codex what-needs-me-content:
  // IDA listed three waiting pieces, the Documents pane showed one).
  if (item.status === "questions") return { words: "First draft, waiting for your notes and answers", tone: "wait" };
  if (s === "approved" || s === "edited") return { words: day ? `Approved, goes out ${day}` : "Approved", tone: "ok" };
  if (s === "rejected") return { words: "Skipped", tone: "plain" };
  if (s === "escalated") return { words: "Held for a person to check", tone: "plain" };
  if (s === "pending") return { words: "Written, waiting for your yes", tone: "wait" };
  return { words: item.status === "drafted" ? "Written" : "Being written", tone: "plain" };
}

/** The stable key of a written draft's document. PURE. */
export const draftDocKey = (item: Pick<PlanItem, "item_id">): string => `draft:${item.item_id}`;

/** A written draft as a document. PURE. */
/**
 * The rows of a chat card that are documents: each written draft, and each first draft waiting for the owner's notes
 * and answers (read from its first draft). PURE.
 */
export function docRows(rows: ReadonlyArray<PlanItem>): PlanItem[] {
  return rows
    .filter((i) => i.status === "drafted" || (i.status === "questions" && !!(i.first_draft || "").trim()))
    .map((i) => (i.status === "questions" ? { ...i, draft_body: i.draft_body || i.first_draft || null, draft_title: i.draft_title || i.topic } : i));
}

export function draftDoc(item: PlanItem, n: number, tz: string | null, origin?: ChatDoc["origin"]): ChatDoc {
  const st = draftDocStatus(item, tz);
  return {
    key: draftDocKey(item),
    n,
    title: item.draft_title || item.topic || "Untitled",
    type: `${SHAPE_WORDS[shapeOf(item)]}${item.label ? ` · ${item.label}` : ""}`,
    sub: formatInZone(item.planned_at, tz),
    status: st.words,
    tone: st.tone,
    ...(origin ? { origin } : {}),
  };
}

/** "From this request: 2 new. Already there before: 3." over the list; null when no document says where it came from. PURE. */
export function originSummary(docs: ReadonlyArray<Pick<ChatDoc, "origin">>): string | null {
  const fresh = docs.filter((d) => d.origin === "new").length;
  const earlier = docs.filter((d) => d.origin === "earlier").length;
  if (!fresh && !earlier) return null;
  return `From this request: ${fresh} new. Already there before: ${earlier}.`;
}

/** The line on top of a month's drafts: "12 written, 3 approved, 9 waiting". PURE. */
export function monthSummary(drafts: ReadonlyArray<Pick<PlanItem, "draft_status">>): string {
  const approved = drafts.filter((d) => d.draft_status === "approved" || d.draft_status === "edited").length;
  const waiting = drafts.filter((d) => d.draft_status === "pending").length;
  const parts = [`${drafts.length} written`];
  if (approved) parts.push(`${approved} approved`);
  if (waiting) parts.push(`${waiting} waiting`);
  return parts.join(", ");
}

/** The words Change it puts in the chat's box, for the owner to finish. PURE. */
export function changeStarter(doc: Pick<ChatDoc, "n" | "title" | "type">): string {
  return doc.n ? `Change draft ${doc.n} (${doc.title}): ` : `Change the ${doc.type.toLowerCase()} "${doc.title}": `;
}

/** The document before or after the open one, or null at either end. PURE. */
export function stepDoc(docs: ReadonlyArray<Pick<ChatDoc, "key">>, openKey: string | null, dir: -1 | 1): string | null {
  const at = docs.findIndex((d) => d.key === openKey);
  if (at < 0) return null;
  return docs[at + dir]?.key ?? null;
}

/** "3 of 12", for the opened document's head. PURE. */
export function placeWords(docs: ReadonlyArray<Pick<ChatDoc, "key">>, openKey: string | null): string {
  const at = docs.findIndex((d) => d.key === openKey);
  return at < 0 ? "" : `${at + 1} of ${docs.length}`;
}

/**
 * Every owner's documents in one list, in the order the chat made them; a thing two cards both show (a draft in the
 * month card and again in "approve 3"'s card) is listed once, with its newest state. Returns the list and which owner
 * draws each document's preview (the last card that has it). PURE.
 */
export function mergeDocs(byOwner: ReadonlyArray<{ owner: string; docs: ReadonlyArray<ChatDoc> }>): { docs: ChatDoc[]; ownerOf: Record<string, string> } {
  const at = new Map<string, number>();
  const docs: ChatDoc[] = [];
  const ownerOf: Record<string, string> = {};
  for (const o of byOwner) {
    for (const d of o.docs) {
      if (at.has(d.key)) docs[at.get(d.key)!] = d;
      else { at.set(d.key, docs.length); docs.push(d); }
      ownerOf[d.key] = o.owner;
    }
  }
  return { docs, ownerOf };
}

/** The pane's width class: the list, or an opened document. PURE. */
export function paneState(o: { hidden: boolean; openKey: string | null; docs: number }): "hidden" | "list" | "reading" {
  if (o.hidden) return "hidden";
  return o.openKey ? "reading" : "list";
}
