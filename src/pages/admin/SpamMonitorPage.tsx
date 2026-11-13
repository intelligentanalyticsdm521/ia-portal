/**
 * pages/admin/SpamMonitorPage.tsx — IA's website spam monitor (founder only;
 * Brandon, 22 Oct 2026): is the free ALTCHA robot check enough, or does a site
 * need the paid extra? Every website with this week's and this month's
 * received, spam stopped (by reason), passed, got through (passed, later
 * marked spam by the business or IA) and the leak rate. A site past the
 * settings (more than SPAM_LEAK_MAX_PER_MONTH got through this month, or a
 * leak rate over SPAM_LEAK_RATE_MAX) is flagged: "Consider adding the extra
 * robot check for this site". Route /app/admin/spam-monitor; arion-api
 * GET /admin/spam-monitor refuses non-founders on its own.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { useSiteOps, type SpamCounts, type SpamMonitorReport } from '../../arion/sites/siteOpsApi';
import { BRAND } from "../../config/brand";

const pct = (x: number | null) => (x == null ? '--' : `${(x * 100).toFixed(1)}%`);

function Counts({ c }: { c: SpamCounts }) {
  return (
    <>
      <td className="px-3 py-2 text-right">{c.received}</td>
      <td className="px-3 py-2 text-right" title={`Robot check ${c.byReason.robot} · trap ${c.byReason.trap} · too fast ${c.byReason.tooFast} · rate limits ${c.byReason.rate} · content ${c.byReason.content}`}>{c.stopped}</td>
      <td className="px-3 py-2 text-right">{c.passed}</td>
      <td className="px-3 py-2 text-right">{c.leaked}</td>
      <td className="px-3 py-2 text-right">{pct(c.leakRate)}</td>
    </>
  );
}

export default function SpamMonitorPage() {
  const ops = useSiteOps();
  const [data, setData] = useState<SpamMonitorReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { ops.spamMonitor().then(setData).catch((e) => setError((e as Error).message)); }, [ops]);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6" data-testid="spam-monitor">
      <Link to="/app/admin" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"><ChevronLeft className="h-3.5 w-3.5" />Platform admin</Link>
      <div className="rounded-lg border bg-white p-5">
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><ShieldCheck className="h-5 w-5 text-[#EF6C33]" />Website spam monitor</h1>
        <p className="mt-1 text-sm text-gray-500">
          Is the free robot check enough? "Got through" is a message that passed every check and was later marked spam by the business or by {BRAND.platformShortName}.
          {data ? ` A site is flagged when more than ${data.thresholds.maxLeaksPerMonth} got through this month, or the leak rate is over ${pct(data.thresholds.maxLeakRate)}${data.thresholds.minPassedForRate ? ` once ${data.thresholds.minPassedForRate} have passed` : ''}.` : ''}
        </p>
      </div>
      {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
      {!data && !error && <div className="text-sm text-gray-500">Loading…</div>}
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['week', 'month'] as const).map((w) => {
              const c = data.overall[w];
              return (
                <div key={w} className="rounded-lg border bg-white p-4 text-sm" data-testid={`spam-overall-${w}`}>
                  <div className="font-semibold">{w === 'week' ? 'Last 7 days' : 'This month'}, every website</div>
                  <div className="mt-1">{c.received} received · {c.stopped} spam stopped · {c.leaked} got through (leak rate {pct(c.leakRate)})</div>
                  <div className="mt-1 text-xs text-gray-500">Stopped by: robot check {c.byReason.robot} · trap {c.byReason.trap} · too fast {c.byReason.tooFast} · rate limits {c.byReason.rate} · content {c.byReason.content}</div>
                </div>
              );
            })}
          </div>
          <div className="overflow-x-auto rounded-lg border bg-white">
            <table className="min-w-full text-sm" data-testid="spam-sites">
              <thead className="bg-slate-50 text-xs text-gray-500">
                <tr>
                  <th className="px-3 py-2 text-left">Website</th>
                  <th className="px-3 py-2 text-right" colSpan={5}>This month: received · stopped · passed · got through · leak rate</th>
                  <th className="px-3 py-2 text-right" colSpan={5}>Last 7 days</th>
                </tr>
              </thead>
              <tbody>
                {data.sites.length === 0 && <tr><td className="px-3 py-3 text-gray-500" colSpan={11}>No website form has been judged yet this month.</td></tr>}
                {data.sites.map((s) => (
                  <tr key={s.siteId} className={s.flagged ? 'bg-amber-50' : ''} data-testid={s.flagged ? 'spam-site-flagged' : 'spam-site'}>
                    <td className="px-3 py-2">
                      <div className="font-medium">{s.businessName || 'A business'}</div>
                      <div className="text-xs text-gray-500">{s.domain || s.siteId}</div>
                      {s.flagged && <div className="mt-1 text-xs font-semibold text-amber-800">{data.flagWords}</div>}
                    </td>
                    <Counts c={s.month} />
                    <Counts c={s.week} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
