// InsightsPage — one product's IA Insights: the home, each area, the catalogue
// (SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23; the clickable prototype
// PROTOTYPE_INSIGHTS_BI_2026-10-09.html, Brandon's terms of 10 Oct: the Portal
// menu stays as it is, only the click-throughs change, on every product).
//
//   Home      the score strip (Business Pulse first), then the area cards: score,
//             change, the one sentence on what moved it.
//   Area      opens on its Summary (the sentence, the section scores with a
//             button per report, the top priorities). Sections and reports are
//             tabs; the area header and the tab row stay pinned; no "back to".
//   Reports   the catalogue: every report, searchable, each row opens its tab.
//
// Every link drawn here comes from analytics/insightsNav (sideLinks, homeCards,
// areaTabs, sectionTabs, summaryLinks, sectionCardLinks, reportEntries), the
// lists test/insights-three-clicks.test.mjs walks.
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, Lock, Search } from "lucide-react";
import { DeepReportView } from "./DeepReportView";
import { deriveDeepReport } from "../../analytics/deepReport";
import { deepConfigFor } from "../../analytics/deepConfigs";
import { pluralize, itemMom, type DetailReport } from "../../analytics/detail";
import type { ValueFormat } from "../../analytics/scoring";
import {
  INSIGHTS_KEYS, allAreas, areaHref, areaTabs, findArea, homeCards, homeHref, insightSection,
  matchesSearch, reportEntries, reportsHref, sectionCardLinks, sectionTabs, sideLinks, summaryLinks,
  type AreaModel, type AreaSectionModel, type InsightsAddress, type InsightsLink, type ProductInsightsModel,
} from "../../analytics/insightsNav";
import type { ScoreTile } from "../../analytics/insightsData";
import {
  AVG_FORMATS, DataPointDetail, InsightRow, MiniReportChart, MoMBadge, ScoreRing, aggregateReportSeries,
  band, formatValue, moverText, scoreReport, sectionStory,
} from "./insightsParts";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext, planWallLocks, requirementLabel } from "../navVisibility";
import { brandColor } from "../../config/brand";

const ORANGE = brandColor("#EF6C33");
const SKY = "#2D9CDB";

/** Is the product's Intelligence key outside this plan? (The page itself walls it too.) */
export function useIntelligenceLock(product: ProductInsightsModel["product"]): { locked: boolean; needs: string } {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const key = INSIGHTS_KEYS[product].intelligence;
  if (!key) return { locked: false, needs: "" };
  const ctx = featureContext(payload);
  return { locked: planWallLocks(key, ctx, false), needs: requirementLabel(key, ctx) };
}

// ── the frame: side list (desktop) / row of buttons (phone) ─────────────────

function isCurrent(link: InsightsLink, a: InsightsAddress, m: ProductInsightsModel): boolean {
  if (!link.area) {
    if (a.view === "reports") return link.href === reportsHref(m);
    return a.view === "home" && link.href === homeHref(m);
  }
  return a.view === "area" && link.area.key === a.area && link.area.group === a.group;
}

function SideScore({ area }: { area: AreaModel }) {
  if (area.score == null) return null;
  return <span className="ml-auto rounded-full bg-white px-1.5 text-[11px] font-bold" style={{ color: band(area.score).color }}>{area.score}</span>;
}

export function InsightsFrame({ model, address, children }: { model: ProductInsightsModel; address: InsightsAddress; children: ReactNode }) {
  const links = sideLinks(model);
  const home = links[0];
  const catalogue = links[links.length - 1];
  const trends = links.filter((l) => l.area?.group === "trends");
  const intel = links.filter((l) => l.area?.group === "intelligence");
  const item = (l: InsightsLink) => {
    const on = isCurrent(l, address, model);
    return (
      <Link key={l.href} to={l.href} data-insights-side={l.area ? `${l.area.group}:${l.area.key}` : l === home ? "home" : "reports"}
        aria-current={on ? "page" : undefined}
        className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] ${on ? "bg-white font-semibold text-slate-900 shadow-sm" : "text-slate-600 hover:bg-white/70 hover:text-slate-900"}`}
        style={on ? { boxShadow: `inset 3px 0 0 ${ORANGE}` } : undefined}>
        <span className="min-w-0 flex-1 truncate">{l.label}</span>
        {l.area && <SideScore area={l.area} />}
      </Link>
    );
  };
  const chip = (l: InsightsLink) => {
    const on = isCurrent(l, address, model);
    return (
      <Link key={l.href} to={l.href} data-insights-chip={l.area ? `${l.area.group}:${l.area.key}` : l === home ? "home" : "reports"}
        aria-current={on ? "page" : undefined}
        className={`flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"}`}>
        {l.label}
        {l.area?.score != null && <span style={{ color: on ? "#fff" : band(l.area.score).color }}>{l.area.score}</span>}
      </Link>
    );
  };
  const chips = useOpenTabInView<HTMLElement>(`${address.view}:${address.group || ""}:${address.area || ""}`, '[aria-current="page"]');
  const head = (t: string) => <div className="px-2.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">{t}</div>;
  return (
    <div className="flex items-start gap-5" data-insights-product={model.product}>
      <nav aria-label={`${model.name} Insights areas`} className="sticky top-0 hidden max-h-screen w-52 flex-shrink-0 overflow-y-auto pb-6 pt-1 xl:block">
        {item(home)}
        {trends.length > 0 && head(intel.length ? "Trends" : "Areas")}
        {trends.map(item)}
        {intel.length > 0 && head("Intelligence")}
        {intel.map(item)}
        {head("Catalog")}
        {item(catalogue)}
      </nav>
      <div className="min-w-0 flex-1">
        <nav ref={chips} aria-label={`${model.name} Insights areas`} className="relative -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1 xl:hidden" style={{ scrollbarWidth: "none" }}>
          {links.map(chip)}
        </nav>
        {children}
      </div>
    </div>
  );
}

// ── the home ────────────────────────────────────────────────────────────────

function Tile({ t }: { t: ScoreTile }) {
  const change = t.score != null && t.prior != null ? t.score - t.prior : null;
  const body = (
    <div className="flex h-full items-start gap-3">
      <ScoreRing score={t.score} size={52} />
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{t.label}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
          {change != null
            ? <span className={`font-semibold ${change > 0 ? "text-green-700" : change < 0 ? "text-red-700" : "text-slate-500"}`}>{change === 0 ? "no change" : `${change > 0 ? "+" : ""}${change} ${Math.abs(change) === 1 ? "point" : "points"}`}</span>
            : <span>{t.score == null ? "" : "first month"}</span>}
          {t.score != null && <span>· {band(t.score).label}</span>}
        </div>
        <p className="mt-1 text-[12.5px] leading-snug text-slate-700">{t.score == null ? (t.none || "No score yet.") : t.sentence}</p>
      </div>
    </div>
  );
  return t.href
    ? <Link to={t.href} data-insights-tile={t.key} className="block rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-300">{body}</Link>
    : <div data-insights-tile={t.key} className="rounded-lg border border-slate-200 bg-white p-3">{body}</div>;
}

function AreaCard({ link, locked }: { link: InsightsLink; locked?: { locked: boolean; needs: string } }) {
  const a = link.area!;
  const scored = a.sections.some((s) => s.section);
  const reports = a.sections.reduce((n, s) => n + s.reports.length, 0);
  return (
    <Link to={link.href} data-insights-card={`${a.product}:${a.group}:${a.key}`} data-tour="insights-area-card"
      className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 text-left hover:border-slate-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-tight text-slate-900">{a.label}</h3>
          <div className="mt-1 flex items-center gap-1.5">
            {scored ? <MoMBadge pct={a.movementPct} small /> : <span className="text-[11px] text-slate-500">{reports} {reports === 1 ? "report" : "reports"}</span>}
            {locked?.locked && a.group === "intelligence" && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600" title={`Requires ${locked.needs}`}><Lock size={10} />{locked.needs}</span>
            )}
          </div>
        </div>
        {scored && <ScoreRing score={a.score} size={48} />}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-slate-700">
        {a.why || (scored ? (a.score == null ? "Not connected yet." : a.question) : a.question)}
      </p>
      {scored && a.score != null && (
        <div className="mt-3 space-y-1">
          {a.sections.map((s) => (
            <div key={s.key} className="flex items-center justify-between text-[11px]">
              <span className="truncate text-slate-500">{s.label}</span>
              <span className="flex items-center gap-1.5">
                <span className="font-semibold tabular-nums text-slate-700">{s.score ?? "—"}</span>
                <MoMBadge pct={s.movementPct} small />
              </span>
            </div>
          ))}
        </div>
      )}
    </Link>
  );
}

function CardGrid({ links, locked }: { links: InsightsLink[]; locked?: { locked: boolean; needs: string } }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
      {links.map((l) => <AreaCard key={l.href} link={l} locked={locked} />)}
    </div>
  );
}

function SectionHeading({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-baseline justify-between gap-3">
      <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{children}</h2>
      {note}
    </div>
  );
}

export function InsightsHome({ model, tiles, extras }: { model: ProductInsightsModel; tiles: ScoreTile[]; extras?: ReactNode }) {
  const lock = useIntelligenceLock(model.product);
  const cards = homeCards(model);
  const own = (group: "trends" | "intelligence") => cards.filter((c) => c.area!.product === model.product && c.area!.group === group);
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">{model.name} Insights</h1>
      <p className="mt-0.5 text-sm text-slate-500">
        {model.product === "argus"
          ? "Your Business Pulse and every product's scores in one place. Open any area for its sections and reports."
          : tiles.length
            ? "Your scores first, then straight to the reports. Open any area for its sections and reports."
            : "Your reports, by the question they answer. Open any area for its reports."}
      </p>
      {tiles.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 min-[1700px]:grid-cols-4" data-insights-strip data-tour="insights-scores">
          {tiles.map((t) => <Tile key={t.key} t={t} />)}
        </div>
      )}
      {own("trends").length > 0 && (
        <>
          <SectionHeading>{model.product === "argus" ? "ARGUS: across your products" : model.intelligence.length ? "Trends" : "Areas"}</SectionHeading>
          <CardGrid links={own("trends")} />
        </>
      )}
      {own("intelligence").length > 0 && (
        <>
          <SectionHeading note={lock.locked ? <span className="text-[11px] text-slate-500">Needs {lock.needs}</span> : undefined}>
            {model.product === "argus" ? "ARGUS Intelligence" : "Intelligence"}
          </SectionHeading>
          <CardGrid links={own("intelligence")} locked={lock} />
        </>
      )}
      {(model.others || []).map((o) => {
        const theirs = cards.filter((c) => c.area!.product === o.product);
        if (!theirs.length) return null;
        return (
          <div key={o.product}>
            <SectionHeading note={<Link to={homeHref(o)} className="text-xs font-semibold" style={{ color: SKY }}>{o.name} Insights →</Link>}>{o.name}</SectionHeading>
            <CardGrid links={theirs} />
          </div>
        );
      })}
      <Link to={reportsHref(model)} data-insights-card="reports" data-tour="insights-all-reports"
        className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 hover:border-slate-300">
        <span>
          <span className="block text-sm font-semibold text-slate-900">All reports</span>
          <span className="block text-xs text-slate-500">{model.product === "stella" ? "Every STELLA statement, with the month, the basis, Export and Print." : `Every ${model.name} report in one list, searchable.`}</span>
        </span>
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-300" />
      </Link>
      {extras}
    </div>
  );
}

// ── the area page ───────────────────────────────────────────────────────────

/** Scroll a tab row sideways so its open tab is in view (a long row, or a phone). */
function useOpenTabInView<T extends HTMLElement = HTMLDivElement>(current: string, selector = '[aria-selected="true"]') {
  const row = useRef<T>(null);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>(selector);
    if (!el || !on) return;
    const left = on.offsetLeft; // the row is position: relative, so this is within the row
    if (left < el.scrollLeft || left + on.offsetWidth > el.scrollLeft + el.clientWidth) {
      el.scrollLeft = Math.max(0, left - 24);
    }
  }, [current, selector]);
  return row;
}

function TabRow({ links, current }: { links: InsightsLink[]; current: string }) {
  const row = useOpenTabInView(current);
  return (
    <div ref={row} role="tablist" data-tour="insights-area-tabs" className="relative -mb-px flex gap-0.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
      {links.map((l) => {
        const on = l.href === current;
        return (
          <Link key={l.href} to={l.href} role="tab" aria-selected={on} data-insights-tab={l.section?.key || "summary"}
            className={`flex min-h-[44px] flex-shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 pb-2 pt-3 text-[13px] ${on ? "font-semibold" : "border-transparent font-medium text-slate-500 hover:text-slate-900"}`}
            style={on ? { color: ORANGE, borderColor: ORANGE } : undefined}>
            {l.label}
            {l.section?.score != null && (
              <span className="rounded-full border border-slate-200 bg-white px-1.5 text-[11px] font-bold" style={{ color: band(l.section.score).color }}>{l.section.score}</span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function SubTabRow({ links, current }: { links: InsightsLink[]; current: string }) {
  const row = useOpenTabInView(current);
  return (
    <div className="py-2">
      <div ref={row} role="tablist" data-tour="insights-report-tabs" className="relative inline-flex max-w-full overflow-x-auto rounded-lg border bg-white" style={{ borderColor: "rgba(45,156,219,.25)", scrollbarWidth: "none" }}>
        {links.map((l) => {
          const on = l.href === current;
          return (
            <Link key={l.href} to={l.href} role="tab" aria-selected={on} data-insights-subtab={l.report?.id || "summary"}
              className={`flex min-h-[36px] flex-shrink-0 items-center whitespace-nowrap px-3.5 text-[12.5px] font-medium ${on ? "text-white" : "text-slate-500 hover:text-slate-900"}`}
              style={on ? { background: SKY } : undefined}>
              {l.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function ReportCard({ link }: { link: InsightsLink }) {
  const r = link.report!;
  const rs = scoreReport(r);
  const agg = aggregateReportSeries(r);
  const aggFirst = agg?.find((v) => v != null) ?? null;
  const aggLast = agg ? [...agg].reverse().find((v) => v != null) ?? null : null;
  const aggGood = aggFirst != null && aggLast != null ? (r.higherIsBetter ? aggLast >= aggFirst : aggLast <= aggFirst) : null;
  const ranked = r.items
    .map((it) => ({ it, m: itemMom(it) }))
    .filter((x): x is { it: typeof x.it; m: number } => x.m != null)
    .sort((a, b) => Math.abs(b.m) - Math.abs(a.m));
  const top = ranked[0] ? moverText(ranked[0].it as any, r) : null;
  return (
    <Link to={link.href} data-insights-report-card={r.id}
      className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left hover:border-slate-300 hover:shadow-sm">
      {rs.score != null && <ScoreRing score={rs.score} size={44} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-slate-900">{r.label}</span>
          {rs.momPct != null && <MoMBadge pct={rs.momPct} small />}
        </div>
        {agg && (
          <div className="mt-1.5 flex items-center justify-between text-[10px] uppercase tracking-wide text-slate-400">
            <span>{AVG_FORMATS.has(r.format) ? "Avg" : "Total"} {(r as any).primaryLabel || r.itemLabel} · 12 months</span>
            <span className="text-[11px] normal-case tracking-normal">
              {formatValue(aggFirst, r.format as ValueFormat)} → <span className={`font-semibold ${aggGood ? "text-green-600" : "text-red-600"}`}>{formatValue(aggLast, r.format as ValueFormat)}</span>
            </span>
          </div>
        )}
        <div className="mt-1"><MiniReportChart report={r} /></div>
        <div className="mt-2 text-[11px] text-slate-500">
          {r.items.length} {pluralize(r.itemLabel, r.items.length)}
          {top && <> · biggest move: <span className={`font-semibold ${top.good ? "text-green-600" : "text-red-600"}`}>{top.text}</span></>}
        </div>
      </div>
      <ChevronRight className="mt-1 h-4 w-4 flex-shrink-0 text-slate-300" />
    </Link>
  );
}

function AreaSummary({ model, area }: { model: ProductInsightsModel; area: AreaModel }) {
  const links = summaryLinks(model, area);
  const scored = area.sections.some((s) => s.section);
  const priorities = area.insights.filter((i) => i.priority);
  const wins = area.insights.filter((i) => !i.priority);
  const sectionLink = (key: string | null) => links.find((l) => l.kind === "priority" && l.section?.key === key);
  return (
    <div>
      <p className="mt-4 text-[15px] leading-relaxed text-slate-900" data-insights-why>
        {area.why || (scored ? (area.score == null ? "Not connected yet: nothing in this area is measured." : "This is the first month we can score, so there is no change to explain yet.") : "Open a report for the detail; this area has no score yet.")}
      </p>
      <div className="mb-2 mt-5 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">
        {scored ? "What's driving this score: open a section, or go straight to a report" : "Open a section, or go straight to a report"}
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 2xl:grid-cols-3">
        {links.filter((l) => l.kind === "section-card").map((card) => {
          const s = card.section!;
          const chips = links.filter((l) => l.kind === "chip" && l.section?.key === s.key);
          return (
            <div key={card.href} className="flex flex-col rounded-lg border border-slate-200 bg-white">
              <Link to={card.href} data-insights-section-card={s.key} className="flex items-center gap-3 rounded-lg px-4 py-3 hover:bg-slate-50">
                {s.section && <ScoreRing score={s.score} size={44} />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{s.label}</span>{s.section && <MoMBadge pct={s.movementPct} small />}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{s.measured || `${s.reports.length} ${s.reports.length === 1 ? "report" : "reports"}`}</div>
                </div>
                <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-300" />
              </Link>
              {chips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 px-4 pb-3">
                  {chips.map((c) => (
                    <Link key={c.href} to={c.href} data-insights-chip-report={c.report!.id}
                      className="rounded-full px-2.5 py-1 text-[11.5px] hover:opacity-80" style={{ color: "#1A7DB5", background: "#E8F4FB" }}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="px-4 pb-3 text-[11.5px] text-slate-400">No in-depth report for this section yet</div>
              )}
            </div>
          );
        })}
      </div>
      {area.insights.length > 0 && (
        <div className="mt-5 rounded-lg bg-slate-900 p-5" data-insights-priorities>
          {priorities.length > 0 && (
            <>
              <div className="mb-3 text-[10px] font-bold uppercase tracking-wide text-orange-400">{priorities.length === 1 ? "Top priority" : `Top ${priorities.length} priorities`}</div>
              {priorities.map((p, i) => <PriorityLine key={p.id} n={i + 1} text={p.insight} rec={p.recommendation} accent="#fb923c" link={sectionLink(insightSection(p))} />)}
            </>
          )}
          {wins.length > 0 && (
            <div className={priorities.length ? "mt-4 border-t border-white/10 pt-4" : ""}>
              <div className="mb-3 text-[10px] font-bold uppercase tracking-wide text-lime-400">Also worth knowing</div>
              {wins.map((w, i) => <PriorityLine key={w.id} n={priorities.length + i + 1} text={w.insight} rec={w.recommendation} accent="#a3e635" link={sectionLink(insightSection(w))} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** A priority line; the section it names opens that section's tab. */
function PriorityLine({ n, text, rec, accent, link }: { n: number; text: string; rec: string; accent: string; link?: InsightsLink }) {
  return (
    <div>
      <InsightRow n={n} insight={text} rec={rec} accent={accent} />
      {link && (
        <Link to={link.href} data-insights-priority={link.section!.key} className="-mt-1 mb-3 ml-8 inline-block text-[11px] text-slate-300 underline decoration-white/40 underline-offset-2 hover:text-white">
          Open {link.label} →
        </Link>
      )}
    </div>
  );
}

function SectionSummary({ model, area, section }: { model: ProductInsightsModel; area: AreaModel; section: AreaSectionModel }) {
  const cards = sectionCardLinks(model, area, section);
  const story = section.section ? sectionStory(section.section) : [];
  return (
    <div>
      {section.section && (
        <div className="mt-4 flex items-center gap-3">
          <ScoreRing score={section.score} />
          <div>
            <h2 className="text-lg font-bold text-slate-900">{section.label}</h2>
            <div className="mt-0.5 flex items-center gap-2"><MoMBadge pct={section.movementPct} /><span className="text-xs text-slate-500">{band(section.score).label} · this month vs last</span></div>
          </div>
        </div>
      )}
      {story.length > 0 && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Why this score</div>
          <div className="space-y-1">
            {story.map((s, i) => (
              <div key={i} className="flex items-start gap-2 text-[13px] leading-snug text-slate-700">
                <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${s.tone === "bad" ? "bg-red-500" : s.tone === "good" ? "bg-green-500" : "bg-slate-400"}`} />
                <span>{s.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {cards.length ? (
        <>
          <div className="mb-2 mt-5 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">Detail reports: open one in its tab</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">{cards.map((c) => <ReportCard key={c.href} link={c} />)}</div>
        </>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4">
          <div className="text-sm font-semibold text-slate-700">No in-depth report for this section yet</div>
          <div className="mt-1 text-xs text-slate-500">
            {section.section
              ? "The score comes from the data points below. A report appears here once a connected source sends line-by-line detail for this section."
              : "A report appears here once there is something on the books for it."}
          </div>
        </div>
      )}
      {section.section && section.section.dataPoints.length > 0 && (
        <>
          <div className="mb-2 mt-6 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">Score inputs: the data points behind the {section.label} score</div>
          <div className="mb-6 space-y-2">{section.section.dataPoints.map((dp) => <DataPointDetail key={dp.key} dp={dp} />)}</div>
        </>
      )}
    </div>
  );
}

function ReportTab({ report, actions }: { report: DetailReport; actions?: (r: DetailReport) => ReactNode }) {
  const deep = useMemo(() => deriveDeepReport(report, deepConfigFor(report.id)), [report]);
  const extra = actions ? actions(report) : null;
  return (
    <div className="mt-4" data-report-print-root={extra ? "" : undefined} data-insights-report={report.id}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">{report.label}</h2>
        {extra && <div data-report-actions className="flex items-center gap-2">{extra}</div>}
      </div>
      <DeepReportView deep={deep} />
    </div>
  );
}

export function AreaPage({ model, area, address, reportActions, controls }: {
  model: ProductInsightsModel;
  area: AreaModel;
  address: InsightsAddress;
  /** Header actions for the report on screen (STELLA: Export and Print). */
  reportActions?: (r: DetailReport) => ReactNode;
  /** One control for every report in the area (STELLA: the month and the basis). */
  controls?: ReactNode;
}) {
  const lock = useIntelligenceLock(model.product);
  const section = area.sections.find((s) => s.key === address.tab) || null;
  const report = section?.reports.find((r) => r.id === address.report) || null;
  const current = areaHref(model, area, section?.key, report?.id);
  const scored = area.sections.some((s) => s.section);
  // A new tab starts at its top: when the page has scrolled past the pinned
  // header, bring it back to the header. Not on the first draw, so a refresh
  // keeps the browser's own scroll position.
  const pinned = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const tabKey = `${area.group}:${area.key}:${section?.key || ""}:${report?.id || ""}`;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = pinned.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }, [tabKey]);
  return (
    <div>
      {/* The area header and the tab row stay on screen while you read. */}
      <div ref={pinned} aria-hidden="true" />
      <div className="sticky top-0 z-20 -mx-1 bg-[#F2F6F9] px-1 pt-1" data-insights-pinned>
        <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
          {scored && <ScoreRing score={area.score} size={52} />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold leading-tight text-slate-900 sm:text-xl">{area.label}</h1>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {model.name} {area.group === "intelligence" ? "Intelligence" : scored ? "Trends" : "Insights"}
              </span>
              {area.group === "intelligence" && lock.locked && <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"><Lock size={10} />{lock.needs}</span>}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {scored && <><MoMBadge pct={area.movementPct} /><span>{band(area.score).label} · vs last month</span><span className="hidden sm:inline">·</span></>}
              <span className="hidden sm:inline">{area.question}</span>
            </div>
          </div>
        </div>
        <div className="border-b border-slate-200">
          <TabRow links={areaTabs(model, area)} current={section ? areaHref(model, area, section.key) : areaHref(model, area)} />
        </div>
        {section && <SubTabRow links={sectionTabs(model, area, section)} current={current} />}
      </div>
      {controls && <div className="mt-3">{controls}</div>}
      {!section && <AreaSummary model={model} area={area} />}
      {section && !report && (
        <>
          {address.report && <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">That report has nothing to show for this period yet, so this section's summary is open instead.</div>}
          <SectionSummary model={model} area={area} section={section} />
        </>
      )}
      {section && report && <ReportTab report={report} actions={reportActions} />}
    </div>
  );
}

// ── the catalogue ───────────────────────────────────────────────────────────

export function InsightsCatalogue({ model, address, answers, intro, extras }: {
  model: ProductInsightsModel;
  address: InsightsAddress;
  answers: Record<string, string>;
  intro?: string;
  extras?: ReactNode;
}) {
  const navigate = useNavigate();
  const q = address.q || "";
  const entries = reportEntries(model);
  const shown = entries.filter((e) => matchesSearch(e, q, answers));
  const byArea = allAreas(model)
    .map((area) => ({ area, rows: shown.filter((e) => e.area === area) }))
    .filter((g) => g.rows.length);
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Reports</h1>
      <p className="mt-0.5 text-sm text-slate-500">
        {intro || `Every ${model.name} report, by area. Each one opens in its area's tab: the same report the area page shows.`}
      </p>
      {extras}
      <label className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <Search className="h-4 w-4 flex-shrink-0 text-slate-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => navigate(reportsHref(model, e.target.value || undefined), { replace: true })}
          placeholder="Search every report: a name, a question, an area"
          aria-label="Search every report"
          data-insights-search
          data-tour="insights-report-search"
          className="w-full border-0 bg-transparent text-sm outline-none"
        />
      </label>
      <div className="mt-2 text-xs text-slate-500">
        {q ? `${shown.length} of ${entries.length} reports match` : `${entries.length} ${entries.length === 1 ? "report" : "reports"}`}
      </div>
      {!entries.length && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900">
          <div className="font-semibold">Still collecting data</div>
          <p className="mt-1 text-[13px]">Reports appear here as soon as there is something real to say. Nothing is hidden; there is simply no history yet.</p>
        </div>
      )}
      <div className="mt-3 space-y-4">
        {byArea.map(({ area, rows }) => (
          <section key={`${area.group}:${area.key}`} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2">
              <Link to={areaHref(model, area)} className="text-sm font-bold text-slate-900 hover:underline">{area.label}</Link>
              <span className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">{area.group === "intelligence" ? "Intelligence" : area.sections.some((s) => s.section) ? "Trends" : ""}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {rows.map((e) => (
                <Link key={e.href} to={e.href} data-insights-row={e.report.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-slate-900">{e.report.label}</div>
                    <div className="text-xs text-slate-500">
                      {answers[e.report.id] || `${e.report.items.length} ${pluralize(e.report.itemLabel, e.report.items.length)}`}
                    </div>
                  </div>
                  <span className="hidden whitespace-nowrap text-[11px] text-slate-400 sm:inline">{e.section.label}</span>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-300" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ── one product's Insights, whichever address is open ───────────────────────

export function InsightsView({ model, tiles, address, answers, homeExtras, catalogueExtras, catalogueIntro, reportActions, controls }: {
  model: ProductInsightsModel;
  tiles: ScoreTile[];
  address: InsightsAddress;
  answers: Record<string, string>;
  homeExtras?: ReactNode;
  catalogueExtras?: ReactNode;
  catalogueIntro?: string;
  reportActions?: (r: DetailReport) => ReactNode;
  controls?: ReactNode;
}) {
  const area = address.view === "area" ? findArea(model, address.group, address.area) : null;
  // An area address that names no area (renamed, or a typo) lands on the home.
  const shown: InsightsAddress = address.view === "area" && !area ? { ...address, view: "home" } : address;
  return (
    <div className="mx-auto max-w-[1500px] p-1 pb-16">
      <InsightsFrame model={model} address={shown}>
        {shown.view === "home" && <InsightsHome model={model} tiles={tiles} extras={homeExtras} />}
        {shown.view === "reports" && <InsightsCatalogue model={model} address={shown} answers={answers} intro={catalogueIntro} extras={catalogueExtras} />}
        {shown.view === "area" && area && <AreaPage model={model} area={area} address={shown} reportActions={reportActions} controls={controls} />}
      </InsightsFrame>
    </div>
  );
}

export default InsightsView;
