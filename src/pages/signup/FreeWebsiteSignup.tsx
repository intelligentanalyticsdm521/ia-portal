/**
 * pages/signup/FreeWebsiteSignup.tsx - ARION Free: "Start your free website" (screen 1 of
 * knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, approved by Brandon 16 Nov 2026).
 *
 * Where: Portal pricing page > ARION > Free > Start free, and the getida.ai ARION Free button
 * (app.getida.ai/pricing?platform=arion&plan=free). Built row for row from the mockup:
 *   Your email        "You sign in with this. We send a code to it before your website goes live."
 *   Business name
 *   Your free address  <label> .idasites.com, then "<label>.idasites.com is yours." (or the server's words)
 *   "A quick check that you are a person runs in the background (nothing to click)."
 *   Start free
 * Behind it: arion-api POST /onboarding/free-site (the person check is required; throwaway
 * inboxes are refused; one free website per email; 5 tries an hour and 3 free websites a day from
 * one place). Robots also meet a hidden field (company_website) a person never sees. Then the
 * same set-up a paid sign-up gets: the next page is /pricing/onboarding (sign in first, then the
 * website steps), which waits until the email is confirmed.
 */
import { useEffect, useRef, useState } from 'react';
import { BRAND } from '../../config/brand';
import { personCheck, TRAP_FIELD } from '../../lib/robotCheck';
import { ARION_API_BASE, FREE_SITES_DOMAIN, checkFreeAddress, startFreeSite, suggestLabel, FreeSiteError } from '../../lib/freeSitesApi';

type AddressState = { label: string; ok: boolean | null; words: string | null };

/** Where Start free goes: the server's next address, always naming product=arion. Pure. */
export function freeNextAddress(next: string | null | undefined, sessionId: string): string {
  const url = new URL(next || `/pricing/onboarding?session_id=${encodeURIComponent(sessionId)}`, 'http://x');
  url.searchParams.set('product', 'arion');
  return `${url.pathname}${url.search}`;
}

export function FreeWebsiteSignup({ onBack }: { onBack?: () => void }) {
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [label, setLabel] = useState('');
  const [labelTouched, setLabelTouched] = useState(false);
  const [trap, setTrap] = useState('');
  const [address, setAddress] = useState<AddressState>({ label: '', ok: null, words: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The person check starts as the page opens and is worked out while the visitor types.
  const answer = useRef<Promise<string | null> | null>(null);
  useEffect(() => { answer.current = personCheck(ARION_API_BASE, 'signup'); }, []);

  // The address follows the business name until the visitor types their own.
  useEffect(() => { if (!labelTouched) setLabel(suggestLabel(businessName)); }, [businessName, labelTouched]);

  // Is the address free? Asked a moment after the last key.
  useEffect(() => {
    const l = label.trim().toLowerCase();
    if (!l) { setAddress({ label: '', ok: null, words: null }); return; }
    let cancelled = false;
    const t = setTimeout(() => {
      checkFreeAddress(l)
        .then((a) => { if (!cancelled) setAddress({ label: l, ok: a.available, words: a.available ? `${l}.${FREE_SITES_DOMAIN} is yours.` : (a.problem || 'Another website has that address. Try another.') }); })
        .catch(() => { if (!cancelled) setAddress({ label: l, ok: null, words: null }); });
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [label]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) { setError('Enter the email address you want to sign in with.'); return; }
    if (!label.trim()) { setError('Pick your free address.'); return; }
    if (address.ok === false) { setError(address.words); return; }
    setBusy(true);
    try {
      const altcha = await (answer.current || personCheck(ARION_API_BASE, 'signup'));
      const out = await startFreeSite({ email: email.trim(), businessName: businessName.trim(), label: label.trim().toLowerCase(), altcha, trap });
      // The ARION website steps, never OLIVER's: oliver-api does not know this session (found clicking, 16 Nov 2026).
      window.location.href = freeNextAddress(out.next, out.sessionId);
    } catch (err) {
      setError(err instanceof FreeSiteError ? err.message : 'Something went wrong on our side. Try again in a minute.');
      // An answer is good once: a new one is worked out for the next try.
      answer.current = personCheck(ARION_API_BASE, 'signup');
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50" data-testid="free-signup-page">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <a href="/" className="text-xl font-bold text-gray-900">{BRAND.platformName}</a>
          <a href="/" className="text-sm text-gray-600 hover:text-gray-900">Already have an account? Sign in</a>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 sm:px-6 py-10">
        {onBack && (
          <button type="button" onClick={onBack} className="mb-4 text-sm text-gray-500 hover:text-gray-800" data-tour="free-signup-back">
            &larr; ARION plans
          </button>
        )}
        <form onSubmit={submit} noValidate className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col gap-4" data-tour="free-signup-form" data-testid="free-signup-form">
          <h1 className="text-xl font-bold text-gray-900">Start your free website</h1>

          <div className="flex flex-col gap-1" data-tour="free-signup-email">
            <label htmlFor="free-email" className="text-sm font-semibold text-gray-900">Your email</label>
            <input id="free-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="min-h-[38px] rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]" />
            <span className="text-xs text-gray-500">You sign in with this. We send a code to it before your website goes live.</span>
          </div>

          <div className="flex flex-col gap-1" data-tour="free-signup-business">
            <label htmlFor="free-business" className="text-sm font-semibold text-gray-900">Business name</label>
            <input id="free-business" type="text" autoComplete="organization" value={businessName} onChange={(e) => setBusinessName(e.target.value)}
              className="min-h-[38px] rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]" />
          </div>

          <div className="flex flex-col gap-1" data-tour="free-signup-address">
            <label htmlFor="free-label" className="text-sm font-semibold text-gray-900">Your free address</label>
            <div className="flex items-center gap-2">
              <input id="free-label" type="text" autoCapitalize="none" spellCheck={false} value={label}
                onChange={(e) => { setLabelTouched(true); setLabel(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }}
                className="min-w-0 flex-1 min-h-[38px] rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]" />
              <span className="text-gray-700">.{FREE_SITES_DOMAIN}</span>
            </div>
            {address.words && address.label === label.trim().toLowerCase() && (
              <span className={`text-sm ${address.ok ? 'text-[#1D9E75]' : 'text-[#B42318]'}`} data-testid="free-address-answer">{address.words}</span>
            )}
          </div>

          {/* The hidden field: off screen, out of the tab order, never filled by a person. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="free-company-website">Company website</label>
            <input id="free-company-website" name={TRAP_FIELD} type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
          </div>

          <span className="text-xs text-gray-500" data-tour="free-signup-check">A quick check that you are a person runs in the background (nothing to click).</span>

          {error && <div role="alert" className="text-sm text-[#B42318]" data-testid="free-signup-error">{error}</div>}

          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy} data-tour="free-signup-start"
              className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 font-semibold text-white hover:bg-[#0A3D50] disabled:opacity-60">
              {busy ? 'Starting...' : 'Start free'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default FreeWebsiteSignup;
