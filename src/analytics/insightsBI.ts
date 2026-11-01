// insightsBI.ts — the IA Insights BI pages for ARION, SPARK and OLIVER
// (mockups MOCKUP_{SPARK,ARION,OLIVER}_INSIGHTS_BI_2026-11-01.html, approved by
// Brandon 1 Nov 2026: "approved, build it").
//
// Pure functions, no React. What it holds:
//
//   1. the addresses: Overview (the home key), Trends and Intelligence (their
//      keys; no area = the Overview landing), the old catalogue (reports key).
//      The open area, section chip, report, row, date range, compare mode and
//      dimension filters are in the address, so a link, a refresh and Back
//      land on the same view. The old addresses (?area=&tab=&report=) are the
//      same view in this scheme, so they open unchanged.
//   2. the insight lists: deriveInsights (insightGen.ts, unchanged) read as
//      Doing well (its wins), Focus on (its priority drops) and Major focus
//      (the biggest drop of the areas that drag most), never new text.
//   3. the windows: monthly series read over the chosen range, against the
//      previous period or the same period a year earlier, only when the series
//      is long enough to hold it (the data is monthly; nothing is invented).
//   4. the dimensions: the item lists the area's own reports carry (Source,
//      Stage, Service...), which the slicers, bars and slices filter by.
//   5. the links each view shows (biLinksAt), which the tests walk to prove
//      every report the old catalogue held is reachable in the new tree.
import type { DashboardScore, DataPointScore, ValueFormat } from "./scoring";
import type { DetailItem, DetailReport } from "./detail";
import { deriveInsights, rankMovers } from "./insightGen";
import { productWhy } from "./whySentence";
import { mirrorKindOf } from "./reportNotes";
import { linearForecast } from "./intelligence";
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
export type RangeMonths = 1 | 3 | 12;
export type CompareMode = "prev" | "yoy";

export const RANGES: readonly RangeMonths[] = [1, 3, 12];
export const DEFAULT_RANGE: RangeMonths = 3;
export const RANGE_LABEL: Record<RangeMonths, string> = { 1: "Latest month", 3: "Last 3 months", 12: "Last 12 months" };
export const COMPARE_LABEL: Record<CompareMode, string> = { prev: "Previous period", yoy: "Same period last year" };

export interface BIAddress {
  product: BIProduct;
  view: BIView;
  group?: AreaGroup;
  /** The open area; absent = the group's Overview landing. */
  area?: string;
  /** The open section chip (kept as ?tab=, the old section tab). */
  section?: string;
  /** The open report. */
  report?: string;
  /** The open row of the report. */
  item?: string;
  range: RangeMonths;
  compare: CompareMode;
  /** The first and second dimension filters (an item name of that dimension). */
  fa?: string;
  fb?: string;
  /** The catalogue's search. */
  q?: string;
}

function rangeOf(v: string | null): RangeMonths {
  const n = Number(v);
  return n === 1 || n === 3 || n === 12 ? n : DEFAULT_RANGE;
}

/** Read a BI address. null when the key is not one of the three products' Insights keys. */
export function parseBIAddress(serviceKey: string | null | undefined, search = ""): BIAddress | null {
  const role = insightsKeyRole(serviceKey);
  if (!role || !isBIProduct(role.product)) return null;
  const p = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const base = {
    product: role.product, range: rangeOf(p.get("range")),
    compare: (p.get("cmp") === "yoy" ? "yoy" : "prev") as CompareMode,
  };
  if (role.role === "home") return { ...base, view: "overview" };
  if (role.role === "reports") return { ...base, view: "catalogue", q: p.get("q") || undefined };
  const area = p.get("area") || undefined;
  return {
    ...base, view: "group", group: role.role, area,
    section: area ? p.get("tab") || undefined : undefined,
    report: area ? p.get("report") || undefined : undefined,
    item: area && p.get("report") ? p.get("item") || undefined : undefined,
    fa: area ? p.get("fa") || undefined : undefined,
    fb: area ? p.get("fb") || undefined : undefined,
  };
}

export function parseBIHref(href: string): BIAddress | null {
  const [path, search = ""] = href.split("?");
  if (!path.startsWith(SERVICES)) return null;
  return parseBIAddress(path.slice(SERVICES.length), search);
}

/** The address a BI view lives at. Defaults are left out, so the old addresses come out unchanged. */
export function biHref(a: BIAddress): string {
  const k = INSIGHTS_KEYS[a.product];
  const q = new URLSearchParams();
  let key = k.home;
  if (a.view === "catalogue") {
    key = k.reports;
    if (a.q) q.set("q", a.q);
  } else if (a.view === "group") {
    key = a.group === "intelligence" && k.intelligence ? k.intelligence : k.trends;
    if (a.area) {
      q.set("area", a.area);
      if (a.section) q.set("tab", a.section);
      if (a.report) q.set("report", a.report);
      if (a.report && a.item) q.set("item", a.item);
    }
  }
  if (a.range !== DEFAULT_RANGE) q.set("range", String(a.range));
  if (a.compare !== "prev") q.set("cmp", a.compare);
  if (a.view === "group" && a.area) {
    if (a.fa) q.set("fa", a.fa);
    if (a.fb) q.set("fb", a.fb);
  }
  const s = q.toString();
  return `${SERVICES}${key}${s ? `?${s}` : ""}`;
}

const base = (a: BIAddress) => ({ product: a.product, range: a.range, compare: a.compare });

export const overviewAddress = (a: BIAddress): BIAddress => ({ ...base(a), view: "overview" });
export const groupAddress = (a: BIAddress, group: AreaGroup): BIAddress => ({ ...base(a), view: "group", group });
/** An area's dashboard. Changing area clears the section and the dimension filters (each area has its own). */
export function areaAddress(a: BIAddress, area: AreaModel, section?: string): BIAddress {
  const same = a.view === "group" && a.group === area.group && a.area === area.key;
  return {
    ...base(a), view: "group", group: area.group, area: area.key, section,
    fa: same ? a.fa : undefined, fb: same ? a.fb : undefined,
  };
}
/** A report of an area, its section chip set to the report's own section; the filters come with it. */
export function reportAddress(a: BIAddress, area: AreaModel, report: DetailReport, item?: string): BIAddress {
  const section = sectionOfReport(area, report.id)?.key;
  return { ...areaAddress(a, area, section), report: report.id, item };
}

export function sectionOfReport(area: AreaModel, reportId: string): AreaSectionModel | null {
  return area.sections.find((s) => s.reports.some((r) => r.id === reportId)) || null;
}

export function findBIArea(m: ProductInsightsModel, group: AreaGroup | undefined, key: string | undefined): AreaModel | null {
  if (!key) return null;
  return (group === "intelligence" ? m.intelligence : m.trends).find((x) => x.key === key) || null;
}

// ── 2. insights: Doing well, Focus on, Major focus ───────────────────────────

export type InsightKind = "well" | "focus" | "major";

export interface BIInsight {
  id: string;
  kind: InsightKind;
  /** The finding, deriveInsights' own sentence. */
  text: string;
  /** What to do, deriveInsights' recommendation (RECS). */
  rec: string;
  severity: number;
  area: AreaModel;
  section: AreaSectionModel | null;
}

export interface AreaInsights {
  well: BIInsight[];
  /** Major items first, then by severity. */
  focus: BIInsight[];
}

/** How many areas' biggest drops are Major focus, across one group (Trends or Intelligence). */
export const MAJOR_AREAS = 3;

/** Every insight deriveInsights finds for one area (no cap: each section shows its own 1 to 3). */
export function areaInsightPairs(area: AreaModel) {
  if (area.score == null) return [];
  return deriveInsights(area.dash, { maxPriorities: 99, max: 99 });
}

/**
 * The insight lists for a group of areas. Drops are Focus on and wins are
 * Doing well; the single biggest drop of each of the MAJOR_AREAS areas whose
 * biggest drop is largest is Major focus, so the Overview names at most three
 * major items, each in a different area.
 */
export function groupInsights(areas: AreaModel[]): Record<string, AreaInsights> {
  const out: Record<string, AreaInsights> = {};
  const tops: BIInsight[] = [];
  for (const area of areas) {
    const well: BIInsight[] = [];
    const focus: BIInsight[] = [];
    for (const p of areaInsightPairs(area)) {
      const sk = p.id.split(":")[1];
      const it: BIInsight = {
        id: `${area.group}:${area.key}:${p.id}`, kind: p.priority ? "focus" : "well",
        text: p.insight, rec: p.recommendation, severity: p.severity,
        area, section: area.sections.find((s) => s.key === sk) || null,
      };
      (p.priority ? focus : well).push(it);
    }
    focus.sort((a, b) => b.severity - a.severity);
    well.sort((a, b) => b.severity - a.severity);
    if (focus[0]) tops.push(focus[0]);
    out[area.key] = { well, focus };
  }
  tops.sort((a, b) => b.severity - a.severity).slice(0, MAJOR_AREAS).forEach((t) => { t.kind = "major"; });
  return out;
}

/** Up to three of each for one area, or one of its sections. */
export function insightsFor(gi: Record<string, AreaInsights>, area: AreaModel, sectionKey?: string, cap = 3): AreaInsights {
  const all = gi[area.key] || { well: [], focus: [] };
  const inSec = (i: BIInsight) => !sectionKey || i.section?.key === sectionKey;
  return { well: all.well.filter(inSec).slice(0, cap), focus: all.focus.filter(inSec).slice(0, cap) };
}

/** The Overview landing's two columns: each area's best win, and every Major focus item. */
export function landingInsights(areas: AreaModel[], gi: Record<string, AreaInsights>, cap = 3): AreaInsights {
  const wins = areas.map((a) => gi[a.key]?.well[0]).filter((x): x is BIInsight => !!x).sort((a, b) => b.severity - a.severity).slice(0, cap);
  const majors = areas.flatMap((a) => (gi[a.key]?.focus || []).filter((f) => f.kind === "major")).sort((a, b) => b.severity - a.severity).slice(0, cap);
  return { well: wins, focus: majors };
}

export type AreaStatus = "major" | "focus" | "well" | "none";
export const STATUS_WORD: Record<AreaStatus, string> = { major: "Major focus", focus: "Needs attention", well: "Doing well", none: "No score yet" };

/** The mockup's rule: any Major item = major; more to fix than to keep = focus; else doing well. No score = none. */
export function areaStatus(area: AreaModel, gi: Record<string, AreaInsights>): AreaStatus {
  if (area.score == null) return "none";
  const it = gi[area.key] || { well: [], focus: [] };
  if (it.focus.some((f) => f.kind === "major")) return "major";
  if (it.focus.length > it.well.length) return "focus";
  return "well";
}

const NEED_RANK: Record<AreaStatus, number> = { major: 0, focus: 1, well: 2, none: 3 };

/** "Every area, what needs you first": Major, then Needs attention, then Doing well, lowest score first within each. */
export function orderByNeed(areas: AreaModel[], gi: Record<string, AreaInsights>): AreaModel[] {
  return areas.slice().sort((a, b) =>
    NEED_RANK[areaStatus(a, gi)] - NEED_RANK[areaStatus(b, gi)] || (a.score ?? 101) - (b.score ?? 101));
}

// ── 3. windows over monthly series ───────────────────────────────────────────

/** Formats read as an average across items (the same set as insightsParts.AVG_FORMATS). */
export const AVERAGED_FORMATS = new Set<string>(["percent", "position", "rating", "score"]);

const real = (s: Array<number | null>) => s.filter((v): v is number => v != null && isFinite(v));
const mean = (s: Array<number | null>) => { const r = real(s); return r.length ? r.reduce((x, y) => x + y, 0) / r.length : null; };

/** Can the series hold the compare window? Previous needs 2x the range; last year needs 12 months more. */
export function compareFits(len: number, range: RangeMonths, compare: CompareMode): boolean {
  return compare === "prev" ? len >= range * 2 : len >= range + 12;
}

export interface WindowRead {
  /** The monthly average across the range (the month itself for one month). */
  cur: number | null;
  prev: number | null;
  /** Raw change of the value, %, null with nothing to compare. */
  changePct: number | null;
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
  return { cur, prev, changePct, curSeries, prevSeries };
}

/** An item's history: the forecast reports append three projected months (intelligenceMirror.projectItems). */
export function itemHistory(report: DetailReport, it: DetailItem): Array<number | null> {
  const s = it.series || [];
  if (mirrorKindOf(report.id) === "forecast" && typeof it.extra?.projected === "number" && s.length > 3) return s.slice(0, -3);
  return s;
}

/** An item's projected months, if its report is a forecast. */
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

// ── 4. dimensions, tiles, rows ───────────────────────────────────────────────

export interface Dimension {
  /** Which address field holds its filter. */
  param: "fa" | "fb";
  /** The reports' item label: Source, Stage, Service, Channel... */
  label: string;
  /** Every trend report in the area keyed by this label. */
  reports: DetailReport[];
  /** The one the bar or slice chart draws. */
  primary: DetailReport;
  /** Every item name under it, across those reports. */
  values: string[];
}

/** The area's two slicers: the first two item labels its trend reports carry, in section order. None when the data has none. */
export function areaDimensions(area: AreaModel): Dimension[] {
  const order: string[] = [];
  const byLabel = new Map<string, DetailReport[]>();
  for (const s of area.sections) for (const r of s.reports) {
    if (!isTrendReport(r)) continue;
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

export interface KpiTile {
  key: string;
  label: string;
  section: AreaSectionModel;
  format: ValueFormat;
  value: number | null;
  changePct: number | null;
  /** Is the change good news (direction-aware)? */
  good: boolean | null;
  /** What the change is against, in words. */
  against: string;
  /** The engine's line on what it measures / what the model says. */
  what?: string;
  unmeasured?: string;
}

const MODEL_AGAINST: Record<string, string> = { forecast: "in 3 months", anomaly: "vs its normal range", opportunity: "vs its 3-month average" };

/** The KPI tiles: every data point of the area (or of one section), read over the window. */
export function areaTiles(area: AreaModel, sectionKey: string | undefined, a: BIAddress): KpiTile[] {
  const out: KpiTile[] = [];
  for (const s of area.sections) {
    if (sectionKey && s.key !== sectionKey) continue;
    const sec = area.dash.sections.find((x) => x.key === s.key);
    for (const dp of sec?.dataPoints || []) {
      const t = tileFor(area, s, dp, a);
      if (t) out.push(t);
    }
  }
  return out;
}

function tileFor(area: AreaModel, s: AreaSectionModel, dp: DataPointScore, a: BIAddress): KpiTile | null {
  const key = `${s.key}:${dp.key}`;
  if (dp.unmeasured) return { key, label: dp.label, section: s, format: dp.format, value: null, changePct: null, good: null, against: "", unmeasured: dp.unmeasured.reason };
  if (area.group === "intelligence") {
    const kind = mirrorKindOf(s.key) || "forecast";
    const ch = dp.movementPct;
    return {
      key, label: dp.label, section: s, format: dp.format, value: dp.current, changePct: ch,
      good: ch == null ? null : dp.higherIsBetter ? ch >= 0 : ch <= 0, against: MODEL_AGAINST[kind], what: dp.what,
    };
  }
  const w = windowRead(dp.series, a.range, a.compare);
  return {
    key, label: dp.label, section: s, format: dp.format, value: w.cur, changePct: w.changePct,
    good: w.changePct == null ? null : dp.higherIsBetter ? w.changePct >= 0 : w.changePct <= 0,
    against: `vs ${COMPARE_LABEL[a.compare].toLowerCase()}`, what: dp.what,
  };
}

/** The data point the area's trend chart draws: the first measured one (of the section, if one is open). */
export function leadDataPoint(area: AreaModel, sectionKey?: string): DataPointScore | null {
  for (const s of area.dash.sections) {
    if (sectionKey && s.key !== sectionKey) continue;
    const dp = s.dataPoints.find((d) => !d.unmeasured && real(d.series).length >= 2);
    if (dp) return dp;
  }
  return null;
}

/** An Intelligence chart's projection: the existing linear forecast, three months, with its likely range. */
export function projectionOf(series: Array<number | null>) {
  return linearForecast(series, 3);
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
  /** Good news? (direction-aware, the line's own direction first). */
  good: boolean | null;
}

/** Every row of a report over the window, filtered. Feed reports (no series) return their items with no numbers. */
export function reportRows(report: DetailReport, a: BIAddress, filters: ActiveFilter[] = []): ReportRow[] {
  const rows = report.items.filter((it) => rowPasses(report, it.name, filters)).map((it) => {
    const history = itemHistory(report, it);
    const w = real(history).length ? windowRead(history, a.range, a.compare) : null;
    const hib = it.extra?.lowerIsBetter ? false : report.higherIsBetter;
    const ch = w?.changePct ?? null;
    return { item: it, name: it.name, cur: w?.cur ?? null, prev: w?.prev ?? null, changePct: ch, share: null as number | null, history, good: ch == null ? null : hib ? ch >= 0 : ch <= 0 };
  });
  if (!AVERAGED_FORMATS.has(report.format)) {
    const total = rows.reduce((s, r) => s + (r.cur != null && r.cur > 0 ? r.cur : 0), 0);
    if (total > 0) for (const r of rows) r.share = r.cur != null ? (r.cur / total) * 100 : null;
  }
  return rows;
}

/** The report's headline: its total (or average for rate-like formats); null when adding the items up means nothing. */
export function reportTotal(report: DetailReport, rows: ReportRow[], noTotal?: boolean): { label: "Total" | "Average"; value: number } | null {
  const vals = rows.map((r) => r.cur).filter((v): v is number => v != null);
  if (!vals.length || noTotal) return null;
  if (AVERAGED_FORMATS.has(report.format)) return { label: "Average", value: vals.reduce((s, v) => s + v, 0) / vals.length };
  return { label: "Total", value: vals.reduce((s, v) => s + v, 0) };
}

/** "What changed most": the rows with the largest change, either way. */
export function biggestChanges(rows: ReportRow[], n = 5): ReportRow[] {
  return rows.filter((r) => r.changePct != null).sort((x, y) => Math.abs(y.changePct!) - Math.abs(x.changePct!)).slice(0, n);
}

/** The reports of an area grouped by section (one section when a chip is open). */
export function areaReportGroups(area: AreaModel, sectionKey?: string): Array<{ section: AreaSectionModel; reports: DetailReport[] }> {
  return area.sections.filter((s) => (!sectionKey || s.key === sectionKey) && s.reports.length).map((section) => ({ section, reports: section.reports }));
}

// ── the Overview's sentences ─────────────────────────────────────────────────

/** The one sentence on what moved a set of areas' rolled-up score (whySentence.productWhy over insightGen.rankMovers). */
export function groupWhy(areas: AreaModel[], score: number | null, prior: number | null): string | null {
  if (score == null || prior == null) return null;
  return productWhy(score - prior, rankMovers(areas.map((a) => a.dash as DashboardScore)))?.text ?? null;
}

// ── where the records behind a row live ──────────────────────────────────────

/**
 * The detail payloads carry each row's numbers, not the records behind them,
 * so a row's detail links to the product page that lists them. The pages take
 * no filter in their address yet, so the link opens the whole list.
 */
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

// ── 5. the links each view shows ─────────────────────────────────────────────

export type BILinkKind = "menu" | "side" | "card" | "chip" | "insight" | "tile" | "report" | "row" | "crumb";

export interface BILink {
  kind: BILinkKind;
  href: string;
  label: string;
  area?: AreaModel;
  section?: AreaSectionModel;
  report?: DetailReport;
}

/** Where an insight's "See the report" goes: its section's one report, else the area with that section's chip open. */
export function insightTarget(a: BIAddress, it: BIInsight): { href: string; label: string } {
  const reports = it.section?.reports || [];
  if (reports.length === 1) return { href: biHref(reportAddress(a, it.area, reports[0])), label: "See the report" };
  return { href: biHref(areaAddress(a, it.area, it.section?.key)), label: reports.length ? "See the reports" : "See the section" };
}

/** Where a KPI tile goes: the same rule, by the tile's section. */
export function tileTarget(a: BIAddress, area: AreaModel, section: AreaSectionModel): string {
  if (section.reports.length === 1) return biHref(reportAddress(a, area, section.reports[0]));
  return biHref(areaAddress(a, area, section.key));
}

const groupAreas = (m: ProductInsightsModel, g: AreaGroup) => (g === "intelligence" ? m.intelligence : m.trends);

/** The product menu's three Insights rows (SubNav), as links. */
export function menuLinks(a: BIAddress): BILink[] {
  return [
    { kind: "menu", href: biHref(overviewAddress(a)), label: "Overview" },
    { kind: "menu", href: biHref(groupAddress(a, "trends")), label: "Trends" },
    { kind: "menu", href: biHref(groupAddress(a, "intelligence")), label: "Intelligence" },
  ];
}

/** Every link the page shows at an address. The page draws these and the tests walk them. */
export function biLinksAt(m: ProductInsightsModel, a: BIAddress): BILink[] {
  const out: BILink[] = [...menuLinks(a)];
  if (a.view === "overview") {
    for (const area of [...m.trends, ...m.intelligence]) out.push({ kind: "card", href: biHref(areaAddress(a, area)), label: area.label, area });
    return out;
  }
  if (a.view === "catalogue") {
    for (const e of reportEntries(m)) out.push({ kind: "row", href: biHref(reportAddress(a, e.area, e.report)), label: e.report.label, area: e.area, report: e.report });
    return out;
  }
  const g = a.group || "trends";
  const areas = groupAreas(m, g);
  const gi = groupInsights(areas);
  out.push({ kind: "side", href: biHref(groupAddress(a, g)), label: "Overview" });
  for (const area of areas) out.push({ kind: "side", href: biHref(areaAddress(a, area)), label: area.label, area });
  const area = findBIArea(m, g, a.area);
  if (!area) {
    const lead = landingInsights(areas, gi);
    for (const it of [...lead.well, ...lead.focus]) out.push({ kind: "insight", ...insightTarget(a, it), area: it.area });
    for (const x of orderByNeed(areas, gi)) out.push({ kind: "card", href: biHref(areaAddress(a, x)), label: x.label, area: x });
    return out;
  }
  const report = a.report ? area.sections.flatMap((s) => s.reports).find((r) => r.id === a.report) : undefined;
  if (report) {
    out.push({ kind: "crumb", href: biHref(areaAddress(a, area, a.section)), label: area.label, area });
    for (const r of reportRows(report, a, activeFilters(areaDimensions(area), a))) {
      out.push({ kind: "row", href: biHref(reportAddress(a, area, report, r.name)), label: r.name, area, report });
    }
    return out;
  }
  const sec = area.sections.find((s) => s.key === a.section);
  out.push({ kind: "chip", href: biHref(areaAddress(a, area)), label: "All sections", area });
  for (const s of area.sections) out.push({ kind: "chip", href: biHref(areaAddress(a, area, s.key)), label: s.label, area, section: s });
  const ins = insightsFor(gi, area, sec?.key);
  for (const it of [...ins.well, ...ins.focus]) out.push({ kind: "insight", ...insightTarget(a, it), area });
  for (const t of areaTiles(area, sec?.key, a)) out.push({ kind: "tile", href: tileTarget(a, area, t.section), label: t.label, area, section: t.section });
  for (const grp of areaReportGroups(area, sec?.key)) for (const r of grp.reports) {
    out.push({ kind: "report", href: biHref(reportAddress(a, area, r)), label: r.label, area, section: grp.section, report: r });
  }
  return out;
}
