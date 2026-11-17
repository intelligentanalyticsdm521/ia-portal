// idaLearning.ts - Account menu > Business settings > IDA Learning (Brandon, 16 Nov 2026, CHANGED
// DECISION: "IDA Learning" is ON by default with an opt-out, and it is ONE switch).
//
// It merged the 13 Nov "Opt out: don't use my data to make IDA smarter" (lib/modelLearning.ts, Settings >
// IDA) and the 16 Nov "Help improve IDA" opt-in (lib/idaTraining.ts, off by default). platform-api
// migration 199, lib/idaLearning.js and routes/me/idaLearning.js; the Terms section it links to is
// getida.ai/terms/#ida-learning (arion-api scripts/dev/getida-site/legal.mjs IDA_LEARNING_ANCHOR).
//
// ON: IDA learns the business and its industry (activity by ID, scrubbed inquiry wording, writing a
// person wrote or approved; never pasted text or untouched AI drafts) and IDA's own AI may write for it.
// OFF: IDA never uses the business to learn, and only the established AI providers write its content
// (LUMEN lib/argus/writerAccess.js). Only an owner or admin changes it; a consultant or agency cannot.
//
// PURE apart from the calls at the bottom (no React, no MSAL, no import.meta), so
// test/ida-learning.test.mjs reads exactly what the screens say. No AI vendor is named.

/** The anchor of the Terms section this page links to. */
export const TERMS_ANCHOR = "ida-learning";

/** The page's address, and the addresses it replaced (each redirects here). */
export const IDA_LEARNING_ROUTE = "/app/settings/ida-learning";
export const IDA_LEARNING_OLD_ROUTES = Object.freeze(["/app/settings/help-improve-ida"]);

/** Brandon's words, 16 Nov 2026: the sign-up box's label and its sentence, word for word. */
export const OPT_OUT_LABEL = "Opt out of IDA Learning";
export const IDA_LEARNING_SENTENCE =
  "IDA uses a specialized AI model which learns your business and industry standards. Opting out of IDA Learning means IDA cannot use your business to learn and grow.";

/** The sign-up box (OnboardingFlow, WebsiteBuildWizard step A): unticked = IDA Learning on. */
export const OPT_OUT_WORDS = `${OPT_OUT_LABEL}: ${IDA_LEARNING_SENTENCE}`;

/** "See full details" (Brandon's basis, 16 Nov 2026), in plain words, no vendor named. */
export const FULL_DETAILS: readonly string[] = Object.freeze([
  "IDA uses a combination of AI models, and IDA herself is learning all the time.",
  "While IDA Learning is on, IDA learns from what happens in your business (using the ID each customer already has, never their names, emails or phone numbers) and from the posts, articles, emails and website text someone on your team wrote, or edited and approved, with names, emails and phone numbers taken out first. AI drafts nobody changed and text pasted in as one block are never used.",
  "If you opt out, IDA never uses your business to learn, and IDA's own model will never write any of your content: only the established AI providers IDA works with do.",
  "Either way, IDA still uses your own data to run your own account for you, such as your lead scores, only for you. Your data is never sold or shared, and dental and medical patient details are never part of IDA's learning.",
]);
export const FULL_DETAILS_LABEL = "See full details";

export const IDA_LEARNING_WORDS = Object.freeze({
  title: "IDA Learning",
  description: "IDA learns your business and industry so it works better for you. On unless you turn it off.",
  switchLabel: "IDA Learning",
  on: "On",
  off: "Off",
  agree: "IDA Learning is part of the Terms.",
  termsLink: "Read the full terms",
  points: [
    "On for every business unless an owner or admin turns it off. A consultant or agency can't change it for you.",
    "Never sold, and never shown to another business as yours.",
    "Turn it off any time. From then on nothing new of yours is used, and your business is left out of every training run that starts after that. An AI model already trained cannot unlearn.",
  ],
  historyTitle: "Changes",
  neverChanged: "On. Nobody on your team has changed it.",
  notSavable: "This setting can't be saved here yet.",
  ownerOnly: "Only an owner or admin of this business can change IDA Learning. A consultant or agency can't change it for the business.",
  /** The one row on Settings > IDA > How IDA works for you (the same switch). */
  rowTitle: "IDA Learning",
  rowOpen: "Open IDA Learning",
});

/** The one-time notice to owners and admins (Brandon's words, 16 Nov 2026). */
export const NOTICE_WORDS = Object.freeze({
  title: "We've updated how IDA learns",
  body: "We've updated how IDA learns. IDA Learning is on: IDA learns your business and industry to write better for you. You can turn it off any time in Business settings > IDA Learning.",
  open: "Open IDA Learning",
  close: "Got it",
});

export interface IdaLearningHistoryRow { on: boolean; at: string | null; by: string | null; via?: string | null; termsVersion?: string | null }

export interface IdaLearningSetting {
  on: boolean;
  changedAt: string | null;
  changedBy: string | null;
  termsVersion: string | null;
  noticeAt?: string | null;
  history: IdaLearningHistoryRow[];
  mayChange?: boolean;
  notice?: boolean;
  available?: boolean;
  currentTermsVersion?: string;
}

/** "Nov 16, 2026", or null. */
function day(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** One change in words: "Turned off by Pat Owner on Nov 16, 2026." / "On by default since Nov 16, 2026." PURE. */
export function changeLine(row: Pick<IdaLearningHistoryRow, "on" | "at" | "by" | "via">): string {
  const when = day(row.at);
  if (row.via === "default") return `On by default${when ? ` since ${when}` : ""}.`;
  if (row.via === "carryover") return `Off, carried over from your earlier opt-out${when ? ` (${when})` : ""}.`;
  if (row.via === "signup") return `Turned ${row.on ? "on" : "off"} at sign-up${when ? ` on ${when}` : ""}.`;
  return `Turned ${row.on ? "on" : "off"} by ${row.by || "someone on your team"}${when ? ` on ${when}` : ""}.`;
}

/** The line under the switch: the latest change, or that nobody changed it. PURE. */
export function statusLine(s: Pick<IdaLearningSetting, "on" | "changedAt" | "changedBy" | "history"> | null): string {
  if (!s) return "";
  const last = (s.history || [])[0];
  if (last) return changeLine(last);
  if (!s.changedAt) return s.on ? IDA_LEARNING_WORDS.neverChanged : changeLine({ on: false, at: null, by: s.changedBy });
  return changeLine({ on: s.on, at: s.changedAt, by: s.changedBy });
}

/** The Terms section this setting is under, on the address's own brand's site. PURE. */
export function termsHref(termsUrl: string): string {
  return `${String(termsUrl || "").replace(/#.*$/, "")}#${TERMS_ANCHOR}`;
}

interface Call { baseUrl: string; bearerToken: string; tenantId: string }

async function send<T>(p: Call, method: "GET" | "PUT" | "POST", sub: string, body?: unknown, fetchFn: typeof fetch = fetch): Promise<T> {
  const res = await fetchFn(`${String(p.baseUrl || "").replace(/\/+$/, "")}/me/ida-learning${sub}`, {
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

export function getIdaLearning(p: Call, fetchFn?: typeof fetch) {
  return send<IdaLearningSetting>(p, "GET", "", undefined, fetchFn);
}

/** Saves the switch; the answer is what the server stored (never assumed). */
export function setIdaLearning(p: Call, on: boolean, fetchFn?: typeof fetch) {
  return send<IdaLearningSetting>(p, "PUT", "", { on }, fetchFn);
}

/** The person closed the one-time notice (recorded per person; the business counts as told). */
export function closeIdaLearningNotice(p: Call, fetchFn?: typeof fetch) {
  return send<IdaLearningSetting>(p, "POST", "/notice", {}, fetchFn);
}
