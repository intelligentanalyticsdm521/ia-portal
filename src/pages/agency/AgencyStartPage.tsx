/**
 * pages/agency/AgencyStartPage.tsx - "Create your agency"
 * (screen 2 of knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, built 16 Nov 2026).
 *
 * Where: app.getida.ai/agency/start, the "Start your agency" button of getida.ai/agencies/.
 * Built row for row from the mockup:
 *   IDA
 *   Create your agency
 *   Agency name
 *   Owner        <email> (you, from your sign-in)
 *   [ ] I accept the IDA partner terms for my agency.
 *   Create agency
 *   Next: add your first client, invite your team, and set your brand.
 *
 * Behind it: oliver-api GET/POST /agency-signup (one step makes the agency business, makes the
 * signed-in person its owner, and records which partner terms they accepted and when; the owner
 * is always the signed-in person, never a typed email). The door is OFF unless the Portal's
 * VITE_AGENCY_PLATFORM and oliver-api's AGENCY_SIGNUP_ENABLED are both on.
 *
 * Open questions built on their Recommended answers (listed for Brandon):
 *   2  a new agency waits for IDA to approve it (oliver-api AGENCY_APPROVAL_REQUIRED, default on)
 *   3  the partner terms version and address are settings (AGENCY_PARTNER_TERMS_VERSION / _URL);
 *      until the version is set the screen says the terms are not ready and nothing can be created
 *   1  no payment step: the standard agency plan's fee is an IDA setting (Founder > Agencies)
 */
import { useEffect, useState } from 'react';
import { useAccessToken } from '../../auth/useAccessToken';
import { BRAND } from '../../config/brand';
import { AGENCY_PLATFORM_ENABLED } from '../../config/featureFlags';
import { AGENCY_START_KEY } from '../../lib/agencyWorkspace';
import { AgencyApiError, createAgency, getAgencySignup, type AgencySignupStatus } from '../../lib/agencyApi';

type Stage = 'off' | 'sign_in' | 'loading' | 'closed' | 'form' | 'done';

function rememberAgencyStart(on: boolean) {
  try {
    if (on) { sessionStorage.setItem(AGENCY_START_KEY, '1'); localStorage.setItem(AGENCY_START_KEY, '1'); }
    else { sessionStorage.removeItem(AGENCY_START_KEY); localStorage.removeItem(AGENCY_START_KEY); }
  } catch { /* storage denied: the sign-up still works, the person comes back by the link */ }
}

export function AgencyStartPage() {
  const { activeAccount, getToken, login } = useAccessToken();
  const [stage, setStage] = useState<Stage>(AGENCY_PLATFORM_ENABLED ? (activeAccount ? 'loading' : 'sign_in') : 'off');
  const [status, setStatus] = useState<AgencySignupStatus | null>(null);
  const [name, setName] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!AGENCY_PLATFORM_ENABLED || !activeAccount) return;
    let cancelled = false;
    (async () => {
      try {
        const token = (await getToken()).accessToken;
        const s = await getAgencySignup(token);
        if (cancelled) return;
        setStatus(s);
        setStage('form');
      } catch (e) {
        if (cancelled) return;
        setStage(e instanceof AgencyApiError && e.status === 404 ? 'closed' : 'form');
        if (!(e instanceof AgencyApiError && e.status === 404)) setError((e as Error).message);
      }
    })();
    return () => { cancelled = true; };
  }, [activeAccount, getToken]);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setError(null);
    if (!name.trim()) { setError("Enter your agency's name."); return; }
    if (!accepted) { setError('Accept the partner terms to continue.'); return; }
    if (!status?.terms_version) { setError("The IDA partner terms aren't ready yet, so agencies can't be created yet."); return; }
    setBusy(true);
    try {
      const token = (await getToken()).accessToken;
      const out = await createAgency(token, { business_name: name.trim(), accepted_terms: true, terms_version: status.terms_version });
      rememberAgencyStart(false);
      setWaiting(out.status === 'pending');
      setStage('done');
    } catch (e) {
      setError((e as Error).message || "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const shell = (body: React.ReactNode) => (
    <div className="min-h-screen bg-gray-50" data-testid="agency-start-page">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <a href="/" className="text-xl font-bold text-gray-900">{BRAND.platformName}</a>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 sm:px-6 py-10">
        <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col gap-4" data-tour="agency-start-card">
          <h1 className="text-xl font-bold text-gray-900">Create your agency</h1>
          {body}
        </div>
      </main>
    </div>
  );

  if (stage === 'off' || stage === 'closed') {
    return shell(<p className="text-sm text-gray-700" data-testid="agency-start-closed">Agency sign-up isn't open yet. Write to {BRAND.supportEmail} and we will let you know when it is.</p>);
  }

  if (stage === 'sign_in') {
    return shell(
      <>
        <p className="text-sm text-gray-700">First, sign in or create your {BRAND.platformName} account. You come straight back here to name your agency.</p>
        <div>
          <button type="button" data-tour="agency-start-sign-in"
            onClick={() => { rememberAgencyStart(true); void login({ create: true }); }}
            className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 font-semibold text-white hover:bg-[#0A3D50]">
            Sign in or create your account
          </button>
        </div>
      </>,
    );
  }

  if (stage === 'loading') return shell(<p className="text-sm text-gray-500">Loading...</p>);

  if (stage === 'done') {
    return shell(
      <>
        <p className="text-sm text-gray-800" data-testid="agency-start-done">
          {waiting
            ? `${name.trim()} is created. Someone at ${BRAND.platformName} looks at every new agency first; we email you when it is approved. You can set your brand and invite your team now.`
            : `${name.trim()} is created.`}
        </p>
        <p className="text-sm text-gray-600">Next: add your first client, invite your team, and set your brand.</p>
        <div>
          <button type="button" onClick={() => window.location.assign('/app/overview')} data-tour="agency-start-go"
            className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 font-semibold text-white hover:bg-[#0A3D50]">
            Go to your agency
          </button>
        </div>
      </>,
    );
  }

  const ownerEmail = status?.owner_email || activeAccount?.username || '';
  return shell(
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="agency-start-form">
      <div className="flex flex-col gap-1" data-tour="agency-start-name">
        <label htmlFor="agency-name" className="text-sm font-semibold text-gray-900">Agency name</label>
        <input id="agency-name" type="text" autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)}
          className="min-h-[38px] rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]" />
      </div>
      <div className="flex flex-col gap-1" data-tour="agency-start-owner">
        <span className="text-sm font-semibold text-gray-900">Owner</span>
        <span className="text-sm text-gray-700">{ownerEmail} (you, from your sign-in)</span>
      </div>
      <label className="flex items-start gap-2 text-sm text-gray-800" data-tour="agency-start-terms">
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1" disabled={!status?.terms_ready} />
        <span>
          I accept the{' '}
          {status?.terms_url
            ? <a href={status.terms_url} target="_blank" rel="noopener noreferrer" className="underline">{BRAND.platformName} partner terms</a>
            : `${BRAND.platformName} partner terms`}{' '}
          for my agency.
        </span>
      </label>
      {status && !status.terms_ready && (
        <p className="text-xs text-[#B42318]" data-testid="agency-start-terms-not-ready">The partner terms aren't ready yet, so agencies can't be created yet.</p>
      )}
      {error && <div role="alert" className="text-sm text-[#B42318]" data-testid="agency-start-error">{error}</div>}
      <div>
        <button type="submit" disabled={busy || !status?.terms_ready} data-tour="agency-start-create"
          className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 font-semibold text-white hover:bg-[#0A3D50] disabled:opacity-60">
          {busy ? 'Creating...' : 'Create agency'}
        </button>
      </div>
      <p className="text-sm text-gray-600">Next: add your first client, invite your team, and set your brand.</p>
    </form>,
  );
}

export default AgencyStartPage;
