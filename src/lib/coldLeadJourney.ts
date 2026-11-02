// lib/coldLeadJourney.ts - the words and the state of the Lead Gen setup
// walkthrough (Settings -> SPARK -> Senders, under the sending domain card).
//
// Scope: SCOPE_DEFAULT_COLD_LEAD_JOURNEY_2026-10-28, Brandon's decision D9:
// after the cold sending domain and mailboxes, (1) review the three emails
// (Email 1, 2A, 2B: two a person; no Email 3 since Brandon's 31 Oct 2026 change,
// "Lets skip the week 3 email. If they haven't booked or engaged after 2 then I
// don't need to send them another one. The client can if they want to.")
// (Publish | Edit | Save & decide later), (2) the journey in plain words
// (Publish | Edit | Save & decide later), (3) the Call list, (4) the first
// leads run ("Run it now?").
//
// Everything here is PURE (no React, no fetch): the journey's words are read
// from the flow's saved definition, so they always follow the days and the
// time the business saved, and which step is done comes from the data
// (each email's lifecycle, the flow's status) plus the viewer's own "decided
// later" / "seen" memory where the data cannot say.
//
// LUMEN GET /api/v1/lead-journey is the answer read here (routes built 28 Oct).
import { WEEKDAYS, timeWords, scheduleWords, weekdayList, holidayList, holidayLabel, type FlowDefinition, type FlowNodeDef } from "./flowDefinition";
import { splitSelectorList } from "./tourTarget";

// -- the answer ----------------------------------------------------------------

export type JourneyEmailKey = "email_1" | "email_2a" | "email_2b";
export type CampaignLife = "draft" | "ready" | "archived";

export interface JourneyCampaign {
  key: JourneyEmailKey;
  campaign_id: number;
  name: string;
  subject: string;
  lifecycle_status: CampaignLife;
}

export type ReplyWatchState = "on" | "off" | "waiting_confirmation" | "not_configured" | "unknown";

export interface LeadJourneyState {
  ok: boolean;
  set_up: boolean;
  flow: { flow_id: string; status: "active" | "paused" | null } | null;
  campaigns: JourneyCampaign[];
  cold_sender: { ready: boolean; mailboxes: number; sends_left_today: number | null };
  reply_watch: { state: ReplyWatchState; message: string; confirm_link?: string };
  message?: string | null;
}

/** The three emails in the order the walkthrough shows them (each lead gets Email 1, then 2A or 2B). */
export const EMAIL_ORDER: JourneyEmailKey[] = ["email_1", "email_2a", "email_2b"];

export const EMAIL_LABEL: Record<JourneyEmailKey, string> = {
  email_1: "Email 1", email_2a: "Email 2A", email_2b: "Email 2B",
};

/** When each email goes, in one short line (D9 step 1). */
export const EMAIL_WHEN: Record<JourneyEmailKey, string> = {
  email_1: "The first email, on a send day at 9:00.",
  email_2a: "A week later, to people who opened or clicked Email 1.",
  email_2b: "A week later, to people who did not open Email 1, with a new subject.",
};

/** Email 1's line with the journey's own time ("on a send day at 9:00 AM"). */
export function emailWhen(key: JourneyEmailKey, time?: unknown): string {
  if (key === "email_1" && typeof time === "string" && /^\d{1,2}:\d{2}$/.test(time)) return `The first email, on a send day at ${timeWords(time)}.`;
  return EMAIL_WHEN[key];
}

function isKey(v: unknown): v is JourneyEmailKey {
  return EMAIL_ORDER.includes(v as JourneyEmailKey);
}

/** The answer, read tolerantly (a missing piece is the safe "not yet"). */
export function normalizeLeadJourney(body: unknown): LeadJourneyState {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const f = b.flow && typeof b.flow === "object" ? b.flow as Record<string, unknown> : null;
  const status = f ? (f.status === "active" || f.status === "paused" ? f.status : null) : null;
  const cs = (b.cold_sender && typeof b.cold_sender === "object" ? b.cold_sender : {}) as Record<string, unknown>;
  const rw = (b.reply_watch && typeof b.reply_watch === "object" ? b.reply_watch : {}) as Record<string, unknown>;
  const states: ReplyWatchState[] = ["on", "off", "waiting_confirmation", "not_configured", "unknown"];
  const campaigns: JourneyCampaign[] = [];
  for (const c of Array.isArray(b.campaigns) ? b.campaigns : []) {
    if (!c || typeof c !== "object") continue;
    const o = c as Record<string, unknown>;
    if (!isKey(o.key)) continue;
    const life = o.lifecycle_status === "ready" || o.lifecycle_status === "archived" ? o.lifecycle_status : "draft";
    campaigns.push({ key: o.key, campaign_id: Number(o.campaign_id), name: String(o.name ?? ""), subject: String(o.subject ?? ""), lifecycle_status: life });
  }
  campaigns.sort((x, y) => EMAIL_ORDER.indexOf(x.key) - EMAIL_ORDER.indexOf(y.key));
  const left = cs.sends_left_today;
  return {
    ok: b.ok !== false,
    set_up: b.set_up === true,
    flow: f && f.flow_id ? { flow_id: String(f.flow_id), status } : null,
    campaigns,
    cold_sender: { ready: cs.ready === true, mailboxes: Number(cs.mailboxes) || 0, sends_left_today: left == null || !Number.isFinite(Number(left)) ? null : Number(left) },
    reply_watch: {
      state: states.includes(rw.state as ReplyWatchState) ? rw.state as ReplyWatchState : "unknown",
      message: String(rw.message ?? ""),
      ...(typeof rw.confirm_link === "string" && rw.confirm_link ? { confirm_link: rw.confirm_link } : {}),
    },
    message: typeof b.message === "string" ? b.message : null,
  };
}

/** A publish / draft answer's campaign merged into the list (the rest unchanged). */
export function withCampaign(list: JourneyCampaign[], body: unknown): JourneyCampaign[] {
  const c = body && typeof body === "object" ? (body as Record<string, unknown>).campaign : null;
  if (!c || typeof c !== "object") return list;
  const o = c as Record<string, unknown>;
  if (!isKey(o.key)) return list;
  const life: CampaignLife = o.lifecycle_status === "ready" || o.lifecycle_status === "archived" ? o.lifecycle_status : "draft";
  return list.map((x) => (x.key === o.key ? {
    ...x,
    lifecycle_status: life,
    ...(o.name != null ? { name: String(o.name) } : {}),
    ...(o.subject != null ? { subject: String(o.subject) } : {}),
  } : x));
}

// -- holidays ------------------------------------------------------------------
// The list lives in flowDefinition.ts (the builder's "holidays" field reads it too).
export { HOLIDAYS, holidayList, holidayLabel } from "./flowDefinition";

// -- the journey in words --------------------------------------------------------

/** "a", "a and b", "a, b and c". */
export function listWords(words: string[], last = "and"): string {
  if (words.length <= 1) return words[0] || "";
  return `${words.slice(0, -1).join(", ")} ${last} ${words[words.length - 1]}`;
}

export interface JourneyDay { day: number; lines: string[] }

export interface JourneyWords {
  /** How many emails each lead gets over how many weeks ("Each lead gets two emails over four weeks."). */
  summary: string;
  /** When it sends, who enters and how many (the Trigger in words). */
  schedule: string[];
  /** Day 0, 2, 5, 7 ... each with what happens that day. */
  days: JourneyDay[];
  /** When someone leaves the journey early. */
  leaves: string;
}

const EXIT_WORDS: Record<string, string> = {
  booked: "book", replied: "reply", unsubscribed: "unsubscribe", bounced: "bounce", became_customer: "become a customer",
};
const EXIT_ORDER = ["booked", "not_interested", "unsubscribed", "bounced", "replied", "became_customer"];

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** The trigger's lines: the days and time, holidays, weekends, who enters, how many. */
export function scheduleLines(c: Record<string, unknown>): string[] {
  const out: string[] = [];
  const repeat = String(c.repeat ?? "").trim() || "weekly";
  const at = timeWords(c.time || "09:00");
  const days = weekdayList(c.weekdays);
  if (repeat === "weekly_days") {
    out.push(days.length
      ? `It sends on ${listWords(days.map((d) => WEEKDAYS[d]))} at ${at}, in your business time zone.`
      : `It sends at ${at}, in your business time zone, on the days you tick (none are ticked yet).`);
  } else {
    out.push(`${scheduleWords(c)}, in your business time zone.`);
  }
  const sendDays = repeat === "weekly_days" ? days : repeat === "daily" ? [0, 1, 2, 3, 4, 5, 6] : [];
  const weekend = sendDays.filter((d) => d === 6 || d === 0).map((d) => WEEKDAYS[d]);
  if (repeat === "weekly_days" || repeat === "daily") {
    out.push(weekend.length ? `It sends on ${listWords(weekend)} too, because that day is picked.` : "Never on a weekend.");
  }
  if (c.skip_holidays === true) {
    const picked = holidayList(c.send_on_holidays).map(holidayLabel);
    out.push(picked.length
      ? `It skips holidays, except ${listWords(picked)}, which you picked.`
      : "It skips holidays (New Year's Day, Thanksgiving, Christmas Day and the rest).");
  } else if (c.skip_holidays === false) {
    out.push("It sends on holidays too.");
  }
  if (String(c.rule ?? "") === "new_leads_days") {
    const back = num(c.days);
    let who = `Who: new leads from the last ${back || "few"} day${back === 1 ? "" : "s"}`;
    if (c.never_emailed === true) who += " that were never emailed";
    who += " and passed the email check";
    if (c.include_inbox_leads === true) who += ", including leads still in your Lead Inbox";
    out.push(`${who}.`);
  }
  const max = num(c.max_per_run);
  if (c.batch_from_cold_mailboxes === true) {
    // max_per_run only applies when the cold mailboxes cannot say (none ready yet): the engine's coldBatchLimit.
    out.push(`How many: the sends your cold mailboxes have left that day (50 for each ready mailbox, so 50, 100 or 150 by your plan), never more than your plan's daily batch${max ? `; up to ${max} until your cold mailboxes are ready` : ""}.`);
  } else if (max) {
    out.push(`How many: up to ${max} each send day.`);
  }
  return out;
}

/** "Email 2A" for a campaign the journey made, else the campaign's name, else "an email". */
function emailName(campaignId: unknown, campaigns: JourneyCampaign[]): string {
  const c = campaigns.find((x) => String(x.campaign_id) === String(campaignId));
  return c ? EMAIL_LABEL[c.key] : "an email";
}

function priorityWords(p: unknown): string {
  const s = String(p ?? "").toLowerCase();
  return s === "from_score" ? "by their score" : s ? `${s} priority` : "normal priority";
}

/**
 * The definition -> what happens on which day. The days come from the waits
 * on the way to each step: a Wait adds its days (hours and minutes as part of
 * a day), "Wait until the same day and time" lands on the same weekday and
 * time as Email 1, `weeks` weeks after it (the next such week when the steps
 * before it already took longer). Every path is walked; a step reached twice
 * keeps its first day.
 */
export function journeyWords(def: FlowDefinition, campaigns: JourneyCampaign[] = []): JourneyWords {
  const byId = new Map(def.nodes.map((n) => [n.id, n] as const));
  const dayOf = new Map<string, number>();
  const firstId = def.entry || def.nodes[0]?.id || null;
  // Depth-first from the entry; the day carried along each path.
  const stack: Array<{ id: string; day: number }> = firstId ? [{ id: firstId, day: 0 }] : [];
  const order: string[] = [];
  while (stack.length) {
    const { id, day } = stack.pop()!;
    if (dayOf.has(id)) continue;
    const n = byId.get(id);
    if (!n) continue;
    dayOf.set(id, day);
    order.push(id);
    const after = dayAfter(n, day);
    const next = [n.next, ...Object.values(n.outcomes || {})].filter((x): x is string => !!x);
    // Pushed in reverse so the first outcome is walked first.
    for (const to of [...new Set(next)].reverse()) stack.push({ id: to, day: after });
  }

  const opt = def.template && typeof def.template === "object" ? (def.template as { options?: Record<string, unknown> }).options : undefined;
  const openOnlyTo2A = String(opt?.open_only_email_2 ?? "2A").toUpperCase() !== "2B";
  const lines = new Map<number, string[]>();
  const add = (day: number, line: string) => {
    const l = lines.get(day) || [];
    if (!l.includes(line)) l.push(line);
    lines.set(day, l);
  };
  const sendsByDay = new Map<number, string[]>();
  for (const id of order) {
    const n = byId.get(id)!;
    const day = dayOf.get(id)!;
    if (n.step_key === "spark.send_campaign") {
      const s = sendsByDay.get(day) || [];
      s.push(emailName(n.config.campaign_id, campaigns));
      sendsByDay.set(day, s);
    } else if (n.step_key === "spark.create_call_task") {
      const skip = Object.entries(n.config).some(([k, v]) => k.startsWith("skip") && v === true);
      add(day, `Anyone who opened or clicked and has not booked goes on your Call list, ${priorityWords(n.config.priority)}${skip ? " (unless they are on it already)" : ""}.`);
    } else if (n.step_key === "spark.flag_for_review") {
      add(day, "Anyone who never opened any email is flagged for review in your Lead Inbox. Nobody is deleted, and they are never emailed again.");
    }
  }
  for (const [day, names] of sendsByDay) {
    const set = [...new Set(names)];
    const has2A = set.includes("Email 2A"), has2B = set.includes("Email 2B");
    if (has2A && has2B) {
      add(day, openOnlyTo2A
        ? "Email 2A goes to people who opened or clicked Email 1; Email 2B, with a new subject, goes to people who did not open it."
        : "Email 2A goes to people who clicked Email 1; Email 2B, with a new subject, goes to everyone else.");
      for (const other of set.filter((x) => x !== "Email 2A" && x !== "Email 2B")) add(day, `${capital(other)} goes out.`);
    } else {
      for (const name of set) add(day, `${capital(name)} goes out${day === 0 ? ", spread across your cold mailboxes" : ""}.`);
    }
  }
  // The day the second email is picked: a branch whose ways lead to different emails.
  for (const id of order) {
    const n = byId.get(id)!;
    const targets = [...new Set(Object.values(n.outcomes || {}).filter((x): x is string => !!x))];
    if (targets.length < 2) continue;
    const firstSends = targets.map((t) => firstSendFrom(t, byId, campaigns));
    if (firstSends.includes("Email 2A") && firstSends.includes("Email 2B") && !targets.some((t) => byId.get(t)?.step_key === "spark.create_call_task")) {
      add(dayOf.get(id)!, openOnlyTo2A
        ? "It decides which second email each person gets: opened or clicked Email 1 means Email 2A, no open means Email 2B."
        : "It decides which second email each person gets: clicked Email 1 means Email 2A, everyone else gets Email 2B.");
    }
  }
  const days = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([day, l]) => ({ day, lines: l }));
  const lastSendDay = Math.max(-1, ...[...sendsByDay.keys()]);
  return { summary: summaryWords(mostSendsOnAWay(firstId, byId), days, lastSendDay), schedule: scheduleLines(def.start.config || {}), days, leaves: leavesWords(def) };
}

const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const countWords = (n: number, one: string, many: string) => `${COUNT_WORDS[n] ?? String(n)} ${n === 1 ? one : many}`;

/** The most emails one person gets on any way through the journey (a person takes one way at each branch). */
function mostSendsOnAWay(entry: string | null, byId: Map<string, FlowNodeDef>): number {
  const memo = new Map<string, number>();
  const walk = (id: string | null | undefined, seen: Set<string>): number => {
    if (!id || seen.has(id)) return 0;
    if (memo.has(id)) return memo.get(id)!;
    const n = byId.get(id);
    if (!n) return 0;
    const next = new Set([...seen, id]);
    const ways = [n.next, ...Object.values(n.outcomes || {})].filter((x): x is string => !!x);
    const best = Math.max(0, ...ways.map((to) => walk(to, next)));
    const total = (n.step_key === "spark.send_campaign" ? 1 : 0) + best;
    memo.set(id, total);
    return total;
  };
  return walk(entry, new Set());
}

/** "Each lead gets two emails over four weeks. After the second, it sends nothing more: ..." PURE. */
export function summaryWords(sends: number, days: JourneyDay[], lastSendDay: number): string {
  const lastDay = days.length ? days[days.length - 1].day : 0;
  const weeks = Math.max(1, Math.ceil(lastDay / 7));
  let out = `Each lead gets ${countWords(sends, "email", "emails")} over ${countWords(weeks, "week", "weeks")}.`;
  const laterChecks = days.some((d) => d.day > lastSendDay && d.lines.some((l) => /Call list|flagged for review/.test(l)));
  if (sends > 0 && laterChecks) out += " After the last email it sends nothing more; it only checks who goes on your Call list and, at the end, flags for review anyone who never opened or clicked.";
  return out;
}

function capital(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** The day after a step: a wait moves it on; anything else takes no time. */
function dayAfter(n: FlowNodeDef, day: number): number {
  if (n.step_key === "global.wait") {
    const c = n.config || {};
    return day + Math.floor(num(c.days) + num(c.hours) / 24 + num(c.minutes) / 1440);
  }
  if (n.step_key === "global.wait_same_time") {
    const weeks = Math.max(1, Math.floor(num(n.config?.weeks)) || 1);
    let target = weeks * 7;
    while (target <= day) target += 7;
    return target;
  }
  return day;
}

/** The first email a way sends ("Email 2A"), following next only, or "" when none. */
function firstSendFrom(id: string, byId: Map<string, FlowNodeDef>, campaigns: JourneyCampaign[]): string {
  const seen = new Set<string>();
  let cur: string | null | undefined = id;
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const n = byId.get(cur);
    if (!n) return "";
    if (n.step_key === "spark.send_campaign") return emailName(n.config.campaign_id, campaigns);
    cur = n.next ?? null;
  }
  return "";
}

/** "Someone leaves the journey the moment they book, are tagged not interested, ..." */
export function leavesWords(def: { exit_tags?: unknown; exit_when?: unknown }): string {
  const when = new Set((Array.isArray(def.exit_when) ? def.exit_when : []).map(String));
  const tags = (Array.isArray(def.exit_tags) ? def.exit_tags : []).map((t) => String(t).toLowerCase().replace(/[\s-]+/g, "_"));
  if (tags.some((t) => t === "booked" || t === "booked_a_call")) when.add("booked");
  if (tags.includes("not_interested")) when.add("not_interested");
  const parts = EXIT_ORDER.filter((k) => when.has(k)).map((k) => (k === "not_interested" ? "are tagged not interested" : EXIT_WORDS[k]));
  if (!parts.length) return "Someone leaves the journey when they reach its end.";
  return `Someone leaves the journey the moment they ${listWords(parts, "or")}.`;
}

/** "Day 0", "Day 2" ... with the send time on a send day. */
export function dayTitle(d: JourneyDay, time?: unknown): string {
  const sends = d.lines.some((l) => /goes out|goes to people/.test(l));
  return sends && typeof time === "string" && /^\d{1,2}:\d{2}$/.test(time) ? `Day ${d.day}, ${timeWords(time)}` : `Day ${d.day}`;
}

// -- the walkthrough's state -------------------------------------------------------

/** What the viewer decided where the data cannot say (kept in this browser, per journey). */
export interface WalkMemory {
  /** Emails saved with "Save & decide later". */
  emails_later: JourneyEmailKey[];
  /** The journey saved with "Save & decide later" (left switched off). */
  journey_later: boolean;
  /** The Call list step was read. */
  call_list_seen: boolean;
  /** The first leads run: ran, or "Not now". */
  first_run: "ran" | "not_now" | null;
}

export const EMPTY_MEMORY: WalkMemory = Object.freeze({ emails_later: [], journey_later: false, call_list_seen: false, first_run: null }) as WalkMemory;

export function memoryKey(flowId: string | null | undefined): string {
  return `iadm.spark.leadJourneyWalk.${flowId || "none"}`;
}

/** The stored memory, read tolerantly (anything unreadable is the empty memory). */
export function readMemory(raw: string | null | undefined): WalkMemory {
  if (!raw) return { ...EMPTY_MEMORY, emails_later: [] };
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (!o || typeof o !== "object") return { ...EMPTY_MEMORY, emails_later: [] };
    return {
      emails_later: (Array.isArray(o.emails_later) ? o.emails_later : []).filter(isKey),
      journey_later: o.journey_later === true,
      call_list_seen: o.call_list_seen === true,
      first_run: o.first_run === "ran" || o.first_run === "not_now" ? o.first_run : null,
    };
  } catch {
    return { ...EMPTY_MEMORY, emails_later: [] };
  }
}

export type EmailState = "ready" | "later" | "archived" | "to_review";

/** One email's state: Ready (the data) wins; else the viewer's "decide later"; else still to review. */
export function emailState(c: Pick<JourneyCampaign, "key" | "lifecycle_status">, mem: WalkMemory): EmailState {
  if (c.lifecycle_status === "ready") return "ready";
  if (c.lifecycle_status === "archived") return "archived";
  return mem.emails_later.includes(c.key) ? "later" : "to_review";
}

export const EMAIL_STATE_WORDS: Record<EmailState, string> = {
  ready: "Ready", later: "Draft (decide later)", archived: "Archived", to_review: "Draft",
};

/** After Publish or Save & decide later on an email: the memory to keep. */
export function rememberEmail(mem: WalkMemory, key: JourneyEmailKey, later: boolean): WalkMemory {
  const rest = mem.emails_later.filter((k) => k !== key);
  return { ...mem, emails_later: later ? [...rest, key] : rest };
}

export type JourneyStepState = "on" | "later" | "to_review" | "unknown";

/** The journey's state: on (the data), else decided later, else still to review; unknown when its status could not be read. */
export function journeyState(flow: LeadJourneyState["flow"], mem: WalkMemory): JourneyStepState {
  if (flow?.status === "active") return "on";
  if (mem.journey_later) return "later";
  if (!flow || flow.status === null) return "unknown";
  return "to_review";
}

export type WalkStepKey = "emails" | "journey" | "call_list" | "first_run";
export const WALK_STEPS: Array<{ key: WalkStepKey; title: string }> = [
  { key: "emails", title: "Review your emails" },
  { key: "journey", title: "Your Lead Journey" },
  { key: "call_list", title: "Your Call list" },
  { key: "first_run", title: "Your first leads run" },
];

export interface WalkStep { key: WalkStepKey; n: number; title: string; done: boolean; status: string }

/** The four steps, each with its done state and a short status line. */
export function walkSteps(state: Pick<LeadJourneyState, "flow" | "campaigns">, mem: WalkMemory): WalkStep[] {
  const emails = EMAIL_ORDER.map((k) => state.campaigns.find((c) => c.key === k)).filter((c): c is JourneyCampaign => !!c);
  const states = emails.map((c) => emailState(c, mem));
  const ready = states.filter((s) => s === "ready").length;
  const open = states.filter((s) => s === "to_review").length;
  const emailsDone = emails.length === EMAIL_ORDER.length && open === 0;
  const js = journeyState(state.flow, mem);
  return WALK_STEPS.map((s, i) => {
    let done = false;
    let status = "";
    if (s.key === "emails") {
      done = emailsDone;
      status = emails.length === 0 ? "Not made yet" : open ? `${open} to review` : `${ready} of ${emails.length} Ready`;
    } else if (s.key === "journey") {
      done = js === "on" || js === "later";
      status = js === "on" ? "On" : js === "later" ? "Off (decide later)" : js === "unknown" ? "Could not read whether it is on" : "Off";
    } else if (s.key === "call_list") {
      done = mem.call_list_seen;
      status = done ? "Read" : "";
    } else {
      done = mem.first_run !== null;
      status = mem.first_run === "ran" ? "Ran" : mem.first_run === "not_now" ? "Not now" : "";
    }
    return { key: s.key, n: i + 1, title: s.title, done, status };
  });
}

/** The step that opens first: the first one not done, else none (all done). */
export function firstOpenStep(steps: WalkStep[]): WalkStepKey | null {
  return steps.find((s) => !s.done)?.key ?? null;
}

/**
 * The step a tour or Self Guided stop points inside, from its selector list (2 Nov 2026,
 * Brandon's Lead Gen walk steps 8-9: the stop lit the box but never opened the step).
 * The first selector in the list that names a hook inside one of the four steps wins;
 * selectors for the whole section or the Cold Emails card name no step.
 */
export const TOUR_HOOK_STEP: Record<string, WalkStepKey> = {
  "leadjourney-step-emails": "emails",
  "leadjourney-emails": "emails",
  "leadjourney-step-journey": "journey",
  "journey-words": "journey",
  "journey-summary": "journey",
  "reply-watch": "journey",
  "leadjourney-journey-actions": "journey",
  "leadjourney-step-call_list": "call_list",
  "leadjourney-step-first_run": "first_run",
  "leadjourney-run": "first_run",
  "publish-first": "first_run",
};
export function tourStepFor(selectorList: string): WalkStepKey | null {
  for (const sel of splitSelectorList(String(selectorList || ""))) {
    const hooks = [...sel.matchAll(/data-(?:tour|walk)=["']([^"']+)["']/g)].map((m) => m[1]);
    const hook = hooks.find((h) => TOUR_HOOK_STEP[h]);
    if (hook) return TOUR_HOOK_STEP[hook];
    const email = /data-walk-email=["']?([a-z0-9_]+)/.exec(sel);
    if (email) return "emails";
  }
  return null;
}

/** Run it now is offered only while the journey is on. */
export function canRunNow(flow: LeadJourneyState["flow"]): boolean {
  return flow?.status === "active";
}

/** The run's answer in one sentence: the server's own, else the counts. */
export function runAnswerWords(a: { message?: string; matched?: number; entered?: number; already_in?: number }): string {
  const m = String(a.message ?? "").trim();
  if (m) return m;
  const matched = Number(a.matched) || 0, entered = Number(a.entered) || 0, already = Number(a.already_in) || 0;
  if (!matched && !entered) return "Nobody matched this run: there are no new leads to send to right now.";
  return `${matched} lead${matched === 1 ? "" : "s"} matched; ${entered} entered the journey${already ? ` (${already} ${already === 1 ? "was" : "were"} in it already)` : ""}. Email 1 goes to them now.`;
}

/** The Call list's checks (D7) through the end of week 4, in words, by priority. No email after Email 2 (31 Oct 2026). */
export const CALL_LIST_WHEN: Array<{ day: number; priority: string; words: string }> = [
  { day: 2, priority: "High", words: "two days after Email 1, anyone who opened or clicked it and has not booked" },
  { day: 9, priority: "Normal", words: "two days after Email 2, anyone who opened or clicked either email and is not on the list already" },
  { day: 14, priority: "Low", words: "a week after Email 2, anyone who opened or clicked either email, has not booked and is not on the list already" },
  { day: 21, priority: "Low", words: "two weeks after Email 2, the same check again" },
  { day: 28, priority: "Low", words: "the last check: anyone who opened or clicked either email goes on the list; anyone who never did is flagged for review in your Lead Inbox instead" },
];

/** The status of a refused SPARK call ("SPARK API 409: {...}" -> 409), or null. */
export function sparkStatus(e: unknown): number | null {
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  const m = /^SPARK API (\d{3})\b/.exec(msg);
  return m ? Number(m[1]) : null;
}

/** A business without SPARK Leads: every /lead-journey route answers 409, and the walkthrough shows nothing. */
export function isNoLeadsPackage(e: unknown): boolean {
  return sparkStatus(e) === 409;
}

/** An activate refusal's errors as sentences (each once), or [] when it carried none. */
export function refusalSentences(errors: Array<{ message: string }> | null | undefined): string[] {
  return [...new Set((errors || []).map((x) => String(x?.message ?? "").trim()).filter(Boolean))];
}
