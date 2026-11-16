/**
 * pages/public/ReportSitePage.tsx - "Report a website" (screen 3 of
 * knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, approved by Brandon 16 Nov 2026).
 *
 * Where: app.getida.ai/report-site?site=<label> (public, no sign-in). Every free website's badge
 * links here ("Report this site", arion-api lib/freeSites/overlay.js badgeLinks) with the address
 * filled in. Built row for row from the mockup: Website, What is wrong (with the list of reasons),
 * Tell us more (optional), Your email (optional, "Only if you want us to tell you what we did."),
 * Send report; after sending "Thank you. We look at every report."
 *
 * Behind it: arion-api POST /public/free-sites/report: the invisible person check, a hidden field
 * robots fill (Brandon 16 Nov 2026: "Can we avoid like robots accidentally clicking or spamming
 * the report site"), 5 reports an hour from one place, the same site once a day from one place.
 * IDA is emailed at once and the report waits in Founder > Free websites: a person always
 * decides; nothing is taken down by itself.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BRAND } from '../../config/brand';
import { personCheck, TRAP_FIELD } from '../../lib/robotCheck';
import { ARION_API_BASE, REPORT_REASONS, sendSiteReport, siteAddressFrom, FreeSiteError } from '../../lib/freeSitesApi';

export function ReportSitePage() {
  const fromLink = useMemo(() => siteAddressFrom(new URLSearchParams(window.location.search).get('site')), []);
  const [site, setSite] = useState(fromLink);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answer = useRef<Promise<string | null> | null>(null);
  useEffect(() => { answer.current = personCheck(ARION_API_BASE, 'report'); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!site.trim()) { setError('Enter the website\'s address.'); return; }
    if (!reason) { setError('Pick what is wrong with the website.'); return; }
    setBusy(true);
    try {
      const altcha = await (answer.current || personCheck(ARION_API_BASE, 'report'));
      await sendSiteReport({ site: site.trim(), reason, details: details.trim(), email: email.trim(), altcha, trap });
      setSent(true);
    } catch (err) {
      setError(err instanceof FreeSiteError ? err.message : 'The report could not be sent. Try again in a minute.');
      answer.current = personCheck(ARION_API_BASE, 'report');
    } finally {
      setBusy(false);
    }
  }

  const inputCls = 'min-h-[38px] rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]';
  return (
    <div className="min-h-screen bg-gray-50" data-testid="report-site-page">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4">
          <a href="/" className="text-xl font-bold text-gray-900">{BRAND.platformName}</a>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 sm:px-6 py-10">
        {sent ? (
          <div className="rounded-xl border border-gray-200 bg-white p-6" role="status" data-testid="report-site-thanks" data-tour="report-site-thanks">
            <h1 className="text-xl font-bold text-gray-900">Report a website</h1>
            <p className="mt-3 text-gray-700">Thank you. We look at every report.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col gap-4" data-tour="report-site-form" data-testid="report-site-form">
            <h1 className="text-xl font-bold text-gray-900">Report a website</h1>

            <div className="flex flex-col gap-1" data-tour="report-site-website">
              <label htmlFor="report-site" className="text-sm font-semibold text-gray-900">Website</label>
              <input id="report-site" type="text" autoCapitalize="none" spellCheck={false} value={site} onChange={(e) => setSite(e.target.value)} className={inputCls} />
            </div>

            <div className="flex flex-col gap-1" data-tour="report-site-reason">
              <label htmlFor="report-reason" className="text-sm font-semibold text-gray-900">What is wrong</label>
              <select id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls}>
                <option value="">Pick one</option>
                {REPORT_REASONS.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
              <span className="text-xs text-gray-500">Also: a scam, harmful downloads, spam, pretends to be another business, illegal, adult content, hate, something else.</span>
            </div>

            <div className="flex flex-col gap-1" data-tour="report-site-details">
              <label htmlFor="report-details" className="text-sm font-semibold text-gray-900">Tell us more (optional)</label>
              <textarea id="report-details" rows={3} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)} className={`${inputCls} min-h-[60px]`} />
            </div>

            <div className="flex flex-col gap-1" data-tour="report-site-email">
              <label htmlFor="report-email" className="text-sm font-semibold text-gray-900">Your email (optional)</label>
              <input id="report-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              <span className="text-xs text-gray-500">Only if you want us to tell you what we did.</span>
            </div>

            {/* The hidden field: off screen, out of the tab order, never filled by a person. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
              <label htmlFor="report-company-website">Company website</label>
              <input id="report-company-website" name={TRAP_FIELD} type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </div>

            {error && <div role="alert" className="text-sm text-[#B42318]" data-testid="report-site-error">{error}</div>}

            <div className="flex items-center gap-2">
              <button type="submit" disabled={busy} data-tour="report-site-send"
                className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 font-semibold text-white hover:bg-[#0A3D50] disabled:opacity-60">
                {busy ? 'Sending...' : 'Send report'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default ReportSitePage;
