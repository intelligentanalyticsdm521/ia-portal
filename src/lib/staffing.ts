// lib/staffing.ts - OLIVER > Jobs > Coverage, the Staffing crew app version's office screens
// (OLIVER app versions phase 1, approved by Brandon 19 Nov 2026; mockup screen 2b). The shapes
// oliver-api /staffing answers (routes/staffing.js, lib/staffing.js) and the pure words the page shows.

export interface CoveragePerson { worker_id: string; name: string; clocked_in_at: string | null }
export interface CoverageCallOff { worker_id: string; name: string; reason: string | null; at: string; source: string; filled: boolean }
export interface CoverageShift {
  job_id: string; job_number: string; post_id: string | null; post_name: string; start: string; end: string;
  headcount: number; filled: number; open: number; source: "office" | "client_request"; open_offers: number;
  people: CoveragePerson[]; call_offs: CoverageCallOff[]; call_offs_open: number;
  request: { note: string | null; at: string; headcount: number } | null;
}
export interface CoverageSite {
  site_location_id: string; name: string; client: string | null; shifts: CoverageShift[];
  state: { key: "short" | "requested" | "open" | "covered"; words: string };
}
export interface Coverage {
  date: string; time_zone: string; filled: number; needed: number; open_now: number;
  overtime_week_hours: number; sites: CoverageSite[];
}

export interface Candidate {
  worker_id: string; name: string; hours_now: number; hours_after: number; overtime_hours: number;
  overtime_cost: number | null; distance_mi: number | null; missing: string[];
  /** Qualifications the person holds but that expired before the shift's day (count as missing; tag "Expired"). */
  expired?: { name: string; expires_on: string | null }[];
  blocked: null | "busy" | "not_qualified" | "on_shift" | "called_off"; line: string; tag: string;
}
export interface FillList {
  shift: { job_id: string; label: string; site_name: string; post_name: string; start: string; end: string; hours: number;
    requirements: string[]; headcount: number; filled: number; open: number; time_zone: string;
    /** The business's date the shift starts (qualifications must be good on it) and whether the site is on the map. */
    day?: string | null; site_located?: boolean };
  offer_count: number; candidates: Candidate[];
}

export interface HoursPerson { worker_id: string; name: string; worked: number; forecast: number; earns: boolean; overtime_hours: number }
export interface LiveHours {
  time_zone: string; on_clock: number; hours_week: number; overtime_forecast_hours: number; heading: HoursPerson[];
  swap: null | { job_id: string; title: string; start: string; from_worker_id: string; from_name: string;
    to_worker_id: string; to_name: string; to_hours_now: number; saves_hours: number; saves_amount: number | null };
}

export interface StaffingSite {
  location_id: string; name: string; address_line1: string | null; city: string | null; contact_id: string; client_name: string;
  posts: { post_id: string; name: string; requirements: string[]; bill_rate: number | null }[];
}

/** "6a", "2:30p": a short clock time in the business's zone. PURE. */
export function shortTime(iso: string, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).formatToParts(new Date(iso));
  const h = parts.find((p) => p.type === "hour")?.value || "";
  const m = parts.find((p) => p.type === "minute")?.value || "00";
  const ap = (parts.find((p) => p.type === "dayPeriod")?.value || "").toLowerCase().startsWith("p") ? "p" : "a";
  return `${h}${m === "00" ? "" : `:${m}`}${ap}`;
}

/** "Sat" / "Thu Nov 19". PURE. */
export function dayWords(iso: string, tz: string, long = false): string {
  return new Intl.DateTimeFormat("en-US", long ? { timeZone: tz, weekday: "short", month: "short", day: "numeric" } : { timeZone: tz, weekday: "short" }).format(new Date(iso));
}

/** "Gate post 6a-2p: 2 of 2". PURE. */
export function postLine(s: Pick<CoverageShift, "post_name" | "start" | "end" | "filled" | "headcount">, tz: string): string {
  return `${s.post_name} ${shortTime(s.start, tz)}-${shortTime(s.end, tz)}: ${Math.min(s.filled, s.headcount)} of ${s.headcount}`;
}

/** "Jordan Lee called off (sick) at 6:12 AM". PURE. */
export function callOffLine(c: Pick<CoverageCallOff, "name" | "reason" | "at">, tz: string): string {
  const at = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(c.at));
  return `${c.name} called off${c.reason ? ` (${c.reason.toLowerCase()})` : ""} at ${at}`;
}

/** The fill panel's heading: "Fill: Harbor Point, Lobby post, Sat 2p-10p (8 h)". PURE. */
export function fillTitle(f: FillList["shift"]): string {
  return `Fill: ${f.site_name}, ${f.post_name}, ${dayWords(f.start, f.time_zone)} ${shortTime(f.start, f.time_zone)}-${shortTime(f.end, f.time_zone)} (${f.hours} h)`;
}

/** Under the Add a post qualifications box: the names already on the business's list. PURE. */
export function onYourList(names: string[]): string {
  return names.length ? `On your list: ${names.join(", ")}. A new name joins the list.` : "Name each one; it joins your list for Team > a person > Qualifications.";
}

/** Under the fill list when the site has no point on the map. PURE. */
export const SITE_NOT_ON_MAP = "This site's address was not found on the map, so distance is not on file for anyone. Check the site's address on the client.";

/** "Needs: unarmed license, CPR. Ranked by overtime risk first, then distance." PURE. */
export function needsLine(reqs: string[]): string {
  const needs = reqs.length ? `Needs: ${reqs.map((r) => r.toLowerCase().replace(/\bcpr\b/, "CPR")).join(", ")}. ` : "";
  return `${needs}Ranked by overtime risk first, then distance.`;
}

/** The people "Offer to the top N now" offers to: the first N who can be offered. PURE. */
export function topOfferable(list: Candidate[], n: number): Candidate[] {
  return list.filter((c) => !c.blocked).slice(0, Math.max(0, n));
}

/** The tag's color family. PURE. */
export function tagTone(c: Pick<Candidate, "blocked" | "overtime_hours">): "good" | "warn" | "muted" {
  if (c.blocked) return "muted";
  return c.overtime_hours > 0 ? "warn" : "good";
}

/** "Sam Patel: 38 h now, 46 h scheduled". PURE. */
export function headingLine(p: HoursPerson): string {
  return `${p.worked} h now, ${p.forecast} h scheduled`;
}

/** The swap suggestion sentence. PURE. */
export function swapLine(s: NonNullable<LiveHours["swap"]>, tz: string): string {
  const first = s.from_name.split(" ")[0];
  const save = s.saves_amount != null ? `save about $${Math.round(s.saves_amount)} in overtime` : `save ${s.saves_hours} h of overtime`;
  return `Swap ${first}'s ${dayWords(s.start, tz)} ${s.title} to ${s.to_name} (${s.to_hours_now} h) and ${save}.`;
}

export const STAFFING_WORDS = Object.freeze({
  title: "Coverage",
  subtitle: "Sites, posts and the people needed per shift. Call-offs filled in one tap, with live hours and overtime before you assign.",
  tabs: { board: "Coverage", hours: "Live hours" },
  filled: "Shifts filled", openNow: "Open now", otWeek: "Overtime this week",
  onClock: "On the clock now", hoursWeek: "Hours this week", otForecast: "Forecast overtime",
  heading: "Heading into overtime by Sunday",
  noHeading: "Nobody is heading into overtime this week.",
  fill: "Fill", offer: "Offer", offered: (n: number) => `Offered for ${n} seat${n === 1 ? "" : "s"}, waiting for an answer`,
  offerTop: (n: number) => `Offer to the top ${n} now`,
  pickOne: "Pick one person", offerTo: (name: string) => `Offer to ${name}`,
  firstWins: "First to accept gets it; the others see \"filled\". They see the offer in their crew app (texts and phone alerts for offers are coming).",
  notOffered: (n: number) => `${n} new open shift${n === 1 ? "" : "s"} made, not yet offered`,
  addPost: "Add a post", addShift: "Add shifts", swap: "Swap",
  noSites: "No shifts on this day. Add a post at a client's site, then add shifts.",
  pickStaffing: "Coverage is for the Staffing crew app. Pick Staffing in Settings > OLIVER > Your apps to use it.",
});
