// leadInboxView.ts — the Lead Inbox on the base list page (pure).
//
// DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, Wave 5, cleared by Brandon 28 Nov 2026:
//   RR-k1.1  Hot / Warm / Cold pills stay on the page (All / Verified / Not verified on a plan without
//            scoring); every other filter is behind "Filters". All chips kept.
//   RR-k1.2  Lead Inbox and Saved Searches stay as tabs; Suppressed Domains, Territories and Billing
//            open from a "Lead settings" header button. Their old addresses (?tab=suppressed ...) open it.
//   RR-k1.3  the line under the title: "People and businesses who might buy from you."
//   RR-k1.4  the three banners (room in the inbox, the monthly re-score, the last run) become one line
//            with a Details link; Details opens all three, word for word, with their buttons.
// PURE: no React. test/lead-inbox-view.test.mjs reads exactly what the page says.

export type LeadTabKey = "inbox" | "saved" | "suppressed" | "territories" | "billing";

/** The two tabs on the page. */
export const PAGE_TABS: readonly LeadTabKey[] = Object.freeze(["inbox", "saved"]);
/** The three that open from "Lead settings". */
export const LEAD_SETTINGS_TABS: readonly LeadTabKey[] = Object.freeze(["suppressed", "territories", "billing"]);

export function isSettingsTab(t: string | null | undefined): t is "suppressed" | "territories" | "billing" {
  return t === "suppressed" || t === "territories" || t === "billing";
}

export const LEAD_INBOX_WORDS = Object.freeze({
  title: "Lead Inbox",
  /** RR-k1.3 */
  subtitle: "People and businesses who might buy from you.",
  settingsButton: "Lead settings",
  settingsEyebrow: "SPARK · LEAD SETTINGS",
  settingsTitle: "Lead settings",
  settingsSubtitle: "Domains you never want as leads, who owns which area, and what each lead search cost.",
  conversations: "Conversations",
  newRun: "New B2B Lead Run",
  filters: "Filters",
  clearAll: "Clear all",
  details: "Details",
  detailsTitle: "About your Lead Inbox",
  emptyTitle: "No leads yet",
  emptyBody: "Leads come in from your website, chats and texts, and from a B2B lead run that finds businesses for you.",
  noMatch: "Nobody in your Lead Inbox matches these filters.",
});

export type Tier = "hot" | "warm" | "cold";
export interface BandCounts { all: number; hot: number; warm: number; cold: number }

/**
 * RR-k1.1: the pills that stay on the page. With scoring: All / Hot / Warm / Cold (the server's counts
 * over the whole inbox; no number rather than a made-up one). Without: All / Verified / Not verified
 * (the verified filter's values "all" / "true" / "false").
 */
export function primaryPills(
  showIntel: boolean,
  counts: BandCounts | null,
  inquiries?: { count: number } | null,
  waiting?: { count: number } | null,
): Array<{ key: string; label: string; count?: number; title?: string }> {
  // 8 Dec 2026 (Brandon, Q10 / Codex 6): with `inquiries` given the row also carries the hover words (Cold is a SCORE:
  // under 55, never "untouched for 90 days") and a "Website inquiries" pill, apart from the B2B prospects IDA found.
  const extras = inquiries !== undefined;
  const scoreTitle: Record<string, string> = {
    all: "Everyone in your Lead Inbox",
    hot: "Score 80 or more",
    warm: "Score 55 to 79",
    cold: `Score under 55 (not the same as untouched for 90 days)`,
  };
  const inquiry = extras && inquiries && inquiries.count > 0
    ? [{ key: WEBSITE_INQUIRY_PILL, label: WEBSITE_INQUIRIES_LABEL, count: inquiries.count, title: WEBSITE_INQUIRIES_HOVER }]
    : [];
  // 9 Dec 2026 (Codex SPARK r2, Q5): "Waiting on your reply" is the FIRST pill, always with its number (0 says "nobody").
  const waitingPill = waiting ? [{ key: WAITING_PILL, label: WAITING_PILL_LABEL, count: waiting.count, title: WAITING_PILL_HOVER }] : [];
  if (showIntel) {
    return [...waitingPill, ...(["all", "hot", "warm", "cold"] as const).map((k) => ({
      key: k,
      label: k === "all" ? "All" : k[0].toUpperCase() + k.slice(1),
      ...(counts ? { count: counts[k] } : {}),
      ...(extras ? { title: scoreTitle[k] } : {}),
    })), ...inquiry];
  }
  return [
    ...waitingPill,
    { key: "all", label: "All" },
    { key: "true", label: "Verified" },
    { key: "false", label: "Not verified" },
    ...inquiry,
  ];
}

/** Waiting on your reply (Brandon, 8 Dec 2026, Q5; the Lead Inbox's own view of it, 9 Dec): the leads with a message nobody has read yet. */
export const WAITING_PILL = "waiting";
export const WAITING_PILL_LABEL = "Waiting on your reply";
export const WAITING_PILL_HOVER = "People who wrote to you (text, website chat or voicemail), and website inquiries nobody has answered yet. The same people Home lists under Needs you.";
export const WAITING_NONE_WORDS = "Nobody in your Lead Inbox is waiting on your reply. New messages show here.";

/** "Found" in words (Codex r5, 9 Dec 2026): "today", "yesterday", "5 days ago", "3 weeks ago", "2 months ago". The date is the hover. PURE. */
export function foundWords(iso: string | null | undefined, now: number = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  const days = Math.floor((now - t) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  const m = Math.floor(days / 30);
  return m === 1 ? "1 month ago" : `${m} months ago`;
}

/** Who is waiting is ONE rule, shared with Home's Needs you line: lib/waitingOnReply.ts. */
export { waitingLeadIds } from "./waitingOnReply";

/** The pill's key, label and hover. Website inquiries are the people who came to the owner's own website (a form, a chat, a landing page). */
export const WEBSITE_INQUIRY_PILL = "website";
export const WEBSITE_INQUIRIES_LABEL = "Website inquiries";
export const WEBSITE_INQUIRIES_HOVER = "People who contacted you through your own website: forms, chat and landing pages. The businesses IDA found for you are not in this view.";

/** The raw lead sources that are the owner's own website. PURE. */
export const WEBSITE_SOURCE_KEYS: readonly string[] = Object.freeze(["web_chat", "arion_form", "spark_form", "landing_page", "website_form"]);
export const isWebsiteSourceKey = (k: string): boolean => WEBSITE_SOURCE_KEYS.includes(String(k || "").toLowerCase());

/** The website source keys present in the inbox's per-source counts, and how many leads they hold. PURE. */
export function websiteInquiryCounts(sourceCounts: Record<string, number> | null | undefined): { keys: string[]; count: number } {
  const keys: string[] = [];
  let count = 0;
  for (const [k, n] of Object.entries(sourceCounts || {})) {
    if (isWebsiteSourceKey(k) && Number(n) > 0) { keys.push(k); count += Number(n); }
  }
  return { keys, count };
}

/** "103 left this month": new leads the plan still allows this month (Lead Gen's real allowance). PURE. */
export function leftThisMonthWords(left: number | null | undefined): string | null {
  if (left == null || !Number.isFinite(Number(left))) return null;
  return `${Math.max(0, Math.floor(Number(left))).toLocaleString("en-US")} left this month`;
}

export interface FilterState {
  showIntel: boolean;
  verified: "all" | "true" | "false";
  source: string;
  stage: string;
  flagged: boolean;
  fit: string;
}

/** How many filters behind "Filters" are set (the button reads "Filters (2)"). Verified is on the page without scoring. */
/** Codex rel-spark r3 (phone): the filtered total beside the Source chips, "1 lead" / "5 leads". PURE. */
export function leadsTotalWords(n: number): string {
  return `${n} ${n === 1 ? "lead" : "leads"}`;
}

export function hiddenFilterCount(f: FilterState): number {
  let n = 0;
  if (f.showIntel && f.verified !== "all") n++;
  // Source is a visible chip row above the list now (Codex rel-spark r2), so it no longer counts as a hidden filter.
  if (f.stage !== "all") n++;
  if (f.flagged) n++;
  if (f.showIntel && f.fit !== "all") n++;
  return n;
}

export function filtersButtonWords(n: number): string {
  return n > 0 ? `${LEAD_INBOX_WORDS.filters} (${n})` : LEAD_INBOX_WORDS.filters;
}

export interface SummaryInputs {
  total?: number | null;
  capacity?: { used: number; cap: number | null; unlimited?: boolean; full?: boolean } | null;
  sinceLastVisit?: number;
  lastRun?: { delivered: number; target: number } | null;
  rescoredOn?: string | null;
  /** Leads nobody has touched for 90 days that never became a contact (GET /leads/cold total). */
  untouched?: number | null;
  /** New leads the plan still allows this month (GET /usage lead_gen.remaining). */
  leftThisMonth?: number | null;
}

/** RR-k1.4: "250 of 500 leads · 14 new since your last visit · last run delivered 48 of 50". */
export function summaryParts(i: SummaryInputs): string[] {
  const parts: string[] = [];
  const c = i.capacity;
  // 7 Dec 2026 (Brandon: "If it's a contact it's not a lead"): the list and this count are the same people, the leads
  // who are not a contact yet. Someone already in Contacts is never listed or counted here.
  if (c && !c.unlimited && c.cap) parts.push(`${c.used} of ${c.cap} leads`);
  else if (i.total != null) parts.push(`${i.total} ${i.total === 1 ? "lead" : "leads"}`);
  const left = leftThisMonthWords(i.leftThisMonth);
  if (left) parts.push(left);
  if ((i.sinceLastVisit ?? 0) > 0) parts.push(`${i.sinceLastVisit} new since your last visit`);
  if (i.lastRun) parts.push(`last run delivered ${i.lastRun.delivered} of ${i.lastRun.target}`);
  if ((i.untouched ?? 0) > 0) parts.push(`${i.untouched} untouched for 90 days`);
  if (i.rescoredOn) parts.push(`re-scored ${i.rescoredOn}`);
  return parts;
}

/** The line's tone: the capacity banner's own thresholds (60% yellow, 75% orange, 90% red; quiet below 60). */
export function summaryTone(c: SummaryInputs["capacity"]): "plain" | "yellow" | "orange" | "red" {
  if (!c || c.unlimited || !c.cap) return "plain";
  if (c.full) return "red";
  const pct = (c.used / c.cap) * 100;
  if (pct >= 90) return "red";
  if (pct >= 75) return "orange";
  if (pct >= 60) return "yellow";
  return "plain";
}

/** The sort the Lead Inbox asks the server for, from a header click (the shared table's sort state). */
export type LeadSort = "newest" | "score" | "verification" | "fit";
export function leadSortFromHeader(sort: { key: string; direction: "asc" | "desc" } | null): LeadSort {
  if (!sort) return "newest";
  if (sort.key === "score" || sort.key === "verification" || sort.key === "fit") return sort.key;
  return "newest";
}
export function headerFromLeadSort(mode: LeadSort): { key: string; direction: "asc" | "desc" } | null {
  return mode === "newest" ? { key: "found", direction: "desc" } : { key: mode, direction: "desc" };
}

/** A Tour or Self Guided stop on a Lead settings tab: which tab to open (its first choice only), else null. */
export function settingsTabForSelector(selector: string | null | undefined): "suppressed" | "territories" | "billing" | null {
  const first = String(selector || "").split(",")[0].trim();
  const m = /lead-tab-(suppressed|territories|billing)/.exec(first);
  if (m) return m[1] as "suppressed" | "territories" | "billing";
  if (/data-lead-settings-window|lead-settings-title/.test(first)) return "suppressed";
  return null;
}

/** The hooks inside the Filters panel: a Tour or Self Guided stop whose first choice is one of them opens it. */
export const FILTERS_PANEL_HOOKS: readonly string[] = Object.freeze(["[data-lead-fit-chips]", "[data-tour='lead-flagged-chip']", "[data-lead-filters-panel]", "[data-tour='lead-filters-panel']"]);
export function wantsFiltersPanel(selector: string | null | undefined): boolean {
  const first = String(selector || "").split(",")[0].trim().replace(/"/g, "'");
  return !!first && FILTERS_PANEL_HOOKS.includes(first);
}

// ── D-PREWALK-SPARK-COLD-73-VS-129 (29 Nov 2026) ─────────────────────────────
// "Move cold leads out" said "You have 73 cold leads" while the Cold pill above the list said 129. Both numbers
// are right and count different things: the box counts leads nobody has touched for 90 days that never became
// a contact (LUMEN GET /leads/cold); the pill counts leads whose SCORE is Cold. The line says which, and that
// the pill is the other one.
/** The count line in "Move untouched leads out". PURE. */
export function coldLeadsLine(n: number): string {
  if (n === 0) return "You have no leads untouched for 90 days right now.";
  const s = n === 1 ? "" : "s";
  return `You have ${n.toLocaleString("en-US")} lead${s} untouched for 90 days. That is not the Cold pill above the list: Cold there is the lead's score (under 55).`;
}
