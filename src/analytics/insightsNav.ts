// insightsNav.ts — the IA Insights pages' addresses, areas and links, in ONE place
// (SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23, the prototype
// PROTOTYPE_INSIGHTS_BI_2026-10-09.html Brandon approved on 10 Oct; decisions of
// 23 Oct 2026).
//
// What it holds, and nothing else in the Portal restates:
//
//   1. INSIGHTS_KEYS — each product's Insights addresses. They are the catalog
//      keys the old Health / Trends / Intelligence / Reports pages had, so every
//      plan sees exactly what it did: an Intelligence area sits on the
//      Intelligence key (Pro) and the page wall locks it there.
//        home          <product> Insights: the score strip, then the area cards
//        trends        ?area=<area>[&tab=<section>[&report=<report id>]]
//        intelligence  the same, for the modelled areas
//        reports       the catalogue of every report, ?q=<search>
//      The open tab is part of the address, so a shared link, a refresh and the
//      Back button land on the same tab.
//
//   2. buildAreas — one area per scored dashboard (the engine's DashboardScore,
//      untouched), each with its sections, the reports filed under each, the
//      top priorities (insightGen.deriveInsights) and the review email's one
//      sentence on what moved it (whySentence.productWhy).
//
//   3. linksAt — every link a page shows at an address. The pages render these
//      lists and nothing else, and test/insights-three-clicks.test.mjs walks
//      them from the home to prove every report is 3 clicks or fewer away
//      (area, section tab, report tab) and 2 through the section cards.
//
//   4. insightsRedirect — the old addresses: Trends / Intelligence without an
//      area open the home (their area cards are the home's); the ARGUS aliases
//      open the ARGUS Intelligence key; SPARK's Attribution opens its tab.
import type { DashboardScore, SectionScore } from "./scoring";
import type { DashboardDef } from "./catalog";
import type { DetailPayload, DetailReport } from "./detail";
import { deriveInsights, rankMovers, type InsightPair } from "./insightGen";
import { productWhy } from "./whySentence";

export type InsightsProduct = "arion" | "spark" | "oliver" | "stella" | "argus";
export type AreaGroup = "trends" | "intelligence";

export interface ProductInsightsKeys {
  name: string;
  home: string;
  trends: string;
  /** null: the product has no modelled areas (STELLA). */
  intelligence: string | null;
  reports: string;
}

export const INSIGHTS_KEYS: Readonly<Record<InsightsProduct, ProductInsightsKeys>> = Object.freeze({
  arion: { name: "ARION", home: "arion_ia_insights_health", trends: "arion_ia_insights_trends", intelligence: "arion_ia_insights_intelligence", reports: "arion_ia_insights_reports" },
  spark: { name: "SPARK", home: "spark_ia_insights_health", trends: "spark_ia_insights_trends", intelligence: "spark_ia_insights_intelligence", reports: "spark_ia_insights_reports" },
  oliver: { name: "OLIVER", home: "oliver_ia_insights_health", trends: "oliver_ia_insights_trends", intelligence: "oliver_ia_insights_intelligence", reports: "oliver_ia_insights_reports" },
  // STELLA has no Health key: its Insights home is the Trends key, and its
  // Reports are the financial statements page (month, basis, export, print).
  stella: { name: "STELLA", home: "stella_ia_insights_trends", trends: "stella_ia_insights_trends", intelligence: "stella_ia_insights_intelligence", reports: "stella_ledger_reports" },
  // ARGUS: Health is the home (Business Pulse first, every product's areas),
  // Cross-Platform is its Intelligence key, and argus_ia_insights (the old
  // six-card page) is its Reports catalogue.
  argus: { name: "ARGUS", home: "argus_health", trends: "argus_trends", intelligence: "argus_cross_platform", reports: "argus_ia_insights" },
});

export const INSIGHTS_PRODUCTS: readonly InsightsProduct[] = ["arion", "spark", "oliver", "stella", "argus"];

const SERVICES = "/app/services/";

// ── addresses ────────────────────────────────────────────────────────────────

export interface InsightsAddress {
  product: InsightsProduct;
  view: "home" | "area" | "reports";
  group?: AreaGroup;
  area?: string;
  /** The open section tab; absent = the area's Summary. */
  tab?: string;
  /** The open report tab inside the section; absent = the section's Summary. */
  report?: string;
  /** The catalogue's search. */
  q?: string;
  /** Kept as they are (STELLA's month and basis). */
  keep?: Record<string, string>;
}

/** Which product and which of its Insights addresses a service key is. */
export function insightsKeyRole(serviceKey: string | null | undefined): { product: InsightsProduct; role: "home" | AreaGroup | "reports" } | null {
  if (!serviceKey) return null;
  for (const product of INSIGHTS_PRODUCTS) {
    const k = INSIGHTS_KEYS[product];
    if (serviceKey === k.home) return { product, role: "home" };
    if (serviceKey === k.reports) return { product, role: "reports" };
    if (serviceKey === k.trends) return { product, role: "trends" };
    if (k.intelligence && serviceKey === k.intelligence) return { product, role: "intelligence" };
  }
  return null;
}

/** Query values STELLA's area pages carry through every link. */
export const KEPT_PARAMS = ["month", "basis"] as const;

function keptFrom(params: URLSearchParams): Record<string, string> | undefined {
  const keep: Record<string, string> = {};
  for (const k of KEPT_PARAMS) { const v = params.get(k); if (v) keep[k] = v; }
  return Object.keys(keep).length ? keep : undefined;
}

/** The address an Insights view lives at. */
export function insightsHref(a: InsightsAddress): string {
  const k = INSIGHTS_KEYS[a.product];
  const q = new URLSearchParams();
  let key = k.home;
  if (a.view === "reports") {
    key = k.reports;
    if (a.q) q.set("q", a.q);
  } else if (a.view === "area" && a.area) {
    key = a.group === "intelligence" && k.intelligence ? k.intelligence : k.trends;
    q.set("area", a.area);
    if (a.tab) q.set("tab", a.tab);
    if (a.tab && a.report) q.set("report", a.report);
  }
  for (const [kk, v] of Object.entries(a.keep || {})) q.set(kk, v);
  const s = q.toString();
  return `${SERVICES}${key}${s ? `?${s}` : ""}`;
}

/** Read an address back. null when the key is not an Insights address. */
export function parseInsightsAddress(serviceKey: string | null | undefined, search = ""): InsightsAddress | null {
  const role = insightsKeyRole(serviceKey);
  if (!role) return null;
  const p = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const keep = keptFrom(p);
  if (role.role === "reports") return { product: role.product, view: "reports", q: p.get("q") || undefined, keep };
  const area = p.get("area");
  if (!area) return { product: role.product, view: "home", keep };
  const group: AreaGroup = role.role === "intelligence" ? "intelligence" : "trends";
  return {
    product: role.product, view: "area", group, area,
    tab: p.get("tab") || undefined,
    report: p.get("tab") ? (p.get("report") || undefined) : undefined,
    keep,
  };
}

/** Parse a full href produced by insightsHref. */
export function parseInsightsHref(href: string): InsightsAddress | null {
  const [path, search = ""] = href.split("?");
  if (!path.startsWith(SERVICES)) return null;
  return parseInsightsAddress(path.slice(SERVICES.length), search);
}

/**
 * The old addresses (before 23 Oct 2026) → where they live now, keeping their
 * own query. null = the address is current (or not an Insights address).
 */
export function insightsRedirect(serviceKey: string | null | undefined, search = ""): string | null {
  if (!serviceKey) return null;
  const qs = search && search !== "?" ? (search.startsWith("?") ? search : `?${search}`) : "";
  // ARGUS's two old Intelligence keys were aliases of Cross-Platform.
  if (serviceKey === "argus_cross_channel" || serviceKey === "argus_intelligence") return `${SERVICES}argus_cross_platform${qs}`;
  // SPARK's Attribution page moved into the reports system (Sept-A F5).
  if (serviceKey === "spark_attribution") return insightsHref({ product: "spark", view: "area", group: "trends", area: "lead_pipeline", tab: "attribution" });
  // Every product's Insights is on the BI pages (ARION, SPARK and OLIVER since
  // 1 Nov 2026; STELLA and ARGUS since 11 Nov 2026): Trends and Intelligence
  // with no area open are their own summary pages (analytics/insightsBI), so
  // every current Insights address stays where it is.
  return null;
}

// ── areas ────────────────────────────────────────────────────────────────────

export interface AreaSectionModel {
  key: string;
  label: string;
  score: number | null;
  movementPct: number | null;
  /** "3 of 4 measured" (· "not connected" when nothing is). */
  measured: string;
  reports: DetailReport[];
  /** The engine's section (data points, weights); null for an unscored product. */
  section: SectionScore | null;
}

export interface AreaModel {
  product: InsightsProduct;
  group: AreaGroup;
  key: string;
  label: string;
  question: string;
  score: number | null;
  prior: number | null;
  movementPct: number | null;
  /** The review email's sentence on what moved the score; null with nothing to compare. */
  why: string | null;
  sections: AreaSectionModel[];
  /** Top priorities first, then the also-worth-knowing lines. */
  insights: InsightPair[];
  dash: DashboardScore;
}

/** A report shows where it has something to say: rows, or a sentence the server stated. */
export function reportHasData(r: DetailReport | undefined): r is DetailReport {
  return !!r && ((r.items?.length ?? 0) > 0 || (r.facts?.length ?? 0) > 0);
}

/** A product with no scores yet (STELLA): its dashboards as areas with no score. */
export function unscoredDashboards(defs: DashboardDef[]): DashboardScore[] {
  return defs.map((d) => {
    const dash: DashboardScore = {
      key: d.key, label: d.label, score: null, priorScore: null, movementPct: null, coverage: 0,
      sections: d.sections.map((s) => ({ key: s.key, label: s.label, score: null, priorScore: null, movementPct: null, coverage: 0, dataPoints: [], weight: s.weight })),
    };
    (dash as any).question = d.question;
    return dash;
  });
}

export function buildAreas(
  product: InsightsProduct,
  group: AreaGroup,
  dashboards: DashboardScore[],
  detail: DetailPayload | undefined,
  /** Last month's version of these dashboards, for a change the score itself does not carry (the Intelligence mirror). */
  priors: DashboardScore[] = [],
  opts: { scored?: boolean } = {},
): AreaModel[] {
  const scored = opts.scored !== false;
  const all = Object.values(detail || {}).filter(reportHasData);
  return dashboards.map((d) => {
    const prior = d.priorScore ?? priors.find((p) => p.key === d.key)?.score ?? null;
    const delta = d.score != null && prior != null ? d.score - prior : null;
    const sections: AreaSectionModel[] = d.sections.map((s) => {
      const measuredN = s.dataPoints.filter((dp) => !dp.unmeasured).length;
      // A statement section (STELLA's aging, tax, ledger): it declares no metric, so there is nothing to measure or
      // connect; it holds its reports and what they say (7 Dec 2026: STELLA is scored where its statements carry a series).
      const statementOnly = scored && s.dataPoints.length === 0;
      return {
        key: s.key, label: s.label, score: s.score, movementPct: s.movementPct,
        measured: !scored || statementOnly ? "" : `${measuredN} of ${s.dataPoints.length} measured${s.score == null ? " · not connected" : ""}`,
        reports: all.filter((r) => r.section === `${d.key}.${s.key}`).sort((a, b) => a.label.localeCompare(b.label)),
        section: scored && !statementOnly ? s : null,
      };
    });
    return {
      product, group, key: d.key, label: d.label, question: String((d as any).question || ""),
      score: d.score, prior, movementPct: d.movementPct,
      why: scored ? productWhy(delta, rankMovers([d]))?.text ?? null : null,
      sections,
      insights: scored ? deriveInsights(d) : [],
      dash: d,
    };
  });
}

/** The section key an insight line names (deriveInsights ids are "drop:<section>:<dp>"). */
export function insightSection(i: InsightPair): string | null {
  const parts = i.id.split(":");
  return parts.length >= 3 ? parts[1] : null;
}

/** Reports in the payload that no area section holds (their section is unknown to the catalog). */
export function orphanReports(areas: AreaModel[], ...details: Array<DetailPayload | undefined>): DetailReport[] {
  const held = new Set(areas.flatMap((a) => a.sections.flatMap((s) => s.reports.map((r) => r.id))));
  const seen = new Set<string>();
  const out: DetailReport[] = [];
  for (const d of details) for (const r of Object.values(d || {})) {
    if (!reportHasData(r) || held.has(r.id) || seen.has(r.id)) continue;
    seen.add(r.id);
    out.push(r);
  }
  return out;
}

// ── one product's Insights ───────────────────────────────────────────────────

export interface ProductInsightsModel {
  product: InsightsProduct;
  name: string;
  trends: AreaModel[];
  intelligence: AreaModel[];
  /** Kept on every link (STELLA's month and basis). */
  keep?: Record<string, string>;
  /** ARGUS: every other product's areas, shown on the ARGUS home. */
  others?: ProductInsightsModel[];
  /**
   * ARGUS: each product's Score (half Trends, half Intelligence) and last month's, read by the same
   * roll-up Home's score cards read (healthSummary.demoBusinessPulse). Score by product draws these
   * (PBP-26, 29 Nov 2026: it drew the Trends roll-up, SPARK 69 / OLIVER 60 beside Home's 62 / 66). `argus` is the ARGUS score Home shows
   * (the pulse's own `argus` figure), so Score by product has an ARGUS row (Brandon 8 Dec 2026).
   */
  productScores?: Partial<Record<"arion" | "spark" | "oliver" | "argus" | "stella", { score: number | null; prior: number | null }>>;
  /** The month each series point belongs to, when the server read a picked window (STELLA's month picker). */
  monthLabels?: string[];
}

export function allAreas(m: ProductInsightsModel): AreaModel[] {
  return [...m.trends, ...m.intelligence];
}

export function findArea(m: ProductInsightsModel, group: AreaGroup | undefined, key: string | undefined): AreaModel | null {
  if (!key) return null;
  const list = group === "intelligence" ? m.intelligence : m.trends;
  return list.find((a) => a.key === key) || null;
}

export interface ReportEntry {
  report: DetailReport;
  area: AreaModel;
  section: AreaSectionModel;
  href: string;
}

/** Every report the product's areas hold, with the address of its tab. */
export function reportEntries(m: ProductInsightsModel): ReportEntry[] {
  const out: ReportEntry[] = [];
  for (const area of allAreas(m)) for (const section of area.sections) for (const report of section.reports) {
    out.push({ report, area, section, href: areaHref(m, area, section.key, report.id) });
  }
  return out;
}

export function areaHref(m: ProductInsightsModel, area: AreaModel, tab?: string, report?: string): string {
  return insightsHref({ product: area.product, view: "area", group: area.group, area: area.key, tab, report, keep: area.product === m.product ? m.keep : undefined });
}

export const homeHref = (m: ProductInsightsModel) => insightsHref({ product: m.product, view: "home", keep: m.keep });
export const reportsHref = (m: ProductInsightsModel, q?: string) => insightsHref({ product: m.product, view: "reports", q, keep: m.keep });

// ── the links each view shows ────────────────────────────────────────────────

export type LinkKind = "side" | "card" | "tab" | "subtab" | "section-card" | "chip" | "priority" | "report-card" | "row";

export interface InsightsLink {
  kind: LinkKind;
  href: string;
  label: string;
  /** Which area / section / report the link opens, for the page to render its parts. */
  area?: AreaModel;
  section?: AreaSectionModel;
  report?: DetailReport;
}

/** The side list (a row of buttons on a phone): the home, every area, the catalogue. */
export function sideLinks(m: ProductInsightsModel): InsightsLink[] {
  return [
    { kind: "side", href: homeHref(m), label: `${m.name} Insights` },
    ...allAreas(m).map((area) => ({ kind: "side" as const, href: areaHref(m, area), label: area.label, area })),
    { kind: "side", href: reportsHref(m), label: "All reports" },
  ];
}

/** The home's area cards; on ARGUS, every product's areas too. */
export function homeCards(m: ProductInsightsModel): InsightsLink[] {
  const cards = (x: ProductInsightsModel) => allAreas(x).map((area) => ({ kind: "card" as const, href: areaHref(m, area), label: area.label, area }));
  return [...(m.others || []).flatMap(cards), ...cards(m)];
}

/** The area's tab row: Summary, then one tab per section. */
export function areaTabs(m: ProductInsightsModel, area: AreaModel): InsightsLink[] {
  return [
    { kind: "tab", href: areaHref(m, area), label: "Summary", area },
    ...area.sections.map((section) => ({ kind: "tab" as const, href: areaHref(m, area, section.key), label: section.label, area, section })),
  ];
}

/** An open section's second row: its Summary, then one tab per report. */
export function sectionTabs(m: ProductInsightsModel, area: AreaModel, section: AreaSectionModel): InsightsLink[] {
  return [
    { kind: "subtab", href: areaHref(m, area, section.key), label: "Summary", area, section },
    ...section.reports.map((report) => ({ kind: "subtab" as const, href: areaHref(m, area, section.key, report.id), label: shortReportName(report.label), area, section, report })),
  ];
}

/** "Backlink Quality - Who Links to You..." → "Backlink Quality" for a tab. */
export function shortReportName(label: string): string {
  return label.split(/ — | - /)[0];
}

/** The area Summary: section cards, each with a chip per report (2 clicks from the home), and the priority lines. */
export function summaryLinks(m: ProductInsightsModel, area: AreaModel): InsightsLink[] {
  const out: InsightsLink[] = [];
  for (const section of area.sections) {
    out.push({ kind: "section-card", href: areaHref(m, area, section.key), label: section.label, area, section });
    for (const report of section.reports) out.push({ kind: "chip", href: areaHref(m, area, section.key, report.id), label: shortReportName(report.label), area, section, report });
  }
  for (const i of area.insights) {
    const sk = insightSection(i);
    const section = area.sections.find((s) => s.key === sk);
    if (section) out.push({ kind: "priority", href: areaHref(m, area, section.key), label: section.label, area, section });
  }
  return out;
}

/** A section Summary: one card per report. */
export function sectionCardLinks(m: ProductInsightsModel, area: AreaModel, section: AreaSectionModel): InsightsLink[] {
  return section.reports.map((report) => ({ kind: "report-card" as const, href: areaHref(m, area, section.key, report.id), label: report.label, area, section, report }));
}

/** Does a catalogue row match the search? Name, question, area or section. */
export function matchesSearch(e: ReportEntry, q: string | undefined, answers: Record<string, string> = {}): boolean {
  const words = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [e.report.label, answers[e.report.id] || "", e.area.label, e.section.label, e.report.itemLabel || ""].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** Every link the page shows at an address. The pages render these, and the 3-click test walks them. */
export function linksAt(m: ProductInsightsModel, a: InsightsAddress, answers: Record<string, string> = {}): InsightsLink[] {
  const side = sideLinks(m);
  if (a.view === "home") return [...side, ...homeCards(m)];
  if (a.view === "reports") {
    return [...side, ...reportEntries(m).filter((e) => matchesSearch(e, a.q, answers)).map((e) => ({ kind: "row" as const, href: e.href, label: e.report.label, area: e.area, section: e.section, report: e.report }))];
  }
  const area = findArea(m, a.group, a.area);
  if (!area) return side;
  const out = [...side, ...areaTabs(m, area)];
  const section = area.sections.find((s) => s.key === a.tab);
  if (!section) return [...out, ...summaryLinks(m, area)];
  out.push(...sectionTabs(m, area, section));
  if (!a.report) out.push(...sectionCardLinks(m, area, section));
  return out;
}
