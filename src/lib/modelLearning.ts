// modelLearning.ts - "Opt out: don't use my data to make IDA smarter." (Brandon,
// 13 Nov 2026; platform-api migration 174, lib/modelLearning.js and
// routes/me/modelLearning.js).
//
// Everyone is IN by default. The box is UNCHECKED on the onboarding step where
// the business reviews its information (pages/signup/OnboardingFlow.tsx for
// OLIVER, SPARK and STELLA; arion/build/WebsiteBuildWizard.tsx step A for
// ARION) and the same switch is one row on Settings > IDA > How IDA works for you
// (components/ida/ModelLearningRow.tsx; moved from Settings > ARGUS settings 14 Nov 2026).
//
// PURE apart from the two calls at the bottom (no React, no MSAL, no
// import.meta), so test/model-learning-portal.test.mjs reads exactly what the
// screens say. platform-api lib/modelLearning.js holds the same OPT_OUT_WORDS;
// both suites pin it.

/** Brandon's words, exactly. Never reworded on one side only. */
export const OPT_OUT_WORDS =
  "Opt out: don't use my data to make IDA smarter. (We never sell it; we just help IDA get better at helping you.)";

/** The plain-words promise under the switch in Settings (help "How IDA learns" says it in full). */
export const HOW_IDA_LEARNS_SHORT =
  "IDA learns from what happens in your business, using the ID each customer already has, never their names, emails or phone numbers. Your data is never sold or shared with anyone. Opting out keeps your data out of what IDA learns across businesses; IDA still learns your own business, only for you.";

/** The row's two notes (the page file carries no screen words of its own: test/argus-settings). */
export const LEARNING_NOT_SAVABLE_WORDS = "This setting can't be saved here yet.";
export const LEARNING_OWNER_ONLY_WORDS = "Only an owner or admin can change this.";

export interface ModelLearningSetting {
  optOut: boolean;
  noticeAt: string | null;
  changedAt: string | null;
  changedBy: string | null;
  changedVia: 'signup' | 'settings' | 'founder' | null;
  mayChange?: boolean;
  available?: boolean;
}

/** "Changed by Pat Owner on Nov 13, 2026", or null before anyone changed it. */
export function changedWords(s: Pick<ModelLearningSetting, 'changedAt' | 'changedBy' | 'changedVia'> | null): string | null {
  if (!s || !s.changedAt) return null;
  const d = new Date(s.changedAt);
  const when = Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const who = s.changedBy || (s.changedVia === 'signup' ? 'you, when you signed up' : null);
  if (!who && !when) return null;
  return `Changed by ${who || 'someone on your team'}${when ? ` on ${when}` : ''}.`;
}

interface Call { baseUrl: string; bearerToken: string; tenantId: string }

async function send<T>(p: Call, method: 'GET' | 'PUT', body?: unknown, fetchFn: typeof fetch = fetch): Promise<T> {
  const res = await fetchFn(`${String(p.baseUrl || '').replace(/\/+$/, '')}/me/model-learning`, {
    method,
    headers: { Authorization: `Bearer ${p.bearerToken}`, 'Content-Type': 'application/json', 'x-tenant-key': p.tenantId },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = null; }
  if (!res.ok) {
    const msg = parsed && typeof parsed === 'object' && 'error' in parsed ? String((parsed as { error: unknown }).error) : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return parsed as T;
}

export function getModelLearning(p: Call, fetchFn?: typeof fetch) {
  return send<ModelLearningSetting>(p, 'GET', undefined, fetchFn);
}

/** Saves the switch; the answer is what the server stored (never assumed). */
export function setModelLearning(p: Call, optOut: boolean, fetchFn?: typeof fetch) {
  return send<ModelLearningSetting>(p, 'PUT', { optOut }, fetchFn);
}
