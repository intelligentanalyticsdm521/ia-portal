// insightsBI.ts — the IA Insights BI pages for every product (ARION, SPARK, OLIVER; STELLA and ARGUS since round 2, 11 Nov 2026), v2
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
import { mirrorKindOf, reportNotesFor } from "./reportNotes";
import { linearForecast } from "./intelligence";
import { guideFor, plainWords, type MetricGuide } from "./metricGuide";
import {
  INSIGHTS_KEYS, insightsKeyRole, reportEntries,
  type AreaGroup, type AreaModel, type AreaSectionModel, type InsightsProduct, type ProductInsightsModel,
} from "./insightsNav";

export type BIProduct = "arion" | "spark" | "oliver" | "stella" | "argus";
/** STELLA and ARGUS moved onto the BI pages on 11 Nov 2026 (Brandon's walk, Part 2: "STELLA insights are not the new design and neither is the ARGUS insights"). */
export const BI_PRODUCTS: readonly BIProduct[] = ["arion", "spark", "oliver", "stella", "argus"];
export function isBIProduct(p: InsightsProduct | string | null | undefined): p is BIProduct {
  return p === "arion" || p === "spark" || p === "oliver" || p === "stella" || p === "argus";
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
  /**
   * Every other query value of the page, kept on every BI link as it is:
   * ARION's siteId, STELLA's month and basis (Brandon's walk 11 Nov 2026:
   * the BI links dropped siteId).
   */
  keep?: Record<string, string>;
}

/** The query values the BI pages own; every other one is a page parameter they keep. tab is an old address's (it opens the matching view). */
const OWN_PARAMS = new Set(["range", "cmp", "area", "report", "item", "m", "fa", "fb", "sel", "q", "g", "tab"]);

function keptOf(p: URLSearchParams): Record<string, string> | undefined {
  const keep: Record<string, string> = {};
  p.forEach((v, k) => { if (!OWN_PARAMS.has(k) && v !== "") keep[k] = v; });
  return Object.keys(keep).length ? keep : undefined;
}

/** STELLA's Overview and Trends share one key (its Insights home is the Trends key). */
export function sharesHomeKey(product: BIProduct): boolean {
  const k = INSIGHTS_KEYS[product];
  return k.home === k.trends;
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
  const keep = keptOf(p);
  const base: BIAddress = {
    product: role.product, view: "overview", range: rangeOf(p.get("range")),
    compare: p.get("cmp") === "yoy" ? "yoy" : "prev",
    ...(keep ? { keep } : {}),
  };
  const opt = (k: string) => p.get(k) || undefined;
  // STELLA: the home key with an area open is that Trends area, and with ?g=trends the Trends page
  // itself (16 Nov 2026, Brandon: "Insights only has overview for STELLA where are the trending and
  // reporting?"; its Overview and Trends share one key).
  if (role.role === "home" && !(sharesHomeKey(role.product) && (p.get("area") || p.get("g") === "trends"))) return { ...base, sel: opt("sel") };
  if (role.role === "reports") {
    const g = p.get("g") === "intelligence" ? "intelligence" : p.get("g") === "trends" ? "trends" : undefined;
    return { ...base, view: "catalogue", group: g, report: opt("report"), item: opt("report") ? opt("item") : undefined, q: opt("q") };
  }
  const area = opt("area");
  return {
    ...base, view: "group", group: role.role === "intelligence" ? "intelligence" : "trends", area,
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
    // A product whose Trends shares the home key (STELLA) says so in the address (parseBIAddress).
    if (key === k.home && sharesHomeKey(a.product)) q.set("g", "trends");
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
  for (const [kk, v] of Object.entries(a.keep || {})) if (!q.has(kk) && !OWN_PARAMS.has(kk)) q.set(kk, v);
  const s = q.toString();
  return `${SERVICES}${key}${s ? `?${s}` : ""}`;
}

const base = (a: BIAddress) => ({ product: a.product, range: a.range, compare: a.compare, ...(a.keep ? { keep: a.keep } : {}) });

export const overviewAddress = (a: BIAddress): BIAddress => ({ ...base(a), view: "overview" });
export const groupAddress = (a: BIAddress, group: AreaGroup): BIAddress => ({ ...base(a), view: "group", group });
/** An area (level 2). Changing area clears the metric and the dimension filters (each area has its own). */
export function areaAddress(a: BIAddress, area: AreaModel, metric?: string): BIAddress {
  // An area of another product (ARGUS shows every product's areas) opens on that product's own Insights.
  const product = isBIProduct(area.product) ? area.product : a.product;
  const same = a.view === "group" && a.group === area.group && a.area === area.key && product === a.product;
  return {
    ...base(a), product, view: "group", group: area.group, area: area.key, metric,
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
  /** STELLA (no scores yet): the report whose statement this is (its server-stated fact). */
  report?: DetailReport;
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
 * An unscored area (STELLA) says what its statements say: each report's
 * server-stated facts, good ones Doing well, bad and watch ones Focus
 * (informational ones are left to the report).
 */
export function factInsights(area: AreaModel): BIInsight[] {
  const out: BIInsight[] = [];
  for (const section of area.sections) for (const report of section.reports) {
    (report.facts || []).forEach((f, i) => {
      if (f.tone === "info") return;
      out.push({
        id: `${area.group}:${area.key}:fact:${report.id}:${i}`, kind: f.tone === "good" ? "well" : "focus",
        text: plainWords(f.text), rec: "", severity: f.tone === "bad" ? 2 : f.tone === "watch" ? 1 : 0.5,
        area, section, dp: null, report,
      });
    });
  }
  return out;
}

/**
 * The insight lists for a group of areas. Drops are Focus and wins are Doing
 * well; the single biggest drop of each of the MAJOR_AREAS areas whose biggest
 * drop is largest is Major focus, so a page names at most three major items,
 * each in a different area.
 *
 * With an address (every page passes one), the lists follow the comparison
 * picked at the top: the engine still ranks by its own baseline (the latest
 * month against the three before), but an item whose move over the picked
 * window goes the other way changes column, so a Doing well item never shows a
 * drop (Brandon's walk 11 Nov 2026: "profile views up 21% ... the card ... says
 * 24% so those numbers don't align").
 */
export function groupInsights(areas: AreaModel[], a?: BIAddress): Record<string, AreaInsights> {
  const out: Record<string, AreaInsights> = {};
  const tops: BIInsight[] = [];
  for (const area of areas) {
    const well: BIInsight[] = [];
    const focus: BIInsight[] = [];
    // What the statements themselves say (STELLA: "Your books add up", what you are owed), scored area or not.
    for (const f of factInsights(area)) (f.kind === "well" ? well : focus).push(f);
    for (const p of areaInsightPairs(area)) {
      const [, sk, dk] = p.id.split(":");
      const it: BIInsight = {
        id: `${area.group}:${area.key}:${p.id}`, kind: p.priority ? "focus" : "well",
        text: plainWords(p.insight), rec: plainWords(p.recommendation), severity: p.severity,
        area, section: area.sections.find((s) => s.key === sk) || null, dp: dpOf(area, sk, dk),
      };
      let kind: InsightKind = it.kind;
      if (a && it.dp && area.group === "trends") {
        const k = kpiOf(area, it.section, it.dp, a);
        // Holding steady over the picked window (under 1%, or half a point): neither going well nor slipping, so not called out.
        if (isSteady(k)) continue;
        // Nothing to compare over the picked window: no move to call out (the slicer says why).
        if (k.changePct == null) continue;
        if (k.good === true && kind !== "well") kind = "well";
        else if (k.good === false && kind === "well") kind = "focus";
      }
      if (kind !== it.kind) { it.kind = kind; it.rec = kind === "well" ? KEEP_GOING : it.rec; }
      (it.kind === "well" ? well : focus).push(it);
    }
    focus.sort((a, b) => b.severity - a.severity);
    well.sort((a, b) => b.severity - a.severity);
    // Major focus is the engine's (a scored drop); a statement's warning (STELLA, no score yet) is Focus.
    const top = focus.find((f) => f.dp);
    if (top) tops.push(top);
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

/** Is a KPI holding steady over its window? The product note's own threshold: under half a point for rates and scores, under 1% for the rest. */
export function isSteady(k: Kpi): boolean {
  if (k.changePct == null || k.value == null || k.prior == null) return false;
  if (k.format === "position") return Math.abs(k.value - k.prior) < 0.1;
  if (POINT_FORMATS.has(k.format)) return Math.abs(k.value - k.prior) < 0.5;
  return Math.abs(k.changePct) < 1;
}

/** A Doing well item that the engine had as a drop (its move over the picked window is good): keep it going. */
const KEEP_GOING = "Keep doing what moved it, and check back next month to see that it holds.";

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

/**
 * PBP-26 (page by page 5a item 26, 29 Nov 2026): one definition per number.
 *
 * LEVEL_KEYS are a SIZE at the end of each month (the list, an open balance, what is running), not what
 * the month added. Over a window their number is the size at the window's latest month, never the
 * average of the sizes: SPARK Trends said "Total Contacts 134.3" (the mean of three month-end sizes)
 * beside the Contacts page's 156. The size now is the Contacts page's own count (LUMEN productMetrics
 * builds contacts_total as the running count of contacts, so its latest month is the list today).
 */
export const LEVEL_KEYS: ReadonlySet<string> = new Set([
  "contacts_total", "contacts_active", "automations_active",
  "outstanding_ar", "open_jobs", "unassigned_jobs",
  "kw_top10", "backlinks", "security_vulns", "social_followers",
]);

/** Money amounts that are an average of something, not a month's total. */
const AVERAGE_AMOUNTS: ReadonlySet<string> = new Set(["avg_invoice", "revenue_per_customer", "customer_ltv", "avg_quote_value"]);

/**
 * A month's total (a count of what happened, an amount earned or spent). Over more than one month the
 * tile shows the MONTHLY AVERAGE (13 Nov 2026), and so it is named for it: "Income a month", never the
 * plain "Income" the month's own statement uses (PBP-26: STELLA's "Income $3.3k" beside "income $4,280.47").
 */
export function isMonthlyFlow(key: string, format: ValueFormat | string): boolean {
  return (format === "count" || format === "currency") && !LEVEL_KEYS.has(key) && !AVERAGE_AMOUNTS.has(key);
}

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
    case "count": return n > 0 && n < 1 ? "under 1" : Math.round(n).toLocaleString("en-US");
    case "currency": { const sign = n < 0 ? "-" : ""; const x = Math.abs(n); return x >= 1000 ? `${sign}$${(x / 1000).toFixed(x >= 100000 ? 0 : 1)}k` : `${sign}$${Math.round(x)}`; }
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

/**
 * A KPI's change over the picked window, in the one form every place on the
 * page shows it (the tile, Doing well and Focus, the trend popup, Biggest
 * changes): points for rates and scores, places for positions, % for the rest,
 * "times" for a very large rise. `short` is the tile's, `words` a sentence's.
 */
export function kpiChange(k: Kpi): { short: string; words: string; up: boolean | null } {
  const { value: cur, prior: prev } = k;
  if (cur == null || prev == null) return { short: "", words: "no change to compare yet", up: null };
  const up = cur > prev;
  if (cur === prev) return { short: "0%", words: "no change", up: null };
  if (k.format === "position") return { short: `${Math.abs(cur - prev).toFixed(1)}`, words: `from ${fmtValue(prev, "position")} to ${fmtValue(cur, "position")}`, up };
  if (POINT_FORMATS.has(k.format)) {
    const d = Math.abs(cur - prev);
    return { short: `${d.toFixed(1)} pts`, words: `${up ? "up" : "down"} ${d.toFixed(1)} ${d.toFixed(1) === "1.0" ? "point" : "points"}`, up };
  }
  if (prev === 0) return { short: up ? "from 0" : "0%", words: up ? "up from zero" : "no change", up };
  const pct = Math.abs(((cur - prev) / Math.abs(prev)) * 100);
  if (!up && cur === 0) return { short: "100%", words: "down to zero", up };
  if (up && pct >= 300 && prev > 0) {
    const x = cur / prev;
    const t = x < 10 ? x.toFixed(1) : x.toFixed(0);
    return { short: `${t}x`, words: `up to ${t} times`, up };
  }
  const size = pct < 10 ? pct.toFixed(1) : pct.toFixed(0);
  return { short: `${size}%`, words: `${up ? "up" : "down"} ${size}%`, up };
}

/** The insight's number at an address: its KPI over the picked window (Trends), or the model's reading (Intelligence). */
export function insightKpi(it: BIInsight, a: BIAddress): Kpi | null {
  return it.dp ? kpiOf(it.area, it.section, it.dp, a) : null;
}

/**
 * The item's headline: "Core Web Vitals Pass up 4.3 points". With an address,
 * the move is the picked comparison's, the same number the KPI tile, the
 * charts and Biggest changes show; without one, the engine's baseline.
 */
export function insightHeadline(it: BIInsight, a?: BIAddress): string {
  if (!it.dp) return it.text;
  const label = plainWords(it.dp.label);
  if (it.area.group === "intelligence") return `${label}: ${modelMove(it)}`;
  if (a) return `${label} ${kpiChange(kpiOf(it.area, it.section, it.dp, a)).words}`;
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
  // PBP-11: a move off a starting point of about nothing ("688250% of room to grow") says so in words.
  if (good && Math.abs(pct) >= NEAR_ZERO_PCT) return "up from near zero";
  if (kind === "opportunity") return good ? `${size} of room to grow` : `${size} behind its recent average`;
  // D-PBP-S1-INSIGHTS-INTEL-UI (29 Nov): a forecast looks AHEAD, so it says so; Overview's "down 90%" looks back
  // (the last months against the months before), and an owner read the two as one number going two ways.
  return good ? `heading the right way (forecast ${size} better over the next 3 months)` : `heading the wrong way (forecast ${size} worse over the next 3 months)`;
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

/**
 * What a KPI card's number is, for its hover line: over more than one month a
 * count or an amount is the MONTHLY AVERAGE across the window, and says so
 * (13 Nov 2026: "$44.5k last 12 months" read as a year's total next to
 * "$48.8k last 3 months"). The words windowSentence uses.
 */
export function kpiValueWords(k: Pick<Kpi, "value" | "format"> & Partial<Pick<Kpi, "key" | "section">>, a: Pick<BIAddress, "range">, intelligence = false): string {
  const v = fmtValue(k.value, k.format);
  // PBP-26: a model's number is the projection in 3 months (forecast) or this month's (anomaly, opportunity), never "now" for both.
  if (intelligence) return modelKindOf(k.section ?? null) === "forecast" ? `${v} in 3 months, the model's projection` : `${v} this month`;
  if (a.range === 1) return `${v} in the latest month`;
  if (k.key && LEVEL_KEYS.has(k.key)) return `${v} at the end of the latest month`;
  return `${v}${k.key ? (isMonthlyFlow(k.key, k.format) ? " a month on average" : " on average") : AVERAGED_FORMATS.has(k.format) ? " on average" : " a month on average"}, ${RANGE_LABEL[a.range].toLowerCase()}`;
}

/** Which model a section of an Intelligence area runs (its key names it; the one unnamed, ARION's content trajectory, is a forecast). */
export function modelKindOf(section: Pick<AreaSectionModel, "key"> | null): "forecast" | "anomaly" | "opportunity" {
  return (section && mirrorKindOf(section.key)) || "forecast";
}

/**
 * The name a KPI tile shows (PBP-26). One name, one number: a month's total read over more than one
 * month is named "a month" (it is the monthly average); a size, a rate and a model's tile keep their
 * name (a model tile already says "in 3 months" or "this month", kpiOf).
 */
export function kpiTileName(k: Pick<Kpi, "key" | "label" | "format" | "area" | "unmeasured">, a: Pick<BIAddress, "range">): string {
  if (k.area?.group === "intelligence" || k.unmeasured || a.range === 1 || !isMonthlyFlow(k.key, k.format)) return k.label;
  return `${k.label} a month`;
}

/**
 * What a monthly card's number is over a window, said on the card itself (Codex rest r2, 9 Dec 2026: "had to infer that
 * the card's monthly value was an average"). Null when the card is a single month, a size, a forecast or not measured.
 */
export function kpiAverageNote(k: Pick<Kpi, "key" | "format" | "area" | "unmeasured">, a: Pick<BIAddress, "range">, month: string | null = null): string | null {
  // One month picked (Date range 1 mo): the card is that month's own figure, and says which month (Codex rest r3).
  if (a.range === 1) return month && !k.unmeasured && k.area?.group !== "intelligence" ? month : null;
  if (k.area?.group === "intelligence" || k.unmeasured || !isMonthlyFlow(k.key, k.format)) return null;
  return "Average per month";
}

/** The line beside the cards: what an averaged card is, and where one month's own numbers are. */
export function kpiPeriodNote(a: Pick<BIAddress, "range">, month: string | null = null): string {
  if (a.range === 1 && month) return `These cards are ${month}'s own figures, not an average. Pick 3 mo or more in Date range for the average month.`;
  return `A card with "a month" is the average month over the ${RANGE_LABEL[a.range as RangeMonths].toLowerCase()}, not one month's total. For one month's own numbers, pick Latest month in Date range.`;
}

/** The number a card shows: one month picked gives dollars to the cent (Nov: $5,344.91, not $5.3k); a window keeps the short form. */
export function kpiShownValue(k: Pick<Kpi, "value" | "format">, a: Pick<BIAddress, "range">): string {
  return a.range === 1 && k.format === "currency" ? fmtValue(k.value, "money") : fmtValue(k.value, k.format);
}

/** The trend popup's name for the tile's number over the window (PBP-26: a size is the latest month's, not "a month"). */
export function kpiWindowLabel(k: Pick<Kpi, "key" | "format">, a: Pick<BIAddress, "range">): string {
  if (a.range === 1) return "Latest month";
  if (LEVEL_KEYS.has(k.key)) return "End of the latest month";
  return `${RANGE_LABEL[a.range]}, ${isMonthlyFlow(k.key, k.format) ? "a month" : "on average"}`;
}

/** The number's own name, without "in 3 months" or "this month" (for a sentence about it). */
export function kpiBaseLabel(k: Pick<Kpi, "label" | "dp">): string {
  return k.dp ? plainWords(k.dp.label) : k.label;
}

/** "over the last 3 months, a month on average, against ... the 3 months before" in words, for a KPI read over the window. */
export function windowSentence(k: Kpi, a: BIAddress): string | null {
  if (k.value == null) return null;
  // Rates to one decimal here, so the two numbers and the points between them add up (50% vs 48% read as 1.5 points did not).
  const f = (v: number) => (k.format === "percent" ? `${v.toFixed(1)}%` : fmtValue(v, k.format));
  const avg = k.key ? isMonthlyFlow(k.key, k.format) : !AVERAGED_FORMATS.has(k.format);
  // PBP-26: a size is read at the window's end, not averaged.
  const level = a.range > 1 && LEVEL_KEYS.has(k.key);
  const now = a.range === 1 ? `${f(k.value)} in the latest month`
    : level ? `${f(k.value)} at the end of the latest month`
    : `${f(k.value)}${avg ? " a month on average" : " on average"} over the last ${a.range} months`;
  if (k.prior == null) return `It is ${now}; there is not enough history yet to compare it with ${a.compare === "yoy" ? "the same months last year" : "the months before"}.`;
  const then = a.compare === "yoy"
    ? level ? `${f(k.prior)} at the same point last year` : `${f(k.prior)} in the same ${a.range === 1 ? "month" : "months"} last year`
    : a.range === 1 ? `${f(k.prior)} the month before` : level ? `${f(k.prior)} ${a.range} months before` : `${f(k.prior)} over the ${a.range} months before`;
  return `It is ${now}, against ${then}: ${kpiChange(k).words}.`;
}

/** The "What this means" popup for one Doing well or Focus item. With an address, its numbers are the picked comparison's. */
export function insightMeaning(it: BIInsight, productName: string, a?: BIAddress): Meaning {
  const dp = it.dp;
  const label = dp ? plainWords(dp.label) : it.report ? reportName(it.report) : it.area.label;
  const guide = guideFor(dp?.key || "", label, dp?.what, dp?.higherIsBetter ?? true);
  const change: string[] = [];
  if (!dp && it.report) {
    // STELLA: the statement's own words; there is no score to pull up or down yet.
    change.push(it.text.endsWith(".") ? it.text : `${it.text}.`);
    change.push(it.kind === "well" ? `This is from your ${reportName(it.report)}, read from your books.` : `This is from your ${reportName(it.report)}, read from your books. It is worth a look before the month closes.`);
    const note = reportNotesFor(it.report.id);
    return { title: it.text, what: plainWords(note?.about || ""), why: plainWords(note?.reading || ""), change, guide, keep: it.rec || "Keep your books up to date so this stays true." };
  }
  if (dp && it.area.group === "trends" && a) {
    const k = kpiOf(it.area, it.section, dp, a);
    const line = windowSentence(k, a);
    if (line) change.push(line);
    change.push(`For this number ${dp.higherIsBetter ? "higher" : "lower"} is better, so this is ${k.good === false ? "moving the wrong way" : k.good ? "moving the right way" : "holding steady"}.`);
  } else if (dp && it.area.group === "trends") {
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
    title: insightHeadline(it, a),
    what: plainWords(dp?.what || ""),
    // ARGUS Cross-Platform: its data points are each product's areas (no guide entry of their own).
    why: guide.why.length > 20 ? guide.why : it.area.key === "cross_platform" && it.section
      ? `${label} is one of ${it.section.label}'s areas, scored out of 100 from that product's own numbers, the same score its own Insights shows. Higher is better.`
      : `${label}: ${guide.why}`,
    change,
    guide,
    keep: it.rec,
  };
}

// ── 3. windows over monthly series ───────────────────────────────────────────

/** Can the series hold the compare window? Previous needs 2x the range; last year needs 12 months more. */
/**
 * How many months of history the Insights pages read: enough for the longest
 * comparison they offer (the last 12 months against the 12 before, or against
 * the same 12 months last year). Demo recording 13 Nov 2026: the pages read 13
 * months, so "Last 12 months" (and "Last year" at any range) said "Not enough
 * history" on a business with three years of numbers. The servers' cap is 24.
 */
export const INSIGHTS_HISTORY_MONTHS = 24;

/** The models (Intelligence, the Platform Score's history) read the last 12 months and this one, as before. */
export const INSIGHTS_MODEL_MONTHS = 13;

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

/** How many months at the end of a series have no number yet (a source that has not reported since). */
export function trailingGap(series: Array<number | null>): number {
  const s = series || [];
  let i = s.length;
  while (i > 0 && (s[i - 1] == null || !isFinite(s[i - 1] as number))) i--;
  return i === 0 ? 0 : s.length - i;
}

/**
 * The window ends at the latest month that has a number, as the engine reads
 * "current" (scoring.lastReal): a source that has not reported for a few
 * months still shows its latest months against the ones before, the same
 * reading Doing well and Focus give, instead of n/a everywhere (found clicking
 * the round 2 build on dev, 11 Nov 2026: the dev ARION data stops in July).
 */
export function windowRead(series: Array<number | null>, range: RangeMonths, compare: CompareMode, end?: number, level = false): WindowRead {
  const all = series || [];
  // `end`: read the window ending at that month even where this series has no number (a report's rows all read the same months).
  const s = end != null ? all.slice(0, Math.max(0, Math.min(all.length, end))) : all.slice(0, all.length - trailingGap(all));
  const n = s.length;
  const curSeries = s.slice(Math.max(0, n - range));
  let prevSeries: Array<number | null> | null = null;
  if (compareFits(n, range, compare)) {
    prevSeries = compare === "prev" ? s.slice(n - 2 * range, n - range) : s.slice(n - 12 - range, n - 12);
  }
  // `level` (LEVEL_KEYS, PBP-26): a size reads each window's latest month, not the mean of the sizes.
  const lastOf = (x: Array<number | null>) => { const r = real(x); return r.length ? r[r.length - 1] : null; };
  const cur = level ? lastOf(curSeries) : mean(curSeries);
  const prev = prevSeries ? (level ? lastOf(prevSeries) : mean(prevSeries)) : null;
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
  // The months that hold numbers (a source that stopped reporting has fewer than the series is long; windowRead ends there too).
  for (const s of area.dash.sections) for (const dp of s.dataPoints) if (!dp.unmeasured) n = Math.max(n, dp.series.length - trailingGap(dp.series));
  for (const s of area.sections) for (const r of s.reports) for (const it of r.items) { const h = itemHistory(r, it); n = Math.max(n, h.length - trailingGap(h)); }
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
  /** What the card says instead of a change: "Not connected yet", or "Not enough data yet" when nothing counts it yet. */
  unmeasuredLabel?: string;
}

const MODEL_AGAINST: Record<string, string> = { forecast: "over the next 3 months", anomaly: "vs its normal range", opportunity: "vs its 3-month average" };

/**
 * PBP-11 (page by page 5a item 11, 28 Nov 2026): a model move this large is a number that started at
 * about nothing ("Recurring Revenue: 688250% of room to grow"); the tile and the headline say
 * "from near zero" in place of the percentage.
 */
export const NEAR_ZERO_PCT = 1000;

/** A short "this month" name where "<label> this month" does not fit a tile (found clicking at 1366, 28 Nov). */
export const MONTH_LABELS: Readonly<Record<string, string>> = Object.freeze({ revenue_collected: "Collected this month" });

/** An Intelligence tile's change, short: "52%", or "from near zero". */
export function modelDeltaShort(changePct: number | null | undefined): string {
  if (changePct == null || !isFinite(changePct)) return "";
  if (changePct >= NEAR_ZERO_PCT) return "from near zero";
  const a = Math.abs(changePct);
  return `${a < 10 ? a.toFixed(1) : a.toFixed(0)}%`;
}

/** The card's words for a blank number: an account to connect, or nothing counting it yet. */
export function unmeasuredLabel(u: { kind?: string } | null | undefined): string {
  return u?.kind === "data" ? "Not enough data yet" : "Not connected yet";
}

/** What an area with no number says: "Not enough data yet" when nothing counts any of its numbers yet, else "Not connected yet". */
export function areaBlankLabel(area: AreaModel): string {
  const dps = area.dash.sections.flatMap((s) => s.dataPoints);
  return dps.length && dps.every((d) => d.unmeasured?.kind === "data") ? "Not enough data yet" : "Not connected yet";
}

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
  if (dp.unmeasured) return { ...common, value: null, prior: null, changePct: null, points: null, good: null, unmeasured: dp.unmeasured.reason, unmeasuredLabel: unmeasuredLabel(dp.unmeasured) };
  if (area.group === "intelligence") {
    const ch = dp.movementPct;
    // PBP-11: an opportunity tile is THIS month against its 3-month average, so it says so; beside the
    // forecast tile of the same number ("Revenue Collected ... in 3 months") two tiles had one name.
    // PBP-26 (29 Nov 2026): every model tile is named for what its number is. A forecast's number is
    // the projection 3 months out ("Leads 67.9" read as leads now, beside Overview's Leads Captured);
    // an anomaly's is this month's own, as the opportunity's (two tiles were both "Open Rate", one
    // this month's 0, one a projection).
    const label = modelKindOf(section) === "forecast" ? `${common.label} in 3 months` : MONTH_LABELS[dp.key] || `${common.label} this month`;
    return { ...common, label, value: dp.current, prior: null, changePct: ch, points: null, good: ch == null ? null : ch >= 0 };
  }
  const w = windowRead(dp.series, a.range, a.compare, undefined, LEVEL_KEYS.has(dp.key));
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
    const sec = area.sections.find((x) => x.key === s.key) || null;
    // PBP-26: no two tiles with one name. An Intelligence area runs two models on one number (this
    // month against its normal range, and against its 3-month average): the second tile shows the
    // section's next number instead of a second "New Leads this month".
    const pick = s.dataPoints.filter((d) => !d.unmeasured).map((d) => kpiOf(area, sec, d, a)).find((k) => !out.some((o) => o.label === k.label));
    const k = pick || (s.dataPoints.some((d) => !d.unmeasured) ? null : s.dataPoints[0] ? kpiOf(area, sec, s.dataPoints[0], a) : null);
    if (!k || out.some((o) => o.label === k.label)) continue;
    out.push(k);
    if (out.length >= n) break;
  }
  // An area whose one section holds every number (STELLA: one statement section holds income, expenses and net
  // profit), scored or not, shows its other numbers too; so does any unscored area.
  if (area.score == null || area.dash.sections.length === 1) {
    for (const s of area.dash.sections) for (const dp of s.dataPoints) {
      if (out.length >= n || dp.unmeasured || out.some((k) => k.key === dp.key)) continue;
      out.push(kpiOf(area, area.sections.find((x) => x.key === s.key) || null, dp, a));
    }
  }
  return out;
}

/**
 * Level 1, Trends or Intelligence: one tile per area, its first number, up to `n`. PBP-26: no two tiles
 * with one name; an area whose first number already has a tile shows its next one (SPARK Intelligence
 * showed "Open Rate" twice, from Churn Prediction and from Campaign ROI).
 */
export function groupKpis(areas: AreaModel[], a: BIAddress, n = 5): Kpi[] {
  const out: Kpi[] = [];
  for (const x of areas) {
    for (const dp of areaDataPoints(x)) {
      const k = kpiOf(x, x.sections.find((s) => s.section?.dataPoints.some((d) => d.key === dp.key)) || null, dp, a);
      if (out.some((o) => o.label === k.label)) continue;
      out.push(k);
      break;
    }
    if (out.length >= n) break;
  }
  // The areas' next numbers (Net profit after Income, Expenses) fill the band too, one month or a range (Codex rest r3 and r4,
  // november-profit-two-ways: Trends' top cards hold Expenses and Net profit), without opening a report.
  if (out.length < n) {
    for (const x of areas) for (const dp of areaDataPoints(x)) {
      if (out.length >= n) break;
      const k = kpiOf(x, x.sections.find((s) => s.section?.dataPoints.some((d) => d.key === dp.key)) || null, dp, a);
      if (out.some((o) => o.label === k.label || o.key === k.key)) continue;
      out.push(k);
    }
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
  // Every row reads the same months: the report's latest month with a number
  // (Insights round 3, 11 Nov 2026). Each row used to end at its own latest
  // month, so a channel with no visits last month added an older month into
  // the report's total and "this period" meant different months per row.
  const end = reportEnd(report);
  // In a report of counts, a row with no number in a month the other rows have is a zero (a channel nobody came from).
  const counted = reportMonths(report);
  const rows = report.items.filter((it) => rowPasses(report, it.name, filters)).map((it) => {
    const raw = itemHistory(report, it);
    const history = AVERAGED_FORMATS.has(report.format) ? raw : raw.map((v, i) => (v == null && counted[i] ? 0 : v));
    const w = real(raw).length ? windowRead(history, a.range, a.compare, end) : null;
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

/** For each month, does any row of the report have a number? */
export function reportMonths(report: DetailReport): boolean[] {
  const out: boolean[] = [];
  for (const it of report.items) itemHistory(report, it).forEach((v, i) => { if (v != null && isFinite(v as number)) out[i] = true; });
  return Array.from(out, (x) => !!x);
}

/** The report's latest month with a number in any row (as an index count), the end every row's window reads. */
export function reportEnd(report: DetailReport): number {
  let n = 0;
  for (const it of report.items) { const h = itemHistory(report, it); n = Math.max(n, h.length - trailingGap(h)); }
  return n;
}

/**
 * Reports that split one headline number: every GA4 session falls in exactly
 * one channel and one device, so these reports' total IS Sessions (ga_sessions).
 * Their note states the total from that one series, the Sessions card's own,
 * never the sum of the rows (Insights round 3, 11 Nov 2026: the Sessions card
 * and the "Visits by channel" note read different totals). Sessions is the
 * more correct source: it is GA4's own count of every visit, read once per
 * month; the channel rows are a second query that can miss a month for a
 * channel, and on a dev site with no Google account they are a separate
 * synthetic series.
 */
export const REPORT_TOTAL_OF: Readonly<Record<string, string>> = Object.freeze({
  channel_breakdown: "ga_sessions",
  device_breakdown: "ga_sessions",
  // Every lead (lumen.lead, by the month it came in) has one source, so Leads by source splits New Leads (found clicking round 3: its note said up 270% beside Leads up 222%).
  spark_lead_sources: "leads_new",
  argus_leads_by_source: "journey_leads",
});

/** The headline a split report's note states: the data point's own window read (the KPI card's number), or null. */
export function reportHeadline(report: DetailReport, areas: AreaModel[], a: BIAddress): { key: string; label: string; format: ValueFormat; higherIsBetter: boolean; read: WindowRead } | null {
  const key = REPORT_TOTAL_OF[report.id];
  const hit = key ? findDataPoint(areas, key) : null;
  if (!hit) return null;
  return { key: hit.dp.key, label: plainWords(hit.dp.label), format: hit.dp.format, higherIsBetter: hit.dp.higherIsBetter, read: windowRead(hit.dp.series, a.range, a.compare) };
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
  // STELLA (on the BI pages since 11 Nov 2026)
  "profitability.statements": "stella_net_profit",
  "cash_flow.position": "stella_cash_flow",
  "books.tax": "stella_sales_tax",
  "books.ledger": "stella_trial_balance",
  // ARGUS, Intelligence
  "revenue_journey.funnel_forecast": "argus_leads_fc",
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
    local_presence: { label: "Google Business Profile", route: "/app/services/arion_business_overview" },
    audience_conversion: { label: "Website Analytics", route: "/app/services/arion_analytics_overview" },
    content: { label: "Website Analytics, Content", route: "/app/services/arion_analytics_content" },
    technical: { label: "Site Audit", route: "/app/services/arion_seo_site_audit" },
    social_presence: { label: "Social Hub", route: "/app/services/my_brand_calendar" },
    visibility_trajectory: { label: "Keywords & Rankings", route: "/app/services/arion_seo_rankings" },
    conversion_forecast: { label: "Website Analytics", route: "/app/services/arion_analytics_overview" },
    local_momentum: { label: "Google Business Profile", route: "/app/services/arion_business_overview" },
    content_site_risk: { label: "Site Audit", route: "/app/services/arion_seo_site_audit" },
  },
  stella: {
    profitability: { label: "Transactions", route: "/app/services/stella_ledger_transactions" },
    cash_flow: { label: "Transactions", route: "/app/services/stella_ledger_transactions" },
    revenue_quality: { label: "Vendors & Customers", route: "/app/services/stella_ledger_vendors" },
    books: { label: "Accounting", route: "/app/services/stella_ledger_accounting" },
  },
  argus: {},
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
  | { kind: "mini"; id: string; title: string; area: AreaModel }
  | { kind: "products"; id: string; title: string; items: ProductScore[] };

/**
 * ARGUS: one product's Score and where that product's Insights open. `score` and `prior` are the
 * product's Score (half Trends, half Intelligence) as Home's cards and the product's own Overview show
 * it (PBP-26, 29 Nov 2026); `movementPct` is kept for a model built without them (the Trends roll-up).
 */
export interface ProductScore { product: BIProduct; label: string; score: number | null; prior?: number | null; movementPct: number | null; href: string }

/** The targets the bullet charts draw (Google's PageSpeed "good" is 90 and up; content targets are the model's). */
export const TARGETS: Readonly<Record<string, number>> = Object.freeze({
  psi_mobile_perf: 90, psi_desktop_perf: 90, psi_accessibility: 90, psi_seo: 90, cwv_pass: 100,
  content_fresh_ratio: 40, content_rankmath_avg: 80, media_alt_coverage: 90,
});

interface OverviewDef {
  kpis: string[];
  visuals: Array<
    | { kind: "line"; title: string; keys: string[] }
    | { kind: "scores" } | { kind: "movers" } | { kind: "products"; title: string }
    | { kind: "bars"; title: string; report: string; keepOrder?: boolean }
    | { kind: "funnel"; title: string; steps: Array<[string, string]>; engaged?: boolean }
    | { kind: "columns"; title: string; keys?: string[]; names?: string[]; report?: string }
  >;
  /** Used, in order, when one of the visuals above has no data. */
  spare: Array<{ kind: "bars"; title: string; report: string; keepOrder?: boolean } | { kind: "columns"; title: string; keys?: string[]; names?: string[]; report?: string } | { kind: "line"; title: string; keys: string[] }>;
}

/** The Overview of each product (the mockup's six visuals, on the real data points and reports). */
export const OVERVIEW: Readonly<Record<BIProduct, OverviewDef>> = Object.freeze({
  arion: {
    kpis: ["gsc_clicks", "ga_sessions", "ga_conversions", "gbp_calls", "psi_mobile_perf"],
    visuals: [
      { kind: "line", title: "People finding you", keys: ["gbp_impressions", "ga_sessions", "gsc_clicks"] },
      { kind: "scores" }, { kind: "movers" },
      { kind: "bars", title: "Visits by channel", report: "channel_breakdown" },
      { kind: "funnel", title: "Visit to lead", steps: [["ga_sessions", "Visits"], ["ga_conversions", "Conversions"]] },
      { kind: "columns", title: "Google listing actions", keys: ["gbp_calls", "gbp_directions", "gbp_website_clicks"], names: ["Calls", "Directions", "Website clicks"] },
    ],
    spare: [{ kind: "bars", title: "Visits by device", report: "device_breakdown" }, { kind: "bars", title: "Top pages", report: "top_pages" }],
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
  // STELLA (11 Nov 2026): the numbers its statements carry month by month. 7 Dec 2026 (Brandon: "exactly like the
  // other insights"): the same six slots as SPARK and OLIVER, Score by area second and Biggest changes third. The
  // Net profit chart gives its slot to Score by area: it draws when there is no score to show (new books), and
  // Net profit keeps its card (click it for the trend) and its chart on the Profitability area.
  stella: {
    kpis: ["stella_income", "stella_expenses", "stella_net_profit_amount", "stella_cash_change", "stella_cash_operating"],
    visuals: [
      { kind: "line", title: "Income and expenses", keys: ["stella_income", "stella_expenses"] },
      { kind: "scores" }, { kind: "movers" },
      { kind: "bars", title: "Expenses by account", report: "stella_expenses_by_account" },
      { kind: "bars", title: "Income by account", report: "stella_income_by_account" },
      { kind: "line", title: "Cash", keys: ["stella_cash_change", "stella_cash_operating"] },
    ],
    spare: [{ kind: "line", title: "Net profit", keys: ["stella_net_profit_amount"] }],
  },
  // ARGUS (11 Nov 2026): business health across products, the Business Pulse first.
  // Round 3 (11 Nov 2026): ARGUS reads only the products' real numbers, and
  // Attributed Revenue and Healthy Integrations have no reader yet, so the band
  // shows the journey's measured numbers (Total Impressions and Lead to Customer
  // Rate in their place) and Impressions by channel draws before the two
  // reports nothing fills yet. Brandon can change the pick.
  argus: {
    kpis: ["journey_impressions", "journey_visits", "journey_leads", "journey_customers", "journey_lead_to_customer"],
    visuals: [
      { kind: "products", title: "Score by product" },
      { kind: "scores" }, { kind: "movers" },
      { kind: "funnel", title: "Found to paid", steps: [["journey_visits", "Visits"], ["journey_leads", "Leads"], ["journey_customers", "Customers"]] },
      { kind: "bars", title: "Leads by source", report: "argus_leads_by_source" },
      { kind: "bars", title: "Impressions by channel", report: "argus_impressions_by_channel" },
    ],
    spare: [{ kind: "bars", title: "Revenue by source", report: "argus_revenue_by_source" }, { kind: "bars", title: "Events by product", report: "argus_events_by_product" }],
  },
});

/** The KPI keys of each product's Overview band. */
export function overviewKpiKeys(p: BIProduct): string[] {
  return OVERVIEW[p].kpis.slice();
}

/**
 * ARGUS: each product's score as Cross-Platform Performance holds it (its
 * sections are the products), with the products ARGUS sees beside it that
 * have no score yet (STELLA). Each opens that product's own Insights.
 */
/** What Score by product's numbers are (its "What is this?" line). */
export const PRODUCT_SCORE_HELP = "Each product's score here is its Score, the same number Home shows: half its Trends score and half its Intelligence score. The Business Pulse blends the products' Scores into one.";

export function productScores(m: ProductInsightsModel, a: BIAddress): ProductScore[] {
  const cross = m.trends.find((x) => x.key === "cross_platform");
  const out: ProductScore[] = [];
  const href = (p: BIProduct) => biHref({ product: p, view: "overview", range: a.range, compare: a.compare, ...(a.keep ? { keep: a.keep } : {}) });
  for (const s of cross?.dash.sections || []) {
    if (!isBIProduct(s.key)) continue;
    // PBP-26: the product's Score, the one Home shows, when the model carries it.
    const ps = m.productScores?.[s.key as "arion" | "spark" | "oliver"];
    if (ps) out.push({ product: s.key, label: s.label, score: ps.score, prior: ps.prior, movementPct: null, href: href(s.key) });
    else out.push({ product: s.key, label: s.label, score: s.score, movementPct: s.movementPct, href: href(s.key) });
  }
  // Brandon 8 Dec 2026: an ARGUS row, the ARGUS score Home shows (same number, same source: the Pulse's own ARGUS figure).
  const ar = m.productScores?.argus;
  if (ar && !out.some((x) => x.product === "argus")) out.push({ product: "argus", label: "ARGUS", score: ar.score, prior: ar.prior, movementPct: null, href: href("argus") });
  for (const o of m.others || []) {
    if (!isBIProduct(o.product) || out.some((x) => x.product === o.product)) continue;
    // STELLA's score is the one Home and its own Insights show (insightsData.stellaProductScore), when the model carries it.
    const ps = o.product === "stella" ? m.productScores?.stella : undefined;
    out.push({ product: o.product, label: o.name, score: ps?.score ?? null, prior: ps?.prior ?? null, movementPct: null, href: href(o.product) });
  }
  return out;
}

// -- STELLA: the numbers its statements carry ---------------------------------
//
// STELLA's dashboards declare no metrics yet (stellaDashboards.ts: a metric
// with no producer would be a fabricated catalog entry). Its statements do
// carry monthly series, read from the books by oliver-api
// (GET /ledger/insights-detail). These are those series as the BI page's
// numbers: shown, charted and compared, never scored.

export interface ReportDataPoint { report: string; item: string; key: string; label: string; what: string }

export const REPORT_DATA_POINTS: Readonly<Partial<Record<BIProduct, readonly ReportDataPoint[]>>> = Object.freeze({
  stella: [
    { report: "stella_net_profit", item: "Income", key: "stella_income", label: "Income", what: "Money earned in the month, from your Profit & Loss." },
    { report: "stella_net_profit", item: "Expenses", key: "stella_expenses", label: "Expenses", what: "Money spent running the business in the month, from your Profit & Loss." },
    { report: "stella_net_profit", item: "Net profit", key: "stella_net_profit_amount", label: "Net profit", what: "Income less expenses: what the business made, or lost, in the month." },
    { report: "stella_cash_flow", item: "Net change in cash", key: "stella_cash_change", label: "Change in cash", what: "How much your bank accounts went up or down in the month." },
    { report: "stella_cash_flow", item: "Operating", key: "stella_cash_operating", label: "Cash from operations", what: "Cash the day-to-day work brought in, less what it paid out." },
  ],
});

/** A product's areas with its statements' series as data points (STELLA). Scores stay null; nothing is scored. */
export function withReportDataPoints(m: ProductInsightsModel): ProductInsightsModel {
  const defs = isBIProduct(m.product) ? REPORT_DATA_POINTS[m.product] : undefined;
  if (!defs?.length) return m;
  const trends = m.trends.map((area) => {
    const sections = area.dash.sections.map((s) => {
      const sec = area.sections.find((x) => x.key === s.key);
      const dps: DataPointScore[] = [];
      for (const d of defs) {
        const r = sec?.reports.find((x) => x.id === d.report);
        const it = r?.items.find((x) => x.name === d.item);
        const series = it?.series || [];
        // A number the section already scores (stellaDashboards metrics) is not listed a second time.
        if (!r || !it || real(series).length < 2 || s.dataPoints.some((x) => x.key === d.key)) continue;
        const cur = series[series.length - 1] ?? null;
        dps.push({
          key: d.key, label: d.label, format: "currency", visual: "line", what: d.what, series,
          current: cur, priorMonth: series[series.length - 2] ?? null, movementPct: null, movementScore: 0,
          levelScore: null, levelKind: null, score: 0, weight: 0, higherIsBetter: it.extra?.lowerIsBetter ? false : r.higherIsBetter,
        });
      }
      return dps.length ? { ...s, dataPoints: [...s.dataPoints, ...dps] } : s;
    });
    return { ...area, dash: { ...area.dash, sections } };
  });
  const months = m.trends.flatMap((x) => x.sections.flatMap((s) => s.reports)).find((r) => r.monthLabels?.length)?.monthLabels;
  return { ...m, trends, ...(months ? { monthLabels: months } : {}) };
}

/** What to do about a STELLA statement's warning (its Focus item). */
export const FACT_GUIDE: Readonly<Record<string, { small: string; strategy: string }>> = Object.freeze({
  stella_ar_aging: {
    small: "Send a friendly reminder today on the oldest late invoice, with a link to pay it.",
    strategy: "If invoices keep going late, ask for a deposit up front, shorten your payment terms, or turn on automatic card payments for repeat customers.",
  },
  stella_ap_aging: {
    small: "Pay or schedule the oldest bill that is past due, so no late fee or supplier hold lands on you.",
    strategy: "If bills keep slipping, set one weekly time to pay them and keep enough cash aside to cover the next month of bills.",
  },
  stella_net_profit: {
    small: "Look at the biggest expense this month and check whether it was a one-off or something you can cut.",
    strategy: "If you keep losing money month after month, review your prices against what each job really costs, and the fixed costs you carry.",
  },
  stella_cash_flow: {
    small: "Check the biggest cash payment this month and whether it can be spread out.",
    strategy: "If cash keeps falling, plan the next three months of income and bills so you see a shortfall coming.",
  },
  stella_sales_tax: {
    small: "Add the sales-tax rate you charge in Settings, Sales tax, so STELLA can tell you what to file.",
    strategy: "If you sell in more than one place, check with your accountant which rates apply and set each one up before the next filing date.",
  },
  stella_balance_sheet: {
    small: "Open the trial balance and find the entry that does not balance; it is usually one journal entry entered on one side only.",
    strategy: "If the books keep falling out of balance, have your accountant review how entries are made, and close each month once it balances.",
  },
  stella_trial_balance: {
    small: "Find the journal entry whose two sides do not match, and correct it.",
    strategy: "If the books keep falling out of balance, have your accountant review how entries are made, and close each month once it balances.",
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
    if (v.kind === "products") { const items = productScores(m, a); return items.length ? { kind: "products", id, title: v.title, items } : null; }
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
      // Visits are ENGAGED sessions since 20 Nov 2026 ("Yes, engaged only"): there is no separate "Engaged visits" step (visits x the rate would count engagement twice).
      const derived = undefined;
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
        ? { kind: "funnel", id: "sp", title: "Visit to inquiry", area, steps: [{ key: "ga_sessions", label: "Visits" }, { key: "ga_conversions", label: "Conversions" }] }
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
export function areaVisuals(area: AreaModel, metric: string | undefined, m?: ProductInsightsModel, a?: BIAddress): { visuals: VisualSpec[]; metric: string | null } {
  // ARGUS Cross-Platform Performance: its sections are the products, so it shows each product's score and each product's areas.
  if (area.key === "cross_platform" && m && a) {
    const out: VisualSpec[] = [];
    const items = productScores(m, a);
    if (items.length) out.push({ kind: "products", id: "products", title: "Score by product", items });
    for (const o of m.others || []) if (o.trends.some((x) => x.score != null)) out.push({ kind: "scores", id: `os:${o.product}`, title: `${o.name} areas`, areas: o.trends });
    return { visuals: out.slice(0, 6), metric: null };
  }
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
//
// Every link lands somewhere visible (Brandon's walk 11 Nov 2026: "when I click
// see the numbers it goes nowhere, dead link ... We need to check all the links
// to make sure they are going to the correct path"). A link never points at the
// page it is drawn on: the open tab, the open area and the open report are
// drawn as plain text, and on an area page "See the numbers" opens the
// number's trend popup instead of a link. Every link keeps the page's own
// parameters (keep: siteId, month, basis). test/insights-bi.test.mjs walks
// biLinksAt, and every href each level draws, for both rules.

export type BILinkKind = "menu" | "tab" | "kpi" | "insight" | "visual" | "area" | "report" | "row" | "crumb" | "list" | "back" | "product";

export interface BILink {
  kind: BILinkKind;
  href: string;
  label: string;
  area?: AreaModel;
  report?: DetailReport;
}

/** The product menu's Insights rows (SubNav), as links: Overview, Trends and Intelligence where the product has them. */
export function menuLinks(a: BIAddress): BILink[] {
  const k = INSIGHTS_KEYS[a.product];
  const out: BILink[] = [{ kind: "menu", href: biHref(overviewAddress(a)), label: "Overview" }];
  if (!sharesHomeKey(a.product)) out.push({ kind: "menu", href: biHref(groupAddress(a, "trends")), label: "Trends" });
  if (k.intelligence) out.push({ kind: "menu", href: biHref(groupAddress(a, "intelligence")), label: "Intelligence" });
  return out;
}

export type TabLink = BILink & { key: "overview" | AreaGroup; current: boolean };

/** The page's tabs (Overview, Trends, Intelligence), each with its address and whether it is the open page. */
export function tabLinks(m: ProductInsightsModel, a: BIAddress): TabLink[] {
  const cur = a.view === "overview" ? "overview" : a.view === "catalogue" ? "" : a.group || "trends";
  const here = biHref(a);
  const out: TabLink[] = [];
  const add = (key: "overview" | AreaGroup, label: string, to: BIAddress) => {
    const href = biHref(to);
    out.push({ kind: "tab", key, label, href, current: cur === key && href === here });
  };
  add("overview", "Overview", overviewAddress(a));
  // STELLA too since 16 Nov 2026 (its Trends is the home key with ?g=trends, biHref).
  add("trends", "Trends", groupAddress(a, "trends"));
  if (m.intelligence.length) add("intelligence", "Intelligence", groupAddress(a, "intelligence"));
  return out;
}

/** Is this area the page that is open (an area page's own address, any metric or filter)? */
export function isOpenArea(a: BIAddress, area: AreaModel): boolean {
  return a.view === "group" && !!a.area && a.area === area.key && a.group === area.group && a.product === area.product;
}

/**
 * Where an insight's "See the numbers" goes: its area with its data point on
 * the main chart. null on that area's own page: there it opens the number's
 * trend popup (a link to the same page only closed the popup).
 */
export function insightTarget(a: BIAddress, it: BIInsight): string | null {
  if (isOpenArea(a, it.area)) return null;
  return biHref(areaAddress(a, it.area, it.dp?.key));
}

/** Where an insight's "Open the full report" goes: the report its section's name promises (sectionReport), or the statement it quotes. */
export function insightReport(a: BIAddress, it: BIInsight): string | null {
  const r = it.report || (it.section ? sectionReport(it.area, it.section) : null);
  return r ? biHref(reportAddress(a, it.area, r)) : null;
}

const groupAreas = (m: ProductInsightsModel, g: AreaGroup) => (g === "intelligence" ? m.intelligence : m.trends);

/** The level-3 report list: the area's reports, or every area's (the reports key). The open report is drawn as text, not a link. */
export function reportListLinks(m: ProductInsightsModel, a: BIAddress): BILink[] {
  const here = biHref(a);
  let out: BILink[];
  if (a.view === "catalogue") {
    const open = catalogueReport(m, a);
    out = reportEntries(m).filter((e) => !(open && e.report.id === open.report.id && e.area === open.area))
      .map((e) => ({ kind: "list" as const, href: biHref(catalogueAddress(a, e.area, e.report)), label: reportName(e.report), area: e.area, report: e.report }));
  } else {
    const area = findBIArea(m, a.group, a.area);
    out = area ? area.sections.flatMap((s) => s.reports.map((r) => ({ kind: "list" as const, href: biHref(reportAddress(a, area, r)), label: reportName(r), area, report: r }))) : [];
  }
  return out.filter((l) => l.href !== here);
}

/** Every link the page shows at an address. The page draws these and the tests walk them. */
export function biLinksAt(m: ProductInsightsModel, a: BIAddress): BILink[] {
  const out: BILink[] = [...menuLinks(a), ...tabLinks(m, a).filter((t) => !t.current).map(({ kind, href, label }) => ({ kind, href, label }))];
  const level = levelOf(a);
  const here = biHref(a);
  const overview = biHref(overviewAddress(a));
  // The menu's open row is the menu's own "you are here"; every other link leaves the page.
  const leaving = (list: BILink[]) => list.filter((l) => l.href !== here || l.kind === "menu");
  if (level === 1) {
    const g: AreaGroup | null = a.view === "overview" ? null : a.group || "trends";
    const areas = g ? groupAreas(m, g) : m.trends;
    const gi = groupInsights(areas, a);
    const panel = panelInsights(areas, gi, a.sel);
    for (const it of [...panel.well, ...panel.focus]) {
      const to = insightTarget(a, it);
      if (to) out.push({ kind: "insight", href: to, label: insightHeadline(it, a), area: it.area });
      const rep = insightReport(a, it);
      if (rep) out.push({ kind: "report", href: rep, label: `${insightHeadline(it, a)}: the full report`, area: it.area });
    }
    for (const area of areas) out.push({ kind: "area", href: biHref(areaAddress(a, area)), label: area.label, area });
    if (a.product === "argus" && !g) for (const p of productScores(m, a)) out.push({ kind: "product", href: p.href, label: p.label });
    if (g) out.push({ kind: "crumb", href: overview, label: `${m.name} Insights` });
    out.push({ kind: "list", href: biHref(catalogueAddress(a)), label: "All reports" });
    return leaving(out);
  }
  if (level === 2) {
    const area = findBIArea(m, a.group, a.area);
    if (!area) return leaving(out);
    out.push({ kind: "crumb", href: overview, label: `${m.name} Insights` });
    if (!sharesHomeKey(a.product)) out.push({ kind: "crumb", href: biHref(groupAddress(a, area.group)), label: area.group === "intelligence" ? "Intelligence" : "Trends" });
    out.push({ kind: "back", href: biHref(backFromArea(a, area)), label: "Back" });
    for (const x of groupAreas(m, area.group)) if (x.key !== area.key) out.push({ kind: "area", href: biHref(areaAddress(a, x)), label: x.label, area: x });
    const gi = groupInsights([area], a);
    for (const it of [...gi[area.key].well, ...gi[area.key].focus]) {
      const rep = insightReport(a, it);
      if (rep) out.push({ kind: "report", href: rep, label: `${insightHeadline(it, a)}: the full report`, area });
    }
    // "Reports in this area": one row per section, opening the report its name promises (sectionReport; its full list is on the left at level 3).
    for (const g of areaReportGroups(area)) {
      const r = sectionReport(area, g.section)!;
      out.push({ kind: "report", href: biHref(reportAddress(a, area, r)), label: g.section.label, area, report: r });
    }
    return leaving(out);
  }
  const scoped = a.view === "group";
  const hit = scoped ? null : catalogueReport(m, a);
  const area = scoped ? findBIArea(m, a.group, a.area) : hit?.area || null;
  const report = scoped ? (area ? findReport(area, a.report) : null) : hit?.report || null;
  out.push({ kind: "crumb", href: overview, label: `${m.name} Insights` });
  out.push({ kind: "back", href: scoped && area ? biHref(areaAddress(a, area)) : overview, label: "Back" });
  if (scoped && area) {
    if (!sharesHomeKey(a.product)) out.push({ kind: "crumb", href: biHref(groupAddress(a, area.group)), label: area.group === "intelligence" ? "Intelligence" : "Trends" });
    out.push({ kind: "crumb", href: biHref(areaAddress(a, area)), label: area.label, area });
    out.push({ kind: "crumb", href: biHref(catalogueAddress(a, area, report || undefined)), label: "Show reports from every area" });
  } else if (area && report) {
    out.push({ kind: "crumb", href: biHref(reportAddress(a, area, report)), label: `Only ${area.label}`, area, report });
  }
  out.push(...reportListLinks(m, a));
  return leaving(out);
}

/** An area page's Back: the Intelligence summary, or the Trends summary (STELLA: its Overview, the same key). */
export function backFromArea(a: BIAddress, area: AreaModel): BIAddress {
  if (area.group === "intelligence") return groupAddress(a, "intelligence");
  if (sharesHomeKey(a.product) || a.sel) return overviewAddress(a);
  return groupAddress(a, "trends");
}
