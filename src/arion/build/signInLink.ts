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

/**
 * "Already have one? Sign in instead" on the setup page (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08,
 * screen 3): Microsoft's sign-in (not create-account) with the email filled in, then back to the website setup.
 * AppGate reads signin=1 + prefill_email.
 */
export function signInInsteadLinkFor(email: string, sessionId: string): string {
  const q = new URLSearchParams({ signin: '1', prefill_email: email, return_to: setupReturnPath(sessionId) });
  return `/app?${q.toString()}`;
}

/**
 * Which screen a welcome or sign-in link shows while this browser is signed in (approved mockup
 * MOCKUP_MULTI_SIGNIN_2026-12-08, screen 2, decision 4A: always ask first, never switch silently). Pure.
 *   create  the link's email has no sign-in here: "You're signed in as X. Continue as Y?" (create-account)
 *   signin  the link's email already signed in here, or the link says it has a sign-in (signin=1), or a
 *           create for it was already tried in this tab and did not make it (Microsoft said it exists):
 *           "Y already has a sign-in. Sign in as Y instead?"
 *   same    a welcome link for the sign-in in use: "Welcome back", unless this tab just made or chose it
 *   null    no link, nobody signed in, or nothing to ask
 */
export type LinkScreenKind = 'create' | 'signin' | 'same';
export interface LinkScreen { kind: LinkScreenKind; email: string }

export function linkScreenFor(o: {
  search: string;
  signedInEmail: string;
  knownEmails: string[];
  /** True when this tab already sent this email to create-account, or already chose it from a link screen. */
  handled: (email: string) => boolean;
  /** True when this tab already sent this email to create-account. */
  triedCreate: (email: string) => boolean;
}): LinkScreen | null {
  let p: URLSearchParams;
  try { p = new URLSearchParams(o.search); } catch { return null; }
  const welcome = p.get('welcome') === '1';
  const signin = p.get('signin') === '1';
  if (!welcome && !signin) return null;
  const email = String(p.get('prefill_email') || '').trim().toLowerCase();
  const me = String(o.signedInEmail || '').trim().toLowerCase();
  if (!email || !me) return null;
  if (email === me) {
    if (signin || o.handled(email)) return null;
    return { kind: 'same', email };
  }
  const known = o.knownEmails.some((e) => String(e || '').trim().toLowerCase() === email);
  if (known || signin || o.triedCreate(email)) return { kind: 'signin', email };
  return { kind: 'create', email };
}

/** The address without the link's parameters ("Stay as X": carry on as the sign-in in use). Pure. */
export function withoutLinkParams(search: string): string {
  let p: URLSearchParams;
  try { p = new URLSearchParams(search); } catch { return ''; }
  for (const k of ['welcome', 'signin', 'prefill_email', 'return_to']) p.delete(k);
  const s = p.toString();
  return s ? `?${s}` : '';
}
