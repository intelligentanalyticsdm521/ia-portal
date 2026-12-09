// callList.ts - SPARK -> Sales -> Call list, the decisions kept PURE so test/
// imports them directly.
//
// Contract: a workflow's "Create a call task" step, or "Add to call list" (the
// Lead Inbox and the contact window), puts a row on lumen.contact_task.
//   GET  /api/v1/call-tasks?status=open        the list, hottest first
//   GET  /api/v1/call-tasks/open-for?contact_id=|lead_id=
//   POST /api/v1/call-tasks { contact_ids?, lead_ids? }   Add to call list
//   POST /api/v1/call-tasks/:id/outcome { outcome }
// A row is a contact's or a Lead Inbox lead's (kind). The list is hot first:
// highest score, then the most recent open or click, then priority, then the
// earliest due. Sort by and the filters (kept in the address) live here too.
//
// Brandon, 21 Oct 2026: "prioritized by who they should call first, meaning
// the higher the lead scores on top. Then it should be filterable by the
// Journey/Source, lead scores, etc. ... clickable so it would open their
// customer/lead modal so you can easily add notes and tags".

import { stageLabel } from "./lifecycleStages";
// 18 Nov 2026 — the lead fit check on the Call list (approved mockup screen 4):
// the Fit pill beside Score, a Fit filter, and the opener under the phone number.
import { type CallFit, type FitVerdict, FIT_LABEL, FIT_VERDICTS, normalizeCallFit } from "./leadFit";

export type CallBand = "hot" | "warm" | "cold";

export interface CallWhyNow {
  kind: "opened" | "clicked" | "found" | "asked";
  at: string;
  what: string | null;
}

export interface CallOrigin { key: string; label: string }

export interface CallTask {
  task_id: number;
  kind?: "contact" | "lead";
  contact_id: number | null;
  lead_id?: number | null;
  name: string | null;
  business: string | null;
  email?: string | null;
  phone?: string | null;
  locked?: boolean;
  score: number | null;
  band?: CallBand | null;
  lifecycle_stage?: string | null;
  tags?: string[];
  /** When they last opened or clicked (ISO), the old row's one engagement field. */
  last_engagement: string | null;
  why_now?: CallWhyNow | null;
  /** The latest note on the person (first 200 characters). */
  last_note?: { text: string; at: string | null } | null;
  due_at: string | null;
  priority: string | null;
  title?: string | null;
  flow_name: string | null;
  workflow?: CallOrigin | null;
  source?: CallOrigin | null;
  status?: string | null;
  /** 18 Nov 2026: the lead's fit (verdict, the line to open the call with, the reasons); null when there is none. */
  fit?: CallFit | null;
}

export type CallOutcome = "called" | "left_message" | "not_interested" | "booked" | "call_later";

/** The five buttons on every row, in the order they show. */
export const CALL_OUTCOMES: ReadonlyArray<{ key: CallOutcome; label: string; title: string }> = Object.freeze([
  { key: "called", label: "Called", title: "You spoke with them. The call is done." },
  { key: "left_message", label: "Left a message", title: "You left a message. The call stays on your list." },
  { key: "call_later", label: "Call later", title: "Try again in two days." },
  { key: "not_interested", label: "Not interested", title: "They said no. The call is done." },
  { key: "booked", label: "Booked", title: "They booked. Their lifecycle status moves forward and the call is done." },
]);

// 8 Dec 2026 (Brandon, Q11): "Called" can carry "follow up in N days". On a Lead Inbox lead that is the lead's
// own follow-up task (the one its window lists under Follow-ups), written through the lead's note.
/** The whole days typed, 1 to 365; null when the box is empty or not a number. PURE. */
export function followUpDaysOf(raw: string | null | undefined): number | null {
  const n = parseInt(String(raw ?? "").trim(), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(365, n) : null;
}
/** The note the follow-up rides on. PURE. */
export function calledFollowUpNote(name: string | null | undefined, days: number): string {
  return `Called ${String(name || "this lead").trim()}. Follow up in ${days} day${days === 1 ? "" : "s"}.`;
}
/** The sentence after a Called that set a follow-up. PURE. */
export function followUpSetWords(days: number, now: number = Date.now()): string {
  const due = new Date(now + days * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `Follow-up set for ${due}, in ${days} day${days === 1 ? "" : "s"}. You will find it in the lead's Follow-ups.`;
}
/** Only a Lead Inbox row can carry it: a contact row has no follow-up of this kind here. PURE. */
export const canFollowUp = (t: Pick<CallTask, "kind" | "lead_id">): boolean => t.kind === "lead" && !!t.lead_id;

/** urgent 4, high 3, normal 2, low 1, none 0 (the server's callList.priorityRank). */
export function priorityRank(p: string | null | undefined): number {
  return ({ urgent: 4, high: 3, normal: 2, low: 1 } as Record<string, number>)[String(p || "").toLowerCase()] || 0;
}

function when(v: string | null | undefined): number {
  const t = v ? Date.parse(v) : NaN;
  return Number.isFinite(t) ? t : -Infinity;
}

function engagedAt(r: CallTask): number {
  if (r.why_now && (r.why_now.kind === "opened" || r.why_now.kind === "clicked")) return when(r.why_now.at);
  return when(r.last_engagement);
}

const scoreOf = (r: CallTask) => (r.score == null ? -Infinity : Number(r.score));
const dueOf = (r: CallTask) => { const t = when(r.due_at); return t === -Infinity ? Infinity : t; };

/** Hot first: score high to low (no score last), the latest open or click, the higher priority, the earliest due. */
export function sortCallTasks(rows: CallTask[]): CallTask[] {
  return [...rows].sort((a, b) => {
    const sa = scoreOf(a), sb = scoreOf(b);
    if (sb !== sa) return sb - sa;
    const ea = engagedAt(a), eb = engagedAt(b);
    if (eb !== ea) return eb - ea;
    const pa = priorityRank(a.priority), pb = priorityRank(b.priority);
    if (pb !== pa) return pb - pa;
    const da = dueOf(a), db = dueOf(b);
    if (da !== db) return da - db;
    return a.task_id - b.task_id;
  });
}

export type CallSort = "today" | "score" | "due" | "engagement";

export const CALL_SORTS: ReadonlyArray<{ key: CallSort; label: string }> = Object.freeze([
  { key: "today", label: "Call today first" },
  { key: "score", label: "Score" },
  { key: "due", label: "Due date" },
  { key: "engagement", label: "Last engagement" },
]);

/** The order the page opens in, said in words beside the heading (Codex r4, 9 Dec 2026). */
export const CALL_TODAY_ORDER_WORDS = "Sorted by: overdue and due today first, then fit (a Not a fit person goes last), then score.";

const fitRankOf = (r: CallTask): number => {
  const v = r.fit?.verdict;
  return v === "strong" ? 0 : v === "maybe" ? 1 : v === "not_a_fit" ? 3 : 2;
};

/** Call today first: overdue and due today come before later calls; inside each, Strong, Maybe, Not checked, then Not a fit; ties keep the hot-first order. PURE. */
export function sortCallToday(rows: CallTask[], now: number = Date.now()): CallTask[] {
  const hot = sortCallTasks(rows);
  const rank = new Map(hot.map((r, i) => [r.task_id, i]));
  const bucket = (r: CallTask) => (dueBucketMatch("overdue", r.due_at, now) || dueBucketMatch("today", r.due_at, now) ? 0 : 1);
  return [...hot].sort((a, b) => bucket(a) - bucket(b) || fitRankOf(a) - fitRankOf(b) || (rank.get(a.task_id) ?? 0) - (rank.get(b.task_id) ?? 0));
}

/** Sort by: Score (the hot-first order), Due date (soonest first) or Last engagement (latest first); ties keep the hot-first order. */
export function sortBy(rows: CallTask[], sort: CallSort, now: number = Date.now()): CallTask[] {
  if (sort === "today") return sortCallToday(rows, now);
  const hot = sortCallTasks(rows);
  if (sort === "score") return hot;
  const rank = new Map(hot.map((r, i) => [r.task_id, i]));
  return [...hot].sort((a, b) => {
    if (sort === "due") {
      const da = dueOf(a), db = dueOf(b);
      if (da !== db) return da - db;
    } else {
      const ea = engagedAt(a), eb = engagedAt(b);
      if (ea !== eb) return eb - ea;
    }
    return (rank.get(a.task_id) ?? 0) - (rank.get(b.task_id) ?? 0);
  });
}

/** The heat label beside a score: the same 80 / 55 ladder the lead scorer uses. */
export function heatOf(score: number | null | undefined): { key: "hot" | "warm" | "cold" | "none"; label: string } {
  if (score == null || !Number.isFinite(Number(score))) return { key: "none", label: "No score" };
  const s = Number(score);
  if (s >= 80) return { key: "hot", label: "Hot" };
  if (s >= 55) return { key: "warm", label: "Warm" };
  return { key: "cold", label: "Cold" };
}

/** A row's pill: the band the server read (a lead's own, a contact's X / Y / Z), else the ladder. */
export function bandOfRow(r: CallTask): { key: "hot" | "warm" | "cold" | "none"; label: string } {
  if (r.band === "hot") return { key: "hot", label: "Hot" };
  if (r.band === "warm") return { key: "warm", label: "Warm" };
  if (r.band === "cold") return { key: "cold", label: "Cold" };
  return heatOf(r.score);
}

/** After an outcome: completed rows leave the open list; anything else is updated and the list re-sorted. */
export function applyOutcome(rows: CallTask[], updated: CallTask | null, taskId: number): CallTask[] {
  if (!updated || updated.status === "completed") return rows.filter((r) => r.task_id !== taskId);
  return sortCallTasks(rows.map((r) => (r.task_id === taskId ? { ...r, ...updated } : r)));
}

/** One row replaced by a fresh read of it (closing the person's window); a row gone from the answer leaves. */
export function replaceRow(rows: CallTask[], fresh: CallTask | null, taskId: number): CallTask[] {
  if (!fresh || fresh.status === "completed" || fresh.status === "cancelled") return rows.filter((r) => r.task_id !== taskId);
  return rows.map((r) => (r.task_id === taskId ? fresh : r));
}

/** The green line after a button worked. */
export function outcomeWords(outcome: CallOutcome, name: string | null): string {
  const who = name || "this contact";
  switch (outcome) {
    case "called": return `Marked ${who} as called.`;
    case "left_message": return `Noted the message for ${who}. The call stays on your list.`;
    case "call_later": return `${who} moves to two days from now.`;
    case "not_interested": return `Marked ${who} as not interested.`;
    case "booked": return `${who} is booked.`;
  }
}

/** "just now", "5 minutes ago", "3 hours ago", "yesterday", "4 days ago", then the date. */
export function agoWords(iso: string | null | undefined, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  return `on ${new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
}

/** "Why now": the person's latest engagement in one line ("Opened Email 1 2 days ago"). */
export function whyNowWords(w: CallWhyNow | null | undefined, now: number = Date.now()): string {
  if (!w) return "No opens or clicks yet";
  const ago = agoWords(w.at, now);
  switch (w.kind) {
    case "opened": return `Opened ${w.what || "an email"} ${ago}`;
    case "clicked": return `Clicked a link in ${w.what || "an email"} ${ago}`;
    case "found": return `Found ${ago}${w.what ? ` by ${w.what}` : " by a search"}`;
    case "asked": return `Asked ${ago}${w.what ? ` through ${w.what}` : ""}`;
  }
}

/** "Due today", "Overdue by 2 days", "Due tomorrow", "Due Oct 30", "No due date". */
export function dueWords(iso: string | null | undefined, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "No due date";
  const day = (x: number) => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const diff = Math.round((day(t) - day(now)) / 86400000);
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff < 0) return `Overdue by ${-diff} day${diff === -1 ? "" : "s"}`;
  return `Due ${new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export function priorityWords(p: string | null | undefined): string {
  const k = String(p || "").toLowerCase();
  return k ? `${k.charAt(0).toUpperCase()}${k.slice(1)} priority` : "";
}

// ── Filters (kept in the address: ?wf=&src=&band=&min=&stage=&due=&pri=&tag=&fit=&sort=) ──

export type DueFilter = "overdue" | "today" | "week";

export interface CallFilters {
  workflow: string | null;
  source: string | null;
  band: CallBand | "none" | null;
  minScore: number | null;
  stage: string | null;
  due: DueFilter | null;
  priority: string | null;
  tag: string | null;
  /** 18 Nov 2026: Strong fit / Maybe / Not a fit / Not checked. */
  fit: FitVerdict | null;
}

export const NO_FILTERS: CallFilters = Object.freeze({
  workflow: null, source: null, band: null, minScore: null, stage: null, due: null, priority: null, tag: null, fit: null,
}) as CallFilters;

const PARAM: Record<keyof CallFilters, string> = {
  workflow: "wf", source: "src", band: "band", minScore: "min", stage: "stage", due: "due", priority: "pri", tag: "tag", fit: "fit",
};

const BANDS = ["hot", "warm", "cold", "none"];
const DUES = ["overdue", "today", "week"];
const PRIORITIES = ["urgent", "high", "normal", "low"];

/** The filters and the sort out of the address. Anything unreadable is no filter. */
export function readFilters(search: string): { filters: CallFilters; sort: CallSort } {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const text = (k: string) => { const v = (q.get(k) || "").trim(); return v ? v.slice(0, 200) : null; };
  const pick = <T extends string>(k: string, allowed: string[]) => { const v = text(k); return v && allowed.includes(v) ? (v as T) : null; };
  const min = Number(q.get("min"));
  const sort = pick<CallSort>("sort", ["today", "score", "due", "engagement"]) || "today";
  return {
    filters: {
      workflow: text("wf"),
      source: text("src"),
      band: pick<CallBand | "none">("band", BANDS),
      minScore: q.get("min") != null && q.get("min") !== "" && Number.isFinite(min) && min >= 0 && min <= 100 ? Math.round(min) : null,
      stage: text("stage"),
      due: pick<DueFilter>("due", DUES),
      priority: pick<string>("pri", PRIORITIES),
      tag: text("tag"),
      fit: pick<FitVerdict>("fit", FIT_VERDICTS as unknown as string[]),
    },
    sort,
  };
}

/** The filters and the sort into the address (only what is set; Call today first is the default sort). */
export function writeFilters(filters: CallFilters, sort: CallSort, keep: string = ""): string {
  const q = new URLSearchParams(keep.startsWith("?") ? keep.slice(1) : keep);
  for (const k of Object.keys(PARAM) as Array<keyof CallFilters>) {
    const v = filters[k];
    if (v == null || v === "") q.delete(PARAM[k]); else q.set(PARAM[k], String(v));
  }
  if (sort && sort !== "today") q.set("sort", sort); else q.delete("sort");
  const s = q.toString();
  return s ? `?${s}` : "";
}

function startOfDay(now: number): number { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }

/** overdue: due before today; today: due today; week: due from today to the end of Sunday. */
export function dueBucketMatch(due: DueFilter, iso: string | null | undefined, now: number = Date.now()): boolean {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return false;
  const today = startOfDay(now);
  const tomorrow = today + 86400000;
  if (due === "overdue") return t < today;
  if (due === "today") return t >= today && t < tomorrow;
  const dow = new Date(today).getDay(); // 0 Sunday
  const endOfWeek = today + (dow === 0 ? 1 : 8 - dow) * 86400000;
  return t >= today && t < endOfWeek;
}

/** The Call list heading, by due status (Codex r2, 9 Dec 2026): "7 calls overdue, none due today" instead of "7 calls to make"
 *  beside Today (0) and Overdue (7). Counts open calls only; a call with no due date counts as waiting with no date. */
export function callCountWords(dues: Array<string | null | undefined>, now: number = Date.now()): string {
  const n = dues.length;
  if (n === 0) return "No calls to make";
  const overdue = dues.filter((d) => dueBucketMatch("overdue", d, now)).length;
  const today = dues.filter((d) => dueBucketMatch("today", d, now)).length;
  const later = n - overdue - today;
  const plural = (k: number) => `${k} call${k === 1 ? "" : "s"}`;
  const parts: string[] = [];
  if (overdue) parts.push(`${plural(overdue)} overdue`);
  parts.push(today ? `${today} due today` : "none due today");
  if (later) parts.push(`${later} later`);
  if (!overdue && today) return `${plural(today)} due today${later ? `, ${later} later` : ""}`;
  return parts.join(", ");
}

/** The Call list heading, answering the page's question: "Who to call today: 8 calls (7 overdue, 1 due today)". Later calls are said after. */
export function callTodayWords(dues: Array<string | null | undefined>, now: number = Date.now()): string {
  const n = dues.length;
  if (n === 0) return "Who to call today: nobody, no calls to make";
  const overdue = dues.filter((d) => dueBucketMatch("overdue", d, now)).length;
  const today = dues.filter((d) => dueBucketMatch("today", d, now)).length;
  const later = n - overdue - today;
  const call = (k: number) => `${k} call${k === 1 ? "" : "s"}`;
  const now_ = overdue + today;
  if (now_ === 0) return `Who to call today: nobody is due, ${later} later`;
  const parts = [overdue ? `${overdue} overdue` : "", today ? `${today} due today` : "none due today"].filter(Boolean);
  return `Who to call today: ${call(now_)} (${parts.join(", ")})${later ? `, ${later} later` : ""}`;
}

type Dim = keyof CallFilters;

function matches(r: CallTask, f: CallFilters, skip: Dim | null, now: number): boolean {
  if (skip !== "workflow" && f.workflow && (r.workflow?.key || "other") !== f.workflow) return false;
  if (skip !== "source" && f.source && (r.source?.key || "") !== f.source) return false;
  if (skip !== "band" && f.band && (bandOfRow(r).key) !== f.band) return false;
  if (skip !== "minScore" && f.minScore != null && !(r.score != null && Number(r.score) >= f.minScore)) return false;
  if (skip !== "stage" && f.stage && (r.lifecycle_stage || "") !== f.stage) return false;
  if (skip !== "due" && f.due && !dueBucketMatch(f.due, r.due_at, now)) return false;
  if (skip !== "priority" && f.priority && String(r.priority || "").toLowerCase() !== f.priority) return false;
  if (skip !== "tag" && f.tag && !(r.tags || []).some((t) => t.toLowerCase() === f.tag!.toLowerCase())) return false;
  if (skip !== "fit" && f.fit && r.fit?.verdict !== f.fit) return false;
  return true;
}

/** The rows every filter lets through. */
export function filterCallTasks(rows: CallTask[], f: CallFilters, now: number = Date.now()): CallTask[] {
  return rows.filter((r) => matches(r, f, null, now));
}

export interface FacetOption { value: string; label: string; count: number }

export interface CallFacets {
  workflow: FacetOption[];
  source: FacetOption[];
  band: FacetOption[];
  stage: FacetOption[];
  due: FacetOption[];
  priority: FacetOption[];
  tag: FacetOption[];
  /** 18 Nov 2026: only the verdicts some row carries, in the pill order. */
  fit: FacetOption[];
  /** How many a minimum score lets through, with the other filters. */
  minScore: number;
  /** How many each filter would show with every OTHER filter applied (the "All" count). */
  totals: Record<Exclude<Dim, "minScore">, number>;
}

function tally(rows: CallTask[], keyOf: (r: CallTask) => Array<{ value: string; label: string }>): FacetOption[] {
  const m = new Map<string, FacetOption>();
  for (const r of rows) {
    for (const { value, label } of keyOf(r)) {
      const o = m.get(value) || { value, label, count: 0 };
      o.count++;
      m.set(value, o);
    }
  }
  return [...m.values()];
}

/**
 * The count beside each choice: how many rows it would show with the other
 * filters as they are (choosing it never shows a different number).
 */
export function facetCounts(rows: CallTask[], f: CallFilters, now: number = Date.now()): CallFacets {
  const except = (d: Dim) => rows.filter((r) => matches(r, f, d, now));
  const byCount = (a: FacetOption, b: FacetOption) => b.count - a.count || a.label.localeCompare(b.label);
  const wf = except("workflow"), src = except("source"), band = except("band"), st = except("stage");
  const due = except("due"), pri = except("priority"), tag = except("tag"), fit = except("fit");
  const BAND_ORDER = ["hot", "warm", "cold", "none"];
  return {
    workflow: tally(wf, (r) => [{ value: r.workflow?.key || "other", label: r.workflow?.label || "Other" }]).sort(byCount),
    source: tally(src, (r) => (r.source ? [{ value: r.source.key, label: r.source.label }] : [])).sort(byCount),
    band: tally(band, (r) => { const b = bandOfRow(r); return [{ value: b.key, label: b.label }]; })
      .sort((a, b) => BAND_ORDER.indexOf(a.value) - BAND_ORDER.indexOf(b.value)),
    stage: tally(st, (r) => (r.lifecycle_stage ? [{ value: r.lifecycle_stage, label: stageLabel(r.lifecycle_stage) }] : [])).sort(byCount),
    due: DUES.map((d) => ({ value: d, label: d === "overdue" ? "Overdue" : d === "today" ? "Today" : "This week", count: due.filter((r) => dueBucketMatch(d as DueFilter, r.due_at, now)).length })),
    priority: tally(pri, (r) => (r.priority ? [{ value: String(r.priority).toLowerCase(), label: priorityWords(r.priority).replace(" priority", "") }] : []))
      .sort((a, b) => priorityRank(b.value) - priorityRank(a.value)),
    tag: tally(tag, (r) => (r.tags || []).map((t) => ({ value: t.toLowerCase(), label: t }))).sort(byCount),
    fit: tally(fit, (r) => (r.fit ? [{ value: r.fit.verdict, label: FIT_LABEL[r.fit.verdict] }] : []))
      .sort((a, b) => FIT_VERDICTS.indexOf(a.value as FitVerdict) - FIT_VERDICTS.indexOf(b.value as FitVerdict)),
    minScore: except("minScore").filter((r) => f.minScore == null || (r.score != null && Number(r.score) >= f.minScore)).length,
    totals: { workflow: wf.length, source: src.length, band: band.length, stage: st.length, due: due.length, priority: pri.length, tag: tag.length, fit: fit.length },
  };
}

/** How many filters are set. */
export function activeFilterCount(f: CallFilters): number {
  return (Object.keys(f) as Dim[]).filter((k) => f[k] != null && f[k] !== "").length;
}

/** One answer row, tolerant of numbers sent as strings. */
export function normalizeCallTask(o: Record<string, unknown>): CallTask {
  const num = (v: unknown): number | null => (v === null || v === undefined || v === "" ? null : Number(v));
  const str = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
  const origin = (v: unknown): CallOrigin | null => {
    if (!v || typeof v !== "object") return null;
    const x = v as Record<string, unknown>;
    return x.key ? { key: String(x.key), label: String(x.label || x.key) } : null;
  };
  const le = o.last_engagement;
  const lastAt = le && typeof le === "object" ? str((le as Record<string, unknown>).at) : str(le);
  const w = o.why_now && typeof o.why_now === "object" ? (o.why_now as Record<string, unknown>) : null;
  const kind = o.kind === "lead" ? "lead" : o.kind === "contact" ? "contact" : undefined;
  const band = o.band === "hot" || o.band === "warm" || o.band === "cold" ? o.band : null;
  return {
    task_id: Number(o.task_id ?? o.id),
    kind,
    contact_id: num(o.contact_id),
    lead_id: num(o.lead_id),
    name: str(o.name),
    business: str(o.business),
    email: str(o.email),
    phone: str(o.phone),
    locked: !!o.locked,
    score: num(o.score),
    band,
    lifecycle_stage: str(o.lifecycle_stage),
    tags: Array.isArray(o.tags) ? o.tags.map((t) => String(t)).filter(Boolean) : [],
    last_engagement: lastAt,
    last_note: o.last_note && typeof o.last_note === "object" && (o.last_note as Record<string, unknown>).text
      ? { text: String((o.last_note as Record<string, unknown>).text), at: str((o.last_note as Record<string, unknown>).at) } : null,
    why_now: w && w.at ? { kind: (["opened", "clicked", "found", "asked"].includes(String(w.kind)) ? w.kind : "opened") as CallWhyNow["kind"], at: String(w.at), what: str(w.what) } : null,
    due_at: str(o.due_at),
    priority: str(o.priority),
    title: str(o.title),
    flow_name: o.flow_name ? String(o.flow_name) : o.flow ? String(o.flow) : null,
    workflow: origin(o.workflow),
    source: origin(o.source),
    status: str(o.status),
    fit: normalizeCallFit(o.fit),
  };
}

/** A tel: link a phone can dial ("+1 (515) 555-1038" -> "tel:+15155551038"); null when there are no digits. */
export function telHref(phone: string | null | undefined): string | null {
  const raw = String(phone || "").trim();
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return /\d{3,}/.test(digits) ? `tel:${digits}` : null;
}

/** With this many rows or more the list opens on the first ten behind "Show N more"; ten or fewer show whole (Codex r7, 9 Dec 2026). */
export const CALL_COLLAPSE_AT = 11;
export const CALL_FIRST_ROWS = 10;

/** The rows to draw: all of them, or the first ten behind "Show N more" when there are more than ten. PURE. */
export function callRowsToShow<T>(rows: T[], showAll: boolean): { rows: T[]; hidden: number } {
  if (showAll || rows.length < CALL_COLLAPSE_AT) return { rows, hidden: 0 };
  return { rows: rows.slice(0, CALL_FIRST_ROWS), hidden: rows.length - CALL_FIRST_ROWS };
}

/** The line over the list: how many, and who is first with the reason. "" when no rows. PURE. */
export function callSummaryLine(rows: CallTask[], now: number = Date.now()): string {
  if (!rows.length) return "";
  const t = rows[0];
  const who = t.name || (t.kind === "lead" ? `Lead ${t.lead_id}` : `Contact ${t.contact_id}`);
  const why = whyNowWords(t.why_now, now);
  return `${rows.length} ${rows.length === 1 ? "call" : "calls"} to make. First: ${who}${why ? `, ${why}` : ""}.`;
}

/**
 * The Details of one call (Codex r7, Gate D): everything a one-line row (or a phone card) does not carry, with its label.
 * Only what the call has; a field with nothing is left out. PURE.
 */
export function callDetailRows(t: CallTask): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = [];
  const add = (label: string, value: string | null | undefined) => { const v = String(value ?? "").trim(); if (v) out.push({ label, value: v }); };
  add("Why now", whyNowWords(t.why_now));
  add("Business", t.business);
  add("Tags", (t.tags || []).join(", "));
  add("Note", t.last_note?.text);
  add("Email", t.email);
  add("Lifecycle status", t.lifecycle_stage ? stageLabel(t.lifecycle_stage) : "");
  add("From", [t.workflow?.label || t.flow_name || "", t.source?.label || ""].filter(Boolean).join(" · "));
  add("Call", t.title);
  add("Priority", [t.priority ? priorityWords(t.priority) : "", t.status === "in_progress" ? "Message left" : ""].filter(Boolean).join(" · "));
  return out;
}
