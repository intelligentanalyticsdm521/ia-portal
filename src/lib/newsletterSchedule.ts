/**
 * lib/newsletterSchedule.ts — the words Newsletter Studio shows for the
 * newsletter schedule and settings (Brandon's approved design, 28 Oct 2026:
 * knowledge-base scopes-and-research/SCOPE_NEWSLETTER_SCHEDULER_2026-10-28.md).
 * LUMEN holds the model and runs it (lib/newsletterSchedule.js, migration 229);
 * this file only says it. PURE.
 */

export type Delivery = "email" | "website" | "both";
export type ScheduleMode = "none" | "weekly" | "biweekly" | "monthly" | "custom";
export type MonthlyKind = "nth_weekday" | "day" | "last_day";
export type MonthWeek = "first" | "second" | "third" | "fourth" | "last";

/** GET /api/v1/newsletter-settings */
export interface NewsletterSettings {
  delivery: Delivery;
  recipient_list_id: number | null;
  web_category: string;
  web_tag: string;
  reminder_hours: number[];
  schedule_mode: ScheduleMode;
  weekday: number;
  start_date: string | null;
  monthly_kind: MonthlyKind;
  month_week: MonthWeek;
  month_day: number;
  custom_days: number[];
  web_time: string;
  email_time: string;
  schedule_saved_at?: string | null;
  /** The business's own clock (core.business_profile.time_zone). */
  time_zone?: string;
  /** The list the email goes to (the one picked, else the one named Newsletter). */
  list?: { id: number; name: string } | null;
}

export const DEFAULT_NEWSLETTER_SETTINGS: NewsletterSettings = {
  delivery: "both", recipient_list_id: null, web_category: "Newsletter", web_tag: "Newsletter", reminder_hours: [48],
  schedule_mode: "none", weekday: 4, start_date: null, monthly_kind: "nth_weekday", month_week: "last", month_day: 1,
  custom_days: [], web_time: "08:00", email_time: "08:30",
};

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTH_WEEKS: MonthWeek[] = ["first", "second", "third", "fourth", "last"];
export const DELIVERY_WORDS: Record<Delivery, string> = { email: "Email only", website: "Website only", both: "Both" };
export const MODE_WORDS: Record<ScheduleMode, string> = {
  none: "None (send manually)", weekly: "Weekly", biweekly: "Every other week", monthly: "Monthly", custom: "Custom",
};

export const sendsEmail = (d: Delivery) => d !== "website";
export const postsWeb = (d: Delivery) => d !== "email";

/** 1 -> "1st", 2 -> "2nd", 11 -> "11th", 22 -> "22nd". */
export function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}

/** "a", "a and b", "a, b and c". */
function listWords(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/** The header's "Schedule: <summary>": "none", "last Thursday, monthly", "Thursday, every other week", "the 1st and the 15th, monthly". */
export function scheduleSummary(s: Pick<NewsletterSettings, "schedule_mode" | "weekday" | "monthly_kind" | "month_week" | "month_day" | "custom_days"> | null | undefined): string {
  if (!s || s.schedule_mode === "none") return "none";
  const day = DAY_NAMES[s.weekday] ?? "Thursday";
  switch (s.schedule_mode) {
    case "weekly": return `${day}, weekly`;
    case "biweekly": return `${day}, every other week`;
    case "monthly":
      if (s.monthly_kind === "last_day") return "the last day, monthly";
      if (s.monthly_kind === "day") return `day ${s.month_day}, monthly`;
      return `${s.month_week} ${day}, monthly`;
    case "custom":
      return `${listWords([...s.custom_days].sort((a, b) => a - b).map((d) => `the ${ordinal(d)}`))}, monthly`;
    default: return "none";
  }
}

/** "8:30 AM" from "08:30". */
export function clockWords(hm: string): string {
  const [h, m] = String(hm || "").split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hm;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export interface IssueOut {
  status?: "draft" | "published" | "sent" | null;
  goes_out?: { web_at: string | null; email_at: string | null } | null;
  email_sent_at?: string | null;
  published_at?: string | null;
}

const fmt = (iso: string, zone: string | undefined, o: Intl.DateTimeFormatOptions) => {
  try { return new Date(iso).toLocaleString("en-US", { ...o, timeZone: zone || undefined }); } catch { return new Date(iso).toLocaleString("en-US", o); }
};

export const STATUS_WORDS: Record<"draft" | "published" | "sent", string> = { draft: "Draft", published: "Published", sent: "Sent" };

/**
 * The "Goes out" column: the website time and the email time of the slot the
 * issue will take (the business's clock), or "Not published", or
 * "Sent <date> · on site". A published issue with no slot (no schedule) reads
 * "Send manually" (an open question in the build report).
 */
export function goesOutWords(n: IssueOut, zone?: string): string {
  if (n.status === "sent") {
    const when = n.email_sent_at ? fmt(n.email_sent_at, zone, { month: "short", day: "numeric" }) : "";
    return `Sent${when ? ` ${when}` : ""}${n.published_at ? " · on site" : ""}`;
  }
  if (n.status !== "published") return "Not published";
  const g = n.goes_out;
  if (!g || (!g.web_at && !g.email_at)) return "Send manually";
  const first = (g.web_at || g.email_at) as string;
  const day = fmt(first, zone, { weekday: "short", month: "short", day: "numeric" });
  const time = (iso: string) => fmt(iso, zone, { hour: "numeric", minute: "2-digit" });
  const parts = [g.web_at ? `website ${time(g.web_at)}` : null, g.email_at ? `email ${time(g.email_at)}` : null].filter(Boolean);
  return `${day} · ${parts.join(" · ")}`;
}

/** The list a newsletter goes to by default: the one named "Newsletter". */
export const isNewsletterList = (l: { name: string }) => /^newsletter$/i.test(String(l.name || "").trim());
