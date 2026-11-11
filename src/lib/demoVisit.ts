// lib/demoVisit.ts - the "Talk to IDA" demo visit a sign-up came from (Brandon, 11 Nov 2026
// 00:37Z, SCOPE_IDA_VOICE_AND_DEMO_2026-11-10 "demo hand-off, attribution": track who used
// Ask IDA and Talk, then their sign-ups and sales).
//
// THE PATH
//   1. LUMEN-API's demo gives each visit a random id and a Start free link
//      https://portal.<brand>/pricing?demo=<visitId>.
//   2. /pricing reads ?demo= once (captureDemoVisit): a UUID only, anything else is ignored. It is
//      kept in sessionStorage (this tab, gone when the browser closes) for the sign-up, and taken
//      off the address bar so it is never shown.
//   3. Every sign-up call to oliver-api (lib/signupCheckout.ts: /signup/checkout,
//      /signup/checkout-cart, /signup/complete) carries it as demo_visit_id (withDemoVisit).
//      oliver-api (ic-oliver eff3d89, lib/demoAttribution.js) keeps it against the checkout and
//      stamps the new business with it.
//   4. When /signup/complete answers, it is cleared: one demo visit, one sign-up.
//
// PRIVACY: the random visit id only. Never on screen, never in localStorage, never logged.
// Pure apart from the storage it is given (tests pass their own).

export const DEMO_VISIT_KEY = "iadm.signup.demoVisit.v1";
/** The query parameter LUMEN's Start free link uses. */
export const DEMO_PARAM = "demo";

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A demo visit id (a UUID, lower-cased), or null for anything else. PURE. */
export function parseDemoVisitId(raw: unknown): string | null {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return GUID_RE.test(v) ? v : null;
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function sessionStore(): Store | null {
  try {
    return typeof window !== "undefined" && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null; // storage blocked: the sign-up still works, it is just not attributed
  }
}

/** The kept visit id, or null. */
export function readDemoVisit(store: Store | null = sessionStore()): string | null {
  try { return parseDemoVisitId(store?.getItem(DEMO_VISIT_KEY)); } catch { return null; }
}

/** Forget the visit (after /signup/complete). */
export function clearDemoVisit(store: Store | null = sessionStore()): void {
  try { store?.removeItem(DEMO_VISIT_KEY); } catch { /* nothing kept */ }
}

/**
 * Read ?demo= from a query string. A valid id is kept (a newer one replaces an older one); a bad
 * one is ignored and never replaces a good one. Returns the query string WITHOUT the demo
 * parameter (so the page can take it off the address bar), and the id kept now, if any.
 */
export function captureDemoVisit(search: string, store: Store | null = sessionStore()): { search: string; visitId: string | null; present: boolean } {
  const params = new URLSearchParams(search || "");
  const present = params.has(DEMO_PARAM);
  const visitId = parseDemoVisitId(params.get(DEMO_PARAM));
  if (visitId) {
    try { store?.setItem(DEMO_VISIT_KEY, visitId); } catch { /* not kept */ }
  }
  params.delete(DEMO_PARAM);
  const rest = params.toString();
  return { search: rest ? `?${rest}` : "", visitId, present };
}

/** A sign-up body with the kept demo visit as demo_visit_id (unchanged when there is none). */
export function withDemoVisit<T extends object>(body: T, store: Store | null = sessionStore()): T & { demo_visit_id?: string } {
  const id = readDemoVisit(store);
  return id ? { ...body, demo_visit_id: id } : body;
}

/**
 * On /pricing: keep ?demo= from this page's address and take it off the address bar (replaceState,
 * so Back and a refresh do not bring it back). Safe outside a browser. Returns the id kept now.
 */
export function keepDemoVisitFromAddress(): string | null {
  if (typeof window === "undefined" || !window.location) return null;
  const { search, visitId, present } = captureDemoVisit(window.location.search);
  if (present) {
    try {
      const url = `${window.location.pathname}${search}${window.location.hash || ""}`;
      window.history.replaceState(window.history.state, "", url);
    } catch { /* the address keeps it; nothing on the page shows it */ }
  }
  return visitId;
}
