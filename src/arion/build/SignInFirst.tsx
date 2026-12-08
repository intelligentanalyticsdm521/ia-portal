/**
 * arion/build/SignInFirst.tsx - after paying for ARION, the sign-in comes
 * first (Brandon, 6 Nov 2026: "it should be payment send the verify your
 * account then it should wait until the account is verified before
 * proceeding"; approved mockup "Account first", screen 1 "Paid: create your
 * sign-in").
 *
 * The website setup (the children: steps A to G) is not drawn until the
 * sign-in is made. "Create my sign-in" opens the branded Microsoft sign-up
 * with the email used at checkout filled in (the code to that email is the
 * verification, then a password) and comes back here signed in. The page asks
 * arion-api every few seconds, and whenever the window gets focus, whether the
 * sign-in exists (GET /onboarding/build/verified), and moves on to step A by
 * itself when it does. Someone who already has their sign-in goes straight to
 * the setup.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { paidLine, signInLinkFor, signInInsteadLinkFor } from './signInLink';

export interface CheckoutWho { email: string; planName: string }

export interface SignInFirstProps {
  sessionId: string;
  /** Is the sign-in made? A failure is a no. */
  check: () => Promise<boolean>;
  /** The email used at checkout and the plan bought. */
  info: () => Promise<CheckoutWho>;
  /** How often to ask (ms). */
  everyMs?: number;
  /** Where "Create my sign-in" goes (a test seam). */
  go?: (href: string) => void;
  /** Told once, when the sign-in is made. */
  onVerified?: () => void;
  /**
   * The email this browser is signed in as, when anyone (several sign-ins, approved mockup
   * MOCKUP_MULTI_SIGNIN_2026-12-08, screen 3): a different one shows the plain line that it stays.
   */
  signedInAs?: string | null;
  /** The website setup. */
  children: ReactNode;
}

type State = 'checking' | 'waiting' | 'verified';

export function SignInFirst({ sessionId, check, info, everyMs = 4000, go, onVerified, signedInAs, children }: SignInFirstProps) {
  const [state, setState] = useState<State>('checking');
  const [who, setWho] = useState<CheckoutWho | null>(null);
  const done = useRef(false);
  const asking = useRef(false);
  const whoRef = useRef<CheckoutWho | null>(null);
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;

  const ask = useCallback(async () => {
    if (done.current || asking.current) return;
    asking.current = true;
    let made = false;
    try { made = (await check()) === true; } catch { made = false; }
    asking.current = false;
    if (done.current) return;
    if (made) {
      done.current = true;
      setState('verified');
      onVerifiedRef.current?.();
    } else {
      setState((s) => (s === 'checking' ? 'waiting' : s));
    }
  }, [check]);

  const loadWho = useCallback(async () => {
    if (whoRef.current) return;
    try {
      const w = await info();
      if (w && w.email) { whoRef.current = w; setWho(w); }
    } catch { /* the payment is still landing: asked again on the next round */ }
  }, [info]);

  useEffect(() => {
    void ask();
    void loadWho();
    const timer = setInterval(() => {
      if (done.current) return;
      void ask();
      void loadWho();
    }, everyMs);
    const onFocus = () => { void ask(); };
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, [ask, loadWho, everyMs]);

  if (state === 'verified') return <>{children}</>;
  if (state === 'checking') {
    return <div data-testid="signin-checking" className="py-16 text-center text-gray-500">One moment.</div>;
  }

  const email = who?.email || '';
  const create = () => {
    if (!email) return;
    const href = signInLinkFor(email, sessionId);
    if (go) go(href); else window.location.href = href;
  };
  // "Already have one? Sign in instead" (screen 3): Microsoft's sign-in with the email filled in, not a
  // second failed create when the email already has a sign-in.
  const signInInstead = () => {
    if (!email) return;
    const href = signInInsteadLinkFor(email, sessionId);
    if (go) go(href); else window.location.href = href;
  };
  const other = String(signedInAs || '').trim();
  const someoneElse = !!email && !!other && other.toLowerCase() !== email.trim().toLowerCase();

  return (
    <div data-testid="signin-first" className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow">
      <div data-testid="signin-paid" className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-700">
        <span aria-hidden="true">&#10003;</span>
        <span>{paidLine(who?.planName, sessionId)}</span>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">First, create your sign-in</h1>
      <p className="mt-2 text-gray-600">
        This is how you get back to your website and your portal any time. It takes a minute: we send a code to your email, then you pick a password.
      </p>
      <div className="mt-4 max-w-sm">
        <span className="mb-1 block text-xs font-semibold text-gray-600">Your email</span>
        <div data-testid="signin-email" className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900">
          {email || 'One moment.'}
        </div>
      </div>
      {someoneElse && (
        <div data-testid="signin-someone-else" className="mt-4 break-words rounded-md border-l-4 border-[#EF6C33] bg-orange-50 px-3 py-2 text-sm text-gray-800">
          This browser is signed in as {other}. That will stay as it is. This new sign-in is added next to it.
        </div>
      )}
      <button
        type="button"
        data-testid="signin-create"
        disabled={!email}
        onClick={create}
        className="mt-5 break-words rounded-lg bg-[#EF6C33] px-6 py-3 font-semibold text-white hover:bg-[#d75a25] disabled:opacity-50"
      >
        {someoneElse ? `Create sign-in for ${email}` : 'Create my sign-in'}
      </button>
      <button
        type="button"
        data-testid="signin-instead"
        disabled={!email}
        onClick={signInInstead}
        className="ml-0 mt-3 block rounded-lg border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
      >
        Already have one? Sign in instead
      </button>
      {email && (
        <p data-testid="signin-note" className="mt-3 text-xs text-gray-500">
          We also emailed this link to {email}. This page moves on by itself once your sign-in is made.
        </p>
      )}
    </div>
  );
}
