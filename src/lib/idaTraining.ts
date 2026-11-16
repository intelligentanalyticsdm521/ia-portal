// idaTraining.ts - Account menu > Business settings > Help improve IDA (Brandon, 16 Nov 2026;
// Terms of Service "Help improve IDA", getida.ai/terms/#help-improve-ida; platform-api migration
// 196, lib/idaTraining.js and routes/me/idaTraining.js).
//
// OFF until an owner or admin of the business turns it on; a consultant or agency cannot. When
// on, IDA's own AI may learn from the business's writing that a person wrote, or edited and
// approved, de-identified; never pasted text or untouched AI drafts (LUMEN
// lib/argus/trainingEligibility.js). Turning it off works going forward. Every change is kept.
//
// Separate from "Opt out: don't use my data to make IDA smarter" (lib/modelLearning.ts, Settings >
// IDA): that one is learning from activity, everyone in. This one is the business's writing,
// everyone out.
//
// PURE apart from the two calls at the bottom (no React, no MSAL, no import.meta), so
// test/help-improve-ida.test.mjs reads exactly what the screen says. No AI vendor is named.

/** The anchor of the Terms section this setting links to (arion-api legal.mjs HELP_IMPROVE_ANCHOR). */
export const TERMS_ANCHOR = "help-improve-ida";

export const HELP_IMPROVE_WORDS = Object.freeze({
  title: "Help improve IDA",
  description: "Let IDA's own AI learn from your business's writing. Off unless you turn it on.",
  switchLabel: "Help improve IDA: let IDA's own AI learn from our business's writing",
  agree: "Turning this on means you agree to the Help improve IDA part of the Terms.",
  points: [
    "Off unless you turn it on. Only an owner or admin can change it; a consultant or agency can't turn it on for you.",
    "When it's on, posts, articles, emails and website text that someone on your team wrote, or edited and approved, help train IDA's own AI, along with how they did (visits, replies and engagement).",
    "Names, email addresses, phone numbers and other details that identify you or your customers are taken out first.",
    "Never used: AI drafts nobody changed, and text pasted in from somewhere else as one block.",
    "Never sold, and never shown to another business as yours.",
    "Turn it off any time. Nothing new is used after that, and your writing is left out of every training run that starts after you turn it off.",
  ],
  separate: "This is separate from \"Opt out: don't use my data to make IDA smarter\" under Settings (the gear), then IDA, which is about learning from activity.",
  termsLink: "Read the full terms",
  historyTitle: "Changes",
  neverChanged: "Off. Nobody has turned it on.",
  notSavable: "This setting can't be saved here yet.",
  ownerOnly: "Only an owner or admin of this business can change this. A consultant or agency can't turn it on for the business.",
});

export interface IdaTrainingHistoryRow { optIn: boolean; at: string | null; by: string | null; termsVersion: string | null }

export interface IdaTrainingSetting {
  optIn: boolean;
  changedAt: string | null;
  changedBy: string | null;
  termsVersion: string | null;
  history: IdaTrainingHistoryRow[];
  mayChange?: boolean;
  available?: boolean;
  currentTermsVersion?: string;
}

/** "Nov 16, 2026", or null. */
function day(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** One change in words: "Turned on by Pat Owner on Nov 16, 2026." PURE. */
export function changeLine(row: Pick<IdaTrainingHistoryRow, "optIn" | "at" | "by">): string {
  const when = day(row.at);
  return `Turned ${row.optIn ? "on" : "off"} by ${row.by || "someone on your team"}${when ? ` on ${when}` : ""}.`;
}

/** The line under the switch: the latest change, or that nobody has turned it on. PURE. */
export function statusLine(s: Pick<IdaTrainingSetting, "optIn" | "changedAt" | "changedBy"> | null): string {
  if (!s || !s.changedAt) return HELP_IMPROVE_WORDS.neverChanged;
  return changeLine({ optIn: s.optIn, at: s.changedAt, by: s.changedBy });
}

/** The Terms section this setting is under, on the address's own brand's site. PURE. */
export function termsHref(termsUrl: string): string {
  return `${String(termsUrl || "").replace(/#.*$/, "")}#${TERMS_ANCHOR}`;
}

interface Call { baseUrl: string; bearerToken: string; tenantId: string }

async function send<T>(p: Call, method: "GET" | "PUT", body?: unknown, fetchFn: typeof fetch = fetch): Promise<T> {
  const res = await fetchFn(`${String(p.baseUrl || "").replace(/\/+$/, "")}/me/ida-training`, {
    method,
    headers: { Authorization: `Bearer ${p.bearerToken}`, "Content-Type": "application/json", "x-tenant-key": p.tenantId },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = null; }
  if (!res.ok) {
    const msg = parsed && typeof parsed === "object" && "error" in parsed ? String((parsed as { error: unknown }).error) : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return parsed as T;
}

export function getIdaTraining(p: Call, fetchFn?: typeof fetch) {
  return send<IdaTrainingSetting>(p, "GET", undefined, fetchFn);
}

/** Saves the switch; the answer is what the server stored (never assumed). */
export function setIdaTraining(p: Call, optIn: boolean, fetchFn?: typeof fetch) {
  return send<IdaTrainingSetting>(p, "PUT", { optIn }, fetchFn);
}
