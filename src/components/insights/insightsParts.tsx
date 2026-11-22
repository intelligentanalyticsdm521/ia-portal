// insightsParts — the pieces every IA Insights page draws with: the score
// ring, the change badge, "why this score", the report card with its real
// 12-month bars, and the data-point rows behind a section score.
//
// They were TrendDashboardView's (Brandon 2026-07-24 / 07-26). The redesign of
// 23 Oct 2026 (SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23) keeps every one of
// them and replaces only the drill-down around them: TrendDashboardView kept
// the area, section and report in component state with "back to" links, so
// nothing had an address and Back left Insights. InsightsPage puts each one on
// a tab whose address is shareable and survives a refresh and Back.

import { useState } from "react";
import { ChevronRight, ChevronLeft, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { LineChart, BarChart, Donut, Gauge, StatBlock } from "../iainsights/SectionVisuals";
import type { SectionScore, DataPointScore, ValueFormat } from "../../analytics/scoring";
import { scoreDataPoint, fmtMoney } from "../../analytics/scoring";
import { itemMom, pluralize, type DetailReport } from "../../analytics/detail";
import { BAND_DOT_COLORS } from "../../config/chartPalette";

// ── formatting ──
export function formatValue(v: number | string | null, format: ValueFormat): string {
  if (v == null || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v);
  if (!isFinite(n)) return String(v);
  switch (format) {
    case "percent":  return `${n.toFixed(n < 10 ? 1 : 0)}%`;
    case "position": return n.toFixed(1);
    case "rating":   return n.toFixed(2);
    case "ms":       return n >= 1000 ? `${(n / 1000).toFixed(1)}s` : `${Math.round(n)}ms`;
    case "score":    return String(Math.round(n));
    case "count":    return n > 0 && n < 1 ? "under 1" : Math.round(n).toLocaleString("en-US");
    case "currency": return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`;
    case "money":    return fmtMoney(n);
    default:         return n >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
                            : Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
}

export function band(score: number | null): { color: string; bg: string; label: string } {
  if (score == null) return { color: "#94a3b8", bg: "#f1f5f9", label: "—" };
  if (score >= 80) return { color: "#15803d", bg: "#f0fdf4", label: "Excellent" };
  if (score >= 65) return { color: "#4d7c0f", bg: "#f7fee7", label: "Good" };
  if (score >= 45) return { color: "#b45309", bg: "#fffbeb", label: "Fair" };
  return { color: "#b91c1c", bg: "#fef2f2", label: "Needs work" };
}

/**
 * The score-band dot (IA Insights BI, 1 Nov 2026): the same bands as band(),
 * drawn green, yellow, orange and red as on the approved mockups.
 */
export function bandDotColor(score: number | null): string {
  switch (band(score).label) {
    case "Excellent": return BAND_DOT_COLORS.green;
    case "Good": return BAND_DOT_COLORS.yellow;
    case "Fair": return BAND_DOT_COLORS.orange;
    case "Needs work": return BAND_DOT_COLORS.red;
    default: return BAND_DOT_COLORS.none;
  }
}

export function ScoreRing({ score, size = 56 }: { score: number | null; size?: number }) {
  const b = band(score);
  const stroke = 5, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = score == null ? 0 : score;
  return (
    <svg width={size} height={size} className="flex-shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={b.color} strokeWidth={stroke}
        strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central"
        fontSize={size * 0.32} fontWeight={700} fill={b.color}>{score == null ? "—" : score}</text>
    </svg>
  );
}

export function MoMBadge({ pct, small }: { pct: number | null; small?: boolean }) {
  if (pct == null) return <span className={`text-slate-400 ${small ? "text-[10px]" : "text-xs"}`}>—</span>;
  const flat = Math.abs(pct) < 1;
  const Icon = flat ? Minus : pct > 0 ? TrendingUp : TrendingDown;
  const tone = flat ? "text-slate-500 bg-slate-100" : pct > 0 ? "text-green-700 bg-green-50" : "text-red-700 bg-red-50";
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold ${tone} ${small ? "text-[10px]" : "text-xs"}`}>
      <Icon className={small ? "h-3 w-3" : "h-3.5 w-3.5"} />{pct > 0 ? "+" : ""}{pct.toFixed(0)}%
    </span>
  );
}

/** The data point's chosen visual, degrading gracefully when data is thin. */
export function DataPointVisual({ dp }: { dp: DataPointScore }) {
  const clean = dp.series.filter((v): v is number => v != null && isFinite(v));
  const positive = dp.movementPct == null ? true : (dp.higherIsBetter ? dp.movementPct >= 0 : dp.movementPct >= 0);
  const n = dp.current ?? 0;
  const bounded = dp.format === "rating" ? (n / 5) * 100 : dp.format === "percent" ? Math.min(100, n) : n;
  const wants = dp.visual;
  const hasSeries = clean.length >= 2;
  if ((wants === "line" || wants === "bar") && hasSeries) {
    return wants === "line" ? <LineChart points={clean} positive={dp.movementPct == null ? true : dp.movementPct >= 0} />
                            : <BarChart points={clean} positive={dp.movementPct == null ? true : dp.movementPct >= 0} />;
  }
  if (wants === "donut" && isFinite(n)) return <Donut pct={bounded} positive={positive} />;
  if (wants === "gauge" && isFinite(n)) return <Gauge pct={bounded} positive={positive} />;
  return <StatBlock display={formatValue(dp.current, dp.format)} positive={positive} />;
}

// ── report-card mini chart: the REAL aggregate series, visible before the
// click (Brandon 2026-07-26 — "should show like Keyword Movement with a bar
// or line graph showing the real metrics"). Averaged formats (position/
// percent/rating/score) average across items; counts/currency sum. Feed
// reports preview their top rows instead.
export const AVG_FORMATS = new Set(["percent", "position", "rating", "score"]);

/** The report's one honest monthly series: average across items for rate-like
 *  formats (position/percent/rating/score), sum for counts and currency. */
export function aggregateReportSeries(report: DetailReport): Array<number | null> | null {
  const trendItems = report.items.filter((it) => (it.series?.filter((v) => v != null).length ?? 0) >= 2);
  if (!trendItems.length) return null;
  const len = Math.max(...trendItems.map((it) => it.series.length));
  const isAvg = AVG_FORMATS.has(report.format);
  const agg: Array<number | null> = [];
  for (let m = 0; m < len; m++) {
    const vals = trendItems.map((it) => it.series[m]).filter((v): v is number => v != null && isFinite(v));
    agg.push(vals.length ? (isAvg ? vals.reduce((s, v) => s + v, 0) / vals.length : vals.reduce((s, v) => s + v, 0)) : null);
  }
  return agg;
}

/** Overall report score — the report's aggregate series through the SAME
 *  Movement+Level engine that scores every data point, so report, section,
 *  and area scores all reconcile (Brandon 2026-07-26: every detail report
 *  listed with its overall score). Null for feed reports with no series. */
export function scoreReport(report: DetailReport): { score: number | null; momPct: number | null } {
  const agg = aggregateReportSeries(report);
  if (!agg || agg.filter((v) => v != null).length < 2) return { score: null, momPct: null };
  const s = scoreDataPoint({
    key: report.id, label: report.label, what: "",
    series: agg, higherIsBetter: report.higherIsBetter,
    format: report.format as ValueFormat, visual: "line", weight: 1,
  } as any);
  return { score: s.score, momPct: s.movementPct };
}

/** Last two real values of a series — for "7 → 15" mover copy. */
function lastTwo(series: Array<number | null> | undefined): [number, number] | null {
  if (!series) return null;
  const real: number[] = [];
  for (let i = series.length - 1; i >= 0 && real.length < 2; i--) {
    const v = series[i];
    if (v != null && isFinite(v)) real.unshift(v);
  }
  return real.length === 2 ? [real[0], real[1]] : null;
}

/** Human mover copy: positions read as "#7 → #15", everything else as ±%.
 *  A percent on a ranking position means nothing to a business owner. */
export function moverText(it: { name: string; series?: Array<number | null> }, report: DetailReport): { text: string; good: boolean } | null {
  const m = itemMom(it as any);
  if (m == null) return null;
  const good = report.higherIsBetter ? m >= 0 : m < 0;
  if (report.format === "position") {
    const lt = lastTwo(it.series);
    if (lt) return { text: `${it.name} #${Math.round(lt[0])} → #${Math.round(lt[1])}`, good };
  }
  return { text: `${it.name} ${m > 0 ? "+" : ""}${m.toFixed(0)}%`, good };
}

/** "Why this score" — the section page has to read like a report you'd hand
 *  a client (Brandon 2026-07-26): name the number, name what dragged it,
 *  name what held it up, in plain English with the real values. */
export function sectionStory(sec: SectionScore): Array<{ tone: "good" | "bad" | "info"; text: string }> {
  const out: Array<{ tone: "good" | "bad" | "info"; text: string }> = [];
  if (sec.score == null) return out;
  const measured = sec.dataPoints.filter((dp) => !dp.unmeasured && dp.movementPct != null);
  const isBad = (dp: DataPointScore) => (dp.higherIsBetter ? dp.movementPct! < 0 : dp.movementPct! > 0);
  const drag = measured.filter(isBad).sort((a, b) => Math.abs(b.movementPct!) * b.weight - Math.abs(a.movementPct!) * a.weight)[0];
  const lift = measured.filter((dp) => !isBad(dp)).sort((a, b) => Math.abs(b.movementPct!) * b.weight - Math.abs(a.movementPct!) * a.weight)[0];

  const dir = sec.movementPct == null ? "" : sec.movementPct < -0.5 ? ` and slipped ${Math.abs(sec.movementPct).toFixed(0)}% vs last month` : sec.movementPct > 0.5 ? ` and gained ${sec.movementPct.toFixed(0)}% vs last month` : ` and is flat vs last month`;
  out.push({ tone: "info", text: `${sec.label} scores ${sec.score}: ${band(sec.score).label.toLowerCase()}${dir}.` });

  if (drag) {
    const from = drag.priorMonth != null ? formatValue(drag.priorMonth, drag.format) : null;
    const to = drag.current != null ? formatValue(drag.current, drag.format) : null;
    // Movement is 3-month smoothed; when last month's literal value matches
    // the current one, "(10,438 → 10,438)" reads absurd — drop it.
    const vals = from && to && from !== to ? ` (${from} → ${to})` : "";
    out.push({ tone: "bad", text: `The biggest drag is ${drag.label}, ${drag.higherIsBetter ? "down" : "up"} ${Math.abs(drag.movementPct!).toFixed(0)}% this month${vals}: it carries ${Math.round(drag.weight * 100)}% of this score.` });
  }
  if (lift) {
    const flat = Math.abs(lift.movementPct!) < 1;
    const vals = lift.current != null ? ` at ${formatValue(lift.current, lift.format)}` : "";
    out.push({ tone: "good", text: `${flat ? "Holding steady" : "Working in your favor"}: ${lift.label}${vals}${flat ? "" : ` (${lift.higherIsBetter ? "up" : "improved"} ${Math.abs(lift.movementPct!).toFixed(0)}%)`}.` });
  } else if (drag) {
    out.push({ tone: "bad", text: `Nothing in this section improved this month: the reports below show exactly which items are sliding.` });
  }
  return out;
}

export function MiniReportChart({ report }: { report: DetailReport }) {
  const agg = aggregateReportSeries(report);
  if (!agg) {
    return (
      <div className="space-y-0.5">
        {report.items.slice(0, 3).map((it, i) => (
          <div key={i} className="flex items-center justify-between text-[11px] text-slate-600">
            <span className="truncate">{it.name}</span>
            {it.extra && <span className="text-slate-400 flex-shrink-0 ml-2">{String(Object.values(it.extra)[0] ?? "")}</span>}
          </div>
        ))}
      </div>
    );
  }
  const shown = agg.slice(-12);
  const clean = shown.filter((v): v is number => v != null);
  if (clean.length < 2) return null;
  const first = clean[0], last = clean[clean.length - 1];
  const improving = report.higherIsBetter ? last >= first : last <= first;
  const color = improving ? "#16a34a" : "#dc2626";
  const max = Math.max(...clean), min = Math.min(...clean, 0);
  const H = 56, W = 240, gap = 2;
  const bw = (W - gap * (shown.length - 1)) / shown.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }} preserveAspectRatio="none" aria-hidden="true">
      {shown.map((v, i) => {
        if (v == null) return null;
        const h = Math.max(2, ((v - min) / (max - min || 1)) * (H - 4));
        const isLast = i === shown.length - 1;
        return <rect key={i} x={i * (bw + gap)} y={H - h} width={bw} height={h} rx={1.5}
          fill={isLast ? color : "#cbd5e1"} opacity={isLast ? 1 : 0.85} />;
      })}
    </svg>
  );
}

// ── data point detail row (the deepest level) ──
export function DataPointDetail({ dp }: { dp: DataPointScore }) {
  const [open, setOpen] = useState(false);
  if (dp.unmeasured) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <div className="text-sm font-semibold text-slate-900">{dp.label}</div>
        <p className="text-[11px] text-amber-700 mt-0.5">{dp.unmeasured.reason}</p>
      </div>
    );
  }
  const positive = dp.movementPct == null ? true : dp.movementPct >= 0;
  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 rounded-lg">
        <DataPointVisual dp={dp} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-900">{dp.label}</span>
            <MoMBadge pct={dp.movementPct} small />
            <span className="text-[10px] text-slate-400">{Math.round(dp.weight * 100)}% of section</span>
            {dp.levelKind && <span className="text-[10px] text-slate-400">· vs {dp.levelKind}</span>}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900 tabular-nums">{formatValue(dp.current, dp.format)}</span>
            {dp.priorMonth != null && <span className="text-[11px] text-slate-400">from {formatValue(dp.priorMonth, dp.format)}</span>}
          </div>
          {dp.what && <p className="mt-1 text-xs text-slate-500 leading-relaxed">{dp.what}</p>}
        </div>
        {open ? <ChevronLeft className="h-4 w-4 text-slate-400 rotate-90" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/60 rounded-b-lg text-[11px] text-slate-600 space-y-2">
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>Movement score <b className="text-slate-800">{dp.movementScore}</b></span>
            {dp.levelScore != null && <span>Level score <b className="text-slate-800">{Math.round(dp.levelScore)}</b> ({dp.levelKind})</span>}
            <span>Combined <b className="text-slate-800">{dp.score}</b></span>
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-slate-400 mb-1">12-month trend</div>
            <div className="flex items-end gap-0.5 h-10">
              {dp.series.map((v, i) => {
                const clean = dp.series.filter((x): x is number => x != null);
                const max = Math.max(...clean, 1), min = Math.min(...clean, 0);
                const h = v == null ? 0 : ((v - min) / (max - min || 1)) * 100;
                const last = i === dp.series.length - 1;
                return <div key={i} title={v == null ? "" : formatValue(v, dp.format)} className="flex-1 rounded-sm" style={{ height: `${Math.max(4, h)}%`, background: last ? (positive ? "#16a34a" : "#dc2626") : "#cbd5e1" }} />;
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function InsightRow({ n, insight, rec, accent }: { n: number; insight: string; rec: string; accent: string }) {
  return (
    <div className="flex gap-3 mb-3 last:mb-0">
      <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: accent }}>{n}</div>
      <div className="min-w-0">
        <p className="text-[12px] text-slate-200 leading-relaxed">{insight}</p>
        <p className="mt-1 text-[11px] leading-relaxed flex gap-1.5" style={{ color: accent }}>
          <span className="font-bold flex-shrink-0">→</span><span>{rec}</span>
        </p>
      </div>
    </div>
  );
}
