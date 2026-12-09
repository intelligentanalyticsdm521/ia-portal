// dealCard.ts — the Deals page's card, its record window and the New deal pickers (pure).
//
// DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, Wave 5, cleared by Brandon 28 Nov 2026
// ("OLIVER invoices and STELLA ledger should feel the same ... the same as email campaigns. The modal
// pop ups when selecting a record and what to do with it."):
//   RR-k3.1  one next-step button, "Move to", and a ... menu holding every other action in four
//            groups (Close it, Reach out, Proposal, About this deal). All 12 actions kept.
//   RR-k3.2  the next step follows the proposal state already on the card (not sent, sent,
//            opened, gone quiet, accepted).
//   RR-k4.1  under each name in the New deal person list: email, or phone when there is no email,
//            then town and the day added.
//   RR-k4.2  Owner is a list of the team, set to you; cards show the name. A deal saved with a
//            typed email keeps working and shows the matching team member's name.
//   RR-k4.3  the Deal box hint reads "What are you selling them?"
// The deal's record window follows the one footer rule (lib/recordWindow.ts): danger left, the next
// step right as the one accent button, the rest under More.
//
// PURE: no React, no MSAL, no import.meta. test/deal-card.test.mjs reads exactly what the page says.
import type { QuoteState } from "./salesSignals";

/** Every action a deal offers, once. The parity list (Gate D): the card's 12 actions of 28 Nov 2026. */
export type DealActionKey =
  | "move" | "won" | "lost" | "history" | "summarize" | "draft_email" | "proposal" | "call" | "follow_up" | "measure" | "booking_link";

export const DEAL_ACTION_KEYS: readonly DealActionKey[] = Object.freeze([
  "move", "won", "lost", "history", "summarize", "draft_email", "proposal", "call", "follow_up", "measure", "booking_link",
]);

/**
 * Each action's own hook, the one its card button carried before 28 Nov 2026 (the Tour, Self Guided and
 * the tests point at these). The ... menu's item carries it, and so does the next-step button when it is
 * that action.
 */
export const DEAL_ACTION_HOOKS: Readonly<Record<DealActionKey, string>> = Object.freeze({
  move: "data-deal-move",
  won: "data-deal-won",
  lost: "data-deal-lost",
  history: "data-deal-history-open",
  summarize: "data-deal-summarize",
  draft_email: "data-deal-draft-email",
  proposal: "data-make-proposal",
  call: "data-deal-call",
  follow_up: "data-deal-follow-up",
  measure: "data-measure-deal",
  booking_link: "data-booking-link",
});

/** The four groups of the ... menu, in order (the approved mockup's k3 menu). */
export const DEAL_MENU_GROUPS: ReadonlyArray<{ key: string; label: string; actions: readonly DealActionKey[] }> = Object.freeze([
  { key: "close", label: "Close it", actions: ["won", "lost"] },
  { key: "reach", label: "Reach out", actions: ["call", "follow_up", "booking_link", "draft_email"] },
  { key: "proposal", label: "Proposal", actions: ["proposal", "measure"] },
  { key: "about", label: "About this deal", actions: ["summarize", "history"] },
]);

/** What the plan lets this card show (plan-gated actions stay gated, as before). */
export interface DealActionGates {
  /** The AI deal assistant (Summarize this deal, Draft my next email). */
  ai: boolean;
  /** Booking links (Essentials). */
  booking: boolean;
}

/** The ... menu's groups with only the actions this plan shows. An empty group is left out. */
export function dealMenuGroups(gates: DealActionGates): Array<{ key: string; label: string; actions: DealActionKey[] }> {
  return DEAL_MENU_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    actions: g.actions.filter((a) => (a === "summarize" || a === "draft_email" ? gates.ai : a === "booking_link" ? gates.booking : true)),
  })).filter((g) => g.actions.length > 0);
}

/** The next step: the one big button on the card and the accent in the deal's window. */
export interface DealNextStep { action: DealActionKey; label: string; why: string }

/**
 * RR-k3.2: the next step from the proposal state on the card.
 *   no proposal yet            Make a proposal
 *   made, not sent             Open the proposal (to send it)
 *   sent, not opened           Follow up
 *   opened / viewed again      Call
 *   gone quiet                 Follow up
 *   accepted (signed)          Mark won
 *   declined                   Mark lost
 * With no tracking on the plan (no state), a deal with a proposal opens it.
 */
export function dealNextStep(deal: { proposal_id?: string | null }, quoteState?: QuoteState | null): DealNextStep {
  const has = !!deal.proposal_id;
  switch (quoteState) {
    case "sent": return { action: "follow_up", label: "Follow up", why: "The proposal is sent and not opened yet." };
    case "opened":
    case "viewed_again": return { action: "call", label: "Log a call", why: "They opened the proposal: a call now is the best time." };
    case "gone_quiet": return { action: "follow_up", label: "Follow up", why: "The proposal has gone quiet." };
    case "accepted": return { action: "won", label: "Mark won", why: "They signed the proposal." };
    case "declined": return { action: "lost", label: "Mark lost", why: "They said no to the proposal." };
    case "not_sent": return { action: "proposal", label: "Open the proposal", why: "The proposal is made and not sent yet." };
    default:
      return has
        ? { action: "proposal", label: "Open the proposal", why: "The deal has a proposal." }
        : { action: "proposal", label: "Make a proposal", why: "Nothing has been sent to them yet." };
  }
}

/** The words each action carries (the card's words of 28 Nov 2026, unchanged). */
export function dealActionLabel(key: DealActionKey, deal: { proposal_id?: string | null }, measureWords = "Measure"): string {
  switch (key) {
    case "move": return "Move to";
    case "won": return "Won";
    case "lost": return "Lost";
    case "history": return "History";
    case "summarize": return "Summarize this deal";
    case "draft_email": return "Draft my next email";
    case "proposal": return deal.proposal_id ? "Open the proposal" : "Make a proposal";
    case "call": return "Log a call";
    case "follow_up": return "Follow up";
    case "measure": return measureWords;
    case "booking_link": return "Booking link";
  }
}

// ── The New deal pickers (RR-k4) ─────────────────────────────────────────────

export interface PickerPerson {
  email?: string | null;
  phone?: string | null;
  /** The town ("Urbana" or "Urbana, IL"), when known. */
  town?: string | null;
  /** When they were added (an ISO date). */
  created_at?: string | null;
  /** A contact's company, when it has no town. */
  company?: string | null;
}

/** "11/20": the day added, month/day, read in UTC so a test reads the same day anywhere. */
export function addedDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/** RR-k4.1: "lead.loc@example.com · Urbana · added 11/20" (phone when there is no email). */
export function personSecondLine(p: PickerPerson): string {
  const reach = String(p.email || "").trim() || String(p.phone || "").trim();
  const where = String(p.town || "").trim() || String(p.company || "").trim();
  const day = addedDay(p.created_at);
  return [reach, where, day ? `added ${day}` : ""].filter(Boolean).join(" · ");
}

export interface TeamMember { email: string; name: string }

/** The team from OLIVER /tenant-users (any of its answer shapes), lower-cased emails, no blanks. */
export function teamFrom(r: unknown): TeamMember[] {
  const o = r as { users?: unknown; data?: { users?: unknown } } | unknown[] | null;
  const list = Array.isArray(o) ? o : ((o as { users?: unknown })?.users || (o as { data?: { users?: unknown } })?.data?.users || []);
  const seen = new Set<string>();
  const out: TeamMember[] = [];
  for (const u of (Array.isArray(list) ? list : []) as Array<Record<string, unknown>>) {
    const email = String(u?.email || "").trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    out.push({ email, name: String(u.fullName || u.full_name || u.name || u.email || "").trim() || email });
  }
  return out;
}

/** RR-k4.2: the Owner list's choices, you first and marked "(you)"; a typed owner not on the team stays a choice. */
export function ownerChoices(team: TeamMember[], you: string | null | undefined, current?: string | null): Array<{ value: string; label: string }> {
  const me = String(you || "").trim().toLowerCase();
  const rows = [...team].sort((a, b) => (a.email === me ? -1 : b.email === me ? 1 : a.name.localeCompare(b.name)));
  const out = rows.map((t) => ({ value: t.email, label: t.email === me ? `${t.name} (you)` : t.name }));
  const cur = String(current || "").trim();
  if (cur && !out.some((o) => o.value === cur.toLowerCase())) out.push({ value: cur, label: cur });
  return out;
}

/** The owner a new deal starts with: you, when you are on the team; else nobody (round robin may pick). */
export function defaultOwner(team: TeamMember[], you: string | null | undefined): string {
  const me = String(you || "").trim().toLowerCase();
  return team.some((t) => t.email === me) ? me : "";
}

/** RR-k4.2: the owner's name on a card ("Owner: Maya Ortiz"); a typed email with no team match shows as typed. */
export function ownerName(owner: string | null | undefined, team: TeamMember[]): string | null {
  const v = String(owner || "").trim();
  if (!v) return null;
  return team.find((t) => t.email === v.toLowerCase())?.name || v;
}

export const DEAL_WORDS = Object.freeze({
  /** RR-k4.3 */
  dealHint: "What are you selling them?",
  ownerLabel: "Owner",
  ownerNobody: "No owner yet",
  ownerAssign: "Assign",
  moveTo: "Move to",
  more: "More things you can do with this deal",
  windowEyebrow: "SPARK · DEAL",
  /** The deal window's summary labels. */
  person: "Who it is for",
  value: "Value",
  closes: "Close date",
  winChance: "Win chance",
  stage: "Stage",
  proposal: "Proposal",
  activity: "Activity",
  nextStep: "Next step",
});

// ── The Deals board (RR-k2) ──────────────────────────────────────────────────
//   RR-k2.1  one line of three buttons above the board (Waiting for approval, Forecast, Renewals);
//            each opens its panel, one at a time. The panels are the ones of 28 Nov 2026, unchanged.
//   RR-k2.2  on a phone, one stage at a time with stage tabs.

export type DealsPanel = "approvals" | "forecast" | "renewals";

/** "Open $48,200 · this month $9,400 · win rate 31%"; "Forecast" until the numbers are read. */
export function forecastButtonWords(f: { open: string; month: string; winRate: string } | null): string {
  return f ? `Open ${f.open} · this month ${f.month} · win rate ${f.winRate}` : "Forecast";
}

/** The dates (YYYY-MM-DD) before today, oldest first, as "Nov 4". PURE. */
export function overdueDates(dates: Array<string | null | undefined>, today: Date = new Date()): string[] {
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return dates
    .map((d) => String(d || "").slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d < iso)
    .sort()
    .map((d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }));
}
function overdueClause(total: number, late: string[]): string {
  if (!late.length) return "";
  const list = late.length > 1 ? `${late.slice(0, -1).join(", ")} and ${late[late.length - 1]}` : late[0];
  const who = late.length === total ? (total === 1 ? "overdue" : total === 2 ? "both overdue" : "all overdue") : `${late.length} overdue`;
  return `, ${who}: ${list}`;
}

/** "2 renewals due" (and the upsells beside them); "Renewals and upsells" when none are open. */
export function renewalsButtonWords(renewals: number, upsells: number, renewalDates?: Array<string | null | undefined>, today: Date = new Date()): string {
  const parts: string[] = [];
  // 8 Dec 2026 (Codex): a renewal whose date has passed says so: "2 renewals due, both overdue: Nov 4 and Nov 12".
  const late = overdueDates(renewalDates || [], today);
  if (renewals > 0) parts.push(`${renewals} ${renewals === 1 ? "renewal" : "renewals"} due${overdueClause(renewals, late)}`);
  if (upsells > 0) parts.push(`${upsells} ${upsells === 1 ? "upsell" : "upsells"} suggested`);
  return parts.length ? parts.join(" · ") : "Renewals and upsells";
}

/** "1 waiting for your approval". */
export function approvalsButtonWords(n: number): string {
  return `${n} waiting for your approval`;
}

/** The hooks inside each panel: a Tour or Self Guided stop whose first choice is one of them opens it. */
export const DEALS_PANEL_HOOKS: Readonly<Record<DealsPanel, readonly string[]>> = Object.freeze({
  approvals: ["[data-approvals-waiting]"],
  forecast: ["[data-forecast]", "[data-forecast-full-report]", "[data-tour='deals-numbers']"],
  renewals: ["[data-growth-panel]"],
});

/** Which panel a Tour stop's selector asks for (its first choice only), else null. PURE. */
export function panelForSelector(selector: string | null | undefined): DealsPanel | null {
  const first = String(selector || "").split(",")[0].trim().replace(/"/g, "'");
  if (!first) return null;
  for (const [panel, hooks] of Object.entries(DEALS_PANEL_HOOKS) as Array<[DealsPanel, readonly string[]]>) {
    if (hooks.includes(first)) return panel;
  }
  return null;
}

/** The phone's stage tabs: "Discovery" with its open count. */
export function stageTabs(stages: Array<{ id: number; name: string }>, deals: Array<{ stage_id: number; status: string }>): Array<{ key: string; label: string; count: number }> {
  return stages.map((s) => ({ key: String(s.id), label: s.name, count: deals.filter((d) => d.stage_id === s.id && d.status === "open").length }));
}
