// lib/sendingDomain.ts — the words on the "Sending domain" card (Settings ->
// SPARK -> Senders). Every Lead Gen business sends its cold email from its own
// sending domain and mailboxes (Brandon 27 Oct 2026; scope
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES_2026-10-27). PURE: no React.

export interface SendingQuote { domain: string; first_year_cents: number; renewal_cents: number }
export interface FreeEmail { mailboxes: number; monthly_cents: number; free_until: string | null }
export interface SendingMailbox {
  address: string;
  cap_today?: number;
  sent_today?: number;
  left_today?: number;
  sending_day?: number;
  ramping?: boolean;
  daily_cap?: number;
  status?: string;
  /** Why a paused mailbox paused (arion: bounces, blocklisted, host_refused, owner), and the measured words. */
  paused_reason?: string | null;
  paused_detail?: string | null;
  paused_at?: string | null;
}
export interface SendingDomainRow {
  domain: string;
  status: string;
  first_year_cents?: number | null;
  renewal_cents?: number | null;
  chosen_by_owner?: boolean;
  free_mailboxes?: number;
  mail_free_until?: string | null;
  active_at?: string | null;
  auto_setup?: boolean;
}
export interface SendingDomainState {
  ok: boolean;
  has_leads: boolean;
  plan_label: string | null;
  mailbox_count: number;
  business_domain: string | null;
  domain: SendingDomainRow | null;
  mailboxes: SendingMailbox[];
  send_capacity: number | null;
  /** Where the setup really is: the five steps (17 Nov 2026). null when it cannot be said. */
  setup?: SendingSetup | null;
  /** The inbox replies are forwarded to. */
  reply_to?: string | null;
  status_unknown?: boolean;
  pick_own: { monthly_cents: number; active: boolean };
  message: string | null;
}

/** 1499 -> "$14.99". */
export function dollars(cents: number | null | undefined): string {
  const n = Number(cents);
  return Number.isFinite(n) ? `$${(n / 100).toFixed(2)}` : "-";
}

/** "$14.99 the first year, then $17.99 a year". */
export function priceLine(q: { first_year_cents?: number | null; renewal_cents?: number | null } | null | undefined): string {
  if (!q || q.first_year_cents == null || q.renewal_cents == null) return "";
  if (q.first_year_cents === q.renewal_cents) return `${dollars(q.renewal_cents)} a year`;
  return `${dollars(q.first_year_cents)} the first year, then ${dollars(q.renewal_cents)} a year`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2028-08-23" -> "Aug 23, 2028" (the date as written, never shifted by a time zone). */
export function dayLabel(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return "";
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** "Free: up to 100 mailboxes on this domain, free until Aug 23, 2028." */
export function freeEmailLine(fe: { mailboxes?: number; free_until?: string | null } | null | undefined): string {
  const n = Number(fe?.mailboxes) || 100;
  const until = dayLabel(fe?.free_until);
  return `Email is free: up to ${n} mailboxes on this domain${until ? `, free until ${until}` : ""}.`;
}

/* ── 17 Nov 2026: the card says the truth ────────────────────────────────────
 * Brandon: "unacceptable. I need to be able to do the process ... it's telling
 * me they are done and/or being set up so they need to be getting worked on or
 * if there is a problem we need a retry button or an open support ticket".
 * One sentence ("We're setting up ... up to two days") stood for four different
 * situations and never changed; IA's own row sat 15 days behind it.
 *
 * Now: FIVE STEPS, each done / being worked on / waiting / a problem, who it
 * waits on and since when (arion-api lib/coldSenderSteps.js says what is true;
 * this file only writes the words). Approved mockup, state by state:
 * knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html (A to M); scope
 * SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL_2026-11-17. The 2 Nov rule stays: no
 * line says what was paid for. Brandon's caveat on the approval ("keep it as
 * the select the mailbox names") is the names form: an automatic setup makes no
 * mailbox until the owner has confirmed the names.
 */

export type StepMark = "done" | "work" | "wait" | "prob" | "stop" | "todo";
export type StepWho = "us" | "team" | "you" | null;
export interface SetupStep {
  n: number;
  key: "domain" | "records" | "email" | "mailboxes" | "replies";
  state: "done" | "working" | "waiting" | "problem" | "stopped" | "todo";
  waiting_on?: StepWho;
  since?: string | null;
  done_at?: string | null;
  tries?: number;
  limit_at?: string | null;
  retrying?: boolean;
  refused?: string | null;
  planned?: number;
  made?: number;
  addresses?: { address: string; made: boolean }[];
  reply_to?: string | null;
  confirmed?: number;
  total?: number;
  sent_at?: string | null;
}
export type SetupStateName = "setting_up" | "retrying" | "waiting_team" | "stuck" | "waiting_names" | "waiting_owner" | "ready" | "stopped";
export interface SendingSetup {
  current: number | null;
  state: SetupStateName;
  stuck: boolean;
  stopped: boolean;
  stopped_at?: string | null;
  names_pending: boolean;
  planned_names?: string[];
  auto_setup?: boolean;
  since?: string | null;
  limit_at?: string | null;
  last_checked_at?: string | null;
  ticket?: { id: string; ref: string; opened_at: string | null; step: number | null } | null;
  ticket_pending?: boolean;
  forwarders_confirmed?: boolean | null;
  steps: SetupStep[];
}

/** The five steps, as the card names them (the approved words; question 2). */
export const STEP_TITLES = [
  "Sending domain registered",
  "Email records set",
  "Email turned on for the domain",
  "Sending mailboxes made",
  "Replies forwarded to",
] as const;

/** Where the owner reads the ticket our software opened for them (their own requests list). */
export const TICKET_ROUTE = "/app/consulting/requests";

const pad = (n: number) => String(n).padStart(2, "0");
function parts(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}
/** "2:14 PM" in the reader's own time. */
export function timeLabel(iso: string | null | undefined): string {
  const d = parts(iso);
  if (!d) return "";
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(d.getMinutes())} ${h < 12 ? "AM" : "PM"}`;
}
/** "Nov 17" (the year only when it is not this one). */
export function dateLabel(iso: string | null | undefined, now: Date = new Date()): string {
  const d = parts(iso);
  if (!d) return "";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}${d.getFullYear() === now.getFullYear() ? "" : `, ${d.getFullYear()}`}`;
}
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** "Nov 17, 2:14 PM": a moment, always with its time. */
export function momentLabel(iso: string | null | undefined, now: Date = new Date()): string {
  return parts(iso) ? `${dateLabel(iso, now)}, ${timeLabel(iso)}` : "";
}
/** "Nov 14 at 11:23 AM": a moment inside a sentence. */
export function momentInSentence(iso: string | null | undefined, now: Date = new Date()): string {
  return parts(iso) ? `${dateLabel(iso, now)} at ${timeLabel(iso)}` : "";
}
/** When a step was done: "Nov 17, 2:14 PM" today, "Nov 2" on an earlier day. */
export function doneLabel(iso: string | null | undefined, now: Date = new Date()): string {
  const d = parts(iso);
  if (!d) return "";
  return sameDay(d, now) ? momentLabel(iso, now) : dateLabel(iso, now);
}
/** The time today ("2:10 PM"), with the date on any other day ("Nov 16, 2:10 PM"). */
export function clockLabel(iso: string | null | undefined, now: Date = new Date()): string {
  const d = parts(iso);
  if (!d) return "";
  return sameDay(d, now) ? timeLabel(iso) : momentLabel(iso, now);
}
/** "4 days" / "1 day" / "5 hours" / "40 minutes": how long something has waited. */
export function sinceWords(iso: string | null | undefined, now: Date = new Date()): string {
  const d = parts(iso);
  if (!d) return "";
  const m = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 60000));
  if (m >= 2880) return `${Math.floor(m / 1440)} days`;
  if (m >= 1440) return "1 day";
  if (m >= 120) return `${Math.floor(m / 60)} hours`;
  if (m >= 60) return "1 hour";
  if (m === 1) return "1 minute";
  return `${m} minutes`;
}
const USUAL: Record<number, string> = { 1: "a few minutes", 2: "under a minute", 3: "1 business day", 4: "a few minutes" };
const locals = (xs: string[]) => xs.map((a) => `${a.split("@")[0]}@`);
const andList = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export interface CardLine { n: number; mark: StepMark; title: string; who: "Waiting on our team" | "Waiting on you" | null; detail: string }
export interface CardButton { id: "retry" | "ticket" | "resend"; label: string; primary: boolean }
export interface CardView {
  /** The sentence beside the domain name. */
  headline: { text: string; tone: "plain" | "ok" | "warn" | "bad" };
  /** The notice above the steps box, if any (bold lead + the rest). */
  note: { tone: "info" | "warn" | "bad"; lead: string; text: string } | null;
  /** The steps (five; two when ready to send with the owner's click left; none when finished or stopped). */
  lines: CardLine[];
  buttons: CardButton[];
  /** Beside the buttons: "Last checked 2:10 PM". */
  checked: string;
  /** The owner still has to confirm the mailbox names (the names form shows). */
  askNames: boolean;
  /** Finished: the one line under the domain ("Set up Nov 17. Replies go to ..."). */
  finishedLine: string | null;
  /** The mailboxes' day rows show (the domain is sending). */
  showMailboxes: boolean;
}

/** "Step 3 of 5: waiting on our team for 4 days" and its kin: the sentence beside the domain. PURE. */
export function headline(setup: SendingSetup | null | undefined, now: Date = new Date()): CardView["headline"] {
  if (!setup) return { text: "", tone: "plain" };
  const n = setup.current;
  const on = setup.steps.find((s) => s.n === n) || null;
  switch (setup.state) {
    case "ready": return { text: "Ready to send", tone: "ok" };
    case "waiting_owner": return { text: "Ready to send. One thing left for you.", tone: "ok" };
    case "stopped": return { text: `Stopped at step ${n} of 5${setup.stopped_at ? ` on ${dateLabel(setup.stopped_at, now)}` : ""}`, tone: "bad" };
    case "retrying": return { text: `Step ${n} of 5 didn't work yet. We're retrying.`, tone: "warn" };
    case "stuck": return { text: `Step ${n} of 5: waiting on ${on?.waiting_on === "team" ? "our team" : "us"} for ${sinceWords(on?.since, now)}`, tone: "warn" };
    // 19 Nov 2026: "not on you" only when nothing waits on the owner; an automatic setup's names may still be theirs.
    case "waiting_team": return { text: setup.names_pending ? `Setting up: step ${n} of 5. Waiting on our team, and on you for your mailbox names.` : `Setting up: step ${n} of 5. Waiting on our team, not on you.`, tone: "plain" };
    case "waiting_names": return { text: `Setting up: step ${n} of 5. Waiting on you.`, tone: "plain" };
    default: return { text: `Setting up: step ${n} of 5`, tone: "plain" };
  }
}

/** The sentence about the ticket inside a stuck step. PURE. */
function ticketTail(setup: SendingSetup): string {
  if (setup.ticket?.ref) return `Ticket #${setup.ticket.ref} is open.`;
  return "We are telling our team now.";
}

/**
 * The step rows, with the approved words. `domain` is the sending domain,
 * `replyTo` the owner's inbox (the server's; "your inbox" when unknown). PURE.
 */
export function stepLines(setup: SendingSetup | null | undefined, o: { domain: string; replyTo?: string | null; now?: Date } = { domain: "" }): CardLine[] {
  if (!setup) return [];
  const now = o.now || new Date();
  const inbox = o.replyTo || setup.steps[4]?.reply_to || "your inbox";
  const s4 = setup.steps[3];
  const planned = Number(s4?.planned) || (s4?.addresses?.length ?? 0);
  const names = locals((s4?.addresses || []).map((a) => a.address));
  if (setup.state === "ready" || setup.state === "stopped") return [];
  // G: ready to send, the owner's click left: the four finished steps fold into one row.
  if (setup.state === "waiting_owner") {
    const s5 = setup.steps[4];
    const total = Number(s5?.total) || planned;
    const one = total === 1;
    return [
      { n: 4, mark: "done", title: `Domain, email records, email and ${planned} mailbox${planned === 1 ? "" : "es"}`, who: null, detail: `Done ${doneLabel(s4?.done_at, now)}`.trim() },
      {
        n: 5, mark: "wait", title: `${STEP_TITLES[4]} ${inbox}`, who: "Waiting on you",
        detail: `We sent ${one ? "a confirmation email" : `${total} confirmation emails`} to ${inbox}${s5?.sent_at ? ` on ${momentInSentence(s5.sent_at, now)}` : ""}${one ? "" : ", one for each mailbox"}. Click the link in ${one ? "it" : "each"} so replies reach you. Until then replies stay in the sending mailbox. Confirmed so far: ${Number(s5?.confirmed) || 0} of ${total}.`,
      },
    ];
  }
  return setup.steps.map((s): CardLine => {
    const base = STEP_TITLES[s.n - 1];
    let title: string = base;
    if (s.n === 4) title = `${base} (${planned})`;
    if (s.n === 5) title = `${base} ${inbox}`;
    if (s.state === "done") return { n: s.n, mark: "done", title, who: null, detail: s.done_at ? `Done ${doneLabel(s.done_at, now)}` : "Done" };
    if (s.state === "todo") {
      let detail = "";
      if (s.n === 4) {
        const list = names.join(", ");
        // From step 3 on the mailboxes are next: say when they are made.
        detail = (setup.current || 0) >= 3 && !setup.names_pending ? `${list ? `${list}. ` : ""}Made within 10 minutes of step 3.` : list;
      }
      return { n: s.n, mark: "todo", title, who: null, detail };
    }
    // The step it is on.
    const since = s.since || setup.since;
    const stuck = setup.stuck;
    const tail = stuck ? ticketTail(setup) : "";
    if (s.n === 1) {
      return {
        n: 1, mark: stuck ? "prob" : "work", title, who: null,
        detail: stuck ? `Waiting since ${momentLabel(since, now)} (${sinceWords(since, now)}). This usually takes ${USUAL[1]}. ${tail}` : `Registering ${o.domain}. Usually a few minutes. We check every 10 minutes.`,
      };
    }
    if (s.n === 2) {
      if (stuck) return { n: 2, mark: "prob", title, who: null, detail: `Waiting since ${momentLabel(since, now)} (${sinceWords(since, now)}). This usually takes ${USUAL[2]}. ${tail}` };
      if (s.state === "problem") return { n: 2, mark: "prob", title, who: null, detail: retryWords(s, since, now) };
      return { n: 2, mark: "work", title, who: null, detail: "Writing the records that make your mail trusted. Usually under a minute." };
    }
    if (s.n === 3) {
      if (stuck) return { n: 3, mark: "prob", title, who: "Waiting on our team", detail: `Waiting since ${momentLabel(since, now)} (${sinceWords(since, now)}). This usually takes ${USUAL[3]}. ${tail}` };
      return { n: 3, mark: "wait", title, who: "Waiting on our team", detail: `Our team turns email on for your domain by hand. Started ${momentLabel(since, now)}. Usually done within 1 business day.` };
    }
    if (s.n === 4) {
      const made = (s.addresses || []).filter((a) => a.made).map((a) => a.address);
      const rest = (s.addresses || []).filter((a) => !a.made).map((a) => a.address);
      if (setup.names_pending) return { n: 4, mark: "wait", title, who: "Waiting on you", detail: "Confirm your sending mailbox names above. We make them as soon as you do." };
      const madeWords = made.length ? `${andList(locals(made))} made. ` : "";
      if (s.state === "problem") {
        const bad = s.refused ? `${s.refused.split("@")[0]}@` : andList(locals(rest));
        const what = `${madeWords}${bad} couldn't be made yet.`;
        return { n: 4, mark: "prob", title: `${base}: ${made.length} of ${planned}`, who: null, detail: stuck ? `${what} Waiting since ${momentLabel(since, now)} (${sinceWords(since, now)}). ${tail}` : `${what} ${retryWords(s, since, now).replace("The last try didn't work. ", "")}` };
      }
      return { n: 4, mark: "work", title: `${base}: ${made.length} of ${planned}`, who: null, detail: `${madeWords}${andList(locals(rest))} ${rest.length === 1 ? "is" : "are"} being made now.` };
    }
    return { n: 5, mark: "wait", title, who: "Waiting on you", detail: "" };
  });
}

/** "The last try didn't work. We try again every 10 minutes. Tried 3 times since 2:14 PM. If it is still not done by 4:14 PM we open a support ticket for you." PURE. */
function retryWords(s: SetupStep, since: string | null | undefined, now: Date): string {
  const tries = Math.max(1, Number(s.tries) || 1);
  const by = s.limit_at ? ` If it is still not done by ${clockLabel(s.limit_at, now)} we open a support ticket for you.` : "";
  return `The last try didn't work. We try again every 10 minutes. Tried ${tries} time${tries === 1 ? "" : "s"} since ${clockLabel(since, now)}.${by}`;
}

/** Everything the card shows for a sending domain that exists. PURE. */
export function cardView(state: Pick<SendingDomainState, "domain" | "setup" | "reply_to" | "send_capacity" | "mailboxes"> | null | undefined, now: Date = new Date()): CardView | null {
  const row = state?.domain;
  if (!row) return null;
  const setup = state?.setup || null;
  const replyTo = state?.reply_to || null;
  // An API that does not say where the setup is (an older arion-api): only what is certain.
  if (!setup) {
    const ready = row.status === "active";
    return {
      headline: ready ? { text: "Ready to send", tone: "ok" } : { text: "Setting up", tone: "plain" },
      note: null, lines: [], buttons: ready ? [] : [{ id: "retry", label: "Check again now", primary: false }], checked: "", askNames: false,
      finishedLine: null, showMailboxes: ready,
    };
  }
  const lines = stepLines(setup, { domain: row.domain, replyTo, now });
  const buttons: CardButton[] = [];
  let note: CardView["note"] = null;
  let finishedLine: string | null = null;
  const checkedAt = setup.last_checked_at ? clockLabel(setup.last_checked_at, now) : "";
  let checked = checkedAt ? `Last checked ${checkedAt}` : "";
  const ticket = setup.ticket?.ref || null;
  switch (setup.state) {
    case "ready": {
      const made = setup.steps[3]?.done_at ? `Set up ${dateLabel(setup.steps[3].done_at, now)}. ` : "";
      const to = replyTo ? `Replies go to ${replyTo}. ` : "";
      const left = state?.send_capacity != null ? `Sends left today across your mailboxes: ${state.send_capacity}.` : "";
      finishedLine = `${made}${to}${left}`.trim();
      checked = "";
      break;
    }
    case "waiting_owner": {
      const many = (Number(setup.steps[4]?.total) || 0) !== 1;
      buttons.push({ id: "resend", label: many ? "Send them again" : "Send it again", primary: true }, { id: "retry", label: "Check again now", primary: false });
      checked = "";
      break;
    }
    case "stopped":
      note = {
        tone: "bad", lead: "Setup stopped.",
        text: `We could not finish ${row.domain}. ${ticket ? `Support ticket #${ticket} is open and our team will contact you.` : "Our team has it and will contact you."} Nothing more was charged.`,
      };
      if (ticket) buttons.push({ id: "ticket", label: "See the ticket", primary: false });
      checked = "";
      break;
    case "stuck":
      note = {
        tone: "warn", lead: "This is taking longer than it should.",
        text: `${ticket ? `We opened support ticket #${ticket} for you${setup.ticket?.opened_at ? ` on ${momentInSentence(setup.ticket.opened_at, now)}` : ""}.` : "We are telling our team now."} You don't need to do anything.`,
      };
      buttons.push({ id: "retry", label: "Check again now", primary: true });
      if (ticket) buttons.push({ id: "ticket", label: "See the ticket", primary: false });
      break;
    case "retrying":
      buttons.push({ id: "retry", label: "Try again now", primary: true });
      checked = checkedAt ? `Last tried ${checkedAt}` : "";
      break;
    case "waiting_team":
      buttons.push({ id: "retry", label: "Check again now", primary: false });
      checked = checkedAt ? `Last checked ${checkedAt}: still waiting on our team.` : "";
      break;
    default:
      buttons.push({ id: "retry", label: "Check again now", primary: false });
  }
  // The Leads plan started it (state A): said while it is being set up and nothing is wrong. Not while a
  // step is being retried: Try again now is there to press, so "nothing to press" would not be true.
  if (!note && setup.auto_setup && ["setting_up", "waiting_team", "waiting_names"].includes(setup.state)) {
    note = setup.names_pending
      ? { tone: "info", lead: "", text: "Your Leads plan includes this. We're setting it up for you. One thing for you: confirm your sending mailbox names." }
      : { tone: "info", lead: "", text: "Your Leads plan includes this. We're setting it up for you; there is nothing to press." };
  }
  return {
    headline: headline(setup, now), note, lines, buttons, checked,
    askNames: !!setup.names_pending && !setup.stopped,
    finishedLine,
    showMailboxes: setup.state === "ready" || setup.state === "waiting_owner",
  };
}

/**
 * The cold sender card tells the page its domain changed (a check moved it on), so the Set up your Lead
 * Journey box under it reads again: before 19 Nov 2026 the box kept "Your sending domain is not ready yet"
 * and Publish off until a reload (D-COLD-JOURNEY-STALE-AFTER-CHECK).
 */
export const SENDING_DOMAIN_CHANGED_EVENT = "spark:sending-domain-changed";
export function announceSendingDomainChanged(): void {
  try { window.dispatchEvent(new CustomEvent(SENDING_DOMAIN_CHANGED_EVENT)); } catch { /* no window (a test or the server) */ }
}

/** The notice when the status cannot be read (state J; before 17 Nov 2026 the card showed only its heading). */
export const STATUS_UNKNOWN_WORDS = "We can't read your sending domain's status right now. Nothing is lost and nothing was bought. Try again in a minute.";
/** The names form (the approved mockup's state L fields; Brandon's caveat on the automatic setup). */
export const NAMES_HEADING = "Your sending mailboxes (change any of them)";
export const NAMES_BUTTON = "OK, use these names";
/** The Leads line on Plan & Pricing (approved question 4). */
export function leadsIncludesLine(mailboxes: number): string {
  return `Includes your cold email sending domain and ${mailboxes} sending mailbox${mailboxes === 1 ? "" : "es"}. We set them up for you.`;
}

/**
 * "Day 2 of warming up: 3 of 25 sent today" / "8 of 50 sent today" / "Paused".
 * The mailbox's STATUS comes first: a paused mailbox still has a ramp day and a cap for today on the
 * server, and before 19 Nov 2026 the card read those and listed a mailbox paused for bounces as
 * "Day 1 of warming up: 0 of 20 sent today" (found clicking Summit's team@ on review/1117).
 */
export function mailboxLine(m: SendingMailbox): string {
  const status = String(m.status || "active");
  if (status === "retired") return "No longer sending";
  if (status !== "active") return "Paused";
  const cap = Number(m.cap_today);
  const sent = Number(m.sent_today) || 0;
  if (!Number.isFinite(cap) || cap <= 0) return "";
  const today = `${sent} of ${cap} sent today`;
  return m.ramping ? `Day ${Number(m.sending_day) || 1} of warming up: ${today}` : today;
}

const sentence = (s: string) => { const t = s.trim(); return !t ? "" : /[.!?]$/.test(t) ? t : `${t}.`; };

/**
 * Why a paused mailbox is paused and what the owner can do, in the words the rest of SPARK uses for a
 * bounce pause (the mailbox health notice: "is paused. <why> ... nothing is lost"; the marketing pause:
 * clean the list, then it is turned back on). Null for a mailbox that is sending.
 */
export function mailboxPausedWords(m: SendingMailbox): string | null {
  const status = String(m.status || "active");
  if (status === "active" || status === "retired") return null;
  const detail = String(m.paused_detail || "").trim();
  const reason = String(m.paused_reason || "").trim();
  const why = reason === "bounces" ? sentence(detail || "Too many of its emails bounced")
    : reason === "blocklisted" ? `Its sending domain is on a blocklist${detail ? ` (${detail})` : ""}.`
      : reason === "host_refused" ? `The mail host refused a send${detail ? `: ${sentence(detail)}` : "."}`
        : reason === "owner" ? "You paused it."
          : sentence(detail);
  const todo = reason === "bounces" ? "Remove the addresses that bounce from your leads; our team turns it back on once the list is clean."
    : reason === "owner" ? ""
      : "Our team checks it and turns it back on.";
  return ["Paused.", why, "It sends nothing while paused; nothing is lost.", todo].filter(Boolean).join(" ");
}

export const RAMP_SENTENCE = "A new mailbox sends 20 cold emails on its first day, then 5 more each day, up to 50 a day.";

/** The JSON body of a refused SPARK call ("SPARK API 409: {...}"), or null. */
export function refusalBody(e: unknown): Record<string, unknown> | null {
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  const m = /^SPARK API \d{3}: (\{[\s\S]*\})$/.exec(msg);
  if (!m) return null;
  try { return JSON.parse(m[1]) as Record<string, unknown>; } catch { return null; }
}

/** The sentence for a refused call: the server's own words, else a plain one. */
export function refusalMessage(e: unknown, fallback = "That didn't work just now. Nothing was bought. Try again in a minute."): string {
  const b = refusalBody(e);
  const m = b && typeof b.message === "string" ? b.message.trim() : "";
  return m || fallback;
}
