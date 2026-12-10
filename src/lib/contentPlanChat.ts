// contentPlanChat.ts - the month plan IN Ask IDA's chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "I should just be able to tell IDA in the chat to do my posts and instead she sent a
// plan December and I had to hit approve there then it did nothing, I clicked on the plan link and it took me
// to agents and plan and now ARION is spinning." The approved Ask IDA chat (walks/MOCKUP_ASK_IDA_CHAT_2026-11-10)
// shows IDA doing the work in the chat and where each part went. After his yes the turn carries a
// content_plan part ({ month, roles }); components/argus/knowledge/ContentPlanChatCard.tsx draws it from
// ARION's own plan API (the Plan tab's calls), and this file is its pure half:
//   progressLines   "Planning January 2027: Blog Posts... done, 15 posts. Social Media... planning" (never idle)
//   keptByDefault   the rows Write these drafts sends unless the owner unticks Keep (a Take row waits for its topic)
//   takeRows        the rows of the owner's Take series (their label names an owner's Take)
//   pollsNow        the card reads again while something is moving (planning, writing, rewriting)
// PURE: no React, no fetch.
import { keptItems, monthWords, writableIds, type PlanItem } from "./agentKnowledge";

export const CHAT_POLL_MS = 4_000;
/** Stop reading after this long; the card says where to look. */
export const CHAT_POLL_GIVE_UP_MS = 30 * 60_000;

export type RoleState = "waiting" | "planning" | "done" | "failed";
export interface PlanRunRole { roleKey: string; name: string; state: RoleState; rows: number | null; words: string | null }
/** What ARION is planning for the month (arion-api planMonthDoor.planStatus), or null. */
export interface PlanRunStatus { running: boolean; source: string | null; startedAt: string | null; finishedAt: string | null; roles: PlanRunRole[] }

const ROLE_NAMES: Readonly<Record<string, string>> = Object.freeze({ "arion.blog": "Blog Posts", "arion.social": "Social Media" });
export const roleName = (roleKey: string): string => ROLE_NAMES[roleKey] || roleKey;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);
const s = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const unwrapData = (body: unknown): unknown => (isRec(body) && "data" in body ? body.data : body);
const STATES: readonly RoleState[] = ["waiting", "planning", "done", "failed"];

/** The line arion-api says when the month is planned before its automatic run ("You're doing December early..."), or null. PURE. */
export function readEarlyNote(body: unknown): string | null {
  const d = unwrapData(body);
  return isRec(d) && s(d.early_note) ? s(d.early_note) : null;
}

/** The notes ARION's propose answer carries for the owner ("Planned from the standard set ..."). PURE. */
export function readPlanNotes(body: unknown): string[] {
  const d = unwrapData(body);
  return isRec(d) && Array.isArray(d.notes) ? d.notes.map(s).filter(Boolean) : [];
}

/** GET /arion/content-plan's planning, read leniently. null when there is none. PURE. */
export function readPlanStatus(body: unknown): PlanRunStatus | null {
  const d = unwrapData(body);
  const p = isRec(d) ? d.planning : null;
  if (!isRec(p) || !Array.isArray(p.roles)) return null;
  const roles = p.roles.map((r): PlanRunRole | null => {
    if (!isRec(r) || !s(r.roleKey)) return null;
    const state = STATES.includes(r.state as RoleState) ? (r.state as RoleState) : "waiting";
    return { roleKey: s(r.roleKey), name: s(r.name) || roleName(s(r.roleKey)), state, rows: typeof r.rows === "number" ? r.rows : null, words: s(r.words) || null };
  }).filter((r): r is PlanRunRole => !!r);
  return { running: p.running === true, source: s(p.source) || null, startedAt: s(p.started_at) || null, finishedAt: s(p.finished_at) || null, roles };
}

export interface ProgressLine { roleKey: string; name: string; state: RoleState | "none"; text: string }

/**
 * One line per plan asked for: from what ARION says it is doing, else from the rows already there.
 * "none": nothing is planning and no row is there (the server lost the run, or it was never started). PURE.
 */
export function progressLines(roles: string[], status: PlanRunStatus | null, itemsByRole: Record<string, PlanItem[] | null | undefined>): ProgressLine[] {
  return roles.map((roleKey) => {
    const name = roleName(roleKey);
    const said = status?.roles.find((r) => r.roleKey === roleKey) || null;
    const rows = keptItems(itemsByRole[roleKey] || []).length;
    if (said?.state === "planning") return { roleKey, name, state: "planning", text: `${name}... planning now` };
    if (said?.state === "waiting") return { roleKey, name, state: "waiting", text: `${name}... next` };
    if (said?.state === "failed") return { roleKey, name, state: "failed", text: `${name}... couldn't plan it. ${said.words || "Try again in a minute."}` };
    if (said?.state === "done" || rows > 0) {
      const n = rows || said?.rows || 0;
      return { roleKey, name, state: "done", text: `${name}... done, ${n} ${n === 1 ? "post" : "posts"}.` };
    }
    return { roleKey, name, state: "none", text: `${name}... nothing planned yet.` };
  });
}

/** The heading over the lines: "Planning January 2027" while it plans, "January 2027 is planned" after. PURE. */
export function progressHead(month: string, lines: ProgressLine[]): string {
  const busy = lines.some((l) => l.state === "planning" || l.state === "waiting");
  if (busy) return `Planning ${monthWords(month)}`;
  if (lines.every((l) => l.state === "done")) return `${monthWords(month)} is planned`;
  return `${monthWords(month)}`;
}

/** A row of the owner's Take series ("Brandon's Take"), never the Social post that promotes it ("... Take day"). PURE. */
export function isTakeRow(item: Pick<PlanItem, "label" | "role_key">): boolean {
  const label = String(item.label || "").replace(/’/g, "'");
  return /'s take\b/i.test(label) && !/\btake[- ]?day\b/i.test(label) && item.role_key !== "arion.social";
}

/** The Take rows still open to a topic (proposed), in date order. PURE. */
export function takeRows(items: PlanItem[]): PlanItem[] {
  return items.filter((i) => i.status === "proposed" && isTakeRow(i)).sort((a, b) => (Date.parse(a.planned_at || "") || 0) - (Date.parse(b.planned_at || "") || 0));
}

/** The rows Write these drafts sends unless unticked: the writable ones, minus Take rows whose topic is not picked yet. PURE. */
export function keptByDefault(items: PlanItem[], takesPicked: boolean): string[] {
  const ids = new Set(writableIds(items));
  return items.filter((i) => ids.has(i.item_id) && (takesPicked || !(i.status === "proposed" && isTakeRow(i)))).map((i) => i.item_id);
}

/** The month's Take topics (GET/POST /arion/content-plan/take-topics), read leniently. PURE. */
export interface TakeTopics { ready: boolean; options: Array<{ title: string; keyword: string; angle: string }>; picked: number[] | null; slots: number | null; label: string | null }
export function readTakeTopics(body: unknown): TakeTopics {
  const d = unwrapData(body);
  const o = isRec(d) ? d : {};
  const options = (Array.isArray(o.options) ? o.options : []).map((x) => (isRec(x) && s(x.title) ? { title: s(x.title), keyword: s(x.keyword), angle: s(x.angle) } : null))
    .filter((x): x is { title: string; keyword: string; angle: string } => !!x);
  const picked = Array.isArray(o.picked) ? o.picked.filter((n): n is number => Number.isInteger(n)) : null;
  return { ready: o.ready !== false, options, picked: picked && picked.length ? picked : null, slots: typeof o.slots === "number" ? o.slots : null, label: s(o.label) || null };
}

export const TAKE_PICK = Object.freeze({ min: 2, max: 3 });
/** "Use these 2 topics" once 2 or 3 are ticked, else what is missing. PURE. */
export function takePickWords(n: number): { ok: boolean; words: string } {
  if (n < TAKE_PICK.min) return { ok: false, words: `Pick ${TAKE_PICK.min} or ${TAKE_PICK.max} topics` };
  if (n > TAKE_PICK.max) return { ok: false, words: `Pick at most ${TAKE_PICK.max}` };
  return { ok: true, words: `Use these ${n} topics` };
}

/** The rows waiting for the owner's answers. PURE. */
export function askingRows(items: PlanItem[]): PlanItem[] {
  return items.filter((i) => i.status === "questions" && (i.questions || []).length > 0);
}

/** The rows written (a draft waits in Needs you). PURE. */
export function draftedRows(items: PlanItem[]): PlanItem[] {
  return items.filter((i) => i.status === "drafted");
}

/** Read again while ARION is planning, or a row is being written or rewritten. PURE. */
export function pollsNow(status: PlanRunStatus | null, items: PlanItem[]): boolean {
  if (status?.running) return true;
  return items.some((i) => i.status === "approved" || i.status === "drafting");
}

/** The words for Write these drafts' answer: how many started, and why any were held back. PURE. */
export function writeAnswerWords(body: unknown): { started: number; held: string[] } {
  const d = unwrapData(body);
  const o = isRec(d) ? d : {};
  const started = Array.isArray(o.accepted) ? o.accepted.length : 0;
  const held = [...new Set((Array.isArray(o.refused) ? o.refused : []).map((r) => (isRec(r) ? s(r.words) : "")).filter(Boolean))];
  return { started, held };
}

/** POST /arion/content-plan/piece's answer: the new row, its month, how many started and why not. PURE. */
export function readPieceAnswer(body: unknown): { itemId: string | null; month: string | null; started: number; held: string[] } {
  const d = unwrapData(body);
  const o = isRec(d) ? d : {};
  const w = writeAnswerWords(body);
  const id = s(o.item_id);
  return { itemId: id && /^[0-9a-f-]{36}$/i.test(id) ? id.toLowerCase() : null, month: /^\d{4}-\d{2}$/.test(s(o.month)) ? s(o.month) : null, started: typeof o.started === "number" ? o.started : w.started, held: w.held };
}

/** The role's Needs you and Plan tab (the Portal's agent page). */
export const roleTab = (roleKey: string, tab: "plan" | "needs"): string => `/app/services/argus_agent_arion?role=${encodeURIComponent(roleKey)}&tab=${tab}`;

/**
 * Say what it is (Brandon, 20 Nov 2026: "is this just the topics? Why doesn't it say that"): until a draft is
 * written the list is topics, nothing more. PURE.
 */
export function planHeading(month: string, items: PlanItem[]): string {
  const written = items.filter((i) => ["questions", "drafted"].includes(i.status) || !!i.output_id).length;
  if (!written) return `Topics for ${monthWords(month)}: nothing is written yet`;
  return `${monthWords(month)}: ${written} of ${keptItems(items).length} written so far`;
}

/** The order Write these drafts sends the rows: the pieces that need the owner's words first (their questions come soonest), then by date. PURE. */
export function writeOrder(ids: string[], items: PlanItem[]): string[] {
  const at = (id: string) => items.find((i) => i.item_id === id);
  return [...ids].sort((a, b) => {
    const A = at(a); const B = at(b);
    const oa = A?.owner_input ? 0 : 1; const ob = B?.owner_input ? 0 : 1;
    if (oa !== ob) return oa - ob;
    return (Date.parse(A?.planned_at || "") || 0) - (Date.parse(B?.planned_at || "") || 0);
  });
}

/** The pieces that need the owner's words, in the order they are asked (one at a time in the chat). PURE. */
export function ownerPieces(items: PlanItem[], sent: string[]): PlanItem[] {
  return writeOrder(sent, items).map((id) => items.find((i) => i.item_id === id)).filter((i): i is PlanItem => !!i && !!i.owner_input);
}

/** A draft's words cut for the chat (the whole draft opens with Show all). PURE. */
export function draftExcerpt(body: string | null | undefined, max = 700): { text: string; cut: boolean } {
  const t = String(body || "").trim();
  return t.length > max ? { text: `${t.slice(0, max).trimEnd()}...`, cut: true } : { text: t, cut: false };
}
