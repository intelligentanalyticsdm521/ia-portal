// lib/consultingClient.ts - the words and rules of the CLIENT's Consulting
// screens (approved client mockup, 17 Nov 2026: walks/MOCKUP_CONSULTING_CLIENT_2026-11-17.html,
// scope SCOPE_CONSULTING_REDESIGN_2026-11-17.md; Brandon: "consulting client side
// mockup approved with your recommendations").
//
// ONE set of words (question C3): "Waiting on you" everywhere the client is the
// one to act; "Your review" for that request stage; "Approved" (no "deploying
// soon"); "steps", never phases; "Files" for deliverables; the menu says
// Requests, Projects, Files.
//
// PURE: no React, no fetch. The v2 pages (src/pages/consulting/v2) and
// test/consulting-client-v2.test.mjs read it.

// -- the menu ------------------------------------------------------------------

export interface ClientMenuRow { key: string; label: string; route: string }

/** The client's Consulting menu (C1, C5): Home first, Access last. */
export const CLIENT_MENU_V2: readonly ClientMenuRow[] = Object.freeze([
  { key: "client_consulting_home", label: "Home", route: "/app/consulting/home" },
  { key: "client_consulting_requests", label: "Requests", route: "/app/consulting/requests" },
  { key: "client_consulting_projects", label: "Projects", route: "/app/consulting/projects" },
  { key: "client_consulting_files", label: "Files", route: "/app/consulting/files" },
  { key: "client_consulting_access", label: "Access", route: "/app/consulting/access" },
]);

/** The menu as it was (switch off): Service Requests, Deliverables, Projects. */
export const CLIENT_MENU_V1: readonly ClientMenuRow[] = Object.freeze([
  { key: "client_consulting_requests", label: "Service Requests", route: "/app/consulting/requests" },
  { key: "client_consulting_deliverables", label: "Deliverables", route: "/app/consulting/deliverables" },
  { key: "client_consulting_projects", label: "Projects", route: "/app/consulting/projects" },
]);

/** Where the rail's Consulting opens for a client (C1). */
export function clientConsultingLanding(v2: boolean): string {
  return v2 ? "/app/consulting/home" : "/app/consulting/projects";
}

/**
 * Where an old Consulting address sends a client (ServiceRouter; scope C11.8):
 * with the redesign on, Overview and Calendar go to Home, Deliverables to Files,
 * the Access Log to Access. Off: as before.
 */
export function clientConsultingRedirect(key: string, v2: boolean): string {
  if (!v2) return key === "consulting_deliverables" ? "/app/consulting/deliverables" : "/app/consulting/projects";
  switch (key) {
    case "consulting_deliverables": return "/app/consulting/files";
    case "consulting_access_log": return "/app/consulting/access";
    default: return "/app/consulting/home";
  }
}

/** The gate's unlocks (oliver-api GET /consulting/nav-visibility). */
export interface ClientGate { unlock_projects: boolean; unlock_service_requests: boolean; unlock_deliverables: boolean }

/** Where a locked page goes (scope C1.4-C1.6): Home, for every page; null when it is open. */
export function lockedRedirect(path: string, vis: ClientGate): string | null {
  if (path.startsWith("/app/consulting/projects") && !vis.unlock_projects) return "/app/consulting/home";
  if (path.startsWith("/app/consulting/requests") && !vis.unlock_service_requests) return "/app/consulting/home";
  if (path.startsWith("/app/consulting/files") && !vis.unlock_deliverables) return "/app/consulting/home";
  return null;
}

export interface ClientNavState {
  unlock: { requests: boolean; projects: boolean; files: boolean };
  counts: { home?: number; requests?: number; projects?: number };
}

/** The menu rows this client sees (locked rows leave the menu, scope C1.3), with their numbers. */
export function clientMenuRows(s: ClientNavState): Array<ClientMenuRow & { count?: number }> {
  return CLIENT_MENU_V2
    .filter((r) => {
      if (r.key === "client_consulting_requests") return s.unlock.requests;
      if (r.key === "client_consulting_projects") return s.unlock.projects;
      if (r.key === "client_consulting_files") return s.unlock.files;
      return true;
    })
    .map((r) => {
      const count = r.key === "client_consulting_home" ? s.counts.home
        : r.key === "client_consulting_requests" ? s.counts.requests
          : r.key === "client_consulting_projects" ? s.counts.projects : undefined;
      return count ? { ...r, count } : { ...r };
    });
}

// -- request stages --------------------------------------------------------------

/** The board's columns in the client's words (C2), each holding the pipeline stages that read that way. */
export const CLIENT_BOARD_COLUMNS: ReadonlyArray<{ key: string; label: string; stages: readonly string[] }> = Object.freeze([
  { key: "submitted", label: "Submitted", stages: ["new"] },
  { key: "in_progress", label: "In progress", stages: ["in_progress"] },
  { key: "your_review", label: "Your review", stages: ["client_review", "client_revision_review"] },
  { key: "in_revision", label: "In revision", stages: ["revision"] },
  { key: "approved", label: "Approved", stages: ["approved"] },
  { key: "done", label: "Done", stages: ["completed"] },
]);

/** One label per stage, the same on every client screen (C3). */
export const CLIENT_STAGE_WORDS: Readonly<Record<string, string>> = Object.freeze({
  new: "Submitted",
  in_progress: "In progress",
  client_review: "Your review",
  client_revision_review: "Your review",
  revision: "In revision",
  approved: "Approved",
  completed: "Done",
  cancelled: "Canceled",
});

export const CLIENT_TURN_STAGES: ReadonlySet<string> = new Set(["client_review", "client_revision_review"]);

export function stageWords(stage: string | null | undefined): string {
  return CLIENT_STAGE_WORDS[String(stage || "")] || "In progress";
}

export function isClientTurn(stage: string | null | undefined): boolean {
  return CLIENT_TURN_STAGES.has(String(stage || ""));
}

/**
 * Who a request is waiting on (Brandon 8 Dec 2026, a badge on each request): "you" when it sits with the client (their review),
 * "us" while the agency has the next move (submitted, in progress, in revision, approved and starting), null once it is
 * done or canceled. Read from the request's stage, which moves with whoever acted last. PURE.
 */
export type WaitingOn = "you" | "us";
export function waitingOn(stage: string | null | undefined): WaitingOn | null {
  const s = String(stage || "");
  if (s === "completed" || s === "cancelled") return null;
  return isClientTurn(s) ? "you" : "us";
}
export const WAITING_BADGE_WORDS: Readonly<Record<WaitingOn, string>> = Object.freeze({ you: "Waiting on you", us: "Waiting on us" });

/** The Home line under a request we are working on ("Submitted, we'll look at it today"). */
export function workingLine(stage: string): string {
  switch (stage) {
    case "new": return "Submitted, we'll look at it today";
    case "approved": return "Approved, starts next";
    case "revision": return "In revision";
    default: return "In progress";
  }
}

/** The board column a request sits in, or null when it is not on the board (canceled). */
export function boardColumnOf(stage: string): string | null {
  return CLIENT_BOARD_COLUMNS.find((c) => c.stages.includes(stage))?.key ?? null;
}

export type RequestFilter = "active" | "all" | "completed" | "cancelled";

/** Active / All / Completed / Canceled (kept from the old list, C5.2). */
export function requestShown(stage: string, filter: RequestFilter): boolean {
  if (filter === "all") return true;
  if (filter === "completed") return stage === "completed";
  if (filter === "cancelled") return stage === "cancelled";
  return stage !== "completed" && stage !== "cancelled";
}

/** Search over title, description, project and step (new, C5). */
export function matchesSearch(q: string, ...fields: Array<string | null | undefined>): boolean {
  const words = String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fields.map((f) => String(f || "").toLowerCase()).join(" ");
  return words.every((w) => hay.includes(w));
}

/** List is the default on phones (C2). */
export function defaultRequestView(width: number): "board" | "list" {
  return width < 760 ? "list" : "board";
}

// -- projects --------------------------------------------------------------------

/** A project's status in the client's words (C2.16, C3): never the raw value. */
export const PROJECT_STATUS_WORDS: Readonly<Record<string, string>> = Object.freeze({
  active: "Active",
  on_hold: "On hold",
  paused: "Paused",
  blocked: "Blocked",
  awaiting_client_response: "Waiting on you",
  awaiting_internal_review: "In review",
  payment_required: "Payment required",
  completed: "Completed",
  closed: "Closed",
  cancelled: "Canceled",
});

export function projectStatusWords(status: string | null | undefined): string {
  return PROJECT_STATUS_WORDS[String(status || "").toLowerCase()] || "Active";
}

/** "Waiting on you" first (fix X18), then active, on hold, finished; newest update first inside each. */
export function projectSortWeight(status: string | null | undefined): number {
  switch (String(status || "").toLowerCase()) {
    case "awaiting_client_response": return 0;
    case "payment_required": return 1;
    case "active": return 2;
    case "awaiting_internal_review": return 3;
    case "blocked": return 4;
    case "on_hold": case "paused": return 5;
    case "completed": return 6;
    case "closed": return 7;
    case "cancelled": return 8;
    default: return 9;
  }
}

export function sortProjectsForClient<T extends { status: string; updated_at?: string | null }>(rows: readonly T[]): T[] {
  return rows.slice().sort((a, b) => {
    const w = projectSortWeight(a.status) - projectSortWeight(b.status);
    if (w) return w;
    return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
  });
}

export function projectShown(status: string, filter: RequestFilter): boolean {
  const s = String(status || "").toLowerCase();
  if (filter === "all") return true;
  if (filter === "completed") return s === "completed";
  if (filter === "cancelled") return s === "cancelled";
  return s !== "completed" && s !== "cancelled";
}

/** "2 of 4 steps" (C2.18). */
export function stepsWords(done: number, total: number): string {
  return `${done} of ${total} step${total === 1 ? "" : "s"}`;
}

// -- steps (milestones) ----------------------------------------------------------

export type StepDot = "done" | "progress" | "you" | "blocked" | "none";

/** The dot a step shows, and the key below the list (C3.9, C3.11). */
export function stepDot(status: string | null | undefined): StepDot {
  switch (String(status || "").toLowerCase()) {
    case "complete": case "completed": return "done";
    case "in_progress": case "awaiting_internal": return "progress";
    case "awaiting_client": case "client_review": return "you";
    case "blocked": return "blocked";
    default: return "none";
  }
}

export const STEP_DOT_KEY: ReadonlyArray<{ dot: StepDot; label: string }> = Object.freeze([
  { dot: "done", label: "Done" },
  { dot: "progress", label: "In progress" },
  { dot: "you", label: "Waiting on you" },
  { dot: "blocked", label: "Blocked" },
  { dot: "none", label: "Not started or skipped" },
]);

/** A step's status in words (C3.10, "Awaiting your review" becomes "Waiting on you"). */
export function stepWords(status: string | null | undefined): string {
  switch (String(status || "").toLowerCase()) {
    case "not_started": return "Not started";
    case "in_progress": case "awaiting_internal": return "In progress";
    case "awaiting_client": case "client_review": return "Waiting on you";
    case "complete": case "completed": return "Completed";
    case "skipped": return "Skipped";
    case "blocked": return "Blocked";
    default: return "Not started";
  }
}

// -- files -----------------------------------------------------------------------

export type FileState = "waiting" | "changes" | "approved" | "sent";

/** A file's state pill (C6.9, C7.2): "Waiting on you", "Changes asked", "Approved", "Sent". */
export const FILE_STATE_WORDS: Readonly<Record<FileState, string>> = Object.freeze({
  waiting: "Waiting on you",
  changes: "Changes asked",
  approved: "Approved",
  sent: "Sent",
});

/** The State filter's choices (C7). */
export const FILE_STATE_FILTERS: ReadonlyArray<{ value: "" | FileState; label: string }> = Object.freeze([
  { value: "", label: "Any state" },
  { value: "waiting", label: "Waiting on you" },
  { value: "changes", label: "Changes asked" },
  { value: "approved", label: "Approved" },
  { value: "sent", label: "Sent" },
]);

/** "Not in a project", the Project filter's last choice. */
export const NO_PROJECT = "__none__";

export function fileShown(
  f: { title?: string | null; file_name?: string | null; project_name?: string | null; milestone_name?: string | null; request_title?: string | null; state: string },
  filters: { q: string; project: string; state: string },
): boolean {
  if (filters.state && f.state !== filters.state) return false;
  if (filters.project === NO_PROJECT && f.project_name) return false;
  if (filters.project && filters.project !== NO_PROJECT && f.project_name !== filters.project) return false;
  return matchesSearch(filters.q, f.title, f.file_name, f.project_name, f.milestone_name, f.request_title);
}

/** The approve button on a file (C7.4, C7.9): a request's file approves the whole request. */
export function fileApproveLabel(opts: { onRequest: boolean; paymentCents?: number | null; paymentStep?: boolean }): string {
  if (opts.onRequest) return "Approve the request";
  if (opts.paymentStep && (opts.paymentCents || 0) > 0) return `Approve & generate invoice (${money(opts.paymentCents)})`;
  return "Approve";
}

/** After approving a payment step (C8): where the invoice is. "Pay now" is not offered until payments work. */
export const INVOICE_SENT_WORDS = "Invoice sent to your email.";

export function money(cents: number | null | undefined): string {
  if (cents == null || !Number.isFinite(cents)) return "$0.00";
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// -- the access log ----------------------------------------------------------------

/** Which part of the account a request touched, from its address ("GET /arion/sites/1"). */
function areaOf(path: string): string {
  const seg = String(path || "").replace(/^\/+/, "").split(/[/?]/)[0].toLowerCase();
  if (seg.startsWith("arion") || seg === "website" || seg === "sites") return "your website";
  if (seg.startsWith("lumen") || seg.startsWith("spark") || seg === "campaigns" || seg === "contacts") return "your marketing";
  if (seg.startsWith("stella")) return "your books";
  if (seg.startsWith("consulting")) return "your consulting work";
  if (seg.startsWith("argus")) return "your automations";
  if (seg) return "your account";
  return "your account";
}

/**
 * The log's "What" in plain English (C5: "Action words are plain English
 * instead of codes like consulting.edit"). PURE.
 */
export function accessActionWords(action: string, summary?: string | null): string {
  const a = String(action || "").replace(/^consulting\./, "");
  switch (a) {
    case "access_portal": return "Opened your portal";
    case "grant_created": return "Was given access";
    case "grant_revoked": return "Access was removed";
    case "managed_toggled": return /disabled/i.test(String(summary || "")) ? "Managed consulting turned off" : "Managed consulting turned on";
    case "access_denied": return "Was refused access";
    case "access": {
      const m = /\b(GET|POST|PUT|PATCH|DELETE)\s+(\S+)/i.exec(String(summary || ""));
      if (!m) return "Worked in your account";
      const verb = m[1].toUpperCase();
      const area = areaOf(m[2]);
      if (verb === "GET") return `Looked at ${area}`;
      if (verb === "DELETE") return `Removed something in ${area}`;
      return `Made a change in ${area}`;
    }
    default: return "Worked in your account";
  }
}

/** The log is "Everything {agency} did": the owner's own actions (their toggles) are listed apart, as theirs. */
export function splitAccessLog<T extends { user_email: string | null }>(entries: readonly T[], myEmail?: string | null): { agency: T[]; mine: T[] } {
  const me = String(myEmail || "").trim().toLowerCase();
  const agency: T[] = [], mine: T[] = [];
  for (const x of entries) (me && String(x.user_email || "").trim().toLowerCase() === me ? mine : agency).push(x);
  return { agency, mine };
}

/** The log's Detail: the summary unless it is the raw request line the What already says. */
export function accessDetailWords(action: string, summary?: string | null): string {
  const s = String(summary || "").trim();
  if (!s) return "";
  if (/^consulting\.access$/.test(action) || /\b(GET|POST|PUT|PATCH|DELETE)\s+\//.test(s)) return "";
  if (/^Grant \d+ revoked$/.test(s)) return "";
  return s;
}

/** "Priya Shah and Jordan Lee", "A, B and C". */
export function namesWords(names: readonly string[]): string {
  const n = names.filter(Boolean);
  if (n.length <= 1) return n[0] || "";
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}

// -- Home --------------------------------------------------------------------------

export interface HomeNeed {
  kind: "review" | "form" | "file";
  id: string;
  title: string;
  project_id?: string | null;
  project_name?: string | null;
  milestone_name?: string | null;
  file_count?: number;
  question_count?: number;
  minutes?: number;
  draft_saved?: boolean;
  at?: string | null;
}

export interface HomeWorking { id: string; title: string; stage: string; origin?: string | null; project_name?: string | null; at?: string | null }

export interface HomeComing {
  kind: "step" | "target" | "call";
  title: string;
  project_id?: string | null;
  project_name?: string | null;
  at: string;
  duration_minutes?: number | null;
  with_name?: string | null;
}

export interface ClientHome {
  needs_you: HomeNeed[];
  working_on: HomeWorking[];
  working_on_total: number;
  coming_up: HomeComing[];
  counts: { needs_you: number; requests_active: number; projects_active: number };
}

/** The pill on a Needs you line. */
export function needPill(kind: HomeNeed["kind"]): string {
  return kind === "review" ? "Review" : kind === "form" ? "Form" : "File";
}

/** The grey line under a Needs you item ("Spring Brand Refresh · Concepts · 2 files · sent today"). */
export function needLine(n: HomeNeed, now = new Date()): string {
  const parts: string[] = [];
  if (n.project_name) parts.push(n.project_name);
  if (n.kind === "form") {
    parts.push(`${n.question_count || 0} question${n.question_count === 1 ? "" : "s"}`);
    parts.push(`about ${n.minutes || 2} minutes`);
    if (n.draft_saved) parts.push("draft saved");
    return parts.join(" · ");
  }
  if (n.milestone_name) parts.push(n.milestone_name);
  if (n.kind === "review" && (n.file_count || 0) > 0) parts.push(`${n.file_count} file${n.file_count === 1 ? "" : "s"}`);
  if (n.kind === "file") parts.push("waiting on you");
  else if (n.at) parts.push(`sent ${dayWords(n.at, now)}`);
  return parts.join(" · ");
}

/** The Coming up line's name and grey line. */
export function comingWords(c: HomeComing): { title: string; line: string } {
  if (c.kind === "step") return { title: `${c.title} step due`, line: c.project_name || "" };
  if (c.kind === "target") return { title: `${c.title} finishes`, line: "Target date" };
  const bits = [c.with_name ? `With ${c.with_name}` : "", c.duration_minutes ? `${c.duration_minutes} min` : ""].filter(Boolean);
  return { title: c.title, line: bits.join(" · ") };
}

/** "today", "yesterday", "12 Nov". */
export function dayWords(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "yesterday";
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

/** "Tue 24 Nov". */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const wd = d.toLocaleDateString("en-US", { weekday: "short" });
  const md = d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
  return `${wd} ${md}`;
}

/** "10:00 AM". */
export function timeWords(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** "2 hours ago", "1 day ago". */
export function updatedWords(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const m = Math.floor((now.getTime() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

// -- the intake form, client side (C9) ---------------------------------------------

/** "2 of 3 picked" under a multi-select with a cap (C9.10). */
export function pickedWords(n: number, max?: number | null): string {
  return max ? `${n} of ${max} picked` : `${n} picked`;
}

/** The client's thank-you after submitting (C9: the score stays on the agency side). */
export const FORM_THANKS_WORDS = "Thanks, we have your answers. Your project owner has been notified.";
