/**
 * ForgeReportsDashboard — levels 1 and 2 of the HESTIA Reports redesign
 * (approved by Brandon 13 Nov 2026; mockup knowledge-base/walks/
 * MOCKUP_HESTIA_REPORTS_2026-11-13.html): the Overview and the four area
 * dashboards (Programs, Fundraising, Grants, Money & compliance), and All
 * reports.
 *
 * His Insights rules, kept: one screen, no page scroll at the dashboard level
 * (the dashboard is sized to the window and its cards scroll inside); a KPI
 * band with sparklines and the change against the period compared with;
 * three to six real visuals, each saying "What is this"; the "Doing well" and
 * "Focus on" items, each opening What this means / Why it matters / What to
 * do and the report behind it; the detail only in the full report.
 *
 * Every figure comes from forge-api (GET /forge/reports/dashboard), which
 * reads the same tables as the reports and applies the same feature switches,
 * roles and sensitive-field rule: a feature that is off says so in words in
 * place of its figure. Slicers: Period, Compare to, and the area's own
 * (County, Program, Fund; Fiscal year on Money & compliance). Clicking a bar
 * filters the whole page to it; the chip's Clear takes it off.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  getReportDashboard, listReportSchedules,
  type DashInsight, type DashKpi, type DashVisual, type ReportAreaKey, type ReportDashboard, type ReportSchedule, type ReportSummary,
} from '../../lib/forgeApi';
import { describeError, isInformation, useForgeApi } from './useForge';
import { Lock } from 'lucide-react';
import { featureOn, useForgeFeatures } from './forgeFeatures';
import { PlanLockNote, useForgePlan } from './ForgePlanLock';
import { switchLock } from './forgePlan';
import { FEATURE_OFF_WORDS } from './forgeFeatureWords';
import { recipientsWords } from './forgeEmail';
import {
  AREA_LABEL, COMPARE_CHOICES, DEFAULT_SLICERS, PERIOD_CHOICES, REPORT_TABS, areaOfReport, formatValue, kpiChange, sliceBy,
  type Slicers,
} from './forgeReportsRules';
import { Columns, Donut, Funnel, Goal, HBars, LineChart, MiniList, Pairs, Spark, Timeline } from './ForgeReportCharts';

/* ------------------------------------------------------------ small parts */

/** A dialog over the page: Escape or the shade closes it. */
export function ReportDialog({ onClose, children, wide = false, label }: { onClose: () => void; children: ReactNode; wide?: boolean; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(8,16,20,0.45)] p-4" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
        className={`forge-reports max-h-[calc(100vh-32px)] w-full overflow-auto rounded-xl bg-[color:var(--fr-card)] p-5 text-[color:var(--fr-ink)] shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        {children}
      </div>
    </div>
  );
}

const BTN = 'inline-flex h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg border border-[color:var(--fr-line)] bg-[color:var(--fr-card)] px-3 text-[12.5px] font-medium text-[color:var(--fr-ink)] hover:border-[color:var(--fr-acc)] hover:text-[color:var(--fr-accT)]';
const BTN_P = 'inline-flex h-[30px] shrink-0 items-center whitespace-nowrap rounded-lg bg-[color:var(--fr-anchor)] px-3 text-[12.5px] font-medium text-white hover:brightness-110';
export const reportButtonClass = { plain: BTN, primary: BTN_P };

/** The small lock beside a tab or a report the organization's plan does not have (the menu's lock). */
export function LockMark() {
  return <Lock size={11} aria-label="Not in your plan" className="ml-1 inline-block align-[-1px] opacity-70" data-report-lock />;
}

export function ReportTabs({ tab, areas, onTab, lockedTabs }: {
  tab: string; areas?: Array<{ key: ReportAreaKey; shown: boolean }>; onTab: (t: ReportAreaKey | 'all') => void;
  /** Areas the organization's plan does not have: the tab stays, with a lock (17 Nov 2026). */
  lockedTabs?: string[];
}) {
  const shown = REPORT_TABS.filter((t) => t.key === 'all' || !areas || areas.find((a) => a.key === t.key)?.shown !== false);
  return (
    <div role="tablist" aria-label="Reports areas" data-tour="forge-reports-tabs" className="flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-[9px] border border-[color:var(--fr-line)] bg-[color:var(--fr-card)] p-[3px]">
      {shown.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => onTab(t.key)} data-tour={`forge-reports-tab-${t.key}`}
          className={`whitespace-nowrap rounded-md px-3 py-[5px] text-[13px] font-medium ${tab === t.key
            ? 'bg-[color:var(--fr-anchor)] text-white' : 'text-[color:var(--fr-slate)] hover:text-[color:var(--fr-ink)]'}`}>
          {t.label}{lockedTabs?.includes(t.key) ? <LockMark /> : null}
        </button>
      ))}
    </div>
  );
}

const WIDE = '(min-width: 1024px)';
const wideNow = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(WIDE).matches : true);

/**
 * Size a block to the rest of the window, so the dashboard is one screen and
 * only its cards scroll. On a phone or narrow window the cards stack instead,
 * and the page scrolls (the mockup's phone view).
 */
/* The least the dashboard is ever squeezed to. Was 620, which is taller than
   what is left under the header at 1366x768 (found clicking, 13 Nov 2026: the
   second row of charts ran below the fold). */
export const FIT_MIN_HEIGHT = 380;

function useFitHeight(min = FIT_MIN_HEIGHT) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [h, setH] = useState<number | null>(null);
  const [wide, setWide] = useState(wideNow);
  useEffect(() => {
    const fit = () => {
      const el = ref.current;
      setWide(wideNow());
      if (!el || !wideNow()) { setH(null); return; }
      const top = el.getBoundingClientRect().top + window.scrollY;
      setH(Math.max(min, window.innerHeight - top - 16));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [min]);
  return { ref, height: h, wide };
}

function Sel({ label, value, choices, onChange }: {
  label: string; value: string; choices: Array<{ value: string; label: string }>; onChange: (v: string) => void;
}) {
  return (
    <label className="flex shrink-0 items-center gap-1.5">
      <span className="whitespace-nowrap text-[10.5px] font-semibold uppercase tracking-wide text-[color:var(--fr-mut)]">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-7 max-w-[230px] rounded-md border border-[color:var(--fr-line)] bg-[color:var(--fr-card)] px-1.5 text-[12.5px] text-[color:var(--fr-ink)]">
        {choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
    </label>
  );
}

function KpiTile({ k, hero, compareLabel, onOpen }: { k: DashKpi; hero: boolean; compareLabel: string; onOpen?: () => void }) {
  const ch = kpiChange(k, compareLabel);
  const tone = ch.tone === 'good' ? (hero ? 'text-white' : 'text-[color:var(--fr-up)]')
    : ch.tone === 'bad' ? (hero ? 'text-white' : 'text-[color:var(--fr-down)]') : '';
  return (
    <button type="button" onClick={onOpen} disabled={!onOpen}
      title={`${k.tip ?? k.label}${k.off ? `\n${k.off}` : ''}${onOpen ? '\nClick to open the report' : ''}`}
      className={`grid h-[72px] min-w-0 grid-cols-[minmax(0,1fr)_66px] grid-rows-[15px_1fr_15px] gap-x-1.5 rounded-[10px] border px-[11px] pb-[7px] pt-2 text-left ${hero
        ? 'border-[color:var(--fr-anchor)] bg-[color:var(--fr-anchor)] text-white'
        : 'border-[color:var(--fr-line)] bg-[color:var(--fr-card)] text-[color:var(--fr-ink)] hover:border-[color:var(--fr-acc)]'}`}>
      <span className={`col-span-2 truncate text-[11.5px] ${hero ? 'text-white/80' : 'text-[color:var(--fr-slate)]'}`}>{k.label}</span>
      <span className="self-center whitespace-nowrap text-[21px] font-semibold leading-[26px] tracking-tight">
        {k.off ? <span className={`text-[13px] font-medium ${hero ? 'text-white/80' : 'text-[color:var(--fr-mut)]'}`}>Turned off</span> : formatValue(k.value, k.format)}
      </span>
      <span className="row-start-2 col-start-2 self-center">{!k.off && k.spark && <Spark values={k.spark} light={hero} />}</span>
      <span className={`col-span-2 truncate text-[11px] ${hero ? 'text-white/80' : 'text-[color:var(--fr-mut)]'}`}>
        <b className={`font-semibold ${tone}`}>{ch.text}</b>
      </span>
    </button>
  );
}

function VisualBody({ v, slicers, onSlice }: { v: DashVisual; slicers: Slicers; onSlice: (which: 'county' | 'program' | 'fund', value: string) => void }) {
  if (v.off) return <p className="mt-2 text-[12.5px] text-[color:var(--fr-slate)]">{v.off}</p>;
  if (v.empty) return <p className="mt-2 text-[12.5px] text-[color:var(--fr-slate)]">{v.empty}</p>;
  const d = v.data ?? {};
  switch (v.kind) {
    case 'line': return <LineChart labels={d.labels} long={d.long} series={d.series} format={v.format} shadeFrom={d.shadeFrom} />;
    case 'bars': return (
      <HBars items={d.items} format={v.format} keepOrder={Boolean(d.keepOrder)}
        selected={v.slicer ? slicers[v.slicer] || undefined : undefined}
        onPick={v.slicer ? (s) => onSlice(v.slicer!, s) : undefined} />
    );
    case 'columns': return <Columns labels={d.labels} series={d.series} format={v.format} shadeFrom={d.shadeFrom} />;
    case 'donut': return <Donut parts={d.parts} format={v.format} />;
    case 'funnel': return <Funnel stages={d.stages} format={v.format} />;
    case 'goal': return <Goal items={d.items} />;
    case 'pairs': return <Pairs items={d.items} names={v.legend ?? ['Awarded', 'Received']} />;
    case 'timeline': return <Timeline today={d.today} items={d.items} />;
    case 'list': return <MiniList items={d.items} />;
    default: return null;
  }
}

const LEGEND_TONES = ['var(--fr-d2)', 'var(--fr-d1)', 'var(--fr-cmp)'];

function VisualCard({ v, style, slicers, onSlice, onReport, onArea }: {
  v: DashVisual; style: CSSProperties; slicers: Slicers;
  onSlice: (which: 'county' | 'program' | 'fund', value: string) => void; onReport: (k: string) => void; onArea: (a: ReportAreaKey) => void;
}) {
  const legend = v.kind === 'line' || (v.kind === 'columns' && (v.data?.series?.length ?? 0) > 1)
    ? (v.data?.series ?? []).map((s: { name: string; tone?: string; dashed?: boolean }) => ({ name: s.name, color: s.tone === 'cmp' ? 'var(--fr-cmp)' : s.tone === 'd2' ? 'var(--fr-d2)' : 'var(--fr-d1)' }))
    : v.kind === 'pairs' ? (v.legend ?? []).map((n, i) => ({ name: n, color: LEGEND_TONES[i] })) : [];
  return (
    <section className="fr-card flex min-h-0 min-w-0 flex-col px-[11px] pb-[7px] pt-[9px]" style={style}>
      <div className="flex shrink-0 items-baseline gap-2">
        <h3 className="min-w-0 flex-1 truncate text-[13px] font-semibold">
          {v.title}
          {v.sensitive && <span className="ml-1.5 text-[10.5px] font-normal text-[color:var(--fr-mut)]" title="Only people who may see sensitive fields see this chart, as with the Demographics report.">sensitive</span>}
        </h3>
        {v.report && <button type="button" onClick={() => onReport(v.report!)} className="whitespace-nowrap text-[11.5px] font-medium text-[color:var(--fr-accT)] hover:underline">Full report &rsaquo;</button>}
        {!v.report && v.area && <button type="button" onClick={() => onArea(v.area!)} className="whitespace-nowrap text-[11.5px] font-medium text-[color:var(--fr-accT)] hover:underline">Details &rsaquo;</button>}
      </div>
      <div className="mt-px shrink-0 truncate text-[11px] text-[color:var(--fr-mut)]" title={v.what}>
        <b className="font-semibold text-[color:var(--fr-slate)]">What is this:</b> {v.what}
      </div>
      {legend.length > 0 && (
        <div className="mt-0.5 flex shrink-0 flex-wrap gap-2.5 text-[11px] text-[color:var(--fr-slate)]">
          {legend.map((l: { name: string; color: string }) => (
            <span key={l.name}><i className="mr-1 inline-block h-[3px] w-2.5 rounded align-middle" style={{ background: l.color }} />{l.name}</span>
          ))}
        </div>
      )}
      <div className="mt-1 flex min-h-0 flex-1 flex-col"><VisualBody v={v} slicers={slicers} onSlice={onSlice} /></div>
    </section>
  );
}

/** What this means / Why it matters / What to do, and the report behind it. */
export function InsightDialog({ item, kind, reportTitle, onClose, onOpen }: {
  item: DashInsight; kind: 'well' | 'focus'; reportTitle: string; onClose: () => void; onOpen: () => void;
}) {
  return (
    <ReportDialog onClose={onClose} label={item.short}>
      <div className={`text-[11px] font-semibold uppercase tracking-wider ${kind === 'well' ? 'text-[color:var(--fr-up)]' : 'text-[color:var(--fr-amb)]'}`}>
        {kind === 'well' ? 'Doing well' : 'Focus on'}
      </div>
      <h2 className="mb-1 text-[17px] font-semibold">{item.short}</h2>
      <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--fr-mut)]">What this means</div>
      <p className="text-sm">{item.what}</p>
      <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--fr-mut)]">Why it matters</div>
      <p className="text-sm">{item.why}</p>
      <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--fr-mut)]">What to do</div>
      <ol className="list-decimal space-y-1 pl-5 text-sm">{item.todo.map((t) => <li key={t}>{t}</li>)}</ol>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className={BTN} onClick={onClose}>Close</button>
        <button type="button" className={BTN_P} onClick={onOpen}>Open {reportTitle}</button>
      </div>
    </ReportDialog>
  );
}

/** Every report set to email itself: who gets it, how often, the next send. Changing one is on its report. */
export function ScheduledEmailsDialog({ onClose, onOpenReport, titleOf }: {
  onClose: () => void; onOpenReport: (key: string) => void; titleOf: (key: string) => string | null;
}) {
  const { ready, withParams } = useForgeApi();
  const [list, setList] = useState<ReportSchedule[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  /* D-HESTIA-OFF-FEATURE-RED-ALERT (17 Nov 2026): with Scheduled report emails
     switched off, or on a plan without them, this dialog asked the API anyway
     and showed its answer as a red error. Off and "not in your plan" are plain
     information: said in ordinary ink, and nothing is asked of the API. */
  const [info, setInfo] = useState<string | null>(null);
  const plan = useForgePlan();
  const planLock = switchLock('report_email', plan);
  const { features, loaded: featuresLoaded } = useForgeFeatures();
  const off = featuresLoaded && !featureOn(features, 'report_email');
  useEffect(() => {
    if (!ready || planLock || !featuresLoaded || off) return undefined;
    let cancelled = false;
    withParams((p) => listReportSchedules(p))
      .then((s) => { if (!cancelled) setList(s); })
      .catch((err) => {
        if (!cancelled) {
          if (isInformation(err)) setInfo(describeError(err, 'the scheduled emails'));
          else setError(describeError(err, 'the scheduled emails'));
        }
        console.error(err);
      });
    return () => { cancelled = true; };
  }, [ready, withParams, planLock, featuresLoaded, off]);
  return (
    <ReportDialog onClose={onClose} wide label="Scheduled emails">
      <h2 className="mb-1 text-[17px] font-semibold">Scheduled emails</h2>
      <p className="text-[13px] text-[color:var(--fr-slate)]">
        Every report set to email itself. Open a report to add, change, run or stop one. Sent only to people in your
        organization; each person gets only what their own role lets them see.
      </p>
      {planLock ? <p className="mt-3" data-scheduled-emails="locked"><PlanLockNote lock={planLock} /></p>
        : off || info ? <p className="mt-3 text-sm text-[color:var(--fr-slate)]" data-scheduled-emails="off">{info ?? FEATURE_OFF_WORDS.report_email}</p>
        : error ? <p role="alert" className="mt-3 text-sm text-[color:var(--fr-down)]">{error}</p>
        : !list ? <p className="mt-3 text-sm text-[color:var(--fr-mut)]">Loading the scheduled emails…</p>
          : list.length === 0 ? <p className="mt-3 text-sm text-[color:var(--fr-slate)]">No report is emailed on a schedule yet. Open a report and press Email on a schedule.</p>
            : (
              <table className="mt-3 w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[color:var(--fr-line)] text-left text-[10.5px] uppercase tracking-wide text-[color:var(--fr-mut)]">
                    <th className="py-1.5 pr-3">Report</th><th className="py-1.5 pr-3">To</th><th className="py-1.5 pr-3">How often</th><th className="py-1.5">Next send</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.report_schedule_id} className="border-b border-[color:var(--fr-grid)] align-top">
                      <td className="py-1.5 pr-3">
                        <button type="button" className="text-left text-[color:var(--fr-accT)] hover:underline" onClick={() => onOpenReport(s.report_key)}>
                          {s.report_title ?? titleOf(s.report_key) ?? s.report_key}
                        </button>
                      </td>
                      <td className="py-1.5 pr-3">{recipientsWords(s.recipients)}</td>
                      <td className="py-1.5 pr-3">{s.when_words}</td>
                      <td className="py-1.5">{s.next_run_words ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
      <div className="mt-4 flex justify-end"><button type="button" className={BTN} onClick={onClose}>Close</button></div>
    </ReportDialog>
  );
}

/* --------------------------------------------------------- the dashboard */

/* Where each visual sits on the 12-column grid, in the mockup's order: the
   first row 5 + 4 columns, the second 3 + 3 + 3, with the Doing well / Focus
   list (Overview) or the area's report list (an area) down the right. */
const SPANS = ['1 / span 5', '6 / span 4', '1 / span 3', '4 / span 3', '7 / span 3'];
const ROWS = ['1', '1', '2', '2', '2'];

export function DashboardView({ area, slicers, setSlicers, catalogue, boardSummaryTo, onReport, onTab, onSchedules }: {
  area: ReportAreaKey; slicers: Slicers; setSlicers: (s: Slicers) => void; catalogue: ReportSummary[];
  boardSummaryTo: string | null; onReport: (key: string) => void; onTab: (t: ReportAreaKey | 'all') => void; onSchedules: () => void;
}) {
  const { ready, withParams } = useForgeApi();
  const [dash, setDash] = useState<ReportDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<{ item: DashInsight; kind: 'well' | 'focus' } | null>(null);
  const { ref, height, wide } = useFitHeight();

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    withParams((p) => getReportDashboard(p, {
      area, period: slicers.period, compare: slicers.compare,
      county: area === 'overview' || area === 'programs' ? slicers.county : undefined,
      program: area === 'programs' ? slicers.program : undefined,
      fund: area === 'fundraising' ? slicers.fund : undefined,
      fy: area === 'money' ? slicers.fy : undefined,
    }))
      .then((d) => { if (!cancelled) setDash(d); })
      .catch((err) => { if (!cancelled) { setError(describeError(err, 'this dashboard')); setDash(null); } console.error(err); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ready, withParams, area, slicers]);

  const onSlice = useCallback((which: 'county' | 'program' | 'fund', value: string) => setSlicers(sliceBy(slicers, which, value)), [slicers, setSlicers]);
  const titleOf = useCallback((k: string) => catalogue.find((r) => r.key === k)?.title ?? null, [catalogue]);
  /* A KPI or item whose report this person is not listed (a board member's
     unticked report) does not open one. */
  const canOpen = useCallback((k: string | null) => Boolean(k && catalogue.some((r) => r.key === k)), [catalogue]);

  const areaReports = useMemo(() => catalogue.filter((r) => areaOfReport(r) === area), [catalogue, area]);
  const d = dash;
  const chips = d ? (['county', 'program', 'fund'] as const).filter((k) => d.slicers.includes(k) && slicers[k]) : [];
  const chipWords = (k: 'county' | 'program' | 'fund') => (k === 'fund' ? d?.lists.funds?.find((f) => f.value === slicers.fund)?.label ?? slicers.fund : slicers[k]);

  return (
    <div ref={ref} className="flex min-h-0 flex-col gap-2" style={height ? { height } : undefined}>
      {/* Slicers */}
      {/* One row when it fits, a second row when it does not (13 Nov: on Programs
          at 1366 the "Showing Polk / Clear" chip and Reset sat past the right
          edge of a sideways-scrolling strip, out of sight). */}
      <div className="fr-card flex min-h-10 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-1" data-tour="forge-reports-slicers">
        {(!d || d.slicers.includes('period')) && area !== 'money' && (
          <Sel label="Period" value={slicers.period} choices={PERIOD_CHOICES} onChange={(v) => setSlicers({ ...slicers, period: v })} />
        )}
        {area === 'money' && d?.lists.fiscalYears && (
          <Sel label="Fiscal year" value={slicers.fy || String(d.fy ?? '')}
            choices={d.lists.fiscalYears.map((y) => ({ value: String(y.value), label: y.label }))}
            onChange={(v) => setSlicers({ ...slicers, fy: v })} />
        )}
        <Sel label="Compare to" value={slicers.compare} choices={COMPARE_CHOICES} onChange={(v) => setSlicers({ ...slicers, compare: v })} />
        <span className="h-[22px] w-px shrink-0 bg-[color:var(--fr-line)]" />
        {d?.slicers.includes('county') && (
          <Sel label="County" value={slicers.county} onChange={(v) => setSlicers({ ...slicers, county: v })}
            choices={[{ value: '', label: 'All counties' }, ...(d.lists.counties ?? []).map((c) => ({ value: c, label: c }))]} />
        )}
        {d?.slicers.includes('program') && (
          <Sel label="Program" value={slicers.program} onChange={(v) => setSlicers({ ...slicers, program: v })}
            choices={[{ value: '', label: 'All programs' }, ...(d.lists.programs ?? []).map((c) => ({ value: c, label: c }))]} />
        )}
        {d?.slicers.includes('fund') && (
          <Sel label="Fund" value={slicers.fund} onChange={(v) => setSlicers({ ...slicers, fund: v })}
            choices={[{ value: '', label: 'All funds' }, ...(d.lists.funds ?? [])]} />
        )}
        {chips.map((k) => (
          <span key={k} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[color:var(--fr-accS)] py-[3px] pl-2.5 pr-1 text-xs text-[color:var(--fr-accT)]">
            Showing <b>{chipWords(k)}</b>
            <button type="button" onClick={() => setSlicers({ ...slicers, [k]: '' })}
              className="h-5 rounded-full bg-[color:var(--fr-card)] px-2 text-[11.5px] text-[color:var(--fr-accT)]">Clear</button>
          </span>
        ))}
        <span className="min-w-0 flex-1 truncate text-[11.5px] text-[color:var(--fr-mut)]">
          {d?.period ? `${d.period.label}, against the ${d.compare.label}. ` : ''}
          {chips.length ? 'Every number and chart on this page is filtered.' : 'Tip: click a bar to filter the whole page to it.'}
        </span>
        <button type="button" className={BTN} onClick={() => setSlicers({ ...DEFAULT_SLICERS })}>Reset</button>
      </div>

      {error ? (
        <div role="alert" className="fr-card px-4 py-3 text-sm text-[color:var(--fr-slate)]">{error}</div>
      ) : !d ? (
        <div className="fr-card px-4 py-3 text-sm text-[color:var(--fr-mut)]">{loading ? 'Loading the dashboard…' : ''}</div>
      ) : (
        <>
          {/* KPI band */}
          <div data-tour="forge-reports-kpis" className={`grid shrink-0 gap-2 ${wide ? 'auto-cols-[minmax(0,1fr)] grid-flow-col' : 'grid-cols-2'} ${loading ? 'opacity-60' : ''}`}>
            {d.kpis.map((k, i) => (
              <KpiTile key={k.key} k={k} hero={i === 0} compareLabel={d.compare.label}
                onOpen={canOpen(k.report) ? () => onReport(k.report!) : undefined} />
            ))}
          </div>

          {/* IDA says: one Doing well and one Focus on (an area); the full lists sit on the Overview */}
          {area !== 'overview' && (
            <div className="fr-card flex h-[34px] shrink-0 items-stretch overflow-hidden" data-tour="forge-reports-insights">
              <span className="flex items-center gap-1.5 whitespace-nowrap bg-[color:var(--fr-accS)] px-3 text-xs font-semibold text-[color:var(--fr-accT)]">IDA says</span>
              {(['well', 'focus'] as const).map((kind) => {
                const item = kind === 'well' ? d.well[0] : d.focus[0];
                const color = kind === 'well' ? 'var(--fr-up)' : 'var(--fr-amb)';
                return (
                  <button key={kind} type="button" disabled={!item} onClick={() => item && setOpen({ item, kind })}
                    className="flex min-w-0 flex-1 items-center gap-2 border-l border-[color:var(--fr-line)] px-3 text-left text-[12.5px] hover:bg-[color:var(--fr-hover)] disabled:cursor-default">
                    <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                    <b className="shrink-0 text-[10.5px] font-semibold uppercase tracking-wider" style={{ color }}>{kind === 'well' ? 'Doing well' : 'Focus on'}</b>
                    <span className="truncate">{item ? item.short : kind === 'well' ? d.nothingWell : d.nothingFocus}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Visuals */}
          <div data-tour="forge-reports-visuals" className={wide ? 'grid min-h-0 flex-1 grid-cols-12 grid-rows-2 gap-2' : 'flex flex-col gap-2'}>
            {d.visuals.slice(0, 5).map((v, i) => (
              <VisualCard key={v.key} v={v} slicers={slicers} onSlice={onSlice} onReport={onReport} onArea={(a) => onTab(a)}
                style={wide ? { gridColumn: SPANS[i], gridRow: ROWS[i] } : { height: 240 }} />
            ))}
            {area === 'overview' ? (
              <section data-tour="forge-reports-insights" className="fr-card flex min-h-0 flex-col gap-0.5 overflow-auto px-[11px] py-2" style={wide ? { gridColumn: '10 / span 3', gridRow: '1 / span 2' } : undefined}>
                {(['well', 'focus'] as const).map((kind) => {
                  const items = (kind === 'well' ? d.well : d.focus).slice(0, 4);
                  const color = kind === 'well' ? 'var(--fr-up)' : 'var(--fr-amb)';
                  return (
                    <div key={kind}>
                      <h4 className="mb-0.5 mt-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color }}>
                        <i className="h-2 w-2 rounded-full" style={{ background: color }} />{kind === 'well' ? 'Doing well' : 'Focus on'}
                      </h4>
                      {items.length === 0 && <p className="px-1.5 py-1 text-xs text-[color:var(--fr-mut)]">{kind === 'well' ? d.nothingWell : d.nothingFocus}</p>}
                      {items.map((it) => (
                        <button key={it.key} type="button" onClick={() => setOpen({ item: it, kind })}
                          className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left text-xs leading-[15px] hover:bg-[color:var(--fr-hover)]">
                          <i className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
                          <span className="line-clamp-2">{it.short}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </section>
            ) : (
              <section data-tour="forge-reports-list" className="fr-card flex min-h-0 flex-col overflow-hidden px-[11px] pb-[7px] pt-[9px]" style={wide ? { gridColumn: '10 / span 3', gridRow: '1 / span 2' } : undefined}>
                <h3 className="text-[13px] font-semibold">Reports in {AREA_LABEL[area]} ({areaReports.length})</h3>
                <div className="truncate text-[11px] text-[color:var(--fr-mut)]">Every report opens as a full table with filters, export and email.</div>
                <div className="-mx-1 mt-1 min-h-0 flex-1 overflow-auto">
                  {areaReports.map((r) => (
                    <button key={r.key} type="button" onClick={() => onReport(r.key)} title={r.description}
                      className="flex w-full items-center gap-2 rounded-md px-1.5 py-[5px] text-left text-[12.5px] hover:bg-[color:var(--fr-hover)] hover:text-[color:var(--fr-accT)]">
                      <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded bg-[color:var(--fr-accS)] text-[10px] text-[color:var(--fr-accT)]">&#9638;</span>
                      <span className="min-w-0 flex-1 truncate">{r.title}</span><em className="not-italic text-[color:var(--fr-mut)]">&rsaquo;</em>
                    </button>
                  ))}
                  {area === 'money' && boardSummaryTo && (
                    <Link to={boardSummaryTo} className="flex w-full items-center gap-2 rounded-md px-1.5 py-[5px] text-[12.5px] hover:bg-[color:var(--fr-hover)] hover:text-[color:var(--fr-accT)]">
                      <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded bg-[color:var(--fr-accS)] text-[10px] text-[color:var(--fr-accT)]">&#9636;</span>
                      <span className="min-w-0 flex-1 truncate">Board summary (one page)</span><em className="not-italic text-[color:var(--fr-mut)]">&rsaquo;</em>
                    </Link>
                  )}
                  {areaReports.length === 0 && <p className="px-1.5 py-1 text-xs text-[color:var(--fr-mut)]">No report in this area is open to you.</p>}
                </div>
                <div className="mt-1 flex gap-2.5 border-t border-[color:var(--fr-line)] pt-1.5 text-[11.5px] text-[color:var(--fr-mut)]">
                  <span>Export: CSV, Excel, PDF</span>
                  <button type="button" className="text-[color:var(--fr-accT)] hover:underline" onClick={onSchedules} data-tour="forge-reports-email">Email on a schedule</button>
                </div>
              </section>
            )}
          </div>
        </>
      )}
      {open && (
        <InsightDialog item={open.item} kind={open.kind} reportTitle={titleOf(open.item.report) ?? 'the report'}
          onClose={() => setOpen(null)}
          onOpen={() => { const k = open.item.report; setOpen(null); if (canOpen(k)) onReport(k); }} />
      )}
    </div>
  );
}

/* --------------------------------------------------------- All reports */

export function AllReportsView({ catalogue, boardSummaryTo, areas, onReport, onTab, onSchedules, lockedReport }: {
  /** A report the organization's plan does not have: listed with a lock (17 Nov 2026). */
  lockedReport?: (key: string) => boolean;
  catalogue: ReportSummary[]; boardSummaryTo: string | null; areas?: Array<{ key: ReportAreaKey; shown: boolean }>;
  onReport: (k: string) => void; onTab: (t: ReportAreaKey | 'all') => void; onSchedules: () => void;
}) {
  const [q, setQ] = useState('');
  const want = q.trim().toLowerCase();
  const cols = (['programs', 'fundraising', 'grants', 'money'] as const).filter((a) => !areas || areas.find((x) => x.key === a)?.shown !== false);
  const match = (r: ReportSummary) => !want || `${r.title} ${r.description}`.toLowerCase().includes(want);
  return (
    <div className="flex flex-col gap-2">
      <div className="fr-card flex h-10 items-center gap-2 px-2.5">
        <label className="flex items-center gap-1.5">
          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[color:var(--fr-mut)]">Find a report</span>
          <input data-tour="forge-reports-find" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a word, like donor or county"
            className="h-7 w-72 rounded-md border border-[color:var(--fr-line)] bg-[color:var(--fr-card)] px-2 text-[12.5px]" />
        </label>
        <span className="min-w-0 flex-1 truncate text-[11.5px] text-[color:var(--fr-mut)]">
          {catalogue.length} reports{boardSummaryTo ? ' plus the Board summary' : ''}. Each opens as a table with its filters, export (CSV, Excel, PDF) and email on a schedule.
        </span>
      </div>
      <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-5">
        {cols.map((a) => (
          <div key={a} className="fr-card flex flex-col p-2.5">
            <h3 className="mb-1.5 flex justify-between text-[13px] font-semibold">
              {AREA_LABEL[a]}
              <button type="button" className="text-[11px] font-medium text-[color:var(--fr-accT)] hover:underline" onClick={() => onTab(a)}>Dashboard &rsaquo;</button>
            </h3>
            {catalogue.filter((r) => areaOfReport(r) === a && match(r)).map((r) => (
              <button key={r.key} type="button" onClick={() => onReport(r.key)} className="w-full rounded-md p-1.5 text-left hover:bg-[color:var(--fr-hover)]">
                <b className="block text-[12.5px] font-semibold">{r.title}{lockedReport?.(r.key) ? <LockMark /> : null}</b>
                <small className="line-clamp-2 text-[11px] leading-[14px] text-[color:var(--fr-mut)]">{r.description}</small>
              </button>
            ))}
          </div>
        ))}
        <div className="fr-card flex flex-col p-2.5">
          <h3 className="mb-1.5 text-[13px] font-semibold">For the board</h3>
          {boardSummaryTo && (!want || 'board summary one page printable'.includes(want)) && (
            <Link to={boardSummaryTo} className="block w-full rounded-md p-1.5 hover:bg-[color:var(--fr-hover)]">
              <b className="block text-[12.5px] font-semibold">Board summary (one page, printable)</b>
              <small className="text-[11px] leading-[14px] text-[color:var(--fr-mut)]">People served, assistance, the funding pipeline, reports due and volunteer hours, on one page.</small>
            </Link>
          )}
          {(!want || 'scheduled emails schedule'.includes(want)) && (
            <button type="button" onClick={onSchedules} className="w-full rounded-md p-1.5 text-left hover:bg-[color:var(--fr-hover)]">
              <b className="block text-[12.5px] font-semibold">Scheduled emails</b>
              <small className="text-[11px] leading-[14px] text-[color:var(--fr-mut)]">Every report set to email itself, who gets it and how often.</small>
            </button>
          )}
          <p className="mt-2 text-[11px] text-[color:var(--fr-mut)]">Download and export live on every report: CSV, Excel and PDF, with the filters you picked.</p>
        </div>
      </div>
    </div>
  );
}
