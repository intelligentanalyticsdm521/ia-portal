// salesGrowth.ts — SPARK Sales Growth on the deal card and the contact: the
// words and the small pure helpers (23 Oct 2026).
// Pure; test/sales-growth.test.mjs executes it.
//
//   Follow up       a Sales template (Journeys) run for one person, emails as the
//                   deal's owner (catalog key spark_sales_sequences, the Growth
//                   feature the one-to-one sequences were sold as; 2 Nov 2026 the
//                   separate sequence engine gave way to the one Workflow Builder)
//   Click-to-call   a tel: link and a call log (spark_sales_click_to_call)
//   Account growth  Renewal and Upsell deals from OLIVER (spark_sales_account_growth)

/** The Growth key Follow up is sold under. */
export const FOLLOW_UP_KEY = "spark_sales_sequences";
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
  followUpButton: "Follow up",
  drawerTitle: (name: string | null | undefined) => (name ? `Reach ${name}` : "Reach this person"),
  callTab: "Call",
  followUpTab: "Follow up",
  noPhone: "There is no phone number for this person yet. Add one on their contact, then call.",
  callFrom: "Calls go out from your own phone or computer.",
  businessLine: (e164: string) => `Your business line is ${e164}: customers who call or text back reach you there.`,
  logTitle: "How did the call go?",
  logSaved: "Call logged. It is on the deal's history, the top row below.",
  logSavedPerson: "Call logged. It is on their timeline, the top row below.",
  nextStep: "Next step",
  nextStepHint: "Send the quote on Friday",
  notes: "Notes",
  callBackAt: "Call back on",
  saveCall: "Save the call",
  pastCalls: "Calls so far",
  noCalls: "No calls logged yet.",
  followUpIntro: "Pick a Sales template and start it for this one person. Its emails go out as the deal's owner, and it stops on its own when they reply, book, sign the proposal, or the deal is won or lost. It runs in Journeys, where you can see it and pause it.",
  pickTemplate: "Sales template",
  startFollowUp: "Start the follow-up",
  followUpStarted: "The follow-up is running. See it in Journeys, where you can pause it.",
  openInJourneys: "Open it in Journeys",
  noTemplates: "No Sales templates yet. They come with SPARK Pro and show in Journeys > Start from a template.",
  templateLocked: (needs: string | null | undefined) => `Needs ${needs || "SPARK Pro"}`,
  growthTitle: "Renewals and upsells",
  growthHelp: "Deals made from your OLIVER customers: a Renewal deal before a yearly plan renews or a plan is set to end, and a suggested Upsell when their history points to a service they don't have yet.",
  renewalDays: "Make a Renewal deal this many days before",
  saveDays: "Save",
  findNow: "Find them now",
  found: (r: number, u: number) => (r || u ? `Made ${r} renewal and ${u} upsell deal${r + u === 1 ? "" : "s"}.` : "Nothing new to add: every renewal and upsell is already on your board."),
  renewalBadge: "Renewal",
  upsellBadge: "Suggested upsell",
  lockedNeeds: (needs: string | null | undefined) => `This comes with ${needs || "SPARK Pro"}.`,
  seePlans: "See the SPARK plans",
} as const;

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

/** The last call on top of the call form (Codex SPARK r2, 9 Dec 2026): "Last call: Connected, Dec 8. Next: Follow up next week", or null with none. */
export function lastCallWords(calls: Array<{ outcome: string; next_step?: string | null; created_at: string }> | null | undefined): string | null {
  const c = (calls || [])[0];
  if (!c) return null;
  const t = Date.parse(c.created_at);
  const day = Number.isFinite(t) ? new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "";
  const o = CALL_OUTCOMES.find((x) => x.key === c.outcome)?.label || c.outcome;
  return `Last call: ${o}${day ? `, ${day}` : ""}.${c.next_step ? ` Next: ${c.next_step}` : ""}`;
}

/** The badge on a deal made from OLIVER history, or null. */
export function growthBadge(kind: string | null | undefined): string | null {
  if (kind === "renewal") return GROWTH_WORDS.renewalBadge;
  if (kind === "upsell") return GROWTH_WORDS.upsellBadge;
  return null;
}
