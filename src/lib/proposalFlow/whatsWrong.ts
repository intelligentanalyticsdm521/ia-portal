/**
 * lib/proposalFlow/whatsWrong.ts — the review screen's words (proposal flow,
 * approved 17 Nov 2026; mockup screen 7 and scope section 8.1).
 *
 * The SERVER decides what is wrong and whether the proposal can be sent
 * (oliver-api lib/proposalFill.js checkFill; the same rule its send gate
 * runs). This module only turns that answer into the words on the screen, so
 * the button and the server cannot disagree about whether Send is on.
 *
 * Pure: no React, no fetch.
 */

export interface CheckFact { key: string; text: string }

export interface CheckProblem {
  kind: "field" | "customer" | "service" | "measure";
  blocks: boolean;
  text: string;
  /** field */
  token?: string;
  label?: string;
  help?: string;
  /** customer */
  facts?: CheckFact[];
  placeholder?: boolean;
  /** measure */
  widget_id?: string;
  location_id?: string | null;
  what?: string;
  line?: string;
  /** service */
  name?: string;
  fixes?: string[];
}

export interface CheckAnswer {
  problems: CheckProblem[];
  send_blockers: number;
  can_send: boolean;
  ready: boolean;
  status?: string;
  customer?: { name?: string; email?: string; placeholder?: boolean; contact_name?: string } | null;
}

/** How many things the What's wrong card counts: each missing customer fact is one, like each blank field. */
export function wrongCount(check: CheckAnswer | null | undefined): number {
  if (!check) return 0;
  return check.problems.reduce((n, p) => n + (p.kind === "customer" ? (p.facts?.length || 1) : 1), 0);
}

/** The line under the heading: this review is the quote, and each blank is something the customer will see (8 Dec 2026). */
export const WRONG_INTRO = "This is your quote, ready to send to your customer. Fill each blank below; Send to customer turns on when none are left.";

/** A plain sentence for a blank whose own help is missing or only a label (Contract valid until: the last day the price holds). */
export function plainFieldHelp(p: { label?: string; text?: string; help?: string }): string | null {
  if (p.help) return p.help;
  return /valid until/i.test(`${p.label || ""} ${p.text || ""}`) ? "The last day your customer can say yes to this price: e.g. 30 days from today" : null;
}

/** "What's wrong (4)". */
export function wrongHeading(check: CheckAnswer | null | undefined): string {
  return `What's wrong (${wrongCount(check)})`;
}

/**
 * IS SEND ON? Only when the server says so and the proposal is still one that
 * can be sent. Anything unknown is OFF: a screen that has not heard back does
 * not get to send.
 */
export function sendIsOn(check: CheckAnswer | null | undefined): boolean {
  if (!check) return false;
  if (check.status && check.status !== "draft" && check.status !== "sent") return false;
  return check.can_send === true && check.send_blockers === 0;
}

/** The line under the Send button: why it is off, or where it will go. */
export function sendLine(check: CheckAnswer | null | undefined): string {
  if (!check) return "Checking what is missing…";
  if (check.status && check.status !== "draft" && check.status !== "sent") return `Send is off: this proposal is ${check.status}.`;
  const n = check.send_blockers;
  if (!sendIsOn(check)) return `Send is off: ${n} thing${n === 1 ? " is" : "s are"} missing.`;
  const to = String(check.customer?.email || "").trim();
  return to ? `Send is on. It goes to ${to}.` : "Send is on.";
}

/** The reason said beside a Send that is off because of the customer record. */
export function customerReason(check: CheckAnswer | null | undefined): string {
  const group = check?.problems.find((p) => p.kind === "customer");
  const n = group?.facts?.length || 0;
  return n ? `${n} thing${n === 1 ? " is" : "s are"} missing on the customer record.` : "";
}

/** The problems in the order the card lists them: what blocks a send first, the customer group last of those. */
export function orderedProblems(check: CheckAnswer | null | undefined): CheckProblem[] {
  const rank = (p: CheckProblem) => (p.kind === "field" ? 0 : p.kind === "customer" ? 1 : p.kind === "service" ? 2 : 3);
  return [...(check?.problems || [])].sort((a, b) => rank(a) - rank(b));
}

/** Which boxes of the customer drawer are outlined: the ones a send is waiting for. */
export function outlinedBoxes(check: CheckAnswer | null | undefined): { business: boolean; contact: boolean; email: boolean } {
  const facts = check?.problems.find((p) => p.kind === "customer")?.facts || [];
  const has = (k: string) => facts.some((f) => f.key === k);
  return { business: has("business_name"), contact: has("contact_name"), email: has("email") };
}

/**
 * What the customer drawer saves (PATCH /contacts/:id).
 *
 * "Still a placeholder" is sent explicitly, both ways: unticking it is how the
 * tag comes off, and leaving it ticked keeps Send off whatever else was typed.
 */
export function customerPatch(form: {
  business: string; first: string; last: string; email: string; phone: string; placeholder: boolean; type: "individual" | "business";
}): Record<string, unknown> {
  const t = (v: string) => String(v ?? "").trim();
  return {
    ...(form.type === "business" ? { company_name: t(form.business) } : {}),
    first_name: t(form.first),
    last_name: t(form.last),
    email: t(form.email) || null,
    phone: t(form.phone) || null,
    is_placeholder: !!form.placeholder,
    customer_type: form.type,
  };
}

/** Why the drawer will not save yet, or "" when it can. */
export function customerFormRefusal(form: { business: string; first: string; last: string; email: string; type: "individual" | "business" }): string {
  const t = (v: string) => String(v ?? "").trim();
  if (form.type === "business" && !t(form.business)) return "A business needs its business name.";
  if (form.type === "individual" && (!t(form.first) || !t(form.last))) return "A person needs a first and a last name.";
  if (t(form.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t(form.email))) return "That email address does not look right.";
  return "";
}

/** `$1,234.00`. */
export function usd(n: number): string {
  return `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default {
  wrongCount, wrongHeading, sendIsOn, sendLine, customerReason, orderedProblems, outlinedBoxes,
  customerPatch, customerFormRefusal, usd,
};
