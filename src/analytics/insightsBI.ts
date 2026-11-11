// insightsBI.ts — the IA Insights BI pages for ARION, SPARK and OLIVER, v2
// (knowledge-base/walks/MOCKUP_INSIGHTS_BI_v2_2026-11-11.html, approved by
// Brandon 11 Nov 2026 with changes: "I don't need another mockup for the
// insights. Go ahead and code it"). It replaces the 1 Nov build, which failed
// his walk on 10 Nov ("too many cards ... It is a BI tool ... no scrolling").
//
// Pure functions, no React. Three levels, two clicks from the top to every row:
//
//   level 1  Overview (the home key), and the Trends and Intelligence summaries
//            (their keys, no area): slicers, KPI band, IDA says (Doing well and
//            Focus, 3 to 5 each), six visuals.
//   level 2  one area (?area=): its KPIs, its Doing well and Focus, six visuals.
//   level 3  one report as a full table (?area=&report=, or the reports key
//            for the list of every area's reports): sort, search, filter, export.
//
// What it holds:
//   1. the addresses (level, range, compare, filters, metric, search), so a
//      link, a refresh and Back land on the same view; the old addresses
//      (?area=&tab=&report=&item=) open the matching view;
//   2. the insight lists: deriveInsights (insightGen.ts) read as Doing well,
//      Focus and Major focus, each with its data point, so the page can say
//      what it means (metricGuide.ts) and what to do;
//   3. the windows: monthly series over the chosen range, against the previous
//      period or the same period a year earlier, only when the series holds it;
//   4. the dimensions (the item lists the area's reports carry), KPI tiles and
//      report rows;
//   5. the visuals each page draws (overviewVisuals, groupVisuals, areaVisuals),
//      from the real data points and reports only;
//   6. the links each view shows (biLinksAt), which the tests walk to prove
//      every report the old catalogue held is reachable.
import type { DashboardScore, DataPointScore, ValueFormat } from "./scoring";
import type { DetailItem, DetailReport } from "./detail";
import { deriveInsights, rankMovers } from "./insightGen";
import { productWhy } from "./whySentence";
import { mirrorKindOf } from "./reportNotes";
import { linearForecast } from "./intelligence";
import { guideFor, plainWords, type MetricGuide } from "./metricGuide";
import {
  INSIGHTS_KEYS, insightsKeyRole, reportEntries,
  type AreaGroup, type AreaModel, type AreaSectionModel, type InsightsProduct, type ProductInsightsModel,
} from "./insightsNav";

export type BIProduct = "arion" | "spark" | "oliver";
export const BI_PRODUCTS: readonly BIProduct[] = ["arion", "spark", "oliver"];
export function isBIProduct(p: InsightsProduct | string | null | undefined): p is BIProduct {
  return p === "arion" || p === "spark" || p === "oliver";
}

const SERVICES = "/app/services/";

// ── 1. addresses ─────────────────────────────────────────────────────────────

export type BIView = "overview" | "group" | "catalogue";
export type BILevel = 1 | 2 | 3;
export type RangeMonths = 1 | 3 | 6 | 12;
export type CompareMode = "prev" | "yoy";

export const RANGES: readonly RangeMonths[] = [1, 3, 6, 12];
export const DEFAULT_RANGE: RangeMonths = 3;
export const RANGE_LABEL: Record<RangeMonths, string> = { 1: "Latest month", 3: "Last 3 months", 6: "Last 6 months", 12: "Last 12 months" };
export const RANGE_SHORT: Record<RangeMonths, string> = { 1: "1 mo", 3: "3 mo", 6: "6 mo", 12: "12 mo" };
export const COMPARE_LABEL: Record<CompareMode, string> = { prev: "Previous period", yoy: "Last year" };
export const AGAINST: Record<CompareMode, string> = { prev: "vs previous period", yoy: "vs the same period last year" };

export interface BIAddress {
  product: BIProduct;
  view: BIView;
  group?: AreaGroup;
  /** The open area (level 2, or the area a level-3 report belongs to). */
  area?: string;
  /** The open report (level 3). */
  report?: string;
  /** A report row whose detail is open (level 3, a popup). */
  item?: string;
  /** The data point the area's main chart draws (level 2). */
  metric?: string;
  range: RangeMonths;
  compare: CompareMode;
  /** The first and second dimension filters at level 2 (an item name of that dimension). */
  fa?: string;
  fb?: string;
  /** Level 1: the area the page is filtered to (a click on Score by area). */
  sel?: string;
  /** Level 3: the table's search. */
  q?: string;
}

function rangeOf(v: string | null): RangeMonths {
  const n = Number(v);
  return n === 1 || n === 3 || n === 6 || n === 12 ? n : DEFAULT_RANGE;
}

/** Read a BI address. null when the key is not one of the three products' Insights keys. */
export function parseBIAddress(serviceKey: string | null | undefined, search = ""): BIAddress | null {
  const role = insightsKeyRole(serviceKey);
  if (!role || !isBIProduct(role.product)) return null;
  const p = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const base: BIAddress = {
    product: role.product, view: "overview", range: rangeOf(p.get("range")),
    compare: p.get("cmp") === "yoy" ? "yoy" : "prev",
  };
  const opt = (k: string) => p.get(k) || undefined;
  if (role.role === "home") return { ...base, sel: opt("sel") };
  if (role.role === "reports") {
    const g = p.get("g") === "intelligence" ? "intelligence" : p.get("g") === "trends" ? "trends" : undefined;
    return { ...base, view: "catalogue", group: g, report: opt("report"), item: opt("report") ? opt("item") : undefined, q: opt("q") };
  }
  const area = opt("area");
  return {
    ...base, view: "group", group: role.role, area,
    sel: area ? undefined : opt("sel"),
    report: area ? opt("report") : undefined,
    item: area && p.get("report") ? opt("item") : undefined,
    metric: area ? opt("m") : undefined,
    fa: area ? opt("fa") : undefined,
    fb: area ? opt("fb") : undefined,
    q: area && p.get("report") ? opt("q") : undefined,
  };
}

export function parseBIHref(href: string): BIAddress | null {
  const [path, search = ""] = href.split("?");
  if (!path.startsWith(SERVICES)) return null;
  return parseBIAddress(path.slice(SERVICES.length), search);
}

export function levelOf(a: BIAddress): BILevel {
  if (a.view === "catalogue") return 3;
  if (a.view === "group" && a.area) return a.report ? 3 : 2;
  return 1;
}

/** The address a BI view lives at. Defaults are left out, so the old addresses come out unchanged. */
export function biHref(a: BIAddress): string {
  const k = INSIGHTS_KEYS[a.product];
  const q = new URLSearchParams();
  let key = k.home;
  if (a.view === "catalogue") {
    key = k.reports;
    if (a.report) q.set("report", a.report);
    if (a.report && a.group) q.set("g", a.group);
    if (a.report && a.item) q.set("item", a.item);
    if (a.q) q.set("q", a.q);
  } else if (a.view === "group") {
    key = a.group === "intelligence" && k.intelligence ? k.intelligence : k.trends;
    if (a.area) {
      q.set("area", a.area);
      if (a.report) q.set("report", a.report);
      if (a.report && a.item) q.set("item", a.item);
      if (a.report && a.q) q.set("q", a.q);
      if (!a.report && a.metric) q.set("m", a.metric);
    }
  }
  if (a.range !== DEFAULT_RANGE) q.set("range", String(a.range));
  if (a.compare !== "prev") q.set("cmp", a.compare);
  if (a.view === "group" && a.area) {
    if (a.fa) q.set("fa", a.fa);
    if (a.fb) q.set("fb", a.fb);
  }
  if (a.sel && levelOf(a) === 1) q.set("sel", a.sel);
  const s = q.toString();
  return `${SERVICES}${key}${s ? `?${s}` : ""}`;
}

const base = (a: BIAddress) => ({ product: a.product, range: a.range, compare: a.compare });

export const overviewAddress = (a: BIAddress): BIAddress => ({ ...base(a), view: "overview" });
export const groupAddress = (a: BIAddress, group: AreaGroup): BIAddress => ({ ...base(a), view: "group", group });
/** An area (level 2). Changing area clears the metric and the dimension filters (each area has its own). */
export function areaAddress(a: BIAddress, area: AreaModel, metric?: string): BIAddress {
  const same = a.view === "group" && a.group === area.group && a.area === area.key;
  return {
    ...base(a), view: "group", group: area.group, area: area.key, metric,
    fa: same ? a.fa : undefined, fb: same ? a.fb : undefined,
  };
}
/** A report as a full table (level 3), with the area's report list on the left; the filters come with it. */
export function reportAddress(a: BIAddress, area: AreaModel, report: DetailReport, item?: string): BIAddress {
  return { ...areaAddress(a, area), report: report.id, item };
}
/** A report with every area's reports on the left (the reports key). */
export function catalogueAddress(a: BIAddress, area?: AreaModel, report?: DetailReport): BIAddress {
  return { ...base(a), view: "catalogue", group: area?.group, report: report?.id };
}

export function findBIArea(m: ProductInsightsModel, group: AreaGroup | undefined, key: string | undefined): AreaModel | null {
  if (!key) return null;
  return (group === "intelligence" ? m.intelligence : m.trends).find((x) => x.key === key) || null;
}

export function findReport(area: AreaModel, id: string | undefined): DetailReport | null {
  if (!id) return null;
  for (const s of area.sections) for (const r of s.reports) if (r.id === id) return r;
  return null;
}

export function sectionOfReport(area: AreaModel, reportId: string): AreaSectionModel | null {
  return area.sections.find((s) => s.reports.some((r) => r.id === reportId)) || null;
}

/** The report a catalogue address opens: the named one (in its group), else the first report of all. */
export function catalogueReport(m: ProductInsightsModel, a: BIAddress): { area: AreaModel; report: DetailReport } | null {
  const all = reportEntries(m);
  const hit = all.find((e) => e.report.id === a.report && (!a.group || e.area.group === a.group)) || all[0];
  return hit ? { area: hit.area, report: hit.report } : null;
}

/** A report's name on screen. Keyword Movement is "Keyword rankings" on these pages (the mockup's name). */
export function reportName(r: DetailReport): string {
  if (r.id === "keyword_movement") return "Keyword rankings";
  return plainWords(r.label);
}

// ── 2. insights: Doing well, Focus, Major focus ──────────────────────────────

export type InsightKind = "well" | "focus" | "major";

export interface BIInsight {
  id: string;
  kind: InsightKind;
  /** The finding, deriveInsights' own sentence. */
  text: string;
  /** What to do, deriveInsights' recommendation (RECS, the guide's small change). */
  rec: string;
  severity: number;
  area: AreaModel;
  section: AreaSectionModel | null;
  /** The data point behind it. */
  dp: DataPointScore | null;
}

export interface AreaInsights {
  well: BIInsight[];
  /** Major items first, then by severity. */
  focus: BIInsight[];
}

/** How many areas' biggest drops are Major focus, across one group (Trends or Intelligence). */
export const MAJOR_AREAS = 3;
/** The IDA says section shows 3 to 5 of each (Brandon, 11 Nov 2026). */
export const PANEL_MAX = 5;
export const PANEL_MIN = 3;

/** Every insight deriveInsights finds for one area. */
export function areaInsightPairs(area: AreaModel) {
  if (area.score == null) return [];
  return deriveInsights(area.dash, { maxPriorities: 99, max: 99 });
}

function dpOf(area: AreaModel, sectionKey: string | undefined, dpKey: string | undefined): DataPointScore | null {
  for (const s of area.dash.sections) {
    if (sectionKey && s.key !== sectionKey) continue;
    const dp = s.dataPoints.find((d) => d.key === dpKey);
    if (dp) return dp;
  }
  return null;
}

/**
 * The insight lists for a group of areas. Drops are Focus and wins are Doing
 * well; the single biggest drop of each of the MAJOR_AREAS areas whose biggest
 * drop is largest is Major focus, so a page names at most three major items,
 * each in a different area.
 */
export function groupInsights(areas: AreaModel[]): Record<string, AreaInsights> {
  const out: Record<string, AreaInsights> = {};
  const tops: BIInsight[] = [];
  for (const area of areas) {
    const well: BIInsight[] = [];
    const focus: BIInsight[] = [];
    for (const p of areaInsightPairs(area)) {
      const [, sk, dk] = p.id.split(":");
      const it: BIInsight = {
        id: `${area.group}:${area.key}:${p.id}`, kind: p.priority ? "focus" : "well",
        text: plainWords(p.insight), rec: plainWords(p.recommendation), severity: p.severity,
        area, section: area.sections.find((s) => s.key === sk) || null, dp: dpOf(area, sk, dk),
      };
      (p.priority ? focus : well).push(it);
    }
    focus.sort((a, b) => b.severity - a.severity);
    well.sort((a, b) => b.severity - a.severity);
    if (focus[0]) tops.push(focus[0]);
    out[area.key] = { well, focus };
  }
  tops.sort((a, b) => b.severity - a.severity).slice(0, MAJOR_AREAS).forEach((t) => { t.kind = "major"; });
  for (const k of Object.keys(out)) out[k].focus.sort((a, b) => Number(b.kind === "major") - Number(a.kind === "major") || b.severity - a.severity);
  return out;
}

/**
 * The IDA says section: up to PANEL_MAX of each, across the areas (or one
 * area). Doing well by impact; Focus with Major items first. One mention per
 * data point (the same metric can move in two areas of the Intelligence mirror).
 */
export function panelInsights(areas: AreaModel[], gi: Record<string, AreaInsights>, only?: string, cap = PANEL_MAX): AreaInsights {
  const pick = (list: BIInsight[]) => {
    const seen = new Set<string>();
    return list.filter((i) => {
      const k = i.dp?.key || i.id;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, cap);
  };
  const inScope = areas.filter((a) => !only || a.key === only);
  const well = inScope.flatMap((a) => gi[a.key]?.well || []).sort((a, b) => b.severity - a.severity);
  const focus = inScope.flatMap((a) => gi[a.key]?.focus || []).sort((a, b) => Number(b.kind === "major") - Number(a.kind === "major") || b.severity - a.severity);
  return { well: pick(well), focus: pick(focus) };
}

export type AreaStatus = "major" | "focus" | "well" | "none";
export const STATUS_WORD: Record<AreaStatus, string> = { major: "Major focus", focus: "Needs attention", well: "Doing well", none: "No score yet" };

/** Any Major item = major; more to fix than to keep = focus; else doing well. No score = none. */
export function areaStatus(area: AreaModel, gi: Record<string, AreaInsights>): AreaStatus {
  if (area.score == null) return "none";
  const it = gi[area.key] || { well: [], focus: [] };
  if (it.focus.some((f) => f.kind === "major")) return "major";
  if (it.focus.length > it.well.length) return "focus";
  return "well";
}

const NEED_RANK: Record<AreaStatus, number> = { major: 0, focus: 1, well: 2, none: 3 };

/** What needs you first: Major, then Needs attention, then Doing well, lowest score first within each. */
export function orderByNeed(areas: AreaModel[], gi: Record<string, AreaInsights>): AreaModel[] {
  return areas.slice().sort((a, b) =>
    NEED_RANK[areaStatus(a, gi)] - NEED_RANK[areaStatus(b, gi)] || (a.score ?? 101) - (b.score ?? 101));
}

// ── what an insight means, in plain words ────────────────────────────────────

export const AVERAGED_FORMATS = new Set<string>(["percent", "position", "rating", "score"]);
const POINT_FORMATS = new Set<string>(["percent", "score"]);

const real = (s: Array<number | null>) => s.filter((v): v is number => v != null && isFinite(v));
const mean = (s: Array<number | null>) => { const r = real(s); return r.length ? r.reduce((x, y) => x + y, 0) / r.length : null; };

/** The engine's baseline for a data point: the up-to-3 months before the latest (scoring.movement). */
export function baselineOf(dp: DataPointScore): number | null {
  const past = real(dp.series.slice(0, -1));
  return past.length ? mean(past.slice(-3)) : null;
}

export function fmtValue(v: number | null | undefined, format: ValueFormat | "text"): string {
  if (v == null || (typeof v === "number" && !isFinite(v))) return "n/a";
  const n = v;
  switch (format) {
    case "percent": return `${n.toFixed(Math.abs(n) < 10 ? 1 : 0)}%`;
    case "position": return n.toFixed(1);
    case "rating": return n.toFixed(2);
    case "ms": return n >= 1000 ? `${(n / 1000).toFixed(1)}s` : `${Math.round(n)}ms`;
    case "score": return String(Math.round(n));
    case "count": return Math.round(n).toLocaleString("en-US");
    case "currency": return Math.abs(n) >= 1000 ? `$${(n / 1000).toFixed(Math.abs(n) >= 100000 ? 0 : 1)}k` : `$${Math.round(n)}`;
    case "money": return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
    default: return Math.abs(n) >= 1000 ? Math.round(n).toLocaleString("en-US") : Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
}

/** A data point's move, as an owner reads it: "up 4.3 points", "down 12%", "from 12.3 to 14.1". */
export function moveWords(dp: DataPointScore): { words: string; up: boolean | null; good: boolean | null } {
  const cur = dp.current;
  const b = baselineOf(dp);
  if (cur == null || b == null) return { words: "no change to compare yet", up: null, good: null };
  const up = cur > b;
  const good = cur === b ? null : up === dp.higherIsBetter;
  if (dp.format === "position") return { words: `from ${fmtValue(b, "position")} to ${fmtValue(cur, "position")}`, up, good };
  if (POINT_FORMATS.has(dp.format)) {
    const d = Math.abs(cur - b);
    return { words: `${up ? "up" : "down"} ${d.toFixed(1)} ${d === 1 ? "point" : "points"}`, up, good };
  }
  if (b === 0) return { words: up ? "up from zero" : "no change", up, good };
  const pct = Math.abs(((cur - b) / Math.abs(b)) * 100);
  if (!up && cur === 0) return { words: "down to zero", up, good };
  if (up && pct >= 1000) return { words: "up sharply from a very low level", up, good };
  if (up && pct >= 300) return { words: `up to about ${Math.round(1 + pct / 100)} times its recent level`, up, good };
  return { words: `${up ? "up" : "down"} ${pct < 10 ? pct.toFixed(1) : pct.toFixed(0)}%`, up, good };
}

/** The item's headline: "Core Web Vitals Pass up 4.3 points". */
export function insightHeadline(it: BIInsight): string {
  if (!it.dp) return it.text;
  const label = plainWords(it.dp.label);
  if (it.area.group === "intelligence") return `${label}: ${modelMove(it)}`;
  return `${label} ${moveWords(it.dp).words}`;
}

/** Intelligence data points carry a modeled move: forecast, anomaly or opportunity. */
function modelMove(it: BIInsight): string {
  const pct = it.dp?.movementPct;
  if (pct == null) return "no model reading yet";
  const kind = (it.section && mirrorKindOf(it.section.key)) || "forecast";
  const size = `${Math.abs(pct) < 10 ? Math.abs(pct).toFixed(1) : Math.abs(pct).toFixed(0)}%`;
  const good = pct >= 0;
  if (kind === "anomaly") return good ? `unusually good this month (${size} past its normal range)` : `unusually weak this month (${size} outside its normal range)`;
  if (kind === "opportunity") return good ? `${size} of room to grow` : `${size} behind its recent average`;
  return good ? `heading the right way (${size} in 3 months)` : `heading the wrong way (${size} in 3 months)`;
}

export interface Meaning {
  title: string;
  /** What the metric is: the engine's one line, then the guide's paragraph. */
  what: string;
  why: string;
  /** What the change means, in two or three plain sentences. */
  change: string[];
  guide: MetricGuide;
  /** Doing well: how to keep it going. */
  keep: string;
}

/** The "What this means" popup for one Doing well or Focus item. */
export function insightMeaning(it: BIInsight, productName: string): Meaning {
  const dp = it.dp;
  const label = dp ? plainWords(dp.label) : it.area.label;
  const guide = guideFor(dp?.key || "", label, dp?.what, dp?.higherIsBetter ?? true);
  const change: string[] = [];
  if (dp && it.area.group === "trends") {
    const b = baselineOf(dp);
    const mv = moveWords(dp);
    if (dp.current != null && b != null) {
      change.push(`It is ${fmtValue(dp.current, dp.format)} in the latest month, against an average of ${fmtValue(b, dp.format)} over the three months before: ${mv.words}.`);
    }
    change.push(`For this number ${dp.higherIsBetter ? "higher" : "lower"} is better, so this is ${mv.good === false ? "moving the wrong way" : mv.good ? "moving the right way" : "holding steady"}.`);
  } else if (dp) {
    change.push(`${modelMove(it)[0].toUpperCase()}${modelMove(it).slice(1)}. This is what the model reads from your last 12 months, not a promise.`);
    change.push(`For this number ${dp.higherIsBetter ? "higher" : "lower"} is better.`);
  }
  const where = it.section ? `${it.area.label}, ${it.section.label}` : it.area.label;
  if (it.kind === "major") change.push(`It is one of the biggest drags on your ${productName} score right now (${where}), so it is the first thing to look at.`);
  else if (it.kind === "focus") change.push(`It is pulling down your ${it.area.label} score${it.area.score != null ? ` (${it.area.score} of 100)` : ""}.`);
  else change.push(`It is one of the moves lifting your ${it.area.label} score${it.area.score != null ? ` (${it.area.score} of 100)` : ""}.`);
  return {
    title: insightHeadline(it),
    what: plainWords(dp?.what || ""),
    why: guide.why,
    change,
    guide,
    keep: it.rec,
  };
}

// ── 3. windows over monthly series ───────────────────────────────────────────

/** Can the series hold the compare window? Previous needs 2x the range; last year needs 12 months more. */
export function compareFits(len: number, range: RangeMonths, compare: CompareMode): boolean {
  return compare === "prev" ? len >= range * 2 : len >= range + 12;
}

export interface WindowRead {
  /** The monthly average across the range (the month itself for one month); flows are summed when `sum`. */
  cur: number | null;
  prev: number | null;
  /** Raw change of the value, %, null with nothing to compare. */
  changePct: number | null;
  /** Points change (cur - prev), for percent and score formats. */
  points: number | null;
  curSeries: Array<number | null>;
  prevSeries: Array<number | null> | null;
}

export function windowRead(series: Array<number | null>, range: RangeMonths, compare: CompareMode): WindowRead {
  const s = series || [];
  const n = s.length;
  const curSeries = s.slice(Math.max(0, n - range));
  let prevSeries: Array<number | null> | null = null;
  if (compareFits(n, range, compare)) {
    prevSeries = compare === "prev" ? s.slice(n - 2 * range, n - range) : s.slice(n - 12 - range, n - 12);
  }
  const cur = mean(curSeries);
  const prev = prevSeries ? mean(prevSeries) : null;
  const changePct = cur != null && prev != null && prev !== 0 ? ((cur - prev) / Math.abs(prev)) * 100 : null;
  return { cur, prev, changePct, points: cur != null && prev != null ? cur - prev : null, curSeries, prevSeries };
}

/** An item's history: the forecast reports append three projected months (intelligenceMirror.projectItems). */
export function itemHistory(report: DetailReport, it: DetailItem): Array<number | null> {
  const s = it.series || [];
  if (mirrorKindOf(report.id) === "forecast" && typeof it.extra?.projected === "number" && s.length > 3) return s.slice(0, -3);
  return s;
}

export function itemProjection(report: DetailReport, it: DetailItem): Array<number | null> {
  const s = it.series || [];
  if (mirrorKindOf(report.id) === "forecast" && typeof it.extra?.projected === "number" && s.length > 3) return s.slice(-3);
  return [];
}

export const isTrendItem = (report: DetailReport, it: DetailItem) => real(itemHistory(report, it)).length >= 2;
export const isTrendReport = (r: DetailReport) => r.kind !== "feed" && r.items.filter((it) => isTrendItem(r, it)).length >= 2;

/** The longest history the area's data holds (decides which compare modes fit). */
export function areaSeriesLength(area: AreaModel): number {
  let n = 0;
  for (const s of area.dash.sections) for (const dp of s.dataPoints) if (!dp.unmeasured) n = Math.max(n, dp.series.length);
  for (const s of area.sections) for (const r of s.reports) for (const it of r.items) n = Math.max(n, itemHistory(r, it).length);
  return n;
}

export function modelSeriesLength(areas: AreaModel[]): number {
  return Math.max(0, ...areas.map(areaSeriesLength));
}

// ── 4. dimensions, tiles, rows ───────────────────────────────────────────────

export interface Dimension {
  param: "fa" | "fb";
  /** The reports' item label: Source, Stage, Service, Channel... */
  label: string;
  /** Every trend report in the area keyed by this label. */
  reports: DetailReport[];
  /** The one the bar or slice chart draws. */
  primary: DetailReport;
  values: string[];
}

/** The area's two dimensions: the first two item labels its trend reports carry, in section order. */
export function areaDimensions(area: AreaModel): Dimension[] {
  const order: string[] = [];
  const byLabel = new Map<string, DetailReport[]>();
  for (const s of area.sections) for (const r of s.reports) {
    if (!isTrendReport(r) || r.id === "keyword_movement") continue;
    const l = r.itemLabel;
    if (!byLabel.has(l)) { byLabel.set(l, []); order.push(l); }
    byLabel.get(l)!.push(r);
  }
  return order.slice(0, 2).map((label, i) => {
    const reports = byLabel.get(label)!;
    const values: string[] = [];
    for (const r of reports) for (const it of r.items) if (!values.includes(it.name)) values.push(it.name);
    return { param: i === 0 ? "fa" : "fb", label, reports, primary: reports[0], values } as Dimension;
  });
}

export interface ActiveFilter { dim: Dimension; value: string }

export function activeFilters(dims: Dimension[], a: BIAddress): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  for (const d of dims) {
    const v = a[d.param];
    if (v && d.values.includes(v)) out.push({ dim: d, value: v });
  }
  return out;
}

/** Does a report row pass the filters? A filter applies to the reports keyed by its dimension. */
export function rowPasses(report: DetailReport, name: string, filters: ActiveFilter[]): boolean {
  return filters.every((f) => f.dim.label !== report.itemLabel || f.value === name);
}

export interface Kpi {
  key: string;
  label: string;
  format: ValueFormat;
  value: number | null;
  prior: number | null;
  changePct: number | null;
  points: number | null;
  /** Is the change good news (direction-aware)? null with nothing to compare. */
  good: boolean | null;
  higherIsBetter: boolean;
  /** The last 12 months, for the sparkline. */
  spark: Array<number | null>;
  area: AreaModel | null;
  section: AreaSectionModel | null;
  dp: DataPointScore | null;
  hero?: boolean;
  /** Not measured: why (connect an account, a plan). */
  unmeasured?: string;
}

const MODEL_AGAINST: Record<string, string> = { forecast: "in 3 months", anomaly: "vs its normal range", opportunity: "vs its 3-month average" };

/** Find a data point by key across areas (the first measured one). */
export function findDataPoint(areas: AreaModel[], key: string): { area: AreaModel; section: AreaSectionModel | null; dp: DataPointScore } | null {
  for (const area of areas) for (const s of area.dash.sections) {
    const dp = s.dataPoints.find((d) => d.key === key && !d.unmeasured);
    if (dp) return { area, section: area.sections.find((x) => x.key === s.key) || null, dp };
  }
  return null;
}

/** A KPI tile for one data point, read over the window (Intelligence: the model's own move). */
export function kpiOf(area: AreaModel, section: AreaSectionModel | null, dp: DataPointScore, a: BIAddress): Kpi {
  const spark = dp.series.slice(-12);
  const common = { key: dp.key, label: plainWords(dp.label), format: dp.format, higherIsBetter: dp.higherIsBetter, spark, area, section, dp };
  if (dp.unmeasured) return { ...common, value: null, prior: null, changePct: null, points: null, good: null, unmeasured: dp.unmeasured.reason };
  if (area.group === "intelligence") {
    const ch = dp.movementPct;
    return { ...common, value: dp.current, prior: null, changePct: ch, points: null, good: ch == null ? null : ch >= 0 };
  }
  const w = windowRead(dp.series, a.range, a.compare);
  return {
    ...common, value: w.cur, prior: w.prev, changePct: w.changePct, points: w.points,
    good: w.changePct == null ? null : dp.higherIsBetter ? w.changePct >= 0 : w.changePct <= 0,
  };
}

/** What a tile's change is against, in words. */
export function kpiAgainst(k: Kpi, a: BIAddress): string {
  if (k.area?.group === "intelligence") return MODEL_AGAINST[(k.section && mirrorKindOf(k.section.key)) || "forecast"];
  return a.compare === "yoy" ? "vs last year" : "vs previous";
}

/** The area's KPI band: the first measured data point of each section, up to `n`. */
export function areaKpis(area: AreaModel, a: BIAddress, n = 5): Kpi[] {
  const out: Kpi[] = [];
  for (const s of area.dash.sections) {
    const dp = s.dataPoints.find((d) => !d.unmeasured) || s.dataPoints[0];
    if (!dp) continue;
    out.push(kpiOf(area, area.sections.find((x) => x.key === s.key) || null, dp, a));
    if (out.length >= n) break;
  }
  return out;
}

/** Every measured data point of an area (the main chart's picker). */
export function areaDataPoints(area: AreaModel): DataPointScore[] {
  const seen = new Set<string>();
  const out: DataPointScore[] = [];
  for (const s of area.dash.sections) for (const dp of s.dataPoints) {
    if (dp.unmeasured || seen.has(dp.key) || real(dp.series).length < 2) continue;
    seen.add(dp.key);
    out.push(dp);
  }
  return out;
}

export interface ReportRow {
  item: DetailItem;
  name: string;
  cur: number | null;
  prev: number | null;
  changePct: number | null;
  /** Share of the report's total this period; null for averaged formats. */
  share: number | null;
  history: Array<number | null>;
  projection: Array<number | null>;
  good: boolean | null;
}

/** Every row of a report over the window, filtered. Feed reports (no series) return their items with no numbers. */
export function reportRows(report: DetailReport, a: BIAddress, filters: ActiveFilter[] = []): ReportRow[] {
  const rows = report.items.filter((it) => rowPasses(report, it.name, filters)).map((it) => {
    const history = itemHistory(report, it);
    const w = real(history).length ? windowRead(history, a.range, a.compare) : null;
    const hib = it.extra?.lowerIsBetter ? false : report.higherIsBetter;
    const ch = w?.changePct ?? null;
    return {
      item: it, name: it.name, cur: w?.cur ?? null, prev: w?.prev ?? null, changePct: ch, share: null as number | null,
      history, projection: itemProjection(report, it), good: ch == null ? null : hib ? ch >= 0 : ch <= 0,
    };
  });
  if (!AVERAGED_FORMATS.has(report.format)) {
    const total = rows.reduce((s, r) => s + (r.cur != null && r.cur > 0 ? r.cur : 0), 0);
    if (total > 0) for (const r of rows) r.share = r.cur != null ? (r.cur / total) * 100 : null;
  }
  return rows;
}

/** The report's headline: its total (or average for rate-like formats). */
export function reportTotal(report: DetailReport, rows: ReportRow[], noTotal?: boolean): { label: "Total" | "Average"; value: number; prev: number | null } | null {
  const vals = rows.map((r) => r.cur).filter((v): v is number => v != null);
  if (!vals.length || noTotal) return null;
  const prevs = rows.map((r) => r.prev).filter((v): v is number => v != null);
  if (AVERAGED_FORMATS.has(report.format)) {
    return { label: "Average", value: vals.reduce((s, v) => s + v, 0) / vals.length, prev: prevs.length ? prevs.reduce((s, v) => s + v, 0) / prevs.length : null };
  }
  return { label: "Total", value: vals.reduce((s, v) => s + v, 0), prev: prevs.length ? prevs.reduce((s, v) => s + v, 0) : null };
}

/** The reports of an area grouped by section. */
export function areaReportGroups(area: AreaModel): Array<{ section: AreaSectionModel; reports: DetailReport[] }> {
  return area.sections.filter((s) => s.reports.length).map((section) => ({ section, reports: section.reports }));
}

/**
 * The report a section row opens (level 2 "Reports in this area"). A section's
 * reports are sorted by label, so its first report is often not the one its
 * name promises (Keyword Rankings opened Competitive Share of Voice; defect
 * found clicking the IDA release candidate on dev). The pick, in order: the report
 * whose name is the section's name; the section's representative report below;
 * the first report. Every section that holds (or, with the live payloads from
 * arion-api lib/arionMetrics.js and LUMEN iaInsights/productMetrics.js, can
 * hold) more than one report has an entry here or a name match
 * (test/insights-bi.test.mjs, section 8). Keys are area.section.
 */
export const SECTION_REPORT: Readonly<Record<string, string>> = {
  // ARION, Trends
  "search_visibility.search_traffic": "query_performance",
  "search_visibility.domain_authority": "referring_domains",
  "local_presence.discovery": "gbp_discovery_split",
  "audience_conversion.traffic_volume": "channel_breakdown",
  "audience_conversion.engagement_quality": "engagement_by_channel",
  "audience_conversion.audience_mix": "device_breakdown",
  "content.page_performance": "top_pages",
  "content.content_quality": "content_library",
  "technical.speed_cwv": "core_web_vitals",
  "technical.health_seo": "audit_issues",
  "technical.security": "vulnerabilities",
  // ARION, Intelligence
  "visibility_trajectory.search_forecast": "query_forecast",
  "visibility_trajectory.search_anomalies": "query_anomaly",
  "visibility_trajectory.ranking_opportunities": "keyword_opp",
  // SPARK, Trends
  "contact_health.growth": "spark_contact_sources",
  "contact_health.hygiene": "spark_list_hygiene",
  "lead_pipeline.inflow": "spark_lead_sources",
  "deliverability.delivery": "spark_email_events",
  "automation_retention.automation": "spark_automations",
  "automation_retention.retention": "spark_engagement_cohorts",
  // SPARK, Intelligence
  "campaign_roi.campaign_opportunities": "spark_automations_opp",
  // OLIVER, Trends
  "revenue_cash.revenue": "oliver_revenue_by_service",
  "revenue_cash.collections": "oliver_invoice_aging",
  "jobs_operations.throughput": "oliver_jobs_by_service",
  "jobs_operations.reliability": "oliver_job_reliability",
  "sales_pipeline.quoting": "oliver_pending_quotes",
  "sales_pipeline.winning": "oliver_quotes_by_service",
  "crew_capacity.capacity": "oliver_booked_ahead",
  "customer_retention.recurring": "oliver_subscription_health",
  // OLIVER, Intelligence
  "pipeline_revenue.pipeline_opportunities": "oliver_quotes_opp",
};

const nameKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function sectionReport(area: AreaModel, section: AreaSectionModel): DetailReport | null {
  const reps = section.reports;
  if (!reps.length) return null;
  const named = reps.find((r) => nameKey(reportName(r)) === nameKey(section.label));
  if (named) return named;
  const id = SECTION_REPORT[`${area.key}.${section.key}`];
  return reps.find((r) => r.id === id) || reps[0];
}

export function areaReportCount(area: AreaModel): number {
  return area.sections.reduce((n, s) => n + s.reports.length, 0);
}

/** The one sentence on what moved a set of areas' rolled-up score. */
export function groupWhy(areas: AreaModel[], score: number | null, prior: number | null): string | null {
  if (score == null || prior == null) return null;
  return productWhy(score - prior, rankMovers(areas.map((a) => a.dash as DashboardScore)))?.text ?? null;
}

/** An Intelligence chart's projection: the existing linear forecast, three months, with its likely range. */
export function projectionOf(series: Array<number | null>) {
  return linearForecast(series, 3);
}

/** Months that sit outside the normal range: more than 1.5 standard deviations from the series' own average. */
export function unusualMonths(series: Array<number | null>): number[] {
  const r = real(series);
  if (r.length < 4) return [];
  const m = r.reduce((s, v) => s + v, 0) / r.length;
  const sd = Math.sqrt(r.reduce((s, v) => s + (v - m) ** 2, 0) / r.length);
  if (!sd) return [];
  const out: number[] = [];
  series.forEach((v, i) => { if (v != null && Math.abs(v - m) > 1.5 * sd) out.push(i); });
  return out;
}

// ── where the records behind a row live ──────────────────────────────────────

export const RECORD_PAGES: Record<BIProduct, Record<string, { label: string; route: string }>> = {
  spark: {
    contact_health: { label: "Contacts", route: "/app/services/spark_contacts" },
    lead_pipeline: { label: "Lead Inbox", route: "/app/services/spark_lead_inbox" },
    campaign_performance: { label: "Campaigns", route: "/app/services/spark_campaigns" },
    deliverability: { label: "Deliverability", route: "/app/services/spark_deliverability" },
    automation_retention: { label: "Journeys", route: "/app/services/spark_journey_builder" },
    churn_prediction: { label: "Contacts", route: "/app/services/spark_contacts" },
    campaign_roi: { label: "Campaigns", route: "/app/services/spark_campaigns" },
    pipeline_value: { label: "Lead Inbox", route: "/app/services/spark_lead_inbox" },
    list_growth: { label: "Contacts", route: "/app/services/spark_contacts" },
  },
  oliver: {
    revenue_cash: { label: "Invoices", route: "/app/services/oliver_invoices" },
    jobs_operations: { label: "Job Board", route: "/app/services/oliver_job_board" },
    sales_pipeline: { label: "Quotes & Proposals", route: "/app/services/oliver_quotes" },
    crew_capacity: { label: "Workers", route: "/app/services/oliver_workers" },
    customer_retention: { label: "Contacts", route: "/app/services/oliver_contacts" },
    demand_forecast: { label: "Job Board", route: "/app/services/oliver_job_board" },
    cash_pressure: { label: "Invoices", route: "/app/services/oliver_invoices" },
    pipeline_revenue: { label: "Quotes & Proposals", route: "/app/services/oliver_quotes" },
    churn_retention: { label: "Contacts", route: "/app/services/oliver_contacts" },
    crew_utilisation: { label: "Workers", route: "/app/services/oliver_workers" },
  },
  arion: {
    search_visibility: { label: "Keywords & Rankings", route: "/app/services/arion_seo_rankings" },
    local_presence: { label: "Business Profile", route: "/app/services/arion_business_overview" },
    audience_conversion: { label: "Website Analytics", route: "/app/services/arion_analytics_overview" },
    content: { label: "Website Analytics, Content", route: "/app/services/arion_analytics_content" },
    technical: { label: "Site Audit", route: "/app/services/arion_seo_site_audit" },
    social_presence: { label: "Social Studio", route: "/app/services/my_brand_calendar" },
    visibility_trajectory: { label: "Keywords & Rankings", route: "/app/services/arion_seo_rankings" },
    conversion_forecast: { label: "Website Analytics", route: "/app/services/arion_analytics_overview" },
    local_momentum: { label: "Business Profile", route: "/app/services/arion_business_overview" },
    content_site_risk: { label: "Site Audit", route: "/app/services/arion_seo_site_audit" },
  },
};

export function recordsPage(product: BIProduct, area: AreaModel): { label: string; route: string } | null {
  return RECORD_PAGES[product][area.key] || null;
}

// ── 5. the visuals each page draws ───────────────────────────────────────────
//
// Each visual is a spec the page draws; every number comes from a data point
// or a report the area already carries. A spec whose data is missing (an
// account not connected, a report with no rows) is left out, and the next one
// takes its place, so a page never draws an empty frame.

export type VisualSpec =
  | { kind: "line"; id: string; title: string; keys: string[]; area: AreaModel }
  | { kind: "scores"; id: string; title: string; areas: AreaModel[] }
  | { kind: "movers"; id: string; title: string; kpis: Kpi[] }
  | { kind: "bars"; id: string; title: string; report: DetailReport; area: AreaModel; keepOrder?: boolean; dim?: Dimension }
  | { kind: "donut"; id: string; title: string; report: DetailReport; area: AreaModel; dim?: Dimension }
  | { kind: "funnel"; id: string; title: string; steps: Array<{ key: string; label: string }>; area: AreaModel; derived?: { label: string; from: string; rate: string; at: number } }
  | { kind: "columns"; id: string; title: string; area: AreaModel; keys?: string[]; names?: string[]; bands?: boolean; report?: DetailReport }
  | { kind: "bullet"; id: string; title: string; area: AreaModel; keys: string[] }
  | { kind: "forecast"; id: string; title: string; key: string; area: AreaModel }
  | { kind: "anomaly"; id: string; title: string; key: string; area: AreaModel }
  | { kind: "toplist"; id: string; title: string; report: DetailReport; area: AreaModel; keyword?: boolean }
  | { kind: "reports"; id: string; title: string; area: AreaModel }
  | { kind: "mini"; id: string; title: string; area: AreaModel };

/** The targets the bullet charts draw (Google's PageSpeed "good" is 90 and up; content targets are the model's). */
export const TARGETS: Readonly<Record<string, number>> = Object.freeze({
  psi_mobile_perf: 90, psi_desktop_perf: 90, psi_accessibility: 90, psi_seo: 90, cwv_pass: 100,
  content_fresh_ratio: 40, content_rankmath_avg: 80, media_alt_coverage: 90,
});

interface OverviewDef {
  kpis: string[];
  visuals: Array<
    | { kind: "line"; title: string; keys: string[] }
    | { kind: "scores" } | { kind: "movers" }
    | { kind: "bars"; title: string; report: string; keepOrder?: boolean }
    | { kind: "funnel"; title: string; steps: Array<[string, string]>; engaged?: boolean }
    | { kind: "columns"; title: string; keys?: string[]; names?: string[]; report?: string }
  >;
  /** Used, in order, when one of the visuals above has no data. */
  spare: Array<{ kind: "bars"; title: string; report: string; keepOrder?: boolean } | { kind: "columns"; title: string; keys?: string[]; names?: string[]; report?: string }>;
}

/** The Overview of each product (the mockup's six visuals, on the real data points and reports). */
export const OVERVIEW: Readonly<Record<BIProduct, OverviewDef>> = Object.freeze({
  arion: {
    kpis: ["gsc_clicks", "ga_sessions", "ga_conversions", "gbp_calls", "psi_mobile_perf"],
    visuals: [
      { kind: "line", title: "People finding you", keys: ["gbp_impressions", "ga_sessions", "gsc_clicks"] },
      { kind: "scores" }, { kind: "movers" },
      { kind: "bars", title: "Visits by channel", report: "channel_breakdown" },
      { kind: "funnel", title: "Visit to lead", steps: [["ga_sessions", "Visits"], ["ga_conversions", "Conversions"]], engaged: true },
      { kind: "columns", title: "Google listing actions", keys: ["gbp_calls", "gbp_directions", "gbp_website_clicks"], names: ["Calls", "Directions", "Website clicks"] },
    ],
    spare: [{ kind: "bars", title: "Sessions by device", report: "device_breakdown" }, { kind: "bars", title: "Top pages", report: "top_pages" }],
  },
  spark: {
    kpis: ["leads_new", "leads_qualified", "lead_conversion_rate", "open_rate", "contacts_new"],
    visuals: [
      { kind: "line", title: "Leads coming in", keys: ["leads_new", "leads_qualified"] },
      { kind: "scores" }, { kind: "movers" },
      { kind: "bars", title: "New leads by source", report: "spark_lead_sources" },
      { kind: "funnel", title: "Lead to customer", steps: [["leads_new", "New leads"], ["leads_qualified", "Qualified"], ["customers_new", "New customers"]] },
      { kind: "columns", title: "Emails sent by type", report: "spark_sends_by_type" },
    ],
    spare: [{ kind: "bars", title: "New contacts by source", report: "spark_contact_sources" }, { kind: "bars", title: "Pipeline by stage", report: "spark_stage_flow", keepOrder: true }],
  },
  oliver: {
    kpis: ["revenue_collected", "outstanding_ar", "jobs_completed", "quote_win_rate", "repeat_rate"],
    visuals: [
      { kind: "line", title: "Revenue collected", keys: ["revenue_collected", "recurring_revenue"] },
      { kind: "scores" }, { kind: "movers" },
      { kind: "bars", title: "Revenue by service line", report: "oliver_revenue_by_service" },
      { kind: "bars", title: "Receivables by how overdue", report: "oliver_invoice_aging", keepOrder: true },
      { kind: "columns", title: "Jobs by service line", report: "oliver_jobs_by_service" },
    ],
    spare: [{ kind: "bars", title: "Open jobs by age", report: "oliver_backlog_age", keepOrder: true }, { kind: "bars", title: "Top customers by revenue", report: "oliver_top_customers" }],
  },
});

function findReportIn(areas: AreaModel[], id: string): { area: AreaModel; report: DetailReport } | null {
  for (const area of areas) for (const s of area.sections) for (const r of s.reports) if (r.id === id) return { area, report: r };
  return null;
}

const hasRows = (r: DetailReport) => r.items.some((it) => real(it.series || []).length > 0);

/** The movers: every measured data point of the areas, by how much it moved over the window. */
export function moversOf(areas: AreaModel[], a: BIAddress): Kpi[] {
  const seen = new Set<string>();
  const out: Kpi[] = [];
  for (const area of areas) for (const s of area.dash.sections) for (const dp of s.dataPoints) {
    if (dp.unmeasured || seen.has(dp.key)) continue;
    seen.add(dp.key);
    const k = kpiOf(area, area.sections.find((x) => x.key === s.key) || null, dp, a);
    if (k.changePct != null && isFinite(k.changePct) && Math.abs(k.changePct) >= 0.5) out.push(k);
  }
  return out.sort((x, y) => Math.abs(y.changePct!) - Math.abs(x.changePct!));
}

/** Level 1, Overview: the six visuals. */
export function overviewVisuals(m: ProductInsightsModel, a: BIAddress): VisualSpec[] {
  const def = OVERVIEW[a.product];
  const areas = m.trends;
  const out: VisualSpec[] = [];
  const spare = def.spare.slice();
  const fromDef = (v: OverviewDef["visuals"][number] | OverviewDef["spare"][number], i: number): VisualSpec | null => {
    const id = `ov${i}`;
    if (v.kind === "scores") return areas.some((x) => x.score != null) ? { kind: "scores", id, title: "Score by area", areas } : null;
    if (v.kind === "movers") return moversOf(areas, a).length ? { kind: "movers", id, title: "Biggest changes", kpis: moversOf(areas, a) } : null;
    if (v.kind === "line") {
      const keys = v.keys.filter((k) => findDataPoint(areas, k));
      const hit = keys[0] ? findDataPoint(areas, keys[0]) : null;
      return hit ? { kind: "line", id, title: v.title, keys, area: hit.area } : null;
    }
    if (v.kind === "bars") {
      const hit = findReportIn(areas, v.report);
      return hit && hasRows(hit.report) ? { kind: "bars", id, title: v.title, report: hit.report, area: hit.area, keepOrder: v.keepOrder } : null;
    }
    if (v.kind === "funnel") {
      const steps = v.steps.filter(([k]) => findDataPoint(areas, k)).map(([key, label]) => ({ key, label }));
      const hit = steps[0] ? findDataPoint(areas, steps[0].key) : null;
      // ARION: visits, engaged visits (visits x the engagement rate) and conversions are one population, the website's visits.
      const derived = v.engaged && findDataPoint(areas, "ga_engagement_rate") ? { label: "Engaged visits", from: "ga_sessions", rate: "ga_engagement_rate", at: 1 } : undefined;
      return hit && steps.length >= 2 ? { kind: "funnel", id, title: v.title, steps, area: hit.area, derived } : null;
    }
    if (v.kind === "columns") {
      if (v.report) {
        const hit = findReportIn(areas, v.report);
        return hit && hasRows(hit.report) ? { kind: "columns", id, title: v.title, area: hit.area, report: hit.report } : null;
      }
      const keys = (v.keys || []).filter((k) => findDataPoint(areas, k));
      const hit = keys[0] ? findDataPoint(areas, keys[0]) : null;
      return hit ? { kind: "columns", id, title: v.title, area: hit.area, keys, names: keys.map((k) => v.names?.[(v.keys || []).indexOf(k)] || k) } : null;
    }
    return null;
  };
  def.visuals.forEach((v, i) => {
    let s = fromDef(v, i);
    while (!s && spare.length) s = fromDef(spare.shift()!, i);
    if (s) out.push(s);
  });
  return out;
}

/** Level 1, Trends or Intelligence: a small chart per area, then the scores (and, on Trends, the movers). */
export function groupVisuals(areas: AreaModel[], a: BIAddress, group: AreaGroup): VisualSpec[] {
  const out: VisualSpec[] = areas.map((area) => ({ kind: "mini" as const, id: `mini:${area.key}`, title: area.label, area }));
  if (out.length < 6 && areas.some((x) => x.score != null)) out.push({ kind: "scores", id: "gscores", title: "Score by area", areas });
  if (out.length < 6 && group === "trends") { const mv = moversOf(areas, a); if (mv.length) out.push({ kind: "movers", id: "gmovers", title: "Biggest changes", kpis: mv }); }
  return out.slice(0, 6);
}

/** The hand-picked fifth visual of an area (the mockup's SPECIAL). */
function specialOf(area: AreaModel): VisualSpec | null {
  const has = (k: string) => area.dash.sections.some((s) => s.dataPoints.some((d) => d.key === k && !d.unmeasured));
  switch (area.key) {
    case "search_visibility":
      return has("kw_top3") && has("kw_top10") ? { kind: "columns", id: "sp", title: "Keywords by position", area, keys: ["kw_top3", "kw_top10", "kw_top30"].filter(has), names: ["Top 3", "4 to 10", "11 to 30"], bands: true } : null;
    case "local_presence": {
      const keys = ["gbp_calls", "gbp_directions", "gbp_website_clicks"].filter(has);
      return keys.length ? { kind: "columns", id: "sp", title: "Listing actions by month", area, keys, names: keys.map((k) => ({ gbp_calls: "Calls", gbp_directions: "Directions", gbp_website_clicks: "Website clicks" } as Record<string, string>)[k]) } : null;
    }
    case "audience_conversion":
      return has("ga_sessions") && has("ga_conversions")
        ? { kind: "funnel", id: "sp", title: "Visit to inquiry", area, steps: [{ key: "ga_sessions", label: "Visits" }, { key: "ga_conversions", label: "Conversions" }], derived: has("ga_engagement_rate") ? { label: "Engaged visits", from: "ga_sessions", rate: "ga_engagement_rate", at: 1 } : undefined }
        : null;
    case "content": {
      const keys = ["content_fresh_ratio", "content_rankmath_avg", "media_alt_coverage"].filter(has);
      return keys.length ? { kind: "bullet", id: "sp", title: "Content quality vs target", area, keys } : null;
    }
    case "technical": {
      const keys = ["psi_mobile_perf", "psi_desktop_perf", "psi_accessibility", "psi_seo", "cwv_pass"].filter(has);
      return keys.length ? { kind: "bullet", id: "sp", title: "Speed and health vs target", area, keys } : null;
    }
    default:
      return null;
  }
}

/** Level 2: the area's six visuals. `metric` is the data point the main chart draws. */
export function areaVisuals(area: AreaModel, metric: string | undefined): { visuals: VisualSpec[]; metric: string | null } {
  const dps = areaDataPoints(area);
  const mk = dps.find((d) => d.key === metric)?.key || dps[0]?.key || null;
  const intel = area.group === "intelligence";
  const dims = areaDimensions(area);
  const out: VisualSpec[] = [];
  if (mk) out.push(intel ? { kind: "forecast", id: "main", title: plainWords(dps.find((d) => d.key === mk)!.label), key: mk, area } : { kind: "line", id: "main", title: plainWords(dps.find((d) => d.key === mk)!.label), keys: [mk], area });
  if (dims[0]) out.push({ kind: "bars", id: "dimA", title: reportName(dims[0].primary), report: dims[0].primary, area, dim: dims[0] });
  if (dims[1]) {
    const r = dims[1].primary;
    out.push(r.items.length <= 3 ? { kind: "donut", id: "dimB", title: reportName(r), report: r, area, dim: dims[1] } : { kind: "bars", id: "dimB", title: reportName(r), report: r, area, dim: dims[1] });
  }
  const kw = findReport(area, "keyword_movement");
  const firstRep = kw || area.sections.flatMap((s) => s.reports).find((r) => r.items.length > 0 && !dims.some((d) => d.primary.id === r.id)) || area.sections.flatMap((s) => s.reports).find((r) => r.items.length > 0);
  if (firstRep) out.push({ kind: "toplist", id: "top", title: kw ? "Top keyword moves" : reportName(firstRep), report: firstRep, area, keyword: !!kw });
  const sp = intel ? (mk ? { kind: "anomaly" as const, id: "sp", title: "Unusual months", key: mk, area } : null) : specialOf(area);
  if (sp) out.push(sp);
  else {
    const second = dps.find((d) => d.key !== mk);
    if (second) out.push({ kind: "columns", id: "sp", title: plainWords(second.label), area, keys: [second.key], names: [plainWords(second.label)] });
  }
  // Fill the grid when the area has fewer reports or dimensions than six visuals need.
  if (out.length < 5) {
    const third = dps.filter((d) => d.key !== mk && !out.some((v) => v.kind === "columns" && v.keys?.includes(d.key)))[0];
    if (third) out.push({ kind: "columns", id: "fill", title: plainWords(third.label), area, keys: [third.key], names: [plainWords(third.label)] });
  }
  if (areaReportCount(area)) out.push({ kind: "reports", id: "reps", title: "Reports in this area", area });
  return { visuals: out.slice(0, 6), metric: mk };
}

// ── 6. the links each view shows ─────────────────────────────────────────────

export type BILinkKind = "menu" | "tab" | "kpi" | "insight" | "visual" | "area" | "report" | "row" | "crumb" | "list";

export interface BILink {
  kind: BILinkKind;
  href: string;
  label: string;
  area?: AreaModel;
  report?: DetailReport;
}

/** The product menu's three Insights rows (SubNav), as links. */
export function menuLinks(a: BIAddress): BILink[] {
  return [
    { kind: "menu", href: biHref(overviewAddress(a)), label: "Overview" },
    { kind: "menu", href: biHref(groupAddress(a, "trends")), label: "Trends" },
    { kind: "menu", href: biHref(groupAddress(a, "intelligence")), label: "Intelligence" },
  ];
}

/** Where an insight's "See the numbers" goes: its area with its data point on the main chart. */
export function insightTarget(a: BIAddress, it: BIInsight): string {
  return biHref(areaAddress(a, it.area, it.dp?.key));
}

/** Where an insight's "Open the full report" goes: its section's first report, if it has one. */
export function insightReport(a: BIAddress, it: BIInsight): string | null {
  const r = it.section?.reports[0];
  return r ? biHref(reportAddress(a, it.area, r)) : null;
}

const groupAreas = (m: ProductInsightsModel, g: AreaGroup) => (g === "intelligence" ? m.intelligence : m.trends);

/** The level-3 report list: the area's reports, or every area's (the reports key). */
export function reportListLinks(m: ProductInsightsModel, a: BIAddress): BILink[] {
  if (a.view === "catalogue") {
    return reportEntries(m).map((e) => ({ kind: "list" as const, href: biHref(catalogueAddress(a, e.area, e.report)), label: reportName(e.report), area: e.area, report: e.report }));
  }
  const area = findBIArea(m, a.group, a.area);
  if (!area) return [];
  return area.sections.flatMap((s) => s.reports.map((r) => ({ kind: "list" as const, href: biHref(reportAddress(a, area, r)), label: reportName(r), area, report: r })));
}

/** Every link the page shows at an address. The page draws these and the tests walk them. */
export function biLinksAt(m: ProductInsightsModel, a: BIAddress): BILink[] {
  const out: BILink[] = [...menuLinks(a)];
  const level = levelOf(a);
  if (level === 1) {
    const g: AreaGroup | null = a.view === "overview" ? null : a.group || "trends";
    const areas = g ? groupAreas(m, g) : m.trends;
    const gi = groupInsights(areas);
    const panel = panelInsights(areas, gi, a.sel);
    for (const it of [...panel.well, ...panel.focus]) out.push({ kind: "insight", href: insightTarget(a, it), label: insightHeadline(it), area: it.area });
    for (const area of areas) out.push({ kind: "area", href: biHref(areaAddress(a, area)), label: area.label, area });
    out.push({ kind: "list", href: biHref(catalogueAddress(a)), label: "All reports" });
    return out;
  }
  if (level === 2) {
    const area = findBIArea(m, a.group, a.area)!;
    if (!area) return out;
    out.push({ kind: "crumb", href: biHref(groupAddress(a, area.group)), label: area.group === "intelligence" ? "Intelligence" : "Trends" });
    for (const x of groupAreas(m, area.group)) out.push({ kind: "area", href: biHref(areaAddress(a, x)), label: x.label, area: x });
    // "Reports in this area": one row per section, opening the report its name promises (sectionReport; its full list is on the left at level 3).
    for (const g of areaReportGroups(area)) {
      const r = sectionReport(area, g.section)!;
      out.push({ kind: "report", href: biHref(reportAddress(a, area, r)), label: g.section.label, area, report: r });
    }
    return out;
  }
  out.push(...reportListLinks(m, a));
  return out;
}
