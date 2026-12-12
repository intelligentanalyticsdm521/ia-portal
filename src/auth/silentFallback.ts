// D-PROD-SIGNIN-HASH-EMPTY (12 Dec 2026): first open of app.getida.ai showed
// "Access error ... Sign-in state is stuck in THIS browser (hash_empty_error)"
// and Retry fixed it.
//
// Cause: the token call (acquireTokenSilent) falls back to MSAL's hidden-iframe
// flow when the cached access token has expired and no refresh token can be
// used (first open of the day). The iframe lands back on the app, the hash is
// empty, and MSAL throws BrowserAuthError hash_empty_error (or
// monitor_window_timeout). useAccessToken.getToken only turned
// InteractionRequiredAuthError into a redirect; this error was rethrown, AppGate
// reloaded twice (a reload cannot fix it: the next token call takes the same
// iframe path), then showed the "stuck" screen. Retry worked only because the
// first iframe attempt had warmed the session.
//
// Fix: the iframe-family errors get the same recovery as "interaction required":
// one interactive token redirect (guarded so it can never loop).
//
// Pure (no MSAL import) so it is tested without a browser. Errors are matched
// by errorCode / name, not instanceof, so a second copy of msal-browser in the
// bundle cannot defeat the check.

export const IFRAME_FAILURE_CODES = new Set<string>([
  'hash_empty_error',
  'monitor_window_timeout',
  'no_cached_authority_error',
]);

export const REDIRECT_GUARD_KEY = 'iadm.portal.silent_fallback_redirect_at';
export const REDIRECT_GUARD_WINDOW_MS = 60_000;

export function msalErrorCode(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null;
  const e = err as { errorCode?: unknown; message?: unknown; name?: unknown };
  if (typeof e.errorCode === 'string' && e.errorCode) return e.errorCode;
  const text = `${typeof e.name === 'string' ? e.name : ''} ${typeof e.message === 'string' ? e.message : ''}`;
  for (const code of IFRAME_FAILURE_CODES) if (text.includes(code)) return code;
  return null;
}

export function isIframeFailure(err: unknown): boolean {
  const code = msalErrorCode(err);
  return code !== null && IFRAME_FAILURE_CODES.has(code);
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** True once per window: the caller may do ONE interactive redirect; false = stop and let the error show. */
export function takeRedirectTurn(store: Store, now: number = Date.now()): boolean {
  try {
    const last = Number(store.getItem(REDIRECT_GUARD_KEY) || '0') || 0;
    if (last && now - last < REDIRECT_GUARD_WINDOW_MS) return false;
    store.setItem(REDIRECT_GUARD_KEY, String(now));
    return true;
  } catch {
    return false; // storage denied: never risk a loop
  }
}
