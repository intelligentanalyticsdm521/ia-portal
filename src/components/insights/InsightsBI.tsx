// InsightsBI — the IA Insights pages for ARION, SPARK and OLIVER, v2: a BI
// tool, built to knowledge-base/walks/MOCKUP_INSIGHTS_BI_v2_2026-11-11.html,
// approved by Brandon 11 Nov 2026 with five changes (MASTER_TRACKER, "BRANDON
// APPROVED Insights BI v2 mockup ... WITH CHANGES"):
//   1. mobile friendly: on a phone the KPI band swipes, the visuals stack and
//      the page scrolls; a desktop page never scrolls;
//   2. Doing well and Focus, 3 to 5 each, are a big section of the page (the
//      "IDA says" panel), not small cards;
//   3. each item opens "What this means": what the number is and what the
//      change means, in plain words (analytics/metricGuide);
//   4. Focus items say what to do: "Try a small change" and "Revisit your strategy";
//   5. every chart and every report has "What is this?" and a one-line product
//      note on whether the number is doing well or badly.
//
//   level 1  Overview / Trends / Intelligence: slicer bar, KPI band, IDA says,
//            six visuals, cross-filter on click
//   level 2  one area: its KPIs, IDA says for the area, six visuals
//   level 3  one report as a full table: sort, search, filter, export, with
//            every report of the area (or of every area) on the left
//
// Every number is the scored dashboards and detail payloads the Insights pages
// already load (analytics/insightsData). The addresses and the links drawn are
// analytics/insightsBI's; test/insights-bi.test.mjs walks them.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, HelpCircle, Lock, X } from "lucide-react";
import type { ProductInsightsData } from "../../analytics/insightsData";
import type { AreaGroup, AreaModel, InsightsProduct, ProductInsightsModel } from "../../analytics/insightsNav";
import { reportEntries } from "../../analytics/insightsNav";
import { categoryChips, categoryOf, extraCategoryOf, loadSelectedCategories, passesCategories, saveSelectedCategories, toggleCategory } from "../../analytics/reportCategories";
import type { DetailReport } from "../../analytics/detail";
import type { ValueFormat } from "../../analytics/scoring";
import { noScoreNeeds } from "../../lib/noScoreWhy";
import { basisNote, pointVerb } from "../../lib/stellaPeriod";
import { deriveDeepReport, monthLabels, type DeepReportData } from "../../analytics/deepReport";
import { deepConfigFor } from "../../analytics/deepConfigs";
import { reportNotesFor } from "../../analytics/reportNotes";
import { CHART_HELP, guideFor, plainWords, productNote, scoreNote, type ChartKind } from "../../analytics/metricGuide";
import {
  AGAINST, COMPARE_LABEL, FACT_GUIDE, RANGES, RANGE_LABEL, RANGE_SHORT, TARGETS,
  activeFilters, areaAddress, areaDataPoints, areaDimensions, areaKpis, areaReportGroups, areaReportCount,
  areaVisuals, backFromArea, biHref, catalogueAddress, catalogueReport, compareFits, findBIArea, findDataPoint, findReport,
  fmtValue, groupAddress, groupInsights, groupVisuals, insightHeadline, insightKpi, insightMeaning, insightReport, insightTarget,
  kpiAgainst, kpiChange, kpiOf, levelOf, modelDeltaShort, NEAR_ZERO_PCT, modelSeriesLength, overviewAddress, overviewKpiKeys, overviewVisuals, panelInsights, projectionOf,
  areaBlankLabel, recordsPage, reportAddress, reportHeadline, reportName, reportRows, reportTotal, sectionOfReport, sectionReport, sharesHomeKey, tabLinks, trailingGap, unusualMonths,
  kpiValueWords, windowSentence, PRODUCT_SCORE_HELP, kpiTileName, kpiAverageNote, kpiPeriodNote, kpiShownValue, kpiBaseLabel, kpiWindowLabel, groupKpis, modelKindOf,
  type ActiveFilter, type AreaInsights, type BIAddress, type BIInsight, type BIProduct, type Dimension, type Kpi,
  type ReportRow, type VisualSpec,
} from "../../analytics/insightsBI";
import { BI_COMPARE_GRAY, BI_DATA_COLORS, DELTA_COLORS, INSIGHT_COLORS } from "../../config/chartPalette";
import { brandColor } from "../../config/brand";
import { IDA_NAME } from "../../lib/askIda";
import { bandDotColor } from "./insightsParts";
import { DeepReportView } from "./DeepReportView";
import { DataTable, type Column } from "../oliver/ui/DataTable";
import { useIntelligenceLock } from "./InsightsPage";
import { BarList, Bullet, Columns, Donut, Funnel, LineChart, Measured, Movers, Spark, type BarItem, type LineSeries } from "./biCharts";

// ── chrome: the brand of the address (IA chrome on the IA address, IDA chrome on IDA) ──

const ACCENT = brandColor("#EF6C33");
const ACCENT_TINT = brandColor("#EF6C331A");
const CHROME = brandColor("#0C4A60");
const LINE = "#E2E6EF";
const MUTED = "#7A8397";
const SLATE = "#5A6478";
const INK = "#0B1020";
// The callout panel is the AI talking: "IDA says" on every address (approved
// mockup MOCKUP_INSIGHTS_BI_v2_2026-11-11). It read "IA says" on the IA
// address because it took the platform's short name (D-ARION-INSIGHTS-IA-SAYS, 20 Nov 2026).
const WHO = IDA_NAME;

type Mode = "phone" | "tablet" | "desk";
type Tone = "good" | "bad" | "flat" | "none";

const toneColor = (t: Tone) => (t === "good" ? INSIGHT_COLORS.wellText : t === "bad" ? INSIGHT_COLORS.focus : SLATE);
const groupName = (g: AreaGroup) => (g === "intelligence" ? "Intelligence" : "Trends");

/**
 * Month names for a series of n months ending this month, short and with the
 * year. `named` (STELLA's picked month: the server's own labels, oldest first)
 * wins when it holds the months.
 */
function monthsBack(n: number, named?: string[]): { short: string[]; long: string[] } {
  if (named && named.length >= n) {
    const s = named.slice(-n);
    return { short: s.map((x) => x.replace(/\s*'\d\d$/, "")), long: s };
  }
  const short = monthLabels(Math.min(n, 12)).slice(-n);
  const now = new Date();
  const long: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    long.push(d.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }));
  }
  while (short.length < n) short.unshift("");
  return { short, long };
}

const pctText = (p: number | null | undefined) => (p == null || !isFinite(p) ? "" : `${Math.abs(p) < 10 ? Math.abs(p).toFixed(1) : Math.abs(p).toFixed(0)}%`);

/**
 * The change on a KPI tile: points for percent and score numbers, % for the
 * rest; the same number Doing well, Focus, the trend popup and Biggest changes
 * show (kpiChange). Intelligence tiles show the model's own move.
 */
function deltaText(k: Kpi): string {
  if (k.changePct == null) return "";
  if (k.area?.group === "intelligence") return modelDeltaShort(k.changePct);
  return kpiChange(k).short;
}

// ── the one-screen layout ───────────────────────────────────────────────────

/**
 * Desktop: the page is exactly the height of the window below the header, and
 * never scrolls (Brandon, 10 Nov 2026). A phone, a tablet or a short window
 * keeps the normal page scroll (his change 1, 11 Nov 2026).
 */
function useLayout(ref: React.RefObject<HTMLDivElement | null>, level: number): { mode: Mode; height: number | null; width: number } {
  const [st, setSt] = useState<{ mode: Mode; height: number | null; width: number }>({ mode: "desk", height: null, width: 1400 });
  useEffect(() => {
    const read = () => {
      if (typeof window === "undefined") return;
      const w = window.innerWidth, vh = window.innerHeight;
      const el = ref.current;
      const main = el?.closest("main");
      const top = el ? el.getBoundingClientRect().top + (main ? main.scrollTop : 0) : 0;
      const cw = el ? el.getBoundingClientRect().width : w;
      const mode: Mode = w < 768 ? "phone" : w >= 1100 && vh >= 640 && cw >= 900 ? "desk" : "tablet";
      setSt({ mode, height: mode === "desk" ? Math.max(560, Math.floor(vh - Math.max(0, top) - 12)) : null, width: cw });
    };
    read();
    window.addEventListener("resize", read);
    // D-PBP-S6-INSIGHTS-NARROW (29 Nov 2026): the page gets narrower without the window changing when the Ask IDA
    // panel opens beside it. Read only on a window resize, it kept the computer's three-column layout in about 600px
    // and the Score by product labels were cut to "AR...", "SP...". Watching the page's own box re-reads it.
    const el = ref.current;
    const ro = typeof ResizeObserver !== "undefined" && el ? new ResizeObserver(() => read()) : null;
    if (ro && el) ro.observe(el);
    return () => { window.removeEventListener("resize", read); ro?.disconnect(); };
  }, [ref, level]);
  return st;
}

// ── tooltip: one for the page, reading data-tip="Title|line|line" ───────────

function Tooltip({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const move = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.("[data-tip]");
      const s = t?.getAttribute("data-tip");
      if (!s) { setTip((p) => (p ? null : p)); return; }
      setTip({ x: e.clientX, y: e.clientY, lines: s.split("|") });
    };
    const leave = () => setTip(null);
    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); };
  }, [root]);
  if (!tip) return null;
  const left = Math.min((typeof window !== "undefined" ? window.innerWidth : 1200) - 290, tip.x + 14);
  const top = tip.y + 16 + 90 > (typeof window !== "undefined" ? window.innerHeight : 800) ? tip.y - 70 : tip.y + 16;
  return (
    <div role="tooltip" className="pointer-events-none fixed z-[80] max-w-[280px] rounded-lg px-2.5 py-2 text-xs leading-snug text-white shadow-lg" style={{ left, top, background: "#0F1630" }}>
      <div className="font-semibold">{tip.lines[0]}</div>
      {tip.lines.slice(1).map((l, i) => <div key={i} className="text-[#D6DBF0]">{l}</div>)}
    </div>
  );
}

// ── popups ──────────────────────────────────────────────────────────────────

function Popup({ title, onClose, children, label, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; label: string; wide?: boolean }) {
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    box.current?.focus();
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-[rgba(15,22,48,0.45)] sm:items-center sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} data-bi-popup={label}
        className={`max-h-[88vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl outline-none sm:rounded-2xl ${wide ? "sm:max-w-[640px]" : "sm:max-w-[560px]"}`}>
        <div className="mb-3 flex items-start gap-3">
          <h2 className="m-0 min-w-0 flex-1 text-[17px] font-semibold leading-snug text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PopSection({ heading, children, tour }: { heading: string; children: ReactNode; tour?: string }) {
  return (
    <section className="mb-4" data-tour={tour}>
      <h3 className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{heading}</h3>
      <div className="text-[13.5px] leading-relaxed text-slate-800">{children}</div>
    </section>
  );
}

function NoteLine({ note, className = "" }: { note: { text: string; tone: Tone }; className?: string }) {
  return (
    <div className={`flex min-w-0 items-center gap-1.5 text-[11.5px] ${className}`} data-bi-note={note.tone}>
      <span aria-hidden="true" className="inline-block h-[7px] w-[7px] flex-shrink-0 rounded-full" style={{ background: note.tone === "good" ? INSIGHT_COLORS.well : note.tone === "bad" ? INSIGHT_COLORS.focusMark : BI_COMPARE_GRAY }} />
      <span className="min-w-0 truncate" style={{ color: toneColor(note.tone) }} title={note.text}>{note.text}</span>
    </div>
  );
}

function MeaningPopup({ it, product, a, onClose, actionsFirst, onTrend }: { it: BIInsight; product: string; a: BIAddress; onClose: () => void; actionsFirst?: boolean; onTrend: (k: Kpi) => void }) {
  const mean = insightMeaning(it, product, a);
  const actions = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (actionsFirst) actions.current?.scrollIntoView({ block: "start" }); }, [actionsFirst]);
  const focus = it.kind !== "well";
  const report = insightReport(a, it);
  // On the item's own area page, See the numbers opens its trend here (a link to this page went nowhere).
  const target = insightTarget(a, it);
  const k = insightKpi(it, a);
  const fact = it.report ? FACT_GUIDE[it.report.id] : undefined;
  const small = fact?.small || mean.guide.small;
  const strategy = fact?.strategy || mean.guide.strategy;
  const tag = it.kind === "major" ? "Major focus" : it.kind === "focus" ? "Focus" : "Doing well";
  const tagColor = it.kind === "major" ? INSIGHT_COLORS.major : it.kind === "focus" ? INSIGHT_COLORS.focus : INSIGHT_COLORS.wellText;
  return (
    <Popup label="What this means" onClose={onClose} title={<><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider" style={{ color: tagColor }}>{tag} · {it.area.label}</span>{mean.title}</>}>
      <PopSection heading="What it is" tour="insights-meaning-what">
        {mean.what && <p className="m-0 mb-1.5 font-medium">{mean.what}</p>}
        {mean.why && <p className="m-0">{mean.why}</p>}
      </PopSection>
      <PopSection heading="What the change means">
        {mean.change.map((c, i) => <p key={i} className="m-0 mb-1.5">{c}</p>)}
      </PopSection>
      {focus ? (
        <div ref={actions} data-tour="insights-actions">
          <h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">What to do about it</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border p-3" style={{ borderColor: INSIGHT_COLORS.focusFill, background: INSIGHT_COLORS.focusTint }} data-bi-action="small">
              <div className="mb-1 text-[12px] font-semibold" style={{ color: INSIGHT_COLORS.major }}>Try a small change</div>
              <div className="text-[13px] leading-relaxed text-slate-800">{small}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3" data-bi-action="strategy">
              <div className="mb-1 text-[12px] font-semibold text-slate-900">Revisit your strategy</div>
              <div className="text-[13px] leading-relaxed text-slate-800">{strategy}</div>
            </div>
          </div>
        </div>
      ) : (
        <PopSection heading="Keep it going"><p className="m-0">{mean.keep}</p></PopSection>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {target
          ? <Link to={target} onClick={onClose} className="rounded-lg px-3 py-2 text-[13px] font-semibold text-white" style={{ background: ACCENT }} data-bi-see="area">See the numbers ›</Link>
          : k && <button type="button" onClick={() => onTrend(k)} className="rounded-lg px-3 py-2 text-[13px] font-semibold text-white" style={{ background: ACCENT }} data-bi-see="trend">See the numbers ›</button>}
        {report && <Link to={report} onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-800 hover:bg-slate-50">Open the full report ›</Link>}
      </div>
    </Popup>
  );
}

interface WhatIs { title: string; kind: ChartKind; lines: string[]; note: { text: string; tone: Tone } }

function WhatIsPopup({ w, onClose }: { w: WhatIs; onClose: () => void }) {
  return (
    <Popup label="What is this" onClose={onClose} title={<><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">What is this?</span>{w.title}</>}>
      <PopSection heading="How to read it"><p className="m-0">{CHART_HELP[w.kind]}</p></PopSection>
      {w.lines.length > 0 && <PopSection heading="What it measures">{w.lines.map((l, i) => <p key={i} className="m-0 mb-1.5">{l}</p>)}</PopSection>}
      <PopSection heading="How you are doing"><NoteLine note={w.note} className="!text-[13.5px] [&>span:last-child]:whitespace-normal" /></PopSection>
    </Popup>
  );
}

/**
 * A number's trend (Brandon's walk 11 Nov 2026: "click the card and then like
 * the modal comes up with the actual ... trends over time so you can visually
 * see it"). Opened by a KPI card, a Doing well or Focus item's number, and See
 * the numbers on the item's own area page. The 12 months, with the picked
 * comparison drawn in gray and the picked window shaded; the same three
 * numbers the card shows; the plain-words line. Intelligence numbers show the
 * model's projection instead.
 */
function TrendPopup({ k, a, P, named, note, onClose, actions }: {
  k: Kpi; a: BIAddress; P: Ctx["P"]; named?: string[]; note: { text: string; tone: Tone }; onClose: () => void; actions?: ReactNode;
}) {
  const dp = k.dp;
  const intel = k.area?.group === "intelligence";
  const s = dp ? dp.series.slice(-12) : [];
  let chart: ((fh: number) => ReactNode) | null = null;
  if (dp && s.some((v) => v != null)) {
    if (intel) {
      const fc = projectionOf(s);
      const cm = monthsBack(s.length, named);
      const lab = [...cm.short, "+1", "+2", "+3"], lng = [...cm.long, "Next month", "In 2 months", "In 3 months"];
      chart = (fh: number) => (
        <Measured className="h-full" fallback={{ w: 520, h: fh }}>{(w, h) => (
          <LineChart W={w} H={h} labels={lab} long={lng} fmt={dp.format} split={s.length - 1}
            band={[...s.map(() => null), ...(fc ? fc.projected.map((_, i) => [fc.bandLow[i], fc.bandHigh[i]] as [number, number]) : [null, null, null])]}
            series={[{ name: "Actual", color: P.line, data: [...s, null, null, null], noDot: true }, { name: "Projected", color: P.line, dash: true, data: [...s.map((_, i) => (i === s.length - 1 ? s[i] : null)), ...(fc ? fc.projected : [null, null, null])] }]} />
        )}</Measured>
      );
    } else {
      const all = dp.series, n = all.length, len = s.length;
      const off = a.compare === "yoy" ? 12 : a.range;
      const cmp = Array.from({ length: len }, (_, i) => { const j = n - len + i - off; return j >= 0 ? all[j] : null; });
      const cm = monthsBack(len, named);
      const series = [
        ...(cmp.some((v) => v != null) ? [{ name: COMPARE_LABEL[a.compare], color: BI_COMPARE_GRAY, data: cmp, thin: true }] : []),
        { name: k.label, color: P.line, data: s, wash: true },
      ];
      chart = (fh: number) => (
        <Measured className="h-full" fallback={{ w: 520, h: fh }}>{(w, h) => <LineChart W={w} H={h} labels={cm.short} long={cm.long} series={series} fmt={dp.format} hl={[Math.max(0, len - trailingGap(s) - a.range), Math.max(0, len - 1 - trailingGap(s))]} />}</Measured>
      );
    }
  }
  const ch = kpiChange(k);
  const good = k.good == null ? INK : k.good ? DELTA_COLORS.up : DELTA_COLORS.down;
  const sentence = intel ? null : windowSentence(k, a);
  const boxes: Array<[string, string, string]> = intel
    ? [[modelKindOf(k.section) === "forecast" ? "In 3 months" : "This month", fmtValue(k.value, k.format), INK], ["The model reads", k.changePct == null ? "n/a" : k.changePct >= NEAR_ZERO_PCT ? "up from near zero" : `${k.changePct >= 0 ? "+" : "-"}${pctText(k.changePct)}`, good], ["Against", kpiAgainst(k, a).replace(/^vs /, ""), INK]]
    : [[kpiWindowLabel(k, a), fmtValue(k.value, k.format), INK], [COMPARE_LABEL[a.compare], k.prior == null ? "n/a" : fmtValue(k.prior, k.format), INK], ["Change", ch.short ? `${ch.up ? "+" : ch.up === false ? "-" : ""}${ch.short}` : "n/a", good]];
  return (
    <Popup label="Trend" wide onClose={onClose} title={<><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{intel ? "12 months and the next 3" : "12-month trend"}{k.area ? ` · ${k.area.label}` : ""}</span>{kpiTileName(k, a)}</>}>
      <div className="mb-3 grid grid-cols-3 gap-2" data-bi-trend-numbers>
        {boxes.map(([l, v, c]) => (
          <div key={l} className="min-w-0 rounded-xl border border-slate-200 p-2.5">
            <div className="truncate text-[11px] text-slate-500">{l}</div>
            <div className="truncate text-[17px] font-semibold tabular-nums sm:text-[18px]" style={{ color: c }}>{v}</div>
          </div>
        ))}
      </div>
      {chart && (
        <>
          <div className="mb-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            {intel ? <><span><i className="mr-1 inline-block h-[3px] w-2.5 rounded-sm align-middle" style={{ background: P.line }} />Actual</span><span><i className="mr-1 inline-block h-[3px] w-2.5 rounded-sm align-middle" style={{ background: `repeating-linear-gradient(90deg, ${P.line} 0 4px, transparent 4px 7px)` }} />Projected, with likely range</span></>
              : <><span><i className="mr-1 inline-block h-[3px] w-2.5 rounded-sm align-middle" style={{ background: P.line }} />{k.label}</span><span><i className="mr-1 inline-block h-[3px] w-2.5 rounded-sm align-middle" style={{ background: BI_COMPARE_GRAY }} />{COMPARE_LABEL[a.compare]}</span><span className="text-slate-500">Shaded: {RANGE_LABEL[a.range].toLowerCase()}</span></>}
          </div>
          <div className="mb-3 h-[200px] sm:h-[230px]" data-bi-trend-chart>{chart(220)}</div>
        </>
      )}
      {!chart && <p className="mb-3 text-[13px] text-slate-600">There is no monthly history for this number yet.</p>}
      <PopSection heading="In plain words">
        {sentence && <p className="m-0 mb-1.5">{sentence}</p>}
        <NoteLine note={note} className="!text-[13.5px] [&>span:last-child]:whitespace-normal" />
      </PopSection>
      {dp?.what && <PopSection heading="What it is"><p className="m-0">{plainWords(dp.what)}</p></PopSection>}
      {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
    </Popup>
  );
}

// ── small parts ─────────────────────────────────────────────────────────────

function WhatIsButton({ onClick, tour }: { onClick: () => void; tour?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} data-tour={tour} data-bi-whatis
      className="inline-flex flex-shrink-0 items-center gap-1 rounded-full p-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="What is this?" title="What is this?">
      <HelpCircle className="h-3.5 w-3.5" />
    </button>
  );
}

function Crumbs({ parts }: { parts: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="truncate text-[11.5px] text-slate-500">
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && <span className="mx-1.5 text-slate-300">›</span>}
          {p.href ? <Link to={p.href} className="hover:underline" style={{ color: ACCENT }}>{p.label}</Link> : <b className="font-semibold text-slate-700">{p.label}</b>}
        </span>
      ))}
    </nav>
  );
}

function Tabs({ a, m, locked }: { a: BIAddress; m: ProductInsightsModel; locked: { locked: boolean; needs: string } }) {
  const cur = a.view === "overview" ? "overview" : a.view === "catalogue" ? "" : a.group || "trends";
  const tabs = tabLinks(m, a);
  if (tabs.length < 2) return null;
  return (
    <div role="tablist" aria-label={`${m.name} Insights`} data-tour="insights-tabs" className="flex max-w-full flex-shrink-0 flex-wrap gap-0.5 rounded-[9px] border bg-white p-[3px]" style={{ borderColor: LINE }}>
      {tabs.map((t) => {
        const on = cur === t.key;
        const cls = "inline-flex items-center gap-1 rounded-md px-3 py-[5px] text-[13px] font-medium";
        const body = <>{t.label}{t.key === "intelligence" && locked.locked && <Lock className="h-3 w-3" aria-label={`Needs ${locked.needs}`} />}</>;
        const title = t.key === "intelligence" && locked.locked ? `Needs ${locked.needs}` : undefined;
        // The open page's tab is not a link to itself (a link to the page you are on goes nowhere).
        if (t.current) return <span key={t.key} role="tab" aria-selected className={cls} style={{ background: CHROME, color: "#fff" }} title={title}>{body}</span>;
        return <Link key={t.key} to={t.href} role="tab" aria-selected={on} className={cls} style={on ? { background: CHROME, color: "#fff" } : { color: SLATE }} title={title}>{body}</Link>;
      })}
    </div>
  );
}

function Seg<T extends string | number>({ label, value, options, onPick, tour }: { label: string; value: T; options: Array<{ v: T; label: string; disabled?: string }>; onPick: (v: T) => void; tour?: string }) {
  return (
    <div className="flex flex-shrink-0 items-center gap-1.5" data-tour={tour}>
      <span className="hidden whitespace-nowrap text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 min-[1380px]:inline">{label}</span>
      <div role="group" aria-label={label} className="flex h-7 overflow-hidden rounded-[7px] border" style={{ borderColor: LINE }}>
        {options.map((o, i) => (
          <button key={String(o.v)} type="button" aria-pressed={o.v === value} disabled={!!o.disabled} title={o.disabled}
            onClick={() => onPick(o.v)}
            className={`whitespace-nowrap px-2.5 text-[12px] ${i < options.length - 1 ? "border-r" : ""} disabled:cursor-not-allowed disabled:text-slate-300`}
            style={{ borderColor: LINE, ...(o.v === value ? { background: ACCENT_TINT, color: ACCENT, fontWeight: 600 } : { background: "#fff", color: SLATE }) }}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── the KPI band ────────────────────────────────────────────────────────────

interface Tile { k: Kpi | null; hero?: { label: string; score: number | null; prior: number | null; spark: Array<number | null>; none?: string; basis?: string }; to?: string; onClick?: () => void; on?: boolean; dim?: boolean }

function KpiTile({ t, a, color, mode, tall = false, month = null }: { t: Tile; a: BIAddress; color: string; mode: Mode; tall?: boolean; month?: string | null }) {
  // On a phone a tile's name may take two lines (SPARK builder's phone note, 29 Nov 2026: ARION Trends read
  // "Visits (people who stayed ..." at 390); the tile grows to fit it. Wider screens keep one line.
  const phone = mode === "phone";
  const cls = `group relative grid ${phone ? (tall ? "min-h-[92px] grid-rows-[auto_14px_1fr_16px]" : "min-h-[76px] grid-rows-[auto_1fr_16px]") : (tall ? "h-[92px] grid-rows-[16px_14px_1fr_16px]" : "h-[76px] grid-rows-[16px_1fr_16px]")} min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-1.5 rounded-[10px] border px-3 pb-2 pt-[9px] text-left transition-shadow hover:shadow-md ${phone ? "w-full" : ""}`;
  const nameCls = phone ? "col-span-2 line-clamp-2 [overflow-wrap:anywhere] text-[11.5px] leading-4" : "col-span-2 truncate text-[11.5px]";
  const style: React.CSSProperties = { borderColor: t.on ? ACCENT : LINE, boxShadow: t.on ? `inset 0 0 0 1px ${ACCENT}` : undefined, opacity: t.dim ? 0.4 : 1 };
  let body: ReactNode;
  let tip = "";
  if (t.hero) {
    const d = t.hero.score != null && t.hero.prior != null ? t.hero.score - t.hero.prior : null;
    Object.assign(style, { background: CHROME, borderColor: CHROME, color: "#fff" });
    tip = `${t.hero.label}${t.hero.basis ? `, ${t.hero.basis}` : ""}|${t.hero.score != null ? `${t.hero.score} of 100` : `No score yet: ${t.hero.none || "needs a month of numbers"}`}${d != null ? `|${d >= 0 ? "Up" : "Down"} ${Math.abs(d)} since last month` : ""}`;
    body = (
      <>
        <span className={`${nameCls} text-[#C5CCE6]`}>{t.hero.label}{t.hero.basis && <span data-bi-hero-basis> · {t.hero.basis}</span>}</span>
        {tall && <span className="col-span-2" aria-hidden />}
        <span className="self-center whitespace-nowrap text-[23px] font-semibold leading-7 tracking-tight">{t.hero.score ?? "n/a"}</span>
        <span className="self-center"><Spark data={t.hero.spark} color="#22C3D6" w={mode === "phone" ? 54 : 70} /></span>
        <span className="col-span-2 truncate text-[11.5px] text-[#C5CCE6]">
          {t.hero.score == null ? `No score yet. ${t.hero.none || "Needs a month of numbers"}` : d == null ? "First month: nothing to compare" : d === 0 ? "No change since last month" : <><b style={{ color: d > 0 ? "#5FE0B4" : "#FF9C7A" }}>{d > 0 ? "▲" : "▼"} {Math.abs(d)}</b> since last month</>}
        </span>
      </>
    );
  } else if (t.k) {
    const k = t.k;
    const good = k.good == null ? MUTED : k.good ? DELTA_COLORS.up : DELTA_COLORS.down;
    style.background = "#fff";
    // PBP-26: the tile's name says what its number is ("Income a month" over a window; "in 3 months" for a forecast).
    const name = kpiTileName(k, a);
    const avgNote = kpiAverageNote(k, a, month);
    tip = `${name}|${kpiValueWords(k, a, k.area?.group === "intelligence")}${k.prior != null ? `|${fmtValue(k.prior, k.format)} ${COMPARE_LABEL[a.compare].toLowerCase()}` : ""}${k.unmeasured ? `|${plainWords(k.unmeasured)}` : ""}`;
    body = (
      <>
        <span className={nameCls} style={{ color: SLATE }}>{name}</span>
        {tall && <span className="col-span-2 truncate text-[10.5px] leading-[14px] text-slate-400" data-bi-kpi-note data-bi-kpi-average={avgNote ? "" : undefined}>{avgNote || ""}</span>}
        <span className={`self-center whitespace-nowrap font-semibold leading-7 tracking-tight text-slate-900 ${kpiShownValue(k, a).length > 7 ? "text-[18px]" : "text-[23px]"}`}>{k.unmeasured ? "n/a" : kpiShownValue(k, a)}</span>
        <span className="self-center"><Spark data={k.spark} color={color} w={mode === "phone" ? 54 : 70} /></span>
        <span className="col-span-2 truncate text-[11.5px] text-slate-500">
          {k.unmeasured ? (k.unmeasuredLabel || "Not connected yet") : k.changePct == null ? "No change to compare" : Math.abs(k.changePct) < 0.05 ? "No change" : <><b style={{ color: good }}>{(k.points ?? k.changePct) >= 0 ? "▲" : "▼"} {deltaText(k)}</b> {kpiAgainst(k, a)}</>}
        </span>
      </>
    );
  }
  const inner = <>{body}</>;
  if (t.to) return <Link to={t.to} className={cls} style={style} data-tip={tip} data-bi-kpi={t.hero ? "score" : t.k?.key}>{inner}</Link>;
  if (!t.onClick) return <div className={cls.replace(" transition-shadow hover:shadow-md", "")} style={style} data-tip={tip} data-bi-kpi={t.hero ? "score" : t.k?.key}>{inner}</div>;
  return <button type="button" onClick={t.onClick} className={cls} style={style} data-tip={tip} data-bi-kpi={t.hero ? "score" : t.k?.key} aria-pressed={t.on} aria-haspopup="dialog">{inner}</button>;
}

function KpiBand({ tiles, a, color, mode, month = null }: { tiles: Tile[]; a: BIAddress; color: string; mode: Mode; month?: string | null }) {
  // The line beside the cards says what an averaged card is (Codex rest r2, 9 Dec 2026).
  const averaged = tiles.some((t) => t.k && kpiAverageNote(t.k, a, month));
  return (
    <div className="flex flex-shrink-0 flex-col gap-1">
      <div data-tour="insights-kpis" data-bi-kpis
        // PBP-44 (28 Nov 2026): on a phone the tiles are two to a row, all on screen; the sideways strip
        // cut the third tile at the edge until it was scrolled.
        className={mode === "phone" ? "grid grid-cols-2 gap-2" : "grid flex-shrink-0 auto-cols-[minmax(0,1fr)] grid-flow-col gap-2.5"}>
        {tiles.map((t, i) => <KpiTile key={i} t={t} a={a} color={color} mode={mode} tall={averaged} month={month} />)}
      </div>
      {averaged && <p className="text-[11.5px] text-slate-500" data-bi-period-note>{kpiPeriodNote(a, month)}</p>}
    </div>
  );
}

// ── IDA says: Doing well and Focus, 3 to 5 each (change 2) ──────────────────

function InsightRow({ it, a, onMeaning, onTrend }: { it: BIInsight; a: BIAddress; onMeaning: (it: BIInsight, actions?: boolean) => void; onTrend: (k: Kpi) => void }) {
  const well = it.kind === "well";
  const dot = well ? INSIGHT_COLORS.well : it.kind === "major" ? INSIGHT_COLORS.major : INSIGHT_COLORS.focusMark;
  // The number is the KPI card's: the picked window, not the latest month alone.
  const k = insightKpi(it, a);
  const value = k && k.value != null && it.area.group === "trends" ? fmtValue(k.value, k.format) : null;
  const target = insightTarget(a, it);
  return (
    <li className="flex min-w-0 gap-2.5 rounded-lg px-2 py-[7px] hover:bg-slate-50" data-bi-insight={it.kind}>
      <span aria-hidden="true" className="mt-[5px] inline-block h-[9px] w-[9px] flex-shrink-0 rounded-full" style={{ background: dot }} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onMeaning(it)} className="block w-full text-left text-[13px] font-semibold leading-snug text-slate-900 hover:underline">
          {insightHeadline(it, a)}
          {it.kind === "major" && <span className="ml-1.5 rounded px-1.5 py-px align-[1px] text-[10px] font-bold uppercase tracking-wide text-white" style={{ background: INSIGHT_COLORS.major }}>Major</span>}
        </button>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-500">
          <span className="truncate">{it.area.label}{it.section ? `, ${it.section.label}` : ""}</span>
          <button type="button" onClick={() => onMeaning(it)} className="font-medium hover:underline" style={{ color: ACCENT }} data-tour="insights-what-means">What this means</button>
          {!well && <button type="button" onClick={() => onMeaning(it, true)} className="font-medium hover:underline" style={{ color: INSIGHT_COLORS.focus }} data-tour="insights-what-to-do">What to do</button>}
          {target ? <Link to={target} className="font-medium hover:underline" style={{ color: ACCENT }} data-bi-see="area">See it ›</Link>
            : k ? <button type="button" onClick={() => onTrend(k)} className="font-medium hover:underline" style={{ color: ACCENT }} data-bi-see="trend">See the trend</button>
            : it.report ? <Link to={insightReport(a, it)!} className="font-medium hover:underline" style={{ color: ACCENT }} data-bi-see="report">Open the report ›</Link> : null}
        </div>
      </div>
      {value && k && (
        <button type="button" onClick={() => onTrend(k)} title="See its trend" data-bi-insight-value={it.dp?.key}
          className="mt-px flex-shrink-0 rounded px-1 text-[13px] font-semibold tabular-nums text-slate-700 underline decoration-slate-300 decoration-dotted underline-offset-2 hover:bg-slate-100">{value}</button>
      )}
    </li>
  );
}

function IdaSays({ ins, a, sub, onMeaning, onTrend, mode, empty }: { ins: AreaInsights; a: BIAddress; sub: string; onMeaning: (it: BIInsight, actions?: boolean) => void; onTrend: (k: Kpi) => void; mode: Mode; empty?: string }) {
  const col = (kind: "well" | "focus", list: BIInsight[]) => (
    <div className={`flex min-h-0 flex-col ${mode === "desk" ? "flex-1" : ""}`} data-tour={kind === "well" ? "insights-well" : "insights-focus"} data-bi-panel={kind}>
      <div className="flex items-center gap-2 px-2 pb-1 pt-1">
        <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: kind === "well" ? INSIGHT_COLORS.well : INSIGHT_COLORS.focusMark }} />
        <h3 className="m-0 text-[11px] font-bold uppercase tracking-wider" style={{ color: kind === "well" ? INSIGHT_COLORS.wellText : INSIGHT_COLORS.focus }}>{kind === "well" ? "Doing well" : "Focus"}</h3>
        <span className="text-[11px] text-slate-400">{list.length}</span>
      </div>
      {list.length ? (
        <ul className={`m-0 list-none p-0 ${mode === "desk" ? "min-h-0 flex-1 overflow-y-auto" : ""}`}>{list.map((it) => <InsightRow key={it.id} it={it} a={a} onMeaning={onMeaning} onTrend={onTrend} />)}</ul>
      ) : (
        <p className="m-0 px-2 py-1 text-[12px] text-slate-500">{empty || (kind === "well" ? "Nothing moved up enough to call out this month." : "Nothing is slipping enough to call out this month.")}</p>
      )}
    </div>
  );
  return (
    <section aria-label={`${WHO} says`} data-tour="insights-ida-says" data-bi-ida-says
      className={`flex min-h-0 min-w-0 flex-col rounded-[10px] border bg-white ${mode === "desk" ? "h-full" : ""}`} style={{ borderColor: LINE }}>
      <div className="flex items-center gap-2 rounded-t-[10px] px-3 py-2" style={{ background: ACCENT_TINT }}>
        <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: `linear-gradient(135deg, ${ACCENT}, #22C3D6)` }} />
        <h2 className="m-0 whitespace-nowrap text-[13px] font-bold" style={{ color: ACCENT }}>{WHO} says</h2>
        <span className="min-w-0 truncate text-[11.5px] text-slate-500">{sub}</span>
      </div>
      <div className={`flex min-h-0 flex-1 flex-col gap-1 p-1.5 ${mode === "tablet" ? "sm:flex-row" : ""}`}>
        {col("well", ins.well)}
        <div className={mode === "tablet" ? "hidden" : "mx-2 h-px flex-shrink-0 bg-slate-100"} />
        {col("focus", ins.focus)}
      </div>
    </section>
  );
}

// ── one visual ──────────────────────────────────────────────────────────────

interface VizModel {
  title: string;
  sub?: string;
  legend?: Array<{ name: string; color: string; dash?: boolean; square?: boolean }>;
  link?: { label: string; href: string; tip?: string };
  go?: string;
  body: (w: number, h: number) => ReactNode;
  note: { text: string; tone: Tone };
  help: { kind: ChartKind; lines: string[] };
  html?: boolean;
}

function VisualFrame({ v, mode, onWhatIs, tour }: { v: VizModel; mode: Mode; onWhatIs: () => void; tour?: string }) {
  const navigate = useNavigate();
  return (
    <div data-tour={tour} data-bi-visual={v.title}
      className={`flex min-h-0 min-w-0 flex-col rounded-[10px] border bg-white px-3 pb-2 pt-2.5 ${v.go ? "cursor-pointer hover:shadow-md" : ""} ${mode === "desk" ? "" : mode === "phone" ? "h-[272px]" : "h-[280px]"}`}
      style={{ borderColor: LINE }}
      onClick={v.go ? (e) => { if (!(e.target as Element).closest("a,button,[role=button],[role=link]")) navigate(v.go!); } : undefined}>
      <div className="flex min-h-[20px] flex-shrink-0 items-baseline gap-2">
        <h3 className="m-0 min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-900" title={v.sub ? `${v.title}, ${v.sub}` : v.title}>
          {v.title}{v.sub && <span className="ml-2 hidden text-[11.5px] font-normal text-slate-500 min-[1700px]:inline">{v.sub}</span>}
        </h3>
        <WhatIsButton onClick={onWhatIs} />
        {v.link && <Link to={v.link.href} className="flex-shrink-0 whitespace-nowrap text-[11.5px] font-medium hover:underline" style={{ color: ACCENT }} data-tip={v.link.tip}>{v.link.label}</Link>}
      </div>
      {v.legend && (
        // Phone 390 (D-PBP-S5-INSIGHTS-PHONE): the legend wraps to a second line instead of cutting its last name off.
        <div className={`flex flex-shrink-0 items-center gap-x-3 text-[11px] text-slate-600 ${mode === "phone" ? "flex-wrap gap-y-0.5" : "h-4 overflow-hidden whitespace-nowrap"}`} data-bi-legend>
          {v.legend.map((l) => (
            <span key={l.name}><i className={`mr-1 inline-block align-middle ${l.square ? "h-2.5 w-2.5 rounded-sm" : "h-[3px] w-2.5 rounded-sm"}`}
              style={{ background: l.dash ? `repeating-linear-gradient(90deg, ${l.color} 0 4px, transparent 4px 7px)` : l.color }} />{l.name}</span>
          ))}
        </div>
      )}
      <Measured className="mt-1 flex-1" fallback={{ w: 340, h: 180 }}>{(w, h) => v.body(w, h)}</Measured>
      {/* PBP-44: a phone's footer wraps to two lines instead of ending in "..." */}
      <NoteLine note={v.note} className={`mt-1 flex-shrink-0 ${mode === "phone" ? "[&>span:last-child]:line-clamp-2 [&>span:last-child]:whitespace-normal" : ""}`} />
    </div>
  );
}

// ── building the visuals ────────────────────────────────────────────────────

interface Ctx {
  m: ProductInsightsModel;
  a: BIAddress;
  P: { line: string; marks: readonly string[]; soft: string };
  filters: ActiveFilter[];
  dims: Dimension[];
  go: (to: string) => void;
  /** The server's month names when it read a picked window (STELLA). */
  named?: string[];
}

function kpiNote(ctx: Ctx, k: Kpi | null, who = ctx.m.name): { text: string; tone: Tone } {
  if (!k) return { text: `${who}: not enough data yet.`, tone: "none" };
  if (k.area?.group === "intelligence") {
    const ch = k.changePct;
    if (ch == null) return { text: `${who}: no model reading for ${kpiBaseLabel(k).toLowerCase()} yet.`, tone: "none" };
    return { text: `${who}: ${kpiBaseLabel(k)} is ${ch >= 0 ? "heading the right way" : "heading the wrong way"}, ${ch >= NEAR_ZERO_PCT ? "up from near zero" : `${pctText(ch)} ${kpiAgainst(k, ctx.a)}`}.`, tone: ch >= 0 ? "good" : "bad" };
  }
  const note = productNote({ who, label: k.label, changePct: k.changePct, higherIsBetter: k.higherIsBetter, against: AGAINST[ctx.a.compare], format: k.format, points: k.points, from: k.prior, to: k.value });
  // The move in the same words as the card and Doing well / Focus (kpiChange), so one number reads one way everywhere.
  if ((note.tone === "good" || note.tone === "bad") && k.format !== "position") {
    return { text: `${who}: ${k.label} is ${note.tone === "good" ? "doing well" : "worth a look"}, ${kpiChange(k).words} ${AGAINST[ctx.a.compare]}.`, tone: note.tone };
  }
  return note;
}

function dpKpi(ctx: Ctx, areas: AreaModel[], key: string): Kpi | null {
  const hit = findDataPoint(areas, key);
  return hit ? kpiOf(hit.area, hit.section, hit.dp, ctx.a) : null;
}

/** The 12 months a chart draws, and where the chosen range sits in them. */
/** The 12 months a chart draws, and where the chosen range sits in them: it ends at the latest month with a number (trail = months after it). */
function chartMonths(len: number, range: number, named?: string[], trail = 0) {
  const n = Math.min(12, len);
  const { short, long } = monthsBack(n, named);
  const end = Math.max(0, n - 1 - Math.min(trail, n - 1));
  return { n, short, long, hl: [Math.max(0, end + 1 - range), end] as [number, number] };
}

function reportNote(ctx: Ctx, report: DetailReport, rows: ReportRow[]): { text: string; tone: Tone } {
  // A report that splits one number (Visits by channel splits Sessions) states that number, read as its card reads it, and says what the bars are.
  const head = reportHeadline(report, [...ctx.m.trends, ...ctx.m.intelligence], ctx.a);
  if (head) {
    const r = head.read;
    const n = productNote({ who: ctx.m.name, label: head.label, changePct: r.changePct, higherIsBetter: head.higherIsBetter, against: AGAINST[ctx.a.compare], format: head.format, points: r.points, from: r.prev, to: r.cur });
    const by = plainWords(report.itemLabel || "row").toLowerCase();
    return { ...n, text: `${n.text.replace(/\.$/, "")}, the same as the ${head.label} card; the bars split it by ${by}.` };
  }
  const t = reportTotal(report, rows, deepConfigFor(report.id)?.noTotal);
  if (!t) return { text: `${ctx.m.name}: ${rows.length} ${rows.length === 1 ? "row" : "rows"} in this report.`, tone: "none" };
  const ch = t.prev != null && t.prev !== 0 ? ((t.value - t.prev) / Math.abs(t.prev)) * 100 : null;
  const label = `${t.label === "Total" ? "the total" : "the average"} ${report.primaryLabel ? plainWords(report.primaryLabel).toLowerCase() : ""}`.replace(/\s+$/, "");
  return productNote({ who: ctx.m.name, label: label[0].toUpperCase() + label.slice(1), changePct: ch, higherIsBetter: report.higherIsBetter, against: AGAINST[ctx.a.compare], format: report.format, points: AVG(report) && t.prev != null ? t.value - t.prev : null, from: t.prev, to: t.value });
}
const AVG = (r: DetailReport) => ["percent", "position", "rating", "score"].includes(r.format);

function reportHelp(report: DetailReport, answers: Record<string, string>): string[] {
  const n = reportNotesFor(report.id);
  return [n?.about, n?.reading, answers[report.id]].filter((x): x is string => !!x).map(plainWords);
}

function metricHelp(area: AreaModel, key: string): string[] {
  for (const s of area.dash.sections) {
    const dp = s.dataPoints.find((d) => d.key === key);
    if (dp) {
      const g = guideFor(dp.key, plainWords(dp.label), dp.what, dp.higherIsBetter);
      return [dp.what ? `${plainWords(dp.label)}: ${plainWords(dp.what)}` : plainWords(dp.label), g.why];
    }
  }
  return [];
}

function buildVisual(spec: VisualSpec, ctx: Ctx, answers: Record<string, string>, gi: Record<string, AreaInsights>): VizModel | null {
  const { m, a, P } = ctx;
  switch (spec.kind) {
    case "line": {
      const area = spec.area;
      const pts = spec.keys.map((k) => findDataPoint([area, ...m.trends, ...m.intelligence], k)).filter((x): x is NonNullable<typeof x> => !!x);
      if (!pts.length) return null;
      const len = Math.max(...pts.map((p) => p.dp.series.length));
      const cm = chartMonths(len, a.range, ctx.named, Math.min(...pts.map((p) => trailingGap(p.dp.series))));
      const multi = pts.length > 1;
      const cols = [P.line, P.marks[1], P.marks[2]];
      const series: LineSeries[] = pts.map((p, i) => ({ name: plainWords(p.dp.label), color: cols[i % 3], data: p.dp.series.slice(-cm.n), wash: !multi }));
      if (!multi) {
        const s = pts[0].dp.series, off = a.compare === "yoy" ? 12 : a.range, n = s.length;
        const cmp = Array.from({ length: cm.n }, (_, i) => { const j = n - cm.n + i - off; return j >= 0 ? s[j] : null; });
        if (cmp.some((v) => v != null)) series.unshift({ name: COMPARE_LABEL[a.compare], color: BI_COMPARE_GRAY, data: cmp, thin: true });
      }
      const k = kpiOf(pts[0].area, pts[0].section, pts[0].dp, a);
      return {
        title: spec.title, sub: multi ? "12 months" : `12 months, with ${COMPARE_LABEL[a.compare].toLowerCase()}`,
        legend: series.map((s) => ({ name: s.name, color: s.color })),
        link: spec.id === "main" ? undefined : { label: "Details ›", href: biHref(areaAddress(a, pts[0].area, pts[0].dp.key)), tip: `Open ${pts[0].area.label}` },
        body: (w, h) => <LineChart W={w} H={h} labels={cm.short} long={cm.long} series={series} fmt={pts[0].dp.format} hl={cm.hl} />,
        note: kpiNote(ctx, k), help: { kind: multi ? "multi" : "trend", lines: pts.flatMap((p) => metricHelp(p.area, p.dp.key)).slice(0, multi ? 3 : 2) },
      };
    }
    case "forecast": {
      const hit = findDataPoint([spec.area], spec.key);
      if (!hit) return null;
      const hist = hit.dp.series.slice(-12);
      const fc = projectionOf(hist);
      // labels: the last 12 past months and three projected months
      const lab: string[] = [], lng: string[] = [];
      const now = new Date();
      for (let i = 0; i < hist.length + 3; i++) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (hist.length - 1 - i), 1));
        lab.push(d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }));
        lng.push(d.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }));
      }
      const act = [...hist, null, null, null];
      const pr = [...hist.map((_, i) => (i === hist.length - 1 ? hist[i] : null)), ...(fc ? fc.projected : [null, null, null])];
      const band: Array<[number, number] | null> = [...hist.map(() => null), ...(fc ? fc.projected.map((_, i) => [fc.bandLow[i], fc.bandHigh[i]] as [number, number]) : [null, null, null])];
      const k = kpiOf(spec.area, hit.section, hit.dp, a);
      return {
        title: spec.title, sub: "12 months actual, next 3 projected",
        legend: [{ name: "Actual", color: P.line }, { name: "Projected, with likely range", color: P.line, dash: true }],
        body: (w, h) => <LineChart W={w} H={h} labels={lab} long={lng} fmt={hit.dp.format} split={hist.length - 1} band={band}
          series={[{ name: "Actual", color: P.line, data: act, noDot: true }, { name: "Projected", color: P.line, data: pr, dash: true }]} />,
        note: kpiNote(ctx, k), help: { kind: "forecast", lines: metricHelp(spec.area, spec.key) },
      };
    }
    case "anomaly": {
      const hit = findDataPoint([spec.area], spec.key);
      if (!hit) return null;
      const s = hit.dp.series.slice(-12);
      const flags = unusualMonths(s);
      const cm = chartMonths(s.length, a.range, ctx.named);
      return {
        title: spec.title, sub: `${plainWords(hit.dp.label)}, amber dots are unusual months`,
        body: (w, h) => <LineChart W={w} H={h} labels={cm.short} long={cm.long} fmt={hit.dp.format} flags={flags} series={[{ name: plainWords(hit.dp.label), color: P.line, data: s }]} />,
        note: { text: `${m.name}: ${flags.length ? `${flags.length} unusual ${flags.length === 1 ? "month" : "months"} in the last year, worth a look.` : "no unusual months in the last year."}`, tone: flags.length ? "bad" : "good" },
        help: { kind: "anomaly", lines: metricHelp(spec.area, spec.key) },
      };
    }
    case "scores": {
      const selArea = a.sel;
      const level1 = levelOf(a) === 1;
      const items: BarItem[] = spec.areas.filter((x) => x.score != null).map((x) => ({
        name: x.label, v: x.score!, pv: x.prior, dot: bandDotColor(x.score), color: P.marks[0],
        tip: `${x.label}|${x.score} of 100${x.prior != null ? `, ${x.prior} last month` : ""}|${plainWords(x.question)}`,
        selected: selArea === x.key, dimmed: !!selArea && selArea !== x.key,
        onPick: level1 ? () => ctx.go(biHref({ ...a, sel: selArea === x.key ? undefined : x.key })) : undefined,
        onOpen: () => ctx.go(biHref(areaAddress(a, x))), openLabel: `Open ${x.label}`,
      }));
      const low = spec.areas.filter((x) => x.score != null).sort((p, q) => p.score! - q.score!)[0];
      return {
        title: spec.title, sub: level1 ? "click a bar to filter, › to open" : undefined,
        link: a.view === "overview" ? { label: "All areas ›", href: biHref(groupAddress(a, "trends")) } : undefined,
        body: (w, h) => <div style={{ color: ACCENT }}><BarList W={w} H={h} items={items} fmt="score" color={P.marks[0]} labelWidth={170} /></div>,
        note: low ? scoreNote(m.name, `${low.label}, the lowest area,`, low.score, low.prior) : { text: `${m.name}: no area has a score yet.`, tone: "none" },
        help: { kind: "scores", lines: [] },
      };
    }
    case "movers": {
      let kp = spec.kpis;
      if (a.sel) kp = kp.filter((k) => k.area?.key === a.sel);
      const shown = kp.slice(0, 8);
      const good = kp.filter((k) => k.good).length, bad = kp.filter((k) => k.good === false).length;
      return {
        title: spec.title, sub: AGAINST[a.compare],
        body: (w, h) => <Movers W={w} H={h} items={shown.slice(0, Math.max(3, Math.floor(h / 26))).map((k) => ({
          label: k.label, changePct: k.changePct!, good: !!k.good, text: `${(k.points ?? k.changePct!) >= 0 ? "+" : "-"}${kpiChange(k).short}`,
          tip: `${k.label}|${fmtValue(k.value, k.format)} vs ${fmtValue(k.prior, k.format)}|${k.good ? "Moving the right way" : "Moving the wrong way"}`,
          onOpen: k.area ? () => ctx.go(biHref(areaAddress(a, k.area!, k.key))) : undefined,
        }))} />,
        note: { text: `${m.name}: ${good} ${good === 1 ? "number" : "numbers"} moved the right way and ${bad} the wrong way ${AGAINST[a.compare]}.`, tone: good >= bad ? "good" : "bad" },
        help: { kind: "movers", lines: [] },
      };
    }
    case "bars":
    case "donut": {
      const report = spec.report;
      const dim = spec.dim;
      const sel = dim ? ctx.filters.find((f) => f.dim.label === dim.label)?.value : undefined;
      let rows = reportRows(report, a).filter((r) => r.cur != null);
      if (!spec.kind.startsWith("d") && !("keepOrder" in spec && spec.keepOrder)) rows = rows.sort((x, y) => (y.cur ?? 0) - (x.cur ?? 0));
      const cols = spec.kind === "donut" ? [P.marks[1], P.marks[0], P.marks[2]] : null;
      const pick = (name: string) => (dim ? () => ctx.go(biHref({ ...a, [dim.param]: sel === name ? undefined : name })) : undefined);
      const items: BarItem[] = rows.map((r, i) => ({
        name: r.name, v: r.cur!, pv: r.prev, color: cols ? cols[i % 3] : undefined,
        tip: `${r.name}|${fmtValue(r.cur, report.format)}${r.prev != null ? ` vs ${fmtValue(r.prev, report.format)} ${COMPARE_LABEL[a.compare].toLowerCase()}` : ""}${r.share != null ? `|${r.share.toFixed(0)}% of the total` : ""}${dim ? "|Click to filter the page" : ""}`,
        selected: sel === r.name, dimmed: !!sel && sel !== r.name, onPick: pick(r.name),
      }));
      return {
        title: spec.title, sub: RANGE_LABEL[a.range].toLowerCase(),
        link: { label: "Full table ›", href: biHref(reportAddress(a, spec.area, report)), tip: reportName(report) },
        body: (w, h) => spec.kind === "donut"
          ? <Donut W={w} H={h} items={items} fmt={report.format} />
          : <BarList W={w} H={h} items={items.slice(0, Math.max(3, Math.floor(h / 24)))} fmt={report.format} color={P.marks[0]} />,
        note: reportNote(ctx, report, rows), help: { kind: spec.kind === "donut" ? "donut" : "bars", lines: reportHelp(report, answers) },
      };
    }
    case "funnel": {
      const all = [spec.area, ...m.trends];
      const steps = spec.steps.map((s) => ({ ...s, k: dpKpi(ctx, all, s.key) })).filter((s) => s.k && s.k.value != null);
      // PBP-26 (28 Nov 2026 decisions): a funnel's steps are counts (visits, leads, customers), so whole numbers, as the
      // tiles above show them (Wave 7 click: "Leads 54.7" in Found to paid beside the tile's "Leads Captured a month 55").
      const out = steps.map((s) => ({ name: s.label, v: Math.round(s.k!.value!) }));
      if (spec.derived) {
        const base = dpKpi(ctx, all, spec.derived.from), rate = dpKpi(ctx, all, spec.derived.rate);
        if (base?.value != null && rate?.value != null) out.splice(spec.derived.at, 0, { name: spec.derived.label, v: Math.round((base.value * rate.value) / 100) });
      }
      if (out.length < 2) return null;
      const last = steps[steps.length - 1]?.k || null;
      return {
        title: spec.title, sub: `${RANGE_LABEL[a.range].toLowerCase()}, a month on average`,
        // On the area page itself the funnel has no Details link (it would be this page).
        link: levelOf(a) === 2 ? undefined : { label: "Details ›", href: biHref(areaAddress(a, steps[steps.length - 1].k!.area || spec.area, steps[steps.length - 1].key)) },
        body: (w, h) => <Funnel W={w} H={h} steps={out} color={P.marks[0]} />,
        note: kpiNote(ctx, last), help: { kind: "funnel", lines: steps.map((s) => `${s.label}: ${plainWords(s.k!.dp?.what || "")}`) },
      };
    }
    case "columns": {
      const area = spec.area;
      const cols = [P.marks[1], P.marks[0], P.marks[2]];
      let stacks: Array<{ name: string; color: string; data: Array<number | null> }> = [];
      let fmt: ValueFormat = "count";
      let note: { text: string; tone: Tone } = { text: `${m.name}: not enough data yet.`, tone: "none" };
      let help: string[] = [];
      let link: VizModel["link"];
      if (spec.report) {
        const r = spec.report;
        fmt = r.format;
        const rows = reportRows(r, a).filter((x) => x.history.some((v) => v != null)).sort((x, y) => (y.cur ?? 0) - (x.cur ?? 0)).slice(0, 3);
        const len = Math.max(0, ...rows.map((x) => x.history.length));
        stacks = rows.map((x, i) => ({ name: x.name, color: cols[i % 3], data: x.history.slice(-Math.min(12, len)) }));
        note = reportNote(ctx, r, reportRows(r, a));
        help = reportHelp(r, answers);
        link = { label: "Full table ›", href: biHref(reportAddress(a, area, r)), tip: reportName(r) };
      } else if (spec.keys?.length) {
        const pts = spec.keys.map((k) => findDataPoint([area], k)).filter((x): x is NonNullable<typeof x> => !!x);
        if (!pts.length) return null;
        fmt = pts[0].dp.format === "percent" ? "percent" : pts[0].dp.format;
        const n = Math.min(12, Math.max(...pts.map((p) => p.dp.series.length)));
        if (spec.bands) {
          // Cumulative counts (top 3, top 10, top 30) drawn as their own bands: 1 to 3, 4 to 10, 11 to 30.
          const s = pts.map((p) => p.dp.series.slice(-n));
          stacks = s.map((arr, i) => ({ name: spec.names?.[i] || plainWords(pts[i].dp.label), color: cols[i % 3], data: arr.map((v, j) => (v == null ? null : i === 0 ? v : Math.max(0, v - (s[i - 1][j] ?? 0)))) }));
        } else {
          stacks = pts.map((p, i) => ({ name: spec.names?.[i] || plainWords(p.dp.label), color: pts.length === 1 ? P.marks[0] : cols[i % 3], data: p.dp.series.slice(-n) }));
        }
        note = kpiNote(ctx, kpiOf(area, pts[0].section, pts[0].dp, a));
        help = pts.flatMap((p) => metricHelp(area, p.dp.key)).slice(0, 3);
        link = { label: "Details ›", href: biHref(areaAddress(a, area, pts[0].dp.key)) };
        if (levelOf(a) === 2) link = undefined;
      }
      if (!stacks.length) return null;
      const n = Math.max(...stacks.map((s) => s.data.length));
      const cm = chartMonths(n, a.range, ctx.named, Math.min(...stacks.map((x) => trailingGap(x.data))));
      return {
        title: spec.title, sub: "by month",
        legend: stacks.length > 1 ? stacks.map((s) => ({ name: s.name, color: s.color, square: true })) : undefined,
        link,
        body: (w, h) => <Columns W={w} H={h} labels={cm.short} long={cm.long} stacks={stacks} fmt={fmt} hl={cm.hl} />,
        note, help: { kind: "columns", lines: help },
      };
    }
    case "bullet": {
      const items = spec.keys.map((k) => findDataPoint([spec.area], k)).filter((x): x is NonNullable<typeof x> => !!x).map((p) => {
        const w = kpiOf(spec.area, p.section, p.dp, a);
        return { name: plainWords(p.dp.label), v: w.value ?? 0, target: TARGETS[p.dp.key] ?? 80, fmt: (p.dp.format === "percent" ? "percent" : "score") as ValueFormat };
      });
      if (!items.length) return null;
      const on = items.filter((i) => i.v >= i.target).length;
      return {
        title: spec.title, sub: "bar = now, line = target",
        body: (w, h) => <Bullet W={w} H={h} items={items} color={P.marks[0]} soft={P.soft} />,
        note: { text: `${m.name}: ${on} of ${items.length} on target${on < items.length ? `; ${items.filter((i) => i.v < i.target).map((i) => i.name).slice(0, 2).join(" and ")} below` : ""}.`, tone: on === items.length ? "good" : "bad" },
        help: { kind: "bullet", lines: ["Targets: Google calls a PageSpeed score of 90 and up good; Core Web Vitals should pass for every visitor; fresh content 40% and up, an SEO score of 80 and up and alt text on 90% of images are what the model treats as healthy."] },
      };
    }
    case "toplist": {
      const r = spec.report;
      const sel = ctx.filters.find((f) => f.dim.label === r.itemLabel)?.value;
      let rows = reportRows(r, a, ctx.filters);
      const kw = !!spec.keyword;
      // Keyword positions: a smaller number is better, so a move up the page is the last month's position minus this one's.
      const climbed = (x: ReportRow) => { const r = x.history.filter((v): v is number => v != null); return r.length >= 2 ? r[r.length - 2] - r[r.length - 1] : -Infinity; };
      // A report with no monthly series (a statement, an aging list) ranks by its first number column (STELLA's balance, amount).
      const feedCol = !kw && !rows.some((x) => x.cur != null) ? (r.columns || []).find((c) => c.format !== "text" && r.items.some((it) => typeof it.extra?.[c.key] === "number")) : undefined;
      const val = (x: ReportRow): number | null => x.cur ?? (feedCol && typeof x.item.extra?.[feedCol.key] === "number" ? (x.item.extra[feedCol.key] as number) : null);
      if (kw) rows = rows.slice().sort((x, y) => climbed(y) - climbed(x));
      else rows = rows.slice().sort((x, y) => (val(y) ?? -1) - (val(x) ?? -1));
      const mx = Math.max(1, ...rows.map((x) => Math.abs(val(x) ?? 0)));
      const full = biHref(reportAddress(a, spec.area, r));
      return {
        title: spec.title, sub: `of ${r.items.length} ${r.itemLabel.toLowerCase()}${r.items.length === 1 ? "" : "s"}`.replace(/ys$/, "ies").replace(/ss$/, "sses"),
        link: { label: kw ? `All ${r.items.length} keywords ›` : "Full table ›", href: full, tip: reportName(r) },
        html: true,
        body: (_w, h) => {
          const n = Math.max(3, Math.floor((h - 22) / 24));
          return (
            <table className="w-full table-fixed border-collapse text-[12px]" data-bi-toplist>
              <colgroup><col /><col style={{ width: kw ? 62 : "26%" }} /><col style={{ width: 68 }} /><col style={{ width: 62 }} /></colgroup>
              <thead><tr className="text-left text-[10.5px] uppercase tracking-wider text-slate-500">
                <th className="border-b px-1.5 pb-1 font-semibold" style={{ borderColor: LINE }}>{r.itemLabel}</th>
                <th className="border-b px-1.5 pb-1 font-semibold" style={{ borderColor: LINE }}>{kw ? "Position" : ""}</th>
                <th className="border-b px-1.5 pb-1 text-right font-semibold" style={{ borderColor: LINE }}>{kw ? "Change" : feedCol ? plainWords(feedCol.label) : "Now"}</th>
                <th className="border-b px-1.5 pb-1 text-right font-semibold" style={{ borderColor: LINE }}>{kw ? "Searches" : "Change"}</th>
              </tr></thead>
              <tbody>
                {rows.slice(0, n).map((x) => {
                  const pos = x.history.filter((v) => v != null).slice(-1)[0];
                  const prevPos = x.history.filter((v) => v != null).slice(-2)[0];
                  const moved = pos != null && prevPos != null ? Math.round((prevPos as number) - (pos as number)) : null;
                  return (
                    <tr key={x.name} className="h-6 cursor-pointer hover:bg-slate-50" onClick={() => ctx.go(biHref(reportAddress(a, spec.area, r, x.name)))} data-bi-row={x.name}>
                      <td className="truncate border-b border-slate-100 px-1.5" title={x.name} style={{ fontWeight: sel === x.name ? 650 : 400 }}>{x.name}</td>
                      {kw ? <td className="border-b border-slate-100 px-1.5 font-semibold tabular-nums">{pos != null ? Math.round(pos as number) : "n/a"}</td>
                        : <td className="border-b border-slate-100 px-1.5"><span className="inline-block h-1.5 rounded-r" style={{ width: `${Math.max(4, (Math.abs(val(x) ?? 0) / mx) * 100)}%`, background: P.marks[0] }} /></td>}
                      {kw ? <td className="border-b border-slate-100 px-1.5 text-right tabular-nums" style={{ color: moved == null || moved === 0 ? SLATE : moved > 0 ? DELTA_COLORS.up : DELTA_COLORS.down }}>{moved == null ? "n/a" : moved === 0 ? "0" : `${moved > 0 ? "▲" : "▼"} ${Math.abs(moved)}`}</td>
                        : <td className="border-b border-slate-100 px-1.5 text-right font-semibold tabular-nums">{feedCol ? fmtValue(val(x), feedCol.format === "text" ? r.format : feedCol.format) : fmtValue(x.cur, r.format)}</td>}
                      {kw ? <td className="border-b border-slate-100 px-1.5 text-right tabular-nums">{x.item.extra?.volume != null ? Number(x.item.extra.volume).toLocaleString("en-US") : "n/a"}</td>
                        : <td className="border-b border-slate-100 px-1.5 text-right tabular-nums" style={{ color: x.good == null ? SLATE : x.good ? DELTA_COLORS.up : DELTA_COLORS.down }}>{x.changePct == null ? (feedCol ? "" : "n/a") : `${x.changePct >= 0 ? "+" : "-"}${Math.abs(x.changePct).toFixed(0)}%`}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          );
        },
        note: reportNote(ctx, r, reportRows(r, a)), help: { kind: "toplist", lines: reportHelp(r, answers) },
      };
    }
    case "reports": {
      const groups = areaReportGroups(spec.area);
      const total = areaReportCount(spec.area);
      return {
        title: spec.title, sub: `${total} full ${total === 1 ? "table" : "tables"}`, html: true,
        body: () => (
          <div className="absolute inset-0 flex flex-col gap-px overflow-y-auto" data-tour="insights-area-reports">
            {groups.map((g) => (
              <Link key={g.section.key} to={biHref(reportAddress(a, spec.area, sectionReport(spec.area, g.section)!))} data-bi-section={g.section.key} className="flex min-h-[26px] items-center gap-2 rounded-md px-1.5 text-[12px] text-slate-800 hover:bg-slate-50">
                <span className="min-w-0 flex-1 truncate">{g.section.label}</span>
                <em className="rounded-full bg-slate-100 px-1.5 text-[11px] not-italic text-slate-500">{g.reports.length}</em>
              </Link>
            ))}
            <Link to={biHref(reportAddress(a, spec.area, sectionReport(spec.area, groups[0].section)!))} className="flex min-h-[26px] items-center px-1.5 text-[12px] font-semibold" style={{ color: ACCENT }}>All {total} reports ›</Link>
          </div>
        ),
        note: { text: `${m.name}: every report in ${spec.area.label} opens as a full table you can sort, search and export.`, tone: "none" },
        help: { kind: "reports", lines: [] },
      };
    }
    case "products": {
      // ARGUS: each product's score in its own color (the series IS that product's data), each opening that product's Insights.
      const scored = spec.items.filter((x) => x.score != null);
      const items: BarItem[] = scored.map((x) => ({
        name: x.label, v: x.score!, dot: bandDotColor(x.score), color: BI_DATA_COLORS[x.product].marks[0],
        tip: `${x.label} Score|${x.score} of 100${x.prior != null ? `|${x.score! === x.prior ? "No change since last month" : `${x.score! > x.prior ? "Up" : "Down"} ${Math.abs(x.score! - x.prior)} since last month`}` : x.movementPct != null ? `|${x.movementPct >= 0 ? "Up" : "Down"} ${pctText(x.movementPct)} this month` : ""}|Open ${x.label} Insights`,
        onOpen: () => ctx.go(x.href), openLabel: `Open ${x.label} Insights`,
      }));
      const none = spec.items.filter((x) => x.score == null);
      const low = scored.slice().sort((p, q) => p.score! - q.score!)[0];
      return {
        title: spec.title, sub: "› opens that product's Insights",
        html: true,
        body: (w, h) => (
          <div className="flex h-full flex-col" style={{ color: ACCENT }}>
            <div className="min-h-0 flex-1">{items.length ? <BarList W={w} H={Math.max(40, h - (none.length ? 22 : 0))} items={items} fmt="score" color={P.marks[0]} labelWidth={120} /> : null}</div>
            {none.length > 0 && (
              <div className="flex flex-wrap gap-x-3 text-[11.5px] text-slate-500" data-bi-products-unscored>
                {none.map((x) => <Link key={x.product} to={x.href} className="hover:underline" style={{ color: ACCENT }}>{x.label}: no score yet ›</Link>)}
              </div>
            )}
          </div>
        ),
        note: low ? scoreNote(m.name, `${low.label}, the lowest product,`, low.score, low.prior ?? null) : { text: `${m.name}: no product has a score yet.`, tone: "none" },
        help: { kind: "scores", lines: [PRODUCT_SCORE_HELP] },
      };
    }
    case "mini": {
      const area = spec.area;
      const dp = areaDataPoints(area)[0];
      const intel = area.group === "intelligence";
      const s = dp ? dp.series.slice(-12) : [];
      const fc = intel && dp ? projectionOf(s) : null;
      const ins = gi[area.key] || { well: [], focus: [] };
      const k = dp ? kpiOf(area, area.sections.find((x) => x.section?.dataPoints.some((d) => d.key === dp.key)) || null, dp, a) : null;
      const d = area.score != null && area.prior != null ? area.score - area.prior : null;
      return {
        title: area.label,
        // ARGUS Cross-Platform Performance has a score and no monthly line of its own: it is the products' scores.
        sub: dp ? plainWords(dp.label) : area.score != null ? "Each product's score" : areaBlankLabel(area),
        go: biHref(areaAddress(a, area)),
        body: (w, h) => (
          <div className="flex h-full flex-col">
            <div className="flex items-baseline gap-2">
              <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: bandDotColor(area.score) }} />
              <span className="text-[22px] font-semibold tabular-nums text-slate-900">{area.score ?? "n/a"}</span>
              {d != null && d !== 0 && <span className="text-[11.5px] font-semibold" style={{ color: d > 0 ? DELTA_COLORS.up : DELTA_COLORS.down }}>{d > 0 ? "▲" : "▼"} {Math.abs(d)}</span>}
              <span className="ml-auto truncate text-[11px] text-slate-500">{ins.well.length} doing well · {ins.focus.length} to focus on</span>
            </div>
            <div className="min-h-0 flex-1">
              {dp ? <LineChart W={w} H={Math.max(30, h - 30)} bare labels={Array.from({ length: s.length + (fc ? 3 : 0) }, () => "")}
                fmt={dp.format} band={fc ? [...s.map(() => null), ...fc.projected.map((_, i) => [fc.bandLow[i], fc.bandHigh[i]] as [number, number])] : undefined}
                series={fc ? [{ name: "Actual", color: P.line, data: [...s, null, null, null], noDot: true }, { name: "Projected", color: P.line, dash: true, data: [...s.map((_, i) => (i === s.length - 1 ? s[i] : null)), ...fc.projected] }]
                  : [{ name: plainWords(dp.label), color: P.line, data: s, wash: true }]} />
                : <div className="flex h-full items-center text-xs text-slate-400">{area.score != null ? "Open it to see each product's score and areas." : areaBlankLabel(area) === "Not enough data yet" ? "Nothing counts these numbers month by month yet." : "Connect its data to see this area."}</div>}
            </div>
          </div>
        ),
        note: area.score == null ? (areaBlankLabel(area) === "Not enough data yet" ? { text: `${m.name}: ${plainWords(area.label)}, not enough data yet. Nothing counts these month by month yet.`, tone: "none" as Tone } : scoreNote(m.name, area.label, null, null)) : k && (k.changePct != null) ? kpiNote(ctx, k) : scoreNote(m.name, area.label, area.score, area.prior),
        help: { kind: "mini", lines: [plainWords(area.question)].filter(Boolean) },
      };
    }
  }
  return null;
}

// ── levels 1 and 2 ──────────────────────────────────────────────────────────

function DashboardPage({ data, a, answers, mode, width, sample, controls, overviewExtra }: { data: ProductInsightsData; a: BIAddress; answers: Record<string, string>; mode: Mode; width: number; sample?: boolean; controls?: ReactNode; overviewExtra?: (compact: boolean) => ReactNode }) {
  const m = data.model;
  const navigate = useNavigate();
  const P = BI_DATA_COLORS[m.product as BIProduct];
  const level = levelOf(a);
  const lock = useIntelligenceLock(m.product);
  const g: AreaGroup | null = a.view === "overview" ? null : a.group || "trends";
  const groupAreasList = g === "intelligence" ? m.intelligence : m.trends;
  const area = level === 2 ? findBIArea(m, a.group, a.area) : null;
  // The panel follows the comparison picked at the top (groupInsights with the address).
  const gi = useMemo(() => groupInsights(area ? (area.group === "intelligence" ? m.intelligence : m.trends) : groupAreasList, a), [area, m, groupAreasList, a]);
  const dims = useMemo(() => (area ? areaDimensions(area) : []), [area]);
  const filters = activeFilters(dims, a);
  const ctx: Ctx = { m, a, P, filters, dims, go: (to) => navigate(to), named: m.monthLabels };
  const [pop, setPop] = useState<{ it: BIInsight; actions?: boolean } | null>(null);
  const [whatIs, setWhatIs] = useState<WhatIs | null>(null);
  const [trend, setTrend] = useState<Kpi | null>(null);
  // A product with no scores yet (STELLA) has no score card; ARGUS leads with the Business Pulse.
  const scored = [...m.trends, ...m.intelligence].some((x) => x.score != null);
  const shared = sharesHomeKey(m.product as BIProduct);
  /** An area with reports whose sections declare no metric: statements only, never scored. */
  const statementOnlyArea = (x: AreaModel) => x.score == null && areaReportCount(x) > 0 && x.dash.sections.every((s) => s.dataPoints.length === 0);

  // Specs, KPIs and the panel for this page.
  let title = "", question = "";
  let crumbs: Array<{ label: string; href?: string }>;
  let tiles: Tile[] = [];
  let specs: VisualSpec[] = [];
  let ins: AreaInsights;
  let metric: string | null = null;
  // Every KPI card opens its number's trend (Brandon, 11 Nov 2026), on every level.
  const tileOf = (k: Kpi | null): Tile => ({
    k, dim: !!a.sel && !!k?.area && k.area.key !== a.sel,
    onClick: k && !k.unmeasured ? () => setTrend(k) : undefined,
  });
  const tileFor = (key: string) => tileOf(dpKpi(ctx, [...m.trends, ...m.intelligence], key));
  if (level === 1 && a.view === "overview") {
    const pulse = m.product === "argus";
    const t = data.tiles.find((x) => x.key === (pulse ? "pulse" : "platform"));
    title = `${m.name} Insights`;
    question = pulse ? "How the whole business is doing, across your products" : "What matters right now";
    // No crumbs on the Overview (D-PBP-S5-INSIGHTS-NAMES, 29 Nov 2026): "ARION > Insights > Overview" sat under the page's
    // own breadcrumb with the same words and no link. Trends, Intelligence and an area keep theirs (they link back).
    crumbs = [];
    const hero: Tile[] = scored ? [{ k: null, hero: { label: pulse ? "Business Pulse" : `${m.name} score`, score: t?.score ?? null, prior: t?.prior ?? null, spark: (data.history || []).map((h) => h.score), none: noScoreNeeds(m.product), ...(m.product === "stella" ? { basis: basisNote(a.keep?.basis) } : {}) }, to: shared ? undefined : biHref(groupAddress(a, "trends")) }] : [];
    tiles = [...hero, ...overviewKpiKeys(m.product as BIProduct).map(tileFor).filter((x) => x.k)];
    specs = overviewVisuals(m, a);
    ins = panelInsights(m.trends, gi, a.sel);
  } else if (level === 1) {
    const t = data.tiles.find((x) => x.key === (g === "intelligence" ? "intelligence" : "trend"));
    title = groupName(g!);
    question = g === "intelligence" ? "Where things are heading, by area" : "How each area is moving, by area";
    crumbs = [{ label: `${m.name} Insights`, href: biHref(overviewAddress(a)) }, { label: groupName(g!) }];
    tiles = [...(scored ? [{ k: null, hero: { label: `${groupName(g!)} score`, score: t?.score ?? null, prior: t?.prior ?? null, spark: [], none: noScoreNeeds(m.product) } } as Tile] : []),
      ...groupKpis(groupAreasList, a, 5).map(tileOf)];
    specs = groupVisuals(groupAreasList, a, g!);
    ins = panelInsights(groupAreasList, gi, a.sel);
  } else {
    const ar = area!;
    const v = areaVisuals(ar, a.metric, m, a);
    metric = v.metric;
    title = ar.label;
    question = plainWords(ar.question);
    crumbs = [{ label: `${m.name} Insights`, href: biHref(overviewAddress(a)) }, ...(shared ? [] : [{ label: groupName(ar.group), href: biHref(groupAddress(a, ar.group)) }]), { label: ar.label }];
    tiles = [...(ar.score != null || scored ? [{ k: null, hero: { label: `${ar.label} score`, score: ar.score, prior: ar.prior, spark: [], none: noScoreNeeds(m.product) } } as Tile] : []),
      ...areaKpis(ar, a, 5).map((k) => ({ ...tileOf(k), on: k.key === metric }))];
    specs = v.visuals;
    ins = panelInsights([ar], gi);
  }
  // What the numbers on this page are read against: the comparison picked at the top, never a second baseline.
  const sub = g === "intelligence" || area?.group === "intelligence"
    // D-PBP-S1-INSIGHTS-INTEL-UI (29 Nov): Intelligence looks ahead, Overview and Trends look back; each says which.
    ? "Where your numbers are heading over the next 3 months, read from your last 12 months (Overview and Trends look back)"
    // "From your books" is STELLA's (its numbers are the books); ARION's website numbers never said so (D-ARION-INSIGHTS-FROM-BOOKS, 20 Nov 2026).
    : !scored && m.product === "stella" ? `From your books, ${RANGE_LABEL[a.range].toLowerCase()} ${AGAINST[a.compare]}`
    : `${RANGE_LABEL[a.range]} ${AGAINST[a.compare]} (looking back; Intelligence forecasts ahead)`;
  const visuals = specs.map((s) => ({ s, v: buildVisual(s, ctx, answers, gi) })).filter((x): x is { s: VisualSpec; v: VizModel } => !!x.v);

  // Slicers
  const len = area ? modelSeriesLength([area]) : modelSeriesLength(groupAreasList);
  const cmpOpts = (["prev", "yoy"] as const).map((c) => ({ v: c, label: COMPARE_LABEL[c], disabled: compareFits(len, a.range, c) ? undefined : `Needs ${c === "prev" ? a.range * 2 : a.range + 12} months of history; this has ${len}` }));
  const cmpFits = compareFits(len, a.range, a.compare);
  const selArea = a.sel ? groupAreasList.find((x) => x.key === a.sel) : null;
  const chip = selArea
    ? { label: selArea.label, open: biHref(areaAddress(a, selArea)), clear: biHref({ ...a, sel: undefined }) }
    : filters[0] ? { label: `${filters.map((f) => f.value).join(" and ")}`, note: `Charts by ${filters.map((f) => f.dim.label.toLowerCase()).join(" and ")} show only ${filters.length > 1 ? "these" : "it"}; the other numbers are the whole area.`, clear: biHref({ ...a, fa: undefined, fb: undefined }) } : null;
  const changed = a.range !== 3 || a.compare !== "prev" || !!a.sel || !!a.fa || !!a.fb;
  const firstReport = area ? area.sections.flatMap((s) => s.reports)[0] : undefined;
  const allReports = area ? (firstReport ? biHref(reportAddress(a, area, firstReport)) : biHref(catalogueAddress(a))) : biHref(catalogueAddress(a));
  const hasReports = area ? areaReportCount(area) > 0 : reportEntries(m).length > 0;
  const hasScoreChart = visuals.some(({ s }) => s.kind === "scores");
  // Nothing on the page can be compared over the picked window (no history that far back, or the source stopped reporting).
  const noCompare = (!cmpFits && (area ? areaDataPoints(area).length > 0 : true)) || (tiles.some((t) => t.k && !t.k.unmeasured) && tiles.every((t) => !t.k || t.k.unmeasured || t.k.changePct == null) && g !== "intelligence" && area?.group !== "intelligence");
  // When the numbers stop before this month (a source that has not reported since), the windows end at the latest month with data; say which.
  const shownDps = (area ? [area] : groupAreasList).flatMap((x) => areaDataPoints(x));
  const lag = shownDps.length ? Math.min(...shownDps.map((d) => trailingGap(d.series))) : 0;
  const latest = lag > 0 && shownDps[0] ? monthsBack(shownDps[0].series.length, m.monthLabels).long[shownDps[0].series.length - 1 - lag] : null;

  const desk = mode === "desk";
  // Three visuals a row where the canvas is wide enough for a readable chart (about 260px each), else two.
  const cols = mode === "phone" ? 1 : mode === "tablet" ? 2 : width >= 1180 ? 3 : 2;
  const rows = Math.ceil(visuals.length / cols);
  const backTo = level === 2 ? biHref(backFromArea(a, area!)) : null;
  // The trend popup's way on: open the number's area (from a summary), or draw it on this area's main chart.
  const trendActions = (k: Kpi): ReactNode => {
    if (!k.area) return null;
    if (level !== 2 || !area || k.area.key !== area.key) {
      return <Link to={biHref(areaAddress(a, k.area, k.key))} onClick={() => setTrend(null)} className="rounded-lg px-3 py-2 text-[13px] font-semibold text-white" style={{ background: ACCENT }} data-bi-trend-open>Open {k.area.label} ›</Link>;
    }
    if (k.key === metric || !areaDataPoints(area).some((d) => d.key === k.key)) return null;
    return <button type="button" onClick={() => { setTrend(null); navigate(biHref({ ...a, metric: k.key }), { replace: true }); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-800 hover:bg-slate-50" data-bi-trend-main>Show it on the main chart</button>;
  };

  return (
    <div className={`flex min-h-0 flex-col gap-2.5 ${desk ? "h-full" : ""}`} data-bi-level={level}>
      {/* Row A: back, breadcrumbs, title, tabs, All reports */}
      <div className="flex flex-shrink-0 flex-wrap items-end gap-x-3 gap-y-2">
        {backTo && <Link to={backTo} className="inline-flex h-[30px] flex-shrink-0 items-center gap-1 self-center rounded-lg border bg-white px-2.5 text-[12.5px] text-slate-700 hover:text-slate-900" style={{ borderColor: LINE }} data-bi-back><ChevronLeft className="h-3.5 w-3.5" />Back</Link>}
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
          {crumbs.length > 0 && <Crumbs parts={crumbs} />}
          <h1 className="m-0 mt-px text-[19px] font-semibold leading-6 tracking-tight text-slate-900 sm:truncate">
            {title}<em className="block text-[12.5px] font-normal not-italic text-slate-500 sm:ml-2.5 sm:inline">{question}</em>
          </h1>
        </div>
        {sample && <span className="self-center rounded-full border px-2.5 py-0.5 text-[11px]" style={{ color: INSIGHT_COLORS.focus, background: INSIGHT_COLORS.focusTint, borderColor: INSIGHT_COLORS.focusFill }} data-bi-sample>Sample data, not your numbers</span>}
        <Tabs a={a} m={m} locked={lock} />
        {hasReports && <Link to={allReports} className="inline-flex h-8 flex-shrink-0 items-center whitespace-nowrap rounded-lg border bg-white px-3 text-[13px] font-medium text-slate-800 hover:text-slate-900" style={{ borderColor: LINE }} data-tour="insights-all-reports" data-bi-all-reports>All reports</Link>}
      </div>

      {/* Row B: slicers */}
      {/* PBP-44: on a phone the slicers wrap onto as many rows as they need ("Last year" was cut at the edge). */}
      <div className={`flex flex-shrink-0 items-center gap-2 rounded-[10px] border bg-white px-2.5 flex-wrap py-1.5 min-h-[42px]`} style={{ borderColor: LINE }} data-tour="insights-slicers" data-bi-slicers>
        {level === 2 && (
          <>
            <select aria-label="Area" value={area!.key} data-tour="insights-area-select" onChange={(e) => { const x = findBIArea(m, area!.group, e.target.value); if (x) navigate(biHref(areaAddress(a, x))); }}
              className="h-7 max-w-[180px] flex-shrink-0 rounded-[7px] border bg-white px-1.5 text-[12.5px] font-semibold" style={{ borderColor: LINE }}>
              {(area!.group === "intelligence" ? m.intelligence : m.trends).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
            <span className="h-[22px] w-px flex-shrink-0 bg-slate-200" />
          </>
        )}
        {level === 1 && groupAreasList.length > 0 && (!scored || groupAreasList.some(statementOnlyArea)) && (
          // An area that holds statements and no score (STELLA's Revenue Quality, The books) is not on Score by area,
          // so the areas open from here; with no score at all (new books) this is the only way in.
          <>
            <select aria-label="Open an area" value="" data-tour="insights-area-select" data-bi-area-open onChange={(e) => { const x = findBIArea(m, "trends", e.target.value); if (x) navigate(biHref(areaAddress(a, x))); }}
              className="h-7 max-w-[180px] flex-shrink-0 rounded-[7px] border bg-white px-1.5 text-[12.5px] font-semibold" style={{ borderColor: LINE }}>
              <option value="">Open an area</option>
              {groupAreasList.filter((x) => areaReportCount(x) > 0).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
            <span className="h-[22px] w-px flex-shrink-0 bg-slate-200" />
          </>
        )}
        <Seg label="Date range" value={a.range} onPick={(r) => navigate(biHref({ ...a, range: r }), { replace: true })} options={RANGES.map((r) => ({ v: r, label: RANGE_SHORT[r] }))} tour="insights-range" />
        {controls && <div className="flex max-w-full flex-shrink-0 items-center" data-bi-controls>{controls}</div>}
        <Seg label="Compare to" value={a.compare} onPick={(c) => navigate(biHref({ ...a, compare: c }), { replace: true })} options={cmpOpts} />
        <span className="h-[22px] w-px flex-shrink-0 bg-slate-200" />
        {chip ? (
          <span className="inline-flex min-w-0 flex-shrink-0 items-center gap-1.5 rounded-full py-[3px] pl-2.5 pr-1 text-[12px]" style={{ background: ACCENT_TINT, color: ACCENT }} data-bi-chip title={"note" in chip ? chip.note : undefined}>
            Filtered to <b className="max-w-[200px] truncate font-semibold">{chip.label}</b>
            {"open" in chip && chip.open && <Link to={chip.open} className="rounded-full bg-white px-2 py-px text-[11.5px]" style={{ color: ACCENT }}>Open ›</Link>}
            <Link to={chip.clear} replace aria-label="Clear the filter" className="rounded-full bg-white px-2 py-px text-[11.5px]" style={{ color: ACCENT }}>✕</Link>
          </span>
        ) : (
          <span className="min-w-0 truncate whitespace-nowrap text-[11.5px] text-slate-500">
            {!cmpFits ? `Not enough history to compare ${RANGE_LABEL[a.range].toLowerCase()} with ${COMPARE_LABEL[a.compare].toLowerCase()} yet.` : level === 2 && dims.length ? `${pointVerb(mode === "phone")} a bar or slice to filter the page` : level === 1 && hasScoreChart ? `${pointVerb(mode === "phone")} a bar in Score by area to filter the page` : `${pointVerb(mode === "phone")} a number for its trend`}
            {latest && <b className="ml-2 font-semibold text-slate-600" data-bi-latest>Latest numbers: {latest}</b>}
          </span>
        )}
        {chip && "note" in chip && <span className="hidden min-w-0 truncate text-[11.5px] text-slate-500 min-[1280px]:inline" data-bi-filter-note>{chip.note}</span>}
        <span className="flex-1" />
        {changed && <Link to={biHref({ ...a, range: 3, compare: "prev", sel: undefined, fa: undefined, fb: undefined })} replace className="inline-flex h-7 flex-shrink-0 items-center rounded-lg border bg-white px-2.5 text-[12px] text-slate-700" style={{ borderColor: LINE }}>Reset</Link>}
      </div>

      {/* KPI band */}
      <KpiBand tiles={tiles} a={a} color={P.line} mode={mode} month={a.range === 1 && shownDps[0] ? monthsBack(shownDps[0].series.length, m.monthLabels).long[shownDps[0].series.length - 1 - lag] || null : null} />

      {/* After the score band, on the Overview only: SPARK's Growth scorecard (16 Nov 2026, MOCKUP_GROWTH_SCORECARD_2026-11-10). Compact on a desk so the page still fits the window. */}
      {level === 1 && a.view === "overview" && overviewExtra ? overviewExtra(desk) : null}

      {/* IDA says + visuals */}
      <div className={desk ? "grid min-h-0 flex-1 gap-2.5" : "flex flex-col gap-2.5"} style={desk ? { gridTemplateColumns: "minmax(290px, 27%) minmax(0, 1fr)" } : undefined}>
        <IdaSays ins={ins} a={a} sub={sub} mode={mode} onMeaning={(it, actions) => setPop({ it, actions })} onTrend={setTrend}
          empty={area?.key === "cross_platform" ? "These are each product's scores. Each product's Doing well and Focus are on its own Insights: open it from Score by product." : level === 2 && area?.score == null && scored ? "This area has no score yet, so there is nothing to call out." : noCompare ? `Not enough history yet to compare ${RANGE_LABEL[a.range].toLowerCase()} with ${COMPARE_LABEL[a.compare].toLowerCase()}, so nothing is called out. Pick another comparison above.` : level === 2 && area?.score == null ? "Nothing in these statements needs a call-out this month." : undefined} />
        <div data-tour="insights-visuals" data-bi-visuals className="grid min-h-0 gap-2.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: desk ? `repeat(${Math.max(1, rows)}, minmax(0, 1fr))` : undefined }}>
          {visuals.map(({ s, v }, i) => (
            <VisualFrame key={s.id} v={v} mode={mode} tour={i === 0 ? "insights-first-visual" : undefined}
              onWhatIs={() => setWhatIs({ title: v.title, kind: v.help.kind, lines: v.help.lines, note: v.note })} />
          ))}
          {!visuals.length && <div className="rounded-[10px] border bg-white p-4 text-sm text-slate-500" style={{ borderColor: LINE }}>{area && areaBlankLabel(area) === "Not enough data yet" ? "No charts yet: not enough data yet. Nothing counts these numbers month by month yet." : "No charts yet: this needs connected data and a month to compare."}</div>}
        </div>
      </div>

      {pop && <MeaningPopup it={pop.it} product={m.name} a={a} actionsFirst={pop.actions} onClose={() => setPop(null)} onTrend={(k) => { setPop(null); setTrend(k); }} />}
      {whatIs && <WhatIsPopup w={whatIs} onClose={() => setWhatIs(null)} />}
      {trend && <TrendPopup k={trend} a={a} P={P} named={m.monthLabels} note={kpiNote(ctx, trend)} onClose={() => setTrend(null)} actions={trendActions(trend)} />}
    </div>
  );
}

// ── level 3: the full table ─────────────────────────────────────────────────

export interface ExtraReport {
  /** Opened as ?report=more:<id>. */
  id: string;
  label: string;
  /** A product page this entry opens instead (Contact scoring, the SEO report). */
  href?: string;
  /** Drawn in the table's place (the Lead pool card). */
  render?: ReactNode;
}

type SortKey = "name" | "cur" | "prev" | "changePct" | "share" | `x:${string}` | `m:${number}`;

function safeDeep(r: DetailReport): DeepReportData | null {
  try { return deriveDeepReport(r, deepConfigFor(r.id)); } catch { return null; }
}

function extraColumns(report: DetailReport): Array<{ key: string; label: string; format: ValueFormat | "text" }> {
  if (report.columns?.length) return report.columns.map((c) => ({ key: c.key, label: plainWords(c.label), format: c.format }));
  const keys: string[] = [];
  for (const it of report.items) for (const k of Object.keys(it.extra || {})) if (!keys.includes(k) && k !== "lowerIsBetter") keys.push(k);
  return keys.map((k) => ({ key: k, label: k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), format: "text" as const }));
}

function cellText(v: number | string | null | undefined, format: ValueFormat | "text"): string {
  if (v == null || v === "") return "";
  if (format === "text" || typeof v === "string") return plainWords(String(v));
  return fmtValue(v, format);
}

function TablePage({ data, a, answers, mode, extras, controls, reportActions }: { data: ProductInsightsData; a: BIAddress; answers: Record<string, string>; mode: Mode; extras: ExtraReport[]; controls?: ReactNode; reportActions?: (r: DetailReport) => ReactNode }) {
  const m = data.model;
  const navigate = useNavigate();
  const P = BI_DATA_COLORS[m.product as BIProduct];
  const desk = mode === "desk";
  const extraOpen = a.report?.startsWith("more:") ? extras.find((x) => `more:${x.id}` === a.report) : undefined;
  const scoped = a.view === "group";
  const areaHit = scoped ? findBIArea(m, a.group, a.area) : null;
  const picked = scoped ? (areaHit ? { area: areaHit, report: findReport(areaHit, a.report) } : null) : catalogueReport(m, a);
  const area = picked?.area || null;
  const report = picked?.report || null;
  const dims = useMemo(() => (area ? areaDimensions(area) : []), [area]);
  const filters = scoped ? activeFilters(dims, a) : [];
  const ctx: Ctx = { m, a, P, filters, dims, go: (to) => navigate(to) };
  const [q, setQ] = useState(a.q || "");
  const [rq, setRq] = useState("");
  // The category filter on the report list (16 Nov 2026): none selected = All; selected = the union. Remembered per viewer.
  const [cats, setCats] = useState<Set<string>>(() => loadSelectedCategories(m.product as InsightsProduct));
  const [flt, setFlt] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 } | null>(null);
  const [view, setView] = useState<"table" | "analysis">("table");
  const [whatIs, setWhatIs] = useState<WhatIs | null>(null);
  useEffect(() => { setFlt(""); setSort(null); setView("table"); }, [report?.id]);

  // The report list on the left.
  const entries = scoped && area
    ? area.sections.flatMap((s) => s.reports.map((r) => ({ area, section: s, report: r })))
    : reportEntries(m).map((e) => ({ area: e.area, section: e.section, report: e.report }));
  const words = rq.toLowerCase().split(/\s+/).filter(Boolean);
  // Categories: one per list row (reports, then More reports). The chips only show on the all-reports list, with two or more categories.
  const rowCats = [
    ...entries.map((e) => categoryOf(m.product as InsightsProduct, e.report)),
    ...extras.map((x) => extraCategoryOf(m.product as InsightsProduct, x.id)),
  ];
  const chips = scoped ? [] : categoryChips(m.product as InsightsProduct, rowCats);
  const catOn = chips.length > 1 ? cats : new Set<string>();
  const pickCat = (name: string | null) => {
    const next = name === null ? new Set<string>() : toggleCategory(cats, name);
    setCats(next);
    saveSelectedCategories(m.product as InsightsProduct, next);
  };
  const shownEntries = entries.filter((e) => passesCategories(categoryOf(m.product as InsightsProduct, e.report), catOn) && (!words.length || words.every((w) => [reportName(e.report), e.section.label, e.area.label, answers[e.report.id] || ""].join(" ").toLowerCase().includes(w))));
  const shownExtras = extras.filter((x) => passesCategories(extraCategoryOf(m.product as InsightsProduct, x.id), catOn));
  const hrefOf = (e: { area: AreaModel; report: DetailReport }) => biHref(scoped ? reportAddress(a, e.area, e.report) : catalogueAddress(a, e.area, e.report));

  let body: ReactNode = null;
  let title = "Reports";
  let em = "";
  let csv: (() => string) | null = null;
  if (extraOpen) {
    title = extraOpen.label;
    body = <div className="min-h-0 flex-1 overflow-y-auto p-3">{extraOpen.render}</div>;
  } else if (report && area) {
    const sec = sectionOfReport(area, report.id);
    title = reportName(report);
    em = `${groupName(area.group)}, ${area.label}${sec ? `, ${sec.label}` : ""}`;
    const rows = reportRows(report, a, filters);
    const ex = extraColumns(report);
    const hasSeries = rows.some((r) => r.cur != null);
    const len = Math.min(12, Math.max(0, ...rows.map((r) => r.history.length)));
    const mon = monthsBack(len, report.monthLabels || m.monthLabels);
    // The filter: a text column with a few values (keyword intent, a campaign...), else which way it moved.
    const textCol = ex.find((c) => c.format === "text" && (() => { const vs = new Set(report.items.map((it) => String(it.extra?.[c.key] ?? "")).filter(Boolean)); return vs.size >= 2 && vs.size <= 12; })());
    const fltOpts = textCol ? [...new Set(report.items.map((it) => String(it.extra?.[textCol.key] ?? "")).filter(Boolean))] : hasSeries ? ["Moving the right way", "Moving the wrong way"] : [];
    const qw = q.toLowerCase();
    let shown = rows.filter((r) => {
      if (flt && textCol && String(r.item.extra?.[textCol.key] ?? "") !== flt) return false;
      if (flt && !textCol) { if (flt === "Moving the right way" && r.good !== true) return false; if (flt === "Moving the wrong way" && r.good !== false) return false; }
      if (!qw) return true;
      return [r.name, ...ex.map((c) => String(r.item.extra?.[c.key] ?? ""))].join(" ").toLowerCase().includes(qw);
    });
    const valOf = (r: ReportRow, k: SortKey): number | string | null => {
      if (k === "name") return r.name.toLowerCase();
      if (k.startsWith("x:")) { const v = r.item.extra?.[k.slice(2)]; return v == null ? null : typeof v === "number" ? v : String(v).toLowerCase(); }
      if (k.startsWith("m:")) { const i = Number(k.slice(2)); return r.history.slice(-len)[i] ?? null; }
      return (r as unknown as Record<string, number | null>)[k] ?? null;
    };
    const srt = sort || (hasSeries ? { k: (report.id === "keyword_movement" ? "cur" : "cur") as SortKey, dir: (report.id === "keyword_movement" || !report.higherIsBetter ? 1 : -1) as 1 | -1 } : null);
    if (srt) shown = shown.slice().sort((x, y) => {
      const A = valOf(x, srt.k), B = valOf(y, srt.k);
      if (A == null && B == null) return 0;
      if (A == null) return 1;
      if (B == null) return -1;
      return (typeof A === "number" && typeof B === "number" ? A - B : String(A).localeCompare(String(B))) * srt.dir;
    });
    const cmpWord = COMPARE_LABEL[a.compare];
    // A row opens its detail. The report goes in the address too (D-STELLA-REPORTS-ROW-DEFAULT, 29 Nov 2026): the
    // report that opens first has no report in the address, and an item without one was dropped, so a click on its
    // rows did nothing until the report was picked from the list.
    const openRow = (name: string) => navigate(biHref({ ...a, report: a.report || report.id, item: name }), { replace: true });
    const head: Array<{ k: SortKey; label: string; num?: boolean }> = [
      { k: "name", label: report.itemLabel },
      ...ex.map((c) => ({ k: `x:${c.key}` as SortKey, label: c.label, num: c.format !== "text" })),
      ...(hasSeries ? [
        { k: "cur" as SortKey, label: a.range === 1 ? "Latest month" : `${RANGE_SHORT[a.range]}, a month`, num: true },
        { k: "prev" as SortKey, label: cmpWord, num: true },
        { k: "changePct" as SortKey, label: "Change", num: true },
        ...(rows.some((r) => r.share != null) ? [{ k: "share" as SortKey, label: "Share", num: true }] : []),
        ...mon.short.map((l, i) => ({ k: `m:${i}` as SortKey, label: l, num: true })),
      ] : []),
    ];
    const cell = (r: ReportRow, h: { k: SortKey }): { text: string; color?: string } => {
      if (h.k === "name") return { text: r.name };
      if (h.k.startsWith("x:")) { const c = ex.find((x) => `x:${x.key}` === h.k)!; return { text: cellText(r.item.extra?.[c.key], c.format) }; }
      if (h.k === "cur") return { text: fmtValue(r.cur, report.format) };
      if (h.k === "prev") return { text: r.prev == null ? "" : fmtValue(r.prev, report.format) };
      if (h.k === "changePct") return { text: r.changePct == null ? "" : `${r.changePct >= 0 ? "+" : "-"}${Math.abs(r.changePct).toFixed(1)}%`, color: r.good == null ? undefined : r.good ? DELTA_COLORS.up : DELTA_COLORS.down };
      if (h.k === "share") return { text: r.share == null ? "" : `${r.share.toFixed(1)}%` };
      const i = Number(h.k.slice(2));
      const v = r.history.slice(-len)[i];
      return { text: v == null ? "" : fmtValue(v, report.format) };
    };
    csv = () => {
      const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
      return [head.map((h) => esc(h.k.startsWith("m:") ? mon.long[Number(h.k.slice(2))] : h.label)).join(","), ...shown.map((r) => head.map((h) => {
        if (h.k === "name") return esc(r.name);
        if (h.k.startsWith("x:")) { const v = r.item.extra?.[h.k.slice(2)]; return v == null ? "" : esc(String(v)); }
        const v = valOf(r, h.k);
        return v == null ? "" : typeof v === "number" ? String(+v.toFixed(2)) : esc(String(v));
      }).join(","))].join("\n");
    };
    const note = reportNote(ctx, report, rows);
    const deep = view === "analysis" ? safeDeep(report) : null;
    const about = reportNotesFor(report.id)?.about || answers[report.id] || "";
    body = (
      <>
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2.5" style={{ borderColor: LINE }} data-tour="insights-table-tools">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this table" aria-label="Search this table" data-bi-table-search
            className="h-[30px] w-[200px] rounded-[7px] border bg-white px-2.5 text-[12.5px]" style={{ borderColor: LINE }} />
          {fltOpts.length > 0 && (
            <select value={flt} onChange={(e) => setFlt(e.target.value)} aria-label="Filter the rows" className="h-[30px] rounded-[7px] border bg-white px-2 text-[12.5px]" style={{ borderColor: LINE }} data-bi-table-filter>
              <option value="">{textCol ? `All: ${textCol.label}` : "All rows"}</option>
              {fltOpts.map((o) => <option key={o} value={o}>{plainWords(o)}</option>)}
            </select>
          )}
          {hasSeries && <Seg label="Date range" value={a.range} onPick={(r) => navigate(biHref({ ...a, range: r }), { replace: true })} options={RANGES.map((r) => ({ v: r, label: RANGE_SHORT[r] }))} />}
          {controls && <div className="flex max-w-full flex-shrink-0 items-center" data-bi-controls>{controls}</div>}
          {mode === "phone" && view === "table" && (
            // A phone has no column headers to click, so the same sort is a picker (D-PHONE390-STELLAREPORTS).
            <select value={srt ? `${srt.k}|${srt.dir}` : ""} aria-label="Sort the rows" data-bi-table-sort
              onChange={(e) => { const [k, d] = e.target.value.split("|"); setSort(k ? { k: k as SortKey, dir: (Number(d) === 1 ? 1 : -1) } : null); }}
              className="h-[36px] rounded-[7px] border bg-white px-2 text-[12.5px]" style={{ borderColor: LINE }}>
              {head.flatMap((h) => (h.num
                ? [{ v: `${h.k}|-1`, l: `${h.label}: high to low` }, { v: `${h.k}|1`, l: `${h.label}: low to high` }]
                : [{ v: `${h.k}|1`, l: `${h.label}: A to Z` }, { v: `${h.k}|-1`, l: `${h.label}: Z to A` }]))
                .map((o) => <option key={o.v} value={o.v}>Sort: {o.l}</option>)}
            </select>
          )}
          {filters.length > 0 && <span className="rounded-full px-2.5 py-0.5 text-[11.5px]" style={{ background: ACCENT_TINT, color: ACCENT }}>Filtered to {filters.map((f) => f.value).join(" and ")}</span>}
          <span className="ml-auto whitespace-nowrap text-[12px] text-slate-600"><b>{shown.length}</b> of {rows.length} rows{hasSeries && mode !== "phone" ? " · click a column to sort" : ""}</span>
          <div role="group" aria-label="View" className="flex h-[30px] overflow-hidden rounded-[7px] border" style={{ borderColor: LINE }}>
            {(["table", "analysis"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className="px-2.5 text-[12px]"
                style={view === v ? { background: ACCENT_TINT, color: ACCENT, fontWeight: 600 } : { background: "#fff", color: SLATE }}>{v === "table" ? "Table" : "Full analysis"}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 border-b px-3 py-1.5" style={{ borderColor: LINE }}>
          <NoteLine note={note} className="min-w-0 flex-1" />
          {about && <span className="hidden min-w-0 max-w-[45%] truncate text-[11.5px] text-slate-500 min-[1280px]:inline" title={plainWords(about)}>{plainWords(about)}</span>}
        </div>
        {(report.facts || []).length > 0 && (
          // What the statement itself says (STELLA: "Balanced: yes", what you are owed), first, as the old report tab showed it.
          <ul className="m-0 flex max-h-[132px] flex-shrink-0 list-none flex-col gap-1 overflow-y-auto border-b px-3 py-2" style={{ borderColor: LINE }} data-bi-facts>
            {report.facts!.map((f, i) => (
              <li key={i} className="flex items-start gap-1.5 text-[12.5px] leading-snug text-slate-800" data-bi-fact={f.tone}>
                <span aria-hidden="true" className="mt-[5px] inline-block h-[7px] w-[7px] flex-shrink-0 rounded-full" style={{ background: f.tone === "good" ? INSIGHT_COLORS.well : f.tone === "info" ? BI_COMPARE_GRAY : INSIGHT_COLORS.focusMark }} />
                <span>{plainWords(f.text)}</span>
              </li>
            ))}
          </ul>
        )}
        {view === "analysis" ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-3" data-bi-analysis>{deep ? <DeepReportView deep={deep} /> : <p className="text-sm text-slate-500">This report has no further analysis.</p>}</div>
        ) : mode === "phone" ? (
          // D-PHONE390-STELLAREPORTS (29 Nov 2026): at 390 the report table was 1574px in a 364px box and only the
          // first column and one number showed. A phone gets the base structure's DataTable cards: one card per row
          // with its number, its change and every other column as a line (the months behind More), and a tap opens
          // the row's detail as a row click does. A tablet or a computer keeps the table.
          <div data-tour="insights-report-table" data-bi-table={report.id} data-bi-phone-cards>
            <DataTable rows={shown} rowKey={(r) => r.name} onRowClick={(r) => openRow(r.name)}
              rowAttrs={(r) => ({ "data-bi-row": r.name })}
              columns={head.map((h): Column<ReportRow> => ({
                key: h.k, header: h.k.startsWith("m:") ? mon.long[Number(h.k.slice(2))] : h.label,
                phone: h.k === "name" ? "title" : h.k === "cur" ? "amount" : h.k === "changePct" ? "status" : "line",
                render: (r) => { const c = cell(r, h); return h.k === "changePct" ? (c.text ? <span className="text-[13px]" style={{ color: c.color }}>Change {c.text}</span> : null) : <span style={{ color: c.color }}>{c.text}</span>; },
              }))} emptyMessage="No rows match." />
          </div>
        ) : (
          <div className={`min-h-0 overflow-auto ${desk ? "flex-1" : "max-h-[70vh]"}`} data-tour="insights-report-table">
            <table className="w-full border-separate border-spacing-0 text-[12.5px]" data-bi-table={report.id}>
              <thead>
                <tr>
                  {head.map((h, i) => (
                    <th key={h.k} scope="col" aria-sort={srt?.k === h.k ? (srt.dir === 1 ? "ascending" : "descending") : "none"}
                      className={`sticky top-0 z-[1] cursor-pointer select-none whitespace-nowrap border-b bg-[#F7F8FC] px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 ${h.num ? "text-right" : "text-left"} ${i === 0 ? "left-0 z-[2]" : ""}`}
                      style={{ borderColor: LINE }} onClick={() => setSort({ k: h.k, dir: srt?.k === h.k ? (srt.dir === 1 ? -1 : 1) : h.num ? -1 : 1 })}>
                      {h.label}{srt?.k === h.k ? (srt.dir === 1 ? " ▲" : " ▼") : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.name} className="cursor-pointer hover:[&>td]:bg-[#FAFBFE]" onClick={() => openRow(r.name)} data-bi-row={r.name}>
                    {head.map((h, i) => {
                      const c = cell(r, h);
                      return <td key={h.k} className={`whitespace-nowrap border-b border-slate-100 px-2.5 py-1.5 ${h.num ? "text-right tabular-nums" : ""} ${i === 0 ? "sticky left-0 max-w-[260px] truncate bg-white font-semibold text-slate-900" : "text-slate-700"}`} style={{ color: c.color }} title={i === 0 ? r.name : undefined}>{c.text}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="px-3 py-3 text-xs text-slate-500">No rows match.</p>}
          </div>
        )}
      </>
    );
  }

  const exportCsv = () => {
    if (!csv) return;
    const blob = new Blob([csv()], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^a-z0-9]+/gi, "_")}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const back = scoped && area ? biHref(areaAddress(a, area)) : biHref(overviewAddress(a));
  const crumbs: Array<{ label: string; href?: string }> = [{ label: `${m.name} Insights`, href: biHref(overviewAddress(a)) }];
  if (scoped && area) crumbs.push(...(sharesHomeKey(m.product as BIProduct) ? [] : [{ label: groupName(area.group), href: biHref(groupAddress(a, area.group)) }]), { label: area.label, href: biHref(areaAddress(a, area)) });
  else crumbs.push({ label: "All reports" });
  crumbs.push({ label: title });

  // Row detail (an old ?item= address opens it too).
  const row = report && a.item ? reportRows(report, a).find((r) => r.name === a.item) || null : null;

  const list = (
    <div className={`flex min-h-0 flex-col rounded-[10px] border bg-white ${desk ? "" : "max-h-[50vh]"}`} style={{ borderColor: LINE }} data-tour="insights-report-list">
      <input type="search" value={rq} onChange={(e) => setRq(e.target.value)} placeholder={`Find a report (${rowCats.length})`} aria-label="Find a report"
        className="m-2.5 h-[30px] rounded-[7px] border px-2.5 text-[12.5px]" style={{ borderColor: LINE }} data-bi-report-search />
      {chips.length > 1 && (
        <div className="mx-2.5 mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category" data-tour="insights-report-categories" data-bi-categories>
          {[{ name: null as string | null, label: "All", count: rowCats.length, on: cats.size === 0 }, ...chips.map((c) => ({ name: c.name as string | null, label: c.name, count: c.count, on: cats.has(c.name) }))].map((c) => (
            <button key={c.label} type="button" aria-pressed={c.on} onClick={() => pickCat(c.name)} data-bi-category={c.label}
              className="rounded-full border px-2 py-[2px] text-[11.5px] leading-4"
              style={c.on ? { background: ACCENT, borderColor: ACCENT, color: "#fff", fontWeight: 600 } : { borderColor: LINE, color: "#334155" }}>
              {c.label} <span style={{ opacity: 0.7 }}>{c.count}</span>
            </button>
          ))}
        </div>
      )}
      <div className="min-h-0 overflow-y-auto px-1.5 pb-2.5">
        {(() => {
          let la = "", ls = "";
          const out: ReactNode[] = [];
          for (const e of shownEntries) {
            if (!scoped && `${e.area.group}:${e.area.key}` !== la) { la = `${e.area.group}:${e.area.key}`; ls = ""; out.push(<h5 key={`a${la}`} className="mx-1.5 mb-0.5 mt-3 text-[11.5px] font-semibold tracking-wide text-slate-900">{groupName(e.area.group)}: {e.area.label}</h5>); }
            if (e.section.key !== ls) { ls = e.section.key; out.push(<h5 key={`s${la}${ls}`} className="mx-1.5 mb-0.5 mt-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">{e.section.label}</h5>); }
            const on = report?.id === e.report.id && area?.key === e.area.key && !extraOpen;
            // The open report is marked, not a link to itself.
            out.push(on
              ? <span key={`${e.area.group}:${e.report.id}`} data-bi-list={e.report.id} aria-current="page" className="block rounded-md px-2 py-[5px] text-[12.5px]" style={{ background: ACCENT_TINT, color: ACCENT, fontWeight: 600 }}>{reportName(e.report)}</span>
              : <Link key={`${e.area.group}:${e.report.id}`} to={hrefOf(e)} data-bi-list={e.report.id} className="block rounded-md px-2 py-[5px] text-[12.5px] text-slate-800 hover:bg-slate-50">{reportName(e.report)}</Link>);
          }
          if (shownExtras.length && !words.length) {
            // D-TOUR768-LEDGER-STOP88 (29 Nov 2026): the Tour's More reports stop lights the heading AND its rows (the
            // Accountant pack, Budget vs actual, your own reports), so the card is placed clear of them, not just of the heading.
            out.push(
              <div key="more" data-tour="insights-more-reports">
                <h5 className="mx-1.5 mb-0.5 mt-3 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">More reports</h5>
                {shownExtras.map((x) => {
                  const to = x.href || biHref({ ...a, report: `more:${x.id}`, item: undefined });
                  return <Link key={`x${x.id}`} to={to} className="block rounded-md px-2 py-[5px] text-[12.5px] text-slate-800 hover:bg-slate-50" style={extraOpen?.id === x.id ? { background: ACCENT_TINT, color: ACCENT, fontWeight: 600 } : undefined} data-bi-more={x.id}>{x.label}{x.href ? " ›" : ""}</Link>;
                })}
              </div>,
            );
          }
          if (!shownEntries.length && !(shownExtras.length && !words.length)) out.push(<p key="none" className="mx-2 text-xs text-slate-500">No report matches.</p>);
          return out;
        })()}
      </div>
    </div>
  );

  return (
    <div className={`flex min-h-0 flex-col gap-2.5 ${desk ? "h-full" : ""}`} data-bi-level={3}>
      <div className="flex flex-shrink-0 flex-wrap items-end gap-x-3 gap-y-2">
        <Link to={back} className="inline-flex h-[30px] flex-shrink-0 items-center gap-1 self-center rounded-lg border bg-white px-2.5 text-[12.5px] text-slate-700" style={{ borderColor: LINE }} data-bi-back><ChevronLeft className="h-3.5 w-3.5" />Back</Link>
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
          <Crumbs parts={crumbs} />
          <h1 className="m-0 mt-px text-[19px] font-semibold leading-6 tracking-tight text-slate-900 sm:truncate">{title}{em && <em className="block text-[12.5px] font-normal not-italic text-slate-500 sm:ml-2.5 sm:inline">{em}</em>}</h1>
        </div>
        {scoped && area ? <Link to={biHref(catalogueAddress(a, area, report || undefined))} className="inline-flex h-8 items-center rounded-lg border bg-white px-3 text-[13px] font-medium text-slate-800" style={{ borderColor: LINE }}>Show reports from every area</Link>
          : area && report ? <Link to={biHref(reportAddress(a, area, report))} className="inline-flex h-8 items-center rounded-lg border bg-white px-3 text-[13px] font-medium text-slate-800" style={{ borderColor: LINE }}>Only {area.label}</Link> : null}
        {report && <WhatIsButton tour="insights-report-whatis" onClick={() => setWhatIs({ title: reportName(report), kind: report.kind === "feed" || !report.items.some((it) => it.series?.length) ? "toplist" : "bars", lines: reportHelp(report, answers), note: reportNote(ctx, report, reportRows(report, a, filters)) })} />}
        {report && reportActions && !extraOpen && <div className="flex flex-shrink-0 items-center" data-bi-report-actions>{reportActions(report)}</div>}
        {/* A report with its own exports (STELLA: CSV, Excel, PDF, Print from the books) does not get a second Export button. */}
        {csv && !(report && reportActions) && <button type="button" onClick={exportCsv} className="inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold text-white" style={{ background: ACCENT }} data-tour="insights-export" data-bi-export>Export CSV</button>}
      </div>
      <div className={desk ? "grid min-h-0 flex-1 gap-2.5" : "flex flex-col gap-2.5"} style={desk ? { gridTemplateColumns: "236px minmax(0, 1fr)" } : undefined}>
        {/* Codex money-loop r3 (9 Dec 2026, see-profit): on a narrow screen the open report is the main view; the picker is one tap away, not a screen of its own above it. */}
        {desk || !report ? list : (
          <details className="rounded-[10px] border bg-white" style={{ borderColor: LINE }} data-bi-report-picker>
            <summary className="cursor-pointer px-3 py-2 text-[12.5px] font-semibold text-slate-700">Change report ({reportName(report)})</summary>
            {list}
          </details>
        )}
        <div className="flex min-h-0 min-w-0 flex-col rounded-[10px] border bg-white" style={{ borderColor: LINE }}>
          {body || <p className="p-4 text-sm text-slate-500">That report has nothing to show for this period yet. Pick another on the left.</p>}
        </div>
      </div>
      {report && area && a.item && <RowPopup m={m} a={a} area={area} report={report} row={row} name={a.item} P={P} onClose={() => navigate(biHref({ ...a, item: undefined }), { replace: true })} />}
      {whatIs && <WhatIsPopup w={whatIs} onClose={() => setWhatIs(null)} />}
    </div>
  );
}

function RowPopup({ m, a, area, report, row, name, P, onClose }: { m: ProductInsightsModel; a: BIAddress; area: AreaModel; report: DetailReport; row: ReportRow | null; name: string; P: Ctx["P"]; onClose: () => void }) {
  const dim = areaDimensions(area).find((d) => d.label === report.itemLabel && d.values.includes(name));
  const page = recordsPage(m.product as BIProduct, area);
  const hist = row?.history.slice(-12) || [];
  const proj = row?.projection || [];
  const n = hist.length + proj.length;
  const lab: string[] = [], lng: string[] = [];
  const named = report.monthLabels || m.monthLabels;
  if (!proj.length && named && named.length >= hist.length) {
    const mb = monthsBack(hist.length, named);
    lab.push(...mb.short); lng.push(...mb.long);
  } else {
    const now = new Date();
    for (let i = 0; i < n; i++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (hist.length - 1 - i), 1));
      lab.push(d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }));
      lng.push(d.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }));
    }
  }
  const ex = extraColumns(report).map((c) => [c.label, cellText(row?.item.extra?.[c.key], c.format)] as const).filter(([, v]) => v);
  return (
    <Popup label="Row detail" wide onClose={onClose} title={<><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{report.itemLabel} in {reportName(report)}</span>{name}</>}>
      {!row && <p className="mb-3 text-[13px] text-slate-600">This row is not in the report for this period.</p>}
      {row && (
        <>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {[[a.range === 1 ? "Latest month" : `${RANGE_LABEL[a.range]}, a month`, fmtValue(row.cur, report.format)], [COMPARE_LABEL[a.compare], row.prev == null ? "n/a" : fmtValue(row.prev, report.format)], ["Change", row.changePct == null ? "n/a" : `${row.changePct >= 0 ? "+" : "-"}${Math.abs(row.changePct).toFixed(1)}%`]].map(([l, v], i) => (
              <div key={l} className="rounded-xl border border-slate-200 p-2.5">
                <div className="text-[11px] text-slate-500">{l}</div>
                <div className="text-[18px] font-semibold tabular-nums" style={i === 2 && row.good != null ? { color: row.good ? DELTA_COLORS.up : DELTA_COLORS.down } : { color: INK }}>{v}</div>
              </div>
            ))}
          </div>
          {hist.some((v) => v != null) && (
            <div className="mb-3 h-[180px]">
              <Measured className="h-full" fallback={{ w: 520, h: 180 }}>{(w, h) => (
                <LineChart W={w} H={h} labels={lab} long={lng} fmt={report.format} split={proj.length ? hist.length - 1 : undefined}
                  series={[{ name, color: P.line, data: [...hist, ...proj.map(() => null)], wash: true }, ...(proj.length ? [{ name: "Projected", color: P.line, dash: true, data: [...hist.map((_, i) => (i === hist.length - 1 ? hist[i] : null)), ...proj] }] : [])]} />
              )}</Measured>
            </div>
          )}
          {ex.length > 0 && (
            <dl className="mb-3 grid grid-cols-[minmax(0,10rem)_1fr] gap-x-3 gap-y-1 text-[13px]">
              {ex.map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="m-0 text-slate-900">{v}</dd></div>)}
            </dl>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {dim ? <Link to={biHref({ ...areaAddress(a, area), [dim.param]: name })} onClick={onClose} className="rounded-lg px-3 py-2 text-[13px] font-semibold text-white" style={{ background: ACCENT }} data-bi-show-only>Show only {name} on the dashboard ›</Link>
          : <span className="text-[12px] text-slate-500" data-bi-show-only-off>{report.itemLabel} is not one of this area's filters, so it cannot narrow the dashboard.</span>}
        {page && <Link to={page.route} onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-2 text-[13px] font-semibold text-slate-800" data-bi-records>The records are on {page.label} ›</Link>}
      </div>
    </Popup>
  );
}

// ── one product's Insights ──────────────────────────────────────────────────

export function InsightsBIView({ data, address, answers, extraReports = [], sample, controls, reportActions, overviewExtra }: {
  data: ProductInsightsData;
  address: BIAddress;
  answers: Record<string, string>;
  /** Drawn under the slicer bar on every level (STELLA: the month and the cash or accrual basis). */
  controls?: ReactNode;
  /** A report's own actions beside Export CSV at level 3 (STELLA: its PDF and print). */
  reportActions?: (r: DetailReport) => ReactNode;
  /** Reports that live on their own pages, listed under More reports at level 3. */
  extraReports?: ExtraReport[];
  /** The numbers are sample data (a business with nothing to measure yet). */
  sample?: boolean;
  /** Drawn after the score band on the Overview only (SPARK: the Growth scorecard); told whether the page is the one-screen desk layout. */
  overviewExtra?: (compact: boolean) => ReactNode;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const level = levelOf(address);
  const { mode, height, width } = useLayout(root, level);
  return (
    <div ref={root} className="mx-auto w-full max-w-[1680px] px-3 pb-3 md:px-4" data-insights-product={data.model.product} data-bi-mode={mode}
      style={mode === "desk" && height ? { height, overflow: "hidden" } : undefined}>
      {level === 3
        ? <TablePage data={data} a={address} answers={answers} mode={mode} extras={extraReports} controls={controls} reportActions={reportActions} />
        : <DashboardPage data={data} a={address} answers={answers} mode={mode} width={width} sample={sample} controls={controls} overviewExtra={overviewExtra} />}
      <Tooltip root={root} />
    </div>
  );
}

export default InsightsBIView;
