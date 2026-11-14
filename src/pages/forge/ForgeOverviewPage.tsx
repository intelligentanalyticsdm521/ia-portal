import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getDashboard, globalSearch, listWaitingAwards, type DashboardResponse, type SearchHit } from '../../lib/forgeApi';
import { Card, EmptyState, ForgeLayout, Pill, StatTile, statusTone } from './ForgeLayout';
import { ForgeExportButton } from './ForgeExportButton';
import { csvBlankIfDash, csvFilename, downloadCsv, toCsvText } from './forgeCsv';
import { FORGE_ENTITIES, money, moneyExact, shortDate } from './forgeConfig';
import { searchKindLabel, searchPlaceholder, truncatedSearchNotice, type NamesOf } from './forgeSearch';
import { describeError, useDebounced, useForgeApi } from './useForge';
import { intakeReleased, peopleRecordsEnabled, phase2Enabled, screenRoute } from './forgeSoftware';
import { useForgeLabels } from './forgeCustomize';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import { newRequestsHint } from './forgeIntakeCore';

/* The dashboard is mostly stat tiles, and a tile is a number with a link — it
   has nothing to export that the screen it links to does not hold. The two
   ROW LISTS at the foot of it are a different matter: both are real tables a
   director reads, and both are already in memory from the dashboard call, so
   each gets the same export every other list has. */
type ServiceTypeRow = DashboardResponse['servicesByType'][number];
type RecentApplicationRow = DashboardResponse['recentApplications'][number];

/* The breakdown counts services by the PROVIDER's type (provider.provider_type),
   not by the service's own type — so it is labeled that way, here and in the
   file. Counting by service type instead is a decision for the organization,
   not a label change. */
const SERVICE_TYPE_COLUMNS = [
  { label: 'Provider type', value: (r: ServiceTypeRow) => r.provider_type },
  { label: 'Services delivered', value: (r: ServiceTypeRow) => String(r.n) },
];

/* The four columns the table shows. It drops "Applied for" for width, and the
   file keeps that decision rather than quietly holding a different report —
   Funding Applications is the screen that answers the fuller question. */
const RECENT_APPLICATION_COLUMNS = [
  { label: 'Funder', value: (a: RecentApplicationRow) => a.funder_name ?? '' },
  { label: 'Applied', value: (a: RecentApplicationRow) => csvBlankIfDash(shortDate(a.applied_date)) },
  { label: 'Decision', value: (a: RecentApplicationRow) => a.decision_type ?? '' },
  { label: 'Awarded', value: (a: RecentApplicationRow) => csvBlankIfDash(moneyExact(a.amount_awarded)) },
];

export function ForgeOverviewPage() {
  const { ready, withParams } = useForgeApi();
  const { names } = useForgeLabels();
  /* "Volunteer hours this year" only while the organization has hours on. */
  const { features } = useForgeFeatures();
  const hoursOn = featureOn(features, 'volunteer_hours');
  /* "Waiting for the board" (13 Nov 2026, mockup tab 2 passed): only while
     board review is on; it opens Programs > Board review. */
  const boardOn = featureOn(features, 'board_review');
  const [waitingCount, setWaitingCount] = useState<number | null>(null);
  useEffect(() => {
    if (!ready || !boardOn) { setWaitingCount(null); return; }
    let cancelled = false;
    withParams(listWaitingAwards)
      .then((a) => { if (!cancelled) setWaitingCount(a.length); })
      .catch((e) => { if (!cancelled) setWaitingCount(null); console.error(e); });
    return () => { cancelled = true; };
  }, [ready, withParams, boardOn]);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const q = useDebounced(search);
  const [hits, setHits] = useState<SearchHit[]>([]);
  /* Which groups the search cut at its cap. Dropped on the floor before, so 25
     of 40 clients looked like all of them. */
  const [cut, setCut] = useState<string[]>([]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    setLoading(true); setError(null);
    withParams(getDashboard)
      .then((r) => { if (!cancelled) setData(r); })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the FORGE dashboard')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  useEffect(() => {
    if (!ready || q.trim().length < 2) { setHits([]); setCut([]); return; }
    let cancelled = false;
    withParams((p) => globalSearch(p, q.trim()))
      .then((r) => { if (!cancelled) { setHits(r.hits); setCut(r.truncated); } })
      .catch((err) => console.error(err));
    return () => { cancelled = true; };
  }, [ready, withParams, q]);

  const exportServiceTypes = useCallback(async () => {
    downloadCsv(
      csvFilename('services-by-provider-type'),
      toCsvText(SERVICE_TYPE_COLUMNS, data?.servicesByType ?? [], (r, col) => col.value(r))
    );
  }, [data]);

  const exportRecentApplications = useCallback(async () => {
    downloadCsv(
      csvFilename('recent-funding-applications'),
      toCsvText(RECENT_APPLICATION_COLUMNS, data?.recentApplications ?? [], (a, col) => col.value(a))
    );
  }, [data]);

  const s = data?.stats;
  const fr = data?.fundraising;
  /* The people half (Phase 3, stream V): hours given this calendar year, and
     the people flagged for review. null when the database has neither yet. */
  const pp = peopleRecordsEnabled ? data?.people ?? null : null;
  // Every tile links to the records behind the number. Built from the software
  // registry so the paths move with the routes rather than being retyped here.
  const R = (screen: string) => screenRoute('hestia', screen);
  const location = useLocation();

  return (
    <ForgeLayout
      title="Overview"
      subtitle="Case management for your organization — the people you serve, what they receive, and where the money comes from."
      error={error}
      loading={loading && !data}
      loadingLabel="Loading FORGE…"
    >
      <Card title="Find anyone">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder(names as NamesOf)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 shadow-sm"
        />
        {hits.length > 0 && (
          <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100">
            {hits.map((h) => {
              /* Every hit opens its record, in the same modal its own list
                 uses. Only clients did; a provider, funder or volunteer was
                 plain text you could find and not open. */
              const href = FORGE_ENTITIES[h.entity]?.detailRoute?.(h.id) ?? null;
              return (
                <li key={`${h.entity}-${h.id}`} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span>
                    {href ? (
                      <Link to={href} state={{ returnTo: location.pathname }} className="font-medium text-slate-900 hover:underline">{h.label}</Link>
                    ) : (
                      <span className="font-medium text-slate-900">{h.label}</span>
                    )}
                    {h.detail && <span className="ml-2 text-slate-500">{h.detail}</span>}
                  </span>
                  <Pill>{searchKindLabel(h.entity, names as NamesOf)}</Pill>
                </li>
              );
            })}
          </ul>
        )}
        {truncatedSearchNotice(cut, 25, names as NamesOf) && (
          <p className="mt-2 text-xs text-amber-700">{truncatedSearchNotice(cut, 25, names as NamesOf)}</p>
        )}
      </Card>

      {s && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Intake (Phase 3, D6): only once the organization has turned it on —
              the API sends no count until then — and it opens the New chip. */}
          {intakeReleased && data?.intake && (
            <StatTile
              label="New intake requests"
              value={data.intake.new_requests.toLocaleString()}
              hint={newRequestsHint(data.intake.new_requests)}
              tone={data.intake.new_requests > 0 ? 'warn' : 'default'}
              to={`${R('intake')}?status=new`}
            />
          )}
          {boardOn && waitingCount !== null && (
            <StatTile
              label="Waiting for the board"
              dataTour="forge-tile-board"
              value={waitingCount.toLocaleString()}
              hint={waitingCount === 1 ? 'An award waiting for approval' : 'Awards waiting for approval'}
              tone={waitingCount > 0 ? 'warn' : 'default'}
              to={R('board-review')}
            />
          )}
          {/* Each tile is named the way the organization names that record type (Phase 3, D4). */}
          <StatTile label={names('clients').plural} value={s.clients.toLocaleString()} to={R('clients')} />
          <StatTile label={`Active ${names('assistance').plural.toLowerCase()}`} value={s.active_assistance.toLocaleString()} hint={money(s.total_assistance_value) + ' awarded all time'} to={R('assistance')} />
          <StatTile label={`Active ${names('services').plural.toLowerCase()}`} value={s.active_services.toLocaleString()} hint={moneyExact(s.active_monthly_cost) + ' / month'} to={R('services')} />
          <StatTile label={names('providers').plural} value={s.providers.toLocaleString()} to={R('providers')} />
          <StatTile label={names('funders').plural} value={s.funders.toLocaleString()} to={R('funders')} />
          <StatTile label={names('volunteers').plural} value={s.volunteers.toLocaleString()} to={R('volunteers')} />
          {pp && hoursOn && (
            <StatTile
              label="Volunteer hours this year"
              value={pp.volunteer_hours_this_year.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              hint={`January 1 to December 31, ${pp.year}`}
              to={R('volunteers')}
            />
          )}
          {pp && (
            /* Opens People narrowed to exactly these rows (?needs_review=1). */
            <StatTile
              label={`${names('people').plural} to review`}
              value={pp.people_to_review.toLocaleString()}
              tone={pp.people_to_review > 0 ? 'warn' : 'default'}
              hint="Saved beside someone who may be the same person"
              to={`${R('people')}?needs_review=1`}
            />
          )}
        </div>
      )}

      {/* Fundraising sits on the same page as the program work, because the
          two halves are the same organization and a director should not have
          to know which screen holds which number. */}
      {phase2Enabled && !fr && data?.fundraisingUnavailable && (
        <Card title="Fundraising">
          <p className="text-sm text-slate-600">
            The fundraising figures could not be loaded just now. Everything else on this page is current —
            reload the page in a minute to try again.
          </p>
        </Card>
      )}
      {phase2Enabled && fr && fr.fiscal_year !== null && (
        <Card title={`Fundraising — FY${fr.fiscal_year}`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Raised this year"
              value={money(fr.raised_this_fy)}
              hint={fr.year_over_year_percent === null
                // Nothing had come in this far into last year, so a percentage
                // would be division by zero. The prior year's total is shown
                // instead rather than leaving the tile without context.
                ? `${fr.donors_this_fy} donors · FY${(fr.fiscal_year ?? 1) - 1} finished at ${money(fr.raised_last_fy)}`
                : `${fr.donors_this_fy} donors · ${fr.year_over_year_percent >= 0 ? '+' : ''}${fr.year_over_year_percent}% on the same point in FY${(fr.fiscal_year ?? 1) - 1}`}
            to={R('donations')}
              />
            <StatTile
              label="Acknowledgements due"
              value={fr.acknowledgements_outstanding.toLocaleString()}
              tone={fr.acknowledgements_outstanding > 0 ? 'warn' : 'default'}
              hint="Gifts of $250+ with no written acknowledgement"
            to={R('acknowledgements')}
              />
            <StatTile
              label="Pledges outstanding"
              value={money(fr.pledges_outstanding)}
              hint="Promised but not yet received"
            to={R('pledges')}
              />
            <StatTile
              label="Recurring donors"
              value={fr.active_recurring.toLocaleString()}
              tone={fr.failed_recurring > 0 ? 'warn' : 'default'}
              hint={fr.failed_recurring > 0
                ? `${fr.failed_recurring} failed and need attention`
                : 'all collecting normally'}
            to={R('recurring')}
              />
            <StatTile
              label="Lapsed donors"
              value={fr.lapsed_donors.toLocaleString()}
              hint="Gave before, not this year"
            to={`${R('reports')}`}
              />
            <StatTile
              label="Grants pending"
              value={fr.grants_pending.toLocaleString()}
              hint="Applied, awaiting a decision"
            to={R('applications')}
              />
            <StatTile
              label="Grant reports due"
              value={fr.grant_reports_due.toLocaleString()}
              tone={fr.grant_reports_due > 0 ? 'warn' : 'default'}
              hint="Due today or in the next 30 days, not yet sent"
            to={R('applications')}
              />
            <StatTile
              label="People served"
              value={fr.people_served_all_time.toLocaleString()}
              hint="All time"
            to={R('clients')}
              />
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="Services delivered by provider type"
          action={(
            <ForgeExportButton
              subject="the services-by-provider-type breakdown"
              disabled={!data?.servicesByType.length}
              onExport={exportServiceTypes}
              onError={setError}
            />
          )}
        >
          {!data?.servicesByType.length ? <EmptyState>No services recorded.</EmptyState> : (
            <ul className="space-y-2">
              {data.servicesByType.map((row) => {
                const max = Math.max(...data.servicesByType.map((r) => r.n));
                return (
                  <li key={row.provider_type} className="text-sm">
                    <div className="flex justify-between text-slate-700">
                      <span>{row.provider_type}</span>
                      <span className="font-medium">{row.n}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-slate-800" style={{ width: `${(row.n / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title={`Recent ${names('applications').plural.toLowerCase()}`}
          action={(
            <ForgeExportButton
              subject="the recent applications"
              disabled={!data?.recentApplications.length}
              onExport={exportRecentApplications}
              onError={setError}
            />
          )}
        >
          {!data?.recentApplications.length ? <EmptyState>No applications recorded.</EmptyState> : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {/* Four columns, not five. This table sits in a half-width
                        dashboard column — 426px at 1280 — and five could not fit
                        in it at any sensible width. "Applied for" is the one the
                        Funders screen now answers better anyway, as a success
                        rate across every application to that funder. */}
                    <th className="px-2 py-2">Funder</th>
                    <th className="px-2 py-2">Applied</th>
                    <th className="px-2 py-2">Decision</th>
                    <th className="px-2 py-2">Awarded</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentApplications.map((a) => (
                    <tr key={String(a.application_id)} className="border-b border-slate-100 last:border-0">
                      {/* Capped and truncated: this table lives in a half-width
                          dashboard column, and one long foundation name was
                          enough to push the AWARDED column past the clip edge. */}
                      <td className="px-2 py-2 text-slate-800">
                        <div className="max-w-[110px] truncate" title={a.funder_name ?? undefined}>{a.funder_name ?? '—'}</div>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-slate-700">{shortDate(a.applied_date)}</td>
                      <td className="px-2 py-2"><Pill tone={statusTone(a.decision_type)}>{a.decision_type ?? '—'}</Pill></td>
                      <td className="whitespace-nowrap px-2 py-2 text-slate-700">{moneyExact(a.amount_awarded)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </ForgeLayout>
  );
}
