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
