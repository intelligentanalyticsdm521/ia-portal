/**
 * ForgeReportsPage — HESTIA Reports (Home > Reports), redesigned as Brandon
 * approved on 13 Nov 2026 ("reports mockup approved"; mockup
 * knowledge-base/walks/MOCKUP_HESTIA_REPORTS_2026-11-13.html). Three levels:
 *
 *   1  Overview: the organization at a glance (ForgeReportsDashboard.tsx)
 *   2  an area: Programs, Fundraising, Grants, Money & compliance, each a
 *      dashboard with its own slicers and the list of its reports; and All
 *      reports, every report in one place with a search
 *   3  a full report (this file): the report as it always was, with ALL its
 *      filters, its "In short" sentences and a small chart, the table (now
 *      also searchable and sortable) with its total line and "How this is
 *      counted", Export CSV / Excel / PDF and Email on a schedule, Back, and
 *      the area's other reports down the left
 *
 * The Board summary keeps its own printable page (ForgeBoardSummaryPage); the
 * Scheduled emails list opens from every dashboard. Where the page is lives in
 * the address (?tab=… or ?report=…&from=…), so Back and a shared link work.
 *
 * GATE D (WORK_PROCESS section 9): nothing the old page did is dropped. Its
 * full feature list, read from the old code, is the comment at the top of
 * test/forge-reports-parity.test.mjs, and that test pins each item here.
 *
 * What did not change (level 3), from the old page's own notes:
 * One runner, not twenty-one. The API describes each report and which filters
 * it accepts, so this screen renders whatever the backend offers; adding a
 * report server-side makes it appear here with no frontend change.
 * Phase 3 stream P (the program reports, scope D12-D16) also describes each
 * filter (a choice, a date, a list, a county typed in, with its default) and
 * each column (its heading and whether it is money, a date or a count), and
 * sends a total line, the sentences that say what was counted, and the one
 * sentence to show when there is nothing. The older reports are drawn from
 * the API's column descriptions instead.
 * Phase 3 stream X: the API also describes each report's COLUMNS (heading,
 * kind, a code list's labels — forgeReportFormat.ts), and makes the CSV,
 * Excel and PDF files from that same description and the same run, so the
 * table and every file read the same: "Total Awarded", "$1,234.00",
 * "Oct 10, 2026", "Awaiting decision", "Yes" — a program report's file with
 * its total line under the rows, and its sentences at the top.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  listReportCatalogue, reportFilters, runReport,
  type ReportAreaKey, type ReportCatalogue, type ReportFilterDef, type ReportResult, type ReportSummary,
} from '../../lib/forgeApi';
import { ForgeLayout, Card, Button, EmptyState, Pill } from './ForgeLayout';
import { ForgeReportDownloads } from './ForgeReportDownloads';
import { ForgeReportSchedules } from './ForgeReportSchedules';
import {
  heldDownloadsState, isNumericColumn, reportCellText, reportColumns, type ReportColumn,
} from './forgeReportFormat';
import { useForgeApi, useForgeLookups, describeError, isInformation } from './useForge';
import { ForgePlanLocked, useForgePlan } from './ForgePlanLock';
import { PLAN_LADDER, reportAreaLock, reportLock } from './forgePlan';
import { humanizeValue } from './forgeConfig';
import {
  filtersAtDefaults, initialFilters, isTotalRow, programColumns, programScheduleFiltersWords, reportCellText as programCellText,
  rightAligned, scheduleFilters, totalCells,
} from './forgeProgram';
import { programReportsEnabled, screenRoute } from './forgeSoftware';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import {
  AREA_LABEL, DEFAULT_SLICERS, REPORT_TOKENS_CSS, areaOfReport, isTabKey, miniChart, searchRows, sortRows, type Slicers,
} from './forgeReportsRules';
import {
  LockMark,
  AllReportsView, DashboardView, ReportDialog, ReportTabs, ScheduledEmailsDialog, reportButtonClass,
} from './ForgeReportsDashboard';
import { Goal, HBars, LineChart } from './ForgeReportCharts';
import { PhoneStop } from '../../components/mobile/PhoneStop';
import { useIsPhone } from '../../hooks/useBreakpoint';

/** The three columns whose values are a state, drawn as a pill rather than text. */
const PILL_COLUMNS = new Set(['lapse_status', 'pipeline_stage', 'restriction_class']);

function renderCell(col: ReportColumn, value: unknown) {
  const text = reportCellText(col, value);
  if (text === '') return <span className="text-slate-400">—</span>;
  if (PILL_COLUMNS.has(col.key)) {
    const tone = value === 'current' || value === 'received' ? 'green'
      : value === 'LYBUNT' || value === 'awaiting_decision' || value === 'awarded_not_received' ? 'amber'
        : value === 'SYBUNT' ? 'red' : 'slate';
    return <Pill tone={tone}>{text}</Pill>;
  }
  return text;
}

const FILTER_LABEL: Record<string, string> = {
  fiscalYear: 'Fiscal year', fiscalQuarter: 'Quarter', taxYear: 'Tax year',
  calendarYear: 'Year', personId: 'Donor', campaignId: 'Campaign',
  fundId: 'Fund', status: 'Status', lapseStatus: 'Lapse status',
  restriction: 'Restriction', stage: 'Stage', lineKind: 'Revenue or expense',
};
/** `countyName` -> "County name", for a filter this screen has no word for yet. */
const filterLabel = (f: string) => FILTER_LABEL[f]
  ?? f.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (c) => c.toUpperCase());

const CONTROL = 'w-44 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900';
/* A dropdown is as wide as its longest choice: "Near, at or over the limit"
   was cut to "Near, at or over the li" (found clicking, 10 Oct 2026). */
const CHOICE_CONTROL = CONTROL.replace('w-44', 'w-auto min-w-[11rem] max-w-full');

/** One program-report filter, drawn by what it is: a choice, a date, one of your lists, or words. */
function FilterControl({ def, value, onChange, lookups }: {
  def: ReportFilterDef;
  value: string;
  onChange: (v: string) => void;
  lookups: Record<string, { values: Array<{ id: number; value: string }> }>;
}) {
  if (def.type === 'choice') {
    return (
      <select className={CHOICE_CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        {(def.choices ?? []).map((c) => <option key={String(c.value)} value={String(c.value)}>{c.label}</option>)}
      </select>
    );
  }
  if (def.type === 'lookup') {
    const options = lookups[def.lookup ?? '']?.values ?? [];
    return (
      <select className={CHOICE_CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{def.emptyLabel ?? 'Any'}</option>
        {value && !options.some((o) => o.value === value) && <option value={value}>{humanizeValue(value)}</option>}
        {options.map((o) => <option key={o.id} value={o.value}>{humanizeValue(o.value)}</option>)}
      </select>
    );
  }
  if (def.type === 'text') return <TypedFilter def={def} value={value} onChange={onChange} />;
  return (
    <input className={CONTROL} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

/* Words typed in (a county) run the report once the typing stops, not on
   every key: each run replaces the table, and a table that reloads under the
   cursor letter by letter is the screen moving while it is used. */
function TypedFilter({ def, value, onChange }: { def: ReportFilterDef; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  useEffect(() => {
    if (text === value) return undefined;
    const t = setTimeout(() => onChange(text), 400);
    return () => clearTimeout(t);
  }, [text, value, onChange]);
  return (
    <input className={CONTROL} type="text" value={text} placeholder={def.emptyLabel ?? 'Any'} onChange={(e) => setText(e.target.value)} />
  );
}

/* ------------------------------------------------------------------ the page */

export function ForgeReportsPage() {
  const { ready, withParams } = useForgeApi();
  const [params, setParams] = useSearchParams();
  const [cat, setCat] = useState<ReportCatalogue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slicers, setSlicers] = useState<Slicers>({ ...DEFAULT_SLICERS });
  const [schedulesOpen, setSchedulesOpen] = useState(false);
  /* The plan ladder (17 Nov 2026): Reports is on every plan; the reports and
     the dashboard that belong to a higher plan (Fundraising) stay listed,
     with a lock, and open the "Not in your plan" card. */
  const plan = useForgePlan();
  const lockedReport = useCallback((key: string) => reportLock(key, plan) !== null, [plan]);
  const lockedTabs = useMemo(
    () => PLAN_LADDER.features.flatMap((f) => f.reportAreas ?? []).filter((a) => reportAreaLock(a, plan) !== null), [plan]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    withParams(listReportCatalogue)
      .then((r) => { if (!cancelled) setCat(r); })
      .catch((err) => { if (!cancelled) setError(describeError(err, 'the report list')); console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams]);

  const catalogue = useMemo(() => cat?.data ?? [], [cat]);
  /* The Board summary: its own page, while the program reports are on and
     (for a board member) their administrator has it ticked. */
  const boardSummaryTo = programReportsEnabled && cat?.boardSummary !== false ? screenRoute('hestia', 'board-summary') : null;
  const firstTab = (cat?.areas ?? []).find((a) => a.shown)?.key ?? 'all';
  const asked = params.get('tab');
  const tabShown = (t: string) => t === 'all' || !cat?.areas || cat.areas.find((a) => a.key === t)?.shown !== false;
  const tab = isTabKey(asked) && tabShown(asked) ? asked : (tabShown('overview') ? 'overview' : firstTab);
  const reportKey = params.get('report');

  const openTab = useCallback((t: ReportAreaKey | 'all') => setParams({ tab: t }), [setParams]);
  const openReport = useCallback((key: string) => {
    setSchedulesOpen(false);
    setParams((cur) => {
      const from = cur.get('report') ? cur.get('from') : (cur.get('tab') ?? 'overview');
      return { report: key, from: from ?? 'overview' };
    });
  }, [setParams]);
  const titleOf = useCallback((k: string) => catalogue.find((r) => r.key === k)?.title ?? null, [catalogue]);

  const reportPlanLock = reportKey ? reportLock(reportKey, plan) : null;
  if (reportKey && reportPlanLock) {
    const from = params.get('from');
    return (
      <ForgeLayout
        title={titleOf(reportKey) ?? 'Report'}
        subtitle="Reports"
        back={{ to: `${screenRoute('hestia', 'reports')}?tab=${isTabKey(from) ? from : 'all'}`, label: 'Back' }}
      >
        <ForgePlanLocked lock={reportPlanLock} compact description={catalogue.find((r) => r.key === reportKey)?.description} />
      </ForgeLayout>
    );
  }
  if (reportKey) {
    return (
      <ReportView
        reportKey={reportKey}
        catalogue={catalogue}
        catalogueLoading={loading}
        catalogueError={error}
        slicers={slicers}
        from={params.get('from')}
        onOpen={openReport}
        onTab={openTab}
        areas={cat?.areas}
        lockedReport={lockedReport}
      />
    );
  }
  const areaPlanLock = tab !== 'all' ? reportAreaLock(tab, plan) : null;

  /* The tabs sit in the header row beside Board summary and Scheduled emails,
     as in the mockup, and the dashboards carry no subtitle: at 1366x768 the
     tab row and subtitle pushed the second row of charts below the fold
     (found clicking, 13 Nov 2026). */
  const header = (
    <div className="forge-reports flex flex-wrap items-center gap-2 text-[13px]">
      <style>{REPORT_TOKENS_CSS}</style>
      <ReportTabs tab={tab} areas={cat?.areas} onTab={openTab} lockedTabs={lockedTabs} />
      {boardSummaryTo && (
        <Link to={boardSummaryTo} data-tour="forge-reports-board-summary" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
          Board summary
        </Link>
      )}
      <span data-tour="forge-reports-scheduled"><Button onClick={() => setSchedulesOpen(true)}>Scheduled emails</Button></span>
    </div>
  );
  return (
    <ForgeLayout
      title="Reports"
      subtitle={tab === 'all' ? 'Every report, one click to the full table.' : undefined}
      loading={loading}
      loadingLabel="Loading reports…"
      error={error}
      actions={header}
    >
      <div className="forge-reports text-[13px] text-[color:var(--fr-ink)]">
        <style>{REPORT_TOKENS_CSS}</style>
        {tab === 'all' ? (
          <AllReportsView catalogue={catalogue} boardSummaryTo={boardSummaryTo} areas={cat?.areas} lockedReport={lockedReport}
            onReport={openReport} onTab={openTab} onSchedules={() => setSchedulesOpen(true)} />
        ) : areaPlanLock ? (
          <ForgePlanLocked lock={areaPlanLock} compact
            description="The Fundraising dashboard and its reports: giving, donors, campaigns, funds, pledges and recurring gifts." />
        ) : (
          <DashboardView key={tab} area={tab} slicers={slicers} setSlicers={setSlicers} catalogue={catalogue}
            boardSummaryTo={boardSummaryTo} onReport={openReport} onTab={openTab} onSchedules={() => setSchedulesOpen(true)} />
        )}
        {schedulesOpen && <ScheduledEmailsDialog onClose={() => setSchedulesOpen(false)} onOpenReport={openReport} titleOf={titleOf} />}
      </div>
    </ForgeLayout>
  );
}

/* ------------------------------------------------- level 3: one full report */

function ReportView({ reportKey, catalogue, catalogueLoading, catalogueError, slicers, from, onOpen, onTab, areas, lockedReport }: {
  reportKey: string; catalogue: ReportSummary[]; catalogueLoading: boolean; catalogueError: string | null;
  slicers: Slicers; from: string | null; onOpen: (key: string) => void; onTab: (t: ReportAreaKey | 'all') => void;
  areas?: Array<{ key: ReportAreaKey; label: string; shown: boolean }>;
  /** A report the organization's plan does not have: listed with a lock (17 Nov 2026). */
  lockedReport?: (key: string) => boolean;
}) {
  const { ready, withParams } = useForgeApi();
  const { lookups } = useForgeLookups();
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const [active, setActive] = useState<string | null>(null);
  // 9 Nov 2026: a report's full table is for a tablet or computer; a phone shows the stop in its place (lib/phoneStop.ts).
  const isPhone = useIsPhone();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ReportResult | null>(null);
  /* The last report that loaded. Picking another report clears `result` at
     once (stream P: no other report's rows under this title), but the
     download buttons stay where they are, held, until the next one has
     loaded (stream X: nothing appears or vanishes under the cursor). */
  const [lastLoaded, setLastLoaded] = useState<ReportResult | null>(null);
  const [running, setRunning] = useState(false);
  /* A report that refuses (its feature is off, demographics are not for this
     role, a board member's unticked report) says why in the report's own
     card, beside the list it was picked from — not at the top of the page. */
  const [runError, setRunError] = useState<string | null>(null);
  /* D-HESTIA-OFF-FEATURE-RED-ALERT (17 Nov 2026): "this feature is turned
     off" (Volunteer hours, Committed against paid) and "not in your plan" are
     plain information, said in ordinary ink; only a real failure is a warning. */
  const [runInfo, setRunInfo] = useState(false);
  /* An older report's filters, as the API describes them once it is picked
     (GET /forge/reports/:key/filters): dropdowns of what the report holds, in
     words. They were boxes that wanted a stored code or an ID number, so
     typing "Awarded, not received" as the table shows it found nothing
     (found clicking, 10 Oct 2026). */
  const [olderDefs, setOlderDefs] = useState<Record<string, ReportFilterDef[]>>({});
  /* The table's own search and sort (redesign): on the rows the report sent. */
  const [tq, setTq] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  /* Picking a report sets its filters to that report's defaults in the same
     step, so it runs once, with the dates and choices the screen shows. A
     county picked on the dashboard carries into a report that has a County
     filter (the mockup's "filters follow you"). */
  const choose = useCallback((key: string | null, list: ReportSummary[]) => {
    setActive(key);
    const defs = list.find((r) => r.key === key)?.filterDefs;
    const start = initialFilters(defs);
    if (slicers.county && defs?.some((d) => d.key === 'county')) start.county = slicers.county;
    setFilters(start);
    /* Another report's rows never sit under this one's title, not even for
       the frame before its run starts (found clicking, 10 Oct 2026). */
    setResult(null);
    setRunError(null);
    setRunInfo(false);
    setTq('');
    setSort(null);
  }, [slicers.county]);

  /* The report in the address is the one shown: opened from a dashboard, a
     link, or Back in the browser. */
  useEffect(() => {
    if (catalogueLoading) return;
    if (reportKey !== active) choose(reportKey, catalogue);
  }, [reportKey, active, catalogue, catalogueLoading, choose]);

  /* A report picked far down the list opened out of sight, at the top of the
     page, and the column beside the list stayed blank (found clicking, 10 Oct
     2026). Picking one now brings its card into view when it is above the
     screen; the first report on arrival is left where it is. */
  const reportTop = useRef<HTMLDivElement | null>(null);
  const reveal = useCallback(() => {
    requestAnimationFrame(() => {
      const el = reportTop.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    if (!ready || !active) return;
    let cancelled = false;
    setRunning(true);
    setRunError(null);
    withParams((p) => runReport(p, active, filters))
      .then((r) => { if (!cancelled) { setResult(r); setLastLoaded(r); } })
      .catch((err) => { if (!cancelled) { setRunError(describeError(err, 'this report')); setRunInfo(isInformation(err)); setResult(null); } console.error(err); })
      .finally(() => { if (!cancelled) setRunning(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, active, filters]);

  /* A program report (stream P) is drawn from its own column kinds, with its
     total line; every other report from the API's column descriptions. */
  const program = programColumns(result);
  const columns = useMemo(() => (result ? reportColumns(result) : []), [result]);

  const activeReport = catalogue.find((r) => r.key === active);
  const area = activeReport ? areaOfReport(activeReport) : 'programs';
  const areaReports = catalogue.filter((r) => areaOfReport(r) === area);
  /* Until an older report's filters arrive, each is a dropdown holding only
     "Any", in its place: nothing moves when the choices fill in. */
  const waitingDefs = useMemo<ReportFilterDef[]>(() => (activeReport?.filters ?? []).map((f) => ({
    key: f, label: filterLabel(f), type: 'choice', choices: [{ value: '', label: 'Any' }], default: null,
  })), [activeReport]);
  const defs = activeReport?.filterDefs ?? (active ? olderDefs[active] ?? waitingDefs : undefined);

  useEffect(() => {
    if (!ready || !activeReport || activeReport.filterDefs || !activeReport.filters.length) return;
    if (olderDefs[activeReport.key]) return;
    const key = activeReport.key;
    let cancelled = false;
    withParams((p) => reportFilters(p, key))
      .then((d) => { if (!cancelled) setOlderDefs((cur) => ({ ...cur, [key]: d })); })
      .catch((err) => {
        /* Choices that could not be read leave boxes to type in, as before. */
        if (!cancelled) {
          setOlderDefs((cur) => ({
            ...cur,
            [key]: activeReport.filters.map((f) => ({ key: f, label: filterLabel(f), type: 'text', emptyLabel: 'Any', default: null })),
          }));
        }
        console.error(err);
      });
    return () => { cancelled = true; };
  }, [ready, withParams, activeReport, olderDefs]);
  const totals = result ? totalCells(result) : null;
  /* The files are made by the API from the same run, with the report's own
     checks; the buttons are held while a report runs, while the one shown is
     another report's, when it refused, or when it has no rows. */
  const downloads = heldDownloadsState({ result, lastLoaded, active, running });
  /* A scheduled email of a program report keeps only the filters moved off
     their defaults, which are worked out again on every send (merged at
     integration: stream E's schedules, stream P's filters). */
  const kept = useMemo(() => scheduleFilters(defs, filters), [defs, filters]);
  const describeKept = useMemo(
    () => (defs?.length ? (f: Record<string, string>, names?: Record<string, string>) => programScheduleFiltersWords(defs, f, names) : undefined), [defs]);

  /* The words a cell shows, for the search, the small chart and the sort. */
  const cellWords = useCallback((key: string, v: unknown) => {
    if (program) {
      const c = program.find((x) => x.key === key);
      return c ? programCellText(c.kind, v) : String(v ?? '');
    }
    const c = columns.find((x) => x.key === key);
    return c ? reportCellText(c, v) : String(v ?? '');
  }, [program, columns]);
  const kindOf = useCallback((key: string) => (program ? program.find((x) => x.key === key)?.kind : columns.find((x) => x.key === key)?.type), [program, columns]);
  const keys = program ? program.map((c) => c.key) : columns.map((c) => c.key);
  const rows = useMemo(() => {
    const data = (result?.data ?? []) as Array<Record<string, unknown>>;
    const found = searchRows(data, tq, (r) => keys.map((k) => cellWords(k, r[k])).join(' '));
    return sortRows(found, sort?.key ?? null, sort?.dir ?? 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, tq, sort, cellWords]);
  const mini = useMemo(() => (result && active ? miniChart(active, result.data as Array<Record<string, unknown>>, cellWords, kindOf, result.chartCounts) : null), [result, active, cellWords, kindOf]);
  const inShort = result ? (program ? result.summary ?? [] : result.notes ?? []) : [];
  const sortBy = (key: string) => setSort((s) => (s && s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: -1 }));
  const arrow = (key: string) => (sort?.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : '');
  const scheduleOn = featuresLoaded && featureOn(features, 'report_email');
  const back = from && isTabKey(from) ? from : area;

  return (
    <ForgeLayout
      title={activeReport?.title ?? (catalogueLoading ? 'Reports' : 'Report')}
      subtitle={`Reports › ${AREA_LABEL[area]}${activeReport ? ` › ${activeReport.title}` : ''}`}
      back={{ to: `${screenRoute('hestia', 'reports')}?tab=${back}`, label: 'Back' }}
      loading={catalogueLoading}
      loadingLabel="Loading reports…"
      error={catalogueError}
      actions={activeReport ? (
        <>
          {downloads.report && downloads.show && (
            <ForgeReportDownloads
              reportKey={downloads.report.key}
              filters={filters}
              subject="this report"
              disabled={downloads.disabled}
            />
          )}
          {scheduleOn && <Button variant="primary" onClick={() => setScheduleOpen(true)} dataTour="forge-report-schedule">Email on a schedule</Button>}
        </>
      ) : undefined}
    >
      <div className="forge-reports">
        <style>{REPORT_TOKENS_CSS}</style>
        {!activeReport && !catalogueLoading && (
          <Card><EmptyState>That report isn&rsquo;t available to you. Pick one from the list.</EmptyState></Card>
        )}
        <div className="grid gap-4 lg:grid-cols-[13rem,1fr]">
          {/* On a wide screen the list stays put, with its own scroll: picking a
              report never moves the list under the pointer (10 Oct 2026). */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto">
            <Card title={AREA_LABEL[area]}>
              <ul className="-mx-2 space-y-0.5">
                {areaReports.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      onClick={() => { choose(r.key, catalogue); reveal(); onOpen(r.key); }}
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-sm transition ${
                        active === r.key
                          ? 'bg-[#1A3A2E] font-medium text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {r.title}{lockedReport?.(r.key) ? <LockMark /> : null}
                    </button>
                  </li>
                ))}
              </ul>
              <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Other areas</h4>
              <ul className="-mx-2 mt-1 space-y-0.5">
                {(['programs', 'fundraising', 'grants', 'money'] as const)
                  .filter((a) => a !== area && (!areas || areas.find((x) => x.key === a)?.shown !== false))
                  .map((a) => (
                    <li key={a}>
                      <button type="button" onClick={() => onTab(a)} className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100">
                        {AREA_LABEL[a]} dashboard
                      </button>
                    </li>
                  ))}
                <li>
                  <button type="button" onClick={() => onTab('all')} className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100">All reports</button>
                </li>
              </ul>
            </Card>
          </div>

          {/* min-w-0: a grid column will not shrink below its content without it,
              so a wide report pushed the whole page sideways at 1280px instead of
              scrolling inside its own card (found clicking, 10 Oct 2026). */}
          <div ref={reportTop} className="min-w-0 scroll-mt-20 space-y-4">
            {activeReport && (
              <Card>
                <p className="text-sm text-slate-600"><b className="font-semibold text-slate-900">What is this:</b> {activeReport.description}</p>

                {defs && defs.length > 0 ? (
                  <div className="mt-4 flex flex-wrap items-end gap-3" data-tour="forge-report-filters">
                    {defs.map((d) => (
                      <label key={d.key} className="text-xs font-medium text-slate-600">
                        <span className="mb-1 block">{d.label}</span>
                        <FilterControl
                          def={d}
                          value={filters[d.key] ?? ''}
                          lookups={lookups}
                          onChange={(v) => setFilters((cur) => ({ ...cur, [d.key]: v }))}
                        />
                      </label>
                    ))}
                    {!filtersAtDefaults(defs, filters) && (
                      <Button onClick={() => setFilters(initialFilters(defs))}>Back to the defaults</Button>
                    )}
                  </div>
                ) : null}
              </Card>
            )}

            {/* In short: the report's own sentences, and a small chart of the rows below. */}
            {activeReport && result && !running && !runError && result.data.length > 0 && (inShort.length > 0 || mini) && (
              <section className="iadm-card">
                <div className="iadm-card-body flex flex-col gap-4 md:h-[150px] md:flex-row">
                  <div className="overflow-auto text-sm text-slate-700 md:w-72 md:shrink-0">
                    <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">In short</h3>
                    {inShort.length ? inShort.map((s) => <p key={s} className="mb-1">{s}</p>)
                      : <p>{result.rowCount.toLocaleString()} row{result.rowCount === 1 ? '' : 's'} with the filters above.</p>}
                  </div>
                  {mini && (
                    <div className="flex min-h-[120px] min-w-0 flex-1 flex-col">
                      <div className="mb-1 text-xs text-[color:var(--fr-mut)]">{mini.title}</div>
                      {mini.kind === 'line' ? (
                        <LineChart labels={mini.labels} format={mini.money ? 'money' : 'count'}
                          series={mini.series.map((s, i) => ({ name: s.name, tone: i ? 'd1' : 'd2', values: s.values }))} />
                      ) : mini.kind === 'goal' ? <Goal items={mini.items} />
                        : <HBars items={mini.items} format={mini.money ? 'money' : 'count'} keepOrder={mini.keepOrder} labelWidth={190} />}
                    </div>
                  )}
                </div>
              </section>
            )}

            <Card
              /* A count only when there are rows: an empty report says so once, below. */
              /* Not while the next run is going: the count and time of the
                 report before it read as this one's (found clicking, 10 Oct 2026). */
              title={!running && result && result.rowCount > 0 ? `${result.rowCount.toLocaleString()} row${result.rowCount === 1 ? '' : 's'}` : undefined}
              action={!running && result ? (
                <span className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    Generated {new Date(result.generatedAt).toLocaleString()}. Click a column to sort.
                  </span>
                  {result.data.length > 0 && (
                    <input value={tq} onChange={(e) => setTq(e.target.value)} placeholder="Search this table" aria-label="Search this table"
                      className="h-7 w-48 rounded-lg border border-slate-200 bg-white px-2 text-sm" />
                  )}
                </span>
              ) : undefined}
            >
              {result?.truncated && (
                // Said out loud: a silently truncated report reads as complete.
                <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  This report hit the row limit and is showing a partial result. Narrow it with a filter.
                </div>
              )}
              {/* Picking a report clears the last one's rows before its run
                  starts; that frame said "No rows for this report yet." for a
                  report that had not run (found clicking, 10 Oct 2026). */}
              {running || (active && !result && !runError) ? (
                <div className="py-8 text-center text-sm text-slate-500">Running…</div>
              ) : runError ? (
                <div data-report-notice={runInfo ? 'information' : 'refused'}
                  className={runInfo
                    ? 'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700'
                    : 'rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800'}>{runError}</div>
              ) : !result || result.data.length === 0 ? (
                <EmptyState>{result?.emptyMessage ?? 'No rows for this report yet.'}</EmptyState>
              ) : isPhone ? (
                <PhoneStop variant="inline" title={activeReport?.title || 'Report'} noun="report" />
              ) : (
                <>
                  {tq && rows.length === 0 && <p className="mb-2 text-sm text-slate-600">No row has &ldquo;{tq}&rdquo; in it.</p>}
                  <div className="-mx-5 max-h-[65vh] overflow-x-auto overflow-y-auto px-5" data-tour="forge-report-table">
                    <table className="min-w-full text-sm">
                      <thead className="sticky top-0 bg-white">
                        <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                          {program ? program.map((c) => (
                            <th key={c.key} className={`whitespace-nowrap py-2 pr-4 font-semibold ${rightAligned(c.kind) ? 'text-right' : ''}`}>
                              <button type="button" onClick={() => sortBy(c.key)} className="uppercase hover:text-[#1B7F58]">{c.label}{arrow(c.key)}</button>
                            </th>
                          )) : columns.map((c) => (
                            <th
                              key={c.key}
                              className={`whitespace-nowrap py-2 pr-4 font-semibold ${isNumericColumn(c) ? 'text-right' : ''}`}
                            >
                              <button type="button" onClick={() => sortBy(c.key)} className="uppercase hover:text-[#1B7F58]">{c.label}{arrow(c.key)}</button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((row, i) => (
                          <tr key={i} className={`hover:bg-slate-50 ${program && isTotalRow(row) ? 'font-semibold' : ''}`}>
                            {program ? program.map((c) => (
                              <td key={c.key} className={`whitespace-nowrap py-2 pr-4 text-slate-700 ${rightAligned(c.kind) ? 'text-right tabular-nums' : ''}`}>
                                {programCellText(c.kind, row[c.key]) || <span className="text-slate-400">—</span>}
                              </td>
                            )) : columns.map((c) => (
                              <td
                                key={c.key}
                                className={`whitespace-nowrap py-2 pr-4 text-slate-700 ${
                                  isNumericColumn(c) ? 'text-right tabular-nums' : ''
                                }`}
                              >
                                {renderCell(c, (row as Record<string, unknown>)[c.key])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                      {/* The total line counts every row the report sent: shown
                          while the table is not narrowed by a search. */}
                      {program && totals && !tq && (
                        <tfoot>
                          <tr className="border-t-2 border-slate-300 font-semibold text-slate-900">
                            {program.map((c, i) => (
                              <td key={c.key} className={`whitespace-nowrap py-2 pr-4 ${rightAligned(c.kind) ? 'text-right tabular-nums' : ''}`}>
                                {totals[i]}
                              </td>
                            ))}
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                  {program && totals && tq && <p className="mt-2 text-xs text-slate-500">The total line counts every row; it comes back when the search is cleared.</p>}
                </>
              )}
              {/* What was counted, and what was not: the status basis of every money total among it. */}
              {!running && !runError && result?.basis && result.basis.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">How this is counted</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                    {result.basis.map((b) => <li key={b}>{b}</li>)}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Email this report on a schedule (Phase 3, D19): only while the
            organization has scheduled report emails on. The same panel as
            before (its list, Run now, Change, Stop), opened from the header. */}
        {scheduleOpen && activeReport && (
          <ReportDialog wide onClose={() => setScheduleOpen(false)} label={`Email ${activeReport.title} on a schedule`}>
            <h2 className="mb-3 text-[17px] font-semibold">Email &ldquo;{activeReport.title}&rdquo; on a schedule</h2>
            <ForgeReportSchedules
              reportKey={activeReport.key}
              reportTitle={activeReport.title}
              filters={kept}
              filterLabel={filterLabel}
              describeFilters={describeKept}
            />
            <div className="mt-4 flex justify-end">
              <button type="button" className={reportButtonClass.plain} onClick={() => setScheduleOpen(false)}>Close</button>
            </div>
          </ReportDialog>
        )}
      </div>
    </ForgeLayout>
  );
}
