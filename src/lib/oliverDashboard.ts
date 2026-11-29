// lib/oliverDashboard.ts - the OLIVER Dashboard's tabs and the lines above them (design decisions
// 28 Nov 2026, DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 RR-o1.1 to o1.3; the mockup
// walks/MOCKUP_READINESS_REDESIGNS_2026-11.html screen o1). PURE, so a test can ask it.
//
//   RR-o1.1  The three numbers stay on top (Customers owe you, Late, Today); the Today tab opens first.
//   RR-o1.2  A "Trend score 72" chip in the header opens Insights, AND the full strip (sparkline,
//            Open Insights, Open ARGUS) stays inside the Money tab. Nothing is dropped (Gate D).
//   RR-o1.3  Setup cards and hints get their own "Set up (2)" tab that goes away when finished.
//
// PBP-8 (page by page 5a item 8): a booking still waiting for your yes is "1 booking request", never
// "1 job scheduled".

export type DashTab = "today" | "week" | "money" | "activity" | "setup";

export const DASH_TABS: ReadonlyArray<{ key: DashTab; label: string; phoneLabel: string }> = [
  { key: "today", label: "Today", phoneLabel: "Today" },
  { key: "week", label: "This week", phoneLabel: "Week" },
  { key: "money", label: "Money", phoneLabel: "Money" },
  { key: "activity", label: "Activity", phoneLabel: "Activity" },
  { key: "setup", label: "Set up", phoneLabel: "Set up" },
];

/** The tabs a business sees: Set up only while something is left to set up, with its count. */
export function dashTabs(setupCount: number): Array<{ key: DashTab; label: string; phoneLabel: string }> {
  return DASH_TABS
    .filter((t) => t.key !== "setup" || setupCount > 0)
    .map((t) => (t.key === "setup" ? { ...t, label: `Set up (${setupCount})`, phoneLabel: `Set up (${setupCount})` } : { ...t }));
}

/** The tab to show for `?tab=`: Today when it is missing, unknown, or Set up is finished. */
export function pickDashTab(asked: string | null | undefined, setupCount: number): DashTab {
  const known = dashTabs(setupCount).some((t) => t.key === asked);
  return known ? (asked as DashTab) : "today";
}

export interface SetupFacts {
  /** The Set up payments card shows (card payments not switched on yet). */
  paymentsCard: boolean;
  /** "Moving from QuickBooks?" shows (nothing has come over yet). */
  quickBooksLine: boolean;
  /** Suggested next steps still showing (shown and not dismissed). */
  hints: number;
  /** Set up was finished but payments stopped being ready. */
  paymentsRegressed: boolean;
}

/** How many set-up things are still showing: the number in "Set up (n)". */
export function setupCount(f: SetupFacts): number {
  return (f.paymentsCard ? 1 : 0) + (f.quickBooksLine ? 1 : 0) + Math.max(0, f.hints) + (f.paymentsRegressed ? 1 : 0);
}

/** "$15,788.83": the three numbers on top read to the cent, the way Invoices shows them. */
export function money2(n: number | null | undefined): string {
  return `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The Today number: "3 jobs" and its line, "first at 9:00 AM". */
export function todayNumber(jobsToday: number | null | undefined, firstStart: string | null | undefined): { value: string; hint: string } {
  const n = Math.max(0, Number(jobsToday ?? 0));
  if (n === 0) return { value: "0 jobs", hint: "Nothing on today's schedule" };
  if (!firstStart) return { value: plural(n, "job", "jobs"), hint: "on today's schedule" };
  const t = new Date(firstStart);
  if (Number.isNaN(t.getTime())) return { value: plural(n, "job", "jobs"), hint: "on today's schedule" };
  return { value: plural(n, "job", "jobs"), hint: `first at ${t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` };
}

/** Is this time on the viewer's own today? */
export function isLocalToday(iso: string | null | undefined, now: Date = new Date()): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

export interface DoTodayFacts {
  /** Invoices past due (not customers). */
  overdueCount: number;
  overdueAmount: number;
  /** The most days late among the customers in arrears (0 = not known). */
  oldestDaysLate: number;
  openRequests: number;
  draftInvoices: number;
}

export interface DoTodayRow {
  key: "remind" | "requests" | "drafts";
  title: string;
  line: string;
  button: string;
  to: string;
  primary: boolean;
}

/**
 * "Do today": what needs you, built only from numbers already on the page (the mockup's parts list).
 * The buttons OPEN the page where the thing is done; nothing is sent from the Dashboard.
 */
export function doTodayRows(f: DoTodayFacts): DoTodayRow[] {
  const rows: DoTodayRow[] = [];
  if (f.overdueCount > 0) {
    rows.push({
      key: "remind",
      // The count is of INVOICES past due (billing overview overdue_count), so the words say invoices
      // (the mockup's "Remind 6 customers" read the invoice count as people; found clicking 28 Nov).
      title: `Remind customers about ${plural(f.overdueCount, "late invoice", "late invoices")}`,
      line: f.oldestDaysLate > 0 ? `${money2(f.overdueAmount)}, oldest ${f.oldestDaysLate} days` : money2(f.overdueAmount),
      button: "Send reminders",
      to: "/app/services/oliver_reminders",
      primary: true,
    });
  }
  if (f.openRequests > 0) {
    rows.push({
      key: "requests",
      title: plural(f.openRequests, "new service request", "new service requests"),
      line: "from your customer portal",
      button: "Review",
      to: "/app/services/oliver_service_requests",
      primary: rows.length === 0,
    });
  }
  if (f.draftInvoices > 0) {
    rows.push({
      key: "drafts",
      title: `${plural(f.draftInvoices, "invoice is", "invoices are")} still a draft`,
      line: "written and not sent yet",
      button: f.draftInvoices === 1 ? "Send invoice" : "Send invoices",
      to: "/app/services/oliver_invoices",
      primary: rows.length === 0,
    });
  }
  return rows;
}

export const DO_TODAY_EMPTY = "Nothing is waiting on you right now.";

// ── PBP-8: what the Weekly Glance counts ───────────────────────────────────────────────────────
export interface GlanceEvent { type?: "job" | "booking"; status?: string | null }

/** A booking that has not been confirmed yet (pending_confirmation): a request, not a job. */
export function isBookingRequest(ev: GlanceEvent): boolean {
  return ev.type === "booking" && String(ev.status || "").toLowerCase() !== "confirmed";
}

/** "2 jobs · 1 booking request": one day's (or the week's) count, with requests named for what they are. */
export function glanceCount(events: GlanceEvent[]): { jobs: number; requests: number; words: string } {
  const requests = events.filter(isBookingRequest).length;
  const jobs = events.length - requests;
  const parts: string[] = [];
  if (jobs > 0 || requests === 0) parts.push(plural(jobs, "job", "jobs"));
  if (requests > 0) parts.push(plural(requests, "booking request", "booking requests"));
  return { jobs, requests, words: parts.join(" · ") };
}

/** The Weekly Glance's line: "1 job scheduled in the next 7 days · 1 booking request". */
export function glanceWeekWords(events: GlanceEvent[]): string {
  const c = glanceCount(events);
  const jobs = `${plural(c.jobs, "job", "jobs")} scheduled in the next 7 days`;
  return c.requests > 0 ? `${jobs} · ${plural(c.requests, "booking request", "booking requests")}` : jobs;
}
