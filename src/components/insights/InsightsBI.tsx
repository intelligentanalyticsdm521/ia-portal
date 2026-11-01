// InsightsBI — the IA Insights pages for ARION, SPARK and OLIVER, built to the
// mockups Brandon approved on 1 Nov 2026 (knowledge-base/scopes-and-research/
// MOCKUP_{SPARK,ARION,OLIVER}_INSIGHTS_BI_2026-11-01.html, colors from
// MOCKUP_PLATFORM_PALETTES_2026-11-01.html).
//
//   Overview      the Business Pulse page: platform, trend and intelligence
//                 scores with what moved each, the 12-month platform line,
//                 a card for every Trends and Intelligence area.
//   Trends /      a left area list (score pill, score-band dot, the plain
//   Intelligence  question, Major focus tag). Overview first: What the data
//                 says (Doing well | Focus on) and every area ordered by need.
//                 An area: section chips, filters, active filter chips,
//                 Insights, KPI tiles, charts, What changed most, every report.
//   Report        filters kept, totals, Needs a look, top 4 over time, the
//                 full sortable table; every row opens its own detail.
//
// Every number is the scored dashboards and detail payloads the Insights pages
// already load (analytics/insightsData). The links drawn are
// analytics/insightsBI.biLinksAt's, which test/insights-bi.test.mjs walks.
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Lock } from "lucide-react";
import type { ProductInsightsData } from "../../analytics/insightsData";
import type { AreaGroup, AreaModel, AreaSectionModel, ProductInsightsModel } from "../../analytics/insightsNav";
import { reportEntries, matchesSearch } from "../../analytics/insightsNav";
import type { DetailReport } from "../../analytics/detail";
import { pluralize } from "../../analytics/detail";
import type { ValueFormat } from "../../analytics/scoring";
import { deriveDeepReport, fmtV, monthLabels, type DeepReportData } from "../../analytics/deepReport";
import { deepConfigFor } from "../../analytics/deepConfigs";
import { reportNotesFor } from "../../analytics/reportNotes";
import {
  COMPARE_LABEL, RANGES, RANGE_LABEL, STATUS_WORD,
  activeFilters, areaAddress, areaDimensions, areaReportGroups, areaSeriesLength, areaStatus, areaTiles,
  biHref, biggestChanges, compareFits, findBIArea, groupAddress, groupInsights, groupWhy, insightTarget,
  insightsFor, itemHistory, itemProjection, landingInsights, leadDataPoint, orderByNeed,
  projectionOf, recordsPage, reportAddress, reportRows, reportTotal, sectionOfReport, tileTarget, windowRead,
  type ActiveFilter, type AreaInsights, type AreaStatus, type BIAddress, type BIInsight, type CompareMode,
  type Dimension, type KpiTile, type RangeMonths, type ReportRow,
} from "../../analytics/insightsBI";
import { chartPalette, DELTA_COLORS, INSIGHT_COLORS } from "../../config/chartPalette";
import { bandDotColor } from "./insightsParts";
import { DeepReportView } from "./DeepReportView";
import { useIntelligenceLock } from "./InsightsPage";

// ── theme ────────────────────────────────────────────────────────────────────

/** Each product's accent (borders, the open chip) and its surface tint, as on the mockups. */
const THEME: Record<string, { accent: string; tint: string }> = {
  arion: { accent: "#2D9CDB", tint: "#E8F4FB" },
  spark: { accent: "#E64A28", tint: "#FDE8DC" },
  // OLIVER Signal Gold is too light for a line of text; the mockup's darker gold carries it.
  oliver: { accent: "#B8860B", tint: "#FFF8E1" },
};
const themeOf = (p: string) => THEME[p] || THEME.spark;
const KIND_COLOR = { well: INSIGHT_COLORS.well, focus: INSIGHT_COLORS.focus, major: INSIGHT_COLORS.major };
const STATUS_COLOR: Record<AreaStatus, string> = { major: INSIGHT_COLORS.major, focus: INSIGHT_COLORS.focus, well: INSIGHT_COLORS.well, none: "#94a3b8" };
const groupName = (g: AreaGroup) => (g === "intelligence" ? "Intelligence" : "Trends");

/**
 * Words on screen carry no em dash (Brandon's rule). Some of the existing
 * model's sentences (insightGen, reportNotes, the dashboards' questions) were
 * written with one; on these pages it reads as a comma. The words are
 * otherwise the model's own.
 */
const EM_DASH = new RegExp(`\\s*${String.fromCharCode(0x2014)}\\s*`, "g");
export function plain(s: string | null | undefined): string {
  return String(s ?? "").replace(EM_DASH, ", ");
}

function fmt(v: number | null | undefined, format: ValueFormat | "text"): string {
  return fmtV(v ?? null, format);
}

function Delta({ pct, good, suffix }: { pct: number | null; good: boolean | null; suffix?: string }) {
  if (pct == null) return <span className="text-xs text-slate-400">{suffix ? "No change to compare" : "—"}</span>;
  const color = good == null ? "#64748b" : good ? DELTA_COLORS.up : DELTA_COLORS.down;
  return (
    <span className="text-xs tabular-nums" style={{ color }}>
      {pct >= 0 ? "▲ " : "▼ "}{Math.abs(pct).toFixed(1)}%{suffix ? ` ${suffix}` : ""}
    </span>
  );
}

function PointsDelta({ score, prior }: { score: number | null; prior: number | null }) {
  if (score == null || prior == null) return <span className="text-xs text-slate-400">{score == null ? "" : "First month: nothing to compare yet"}</span>;
  const d = score - prior;
  if (d === 0) return <span className="text-xs text-slate-500">No change since last month</span>;
  return <span className="text-xs tabular-nums" style={{ color: d > 0 ? DELTA_COLORS.up : DELTA_COLORS.down }}>{d > 0 ? "▲ " : "▼ "}{Math.abs(d)} since last month</span>;
}

function ScoreDot({ score }: { score: number | null }) {
  return <span aria-hidden="true" className="inline-block h-[9px] w-[9px] flex-shrink-0 rounded-full" style={{ background: bandDotColor(score) }} title={score == null ? "No score yet" : `Score ${score}`} />;
}

function StatusDot({ status }: { status: AreaStatus }) {
  return <span aria-hidden="true" className="inline-block h-[9px] w-[9px] flex-shrink-0 rounded-full" style={{ background: STATUS_COLOR[status] }} />;
}

function Pill({ score }: { score: number | null }) {
  return <span className="ml-auto rounded-full bg-slate-100 px-[7px] py-px text-[11px] font-semibold tabular-nums text-slate-700">{score ?? "—"}</span>;
}

function Panel({ title, sub, action, children, className = "", tour }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; tour?: string }) {
  return (
    <section className={`min-w-0 rounded-[10px] border border-slate-200 bg-white px-3.5 py-3 ${className}`} data-tour={tour}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h3 className="m-0 text-sm font-semibold text-slate-900">{title}</h3>
          {sub && <div className="text-xs text-slate-500">{sub}</div>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const lnk = "whitespace-nowrap text-xs font-medium text-[#2f6fb3] hover:underline";

// ── charts (plain SVG: real series only) ────────────────────────────────────

interface LineSeries { label: string; data: Array<number | null>; color: string; dashed?: boolean; fill?: string }

function LineChart({ labels, series, band, height = 220, format }: {
  labels: string[];
  series: LineSeries[];
  band?: { low: Array<number | null>; high: Array<number | null>; color: string };
  height?: number;
  format: ValueFormat;
}) {
  const W = 600, H = height, padL = 46, padR = 10, padT = 10, padB = 24;
  const all = [...series.flatMap((s) => s.data), ...(band ? [...band.low, ...band.high] : [])].filter((v): v is number => v != null && isFinite(v));
  if (!all.length || labels.length < 1) return <div className="flex h-[120px] items-center justify-center text-xs text-slate-400">No data for this period yet.</div>;
  const max = Math.max(...all), min0 = Math.min(...all, 0);
  const span = max - min0 || 1;
  const n = labels.length;
  const x = (i: number) => padL + (n === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + (1 - (v - min0) / span) * (H - padT - padB);
  const path = (d: Array<number | null>) => {
    let out = "", pen = false;
    d.forEach((v, i) => {
      if (v == null || !isFinite(v)) { pen = false; return; }
      out += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
      pen = true;
    });
    return out.trim();
  };
  const ticks = [min0, min0 + span / 2, max];
  const every = Math.max(1, Math.ceil(n / 8));
  let bandPath = "";
  if (band) {
    const top = band.high.map((v, i) => (v == null ? null : [x(i), y(v)] as const)).filter(Boolean) as Array<readonly [number, number]>;
    const bot = band.low.map((v, i) => (v == null ? null : [x(i), y(v)] as const)).filter(Boolean) as Array<readonly [number, number]>;
    if (top.length && bot.length) bandPath = `M${top.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")} L${bot.reverse().map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")} Z`;
  }
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }} preserveAspectRatio="none" role="img" aria-label={series.map((s) => s.label).join(", ")}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize={10} fill="#64748b">{fmt(t, format)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % every === 0 || i === n - 1) && (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize={10} fill="#64748b">{l}</text>
        ))}
        {bandPath && <path d={bandPath} fill={band!.color} opacity={0.6} stroke="none" />}
        {series.map((s, si) => (
          <g key={si}>
            {s.fill && <path d={`${path(s.data)} L${x(s.data.length - 1).toFixed(1)} ${y(min0).toFixed(1)} L${x(s.data.findIndex((v) => v != null)).toFixed(1)} ${y(min0).toFixed(1)} Z`} fill={s.fill} opacity={0.7} stroke="none" />}
            <path d={path(s.data)} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? "6 4" : undefined} strokeLinejoin="round" />
            {s.data.map((v, i) => v != null && isFinite(v) && <circle key={i} cx={x(i)} cy={y(v)} r={2.5} fill={s.color}><title>{`${s.label}, ${labels[i]}: ${fmt(v, format)}`}</title></circle>)}
          </g>
        ))}
      </svg>
      {series.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-slate-600">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <svg width="18" height="6" aria-hidden="true"><line x1="0" x2="18" y1="3" y2="3" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? "4 3" : undefined} /></svg>
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars, each a link that filters the page (or clears that filter). */
function BarList({ rows, format, color, hrefFor, selected }: {
  rows: Array<{ name: string; value: number | null }>;
  format: ValueFormat;
  color: string;
  hrefFor: (name: string) => string;
  selected?: string;
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value ?? 0)), 1);
  return (
    <div className="space-y-1" data-insights-bars>
      {rows.map((r) => {
        const on = !selected || selected === r.name;
        return (
          <Link key={r.name} to={hrefFor(r.name)} data-insights-bar={r.name} aria-pressed={selected === r.name}
            className="group grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-slate-50">
            <span className="truncate text-slate-700" title={r.name}>{r.name}</span>
            <span className="h-3.5 rounded-sm bg-slate-100">
              <span className="block h-full rounded-sm" style={{ width: `${Math.max(2, (Math.abs(r.value ?? 0) / max) * 100)}%`, background: on ? color : "#dde3e9" }} />
            </span>
            <span className="tabular-nums text-slate-600">{fmt(r.value, format)}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** A donut of shares; each slice and its legend line filter the page. */
function Donut({ rows, format, colors, hrefFor, selected }: {
  rows: Array<{ name: string; value: number | null }>;
  format: ValueFormat;
  colors: string[];
  hrefFor: (name: string) => string;
  selected?: string;
}) {
  const navigate = useNavigate();
  const vals = rows.map((r) => Math.max(0, r.value ?? 0));
  const tot = vals.reduce((s, v) => s + v, 0);
  if (!tot) return <div className="flex h-[120px] items-center justify-center text-xs text-slate-400">No data for this period yet.</div>;
  let a = 0;
  const cx = 60, cy = 60, r = 52, ir = 32;
  const pt = (g: number, rr: number) => [cx + rr * Math.sin(g), cy - rr * Math.cos(g)];
  return (
    <div className="flex flex-wrap items-center gap-4" data-insights-donut>
      <svg viewBox="0 0 120 120" width="140" height="140" role="img" aria-label="Share by item">
        {rows.map((row, i) => {
          const v = vals[i];
          if (!v) return null;
          const a0 = a, a1 = a + (v / tot) * Math.PI * 2;
          a = a1;
          const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1 - 1e-6, r), [x2, y2] = pt(a1 - 1e-6, ir), [x3, y3] = pt(a0, ir);
          const lg = a1 - a0 > Math.PI ? 1 : 0;
          const on = !selected || selected === row.name;
          return (
            <path key={row.name} d={`M${x0} ${y0}A${r} ${r} 0 ${lg} 1 ${x1} ${y1}L${x2} ${y2}A${ir} ${ir} 0 ${lg} 0 ${x3} ${y3}Z`}
              fill={on ? colors[i % colors.length] : "#dde3e9"} stroke="#fff" strokeWidth={1} className="cursor-pointer"
              onClick={() => navigate(hrefFor(row.name))}>
              <title>{`${row.name}: ${fmt(row.value, format)}`}</title>
            </path>
          );
        })}
      </svg>
      <div className="min-w-0 flex-1 space-y-0.5">
        {rows.map((row, i) => (
          <Link key={row.name} to={hrefFor(row.name)} data-insights-slice={row.name} aria-pressed={selected === row.name}
            className="flex items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-slate-50">
            <span className="inline-block h-2.5 w-2.5 flex-shrink-0 rounded-sm" style={{ background: !selected || selected === row.name ? colors[i % colors.length] : "#dde3e9" }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{row.name}</span>
            <span className="tabular-nums text-slate-500">{fmt(row.value, format)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Spark({ series, color }: { series: Array<number | null>; color: string }) {
  const pts = series.filter((v): v is number => v != null && isFinite(v));
  if (pts.length < 2) return <span className="text-[10px] text-slate-300">—</span>;
  const mx = Math.max(...pts), mn = Math.min(...pts), sp = mx - mn || 1;
  const d = pts.map((v, i) => `${i ? "L" : "M"}${(1 + (i * 88) / (pts.length - 1)).toFixed(1)} ${(20 - ((v - mn) / sp) * 18).toFixed(1)}`).join(" ");
  return <svg width="90" height="22" viewBox="0 0 90 22" aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth={1.5} /></svg>;
}

/** The months a chart draws for a window: the range itself, or the last six for a one-month range (one point draws no line). */
function chartWindow(len: number, range: RangeMonths): { from: number; note: string | null } {
  const n = range === 1 ? Math.min(6, len) : Math.min(range, len);
  return { from: Math.max(0, len - n), note: range === 1 ? "The last 6 months, so the latest month has a line to sit on" : null };
}

// ── the filter bar and chips ────────────────────────────────────────────────

function FilterBar({ a, dims, seriesLen, onlyPeriod }: { a: BIAddress; dims: Dimension[]; seriesLen: number; onlyPeriod?: boolean }) {
  const navigate = useNavigate();
  const go = (patch: Partial<BIAddress>) => navigate(biHref({ ...a, ...patch, item: undefined }), { replace: false });
  const fits = (c: CompareMode) => compareFits(seriesLen, a.range, c);
  const sel = "rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[13px] text-slate-900";
  const lab = "grid gap-0.5 text-[11px] uppercase tracking-wider text-slate-500";
  return (
    <div data-tour="insights-filters" data-insights-filters className="mb-2.5 flex flex-wrap items-end gap-2 rounded-[10px] border border-slate-200 bg-white px-3 py-2.5">
      <label className={lab}>Date range
        <select className={sel} value={a.range} onChange={(e) => go({ range: Number(e.target.value) as RangeMonths })} data-insights-range>
          {RANGES.map((r) => <option key={r} value={r}>{RANGE_LABEL[r]}</option>)}
        </select>
      </label>
      <label className={lab}>Compare to
        <select className={sel} value={a.compare} onChange={(e) => go({ compare: e.target.value as CompareMode })} data-insights-compare>
          {(["prev", "yoy"] as CompareMode[]).map((c) => <option key={c} value={c} disabled={!fits(c)}>{COMPARE_LABEL[c]}{fits(c) ? "" : " (not enough history)"}</option>)}
        </select>
      </label>
      {!onlyPeriod && dims.map((d) => (
        <label key={d.param} className={lab}>{d.label}
          <select className={sel} value={a[d.param] || ""} onChange={(e) => go({ [d.param]: e.target.value || undefined } as Partial<BIAddress>)} data-insights-slicer={d.param}>
            <option value="">All</option>
            {d.values.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
      ))}
      {!fits(a.compare) && (
        <p className="m-0 w-full text-xs text-slate-500" data-insights-compare-note>
          {COMPARE_LABEL[a.compare]} needs {a.compare === "prev" ? a.range * 2 : a.range + 12} months of history and this data holds {seriesLen}, so changes are left blank. Pick a shorter range{a.compare === "yoy" ? " or the previous period" : ""}.
        </p>
      )}
      {!onlyPeriod && dims.length === 0 && <p className="m-0 w-full text-xs text-slate-500">This area's data has no breakdown to filter by yet.</p>}
    </div>
  );
}

function FilterChips({ a, filters }: { a: BIAddress; filters: ActiveFilter[] }) {
  if (!filters.length) return <div className="mb-3 flex min-h-[26px] items-center text-xs text-slate-500">Tip: click any bar or slice to filter the whole page. Click it again to clear.</div>;
  return (
    <div className="mb-3 flex min-h-[26px] flex-wrap items-center gap-1.5" data-insights-active-filters>
      {filters.map((f) => (
        <Link key={f.dim.param} to={biHref({ ...a, [f.dim.param]: undefined, item: undefined })} className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs text-slate-800">
          <b className="font-medium">{f.dim.label}:</b> {f.value} ✕
        </Link>
      ))}
      <Link to={biHref({ ...a, fa: undefined, fb: undefined, item: undefined })} className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs text-slate-800">Clear all</Link>
    </div>
  );
}

// ── insights items ──────────────────────────────────────────────────────────

function InsightItem({ a, it, kind }: { a: BIAddress; it: BIInsight; kind: "well" | "focus" | "major" }) {
  const col = KIND_COLOR[kind];
  const target = insightTarget(a, it);
  return (
    <div className="grid gap-1 border border-l-4 border-slate-200 bg-white px-3 py-2.5" style={{ borderLeftColor: col }} data-insights-item={kind}>
      <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: col }}>
        {kind === "major" ? "Major focus" : kind === "focus" ? "Focus" : "Doing well"} · {it.area.label}{it.section ? ` › ${it.section.label}` : ""}
      </div>
      <div className="text-sm text-slate-900">{plain(it.text)}</div>
      <div className="text-[13px] text-slate-500"><b className="font-semibold text-slate-700">What to do:</b> {plain(it.rec)}</div>
      <Link to={target.href} className={`${lnk} justify-self-start`}>{target.label} ›</Link>
    </div>
  );
}

function InsightColumns({ a, ins, emptyWell, emptyFocus }: { a: BIAddress; ins: AreaInsights; emptyWell: string; emptyFocus: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div className="grid content-start gap-2" data-insights-well>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: INSIGHT_COLORS.well }}>Doing well</div>
        {ins.well.length ? ins.well.map((x) => <InsightItem key={x.id} a={a} it={x} kind="well" />) : <div className="text-xs text-slate-500">{emptyWell}</div>}
      </div>
      <div className="grid content-start gap-2" data-insights-focus>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: INSIGHT_COLORS.focus }}>Focus on</div>
        {ins.focus.length ? ins.focus.map((x) => <InsightItem key={x.id} a={a} it={x} kind={x.kind === "major" ? "major" : "focus"} />) : <div className="text-xs text-slate-500">{emptyFocus}</div>}
      </div>
    </div>
  );
}

// ── the left area list (a dropdown under 900px) ─────────────────────────────

function AreaList({ model, a, areas, gi, theme }: { model: ProductInsightsModel; a: BIAddress; areas: AreaModel[]; gi: Record<string, AreaInsights>; theme: { accent: string; tint: string } }) {
  const navigate = useNavigate();
  const g = a.group || "trends";
  const cur = a.area || "overview";
  const item = (key: string, href: string, title: ReactNode, q: ReactNode) => {
    const on = cur === key;
    return (
      <Link key={key} to={href} data-insights-side={`${g}:${key}`} aria-current={on ? "page" : undefined}
        className="block rounded-lg border px-2.5 py-2 text-left" style={{ borderColor: on ? theme.accent : "#dde3e9", background: on ? theme.tint : "#fff" }}>
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">{title}</div>
        <div className="mt-0.5 text-[11px] text-slate-500">{q}</div>
      </Link>
    );
  };
  return (
    <>
      <label className="mb-3 grid gap-1 text-[11px] uppercase tracking-wider text-slate-500 min-[900px]:hidden" data-tour="insights-area-list-phone">
        Area
        <select className="rounded-md border border-slate-200 bg-white px-2 py-2 text-sm normal-case tracking-normal text-slate-900"
          value={cur} onChange={(e) => {
            const x = areas.find((ar) => ar.key === e.target.value);
            navigate(biHref(x ? areaAddress(a, x) : groupAddress(a, g)));
          }} data-insights-area-select>
          <option value="overview">Overview: what to focus on first</option>
          {areas.map((x) => <option key={x.key} value={x.key}>{x.label} ({x.score ?? "no score"}){areaStatus(x, gi) === "major" ? ", Major focus" : ""}</option>)}
        </select>
      </label>
      <aside aria-label={`${model.name} ${groupName(g)} areas`} className="hidden content-start gap-1 min-[900px]:grid" data-tour="insights-area-list">
        {item("overview", biHref(groupAddress(a, g)), "Overview", "What to focus on first")}
        {areas.map((x) => item(
          x.key, biHref(areaAddress(a, x)),
          <><ScoreDot score={x.score} />{x.label}<Pill score={x.score} /></>,
          <>{plain(x.question)}{areaStatus(x, gi) === "major" && <span className="font-semibold" style={{ color: INSIGHT_COLORS.major }}> · Major focus</span>}</>,
        ))}
      </aside>
    </>
  );
}

// ── Overview (Business Pulse) ───────────────────────────────────────────────

function BigScore({ label, score, prior, sentence, go, tour }: { label: string; score: number | null; prior: number | null; sentence: string; go?: { href: string; label: string }; tour?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" data-insights-tile={tour}>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-[40px] font-semibold leading-tight tabular-nums text-slate-900">{score ?? "—"}</div>
      <PointsDelta score={score} prior={prior} />
      <p className="mb-0 mt-1.5 text-[13px] text-slate-500">{plain(sentence)}</p>
      {go && <Link to={go.href} className={lnk}>{go.label} ›</Link>}
    </div>
  );
}

function AreaCardLink({ a, area, locked }: { a: BIAddress; area: AreaModel; locked?: string }) {
  return (
    <Link to={biHref(areaAddress(a, area))} data-insights-card={`${area.group}:${area.key}`} data-tour="insights-area-card"
      className="block rounded-[10px] border border-slate-200 bg-white p-3 text-left hover:border-slate-400">
      <div className="text-xs text-slate-500">{area.label}</div>
      <div className="text-[22px] font-semibold tabular-nums text-slate-900">{area.score ?? "—"}</div>
      <div className="text-xs text-slate-500">{plain(area.question)}</div>
      {locked && <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"><Lock size={10} />{locked}</div>}
    </Link>
  );
}

function OverviewPage({ data, a, extras }: { data: ProductInsightsData; a: BIAddress; extras?: ReactNode }) {
  const m = data.model;
  const theme = themeOf(m.product);
  const lock = useIntelligenceLock(m.product);
  const tile = (k: string) => data.tiles.find((t) => t.key === k);
  const platform = tile("platform"), trend = tile("trend"), intel = tile("intelligence");
  const first = "This is the first month we can score, so there is no change to explain yet.";
  const none = "No score yet: it needs a month of data to compare.";
  const sentence = (score: number | null | undefined, why: string | null | undefined) => (score == null ? none : why || first);
  const hist = data.history || [];
  return (
    <div>
      <div className="mb-1 text-xs text-slate-500">{m.name} › Insights</div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">Overview</h1>
      <p className="mb-3.5 mt-0 text-slate-500">Your Business Pulse: how {m.name} is doing overall, what is trending, and what the models expect next.</p>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3" data-tour="insights-scores" data-insights-strip>
        <BigScore tour="platform" label="Platform score" score={platform?.score ?? null} prior={platform?.prior ?? null} sentence={sentence(platform?.score, platform?.sentence)} />
        <BigScore tour="trend" label="Trend score" score={trend?.score ?? null} prior={trend?.prior ?? null}
          sentence={sentence(trend?.score, groupWhy(m.trends, trend?.score ?? null, trend?.prior ?? null))}
          go={{ href: biHref(groupAddress(a, "trends")), label: "Open Trends" }} />
        <BigScore tour="intelligence" label="Intelligence score" score={intel?.score ?? null} prior={intel?.prior ?? null}
          sentence={sentence(intel?.score, groupWhy(m.intelligence, intel?.score ?? null, intel?.prior ?? null))}
          go={{ href: biHref(groupAddress(a, "intelligence")), label: "Open Intelligence" }} />
      </div>
      <Panel title="Platform score, last 12 months" className="mb-3" tour="insights-platform-line">
        {hist.length >= 2
          ? <LineChart labels={hist.map((h) => h.label)} series={[{ label: "Platform score", data: hist.map((h) => h.score), color: chartPalette(m.product)[0], fill: theme.tint }]} format="score" height={180} />
          : <div className="text-xs text-slate-500">The line appears once there are two months to draw.</div>}
      </Panel>
      <h3 className="mb-2 mt-4 text-[15px] font-semibold text-slate-900">Trends areas</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5">
        {m.trends.map((x) => <AreaCardLink key={x.key} a={a} area={x} />)}
      </div>
      {m.intelligence.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 flex items-center gap-2 text-[15px] font-semibold text-slate-900">
            Intelligence areas
            {lock.locked && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"><Lock size={11} />Needs {lock.needs}</span>}
          </h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5">
            {m.intelligence.map((x) => <AreaCardLink key={x.key} a={a} area={x} locked={lock.locked ? lock.needs : undefined} />)}
          </div>
        </>
      )}
      {extras}
    </div>
  );
}

// ── Trends / Intelligence: the Overview landing ─────────────────────────────

function GroupLanding({ m, a, areas, gi }: { m: ProductInsightsModel; a: BIAddress; areas: AreaModel[]; gi: Record<string, AreaInsights> }) {
  const g = a.group || "trends";
  const isT = g === "trends";
  const lead = landingInsights(areas, gi);
  return (
    <div className="min-w-0">
      <div className="mb-1 text-xs text-slate-500">{m.name} › Insights › {groupName(g)}</div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">{groupName(g)} overview</h1>
      <p className="mb-3.5 mt-0 text-slate-500">
        {isT ? "What you are doing well, what to focus on, and what to do about it, across every area." : "What the models expect next, what looks unusual, and where the biggest opportunities are."}
      </p>
      <p className="mb-3 mt-0 text-xs text-slate-500">These read this month against last month, the way your scores do. Open an area to pick a date range.</p>
      <Panel title="What the data says" sub="Your biggest items of focus, and what is working" className="mb-3.5" tour="insights-landing">
        <InsightColumns a={a} ins={lead} emptyWell="Nothing stands out yet." emptyFocus="Nothing major right now." />
      </Panel>
      <h3 className="mb-2 mt-3.5 text-[15px] font-semibold text-slate-900">Every area, what needs you first</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5" data-tour="insights-area-needs">
        {orderByNeed(areas, gi).map((x) => {
          const st = areaStatus(x, gi);
          const it = gi[x.key] || { well: [], focus: [] };
          const f = it.focus[0], w = it.well[0];
          return (
            <Link key={x.key} to={biHref(areaAddress(a, x))} data-insights-need={`${x.key}:${st}`}
              className="block rounded-[10px] border border-slate-200 bg-white p-3 text-left hover:border-slate-400">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900"><StatusDot status={st} />{x.label}<Pill score={x.score} /></div>
              <div className="text-xs" style={{ color: STATUS_COLOR[st] }}>{STATUS_WORD[st]}</div>
              {w && <div className="mt-1 text-xs text-slate-700"><span style={{ color: INSIGHT_COLORS.well }}>▲</span> {plain(w.text)}</div>}
              {f && <div className="mt-1 text-xs text-slate-700"><span style={{ color: f.kind === "major" ? INSIGHT_COLORS.major : INSIGHT_COLORS.focus }}>●</span> {plain(f.text)}</div>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ── an area's dashboard ─────────────────────────────────────────────────────

function KpiTileView({ a, area, t }: { a: BIAddress; area: AreaModel; t: KpiTile }) {
  return (
    <Link to={tileTarget(a, area, t.section)} data-insights-kpi={t.key}
      className="block rounded-[10px] border border-slate-200 bg-white p-3 text-left hover:border-slate-400">
      <div className="text-xs text-slate-500">{t.label}</div>
      {t.unmeasured ? (
        <>
          <div className="my-0.5 text-[24px] font-semibold text-slate-400">—</div>
          <div className="text-[11px] text-amber-700">{plain(t.unmeasured)}</div>
        </>
      ) : (
        <>
          <div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{fmt(t.value, t.format)}</div>
          <Delta pct={t.changePct} good={t.good} suffix={t.against} />
        </>
      )}
    </Link>
  );
}

function AreaDashboard({ m, a, area, gi, answers }: { m: ProductInsightsModel; a: BIAddress; area: AreaModel; gi: Record<string, AreaInsights>; answers: Record<string, string> }) {
  const theme = themeOf(m.product);
  const pal = chartPalette(m.product);
  const isT = area.group === "trends";
  const dims = useMemo(() => areaDimensions(area), [area]);
  const filters = activeFilters(dims, a);
  const sec = area.sections.find((s) => s.key === a.section) || null;
  const ins = insightsFor(gi, area, sec?.key);
  const tiles = areaTiles(area, sec?.key, a);
  const seriesLen = areaSeriesLength(area);
  const lead = leadDataPoint(area, sec?.key) || leadDataPoint(area);
  const [dimA, dimB] = dims;
  const toggle = (d: Dimension) => (name: string) => biHref({ ...a, [d.param]: a[d.param] === name ? undefined : name, item: undefined });

  // The trend panel: the lead data point, or the filtered item's own line when a filter names one.
  const filtered = filters.map((f) => ({ f, it: f.dim.primary.items.find((x) => x.name === f.value) })).find((x) => x.it);
  const leadSeries = filtered ? itemHistory(filtered.f.dim.primary, filtered.it!) : lead?.series || [];
  const leadLabel = filtered ? `${filtered.f.value}, ${filtered.f.dim.primary.label}` : lead?.label || area.label;
  const leadFormat: ValueFormat = filtered ? filtered.f.dim.primary.format : lead?.format || "number";
  const win = chartWindow(leadSeries.length, a.range);
  const allLabels = monthLabels(leadSeries.length || 12);
  const labels = allLabels.slice(win.from);
  const w = windowRead(leadSeries, a.range, a.compare);
  const cmpSeries = w.prevSeries && a.range > 1 ? w.prevSeries : null;

  let trendChart: ReactNode;
  if (isT) {
    trendChart = (
      <LineChart labels={labels} format={leadFormat}
        series={[
          { label: "This period", data: leadSeries.slice(win.from), color: pal[0] },
          ...(cmpSeries ? [{ label: COMPARE_LABEL[a.compare], data: cmpSeries, color: pal[5], dashed: true }] : []),
        ]} />
    );
  } else {
    const hist = leadSeries.slice(win.from);
    const f = projectionOf(leadSeries);
    const pad = Array(Math.max(0, hist.length - 1)).fill(null);
    const last = hist[hist.length - 1] ?? null;
    const projLabels = [...labels, ...monthLabels(leadSeries.length + 3).slice(-3)];
    trendChart = (
      <LineChart labels={projLabels} format={leadFormat}
        band={f ? { low: [...pad, last, ...f.bandLow], high: [...pad, last, ...f.bandHigh], color: theme.tint } : undefined}
        series={[
          { label: "History", data: hist, color: pal[1] },
          ...(f ? [{ label: "Projection", data: [...pad, last, ...f.projected], color: pal[0], dashed: true }] : []),
        ]} />
    );
  }

  const barRows = dimA ? reportRows(dimA.primary, a).map((r) => ({ name: r.name, value: r.cur })) : [];
  const donutRows = dimB ? reportRows(dimB.primary, a).map((r) => ({ name: r.name, value: r.cur })) : [];
  const donutAsBars = dimB ? (dimB.primary.format === "percent" || dimB.primary.format === "position" || dimB.primary.format === "rating" || dimB.primary.format === "score" || donutRows.some((r) => (r.value ?? 0) < 0)) : false;
  const changes = dimA ? biggestChanges(reportRows(dimA.primary, a)) : [];
  const groups = areaReportGroups(area, sec?.key);
  const nReports = groups.reduce((s, g) => s + g.reports.length, 0);

  return (
    <div className="min-w-0" data-insights-area={`${area.group}:${area.key}`}>
      <div className="mb-1 text-xs text-slate-500">{m.name} › Insights › {groupName(area.group)}</div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">{area.label}</h1>
      <p className="mb-3.5 mt-0 text-slate-500">{plain(area.question)}</p>

      <div className="mb-3 flex flex-wrap gap-1.5" data-tour="insights-section-chips" data-insights-sections>
        <Link to={biHref(areaAddress(a, area))} aria-current={!sec ? "true" : undefined} data-insights-section=""
          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs text-slate-800"
          style={{ borderColor: !sec ? theme.accent : "#dde3e9", background: !sec ? theme.tint : "#eef2f5" }}>All sections</Link>
        {area.sections.map((s) => (
          <Link key={s.key} to={biHref(areaAddress(a, area, s.key))} aria-current={sec?.key === s.key ? "true" : undefined} data-insights-section={s.key}
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs text-slate-800"
            style={{ borderColor: sec?.key === s.key ? theme.accent : "#dde3e9", background: sec?.key === s.key ? theme.tint : "#eef2f5" }}>
            <ScoreDot score={s.score} />{s.label} <b className="font-medium">{s.score ?? "—"}</b>
          </Link>
        ))}
      </div>

      <FilterBar a={a} dims={dims} seriesLen={seriesLen} />
      <FilterChips a={a} filters={filters} />

      <Panel title={`Insights for ${sec ? sec.label : area.label}`} sub="From your data, the way a consultant would read it" className="mb-3" tour="insights-box">
        <InsightColumns a={a} ins={ins} emptyWell="Nothing stands out yet." emptyFocus="Nothing needs you here." />
      </Panel>

      <div className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5" data-tour="insights-kpis">
        <Link to={biHref(areaAddress(a, area, sec?.key))} data-insights-kpi="score" className="block rounded-[10px] p-3 text-left" style={{ background: theme.tint }}>
          <div className="text-xs text-slate-500">{sec ? sec.label : area.label} score</div>
          <div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{(sec ? sec.score : area.score) ?? "—"}</div>
          {sec ? <Delta pct={sec.movementPct} good={sec.movementPct == null ? null : sec.movementPct >= 0} suffix="since last month" /> : <PointsDelta score={area.score} prior={area.prior} />}
        </Link>
        {tiles.map((t) => <KpiTileView key={t.key} a={a} area={area} t={t} />)}
      </div>
      {filters.length > 0 && <p className="-mt-1 mb-3 text-xs text-slate-500" data-insights-tiles-note>The score and tiles are for the whole area: the data does not split them by {filters.map((f) => f.dim.label.toLowerCase()).join(" or ")} yet. The charts and reports below are filtered.</p>}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title={isT ? `${leadLabel} over time` : `${leadLabel}: history and projection`}
          sub={isT
            ? (cmpSeries ? `Solid line this period, dashed line ${COMPARE_LABEL[a.compare].toLowerCase()}` : win.note || "This period")
            : "Shaded band is the likely range"}>
          {trendChart}
        </Panel>
        {dimA && (
          <Panel title={dimA.primary.label} sub="Click a bar to filter the page"
            action={<Link to={biHref(reportAddress(a, area, dimA.primary))} className={lnk}>Open report ›</Link>}>
            <BarList rows={barRows} format={dimA.primary.format} color={pal[1]} hrefFor={toggle(dimA)} selected={a[dimA.param]} />
          </Panel>
        )}
        {dimB && (
          <Panel title={dimB.primary.label} sub={donutAsBars ? "Click a bar to filter the page" : "Click a slice to filter the page"}
            action={<Link to={biHref(reportAddress(a, area, dimB.primary))} className={lnk}>Open report ›</Link>}>
            {donutAsBars
              ? <BarList rows={donutRows} format={dimB.primary.format} color={pal[2]} hrefFor={toggle(dimB)} selected={a[dimB.param]} />
              : <Donut rows={donutRows} format={dimB.primary.format} colors={pal} hrefFor={toggle(dimB)} selected={a[dimB.param]} />}
          </Panel>
        )}
        {dimA && (
          <Panel title={isT ? "What changed most" : "Unusual changes and opportunities"} sub="Ranked by size of the change"
            action={<Link to={biHref(reportAddress(a, area, dimA.primary))} className={lnk}>Open report ›</Link>}>
            {changes.length ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[13px] tabular-nums">
                  <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="border-b border-slate-200 px-2 py-1.5 text-left font-medium">{dimA.label}</th>
                    <th className="border-b border-slate-200 px-2 py-1.5 text-right font-medium">This period</th>
                    <th className="border-b border-slate-200 px-2 py-1.5 text-right font-medium">Change</th>
                  </tr></thead>
                  <tbody>
                    {changes.map((r) => (
                      <tr key={r.name} style={a[dimA.param] === r.name ? { background: theme.tint } : undefined}>
                        <td className="border-b border-slate-100 px-2 py-1.5"><Link to={biHref(reportAddress(a, area, dimA.primary, r.name))} className="hover:underline">{r.name}</Link></td>
                        <td className="border-b border-slate-100 px-2 py-1.5 text-right">{fmt(r.cur, dimA.primary.format)}</td>
                        <td className="border-b border-slate-100 px-2 py-1.5 text-right" style={{ color: r.good ? DELTA_COLORS.up : DELTA_COLORS.down }}>{r.changePct! >= 0 ? "+" : ""}{r.changePct!.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="text-xs text-slate-500">Nothing to compare for this period: the compare window does not fit the data.</div>}
          </Panel>
        )}
      </div>
      {!dimA && <p className="mt-2 text-xs text-slate-500">This area's reports are lists without a monthly breakdown, so there is no bar or slice chart to draw.</p>}

      <ReportCatalog a={a} area={area} groups={groups} n={nReports} answers={answers} filters={filters} />
    </div>
  );
}

function ReportCatalog({ a, area, groups, n, answers, filters }: {
  a: BIAddress; area: AreaModel;
  groups: Array<{ section: AreaSectionModel; reports: DetailReport[] }>;
  n: number; answers: Record<string, string>; filters: ActiveFilter[];
}) {
  return (
    <section className="mt-3 rounded-[10px] border border-slate-200 bg-white px-3.5 py-3" data-tour="insights-report-catalog" data-insights-catalog>
      <h3 className="m-0 text-sm font-semibold text-slate-900">Every report in {area.label} ({n})</h3>
      <div className="text-xs text-slate-500">The detailed reports behind this dashboard. Each one opens with your filters, and every row in it opens its own detail.</div>
      {!n && <div className="mt-2 text-xs text-slate-500">No in-depth report for {a.section ? "this section" : "this area"} yet. A report appears here once a connected source sends line-by-line detail.</div>}
      {groups.map(({ section, reports }) => (
        <div key={section.key} className="mt-2.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">{section.label}</div>
          <div className="mt-1.5 grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5">
            {reports.map((r) => <ReportCard key={r.id} a={a} area={area} r={r} answer={answers[r.id]} filters={filters} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

function ReportCard({ a, area, r, answer, filters }: { a: BIAddress; area: AreaModel; r: DetailReport; answer?: string; filters: ActiveFilter[] }) {
  const rows = reportRows(r, a, filters);
  const top = rows.filter((x) => x.cur != null).sort((x, y) => (y.cur! - x.cur!))[0];
  const deep = useMemo(() => safeDeep(r), [r]);
  const callout = deep?.opportunities.find((o) => o.total > 0);
  const note = reportNotesFor(r.id)?.about || answer || "";
  return (
    <Link to={biHref(reportAddress(a, area, r))} data-insights-report-card={r.id} className="block rounded-[10px] border border-slate-200 bg-white p-3 text-left hover:border-slate-400">
      <div className="font-semibold text-slate-900">{plain(r.label)}</div>
      {note && <div className="text-xs text-slate-500">{plain(note)}</div>}
      <div className="mt-1.5 text-xs text-slate-500">
        {top
          ? <>Top {r.itemLabel.toLowerCase()}: <b className="text-slate-900">{top.name}</b> ({fmt(top.cur, r.format)})</>
          : <>{rows.length} {pluralize(r.itemLabel, rows.length)}</>}
        {callout && <> · <span style={{ color: DELTA_COLORS.down }}>{plain(callout.title)} ({callout.total})</span></>}
      </div>
    </Link>
  );
}

function safeDeep(r: DetailReport): DeepReportData | null {
  try { return deriveDeepReport(r, deepConfigFor(r.id)); } catch { return null; }
}

// ── a report ────────────────────────────────────────────────────────────────

type SortKey = "name" | "cur" | "prev" | "changePct";

function ReportView({ m, a, area, report, answers }: { m: ProductInsightsModel; a: BIAddress; area: AreaModel; report: DetailReport; answers: Record<string, string> }) {
  const pal = chartPalette(m.product);
  const theme = themeOf(m.product);
  const dims = useMemo(() => areaDimensions(area), [area]);
  const filters = activeFilters(dims, a);
  const cfg = deepConfigFor(report.id);
  const deep = useMemo(() => safeDeep(report), [report]);
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "cur", dir: -1 });
  const rows = reportRows(report, a, filters);
  const total = reportTotal(report, rows, cfg?.noTotal);
  const sorted = rows.slice().sort((x, y) => {
    const xv = x[sort.k], yv = y[sort.k];
    if (xv == null && yv == null) return 0;
    if (xv == null) return 1;
    if (yv == null) return -1;
    return (xv > yv ? 1 : xv < yv ? -1 : 0) * sort.dir;
  });
  const hasSeries = rows.some((r) => r.cur != null);
  const best = rows.filter((r) => r.cur != null).sort((x, y) => (report.higherIsBetter ? y.cur! - x.cur! : x.cur! - y.cur!))[0];
  const sec = sectionOfReport(area, report.id);
  const top4 = rows.filter((r) => r.cur != null).sort((x, y) => y.cur! - x.cur!).slice(0, 4);
  const len = Math.max(0, ...top4.map((r) => r.history.length));
  const win = chartWindow(len, a.range);
  const labels = monthLabels(len || 12).slice(win.from);
  const bandOf = (v: number | null) => (cfg?.bands && v != null ? cfg.bands.find((b) => b.test(v))?.label ?? "" : "");
  const callouts = (deep?.opportunities || []).filter((o) => o.total > 0);
  const flagged = Object.entries(deep?.flags || {});
  const note = reportNotesFor(report.id)?.about || answers[report.id] || "";
  const cmpWord = a.compare === "prev" ? "Previous period" : "Last year";
  const th = (k: SortKey, label: string, right = false) => (
    <th className={`cursor-pointer whitespace-nowrap border-b border-slate-200 px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 ${right ? "text-right" : "text-left"}`}
      aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => setSort({ k, dir: sort.k === k ? (sort.dir === 1 ? -1 : 1) : -1 })} className="uppercase">{label}</button>
    </th>
  );
  const extraCols = !hasSeries ? feedColumns(report) : [];
  return (
    <div className="min-w-0" data-insights-report={report.id}>
      <div className="mb-1 text-xs text-slate-500">
        <Link to={biHref(areaAddress(a, area, a.section))} className="text-[#2f6fb3] hover:underline">{m.name} › Insights › {groupName(area.group)} › {area.label}</Link>
        {sec && <> › {sec.label}</>}
      </div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">{plain(report.label)}</h1>
      <p className="mb-3.5 mt-0 text-slate-500">{plain(note)}{note ? " " : ""}Your filters came with you.</p>
      <FilterBar a={a} dims={dims} seriesLen={areaSeriesLength(area)} />
      <FilterChips a={a} filters={filters} />

      <div className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
        {total && <div className="rounded-[10px] p-3" style={{ background: theme.tint }}><div className="text-xs text-slate-500">{total.label}{a.range > 1 ? ", a month on average" : ""}</div><div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{fmt(total.value, report.format)}</div></div>}
        {best && <div className="rounded-[10px] border border-slate-200 bg-white p-3"><div className="text-xs text-slate-500">Top {report.itemLabel.toLowerCase()}</div><div className="my-0.5 text-lg font-semibold text-slate-900">{best.name}</div></div>}
        <div className="rounded-[10px] border border-slate-200 bg-white p-3"><div className="text-xs text-slate-500">Rows in this report</div><div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{rows.length}</div></div>
      </div>

      {(callouts.length > 0 || flagged.length > 0) && (
        <section className="mb-3 rounded-[10px] border bg-white px-3.5 py-3" style={{ borderColor: DELTA_COLORS.down }} data-insights-needs-look>
          <h3 className="m-0 text-sm font-semibold text-slate-900">Needs a look: {[...callouts.map((c) => `${plain(c.title)} (${c.total})`), ...(flagged.length ? [`Flagged (${flagged.length})`] : [])].join(" · ")}</h3>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {[...callouts.flatMap((c) => c.items.slice(0, 3).map((it) => it.name)), ...flagged.slice(0, 3).map(([name]) => name)]
              .filter((v, i, arr) => arr.indexOf(v) === i)
              .map((name) => <Link key={name} to={biHref(reportAddress(a, area, report, name))} className={lnk}>{name} ›</Link>)}
          </div>
        </section>
      )}

      {top4.length > 0 && (
        <Panel title="Over time, top 4" className="mb-3" sub={win.note || undefined}
          action={<Link to={biHref(areaAddress(a, area, a.section))} className={lnk}>‹ Back to the dashboard</Link>}>
          <LineChart labels={labels} format={report.format}
            series={top4.map((r, i) => ({ label: r.name, data: r.history.slice(win.from), color: pal[i] }))} height={230} />
        </Panel>
      )}

      <Panel title={`Every ${report.itemLabel.toLowerCase()}`} sub="Click a column to sort. Click a row to open its detail." tour="insights-report-table">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px] tabular-nums" data-insights-table>
            <thead>
              <tr>
                {th("name", report.itemLabel)}
                {cfg?.bands && hasSeries && <th className="whitespace-nowrap border-b border-slate-200 px-2 py-1.5 text-left text-[11px] font-medium uppercase tracking-wider text-slate-500">Group</th>}
                {hasSeries && th("cur", "This period", true)}
                {hasSeries && th("prev", cmpWord, true)}
                {hasSeries && th("changePct", "Change", true)}
                {hasSeries && !rows.every((r) => r.share == null) && <th className="whitespace-nowrap border-b border-slate-200 px-2 py-1.5 text-right text-[11px] font-medium uppercase tracking-wider text-slate-500">Share</th>}
                {hasSeries && <th className="border-b border-slate-200 px-2 py-1.5 text-left text-[11px] font-medium uppercase tracking-wider text-slate-500">Trend</th>}
                {extraCols.map((c) => <th key={c.key} className="whitespace-nowrap border-b border-slate-200 px-2 py-1.5 text-left text-[11px] font-medium uppercase tracking-wider text-slate-500">{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.name} data-insights-row={r.name}>
                  <td className="border-b border-slate-100 px-2 py-1.5"><Link to={biHref(reportAddress(a, area, report, r.name))} className="text-[#2f6fb3] hover:underline">{r.name}</Link></td>
                  {cfg?.bands && hasSeries && <td className="border-b border-slate-100 px-2 py-1.5"><span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-px text-xs">{bandOf(r.history.filter((v) => v != null).slice(-1)[0] ?? null)}</span></td>}
                  {hasSeries && <td className="border-b border-slate-100 px-2 py-1.5 text-right">{fmt(r.cur, report.format)}</td>}
                  {hasSeries && <td className="border-b border-slate-100 px-2 py-1.5 text-right">{fmt(r.prev, report.format)}</td>}
                  {hasSeries && <td className="border-b border-slate-100 px-2 py-1.5 text-right" style={{ color: r.good == null ? undefined : r.good ? DELTA_COLORS.up : DELTA_COLORS.down }}>{r.changePct == null ? "—" : `${r.changePct >= 0 ? "+" : ""}${r.changePct.toFixed(1)}%`}</td>}
                  {hasSeries && !rows.every((x) => x.share == null) && <td className="border-b border-slate-100 px-2 py-1.5 text-right">{r.share == null ? "—" : `${r.share.toFixed(1)}%`}</td>}
                  {hasSeries && <td className="border-b border-slate-100 px-2 py-1.5"><Spark series={r.history} color={pal[1]} /></td>}
                  {extraCols.map((c) => <td key={c.key} className="border-b border-slate-100 px-2 py-1.5">{fmtExtra(r.item.extra?.[c.key], c.format)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <div className="mt-2 text-xs text-slate-500">No rows match the filters.</div>}
      </Panel>

      {deep && (
        <details className="mt-3 rounded-[10px] border border-slate-200 bg-white px-3.5 py-3" data-insights-full-analysis>
          <summary className="cursor-pointer text-sm font-semibold text-slate-900">The full analysis of this report <ChevronDown className="inline h-4 w-4 text-slate-400" /></summary>
          <div className="mt-3"><DeepReportView deep={deep} /></div>
        </details>
      )}
    </div>
  );
}

function feedColumns(report: DetailReport): Array<{ key: string; label: string; format: ValueFormat | "text" }> {
  if (report.columns?.length) return report.columns.map((c) => ({ key: c.key, label: c.label, format: c.format }));
  const keys: string[] = [];
  for (const it of report.items) for (const k of Object.keys(it.extra || {})) if (!keys.includes(k)) keys.push(k);
  return keys.map((k) => ({ key: k, label: k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " "), format: "text" as const }));
}

function fmtExtra(v: number | string | undefined, format: ValueFormat | "text"): string {
  if (v == null || v === "") return "—";
  if (format === "text" || typeof v === "string") return String(v);
  return fmt(v, format);
}

// ── a row's detail ──────────────────────────────────────────────────────────

function ItemView({ m, a, area, report, row }: { m: ProductInsightsModel; a: BIAddress; area: AreaModel; report: DetailReport; row: ReportRow | null; }) {
  const theme = themeOf(m.product);
  const pal = chartPalette(m.product);
  const name = a.item!;
  const dims = areaDimensions(area);
  const dim = dims.find((d) => d.label === report.itemLabel && d.values.includes(name));
  const it = report.items.find((x) => x.name === name);
  const hist = it ? itemHistory(report, it) : [];
  const proj = it ? itemProjection(report, it) : [];
  const labels = monthLabels(hist.length + proj.length || 12);
  const page = recordsPage(m.product as "arion" | "spark" | "oliver", area);
  const extras = Object.entries(it?.extra || {});
  const cmpWord = a.compare === "prev" ? "Previous period" : "Last year";
  const sec = sectionOfReport(area, report.id);
  return (
    <div className="min-w-0" data-insights-item-detail={name}>
      <div className="mb-1 text-xs text-slate-500">
        <Link to={biHref(areaAddress(a, area, a.section))} className="text-[#2f6fb3] hover:underline">{m.name} › Insights › {groupName(area.group)} › {area.label}</Link>
        {" › "}<Link to={biHref(reportAddress(a, area, report))} className="text-[#2f6fb3] hover:underline">{report.label}</Link>{" › "}{name}
      </div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">{name}</h1>
      <p className="mb-3.5 mt-0 text-slate-500">{report.itemLabel} in {report.label}{sec ? `, ${sec.label}` : ""}. Its trend, how it compares, and the records behind the number.</p>
      {!it && <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">This row is not in the report for this period.</div>}
      <div className="mb-3 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
        <div className="rounded-[10px] p-3" style={{ background: theme.tint }}>
          <div className="text-xs text-slate-500">This period{a.range > 1 ? ", a month on average" : ""}</div>
          <div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{fmt(row?.cur ?? null, report.format)}</div>
          <Delta pct={row?.changePct ?? null} good={row?.good ?? null} />
        </div>
        <div className="rounded-[10px] border border-slate-200 bg-white p-3">
          <div className="text-xs text-slate-500">{cmpWord}</div>
          <div className="my-0.5 text-[24px] font-semibold tabular-nums text-slate-900">{fmt(row?.prev ?? null, report.format)}</div>
        </div>
        {dim ? (
          <Link to={biHref({ ...areaAddress(a, area), [dim.param]: name })} data-insights-show-only className="block rounded-[10px] border border-slate-200 bg-white p-3 hover:border-slate-400">
            <div className="text-xs text-slate-500">Filter the dashboard</div>
            <div className="my-0.5 text-base font-semibold text-slate-900">Show only {name} ›</div>
          </Link>
        ) : (
          <div className="rounded-[10px] border border-dashed border-slate-300 bg-white p-3" data-insights-show-only-off>
            <div className="text-xs text-slate-500">Filter the dashboard</div>
            <div className="my-0.5 text-xs text-slate-500">{report.itemLabel} is not one of this area's filters, so it cannot narrow the dashboard yet.</div>
          </div>
        )}
      </div>
      <Panel title={`${name} over time`} className="mb-3" action={<Link to={biHref(reportAddress(a, area, report))} className={lnk}>‹ Back to {report.label}</Link>}>
        {hist.filter((v) => v != null).length >= 1
          ? <LineChart labels={labels} format={report.format}
              series={[
                { label: name, data: [...hist, ...proj.map(() => null)], color: pal[0], fill: theme.tint },
                ...(proj.length ? [{ label: "Projection", data: [...hist.slice(0, -1).map(() => null), hist[hist.length - 1] ?? null, ...proj], color: pal[0], dashed: true }] : []),
              ]} />
          : <div className="text-xs text-slate-500">This row is a list entry with no monthly numbers.</div>}
      </Panel>
      {extras.length > 0 && (
        <Panel title="Details" className="mb-3">
          <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-3 gap-y-1 text-[13px]">
            {extras.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-slate-500">{k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ")}</dt>
                <dd className="m-0 text-slate-900">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
      <Panel title="The records behind it" tour="insights-records">
        <p className="m-0 text-[13px] text-slate-700" data-insights-records-note>
          The Insights data holds the monthly numbers for this row, not the records behind them, so they are not listed here yet.
          {page && <> They are on <Link to={page.route} className="font-semibold text-[#2f6fb3] hover:underline">{page.label}</Link>, which opens the whole list (it cannot be filtered to this row from here yet).</>}
        </p>
      </Panel>
    </div>
  );
}

// ── the old catalogue address ───────────────────────────────────────────────

function CataloguePage({ m, a, answers, extras }: { m: ProductInsightsModel; a: BIAddress; answers: Record<string, string>; extras?: ReactNode }) {
  const navigate = useNavigate();
  const entries = reportEntries(m);
  const shown = entries.filter((e) => matchesSearch(e, a.q, answers));
  return (
    <div className="min-w-0">
      <div className="mb-1 text-xs text-slate-500">{m.name} › Insights</div>
      <h1 className="m-0 text-[22px] font-semibold text-slate-900">Every report</h1>
      <p className="mb-3 mt-0 text-slate-500">Every {m.name} report, searchable. Each one opens in its area under Trends or Intelligence.</p>
      {extras}
      <label className="mt-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <input type="search" value={a.q || ""} onChange={(e) => navigate(biHref({ ...a, q: e.target.value || undefined }), { replace: true })}
          placeholder="Search every report: a name, a question, an area" aria-label="Search every report" data-insights-search data-tour="insights-report-search"
          className="w-full border-0 bg-transparent text-sm outline-none" />
      </label>
      <div className="mt-2 text-xs text-slate-500">{a.q ? `${shown.length} of ${entries.length} reports match` : `${entries.length} ${entries.length === 1 ? "report" : "reports"}`}</div>
      <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {shown.map((e) => (
          <Link key={`${e.area.group}:${e.report.id}`} to={biHref(reportAddress(a, e.area, e.report))} data-insights-row={e.report.id} className="block px-4 py-2.5 hover:bg-slate-50">
            <div className="text-[13.5px] font-semibold text-slate-900">{plain(e.report.label)}</div>
            <div className="text-xs text-slate-500">{groupName(e.area.group)} › {e.area.label} › {e.section.label}{answers[e.report.id] ? ` · ${plain(answers[e.report.id])}` : ""}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

// ── one product's Insights ──────────────────────────────────────────────────

export function InsightsBIView({ data, address, answers, overviewExtras, catalogueExtras }: {
  data: ProductInsightsData;
  address: BIAddress;
  answers: Record<string, string>;
  overviewExtras?: ReactNode;
  catalogueExtras?: ReactNode;
}) {
  const m = data.model;
  const a = address;
  if (a.view === "overview") return <div className="mx-auto max-w-[1500px] p-1 pb-16" data-insights-product={m.product}><OverviewPage data={data} a={a} extras={overviewExtras} /></div>;
  if (a.view === "catalogue") return <div className="mx-auto max-w-[1500px] p-1 pb-16" data-insights-product={m.product}><CataloguePage m={m} a={a} answers={answers} extras={catalogueExtras} /></div>;
  const g = a.group || "trends";
  const areas = g === "intelligence" ? m.intelligence : m.trends;
  return <GroupPage m={m} a={a} areas={areas} answers={answers} />;
}

function GroupPage({ m, a, areas, answers }: { m: ProductInsightsModel; a: BIAddress; areas: AreaModel[]; answers: Record<string, string> }) {
  const gi = useMemo(() => groupInsights(areas), [areas]);
  const theme = themeOf(m.product);
  const area = findBIArea(m, a.group, a.area);
  const report = area && a.report ? area.sections.flatMap((s) => s.reports).find((r) => r.id === a.report) || null : null;
  let body: ReactNode;
  if (!area) body = <GroupLanding m={m} a={{ ...a, area: undefined }} areas={areas} gi={gi} />;
  else if (report && a.item) {
    const row = reportRows(report, a, []).find((r) => r.name === a.item) || null;
    body = <ItemView m={m} a={a} area={area} report={report} row={row} />;
  } else if (report) body = <ReportView m={m} a={a} area={area} report={report} answers={answers} />;
  else {
    body = (
      <>
        {a.report && <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">That report has nothing to show for this period yet, so its area is open instead.</div>}
        <AreaDashboard m={m} a={a} area={area} gi={gi} answers={answers} />
      </>
    );
  }
  return (
    <div className="mx-auto max-w-[1500px] p-1 pb-16" data-insights-product={m.product} data-insights-group={a.group}>
      <div className="grid grid-cols-1 gap-4 min-[900px]:grid-cols-[230px_minmax(0,1fr)]">
        <AreaList model={m} a={a} areas={areas} gi={gi} theme={theme} />
        {body}
      </div>
    </div>
  );
}

export default InsightsBIView;
