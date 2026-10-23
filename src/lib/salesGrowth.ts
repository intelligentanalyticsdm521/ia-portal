// salesGrowth.ts — SPARK Sales Growth on the deal card and the contact: the
// words, the first sequence, and the small pure helpers (23 Oct 2026).
// Pure; test/sales-growth.test.mjs executes it.
//
//   Sequences       one-to-one emails sent as the rep (spark_sales_sequences)
//   Click-to-call   a tel: link and a call log (spark_sales_click_to_call)
//   Account growth  Renewal and Upsell deals from OLIVER (spark_sales_account_growth)

export const SEQUENCES_KEY = "spark_sales_sequences";
export const CALLS_KEY = "spark_sales_click_to_call";
export const GROWTH_KEY = "spark_sales_account_growth";

export type CallOutcome = "connected" | "voicemail" | "no_answer" | "call_back";

export const CALL_OUTCOMES: Array<{ key: CallOutcome; label: string }> = [
  { key: "connected", label: "Connected" },
  { key: "voicemail", label: "Voicemail" },
  { key: "no_answer", label: "No answer" },
  { key: "call_back", label: "Call back" },
];

export const GROWTH_WORDS = {
  callButton: "Call",
  sequenceButton: "Sequence",
  drawerTitle: (name: string | null | undefined) => (name ? `Reach ${name}` : "Reach this person"),
  callTab: "Call",
  sequenceTab: "Sequence",
  noPhone: "There is no phone number for this person yet. Add one on their contact, then call.",
  callFrom: "Calls go out from your own phone or computer.",
  businessLine: (e164: string) => `Your business line is ${e164}: customers who call or text back reach you there.`,
  logTitle: "How did the call go?",
  logSaved: "The call is on the deal's history.",
  logSavedPerson: "The call is on their timeline.",
  nextStep: "Next step",
  nextStepHint: "Send the quote on Friday",
  notes: "Notes",
  callBackAt: "Call back on",
  saveCall: "Save the call",
  pastCalls: "Calls so far",
  noCalls: "No calls logged yet.",
  sequenceIntro: (rep: string | null) =>
    `Each email goes out from your business's email address, signed by you, and replies go to ${rep || "you"}. ` +
    "It stops on its own when they reply, book a time, accept a proposal, or the deal is won or lost.",
  repliesManual: "Replies are not read automatically on this account yet, so press \"They replied\" when they do. Bookings, accepted proposals and won or lost deals still stop it on their own.",
  ownMailbox: "Sending from your own Outlook or Gmail mailbox needs that mailbox connected, which is not available yet.",
  startSequence: "Start the sequence",
  stopSequence: "Stop it",
  theyReplied: "They replied",
  running: "Running",
  waitDays: (n: number, first: boolean) => (first ? (n === 0 ? "Sends in the next minute" : `Sends in ${n} day${n === 1 ? "" : "s"}`) : `${n} day${n === 1 ? "" : "s"} after the email before`),
  addEmail: "Add an email",
  removeEmail: "Remove",
  mergeHelp: "You can use {first_name}, {rep_name}, {business_name}, and {deal_title} (the deal's name on your board).",
  growthTitle: "Renewals and upsells",
  growthHelp: "Deals made from your OLIVER customers: a Renewal deal before a yearly plan renews or a plan is set to end, and a suggested Upsell when their history points to a service they don't have yet.",
  renewalDays: "Make a Renewal deal this many days before",
  saveDays: "Save",
  findNow: "Find them now",
  found: (r: number, u: number) => (r || u ? `Made ${r} renewal and ${u} upsell deal${r + u === 1 ? "" : "s"}.` : "Nothing new to add: every renewal and upsell is already on your board."),
  renewalBadge: "Renewal",
  upsellBadge: "Suggested upsell",
  lockedNeeds: (needs: string | null | undefined) => `This comes with ${needs || "SPARK Sales Growth"}.`,
  seePlans: "See the SPARK Sales plans",
} as const;

/** The plain words for why a sequence ended (matches LUMEN's STOP_WORDS). */
export const STOP_WORDS: Record<string, string> = {
  replied: "They replied",
  booked: "They booked a time",
  accepted: "They accepted the proposal",
  deal_won: "The deal was won",
  deal_lost: "The deal was lost",
  unsubscribed: "They asked not to get email",
  by_rep: "Stopped by you",
  finished: "Every email was sent",
};

export interface SequenceStepDraft { wait_days: number; subject: string; body: string }

/** The first sequence a rep sees: three short emails, editable. They leave
 *  out {deal_title}: that is the deal's name on the board ("Deal for Ada Lane"),
 *  which reads oddly in a customer's inbox. */
export function defaultSteps(): SequenceStepDraft[] {
  return [
    { wait_days: 0, subject: "Following up", body: "Hi {first_name},\n\nThanks for your time. I wanted to follow up and see if you have any questions I can answer." },
    { wait_days: 3, subject: "A quick question", body: "Hi {first_name},\n\nI know things get busy. Would a short call this week help you decide?" },
    { wait_days: 7, subject: "Should I close this out?", body: "Hi {first_name},\n\nI haven't heard back, so I'll assume now isn't the right time. If anything changes, just reply to this email." },
  ];
}

/** The digits a tel: link dials, or null (matches LUMEN's calls.telHref). */
export function telHref(phone: string | null | undefined): string | null {
  const raw = String(phone || "").trim();
  if (!raw) return null;
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < 7) return null;
  return `tel:${raw.startsWith("+") ? "+" : ""}${digits}`;
}

/** +18885550111 -> (888) 555-0111 for a US number; anything else as given. */
export function prettyPhone(e164: string | null | undefined): string {
  const d = String(e164 || "").replace(/[^\d]/g, "");
  const ten = d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
  return ten.length === 10 ? `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` : String(e164 || "");
}

/** One line for a logged call. */
export function callLine(outcome: string, nextStep?: string | null): string {
  const o = CALL_OUTCOMES.find((x) => x.key === outcome)?.label || outcome;
  return nextStep ? `${o}. Next: ${nextStep}` : o;
}

/** A sequence step's status in plain words. */
export function stepStatusWords(status: string, sentAt?: string | null): string {
  if (status === "sent") return sentAt ? `Sent ${new Date(sentAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Sent";
  if (status === "sending") return "Sending";
  if (status === "skipped") return "Not sent";
  if (status === "refused") return "Not sent: they asked not to get email";
  return "Waiting";
}

/** The badge on a deal made from OLIVER history, or null. */
export function growthBadge(kind: string | null | undefined): string | null {
  if (kind === "renewal") return GROWTH_WORDS.renewalBadge;
  if (kind === "upsell") return GROWTH_WORDS.upsellBadge;
  return null;
}
