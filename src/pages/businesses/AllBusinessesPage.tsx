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
 * API (oliver-api GET /business-group/home) decides, and never names another business.
 *
 * PHASE 2 (same mockup):
 *   - "Also <sister> customers: 5 of 7" on a tile with room (the mockup's Sleep tile).
 *   - IDA's card: "Briarwood Sleep booked 7 consults this month; 5 were already Dental patients. Want
 *     a list ...?" [Show me] [Not now]. Rule based (IDA Basic, no AI): the API counts the overlap.
 *     Show me opens SPARK > Lists in that business with the list ready to look at; nothing is copied
 *     until the person presses Copy there.
 *   - Money across your businesses (the shared/separate table: OLIVER "Combined money view (read
 *     only)", STELLA "Combined report (read only)"): per business plus a total, oliver-api
 *     GET /business-group/money. Each business keeps its own books.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAppState } from '../../app/AppState';
import { IDA_COLORS } from '../../config/brand';
import {
  ACTION_COLOR, ADD_BUSINESS_ROUTE, BUSINESS_COLORS, crossBusinessListRoute, errorWords, greetingFor, moneyCell,
  suggestionDismissKey, suggestionSentence, switchToBusiness, tileValue, usageSentence,
  type HomeAnswer, type MoneyAnswer,
} from '../../lib/businessGroup';

function readNotNow(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}

export function AllBusinessesPage() {
  const oliver = useOliverApi();
  const { activeTenantId } = useAppState();
  const navigate = useNavigate();
  const [data, setData] = useState<HomeAnswer | null>(null);
  const [error, setError] = useState<{ text: string; noGroup: boolean } | null>(null);
  const [money, setMoney] = useState<MoneyAnswer | null>(null);
  const [moneyError, setMoneyError] = useState(false);
  const [notNow, setNotNow] = useState(false);
  const get = oliver.get;

  useEffect(() => {
    if (!activeTenantId) return;
    let live = true;
    get<MoneyAnswer>('/business-group/money')
      .then((r) => { if (live) setMoney(r); })
      .catch(() => { if (live) setMoneyError(true); });
    return () => { live = false; };
  }, [get, activeTenantId]);

  const suggestion = data?.suggestion || null;
  useEffect(() => {
    if (suggestion) setNotNow(readNotNow(suggestionDismissKey(suggestion)));
  }, [suggestion]);

  function showMe() {
    if (!suggestion) return;
    const to = crossBusinessListRoute(suggestion.sister.tenant_id, suggestion.tag?.id ?? null);
    if (String(suggestion.business.tenant_id).toUpperCase() === String(activeTenantId || '').toUpperCase()) { navigate(to); return; }
    switchToBusiness(suggestion.business.tenant_id, to);
  }
  function hideSuggestion() {
    if (!suggestion) return;
    try { localStorage.setItem(suggestionDismissKey(suggestion), '1'); } catch { /* hidden for now either way */ }
    setNotNow(true);
  }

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

          {suggestion && !notNow && (() => {
            const words = suggestionSentence(suggestion);
            return (
              <div
                className="flex flex-col gap-2 rounded-xl border p-4"
                style={{ borderColor: IDA_COLORS.ultraviolet, background: '#F1E8FF' }}
                data-tour="all-businesses-ida"
              >
                <b className="text-xs" style={{ color: IDA_COLORS.ultraviolet }}>IDA</b>
                <p className="text-sm text-slate-900">{words.lead} {words.ask}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={showMe} className="rounded-lg px-3 py-1.5 text-sm font-bold text-white" style={{ background: ACTION_COLOR }}>
                    Show me
                  </button>
                  <button type="button" onClick={hideSuggestion} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-50">
                    Not now
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4" data-tour="all-businesses-money">
            <div>
              <h2 className="text-base font-bold text-slate-900">Money across your businesses</h2>
              <p className="text-sm text-slate-600">
                Read only. Each business keeps its own books, invoices and payment account; to change anything, open that business.
                {money && !money.all_shown ? ' Only the businesses you own or run are shown.' : ''}
              </p>
            </div>
            {!money && !moneyError && <p className="text-sm text-slate-500">Loading...</p>}
            {moneyError && <p className="text-sm text-slate-600">The money view couldn't be read just now.</p>}
            {money && !money.oliver.any && !money.stella.any && (
              <p className="text-sm text-slate-600">None of your businesses has OLIVER or STELLA yet.</p>
            )}
            {money && money.oliver.any && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <caption className="pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500">OLIVER this month</caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5 pr-2 font-semibold">Business</th>
                      <th className="py-1.5 pr-2 text-right font-semibold">Revenue this month</th>
                      <th className="py-1.5 text-right font-semibold">Open invoices</th>
                    </tr>
                  </thead>
                  <tbody>
                    {money.oliver.rows.map((r) => (
                      <tr key={r.tenant_id} className="border-b border-slate-100">
                        <td className="py-1.5 pr-2 text-slate-900">{r.name}</td>
                        {r.has ? (
                          <>
                            <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(r.revenue_cents)}</td>
                            <td className="py-1.5 text-right tabular-nums">{moneyCell(r.open_cents)}</td>
                          </>
                        ) : <td colSpan={2} className="py-1.5 text-right text-slate-400">No OLIVER</td>}
                      </tr>
                    ))}
                    <tr className="font-bold text-slate-900">
                      <td className="py-1.5 pr-2">Total</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(money.oliver.total.revenue_cents)}</td>
                      <td className="py-1.5 text-right tabular-nums">{moneyCell(money.oliver.total.open_cents)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
            {money && money.stella.any && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <caption className="pb-1 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500">STELLA profit and loss this month, cash basis</caption>
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-1.5 pr-2 font-semibold">Business</th>
                      <th className="py-1.5 pr-2 text-right font-semibold">Income</th>
                      <th className="py-1.5 pr-2 text-right font-semibold">Expenses</th>
                      <th className="py-1.5 text-right font-semibold">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {money.stella.rows.map((r) => (
                      <tr key={r.tenant_id} className="border-b border-slate-100">
                        <td className="py-1.5 pr-2 text-slate-900">{r.name}</td>
                        {r.has ? (
                          <>
                            <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(r.income_cents)}</td>
                            <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(r.expenses_cents)}</td>
                            <td className="py-1.5 text-right tabular-nums">{moneyCell(r.net_cents)}</td>
                          </>
                        ) : <td colSpan={3} className="py-1.5 text-right text-slate-400">No STELLA</td>}
                      </tr>
                    ))}
                    <tr className="font-bold text-slate-900">
                      <td className="py-1.5 pr-2">Total</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(money.stella.total.income_cents)}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{moneyCell(money.stella.total.expenses_cents)}</td>
                      <td className="py-1.5 text-right tabular-nums">{moneyCell(money.stella.total.net_cents)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
            {money && (money.oliver.incomplete || money.stella.incomplete) && (
              <p className="text-xs text-amber-800">Some numbers couldn't be read just now, so the total leaves them out.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default AllBusinessesPage;
