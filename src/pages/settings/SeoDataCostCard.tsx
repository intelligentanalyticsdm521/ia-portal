// SeoDataCostCard — Settings → Usage plan, for an agency only: each client's
// "SEO data cost this month" (SEO without the old tracker, run 2, 16 Oct
// 2026; scope SCOPE_SEO_TOOLS_WITHOUT_SERANKING section 3, "Metering and
// tiers").
//
// What the data provider charged us for each client's SEO checks (rank checks,
// AI answer checks), from arion-api GET /arion/agency/seo-data-cost
// (routes/arion/seoDataCost.js, arion.seo_feed_cost). Brandon, 10 and 11 Oct
// 2026: it is part of the SEO add-on price and is NEVER charged to a client or
// taken as credits; it is shown so the agency can see its margin. The route
// answers { agency: false } to anyone who is not an agency, and the card then
// shows nothing, so a client never sees it. The words come from the route.
import { useEffect, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { getAgencySeoDataCost, type SeoDataCostResponse } from '../../lib/arionApi';

const ARION_API_BASE = (import.meta.env.VITE_ARION_API_BASE_URL as string)
  || 'https://app-arion-api-prod-e6fuc9gzd8f3hqfe.centralus-01.azurewebsites.net';

/** Dollars to the cent, or to a tenth of a cent under a dollar (checks cost fractions of a cent). */
export function dataCostUsd(usd: number): string {
  const n = Number(usd) || 0;
  return n > 0 && n < 1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`;
}

export function SeoDataCostCard({ className }: { className: string }) {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const [answer, setAnswer] = useState<SeoDataCostResponse | null>(null);

  useEffect(() => {
    if (!activeTenantId) return;
    let alive = true;
    (async () => {
      try {
        const token = await getToken();
        const r = await getAgencySeoDataCost({ baseUrl: ARION_API_BASE, bearerToken: token.accessToken, tenantId: activeTenantId });
        if (alive) setAnswer(r);
      } catch {
        // Not known to be an agency, or the read failed: the card stays away.
        if (alive) setAnswer(null);
      }
    })();
    return () => { alive = false; };
  }, [activeTenantId, getToken]);

  // Not an agency (or not known to be one): nothing on the page.
  if (!answer || answer.agency !== true) return null;
  return (
    <section className={className} data-seo-data-cost>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">{answer.words.title}</h2>
        <span className="text-sm font-semibold text-slate-900" data-seo-data-cost-total>{dataCostUsd(answer.totalUsd)}</span>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{answer.words.note}</p>
      {answer.clients.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">{answer.words.none}</p>
      ) : (
        <div className="mt-3 space-y-3">
          {answer.clients.map((c) => (
            <div key={c.tenantId} className="rounded-md border border-slate-200 p-3" data-seo-data-cost-client>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">{c.name || 'Business name not set'}</span>
                <span className="font-semibold text-slate-900">{dataCostUsd(c.usd)}</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {c.sites.map((s) => (
                  <li key={s.siteId} className="text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>{s.domain || 'Site'}</span>
                      <span>{dataCostUsd(s.usd)} · {s.checks.toLocaleString('en-US')} check{s.checks === 1 ? '' : 's'}</span>
                    </div>
                    <div className="pl-3 text-slate-500">
                      {s.byPurpose.map((b) => `${b.label} ${dataCostUsd(b.usd)}`).join(' · ')}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default SeoDataCostCard;
