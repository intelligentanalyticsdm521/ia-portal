// contentState.ts - what IDA's model reads about the month plan with each message, and how the chat does what it was
// asked (D-IDA-NOT-A-REAL-CHAT + D-IDA-ROUTERS-BEFORE-MODEL, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "Those chats are supposed to work just fucking like chatgpt and claude chats." He replies in
// plain words ("approve all the social posts", "make the Dec 8 post shorter", "move the Take to Dec 10"); IDA's model
// (LUMEN services/argus/doer/contentChat.js, IDA Advanced/Ultra only) maps that to the rows below and answers with a
// content_action the chat does with the owner's own sign-in (components/argus/knowledge/ContentActionCard.tsx).
//
//   contentStateOf  the months' rows, the written drafts numbered 1..N in date order (the SAME numbers as the chat's
//                   previews, lib/chatPreview.ts draftNumbers) and every other row T1..Tn
//   monthsToSend    the month shown in this chat first, then this month and next
//   movedIso        a new day for a row, keeping its time of day
//   earlierOf       an older chat's messages, for its first turn on the server
// PURE.
import { formatInZone, type PlanItem } from "./agentKnowledge";
import { draftNumbers, shapeOf } from "./chatPreview";
import { draftedRows } from "./contentPlanChat";

export interface StateRow {
  id: string; n?: number; t?: number; role: string; kind: string; label: string | null; topic: string; title: string | null;
  when: string; date: string | null; status: string; draft: string | null; yours: boolean; questions: string[];
  /** Which of its questions already have the owner's answer saved (ask-ida-pass2-1208: one at a time asks the next open one). */
  answered?: boolean[];
  /** A held draft's reason (Ask IDA pass 6): the words the check quoted and what it says to change. */
  held?: Array<{ words: string; where: string | null; fix: string | null }>;
  /** The website address once it went out (the newsletter recaps the month from these). */
  url?: string | null; published?: boolean;
}
export interface ContentState {
  shown: string | null; months: Array<{ month: string; roles: string[]; items: StateRow[] }>;
  /** The chat's Documents pane as the owner sees it (ask-ida-owner-words-1208): IDA's documents tool reads it. */
  documents?: Array<{ title: string; status: string; done: boolean; hidden: boolean }>;
  docsHidden?: boolean;
}

/** One month's rows as the model reads them. PURE. */
export function monthState(items: PlanItem[], tz: string | null): StateRow[] {
  const live = items.filter((i) => i.status !== "removed");
  const drafted = draftedRows(live);
  const nOf = new Map(draftNumbers(drafted).map((x) => [x.item.item_id, x.n]));
  const others = live.filter((i) => !nOf.has(i.item_id));
  const tOf = new Map(draftNumbers(others).map((x) => [x.item.item_id, x.n]));
  const row = (i: PlanItem): StateRow => ({
    id: i.item_id, ...(nOf.has(i.item_id) ? { n: nOf.get(i.item_id)! } : { t: tOf.get(i.item_id)! }),
    role: i.role_key || "arion.blog", kind: shapeOf(i), label: i.label || null, topic: (i.topic || "").slice(0, 160),
    title: (i.draft_title || "").slice(0, 160) || null, when: formatInZone(i.planned_at, tz), date: i.planned_at ? i.planned_at.slice(0, 10) : null,
    status: i.status, draft: i.draft_status || null, yours: !!i.owner_input,
    questions: i.status === "questions" ? (i.questions || []).map((q) => q.q).slice(0, 10) : [],
    ...(i.status === "questions" ? { answered: (i.questions || []).slice(0, 10).map((q) => !!(q.a && q.a.trim())) } : {}),
    ...(i.draft_status === "escalated" && i.draft_held && i.draft_held.length ? { held: i.draft_held } : {}),
    ...(i.published_url ? { url: i.published_url } : {}), ...(i.published_at ? { published: true } : {}),
  });
  return [...draftNumbers(drafted).map((x) => row(x.item)), ...draftNumbers(others).map((x) => row(x.item))];
}

/** The months to read: the one shown in this chat, then this month and next (at most 3). PURE. */
export function monthsToSend(shown: string | null, now: Date = new Date()): string[] {
  const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const out = [shown, ym(now), ym(new Date(now.getFullYear(), now.getMonth() + 1, 1))].filter((m): m is string => !!m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m));
  return [...new Set(out)].slice(0, 3);
}

/** The state sent with a message. PURE. */
export function contentStateOf(months: Array<{ month: string; roles: string[]; items: PlanItem[] }>, tz: string | null, shown: string | null): ContentState {
  return { shown, months: months.map((m) => ({ month: m.month, roles: m.roles, items: monthState(m.items, tz) })) };
}

/** The month the chat shows (the latest content card in it), or null. PURE. */
export function shownMonth(entries: ReadonlyArray<{ from: string; parts?: ReadonlyArray<{ type: string; month?: string }> }>): string | null {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const p = (entries[i].parts || []).find((x) => (x.type === "content_plan" || x.type === "content_action") && typeof x.month === "string");
    if (p) return p.month!;
  }
  return null;
}

/** A row moved to a new day, keeping its time of day (UTC clock, as stored). null when the day is not YYYY-MM-DD. PURE. */
export function movedIso(oldIso: string | null, day: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const time = oldIso && /T\d{2}:\d{2}/.test(oldIso) ? oldIso.slice(oldIso.indexOf("T")) : "T15:00:00.000Z";
  const out = `${day}${time}`;
  return Number.isNaN(Date.parse(out)) ? null : new Date(out).toISOString();
}

/** An older chat's messages for its first turn on the server (the last 12, words only). PURE. */
export function earlierOf(kept: ReadonlyArray<{ from: string; text?: string }> | null | undefined): Array<{ from: "you" | "ida"; text: string }> {
  return (kept || []).filter((m) => typeof m.text === "string" && m.text.trim()).slice(-12).map((m) => ({ from: m.from === "you" ? "you" : "ida", text: m.text!.slice(0, 800) }));
}

/**
 * What the chat says it did, per row. PURE. A write says how many ARION STARTED, and "Nothing was started" when none
 * did (D-IDA-WRITE-NEVER-STARTED, 7 Dec 2026: the card read "Sent to ARION to write: 0 of 2." and nothing started).
 */
export function actionDoneWords(action: string, ok: number, failed: string[], total: number, already: { ready?: number; moving?: number } = {}): string {
  const verb: Record<string, string> = { approve: "Approved", move: "Moved", remove: "Taken out", answer: "Sent your answers for", change: "Asked ARION to change", show: "Showing" };
  // ask-ida-owner-words-1208 (8 Dec 2026): a piece already at its first draft is READY, never "Nothing was started.
  // Not done: It can't be written from here." under "first draft written: your questions are below".
  const ready = already.ready || 0;
  const moving = already.moving || 0;
  const readyWords = ready === 0 ? ""
    : ready === 1 ? "The first draft is ready below: read it, add your notes, then answer its questions."
    : `${ready} first drafts are ready. The first one is below: read it, add your notes, then answer its questions; the next shows after you send it.`;
  const movingWords = moving ? `${moving} ${moving === 1 ? "is" : "are"} already written or being written.` : "";
  const head = action === "show" ? ""
    : action === "write" ? (ok > 0 ? `ARION started writing ${ok} of ${total - ready - moving}.` : ready || moving ? "" : "Nothing was started.")
    : `${verb[action] || "Done"}: ${ok} of ${total}.`;
  return [head, readyWords, movingWords, ...failed.map((f) => `Not done: ${f}`)].filter(Boolean).join(" ");
}

/** A write's rows split: still to write (a topic, or failed) and already past it (ready for the owner, or moving). PURE. */
export function writeSplit<T extends { status: string }>(rows: ReadonlyArray<T>): { send: T[]; ready: T[]; moving: T[] } {
  return {
    send: rows.filter((r) => r.status === "proposed" || r.status === "failed"),
    ready: rows.filter((r) => r.status === "questions"),
    moving: rows.filter((r) => r.status === "approved" || r.status === "drafting" || r.status === "drafted"),
  };
}

/**
 * A write card's line as the rows stand now: a kept "Nothing was started..." (saved in this browser before 8 Dec, or
 * a held row) never sits over a piece that is now at its first draft; that piece is ready. Else the kept words. PURE.
 */
export function writeResultNow(action: string, result: string | null, rows: ReadonlyArray<{ status: string }>): string | null {
  if (action !== "write" || !result || !result.startsWith("Nothing was started")) return result;
  const split = writeSplit(rows);
  if (!split.ready.length && !split.moving.length) return result;
  return actionDoneWords("write", 0, [], rows.length, { ready: split.ready.length, moving: split.moving.length });
}

/**
 * A card's line as its rows stand NOW (ask-ida-pass2-1208 item 5; Codex 8 Dec 2026: "Nothing was started" beside a card
 * "Written, waiting for your yes"). For ANY card: the server's row state wins over the words the card kept (in this
 * browser or from an older version). A "Nothing was started" or "Not done: ..." line never stands beside a row that
 * already has its first draft or is written: such lines about those rows go, and when every row is past them the line
 * says where they are. Else the kept words. PURE.
 */
export function actionLineNow(action: string, result: string | null, rows: ReadonlyArray<{ status: string; topic?: string; draft_title?: string | null; draft_status?: string | null }>): string | null {
  // A refused approve, move, change or take out names a real reason about THAT ask (a written row it could not approve):
  // it stays. The writing asks are the ones a row's own state answers.
  if (!["write", "draft", "add", "show", "questions"].includes(action)) return result;
  if (!result || !rows.length || !/^(Nothing was started|Not added)|\bNot done\b/.test(result)) return result;
  const past = rows.filter((r) => r.status === "questions" || r.status === "drafted" || r.status === "approved" || r.status === "drafting");
  if (!past.length) return result;
  const names = past.flatMap((r) => [r.topic, r.draft_title].filter((x): x is string => !!x && x.trim().length > 3).map((x) => x.toLowerCase()));
  const kept = result
    .replace(/^(Nothing was started|Not added)\.\s*/, "")
    .split(/(?=Not done: )/)
    .map((s) => s.trim())
    .filter((s) => s && !(s.startsWith("Not done: ") && (past.length === rows.length || names.some((n) => s.toLowerCase().includes(n)))));
  const still = rows.length - past.length;
  const head = rowsNowWords(past);
  return [head, ...(still ? kept : kept.filter((s) => !s.startsWith("Not done: ")))].filter(Boolean).join(" ") || head;
}

/** Where rows past "not started" are now, in one or two sentences. PURE. */
export function rowsNowWords(rows: ReadonlyArray<{ status: string; draft_status?: string | null }>): string {
  const ready = rows.filter((r) => r.status === "questions").length;
  const written = rows.filter((r) => r.status === "drafted");
  const moving = rows.filter((r) => r.status === "approved" || r.status === "drafting").length;
  const out: string[] = [];
  if (ready === 1) out.push("Its first draft is written; the questions are waiting for you.");
  else if (ready > 1) out.push(`${ready} first drafts are written; their questions are waiting for you.`);
  if (written.length) {
    const waiting = written.filter((r) => r.draft_status === "pending").length;
    out.push(written.length === 1 ? (waiting ? "Written, waiting for your yes." : "Written.") : `${written.length} written${waiting ? `, ${waiting} waiting for your yes` : ""}.`);
  }
  if (moving) out.push(moving === 1 ? "ARION is writing it now." : `ARION is writing ${moving} now.`);
  return out.join(" ");
}

/**
 * Answers given in the chat merged into the ones already saved (ask-ida-pass2-1208 item 2): a new answer fills its
 * slot, a blank never wipes a saved one, so the chat and the card's form show the same answers. PURE.
 */
/**
 * What an answer card saved, after "Saved " (ask-ida-pass4-1208, bank c05#2: notes saved from the chat said "Saved your 0
 * answers"): "your notes", "your notes and your 2 answers", "your answer to question 3", "your 2 answers". PURE.
 */
export function answerSavedWords(question: number | null, answered: number, notes: boolean): string {
  const answers = question ? `your answer to question ${question}` : answered === 1 ? "your answer" : `your ${answered} answers`;
  if (!notes) return answers;
  return question || answered > 0 ? `your notes and ${answers}` : "your notes";
}

export function mergeAnswers(saved: ReadonlyArray<{ a: string | null }>, given: ReadonlyArray<string | null | undefined>): Array<string | null> {
  return saved.map((q, i) => {
    const g = typeof given[i] === "string" ? given[i]!.trim() : "";
    return g || (q.a && q.a.trim() ? q.a.trim() : null);
  });
}

/**
 * The order a card draws its pieces waiting for the owner's words (ask-ida-pass2-1208 item 3): for a show or questions
 * card, the order IDA named them in (the piece the owner asked for first); else the writing order. PURE.
 */
export function askingOrder(action: string, named: ReadonlyArray<string>, waiting: ReadonlyArray<string>, writeOrdered: ReadonlyArray<string>): string[] {
  if (action !== "show" && action !== "questions") return writeOrdered.filter((id) => waiting.includes(id));
  return [...named.filter((id) => waiting.includes(id)), ...writeOrdered.filter((id) => waiting.includes(id) && !named.includes(id))];
}

/**
 * A short mark of an article's words (length + a 32-bit hash), kept when the owner presses Send my notes and answers,
 * so the card can tell a real rewrite from the same words coming back (pass 3: the card said "Rewritten" while the
 * text had not changed). PURE.
 */
export function bodyMark(md: string | null | undefined): string {
  const s = String(md || "").replace(/\s+/g, " ").trim();
  let h = 0;
  for (let k = 0; k < s.length; k++) h = (Math.imul(h, 31) + s.charCodeAt(k)) | 0;
  return `${s.length}:${(h >>> 0).toString(36)}`;
}

/** After a Send: "changed" (a real rewrite), "same" (the words came back unchanged), "unknown" (sent before marks were kept). PURE. */
export function rewriteOutcome(markAtSend: string | null | undefined, bodyNow: string | null | undefined): "changed" | "same" | "unknown" {
  if (!markAtSend) return "unknown";
  return bodyMark(bodyNow) === markAtSend ? "same" : "changed";
}

/**
 * A note the writer left out because it was an offer that is not one the owner has allowed (Codex r11 notes-then-answers:
 * "no direct way to say where to add it"): the words and the place, Your business > Offers you allow. Adding it there never
 * approves a draft. PURE.
 */
export const OFFER_FIX_ROUTE = "/app/settings/your-business#offersAllowed";
export const OFFER_FIX_LABEL = "Open Offers you allow";
export const OFFER_FIX_WORDS = "To use an offer like that, add it under Offers you allow in Settings > Your business. Adding it there does not approve this draft; you still press Approve.";
export function offerFixOf(left: string | null | undefined): boolean {
  return /\boffers?\b/i.test(String(left || ""));
}

/** What the writer left out, in plain words: "the approved offers (list)" is "the offers you allow" (Codex r13 notes-then-answers). PURE. */
export function plainLeftOut(left: string | null | undefined): string {
  return String(left || "").replace(/\b(?:in )?your approved offers?(?: list)?\b/gi, "in the offers you allow").replace(/\b(?:the )?approved offers?(?: list)?\b/gi, "the offers you allow");
}

/** The line for a rewrite that came back with the same words: say so, never "Rewritten". PURE. */
export const SAME_WORDS_LINE = "The rewrite came back with the same words, so nothing changed. Press Send my notes and answers again, or change the words yourself in the plan.";

/** "Rewritten with your notes and 2 of 7 answers." beside a rewrite (ask-ida-pass2-1208 item 4). PURE. */
export function usedWords(item: { notes?: string | null; questions?: ReadonlyArray<{ a: string | null }>; draft_left_out?: string | null }): string {
  const qs = item.questions || [];
  const n = qs.filter((q) => q.a && q.a.trim()).length;
  const bits = [item.notes && item.notes.trim() ? "your notes" : "", n ? `${n} of ${qs.length} ${qs.length === 1 ? "answer" : "answers"}` : ""].filter(Boolean);
  // What the writer could not use from the notes is said with it (Ask IDA pass 5: "(used)" read as every note applied).
  const left = item.draft_left_out ? ` ${plainLeftOut(item.draft_left_out)}` : "";
  return bits.length ? `Rewritten with ${bits.join(" and ")} (used).${left}` : `Rewritten.${left}`;
}

/**
 * The window event a content card sends after it changed a row (an answer saved from the chat, answers sent, a date
 * moved): every content card in the chat reads its rows again, so the card's form and the chat agree. detail = item id.
 */
export const CONTENT_CHANGED = "ida-content-changed";

/** The day a new piece goes on the plan, at ARION's own default hour (15:00 UTC). null for no day. PURE. */
export function plannedAtOf(day: string | null | undefined): string | null {
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T15:00:00.000Z`)) ? `${day}T15:00:00.000Z` : null;
}

/** "Put it on Thu Dec 17": the button for a piece asked for in the chat that is not on the plan yet (J4, 9 Dec 2026). PURE. */
export function putItOnWords(day: string | null | undefined): string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return "Put it on the plan";
  const d = new Date(`${day}T15:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return "Put it on the plan";
  return `Put it on ${d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).replace(",", "")}`;
}

/** Asks the owner presses on the card first (test bank B8/B9): approve and take out are never done by words alone. PURE. */
export function needsPress(action: string): boolean {
  return action === "approve" || action === "remove";
}

/** The card's question and its button while it waits for the owner's press. PURE. */
export function pressWords(action: string, n: number): { ask: string; yes: string } {
  const what = n === 1 ? "this one" : `these ${n}`;
  return action === "approve"
    ? { ask: `Approve ${what}? Each goes out on its planned date.`, yes: n === 1 ? "Approve" : `Approve ${n}` }
    : { ask: `Take ${what} out of the plan? A written draft is skipped; nothing is deleted from Needs you.`, yes: n === 1 ? "Take out" : `Take out ${n}` };
}

/** The line after the owner's Not now (never "Not done" beside a written row, ask-ida-pass2-1208 item 5). PURE. */
export function notNowWords(action: string): string {
  return action === "approve" ? "Not approved: you said not now." : "Kept in the plan: you said not now.";
}

/** How long a content card from IDA may still do its ask when it is first drawn (another device, a later visit: no). */
export const ACTION_FRESH_MS = 15 * 60_000;

/**
 * Whether a content card does its ask now. A card carries when IDA made it (at); drawn later (another browser, the
 * chat opened the next day) it only shows the rows, never does the ask again (8 Dec 2026: the 7 Dec write card ran
 * again in another browser and said "Nothing was started"). A card without at (made before) keeps the old rule. PURE.
 */
export function actionIsFresh(at: string | null | undefined, now = Date.now()): boolean {
  if (!at) return true;
  const t = Date.parse(at);
  return Number.isNaN(t) ? false : now - t < ACTION_FRESH_MS;
}

/** The card's rows still on their way to a draft (waiting their turn, or being written): the card reads again while any is. PURE. */
export function writingRows<T extends { status: string }>(rows: ReadonlyArray<T>): T[] {
  return rows.filter((r) => r.status === "approved" || r.status === "drafting");
}

/** One row's state in plain words (the write card's line under each topic). PURE. */
export function rowStateWords(status: string, error: string | null | undefined): string {
  if (status === "removed") return "taken out of the plan";
  if (status === "proposed") return "topic only, nothing written yet";
  if (status === "approved") return "waiting its turn: ARION writes one piece at a time";
  if (status === "drafting") return "ARION is writing it now";
  if (status === "questions") return "first draft written: your questions are below";
  if (status === "failed") return `couldn't be written. ${error || "Ask again to try once more."}`.trim();
  return "written";
}

/**
 * A refusal in plain words, never a code (20 Nov click on Cold Start as its consultant: "Not done: Three Lawn Care Tips
 * Before Winter: tenant_admin_required"). PURE.
 */
export function actionErrorWords(raw: string): string {
  const t = String(raw || "").trim();
  if (/tenant_admin_required|admin_required|forbidden|not_admin/i.test(t)) return "only the business's owner or an admin can do that, so it wasn't done (a consultant or a team member can look but not change it).";
  if (/^[a-z0-9_.-]+$/i.test(t) && t.includes("_")) return "ARION couldn't do that just now, so nothing was changed. Try again in a minute.";
  return t || "ARION couldn't do that just now, so nothing was changed.";
}
