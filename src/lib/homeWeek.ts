// lib/homeWeek.ts - what Home says from platform-api's weekly briefing (GET /businesses/:id/home/briefing) and its file
// library (GET /businesses/:id/files), both built 13 Dec 2026 on platform-api feat/home-briefing-1213. Written by
// Claude 13 Dec 2026 (Brandon: only Claude writes IDA code).
//
// The cards follow the Home mockup Brandon approved 12 Dec 2026: IDA recommends (a recommendation, why, and where to
// act), the Team briefing (each manager's week), and Files ("Your files" and "Managers using each file").
// Rules from the API: a source that could not be read is listed in `unread` and its numbers are null, never 0, so a null
// is said as "could not be read", never as a zero. Recommendations are [] when nothing qualifies: said plainly, no samples.
// PURE: no React, no import.meta (test/home-week.test.mjs imports it).

export type WeekCount = { count: number | null; previous: number | null };
export type WeekMoney = { count: number; amount: number; previous?: { count: number; amount: number } };

export interface BriefingRecommendation {
  id: string;
  kind: string;
  product: "ida" | "arion" | "spark" | "oliver" | "stella";
  count: number | null;
  title: string;
  why: string;
  route: string;
  partial?: boolean;
  breakdown?: { agent: string; count: number }[];
}

export interface BriefingManagerWeek { runs: number | null; drafts: number | null; sent: number | null; approved: number | null }

export interface BriefingManager {
  agent: string;
  name: string;
  roles_total: number;
  roles_on: number;
  problem: string | null;
  next_run_at: string | null;
  next_run_zone: string | null;
  week: BriefingManagerWeek;
  previous_week: BriefingManagerWeek;
  waiting: { drafts: number | null; send_days: number | null; total: number | null; oldest_at: string | null; confirmed: number | null; confirmed_oldest_at: string | null; partial: boolean };
}

export interface Briefing {
  business_id: string;
  generated_at: string;
  week: { start: string; end: string; previous_start: string; previous_end: string; zone: string; zone_source: string; label: string };
  recommendations: BriefingRecommendation[];
  managers: BriefingManager[];
  money: {
    on_plan: boolean | null;
    invoiced: WeekMoney | null;
    paid: WeekMoney | null;
    owed: { count: number; amount: number } | null;
    overdue: { count: number; amount: number; oldest_due: string | null } | null;
  };
  leads: {
    on_plan: boolean | null;
    new_leads: (WeekCount & { by_channel: { channel: string; count: number }[] }) | null;
    found_prospects: WeekCount | null;
    new_contacts: WeekCount | null;
    waiting: { count: number } | null;
  };
  unread: { source: string; words: string }[];
}

export interface LibraryFile {
  id: string;
  source: "project" | "agent";
  sources: ("project" | "agent")[];
  name: string;
  kind: string;
  content_type: string | null;
  size_bytes: number | null;
  text_chars: number;
  uploaded_at: string | null;
  uploaded_by: string | null;
  document_ids: string[];
  projects: { id: string; name: string | null; archived: boolean | null }[];
  used_by: { agent: string; name: string }[];
  used_by_known: boolean;
}

export interface FileLibrary {
  business_id: string;
  files: LibraryFile[];
  counts: { total: number | null; project: number | null; agent: number | null };
  used_by_note: string;
  storage: { used_chars: number; limit_chars: number; percent: number; used_words: string; limit_words: string; state: "ok" | "near" | "full"; warning: string | null } | null;
  unread: { source: string; words: string }[];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const MONEY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** "$2,834" (whole dollars, as the briefing reads). */
const MONEY_CENTS = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Whole dollars, except an amount that would round to $0 (or to a whole dollar it is not, under $10) shows its cents:
 *  a real payment never reads as "$0 paid" (Codex grade r8). */
export function moneyWords(amount: number): string {
  if (amount !== 0 && Math.abs(amount) < 10 && Math.round(amount) !== amount) return MONEY_CENTS.format(amount);
  return MONEY.format(amount);
}

/** When nothing qualifies for a recommendation (the API sends []): said plainly, never a sample. With a source unread,
 *  it says the answer covers only what could be read (Codex grade r1: no definite claim from an incomplete read). */
export const RECOMMENDATIONS_NONE = "Nothing to recommend this week.";
export const RECOMMENDATIONS_NONE_PARTIAL = "Nothing to recommend from what could be read this week.";
/** Said under a recommendation whose count is a floor (a source behind it could not be read). */
export const RECOMMENDATION_PARTIAL = "A source could not be read, so there may be more.";
export const BRIEFING_LOADING = "Reading this week…";
/** The server in use has no briefing or library route yet (an older platform-api answered 404). */
export const BRIEFING_MISSING = "This week's briefing is not available on this server yet.";
export const FILES_MISSING = "The file library is not available on this server yet.";

/**
 * One manager's week on the Team briefing: what it did this week (drafts written, approved, sent), plus the result the
 * mockup shows beside it where the briefing has one (SPARK: new leads; OLIVER: paid this week). A number that could
 * not be read is left out, and a week with nothing readable says so. null when there is nothing to add.
 */
export function managerWeekLine(m: BriefingManager, b: Pick<Briefing, "money" | "leads">): string | null {
  const w = m.week;
  const parts: string[] = [];
  if (w.drafts !== null) parts.push(`${plural(w.drafts, "draft", "drafts")} written`);
  if (w.approved !== null) parts.push(`${w.approved} approved`);
  if (w.sent !== null) parts.push(`${w.sent} sent`);
  const unread = [w.drafts === null && "drafts", w.approved === null && "approvals", w.sent === null && "sends"].filter(Boolean) as string[];
  // Leads and money are read on their own, so they stay even when this manager's activity could not be read.
  if (m.agent === "spark" && b.leads.on_plan !== false) {
    if (b.leads.new_leads?.count != null) parts.push(plural(b.leads.new_leads.count, "new lead", "new leads"));
    else unread.push("leads");
  }
  if (m.agent === "oliver" && b.money.on_plan !== false) {
    if (b.money.paid) parts.push(`${moneyWords(b.money.paid.amount)} paid`);
    else unread.push("payments");
  }
  const said = parts.length ? `This week: ${parts.join(" · ")}` : "";
  if (!said) {
    if (!unread.length) return null;
    // Every number unread: still say which ones (Codex grade r3), e.g. "This week's drafts, approvals, sends and leads could not be read."
    const all = unread.length === 1 ? unread[0] : `${unread.slice(0, -1).join(", ")} and ${unread[unread.length - 1]}`;
    return `This week's ${all} could not be read.`;
  }
  if (!unread.length) return said;
  const list = unread.length === 1 ? unread[0] : `${unread.slice(0, -1).join(", ")} and ${unread[unread.length - 1]}`;
  return `${said} (${list} could not be read)`;
}

/** A Team briefing row from the briefing's own manager entry: used when the team's roles list could not be read. */
export function briefingTeamStatus(m: BriefingManager): { status: "Working" | "Check" | "Off"; line: string } {
  const counted = `${m.roles_on} of ${m.roles_total} ${m.roles_total === 1 ? "role" : "roles"} switched on`;
  if (m.roles_on === 0) return { status: "Off", line: counted };
  if (m.problem) return { status: "Check", line: m.problem };
  return { status: "Working", line: counted };
}

/** The briefing's manager row for an agent key, if the briefing has one. */
export function briefingManager(b: Briefing | null, agent: string): BriefingManager | null {
  return b?.managers.find((m) => m.agent === agent) ?? null;
}

/** "1.2 MB", "640 KB", "12 bytes"; empty when the size is not known. */
export function sizeWords(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return plural(bytes, "byte", "bytes");
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DAY = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" });

/** "Updated 2 Dec · 1.2 MB" (the approved mockup's words). A file is only ever added or removed, never edited in place
 *  (platform-api has no update route for project or manager files), so its upload time is its last update. */
export function fileDetail(f: Pick<LibraryFile, "uploaded_at" | "size_bytes">): string {
  const parts: string[] = [];
  if (f.uploaded_at) {
    const d = new Date(f.uploaded_at);
    if (!Number.isNaN(d.getTime())) {
      const [{ value: month }, , { value: day }] = DAY.formatToParts(d);
      parts.push(`Updated ${day} ${month}`);
    }
  }
  const size = sizeWords(f.size_bytes);
  if (size) parts.push(size);
  return parts.join(" · ");
}

const KIND_BADGE: Record<string, string> = { MARKDOWN: "MD", TEXT: "TXT", IMAGE: "IMG" };

/** The short badge on a file's tile: "PDF", "DOCX", "MD"; at most four letters. */
export function fileKindBadge(kind: string): string {
  const k = (kind || "FILE").toUpperCase();
  return KIND_BADGE[k] ?? k.slice(0, 4);
}

/** The tag beside a file: the project it lives in (or how many), else "Given to managers". */
export function fileTag(f: Pick<LibraryFile, "projects" | "sources">): string {
  const named = f.projects.filter((p) => !p.archived).map((p) => p.name || "A project");
  if (named.length === 1) return named[0];
  if (named.length > 1) return `${named.length} projects`;
  return f.sources.includes("agent") ? "Given to managers" : "Project file";
}

/** "Managers using each file": who uses it, and how many; a project file says it is not recorded (the API's note explains). */
export function fileManagers(f: Pick<LibraryFile, "used_by" | "used_by_known">): { names: string; count: string } {
  if (!f.used_by_known) return { names: "Not recorded for project files", count: "" };
  if (f.used_by.length === 0) return { names: "No manager uses it yet", count: "0 managers" };
  const names = f.used_by.map((u) => u.name).join(" · ");
  return { names, count: plural(f.used_by.length, "manager", "managers") };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

const numOrNull = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v));
const strOrNull = (v: unknown) => v === null || v === undefined || typeof v === "string";
const sameId = (a: unknown, b: string) => typeof a === "string" && a.toLowerCase() === b.toLowerCase();
const isNotice = (u: unknown) => isObj(u) && typeof u.source === "string" && typeof u.words === "string";
/** Present and boolean or null (a missing flag is refused: Codex grade r4). */
const boolOrNull = (v: unknown) => v === null || typeof v === "boolean";
/** Absent, or a boolean (never null). */
const optBool = (v: unknown) => v === undefined || typeof v === "boolean";
const countOrNull = (v: unknown) => v === null || (typeof v === "number" && Number.isInteger(v) && v >= 0);
const isStorage = (v: unknown) => v === null || v === undefined || (isObj(v)
  && typeof v.used_words === "string" && typeof v.limit_words === "string"
  && typeof v.percent === "number" && Number.isFinite(v.percent) && v.percent >= 0
  && (v.state === "ok" || v.state === "near" || v.state === "full") && (v.warning === null || typeof v.warning === "string"));
/** A whole count, 0 or more (Codex grade r5: a negative or fractional count is refused, never shown as activity). */
const isCount = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0;
const countOrUnread = (v: unknown) => v === null || isCount(v);
const isAmount = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const isWeek = (w: unknown) => isObj(w) && ["drafts", "approved", "sent"].every((k) => countOrUnread(w[k]));

/** Every field the Overview reads is there and of its type, for the business asked about (Codex grade r1, r2). */
export function isBriefing(b: unknown, businessId: string): b is Briefing {
  if (!isObj(b) || !sameId(b.business_id, businessId)) return false;
  if (!isObj(b.week) || typeof b.week.label !== "string") return false;
  if (!Array.isArray(b.recommendations) || !Array.isArray(b.managers) || !Array.isArray(b.unread) || !b.unread.every(isNotice)) return false;
  if (!isObj(b.money) || !isObj(b.leads) || !boolOrNull(b.money.on_plan) || !boolOrNull(b.leads.on_plan)) return false;
  const paid = b.money.paid;
  if (!(paid === null || paid === undefined || (isObj(paid) && isAmount(paid.amount) && isCount(paid.count)))) return false;
  const leads = b.leads.new_leads;
  if (!(leads === null || leads === undefined || (isObj(leads) && countOrUnread(leads.count)))) return false;
  return b.managers.every((m) => isObj(m) && typeof m.agent === "string" && isWeek(m.week)
      && isCount(m.roles_on) && isCount(m.roles_total) && (m.roles_on as number) <= (m.roles_total as number) && strOrNull(m.problem))
    && b.recommendations.every((r) => isObj(r) && typeof r.id === "string" && typeof r.title === "string"
      && typeof r.why === "string" && typeof r.route === "string" && typeof r.product === "string" && optBool(r.partial) && countOrUnread(r.count));
}

/** Every field Files reads is there and of its type, for the business asked about. */
export function isFileLibrary(b: unknown, businessId: string): b is FileLibrary {
  if (!isObj(b) || !sameId(b.business_id, businessId)) return false;
  if (!Array.isArray(b.files) || !Array.isArray(b.unread) || !b.unread.every(isNotice) || !isObj(b.counts)) return false;
  if (!strOrNull(b.used_by_note) || !countOrNull(b.counts.total) || !isStorage(b.storage)) return false;
  return b.files.every((f) => isObj(f) && typeof f.id === "string" && typeof f.name === "string" && typeof f.kind === "string"
    && countOrUnread(f.size_bytes) && strOrNull(f.uploaded_at) && typeof f.used_by_known === "boolean"
    && Array.isArray(f.sources) && f.sources.every((x) => typeof x === "string")
    && Array.isArray(f.projects) && f.projects.every((p) => isObj(p) && typeof p.id === "string" && strOrNull(p.name) && boolOrNull(p.archived))
    && Array.isArray(f.used_by) && f.used_by.every((u) => isObj(u) && typeof u.name === "string"));
}

/** Under a recommendation that opens Needs your OK: the hand-off batches from the owner's own AI apps are in that list
 *  but not in the recommendation's draft count, so the two numbers differ (Codex live grade, UAT 13 Dec 2026: Fox &
 *  Finch recommended 10 drafts and Work showed 11). Null when there are none or the route is elsewhere. PURE. */
export function recommendationHandoffNote(route: string, handoffBatches: number): string | null {
  if (!/[?&]chip=needs\b/.test(route) || !(handoffBatches > 0)) return null;
  return `Not counted here: ${handoffBatches === 1 ? "1 batch" : `${handoffBatches} batches`} from your own AI apps, also waiting in Work.`;
}
