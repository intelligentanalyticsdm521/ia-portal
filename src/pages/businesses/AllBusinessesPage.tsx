/**
 * AllBusinessesPage (/app/businesses) — "All businesses", the business group's home (business
 * groups, phase 1; mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026, tab 1):
 *
 *   ALL BUSINESSES
 *   Good morning, Sara
 *   [Briarwood Dental      Open]   [Briarwood Sleep      Open]
 *    REVENUE THIS MONTH ...         WEBSITE LEADS ...
 *   AI usage, one allowance for the group
 *   [=====orange=====|==purple==|          ]
 *   47% of this month used: Briarwood Dental 38%, Briarwood Sleep 9%.
 *
 * A tile per business with up to three key numbers from the products it has, and the pooled AI
 * usage split by business. Only the businesses this person runs (owner or admin) are shown: the
 * API (oliver-api GET /business-group/home) decides, and never names another business. The IDA
 * suggestion card of the mockup ("5 were already Dental patients") rides on SPARK's overlap,
 * which is phase 2.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAppState } from '../../app/AppState';
import {
  ADD_BUSINESS_ROUTE, BUSINESS_COLORS, errorWords, greetingFor, switchToBusiness, tileValue, usageSentence,
  type HomeAnswer,
} from '../../lib/businessGroup';

export function AllBusinessesPage() {
  const oliver = useOliverApi();
  const { activeTenantId } = useAppState();
  const navigate = useNavigate();
  const [data, setData] = useState<HomeAnswer | null>(null);
  const [error, setError] = useState<{ text: string; noGroup: boolean } | null>(null);
  const get = oliver.get;

  useEffect(() => {
    if (!activeTenantId) return;
    let live = true;
    setError(null);
    get<HomeAnswer>('/business-group/home')
      .then((r) => { if (live) setData(r); })
      .catch((e) => {
        if (!live) return;
        const status = (e as { status?: number })?.status;
        setError({ text: errorWords(e, "Your businesses couldn't be loaded just now. Reload the page to try again."), noGroup: status === 404 });
      });
    return () => { live = false; };
  }, [get, activeTenantId]);

  function open(tenantId: string) {
    if (String(tenantId).toUpperCase() === String(activeTenantId || '').toUpperCase()) { navigate('/app/overview'); return; }
    switchToBusiness(tenantId, '/app/overview');
  }

  const usage = data?.usage || null;
  const allowanceKnown = !!usage?.has_allowance && usage.used_percent !== null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6" data-tour="all-businesses">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">All businesses</span>
        <h1 className="mt-0.5 text-2xl font-bold text-slate-900">
          {greetingFor()}{data?.first_name ? `, ${data.first_name}` : ''}
        </h1>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {error.text}
          {error.noGroup && (
            <> <Link to={ADD_BUSINESS_ROUTE} className="font-semibold underline">Add a business to your group</Link></>
          )}
        </div>
      )}

      {!data && !error && <div className="text-sm text-slate-500">Loading your businesses...</div>}

      {data && (
        <>
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]" data-tour="all-businesses-tiles">
            {data.businesses.map((b) => (
              <div key={b.tenant_id} className="flex min-w-0 flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4" data-business-tile={b.tenant_id}>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate text-base font-bold text-slate-900">{b.name}</h2>
                  <button
                    type="button"
                    onClick={() => open(b.tenant_id)}
                    className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-50"
                  >
                    Open
                  </button>
                </div>
                {b.tiles.length > 0 ? (
                  <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
                    {b.tiles.map((t) => (
                      <div key={t.key}>
                        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{t.label}</div>
                        <div className="text-2xl font-bold text-slate-900">{tileValue(t)}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No numbers to show yet for this business's products.</p>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4" data-tour="all-businesses-usage">
            <h2 className="text-base font-bold text-slate-900">AI usage, one allowance for the group</h2>
            {usage && (
              <>
                <div className="flex h-3 overflow-hidden rounded-md bg-slate-200" role="img" aria-label={usageSentence(usage)}>
                  {allowanceKnown && usage.businesses.map((b, i) => (
                    <span key={b.tenant_id} className="block h-full" style={{ width: `${b.used_percent || 0}%`, background: BUSINESS_COLORS[i % BUSINESS_COLORS.length] }} />
                  ))}
                  {allowanceKnown && usage.other_percent ? (
                    <span className="block h-full bg-slate-400" style={{ width: `${usage.other_percent}%` }} />
                  ) : null}
                </div>
                <p className="text-sm text-slate-600">{usageSentence(usage)}</p>
              </>
            )}
            {!usage && <p className="text-sm text-slate-600">The usage meter couldn't be read just now.</p>}
          </div>
        </>
      )}
    </div>
  );
}

export default AllBusinessesPage;
