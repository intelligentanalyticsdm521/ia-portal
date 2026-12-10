/**
 * lib/userPreferences.ts — the person's own switches, and where they live.
 *
 * D-154 (Brandon, 2026-09-17): "lets keep it unless they mark don't show me
 * this again. Like add a little checkbox with that. Then we'll probably need a
 * like tutorials setting somewhere in the global settings that they can turn
 * on/off tutorials like our initial walkthrough, onboarding if they want to go
 * through onboarding again, or these builder tutorials."
 *
 * ── THE SERVER IS THE ANSWER; localStorage IS A CACHE ─────────────────────
 * Every personal switch on this platform used to BE a localStorage key — the
 * builder's welcome box, the completed walkthroughs, the guided-tour flags.
 * That is not a preference, it is a note in one browser: a second computer, a
 * second browser or a cleared cache and the person is asked again.
 *
 * So: core.user_preference through platform-api is the truth, and the cache
 * exists for exactly one reason — the first paint. A builder opens the instant
 * a button is pressed; a box that waits for a round trip to decide whether to
 * appear is a box that appears late, on top of work already in progress. The
 * cache lets the last known answer paint immediately and the server correct it
 * a moment later. `resolvePreference` is that rule, written once:
 *
 *   server value  →  cached value  →  built-in default
 *
 * `localStorage` throws in a private window and comes back empty after a clear,
 * so every read and write is wrapped and the app is correct either way — worst
 * case somebody is shown three sentences one more time.
 *
 * ── ONE LIST, TWO REPOS ───────────────────────────────────────────────────
 * platform-api/lib/userPreferences.js holds the same keys and the same
 * defaults, and a test in each repo asserts the lists match. A key added on one
 * side only would save nothing, quietly, forever.
 */

import { emergencyActAsHeaders } from "./emergencyActAs";

/** Every switch a person owns, with the value to use when they have never said. */
export const PREFERENCE_DEFAULTS = {
  /** The guided welcome walk-through, on first sign-in. */
  "tutorials.welcomeWalkthrough": true,
  /** The builder's welcome box, on every builder open. */
  "tutorials.builderTips": true,
  /**
   * Ask IDA (MOCKUP_IDA_CHAT_2026-11-16, question 1): the bubble opens the bigger panel. ON keeps the small
   * chat (380 x 600) as the first step, as it was until 16 Nov 2026; retiring it needs Brandon's yes, so it
   * stays behind this switch (Settings > IDA > How IDA works for you). Off unless the person turns it on.
   */
  "askIda.smallChatFirst": false,
} as const;

export type PreferenceKey = keyof typeof PREFERENCE_DEFAULTS;
export type PreferenceValue = boolean;
export type PreferenceMap = Partial<Record<PreferenceKey, PreferenceValue>>;

export const PREFERENCE_KEYS = Object.keys(PREFERENCE_DEFAULTS) as PreferenceKey[];

export function isPreferenceKey(key: string): key is PreferenceKey {
  return Object.prototype.hasOwnProperty.call(PREFERENCE_DEFAULTS, key);
}

/**
 * THE resolution rule. Server wins; the cache stands in until the server has
 * answered; the built-in default stands in for both.
 */
export function resolvePreference(
  key: PreferenceKey,
  server: PreferenceMap | null | undefined,
  cache: PreferenceMap | null | undefined,
): PreferenceValue {
  const fromServer = server?.[key];
  if (typeof fromServer === "boolean") return fromServer;
  const fromCache = cache?.[key];
  if (typeof fromCache === "boolean") return fromCache;
  return PREFERENCE_DEFAULTS[key];
}

/** Keep only keys we know and values we can use. A stale cache cannot poison the app. */
export function sanitisePreferences(raw: unknown): PreferenceMap {
  const out: PreferenceMap = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (isPreferenceKey(k) && typeof v === "boolean") out[k] = v;
  }
  return out;
}

/* ── Per person, PER BUSINESS (13 Nov 2026) ─────────────────────────────── */
//
// Brandon: "I still have all that get started things. It's on prod too even
// when I've dismissed them or completed them they seem to always come back".
// Home's "Get started" list had no way to leave, its steps were re-guessed from
// live probes on every load (a slow or failed probe un-ticked a finished step),
// and the next-step strip's X was a sessionStorage note gone with the tab.
//
// These are about ONE business, so they are stored per person per
// business: platform-api keeps them in core.user_preference as
// `<key>@<business id>` for the business the request resolved, and answers
// them as `business` beside `preferences`. Same list in platform-api
// lib/userPreferences.js (BUSINESS_PREFERENCE_DEFAULTS); a test here compares.

export const BUSINESS_PREFERENCE_DEFAULTS = {
  /** The Home "Get started" list, hidden by the person for this business. */
  "home.getStarted.hidden": false as boolean,
  /** Get started steps finished for this business: ticked by the person, or seen done once. */
  "home.getStarted.doneSteps": [] as string[],
  /** The slim next-step strip under the header, hidden by the person for this business. */
  "home.nextStepStrip.hidden": false as boolean,
  /** The one "your insights are updated" email for this business (10 Dec 2026): on until turned off. */
  "notifications.insightsUpdates": true as boolean,
};

export type BusinessPreferenceKey = keyof typeof BUSINESS_PREFERENCE_DEFAULTS;
export type BusinessPreferenceMap = { [K in BusinessPreferenceKey]?: (typeof BUSINESS_PREFERENCE_DEFAULTS)[K] };

export const BUSINESS_PREFERENCE_KEYS = Object.keys(BUSINESS_PREFERENCE_DEFAULTS) as BusinessPreferenceKey[];

export function isBusinessPreferenceKey(key: string): key is BusinessPreferenceKey {
  return Object.prototype.hasOwnProperty.call(BUSINESS_PREFERENCE_DEFAULTS, key);
}

const STEP_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

/** Keep only business keys we know, with values of the right shape. */
export function sanitiseBusinessPreferences(raw: unknown): BusinessPreferenceMap {
  const out: BusinessPreferenceMap = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  for (const key of BUSINESS_PREFERENCE_KEYS) {
    const v = r[key];
    if (key === "home.getStarted.doneSteps") {
      if (Array.isArray(v)) out[key] = Array.from(new Set(v.filter((x): x is string => typeof x === "string" && STEP_KEY_RE.test(x))));
    } else if (typeof v === "boolean") {
      (out as Record<string, boolean>)[key] = v;
    }
  }
  return out;
}

/** Server, then this browser's last answer for THIS business, then the default. */
export function resolveBusinessPreference<K extends BusinessPreferenceKey>(
  key: K,
  server: BusinessPreferenceMap | null | undefined,
  cache: BusinessPreferenceMap | null | undefined,
): (typeof BUSINESS_PREFERENCE_DEFAULTS)[K] {
  const fromServer = server?.[key];
  if (fromServer !== undefined) return fromServer as (typeof BUSINESS_PREFERENCE_DEFAULTS)[K];
  const fromCache = cache?.[key];
  if (fromCache !== undefined) return fromCache as (typeof BUSINESS_PREFERENCE_DEFAULTS)[K];
  const def = BUSINESS_PREFERENCE_DEFAULTS[key];
  return (Array.isArray(def) ? [] : def) as (typeof BUSINESS_PREFERENCE_DEFAULTS)[K];
}

/** One cache entry per business, so switching business never borrows the last one's answer. */
export const BUSINESS_PREFERENCE_CACHE_PREFIX = "iadm.business_preferences.v1:";

export function readBusinessPreferenceCache(tenantId: string | null | undefined, store?: Pick<Storage, "getItem">): BusinessPreferenceMap {
  if (!tenantId) return {};
  try {
    const s = store ?? (typeof localStorage === "undefined" ? null : localStorage);
    const raw = s?.getItem(BUSINESS_PREFERENCE_CACHE_PREFIX + tenantId.toLowerCase());
    return raw ? sanitiseBusinessPreferences(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function writeBusinessPreferenceCache(tenantId: string | null | undefined, prefs: BusinessPreferenceMap, store?: Pick<Storage, "setItem">): void {
  if (!tenantId) return;
  try {
    const s = store ?? (typeof localStorage === "undefined" ? null : localStorage);
    s?.setItem(BUSINESS_PREFERENCE_CACHE_PREFIX + tenantId.toLowerCase(), JSON.stringify(sanitiseBusinessPreferences(prefs)));
  } catch {
    /* a private window is not a reason to fail a save */
  }
}

/* ── The cache ─────────────────────────────────────────────────────────── */

/** One key for the whole bag. Versioned, so a changed shape starts clean. */
export const PREFERENCE_CACHE_KEY = "iadm.user_preferences.v1";

export function readPreferenceCache(store?: Pick<Storage, "getItem">): PreferenceMap {
  try {
    const s = store ?? (typeof localStorage === "undefined" ? null : localStorage);
    const raw = s?.getItem(PREFERENCE_CACHE_KEY);
    return raw ? sanitisePreferences(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function writePreferenceCache(prefs: PreferenceMap, store?: Pick<Storage, "setItem">): void {
  try {
    const s = store ?? (typeof localStorage === "undefined" ? null : localStorage);
    s?.setItem(PREFERENCE_CACHE_KEY, JSON.stringify(sanitisePreferences(prefs)));
  } catch {
    /* a private window is not a reason to fail a save */
  }
}

/* ── platform-api ──────────────────────────────────────────────────────── */

export interface PreferencesResponse {
  preferences: PreferenceMap;
  /** This person's switches for the business the request was made for. */
  business: BusinessPreferenceMap;
  /** false when the store is not there yet — saving will be refused, honestly. */
  available: boolean;
}

function normaliseBaseUrl(baseUrl: string): string {
  return String(baseUrl || "").replace(/\/+$/, "");
}

function headers(bearerToken: string, tenantId: string): Record<string, string> {
  return {
    Authorization: `Bearer ${bearerToken}`,
    "Content-Type": "application/json",
    "x-tenant-key": tenantId,
    ...emergencyActAsHeaders(),
  };
}

export async function getPreferences(params: {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
}): Promise<PreferencesResponse> {
  const res = await fetch(`${normaliseBaseUrl(params.baseUrl)}/me/preferences`, {
    method: "GET",
    headers: headers(params.bearerToken, params.tenantId),
  });
  if (!res.ok) throw new Error(`Could not read your preferences (${res.status})`);
  const body = (await res.json()) as { preferences?: unknown; business?: unknown; available?: unknown };
  return {
    preferences: sanitisePreferences(body?.preferences),
    business: sanitiseBusinessPreferences(body?.business),
    available: body?.available !== false,
  };
}

/**
 * Save ONE switch. Throws on refusal so the caller can say so — a save that
 * swallows its own failure is how a switch springs back with no explanation.
 */
export async function putPreference(params: {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
  key: PreferenceKey;
  value: PreferenceValue;
}): Promise<PreferenceValue> {
  const stored = await putAnyPreference(params);
  return typeof stored === "boolean" ? stored : params.value;
}

/**
 * Save ONE per-business switch, for the business in `tenantId` (the x-tenant-key
 * the server resolves and checks membership of). Throws on refusal.
 */
export async function putBusinessPreference<K extends BusinessPreferenceKey>(params: {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
  key: K;
  value: (typeof BUSINESS_PREFERENCE_DEFAULTS)[K];
}): Promise<(typeof BUSINESS_PREFERENCE_DEFAULTS)[K]> {
  const stored = await putAnyPreference(params);
  const clean = sanitiseBusinessPreferences({ [params.key]: stored })[params.key];
  return (clean !== undefined ? clean : params.value) as (typeof BUSINESS_PREFERENCE_DEFAULTS)[K];
}

async function putAnyPreference(params: {
  baseUrl: string;
  bearerToken: string;
  tenantId: string;
  key: string;
  value: unknown;
}): Promise<unknown> {
  const url = `${normaliseBaseUrl(params.baseUrl)}/me/preferences/${encodeURIComponent(params.key)}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: headers(params.bearerToken, params.tenantId),
    body: JSON.stringify({ value: params.value }),
  });
  if (!res.ok) {
    let message = `Could not save that setting (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      /* the status is enough */
    }
    throw new Error(message);
  }
  const body = (await res.json()) as { value?: unknown };
  return body?.value === undefined ? params.value : body.value;
}
