/**
 * arion/build/signInLink.ts - the sign-in comes before the website setup
 * (Brandon, 6 Nov 2026: "it should be payment send the verify your account
 * then it should wait until the account is verified before proceeding";
 * approved mockup "Account first", screen 1). Pure helpers for the screen
 * (SignInFirst.tsx) and for AppGate, which brings the person back here once
 * their sign-in is made.
 */

/** The page after payment, for one checkout. */
export function setupReturnPath(sessionId: string): string {
  return `/pricing/onboarding?session_id=${encodeURIComponent(sessionId)}`;
}

/**
 * "Create my sign-in": the branded Microsoft sign-up with the email filled in
 * (AppGate reads welcome=1 + prefill_email), then back to the website setup.
 * The SAME link the payment email carries (arion-api lib/welcomeEmail.js
 * paymentWelcome), here without the portal's address.
 */
export function signInLinkFor(email: string, sessionId: string): string {
  const q = new URLSearchParams({ welcome: '1', prefill_email: email, return_to: setupReturnPath(sessionId) });
  return `/app?${q.toString()}`;
}

// Only ever this page, on this site: never another address (an open redirect).
const SETUP_RETURN = /^\/pricing\/onboarding\?session_id=[A-Za-z0-9_-]{1,255}$/;

/** The page AppGate goes back to after a sign-in, or null when there is none (or it is not the setup page). */
export function setupReturnFrom(search: string): string | null {
  let v: string | null = null;
  try { v = new URLSearchParams(search).get('return_to'); } catch { v = null; }
  return v && SETUP_RETURN.test(v) ? v : null;
}

/** The green line: "Payment received: ARION Business"; "ARION Free" for the free sign-up (nothing was paid). */
export function paidLine(planName?: string | null, sessionId?: string | null): string {
  if (String(sessionId || '').startsWith('free_')) return 'ARION Free';
  const n = String(planName || '').trim();
  if (!n) return 'Payment received';
  return `Payment received: ${/^arion\b/i.test(n) ? n : `ARION ${n}`}`;
}

/** The signed-in account's email (MSAL AccountInfo: username, else the token's email claim), lower case, or ''. */
export function accountEmail(account: { username?: string | null; idTokenClaims?: Record<string, unknown> | null } | null | undefined): string {
  if (!account) return '';
  const claims = (account.idTokenClaims || {}) as Record<string, unknown>;
  const emails = Array.isArray(claims.emails) ? (claims.emails as unknown[]) : [];
  const v = account.username || (typeof claims.email === 'string' ? claims.email : '') || (typeof emails[0] === 'string' ? emails[0] : '');
  return String(v || '').trim().toLowerCase();
}

/**
 * A welcome link (?welcome=1&prefill_email=...) for a DIFFERENT email than the one signed in: the link's email, else
 * null. 8 Dec 2026: signing up a second business in a browser signed in as the first one must open the create-account
 * page for the new email, not the portal as the old one (the setup page then waited forever). Pure.
 */
export function welcomeEmailForOther(search: string, signedInEmail: string): string | null {
  let p: URLSearchParams;
  try { p = new URLSearchParams(search); } catch { return null; }
  if (p.get('welcome') !== '1') return null;
  const want = String(p.get('prefill_email') || '').trim().toLowerCase();
  if (!want || !signedInEmail) return null;
  return want === signedInEmail.trim().toLowerCase() ? null : want;
}
