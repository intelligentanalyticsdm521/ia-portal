/**
 * OnboardingFlow — public, post-Stripe-checkout wizard for NEW customers.
 *
 * Pairs with /onboarding/submit on the backend (session_id auth).
 * For existing customers adding a 2nd site, see AddSiteFlow at /app/sites/new.
 *
 * Routes:
 *   /pricing/onboarding?session_id=cs_test_... (was /signup/onboarding pre-2026-05-20)
 *
 * The actual form steps are shared via components/onboardingWizard.tsx.
 * This page handles only:
 *   - Reading session_id from URL
 *   - Hydrating from /onboarding/session-info
 *   - localStorage persistence keyed by session_id
 *   - Submit → POST /onboarding/submit, redirect to /pricing/status
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchSessionInfo, type SignupSessionInfo } from '../../lib/onboardingApi';
import { fetchSignupSession, createSignupComplete } from '../../lib/signupCheckout';
import { getMsalInitialized } from '../../auth/pca';
import { authScopes } from '../../auth/msalConfig';
import PhoneInput from '../../components/PhoneInput';
import { WebsiteBuildWizard } from '../../arion/build/WebsiteBuildWizard';
import { buildApi, sessionTransport, signInMade } from '../../arion/build/buildApi';
import { SignInFirst } from '../../arion/build/SignInFirst';
import { accountEmail } from '../../arion/build/signInLink';
import { useActiveAccount } from '../../auth/useAccessToken';
import { DEV_AUTH } from '../../lib/devAuth';

// Strip formatting for backend submission. Keeps a leading '+' for E.164,
// otherwise digits only. /signup/complete writes to a NVarChar(50) column
// so unformatted is the canonical wire shape. The display formatter now
// lives in components/PhoneInput.tsx (Task #245).
function unformatPhone(formatted: string): string {
  const t = formatted.trim();
  if (!t) return '';
  if (t.startsWith('+')) return '+' + t.slice(1).replace(/\D/g, '');
  return t.replace(/\D/g, '');
}
import {
  StepIndicator,
  DomainStep,
  QuestionnaireStep,
  BrandIntakeWizardStep,
  BrandingStep,
  CenteredMessage,
  DEFAULT_ANSWERS,
  coerceBrandIntake,
  type WizardStep,
  type QuestionnaireAnswers,
  type DomainSelection,
  type WhoisContact,
} from '../../components/onboardingWizard';
import { DEFAULT_BRAND_INTAKE, type BrandIntake } from '../../types/brandIntake';
import { BrandIntakeStep } from '../../components/BrandIntakeStep';
import { BRAND } from "../../config/brand";
import { FULL_DETAILS, FULL_DETAILS_LABEL, IDA_LEARNING_SENTENCE, OPT_OUT_LABEL } from "../../lib/idaLearning";
import { ASK_EVERY_MS, CART_STEPS, WAIT_LIMIT_MS, isArionSessionInfo, isFreeSession, productsLine, productsOf, routeFor, waitingWords } from './afterPayment';

const API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string)
  || 'https://app-arion-api-prod-e6fuc9gzd8f3hqfe.centralus-01.azurewebsites.net';

// AI website in minutes (Brandon's approved mockup, 6 Nov 2026): after paying
// for ARION the business builds its website here, steps A to G
// (src/arion/build/WebsiteBuildWizard.tsx; arion-api /onboarding/build, the
// signup session is the key). It replaces the WordPress + Elementor wizard
// below for new sites: Fast website (static) is recommended, WordPress (PHP)
// is still a choice. Open my portal signs in (the invitation is the buyer's
// email) and lands on the portal.
//
// Sign-in first (Brandon, 6 Nov 2026: "it should be payment send the verify
// your account then it should wait until the account is verified before
// proceeding"): SignInFirst shows "First, create your sign-in" and the steps
// start only once the sign-in is made (src/arion/build/SignInFirst.tsx).
/**
 * The email this browser is signed in as, or '' (several sign-ins, approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08,
 * screen 3: "First, create your sign-in" says another sign-in stays as it is). Never the dev stand-in.
 */
function useSignedInAs(): string {
  const account = useActiveAccount();
  return DEV_AUTH ? '' : accountEmail(account);
}

function ArionWebsiteBuildFlow() {
  const sessionId = useMemo(() => new URLSearchParams(window.location.search).get('session_id') || '', []);
  const transport = useMemo(() => sessionTransport(sessionId), [sessionId]);
  const api = useMemo(() => buildApi(transport), [transport]);
  const check = useCallback(() => signInMade(transport), [transport]);
  const info = useCallback(async () => {
    const i = await fetchSessionInfo(sessionId);
    return { email: i.email || '', planName: i.plan?.name || '' };
  }, [sessionId]);
  const [signedUp, setSignedUp] = useState(false);
  const signedInAs = useSignedInAs();
  if (!sessionId) {
    return <CenteredMessage title="Session not found" body="We couldn't find your signup session. Please start signup again." />;
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <span className="text-xl font-bold text-gray-900">{BRAND.platformName}</span>
          {/* ARION Free (free_ session, arion-api POST /onboarding/free-site): nothing was paid. */}
          <span className="ml-3 text-sm text-gray-500">{sessionId.startsWith('free_') ? (signedUp ? <>Your free website &gt; Build your website</> : 'Your free website') : (signedUp ? <>After payment &gt; Build your website</> : 'After payment')}</span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-8">
        <SignInFirst sessionId={sessionId} check={check} info={info} onVerified={() => setSignedUp(true)} signedInAs={signedInAs}>
          <WebsiteBuildWizard api={api} path="self_serve" askLearning seeProHref="/pricing" onOpenPortal={() => { window.location.href = '/app/overview'; }} />
        </SignInFirst>
      </main>
    </div>
  );
}

// The WordPress + Elementor wizard (domain/questionnaire/branding -> /onboarding/submit).
// No longer reached by a new signup (AI website in minutes, 6 Nov 2026); kept
// while the Elementor path is retired, as the brief says.
export function ArionOnboardingFlow() {
  const sessionId = useMemo(() => new URLSearchParams(window.location.search).get('session_id') || '', []);

  const [step, setStep] = useState<WizardStep>('domain');
  const [domain, setDomain] = useState<DomainSelection | null>(null);
  const [whois, setWhois] = useState<WhoisContact | null>(null);
  const [sessionInfo, setSessionInfo] = useState<SignupSessionInfo | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS);

  // Hydrate from server session-info — Stripe webhooks can take a few sec
  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    let attempt = 0;
    async function load() {
      while (!cancelled && attempt < 5) {
        try {
          const info = await fetchSessionInfo(sessionId);
          if (!cancelled) {
            setSessionInfo(info);
            if (info.saved_questionnaire) {
              setAnswers((a) => ({ ...a, ...(info.saved_questionnaire as Partial<QuestionnaireAnswers>) }));
            } else if (info.shared_profile) {
              // No resumed progress — prefill canonical fields from the
              // SHARED platform profile so the customer reviews instead of
              // re-typing. Only fill fields the user hasn't already set.
              const sp = info.shared_profile;
              setAnswers((a) => ({
                ...a,
                businessName: a.businessName || sp.businessName || a.businessName,
                primaryColor:
                  a.primaryColor && a.primaryColor !== DEFAULT_ANSWERS.primaryColor
                    ? a.primaryColor
                    : sp.primaryColor || a.primaryColor,
              }));
            }
            if (info.saved_domain) {
              setDomain(info.saved_domain as DomainSelection);
            }
            if (info.already_submitted) {
              window.location.href = `/pricing/status?session_id=${encodeURIComponent(sessionId)}`;
              return;
            }
          }
          return;
        } catch (err) {
          attempt += 1;
          if (attempt >= 5) {
            if (!cancelled) setSessionError((err as Error).message);
            return;
          }
          await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [sessionId]);

  // localStorage progress fallback
  useEffect(() => {
    const saved = localStorage.getItem(`iadm_onboarding_${sessionId}`);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.domain && !domain) setDomain(data.domain);
        if (data.answers) {
          // Coerce brandIntake defensively — saves written before this
          // feature landed lack the field entirely; coerceBrandIntake
          // returns DEFAULT_BRAND_INTAKE when undefined.
          const incoming = data.answers as Partial<QuestionnaireAnswers> & { brandIntake?: unknown };
          setAnswers((a) => ({
            ...a,
            ...incoming,
            brandIntake: coerceBrandIntake(incoming.brandIntake ?? a.brandIntake ?? DEFAULT_BRAND_INTAKE),
          }));
        }
        if (data.step) setStep(data.step);
        if (data.whois && !whois) setWhois(data.whois);
      } catch { /* ignore */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // Persist on every change
  useEffect(() => {
    if (!sessionId) return;
    localStorage.setItem(
      `iadm_onboarding_${sessionId}`,
      JSON.stringify({ domain, answers, step, whois })
    );
  }, [domain, answers, step, whois, sessionId]);

  if (!sessionId) {
    return <CenteredMessage title="Session not found" body="We couldn't find your signup session. Please start signup again." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-xl font-bold text-gray-900">{BRAND.platformName}</span>
            {sessionInfo && (
              <span className="ml-3 inline-flex items-center rounded-full bg-[#EF6C33]/10 px-3 py-1 text-xs font-medium text-[#EF6C33]">
                {sessionInfo.plan.name} · {sessionInfo.billing_cycle}
              </span>
            )}
          </div>
          <StepIndicator current={step} />
        </div>
        {sessionError && (
          <div className="mx-auto max-w-3xl px-6 py-2 text-xs text-red-600">{sessionError}</div>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        {step === 'domain' && (
          <DomainStep
            value={domain}
            whois={whois}
            onWhoisChange={setWhois}
            onChange={setDomain}
            onContinue={() => setStep('questionnaire')}
          />
        )}
        {step === 'questionnaire' && (
          <QuestionnaireStep
            value={answers}
            onChange={setAnswers}
            onBack={() => setStep('domain')}
            onContinue={() => setStep('brand_intake')}
          />
        )}
        {step === 'brand_intake' && (
          <BrandIntakeWizardStep
            value={answers}
            onChange={setAnswers}
            onBack={() => setStep('questionnaire')}
            onContinue={() => setStep('branding')}
          />
        )}
        {step === 'branding' && (
          <BrandingStep
            value={answers}
            onChange={setAnswers}
            onBack={() => setStep('brand_intake')}
            onSubmit={async () => {
              setStep('submitting');
              try {
                await fetch(`${API_BASE}/onboarding/submit`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ session_id: sessionId, domain, answers, whois }),
                });
                window.location.href = `/pricing/status?session_id=${encodeURIComponent(sessionId)}`;
              } catch (err) {
                alert('Submit failed: ' + (err as Error).message);
                setStep('branding');
              }
            }}
          />
        )}
        {step === 'submitting' && (
          <CenteredMessage title="Saving your answers…" body="One moment." />
        )}
      </main>
    </div>
  );
}

// ── Dispatcher ────────────────────────────────────────────────────────────
// OLIVER/SPARK/STELLA/ARGUS self-serve = simple post-payment flow (the single
// Stripe account / oliver-api; `/signup/complete` creates the business and
// enables every purchased product, STELLA included). ARION alone = sign-in
// first, then the website steps. ARION with another product (Brandon's mockup
// MOCKUP_SELF_SERVE_FIXES_2026-11-10, 16 Nov 2026): sign-in, the company
// profile once, then Build your website, then Open my portal (ArionCartFlow).
// The steps follow EVERY product in the cart (afterPayment.ts routeFor), never
// the first alone, and the page never guesses a product: until the payment is
// confirmed it waits (WaitingForPayment) for up to 3 minutes, then keeps the
// Check again button. Before 16 Nov 2026 it gave up after 8 tries (about 16
// seconds) and showed "Payment received · OLIVER" to every buyer.
// HESTIA for Nonprofits (16 Nov 2026): the same company-profile steps (routeFor answers 'product'),
// never the ARION website steps.

type Route =
  | { kind: 'waiting' }
  | { kind: 'arion' }
  | { kind: 'product' | 'cart'; email: string; product: string; plan: string; products: string[]; status: string };

export function OnboardingFlow() {
  const sessionId = useMemo(() => new URLSearchParams(window.location.search).get('session_id') || '', []);
  // ARION Free (16 Nov 2026): the free sign-up names product=arion. oliver-api never hears of that session
  // (its own free_ ids are OLIVER, SPARK, STELLA and ARGUS), so asking it answered pending until the page
  // gave up and showed OLIVER's "Payment received" form (found clicking the free sign-up on dev).
  const namedArion = useMemo(() => new URLSearchParams(window.location.search).get('product') === 'arion', []);
  const [route, setRoute] = useState<Route>(() => (!sessionId || namedArion ? { kind: 'arion' } : { kind: 'waiting' }));
  const [givenUp, setGivenUp] = useState(false);
  const [asking, setAsking] = useState(false);
  const settled = useRef(false);
  const busy = useRef(false);

  // One question to the APIs: has the payment (or the free sign-up) landed, and what was bought?
  const askOnce = useCallback(async (): Promise<void> => {
    if (settled.current || busy.current) return;
    busy.current = true;
    setAsking(true);
    const settle = (r: Route) => { if (!settled.current) { settled.current = true; setRoute(r); } };
    try {
      // A free_ session arion-api knows is ARION Free (the return from sign-in carries no product=arion).
      // arion-api also answers for every other product's intent and names it: that is NOT ARION
      // (D-FREE-SIGNUP-OPENS-ARION, 16 Nov 2026).
      if (isFreeSession(sessionId)) {
        try {
          const a = await fetchSessionInfo(sessionId);
          if (isArionSessionInfo(a as { email?: string; product?: string })) { settle({ kind: 'arion' }); return; }
        } catch { /* not an ARION session: OLIVER, SPARK, STELLA or ARGUS Free */ }
      }
      try {
        const s = await fetchSignupSession(sessionId);
        if ('product' in s && s.product) {
          const r = routeFor(s);
          if (r === 'arion') { settle({ kind: 'arion' }); return; }
          settle({ kind: r, email: s.email, product: s.product, plan: s.plan, products: productsOf(s), status: s.status });
          return;
        }
        // Pending: the payment is still being confirmed. Keep waiting; never guess.
      } catch {
        // Not a sign-up oliver-api holds: an ARION checkout arion-api set up on its own.
        try {
          const a = await fetchSessionInfo(sessionId);
          if (isArionSessionInfo(a as { email?: string; product?: string })) { settle({ kind: 'arion' }); return; }
        } catch { /* nothing yet: keep waiting */ }
      }
    } finally {
      busy.current = false;
      setAsking(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (route.kind !== 'waiting') return;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const round = async () => {
      await askOnce();
      if (stopped || settled.current) return;
      if (Date.now() - started >= WAIT_LIMIT_MS) { setGivenUp(true); return; }
      timer = setTimeout(round, ASK_EVERY_MS);
    };
    void round();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
    // Started once, when the page opens on the waiting screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (route.kind === 'waiting') {
    return <WaitingForPayment sessionId={sessionId} asking={asking} givenUp={givenUp} onCheck={() => { void askOnce(); }} />;
  }
  if (route.kind === 'arion') return <ArionWebsiteBuildFlow />;
  if (route.kind === 'cart') return <ArionCartFlow sessionId={sessionId} products={route.products} plan={route.plan} product={route.product} companyDone={route.status === 'consumed'} email={route.email} />;
  return <ProductSignupFlow sessionId={sessionId} email={route.email} product={route.product} plan={route.plan} />;
}

// The page while the payment (or a free sign-up) is being confirmed: the mockup's screen 1.
// It moves on by itself; Check again asks at once, and stays after the 3 minutes of asking.
export function WaitingForPayment({ sessionId, asking, givenUp, onCheck }: { sessionId: string; asking: boolean; givenUp: boolean; onCheck: () => void }) {
  const w = waitingWords(sessionId);
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-3xl px-6 py-4 text-xl font-bold text-gray-900">{BRAND.platformName}</div>
      </header>
      <main className="mx-auto max-w-xl px-6 py-16">
        <div data-testid="after-payment-waiting" data-gave-up={givenUp ? '1' : '0'} className="rounded-2xl bg-white p-6 shadow">
          <h1 className="text-xl font-bold text-gray-900">{w.title}</h1>
          <p className="mt-2 text-gray-600">{w.line}</p>
          <button type="button" data-testid="after-payment-check" disabled={asking} onClick={onCheck}
            className="mt-5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50">
            {w.button}
          </button>
        </div>
      </main>
    </div>
  );
}

// ARION with another product in the cart (the mockup's screen 2): 1 Create your sign-in, 2 Your company
// (the company profile, once: oliver-api /signup/complete enables every product on the business the
// ARION hand-off made), 3 Build your website (ARION), 4 Open my portal (the build's last button).
function ArionCartFlow({ sessionId, products, product, plan, email, companyDone: doneAlready }: { sessionId: string; products: string[]; product: string; plan: string; email: string; companyDone: boolean }) {
  const transport = useMemo(() => sessionTransport(sessionId), [sessionId]);
  const api = useMemo(() => buildApi(transport), [transport]);
  const check = useCallback(() => signInMade(transport), [transport]);
  const info = useCallback(async () => {
    const i = await fetchSessionInfo(sessionId);
    return { email: i.email || email, planName: i.plan?.name || '' };
  }, [sessionId, email]);
  const [signedUp, setSignedUp] = useState(false);
  const signedInAs = useSignedInAs();
  const [companyDone, setCompanyDone] = useState(doneAlready);
  const on = !signedUp ? 0 : !companyDone ? 1 : 2;
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <span className="text-xl font-bold text-gray-900">{BRAND.platformName}</span>
          <span className="ml-3 text-sm text-gray-500">After payment</span>
          <ol data-testid="cart-steps" className="mt-3 flex flex-wrap gap-2 text-sm">
            {CART_STEPS.map((label, i) => (
              <li key={label} data-on={i === on ? '1' : '0'}
                className={`rounded-full border px-3 py-0.5 ${i === on ? 'border-slate-900 bg-slate-900 text-white' : i < on ? 'border-emerald-600 text-emerald-700' : 'border-gray-200 bg-white text-gray-600'}`}>
                {i + 1} {label}
              </li>
            ))}
          </ol>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-8">
        <SignInFirst sessionId={sessionId} check={check} info={info} onVerified={() => setSignedUp(true)} signedInAs={signedInAs}>
          {companyDone
            ? <WebsiteBuildWizard api={api} path="self_serve" seeProHref="/pricing" onOpenPortal={() => { window.location.href = '/app/overview'; }} />
            : <ProductSignupFlow sessionId={sessionId} email={email} product={product} plan={plan} products={products} onFinished={() => setCompanyDone(true)} />}
        </SignInFirst>
      </main>
    </div>
  );
}

// ── OLIVER/SPARK/STELLA post-payment: company profile → create tenant → sign in ──
//
// Website status — three answers we expect from a brand-new OLIVER/SPARK/
// STELLA customer. Drives whether we ask for a URL and whether onboarding
// should later offer ARION provisioning. Persisted as `websiteStatus` in the
// `/signup/complete` payload; oliver-api stores it on core.tenants.
type WebsiteStatus = '' | 'existing_ia' | 'migrate' | 'new';

const PRODUCT_LABELS: Record<string, string> = { oliver: 'OLIVER', spark: 'SPARK', stella: 'STELLA', argus: 'ARGUS', forge_hestia: 'HESTIA' };

// A cart with ARION in it (ArionCartFlow) draws this form as its step 2: products names the whole cart, and
// onFinished moves on to Build your website (the person is already signed in, so no sign-in redirect).
function ProductSignupFlow({ sessionId, email, product, plan = '', products, onFinished }: { sessionId: string; email: string; product: string; plan?: string; products?: string[]; onFinished?: () => void }) {
  // OLIVER Payments (21 Oct 2026) and SPARK Free (12 Nov 2026), plan key lite, are free: nothing was paid.
  // STELLA Free (13 Nov 2026), plan key lite, is free too: no card, nothing paid.
  // ARGUS Free (15 Nov 2026), plan key lite, too.
  const freePlan = (product === 'oliver' || product === 'spark' || product === 'stella' || product === 'argus') && String(plan).toLowerCase() === 'lite' && sessionId.startsWith('free_');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [websiteStatus, setWebsiteStatus] = useState<WebsiteStatus>('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('');
  const [stateProv, setStateProv] = useState('');
  const [brandIntake, setBrandIntake] = useState<BrandIntake>({ ...DEFAULT_BRAND_INTAKE });
  const [showBrandIntake, setShowBrandIntake] = useState(false);
  // Brandon, 13 Nov 2026: everyone is in; the box stays unchecked unless they tick it.
  const [learningOptOut, setLearningOptOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit() {
    setErr(null);
    if (!businessName.trim()) { setErr('Business name is required.'); return; }
    setBusy(true);

    // Retry on intent_not_found / pending — Stripe's checkout.session.completed
    // webhook can take a few seconds to land. Without this the user would have
    // to click Finish, fail, retry manually. 5 tries with 2s backoff = up to
    // ~10s wall clock before we surface the error to the user.
    const maxTries = 6;
    let attempt = 0;
    // Only forward brandIntake when the user actually opened + edited the
    // section. Detect via "any non-default value" so we never overwrite a
    // pre-seeded profile with empty defaults.
    const intakeTouched = brandIntakeHasContent(brandIntake);
    while (attempt < maxTries) {
      try {
        await createSignupComplete(sessionId, {
          businessName: businessName.trim(),
          primaryContactPhone: unformatPhone(phone) || undefined,
          websiteUrl: websiteStatus === 'existing_ia' || websiteStatus === 'migrate' ? website.trim() || undefined : undefined,
          city: city.trim() || undefined,
          stateProvince: stateProv.trim() || undefined,
          // Backend persists this on core.tenants.website_status (migration 088).
          ...(websiteStatus ? { websiteStatus } : {}),
          ...(intakeTouched ? { brandIntake: brandIntake as unknown as Record<string, unknown> } : {}),
          modelLearningOptOut: learningOptOut,
        } as Parameters<typeof createSignupComplete>[1]);
        if (onFinished) { onFinished(); return; }
        setDone(true);
        // After tenant is provisioned, drive MSAL straight into CIAM with
        // the buyer email pre-filled so they see signup, not a "what's your
        // email" prompt. Entra External ID's combined sign-in/sign-up UI
        // routes unknown emails to the create-account path automatically.
        // prompt=login (8 Dec 2026): a browser already signed in as someone
        // else gets the email box for THIS buyer, not "Pick an account".
        // MSAL sends loginHint as login_hint, so it is not repeated here.
        try {
          const pca = await getMsalInitialized();
          await pca.loginRedirect({
            scopes: authScopes,
            prompt: 'login',
            loginHint: email,
          });
        } catch (msalErr) {
          // If MSAL redirect fails (rare — usually a misconfig), fall back
          // to the click-through success page so the user has a manual path.
          console.warn('[onboarding] MSAL redirect failed:', msalErr);
        }
        return;
      } catch (e) {
        const msg = (e as Error).message || '';
        const retryable = /intent_not_found|pending|HTTP 202|HTTP 404/i.test(msg);
        attempt += 1;
        if (retryable && attempt < maxTries) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        setErr(retryable
          ? "We haven't received your payment confirmation from Stripe yet. Please wait a moment and try again."
          : msg);
        setBusy(false);
        return;
      }
    }
    setBusy(false);
  }

  // The product bought, never a guess (16 Nov 2026: a slow payment used to say OLIVER here); a cart names them all.
  const productLabel = products && products.length > 1 ? productsLine(products) : (PRODUCT_LABELS[product] || '');

  if (done) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-6">
        <div className="max-w-md text-center bg-white rounded-2xl shadow p-8">
          <div className="text-3xl mb-3">🎉</div>
          <h1 className="text-2xl font-bold text-gray-900">You're all set</h1>
          <p className="mt-2 text-gray-600">
            Your {productLabel} account is ready. We're redirecting you to create your password with <strong>{email}</strong>…
          </p>
          {/* B3 (2026-08-22) — STELLA is enabled by /signup/complete (the
              core.tenant_services row); the chart of accounts is seeded the
              first time the Ledger is opened, so say what to expect. */}
          {product === 'stella' && (
            <p className="mt-2 text-sm text-gray-500">
              STELLA is enabled: ledger + bank feeds. Your chart of accounts is created the first time you open the Ledger.
            </p>
          )}
          {/* Fallback link in case the MSAL redirect doesn't fire (popup blocker, MSAL init failed, etc.) */}
          <a href="/" className="inline-block mt-6 rounded-lg bg-[#EF6C33] px-6 py-3 text-white font-semibold hover:bg-[#d75a25]">
            Continue manually →
          </a>
          <p className="mt-3 text-xs text-gray-500">{freePlan ? 'Sign up with the same email you gave us so we link your account.' : 'Sign up with the same email you paid with so we link your subscription.'}</p>
        </div>
      </div>
    );
  }

  const wsBtn = (k: WebsiteStatus, label: string, sub: string) => (
    <button type="button" onClick={() => setWebsiteStatus(k)}
      className={`text-left rounded-lg border px-3 py-2 ${websiteStatus === k ? 'border-[#EF6C33] bg-[#EF6C33]/5' : 'border-gray-300 hover:border-gray-400'}`}>
      <div className="text-sm font-semibold text-gray-900">{label}</div>
      <div className="text-xs text-gray-500">{sub}</div>
    </button>
  );

  // Step 2 of a cart with ARION: inside that page (its header and steps), not a page of its own.
  const embedded = !!onFinished;
  const Main = embedded ? 'div' : 'main';
  return (
    <div className={embedded ? '' : 'min-h-screen bg-gray-50'} data-testid="company-step">
      {!embedded && (
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-3xl px-6 py-4 text-xl font-bold text-gray-900">{BRAND.platformName}</div>
        </header>
      )}
      <Main className={embedded ? 'mx-auto max-w-xl' : 'mx-auto max-w-xl px-6 py-12'}>
        <div className="text-center mb-8">
          <div className="text-xs uppercase tracking-wide text-[#EF6C33] font-bold">{freePlan && product === 'spark' ? 'SPARK Free · no card needed' : freePlan && product === 'stella' ? 'STELLA Free · no card needed' : freePlan && product === 'argus' ? 'ARGUS Free · no card needed' : freePlan ? 'OLIVER Free · no card needed' : productLabel ? `Payment received · ${productLabel}` : 'Payment received'}</div>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">Tell us about your business</h1>
          <p className="mt-2 text-gray-600">This sets up your account. You enter it once and it's shared across every product.</p>
        </div>
        <div className="bg-white rounded-2xl shadow p-6 space-y-4">
          <Field label="Business name *">
            <input value={businessName} onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="Your business name" />
          </Field>
          <Field label="Phone">
            <PhoneInput value={phone} onChange={setPhone}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="(555) 555-5555" />
          </Field>
          <div>
            <span className="block text-xs font-semibold text-gray-600 mb-2">Your website</span>
            <div className="grid grid-cols-3 gap-2">
              {wsBtn('existing_ia', `Existing ${BRAND.platformShortName} site`, `Hosted by ${BRAND.platformName}`)}
              {wsBtn('migrate', 'Migrate a site', "You have one elsewhere; we'll move it")}
              {wsBtn('new', 'I need a new site', 'Start fresh with ARION')}
            </div>
            {(websiteStatus === 'existing_ia' || websiteStatus === 'migrate') && (
              <input value={website} onChange={(e) => setWebsite(e.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="https://yoursite.com" />
            )}
            {websiteStatus === 'new' && (
              <div className="mt-2 text-xs text-gray-500">We'll help you pick a domain after you sign in.</div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><input value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></Field>
            <Field label="State / Region"><input value={stateProv} onChange={(e) => setStateProv(e.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></Field>
          </div>

          {/* Brand direction — collapsed by default for OLIVER/SPARK buyers
              so the primary form stays short. Expanding it surfaces the
              shared BrandIntakeStep used by the ARION flow + founder wizard.
              Skippable: a fully-untouched intake is NOT sent on submit. */}
          <div className="border-t border-gray-200 pt-4">
            <button type="button" onClick={() => setShowBrandIntake((v) => !v)}
              className="w-full text-left flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900">
              <span>Brand direction <span className="text-xs font-normal text-gray-500">(optional: shapes AI-written copy)</span></span>
              <span className="text-xs">{showBrandIntake ? '▴ Hide' : '▾ Add'}</span>
            </button>
            {showBrandIntake && (
              <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <BrandIntakeStep
                  value={brandIntake}
                  onChange={setBrandIntake}
                />
              </div>
            )}
          </div>

          <div className="text-xs text-gray-600" data-testid="signup-learning-opt-out">
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-0.5" checked={learningOptOut} onChange={(e) => setLearningOptOut(e.target.checked)} />
              <span><strong>{OPT_OUT_LABEL}</strong>: {IDA_LEARNING_SENTENCE}</span>
            </label>
            <details className="mt-1 pl-6">
              <summary className="cursor-pointer underline">{FULL_DETAILS_LABEL}</summary>
              {FULL_DETAILS.map((x) => <p key={x} className="mt-1">{x}</p>)}
            </details>
          </div>

          {err && <div className="text-sm text-red-600">{err}</div>}
          <button disabled={busy} onClick={submit}
            className="w-full rounded-lg bg-[#EF6C33] px-6 py-3 text-white font-semibold disabled:opacity-50 hover:bg-[#d75a25]">
            {busy ? 'Setting up your account…' : 'Finish setup →'}
          </button>
        </div>
      </Main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-600 mb-1">{label}</span>
      {children}
    </label>
  );
}

/**
 * Detect whether the user actually edited the brand intake. We only forward
 * the JSON blob to /signup/complete when at least one field has non-default
 * content — otherwise we'd be overwriting any prior intake (or seed from a
 * sister product) with empty defaults.
 */
function brandIntakeHasContent(b: BrandIntake): boolean {
  if (b.voice_traits.length > 0) return true;
  if (b.tones_to_avoid.length > 0) return true;
  if (b.positioning_territories.length > 0) return true;
  if (b.visual_direction) return true;
  if (b.photography_preference) return true;
  if (b.admired_brands.trim()) return true;
  if (b.avoid_brand.trim()) return true;
  if (b.differentiators.some((s) => s && s.trim())) return true;
  // Sliders count as touched only when the user moved off the neutral 5.
  const s = b.sliders;
  if (s.casual_formal !== 5) return true;
  if (s.affordable_premium !== 5) return true;
  if (s.traditional_modern !== 5) return true;
  if (s.local_corporate !== 5) return true;
  return false;
}
