// salesAuthority.ts — SPARK Sales Authority on the Deals page, the words and
// the small decisions (pure; test/sales-authority.test.mjs).
//
//   forecast reasons   a loss reason when a deal is marked lost (picklist +
//                      Other), an optional win reason; the Forecast panel's
//                      reason lines, days in each stage, stalled deals
//   proposal approval  the approval chip in the proposal builder, the
//                      "Waiting for your approval" list on Deals
//   AI deal assistant  "Summarize this deal", "Draft my next email"
//   round robin        the rotation settings
//
// THE GATE RULE for the screen is the API's: a feature is shown working only
// when LUMEN said it is "on" (allowed true). "locked" names the plan;
// "unchecked" shows nothing working and says we could not check.

export type FeatureState = "on" | "locked" | "unchecked";
export interface FeatureAnswer { state: FeatureState; needs: string | null }
export interface AuthorityAnswer {
  features: Record<string, FeatureAnswer>;
  loss_reasons: string[];
  win_reasons: string[];
  stall_rule: string;
}

export const AUTHORITY_KEYS = Object.freeze({
  reasons: "spark_sales_forecast_reasons",
  approval: "spark_sales_proposal_approval",
  ai: "spark_sales_ai_assistant",
  roundRobin: "spark_sales_round_robin",
});

export const OTHER = "Other";

/** The state of one Authority feature; "unchecked" when the answer did not say. PURE. */
export function stateOf(a: AuthorityAnswer | null | undefined, key: string): FeatureState {
  const s = a?.features?.[key]?.state;
  return s === "on" || s === "locked" ? s : "unchecked";
}

/** Is it on? Only "on" is. PURE. */
export function isOn(a: AuthorityAnswer | null | undefined, key: string): boolean {
  return stateOf(a, key) === "on";
}

export function lockWords(a: AuthorityAnswer | null | undefined, key: string): string {
  const st = stateOf(a, key);
  if (st === "locked") return `This comes with ${a?.features?.[key]?.needs || "SPARK Sales Authority"}.`;
  return AUTHORITY_WORDS.unchecked;
}

/**
 * What the close dialog sends. PURE.
 * @returns { body } or { error }
 */
export function closeBody(
  status: "won" | "lost",
  choice: string,
  words: string,
  required: boolean,
): { body: Record<string, string | null> } | { error: string } {
  const c = String(choice || "").trim();
  const w = String(words || "").trim();
  if (!c) {
    if (status === "lost" && required) return { error: AUTHORITY_WORDS.lossNeeded };
    return { body: {} };
  }
  if (c === OTHER && !w) return { error: AUTHORITY_WORDS.otherNeedsWords };
  const field = status === "lost" ? "loss_reason" : "win_reason";
  const other = status === "lost" ? "loss_reason_other" : "win_reason_other";
  return { body: c === OTHER ? { [field]: OTHER, [other]: w } : { [field]: c } };
}

/** Does pressing Won or Lost open the reason box? PURE. Lost always asks at Authority; Won asks (optionally) too. */
export function asksReason(a: AuthorityAnswer | null | undefined): boolean {
  return isOn(a, AUTHORITY_KEYS.reasons);
}

/* ── the Forecast panel ─────────────────────────────────────────────── */

export interface ReasonLine { reason: string; deals: number; value: number; examples?: string[] }
export interface StageLine { stage_id: number; name: string; avg_days: number | null; visits: number; open_now: number; open_avg_days: number | null; stall_after_days: number; stalled: number }
export interface StalledDeal { deal_id: number; title: string; value: number; owner: string | null; stage: string; days: number; usual_days: number | null }
export interface ForecastReasons {
  lost: { deals: number; value: number; without_reason: number; reasons: ReasonLine[] };
  won: { deals: number; value: number; without_reason: number; reasons: ReasonLine[] };
  stages: StageLine[];
  stalled: StalledDeal[];
  most_stalled_stage: string | null;
  stall_rule: string;
}

export function daysWords(d: number | null | undefined): string {
  if (d === null || d === undefined || !Number.isFinite(Number(d))) return "no history yet";
  const n = Math.round(Number(d) * 10) / 10;
  return `${n} ${n === 1 ? "day" : "days"}`;
}

export function reasonLineWords(l: ReasonLine, money: (v: number) => string): string {
  return `${l.deals} ${l.deals === 1 ? "deal" : "deals"}, ${money(l.value)}`;
}

/** The panel's headline about stalling. PURE. */
export function stallHeadline(f: ForecastReasons | null): string {
  if (!f) return "";
  const n = f.stalled.length;
  if (!n) return "No open deal has stalled.";
  return `${n} open ${n === 1 ? "deal has" : "deals have"} stalled${f.most_stalled_stage ? `, most in ${f.most_stalled_stage}` : ""}.`;
}

/* ── proposal approval ──────────────────────────────────────────────── */

export interface ApprovalState {
  hold_applies: boolean;
  you_approve: boolean;
  latest: null | {
    approval_id: string; status: "waiting" | "approved" | "sent_back" | "withdrawn"; note: string | null;
    requested_by: string | null; requested_at: string | null; decided_by: string | null; decided_at: string | null;
    sent_at: string | null; for_this_version: boolean;
  };
}

/** The chip in the builder's bar. PURE. null = nothing to say. */
export function approvalChip(s: ApprovalState | null): { label: string; tone: "wait" | "ok" | "back"; detail: string } | null {
  if (!s || !s.hold_applies) return null;
  const l = s.latest;
  if (!l || l.status === "withdrawn") {
    return s.you_approve ? null : { label: "Needs approval", tone: "wait", detail: "Your business asks a manager to approve proposals before they go out. Press Send to ask." };
  }
  if (l.status === "waiting") return { label: "Waiting for approval", tone: "wait", detail: `Asked by ${l.requested_by || "a rep"}. It goes to the customer only once it is approved.` };
  if (l.status === "sent_back") {
    const note = String(l.note || "no note").trim().replace(/[.!?]+$/, "");
    return { label: "Sent back", tone: "back", detail: `${l.decided_by || "Your approver"} sent it back: ${note}. Change it, then press Send to ask again.` };
  }
  if (l.status === "approved" && l.for_this_version) return { label: "Approved", tone: "ok", detail: `Approved by ${l.decided_by || "an approver"}. ${l.sent_at ? "It has been sent." : "You can send it now."}` };
  if (l.status === "approved") return { label: "Changed since approval", tone: "wait", detail: "It was changed after it was approved, so Send asks for approval again." };
  return null;
}

/** May this person approve or send back right now? PURE. */
export function canDecide(s: ApprovalState | null): boolean {
  return !!s && s.hold_applies && s.you_approve && s.latest?.status === "waiting";
}

/** The message after Send, when the answer is a hold. PURE. */
export function sendAnswerWords(sent: { status?: string; message?: string } | null | undefined): string | null {
  if (sent && sent.status === "waiting_for_approval") return sent.message || "Waiting for approval. It goes to the customer once it is approved.";
  return null;
}

export interface WaitingApproval { approval_id: string; proposal_id: string; proposal_number: string | null; title: string | null; total: number | null; deal_id: number | null; requested_by_email: string | null; requested_by_name: string | null; requested_at: string | null }

/* ── round robin ────────────────────────────────────────────────────── */

export interface RotationMember { rep_email: string; rep_name: string | null; is_away: boolean; pipeline_id: number | null; assigned_count?: number; last_assigned_at?: string | null }

/** The next rep in a list, the way the server picks: never assigned first, then the oldest turn, then the order. PURE. */
export function nextInTurn(list: RotationMember[], pipelineId: number | null): RotationMember | null {
  const own = list.filter((m) => pipelineId !== null && m.pipeline_id === pipelineId);
  const use = own.length ? own : list.filter((m) => m.pipeline_id === null);
  const free = use.filter((m) => !m.is_away);
  const t = (m: RotationMember) => (m.last_assigned_at ? new Date(m.last_assigned_at).getTime() : -1);
  return free.slice().sort((a, b) => t(a) - t(b))[0] || null;
}

function metaOf(e: { metadata?: string | null }): Record<string, unknown> {
  try { return e.metadata ? JSON.parse(e.metadata) : {}; } catch { return {}; }
}

/** The deal's history line for every kind of step the Sales add-on writes. PURE. null = not one of these. */
export function historyWords(e: { event_type: string; to_value?: string | null; metadata?: string | null }): string | null {
  const m = metaOf(e);
  const page = m.booking_page ? ` (${String(m.booking_page)})` : "";
  switch (e.event_type) {
    // Essentials: booking links and quiet alerts.
    case "booking_link_made": return `Booking link made${page}`;
    case "booking_link_sent": return `Booking link sent to ${e.to_value || "the person"}${page}`;
    case "booking_link_not_sent": return `Booking link not sent${m.reason === "suppressed" ? ": they have asked not to get emails" : ""}`;
    case "booked": return `${e.to_value || "They"} booked a time${page}`;
    case "quiet_alert": return `The owner was told this deal has gone quiet (${e.to_value || "some"} days with nothing happening)`;
    // Growth: calls and one-to-one sequences.
    case "call_logged": return e.to_value ? `Call: ${e.to_value}` : "Call logged";
    case "sequence_started": return `Sequence started${e.to_value ? `: ${e.to_value}` : ""}`;
    case "sequence_email_sent": return `Sequence email sent${e.to_value ? `: "${e.to_value}"` : ""}`;
    case "sequence_reply": return "They replied, so the sequence stopped";
    case "sequence_finished": return "Sequence finished";
    case "sequence_stopped": return "Sequence stopped";
    case "assigned": return `Given to ${m.rep_name ? String(m.rep_name) : e.to_value} in turn (round robin)`;
    case "proposal_approval_requested": return `Proposal waiting for approval${e.to_value ? `: ${e.to_value}` : ""}`;
    case "proposal_approved": return e.to_value || "Proposal approved";
    case "proposal_sent_back": return e.to_value || "Proposal sent back";
    case "proposal_sent": return e.to_value || "Proposal sent";
    default: return null;
  }
}

/** The API's own sentence from a thrown error ("OLIVER API 403: {...}"), else its message. PURE. */
export function apiWords(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const m = /^[A-Z ]*API (\d{3}): ([\s\S]*)$/.exec(raw);
  if (m) {
    try {
      const b = JSON.parse(m[2]) as { message?: string; error?: string; details?: string };
      return b.message || b.details || b.error || raw;
    } catch { /* not JSON */ }
  }
  return raw || "That did not work. Try again in a minute.";
}

export const AUTHORITY_WORDS = Object.freeze({
  unchecked: "We couldn't check your plan just now, so this is off. Try again in a minute.",
  lossTitle: "Why was this deal lost?",
  winTitle: "Why did you win it? (optional)",
  lossNeeded: "Choose why this deal was lost. Your Forecast counts the reasons.",
  otherNeedsWords: "Say in a few words why, or choose a reason from the list.",
  otherPlaceholder: "In a few words",
  markLost: "Mark lost",
  markWon: "Mark won",
  forecastTitle: "Why deals are won and lost",
  forecastEmpty: "No deal on this pipeline has closed yet. Reasons show here once deals are won or lost.",
  summarize: "Summarize this deal",
  draftEmail: "Draft my next email",
  assistantTitle: "AI deal assistant",
  assistantUsage: "Uses your AI usage.",
  assistantCopy: "Copy",
  assistantCopied: "Copied",
  approvalsTitle: "Waiting for your approval",
  approve: "Approve",
  sendBack: "Send back",
  sendBackNote: "What needs to change?",
  approved: "Approved. The rep can send it now.",
  sentBack: "Sent back to the rep with your note.",
  settingsTitle: "Authority settings",
  approvalOn: "Require a manager's approval before a proposal goes out",
  approverRoles: "Who approves",
  approverAdmins: "Admins",
  approverUsers: "Users",
  approverNamed: "Named approvers (email, one per line)",
  rrOn: "Give new deals to reps in turn (round robin)",
  rrHelp: "Deals made without an owner, from a form, the Lead Inbox or by hand, go to the next rep who is not away.",
  rrAway: "Away",
  rrAllPipelines: "All pipelines",
  rrAddRep: "Add a rep",
  saved: "Saved.",
});
