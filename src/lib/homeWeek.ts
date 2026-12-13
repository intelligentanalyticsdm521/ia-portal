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
export function moneyWords(amount: number): string {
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
  if (m.agent === "spark" && b.leads.on_plan && b.leads.new_leads?.count != null) parts.push(plural(b.leads.new_leads.count, "new lead", "new leads"));
  if (m.agent === "oliver" && b.money.on_plan && b.money.paid) parts.push(`${moneyWords(b.money.paid.amount)} paid`);
  const said = parts.length ? `This week: ${parts.join(" · ")}` : "";
  if (unread.length === 3) return said ? `${said} (its drafts, approvals and sends could not be read)` : "This week could not be read.";
  if (unread.length) return `${said} (${unread.join(" and ")} could not be read)`;
  return said || null;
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

/** "Uploaded 2 Dec · 1.2 MB" (the mockup's line under each file; the API has the upload time, not an edit time). */
export function fileDetail(f: Pick<LibraryFile, "uploaded_at" | "size_bytes">): string {
  const parts: string[] = [];
  if (f.uploaded_at) {
    const d = new Date(f.uploaded_at);
    if (!Number.isNaN(d.getTime())) {
      const [{ value: month }, , { value: day }] = DAY.formatToParts(d);
      parts.push(`Uploaded ${day} ${month}`);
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

/** The fields the Overview reads are all there (Codex grade r1: refuse an answer that would break the screen). */
export function isBriefing(b: unknown): b is Briefing {
  if (!isObj(b) || !isObj(b.week) || typeof b.week.label !== "string") return false;
  if (!Array.isArray(b.recommendations) || !Array.isArray(b.managers) || !Array.isArray(b.unread)) return false;
  if (!isObj(b.money) || !isObj(b.leads)) return false;
  return b.managers.every((m) => isObj(m) && typeof m.agent === "string" && isObj(m.week))
    && b.recommendations.every((r) => isObj(r) && typeof r.title === "string" && typeof r.route === "string");
}

/** The fields Files reads are all there. */
export function isFileLibrary(b: unknown): b is FileLibrary {
  if (!isObj(b) || !Array.isArray(b.files) || !Array.isArray(b.unread) || !isObj(b.counts)) return false;
  return b.files.every((f) => isObj(f) && typeof f.id === "string" && typeof f.name === "string"
    && Array.isArray(f.projects) && Array.isArray(f.used_by) && Array.isArray(f.sources));
}
