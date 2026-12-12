// PlanTabsPage - Ask IDA > Strategic Business Plan AS PLAN PILLS + SEVEN TABS (approved by Brandon 7 Dec 2026:
// "reviewed go with your recommended", all six decisions A; scope SCOPE_STRATEGY_PLAN_TABS_2026-12-07; mockup
// walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07, built row for row).
//
//   head      Ask IDA > Strategic Business Plan (> the plan); the plan's title with its status pill and its question;
//             the line under the title (the run's stamp, Open the plan, Run again); Year; Approve the plan while a
//             draft waits; Needs you with a count (a side panel across every plan); Ask IDA (a side panel on a wide
//             screen, a button and a sheet on a phone; it is told the plan and the tab); PDF (the client document);
//             More: Run again, How it's counted (a side panel from any tab), the old plan page
//   pills     Whole business, then Focus plans, then Watch plans dimmed (the focus is the owner's own: PUT /focus)
//   tabs      Summary | Where you stand | Strategy | 90 days | Forecast | Budget | Monthly review, the same on every
//             plan; each tab fits one screen (sub-pills and segmented switches, never a long scroll)
//
// The four product pages Insights > <X> Strategy open this screen with that plan picked (pages/insights/ManagerPlanPage).
// GATE D: every feature of the old plan page and the old strategy pages has a home here (lib/planTabsParity.ts, 42 rows,
// test/plan-tabs-parity.test.mjs); the old screens stay reachable (?old=1) until Brandon has walked both.
// No stubbed data: a failed read shows its error; an empty plan says so.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useJobWriter } from "../../hooks/useTeam";
import { useBusinessBrand } from "../../hooks/useBusinessBrand";
import { BRAND } from "../../config/brand";
import { openAskArgus } from "../../lib/askArgusOpen";
import { ULTRA_UPGRADE_ROUTE, type ProfitPayload } from "../../lib/profitPlan";
import {
  BP_WORDS, FOCUS_WORDS, OFFER_WORDS, SERIES_ORDER, approveBusinessPlan, decideStep, decideUpdate, defaultPlanYear, getBusinessPlan, notReadWords, offerPatch,
  planStamp, planYears, refusalWords, runBusinessPlan, runDay, sameRunLine, setPieceFocus, strategyLine,
  type BusinessPlanPage, type Focus, type ManagerOffer, type Piece, type PlanApi, type Strategy,
} from "../../lib/businessPlan";
import { MANAGER_NAMES } from "../../lib/managerNames";
import { waitingCount } from "../../lib/managers";
import { PLAN_PAGE_WORDS, HEADLINES, PLAN_HEADLINES, headlineCards, rankedColumns, type RankedFinding } from "../../lib/reportLayout";
import { HOME_WORDS, getPlanHome, type PlanHome } from "../../lib/planHome";
import {
  FORECAST_MEASURES, OLD_PLAN_ROUTE, PLAN_ASKS, PLAN_SHORT, PT_WORDS, SEVEN_TABS, STAND_CHARTS, TASK_WORDS, budgetRows, budgetTotals, chartSeries, decisionsIn, fmtValue, forecastLines, goalFor,
  idaChips, measuredMonths, monthChecks, monthLabel, monthNotes, oldStrategyRoute, planManager, planMonths, planPills, planPlaceFrom, planTasks, planTitle, reviewRows, waitingTasks,
  type NeedItem, type PlanKey, type PlanTabKey, type PlanTask,
} from "../../lib/planTabs";
import { printPlanDocument, type PlanDocInput } from "../../lib/planDocument";
import { CountedTab, LockedBox } from "./StrategicBusinessPlanPage";
import { NeedsYouTab } from "../insights/ManagerPlanPage";
import { InsightSeries, type SeriesState } from "../../components/ida/planTabs/PlanCharts";
import { BudgetTab, DaysTab, ForecastTab, ReviewTab } from "../../components/ida/planTabs/TabsB";
import { StandTab, StrategyTab, SummaryTab } from "../../components/ida/planTabs/TabsA";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { Any, Btn, INK, LINE, LinkBtn, MUTED, Tag, TINT, UV, UVT, docSection, type PlanCtx } from "../../components/ida/planTabs/parts";

export interface PlanTabsPageProps {
  /** The Ask IDA chat itself (AskArgusPage passes it): the plan chat, or the strategy's interview while panel=interview. */
  chat?: ReactNode;
  /** Ask in that chat. Without it, the Ask IDA panel opens on a new chat. */
  onAsk?: (text: string) => void;
}

function useWide(query = "(min-width: 1180px)"): boolean {
  const [on, setOn] = useState(() => (typeof window === "undefined" ? true : window.matchMedia(query).matches));
  useEffect(() => {
    const m = window.matchMedia(query);
    const read = () => setOn(m.matches);
    read();
    m.addEventListener("change", read);
    return () => m.removeEventListener("change", read);
  }, [query]);
  return on;
}

/** All four products' Insights numbers, each from its own Insights hook. */
function AllSeries({ children }: { children: (s: Record<Piece, SeriesState>) => ReactNode }) {
  return (
    <InsightSeries piece="arion">{(arion) => (
      <InsightSeries piece="spark">{(spark) => (
        <InsightSeries piece="oliver">{(oliver) => (
          <InsightSeries piece="stella">{(stella) => <>{children({ arion, spark, oliver, stella })}</>}</InsightSeries>
        )}</InsightSeries>
      )}</InsightSeries>
    )}</InsightSeries>
  );
}

/** A side panel on a wide screen, a sheet from the bottom on a phone. Closes on Escape and on its backdrop. */
function SidePanel({ open, title, sub, onClose, children, data }: { open: boolean; title: string; sub?: string; onClose: () => void; children: ReactNode; data: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9000] flex items-end justify-end" role="dialog" aria-modal="true" aria-label={title} data-plan-panel={data}>
      <button type="button" aria-label={PT_WORDS.close} tabIndex={-1} onClick={onClose} className="absolute inset-0 h-full w-full cursor-default bg-black/30" />
      <aside className="relative flex max-h-[86dvh] w-full flex-col rounded-t-2xl border bg-white shadow-2xl min-[641px]:h-full min-[641px]:max-h-none min-[641px]:w-[min(420px,100%)] min-[641px]:rounded-none" style={{ borderColor: "#D3D9E8" }}>
        <div className="flex flex-none items-center justify-between gap-2 border-b px-3.5 py-3" style={{ borderColor: LINE }}>
          <div className="min-w-0"><h2 className="m-0 text-[15px] font-bold" style={{ color: INK }}>{title}</h2>{sub && <div className="text-[11.5px]" style={{ color: MUTED }}>{sub}</div>}</div>
          <Btn small onClick={onClose} data={{ "data-panel-close": data }}>{PT_WORDS.close}</Btn>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">{children}</div>
      </aside>
    </div>
  );
}

export function PlanTabsPage({ chat, onAsk }: PlanTabsPageProps) {
  const lumen = useSparkApi() as unknown as PlanApi & { ready: boolean };
  const stella = useStellaApi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const place = planPlaceFrom(params);
  const { plan, tab, sub, panel } = place;
  const piece: Piece | null = plan === "whole" ? null : plan;
  const yearParam = Number(params.get("year")) || null;
  const wide = useWide();
  // A phone gets the mockup's compact header (7 Dec 2026): the title, one row of buttons, the plan pills and the tabs one
  // sideways row each. The run's stamp line and PDF move out of the way (PDF into More).
  const { isPhone } = useBreakpoint();
  const brand = useBusinessBrand();
  const { isLockedOnRail } = useProductAccess();
  const writer = useJobWriter();

  const [page, setPage] = useState<BusinessPlanPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [home, setHome] = useState<PlanHome | null>(null);
  const [profit, setProfit] = useState<ProfitPayload | null>(null);
  const [mgr, setMgr] = useState<Record<Piece, Any | null>>({ arion: null, spark: null, oliver: null, stella: null });
  const [mgrBusy, setMgrBusy] = useState(false);
  const [offer, setOffer] = useState<ManagerOffer | null>(null);
  const [offerRefusal, setOfferRefusal] = useState<string | null>(null);
  const [idaOpen, setIdaOpen] = useState(true);
  const [menu, setMenu] = useState(false);
  const [notNow, setNotNow] = useState(false);
  const [later, setLater] = useState<Record<string, true>>({});

  const year = yearParam || page?.plan?.year || defaultPlanYear();
  const go = useCallback((next: Record<string, string | null>, opts: { push?: boolean } = {}) => {
    const p = new URLSearchParams(params);
    // A pick that changes the plan or the tab leaves the old screen's own address words behind.
    if ("plan" in next || "tab" in next) { for (const k of ["show", "sec", "piece", "f", "type", "open", "only", "m", "step"]) if (!(k in next)) p.delete(k); }
    for (const [k, v] of Object.entries(next)) { if (v === null || v === "whole") p.delete(k); else p.set(k, v); }
    setParams(p, { replace: !opts.push });
  }, [params, setParams]);

  const load = useCallback(() => {
    if (!lumen.ready) return;
    getBusinessPlan(lumen, yearParam).then((r) => { setPage(r); setError(null); }).catch((e: unknown) => { setPage(null); setError(refusalWords(e, BP_WORDS.readFailed)); });
  }, [lumen, yearParam]);
  useEffect(() => { load(); }, [load]);
  const loadHome = useCallback(() => {
    if (!lumen.ready) return;
    getPlanHome(lumen, yearParam || defaultPlanYear()).then(setHome).catch(() => setHome(null));
  }, [lumen, yearParam]);
  useEffect(() => { if (page?.gate?.ultra) loadHome(); }, [page?.gate?.ultra, page?.plan?.version, loadHome]);
  const loadProfit = useCallback(() => {
    if (!stella.ready) return;
    stella.get<ProfitPayload>("/profit-plan").then(setProfit).catch(() => setProfit(null));
  }, [stella]);
  useEffect(() => { if (page?.gate?.ultra) loadProfit(); }, [page?.gate?.ultra, loadProfit]);
  // Each strategy's own page (its strategy, changes, weeks and Needs you): all four, so Needs you covers every plan.
  const qy = params.get("qy"), qq = params.get("qq");
  const loadMgr = useCallback((only?: Piece) => {
    if (!lumen.ready) return;
    for (const k of only ? [only] : SERIES_ORDER) {
      const q = new URLSearchParams();
      if (k === piece && qy) q.set("year", qy);
      if (k === piece && qq) q.set("quarter", qq);
      lumen.get<Any>(`/api/v1/il/managers/${k}/page${q.toString() ? `?${q}` : ""}`)
        .then((r) => setMgr((m) => ({ ...m, [k]: r })))
        .catch((e: unknown) => setMgr((m) => ({ ...m, [k]: { enabled: false, message: refusalWords(e, "Your plan could not be read just now.") } })));
    }
  }, [lumen, piece, qy, qq]);
  useEffect(() => { if (page?.gate?.ultra) loadMgr(); }, [page?.gate?.ultra, loadMgr]);

  const doing = useCallback(async (key: string, fn: () => Promise<unknown>, words?: string) => {
    setBusy(key);
    try { await fn(); if (words) setNotice(words); load(); loadHome(); loadMgr(); }
    catch (e) { setNotice(refusalWords(e)); }
    finally { setBusy(null); }
  }, [load, loadHome, loadMgr]);
  const act = useCallback((k: Piece, path: string, body: Record<string, unknown>) => {
    setMgrBusy(true);
    lumen.post<Any>(`/api/v1/il/managers/${k}/${path}`, body)
      .then((r) => { setNotice(r?.message || BP_WORDS.saved); loadMgr(k); load(); })
      .catch((e: unknown) => setNotice(refusalWords(e)))
      .finally(() => setMgrBusy(false));
  }, [lumen, loadMgr, load]);
  const ask = useCallback((text: string) => {
    if (onAsk) { onAsk(text); if (wide) setIdaOpen(true); else go({ panel: "ida" }); }
    else openAskArgus({ newChat: true, message: text });
  }, [onAsk, wide, go]);
  const pickFocus = useCallback((s: Strategy, f: Focus) => {
    setOfferRefusal(null);
    void doing(`focus:${s.piece}`, async () => {
      const r = await setPieceFocus(lumen, s.piece, f);
      setOffer(f === "focus" ? r.managerOffer ?? null : null);
    }, `${s.strategyName}: ${FOCUS_WORDS[f]}.`);
  }, [doing, lumen]);
  const offerYes = async () => {
    if (!offer) return;
    const out = await writer.write({ job_key: offer.role, display_name: offer.managerName, enabled: false, mode: "review" }, offerPatch());
    if (out.ok) { setNotice(OFFER_WORDS.switched(offer.managerName)); setOffer(null); setOfferRefusal(null); loadMgr(); }
    else setOfferRefusal(out.words);
  };
  const runAgain = () => void doing("run", () => runBusinessPlan(lumen), "Done. The five reports were written again from one set of numbers.");

  const tasks = useMemo(() => {
    const out = {} as Record<Piece, PlanTask[]>;
    for (const p of SERIES_ORDER) out[p] = planTasks(p, page?.parts?.[p], home?.happening?.[p]);
    return out;
  }, [page?.parts, home?.happening]);

  /* ── Needs you: every plan, one list ─────────────────────────────────── */
  const needs = useMemo<NeedItem[]>(() => {
    if (!page?.gate?.ultra) return [];
    const out: NeedItem[] = [];
    if (page.plan?.status === "draft") out.push({ key: "plan", plan: "whole", kind: "plan", title: `${BP_WORDS.approvePlan}: your ${page.plan.year} ${BP_WORDS.crumb}`, from: "Whole business › Summary", where: { plan: "whole", tab: "summary" }, route: null, id: page.plan.id });
    for (const s of page.steps || []) if (s.status === "waiting") out.push({ key: `step:${s.id}`, plan: "whole", kind: "step", title: s.title, from: "Whole business › Strategy", where: { plan: "whole", tab: "strategy" }, route: null, id: s.id });
    const seen = new Set<string>();
    for (const u of page.updates || []) if (u.status === "waiting") { seen.add(u.id); out.push({ key: `update:${u.id}`, plan: u.piece, kind: "update", title: `${MANAGER_NAMES[u.piece].plan}: ${u.now}`, from: `${PLAN_SHORT[u.piece]} › Strategy › Changes`, where: { plan: u.piece, tab: "strategy", sub: "changes" }, route: null, id: u.id }); }
    for (const p of SERIES_ORDER) {
      const d = mgr[p];
      for (const ch of (d?.adjustments?.waiting || []) as Any[]) if (!seen.has(ch.id)) out.push({ key: `change:${ch.id}`, plan: p, kind: "change", title: ch.title, from: `${PLAN_SHORT[p]} › Strategy › Changes`, where: { plan: p, tab: "strategy", sub: "changes" }, route: null, id: ch.id });
      for (const t of tasks[p]) if (t.status === "waiting") out.push({ key: `task:${t.key}`, plan: p, kind: "task", title: t.title, from: `${PLAN_SHORT[p]} › 90 days`, where: { plan: p, tab: "days" }, route: t.doIt.route });
    }
    return out.filter((n) => !later[n.key]);
  }, [page, mgr, tasks, later]);
  const weekWaiting = SERIES_ORDER.reduce((n, p) => n + waitingCount(mgr[p]?.needsYou?.items) + (mgr[p]?.needsYou?.planAsks?.length || 0), 0);
  const needsN = needs.length + weekWaiting;

  const pills = planPills(page?.strategies);
  const strategy = piece ? page?.strategies.find((s) => s.piece === piece) || null : null;
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { for (let n: HTMLElement | null = top.current; n; n = n.parentElement) { if (n.scrollTop > 0) n.scrollTop = 0; } }, [plan, tab]);

  const ultra = !!page?.gate?.ultra;
  const planRow = page?.plan || null;
  const status = !ultra ? null : piece
    ? (strategy ? (strategy.version ? `Version ${strategy.version}` : (page?.start || []).find((r) => r.piece === piece)?.state === "written" ? "Written" : "Not written") : null)
    : PLAN_PAGE_WORDS.status(planRow && (planRow.summary || planRow.runId) ? planRow : null);
  const tabLabel = SEVEN_TABS.find((t) => t.key === tab)?.label || "Summary";
  const waitingHere = piece ? waitingTasks(tasks[piece]) : SERIES_ORDER.reduce((n, p) => n + waitingTasks(tasks[p]), 0);

  /* ── PDF: the client document, from what the tabs show ───────────────── */
  const pdf = (series: Record<Piece, SeriesState>) => {
    if (!page) return;
    const pieces = piece ? [piece] : SERIES_ORDER;
    const findings = (piece ? page.findings.filter((f) => f.piece === piece) : page.findings) as RankedFinding[];
    const { well, focus } = rankedColumns(findings);
    const sum = docSection(home, "summary");
    const notReadHere = piece ? (page as unknown as { notReadBy?: Partial<Record<Piece, string[]>> }).notReadBy?.[piece] || [] : page.notRead || [];
    const part = piece ? page.parts?.[piece] || null : null;
    const tk = pieces.flatMap((p) => tasks[p]);
    const months = planMonths(year);
    const brows = pieces.flatMap((p) => budgetRows(p, page.parts?.[p], mgr[p]?.enabled && !mgr[p]?.soon ? mgr[p]?.plan : null));
    const bt = budgetTotals(brows);
    const usd = (n: number | null) => (n === null ? PT_WORDS.budgetToPrice : `$${Math.round(n).toLocaleString("en-US")}`);
    const charts = pieces.flatMap((p) => STAND_CHARTS[p].slice(0, piece ? 4 : 1).map((ch) => ({ p, ch, s: measuredMonths(series[p].months, series[p].metrics[ch.metric]) }))).filter((x) => x.s.data.some((v) => v !== null));
    const rp = piece || page.strategies.find((s) => s.focus === "focus")?.piece || "arion";
    const now = new Date();
    const cur = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const month = series[rp].months.filter((m) => m < cur).slice(-1)[0] || null;
    const track = (docSection(home, "checkins")?.tracks || []).find((t) => t.piece === rp) || null;
    const doc: PlanDocInput = {
      logo: brand?.logoHorizontalOnDark || BRAND.logoHorizontalOnDark || null, brand: brand?.name || BRAND.platformName, business: home?.document?.business || null,
      year, title: planTitle(plan, year), question: PLAN_ASKS[plan], status: status || "", run: runDay(page.plan?.runAt) || null, manager: planManager(plan),
      summary: {
        verdict: piece ? [part?.oneLine || (strategy ? strategyLine(strategy, page.findings) : null) || PT_WORDS.notWritten, ...(part?.goal ? [`The goal: ${part.goal}`] : [])] : sum?.stand || [],
        tiles: headlineCards(piece ? HEADLINES[piece] : PLAN_HEADLINES, findings).slice(0, 4).map((x) => ({ label: x.label, big: x.big, sub: x.sub })),
        moves: piece ? tk.slice(0, 3).map((t) => `${t.title} (${t.who})`) : (sum?.priorities || []).slice(0, 3).map((p) => `${p.name}: ${p.words}`),
      },
      stand: {
        charts: charts.map(({ ch, s }) => ({ title: ch.title, from: ch.from, labels: s.months.map((m) => monthLabel(m)), data: s.data, values: s.data.map((v) => (v === null ? "" : fmtValue(v, ch.fmt))) })),
        working: well.slice(0, 6).map((f) => f.words), notWorking: focus.slice(0, 6).map((f) => f.words),
        notRead: notReadHere.length ? notReadWords(notReadHere) : "nothing was left out",
      },
      strategy: {
        goal: part?.goal || null, how: part?.recommended ? `${part.recommended.title.replace(/^[A-C]\.\s*/, "")}. ${part.recommended.math}` : null,
        initiatives: tk.map((t) => ({ title: t.title, what: t.text || t.title, why: t.why, who: t.who, expected: t.knowBy ? `How we will know: ${t.knowBy}` : "Not set yet.", status: TASK_WORDS[t.status] })),
        gaps: (part?.gaps || []).map((g) => g.title), working: (part?.working || []).map((g) => g.title), consultant: (part?.consultant || []).filter((x) => x.status === "asked").map((x) => x.title),
        changes: (page.updates || []).filter((u) => u.status === "waiting" && (!piece || u.piece === piece)).map((u) => ({ title: MANAGER_NAMES[u.piece].plan, was: u.was, now: u.now, why: u.why })),
      },
      days: { month: months.first[0], tasks: tk.map((t) => ({ title: t.title, who: t.who, status: TASK_WORDS[t.status], where: t.doIt.path })), notes: monthNotes(docSection(home, "months"), months.first[0]), checks: monthChecks(docSection(home, "checkins"), piece) },
      forecast: pieces.flatMap((p) => FORECAST_MEASURES[p].slice(0, piece ? 4 : 1).map((ch) => {
        const cs = chartSeries(ch, p, series);
        const s = measuredMonths(cs.months, cs.data, new Date(), 9);
        const g = goalFor(p, ch.metric, page.parts?.[p] as Any);
        const f = forecastLines(s, g?.monthly ?? null);
        return f.flatValue === null ? null : { title: ch.title.replace(/ by month$/, " a month"), last: fmtValue(s.data[s.data.length - 1], ch.fmt), flat: fmtValue(Math.round(f.flatValue * 10) / 10, ch.fmt), plan: g ? fmtValue(g.monthly, ch.fmt) : null, goal: g?.words || null, from: ch.from };
      })).filter((x): x is NonNullable<typeof x> => !!x),
      budget: { rows: brows.map((r) => ({ plan: piece ? null : PLAN_SHORT[r.piece], item: r.item, forWhat: r.forWhat, when: r.when, monthly: r.monthly === null && r.total !== null ? "" : usd(r.monthly), total: usd(r.total) })), monthly: usd(bt.monthly), total: usd(bt.total), toPrice: bt.toPrice, empty: PT_WORDS.budgetNone },
      review: {
        month: month ? monthLabel(month, true) : null,
        rows: month ? reviewRows(STAND_CHARTS[rp], series[rp].months, series[rp].metrics, month).map((r) => ({ measure: r.measure, forecast: r.forecast, actual: r.actual, words: r.words })) : [],
        happened: findings.slice(0, 3).map((f) => f.words),
        changed: month ? decisionsIn(page.decisions, month, piece).slice(0, 4).map((x) => `${x.kind === "approved" ? "Approved" : x.kind === "declined" ? "Declined" : "Skipped"}: ${x.words}`) : [],
        next: tk.filter((t) => t.status !== "done").slice(0, 4).map((t) => t.title),
        checkin: PT_WORDS.reviewNext(track?.day ?? null),
      },
    };
    printPlanDocument(doc);
    setNotice("Your document is open in the print window: choose Save as PDF.");
  };

  const crumb = (
    <nav aria-label="Breadcrumb" className="truncate text-[11.5px] text-slate-500" data-sbp-crumb>
      <span>Ask IDA</span><span className="mx-1.5 text-slate-300">›</span>
      {piece ? <><button type="button" className="hover:underline" onClick={() => go({ plan: null, tab: null, sub: null }, { push: true })}>{BP_WORDS.crumb}</button><span className="mx-1.5 text-slate-300">›</span><b className="font-semibold text-slate-700">{PLAN_SHORT[piece]}</b></>
        : <b className="font-semibold text-slate-700">{BP_WORDS.crumb}</b>}
    </nav>
  );

  if (error) return <div ref={top} className="flex flex-col gap-3" data-plan-tabs data-strategic-business-plan>{crumb}<div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200" data-sbp-error>{error}</div></div>;
  if (!page) return <div ref={top} className="flex flex-col gap-3" data-plan-tabs data-strategic-business-plan>{crumb}<p className="text-[13px]" style={{ color: MUTED }} role="status">Loading your {BP_WORDS.crumb}...</p></div>;
  // The locked state, shown before the tabs: what the plan is and how to get it.
  if (!ultra) {
    return (
      <div ref={top} className="flex flex-col gap-3" data-plan-tabs data-strategic-business-plan data-tour="pt-page">
        {crumb}
        <h1 className="m-0 text-[19px] font-semibold leading-6 tracking-tight text-slate-900" data-sbp-title>{BP_WORDS.title(year)}<em className="ml-2.5 text-[12.5px] font-normal not-italic text-slate-500">{BP_WORDS.question}</em></h1>
        <LockedBox words={page.gate?.lockedWords || null} onUpgrade={() => navigate(ULTRA_UPGRADE_ROUTE)} />
      </div>
    );
  }

  const statusTags = (
    <span className="flex flex-none items-center gap-1.5">
      {status && <button type="button" onClick={() => go({ plan: null, tab: "strategy", sub: "history" }, { push: true })} title="Open the history" data-sbp-status data-plan-version><Tag tone={planRow?.status === "approved" && !piece ? "ok" : planRow?.status === "draft" && !piece ? "warn" : "gray"}>{status}</Tag></button>}
      {strategy && <Tag tone={strategy.focus === "focus" ? "uv" : "gray"}>{FOCUS_WORDS[strategy.focus]}</Tag>}
    </span>
  );
  const stamp = piece ? sameRunLine(page.plan?.runAt) : planStamp(page);
  const idaShown = wide ? idaOpen || panel === "interview" : panel === "ida" || panel === "interview";
  const closeIda = () => { if (wide) setIdaOpen(false); if (panel === "ida" || panel === "interview") go({ panel: null }); };
  const idaHead = (
    <div className="flex flex-none items-center justify-between gap-2 border-b px-3 py-2" style={{ borderColor: LINE }} data-plan-ida-head>
      <div className="min-w-0"><b className="text-[13.5px]" style={{ color: INK }}>{PT_WORDS.ida}</b><div className="truncate text-[11.5px]" style={{ color: MUTED }} data-plan-ida-reading>{panel === "interview" && piece ? `${MANAGER_NAMES[piece].plan}: your interview` : PT_WORDS.idaReading(PLAN_SHORT[plan], tabLabel)}</div></div>
      <Btn small onClick={closeIda} data={{ "data-plan-ida-close": "" }}>{PT_WORDS.close}</Btn>
    </div>
  );
  const idaChipsRow = panel !== "interview" && (
    <div className="flex flex-none flex-col gap-1.5 border-b px-3 py-2" style={{ borderColor: LINE }} data-plan-ida-chips>
      <span className="text-[11.5px]" style={{ color: MUTED }}>{PT_WORDS.idaHint}</span>
      {idaChips(plan, tab, year).map((q) => <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border bg-white px-2.5 py-1 text-left text-[12px] hover:bg-slate-50" style={{ borderColor: "#D3D9E8", color: INK }} data-plan-ida-chip>{q}</button>)}
    </div>
  );
  const idaBody = chat || (
    <div className="flex flex-col gap-2 px-3 py-3 text-[12.5px]" style={{ color: MUTED }} data-plan-ida-none>
      <span>Ask IDA opens in its own chat from here.</span>
      <Btn small primary onClick={() => openAskArgus({ newChat: true, message: `${idaChips(plan, tab, year)[0]}` })}>{PT_WORDS.ida}</Btn>
    </div>
  );

  return (
    <AllSeries>{(series) => {
      const c: PlanCtx = {
        plan, piece, tab, sub, year, go, param: (k) => params.get(k), page, home, profit, mgr, series, tasks, busy, mgrBusy, lumen, doing, act, ask, say: setNotice,
        openInterview: (p) => go({ plan: p, tab: "strategy", sub: null, panel: "interview" }, { push: true }),
        pickFocus, offer, offerBusy: !!offer && writer.busy === offer.role, offerRefusal, offerYes: () => void offerYes(),
        offerNo: () => { if (offer) setNotice(OFFER_WORDS.kept(offer.managerName)); setOffer(null); setOfferRefusal(null); },
        hasNot: (p) => isLockedOnRail(p) === true,
        runFromData: () => void doing("run", () => runBusinessPlan(lumen), "Done. Written from your data only, before your interview."),
        stellaPut: stella.put, reloadProfit: loadProfit, quarter: { year: qy, quarter: qq },
      };
      return (
        <div ref={top} className={`flex flex-col gap-3 ${isPhone ? "pb-16" : ""}`} data-plan-tabs data-strategic-business-plan data-plan={plan} data-plan-tab={tab} data-tour="pt-page">
          <div className="flex flex-col gap-2.5 rounded-xl border bg-white px-3.5 pt-3" style={{ borderColor: LINE }} data-plan-head>
            {isPhone ? <div className="flex items-center justify-between gap-2"><div className="min-w-0 flex-1">{crumb}</div>{statusTags}</div> : crumb}
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <div className="min-w-0">
                <h1 className="m-0 flex flex-wrap items-center gap-2 text-[19px] font-semibold leading-6 tracking-tight text-slate-900" data-sbp-title>
                  {planTitle(plan, year)}
                  {!isPhone && statusTags}
                </h1>
                <div className={`text-[12.5px] ${isPhone ? "truncate" : ""}`} style={{ color: MUTED }} data-plan-question>{PLAN_ASKS[plan]}</div>
                {/* The line under the title: the run's stamp, Open the plan, Run again. */}
                <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] ${isPhone && !piece ? "hidden" : "mt-0.5"}`} style={{ color: MUTED }} data-same-run data-sbp-stamp>
                  {stamp && !isPhone && <span>{stamp}</span>}
                  {piece && <LinkBtn onClick={() => go({ plan: null, tab: null, sub: null }, { push: true })} data={{ "data-open-plan": "" }}>{PT_WORDS.openPlan}</LinkBtn>}
                  {piece && <button type="button" className="underline disabled:opacity-50" disabled={busy === "run"} onClick={runAgain} data-action="run-again">{"Run again runs all five"}</button>}
                </div>
              </div>
              <div className={`flex items-center gap-1.5 ${isPhone ? "w-full flex-nowrap gap-1" : "flex-wrap"}`} data-plan-controls data-tour="pt-controls">
                <label className="sr-only" htmlFor="pt-year">Year</label>
                <select id="pt-year" value={year} onChange={(e) => go({ year: e.target.value })} className={`rounded-lg border bg-white text-[12.5px] ${isPhone ? "h-[30px] px-1 py-0 text-[12px]" : "px-2 py-[5px]"}`} style={{ borderColor: "#D3D9E8", color: INK, ...(isPhone ? { minHeight: 30, height: 30 } : {}) }} data-sbp-year data-tour="pt-year">
                  {[...new Set([...planYears(), year])].sort((a, b) => b - a).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                {planRow?.status === "draft" && !notNow && <Btn primary disabled={busy === "approve"} onClick={() => void doing("approve", () => approveBusinessPlan(lumen, planRow.id), HOME_WORDS.approved)} data={{ "data-sbp-approve-plan": "" }}>{BP_WORDS.approvePlan}</Btn>}
                <Btn small={isPhone} onClick={() => go({ panel: panel === "needs" ? null : "needs" })} data={{ "data-plan-needs": "", "data-tour": "pt-needs" }}>{PT_WORDS.needs}{needsN > 0 && <span className="ml-1.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10.5px] text-white" style={{ background: "#E64A28" }} data-plan-needs-count>{needsN}</span>}</Btn>
                <Btn small={isPhone} onClick={() => (wide ? setIdaOpen((v) => !v) : go({ panel: panel === "ida" ? null : "ida" }))} data={{ "data-plan-ida": "", "data-tour": "pt-ida" }}>{PT_WORDS.ida}</Btn>
                {!isPhone && <Btn onClick={() => pdf(series)} title={PT_WORDS.pdfTitle} data={{ "data-plan-pdf": "", "data-tour": "pt-pdf" }}>{PT_WORDS.pdf}</Btn>}
                <div className="relative">
                  <Btn small={isPhone} onClick={() => setMenu((v) => !v)} data={{ "data-plan-more": "", "aria-expanded": String(menu), "data-tour": "pt-more" }}>{PT_WORDS.more}</Btn>
                  {menu && (
                    <div role="menu" className="absolute right-0 top-full z-20 mt-1 flex w-[230px] flex-col rounded-lg border bg-white p-1 text-[12.5px] shadow-lg" style={{ borderColor: "#D3D9E8" }} data-plan-menu>
                      {isPhone && <button role="menuitem" type="button" className="rounded-md px-2.5 py-1.5 text-left hover:bg-slate-50" onClick={() => { setMenu(false); pdf(series); }} data-plan-pdf data-tour="pt-pdf">{PT_WORDS.pdf}<span className="block text-[11px]" style={{ color: MUTED }}>{PT_WORDS.pdfTitle}</span></button>}
                      <button role="menuitem" type="button" disabled={busy === "run"} className="rounded-md px-2.5 py-1.5 text-left hover:bg-slate-50 disabled:opacity-50" onClick={() => { setMenu(false); runAgain(); }} data-sbp-run-again>{PT_WORDS.runAgain}<span className="block text-[11px]" style={{ color: MUTED }}>{BP_WORDS.runAgainNote}</span></button>
                      <button role="menuitem" type="button" className="rounded-md px-2.5 py-1.5 text-left hover:bg-slate-50" onClick={() => { setMenu(false); go({ panel: "counted" }); }} data-plan-counted>{PT_WORDS.counted}</button>
                      <Link role="menuitem" to={piece ? oldStrategyRoute(piece) : OLD_PLAN_ROUTE} className="rounded-md px-2.5 py-1.5 text-left hover:bg-slate-50" style={{ color: INK }} data-plan-old>{piece ? PT_WORDS.oldStrategy : PT_WORDS.oldPage}</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {planRow?.status === "draft" && (notNow
              ? <div className="flex flex-wrap items-center gap-2 text-[12.5px]" data-sbp-not-now-note><span style={{ color: MUTED }}>{BP_WORDS.notNowNote}</span><Btn small onClick={() => setNotNow(false)} data={{ "data-sbp-decide-now": "" }}>{BP_WORDS.decideNow}</Btn></div>
              : <div className="flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: MUTED }} data-sbp-approve-row><span>{BP_WORDS.approveNote}</span><Btn small onClick={() => ask(`${BP_WORDS.change} in my ${BP_WORDS.title(year)}: `)} data={{ "data-sbp-change-plan": "" }}>{BP_WORDS.change}</Btn><Btn small onClick={() => setNotNow(true)} data={{ "data-sbp-not-now": "" }}>{BP_WORDS.notNow}</Btn></div>)}
            <div role="group" aria-label="Plan" className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:thin]" data-plan-pills data-tour="pt-pills">
              {pills.map((p) => {
                const on = p.key === plan;
                return (
                  <button key={p.key} type="button" aria-pressed={on} onClick={() => go({ plan: p.key, sub: null, panel: panel === "interview" ? null : panel }, { push: true })} data-plan-pill={p.key} data-focus={p.focus || ""}
                    className={`inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] font-semibold ${!on && p.focus && p.focus !== "focus" ? "opacity-70" : ""}`} style={on ? { background: UV, borderColor: UV, color: "#fff" } : { background: "#F8F9FD", borderColor: "#D3D9E8", color: INK }}>
                    {p.label}{p.focus && <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: on ? "#fff" : p.focus === "focus" ? UVT : MUTED, opacity: on ? 0.85 : 1 }}>{FOCUS_WORDS[p.focus]}</span>}
                  </button>
                );
              })}
            </div>
            <div role="tablist" aria-label="Plan sections" className="-mx-3.5 flex gap-0.5 overflow-x-auto px-2.5 [scrollbar-width:none]" data-plan-tabs-row data-tour="pt-tabs">
              {SEVEN_TABS.map((t) => {
                const on = t.key === tab;
                return (
                  <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => go({ tab: t.key === "summary" ? null : t.key, sub: null }, { push: true })} data-seven-tab={t.key}
                    className="flex-none whitespace-nowrap border-b-[2.5px] px-2.5 pb-2 pt-1.5 text-[13px] font-semibold" style={{ color: on ? UVT : MUTED, borderBottomColor: on ? UV : "transparent" }}>
                    {t.label}{t.key === "days" && waitingHere > 0 && <span className="ml-1 rounded-lg px-1.5 text-[10.5px]" style={{ background: "#EEF1F8", color: MUTED }} data-days-count>{waitingHere} waiting on you</span>}
                  </button>
                );
              })}
            </div>
          </div>
          {/* The notice bar after each action, under the tabs. */}
          {notice && <div role="status" className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200" data-sbp-notice data-notice><span>{notice}</span><button type="button" className="text-[11.5px] underline" onClick={() => setNotice(null)}>Hide</button></div>}
          <div className={idaShown && wide ? "grid items-start gap-3 min-[1180px]:grid-cols-[minmax(0,1fr)_330px]" : ""}>
            <div role="tabpanel" aria-label={tabLabel} className="flex min-w-0 flex-col gap-3" data-plan-content={tab}>
              {tab === "summary" && <SummaryTab c={c} />}
              {tab === "stand" && <StandTab c={c} at={params.get("f")} typeKey={params.get("type")} />}
              {tab === "strategy" && <StrategyTab c={c} openN={Number(params.get("open")) || null} />}
              {tab === "days" && <DaysTab c={c} />}
              {tab === "forecast" && <ForecastTab c={c} />}
              {tab === "budget" && <BudgetTab c={c} />}
              {tab === "review" && <ReviewTab c={c} />}
            </div>
            {/* Ask IDA beside the plan on a wide screen: it reads the plan and the tab that are open. */}
            {idaShown && wide && (
              <aside className="flex max-h-[calc(100dvh-150px)] min-h-[420px] min-w-0 flex-col overflow-hidden rounded-xl border bg-white min-[1180px]:sticky min-[1180px]:top-0" style={{ borderColor: LINE }} aria-label={PT_WORDS.ida} data-plan-ida-panel data-tour="pt-ida-panel">
                {idaHead}{idaChipsRow}<div className="flex min-h-0 flex-1 flex-col [&>aside]:min-h-0 [&>aside]:flex-1 [&>aside]:rounded-none [&>aside]:border-0">{idaBody}</div>
              </aside>
            )}
          </div>
          {/* On a phone: a button, and the chat as a sheet. */}
          {!wide && !idaShown && <button type="button" onClick={() => go({ panel: "ida" })} className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] right-4 z-[40] rounded-full px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg" style={{ background: UV }} data-plan-ida-fab>{PT_WORDS.ida}</button>}
          {!wide && idaShown && (
            <div className="fixed inset-0 z-[9000] flex items-end" role="dialog" aria-modal="true" aria-label={PT_WORDS.ida} data-plan-panel="ida">
              <button type="button" aria-label={PT_WORDS.close} tabIndex={-1} onClick={closeIda} className="absolute inset-0 h-full w-full cursor-default bg-black/30" />
              <aside className="relative flex h-[78dvh] w-full flex-col overflow-hidden rounded-t-2xl border bg-white shadow-2xl" style={{ borderColor: "#D3D9E8" }} data-plan-ida-panel>
                {idaHead}{idaChipsRow}<div className="flex min-h-0 flex-1 flex-col [&>aside]:min-h-0 [&>aside]:flex-1 [&>aside]:rounded-none [&>aside]:border-0">{idaBody}</div>
              </aside>
            </div>
          )}

          <SidePanel open={panel === "needs"} title={PT_WORDS.needs} sub={PT_WORDS.needsSub} onClose={() => go({ panel: null })} data="needs">
            {needsN === 0 && <p className="m-0 text-[13px]" style={{ color: MUTED }} data-plan-needs-empty>{PT_WORDS.needsEmpty}</p>}
            {needs.map((n) => (
              <div key={n.key} className="flex flex-col gap-1.5 rounded-[10px] border px-3 py-2.5 text-[12.5px]" style={{ borderColor: LINE }} data-plan-need={n.kind} data-need-plan={n.plan}>
                <b style={{ color: INK }}>{n.title}</b>
                <span className="text-[11.5px]" style={{ color: MUTED }} data-need-from>From {n.from}</span>
                <div className="flex flex-wrap gap-1.5">
                  {n.kind === "plan" && <Btn small primary disabled={busy === "approve"} onClick={() => void doing("approve", () => approveBusinessPlan(lumen, n.id as string), HOME_WORDS.approved)} data={{ "data-need-approve": n.kind }}>{BP_WORDS.approve}</Btn>}
                  {n.kind === "step" && <Btn small primary disabled={busy === `step:${n.id}`} onClick={() => void doing(`step:${n.id}`, () => decideStep(lumen, n.id as string, { action: "approve" }), "Approved. It went to the manager who does it.")} data={{ "data-need-approve": n.kind }}>{BP_WORDS.approve}</Btn>}
                  {n.kind === "update" && <Btn small primary disabled={busy === `update:${n.id}`} onClick={() => void doing(`update:${n.id}`, () => decideUpdate(lumen, n.id as string, { action: "approve" }), "Approved. It is in that strategy's Changes as a new version.")} data={{ "data-need-approve": n.kind }}>{BP_WORDS.approve}</Btn>}
                  {n.kind === "change" && <Btn small primary disabled={mgrBusy} onClick={() => act(n.plan as Piece, `changes/${n.id}/decide`, { decision: "approve" })} data={{ "data-need-approve": n.kind }}>{BP_WORDS.approve}</Btn>}
                  {n.kind === "task" && n.route && <Link to={n.route} className="whitespace-nowrap rounded-lg border px-2.5 py-1 text-[12px] font-semibold text-white" style={{ background: UV, borderColor: UV }} data-need-open>Open</Link>}
                  {n.where && <Btn small onClick={() => go({ plan: n.where!.plan, tab: n.where!.tab, sub: n.where!.sub || null, panel: null }, { push: true })} data={{ "data-need-where": "" }}>{PT_WORDS.openWhere}</Btn>}
                  <Btn small onClick={() => { setLater((m) => ({ ...m, [n.key]: true })); setNotice("Off this list for now. It still waits for you, and comes back when you open the plan again."); }} data={{ "data-need-later": "" }}>{PT_WORDS.notNow}</Btn>
                </div>
              </div>
            ))}
            {/* Each strategy's week, grouped by plan: Approve the week at the top, the usage line, the ARGUS warning, each
                line's Approve / Change / Skip, IDA suggests and the plan asks, as the strategy pages drew them. */}
            {SERIES_ORDER.map((p) => {
              const d = mgr[p];
              const n = d?.needsYou;
              if (!d?.enabled || d.soon || !n || !(n.weekId || (n.items || []).length || (n.planAsks || []).length || n.suggestion)) return null;
              return (
                <div key={p} className="flex flex-col gap-1.5" data-plan-need-week={p}>
                  <div className="flex items-center justify-between gap-2"><b className="text-[12.5px]" style={{ color: INK }}>{PLAN_SHORT[p]}: this week</b><LinkBtn onClick={() => go({ plan: p, tab: "days", sub: null, panel: null }, { push: true })}>{PT_WORDS.openWhere} ›</LinkBtn></div>
                  <NeedsYouTab data={d} busy={mgrBusy} act={(path, body) => act(p, path, body)} go={(nx) => go(nx.tab === "adjustments" ? { plan: p, tab: "strategy", sub: "changes", panel: null } : { plan: p, tab: "strategy", sub: "who", panel: null })} />
                </div>
              );
            })}
            <p className="m-0 rounded-lg px-2.5 py-1.5 text-[11.5px]" style={{ background: TINT, color: INK }}>Approving here is the same yes as on the tab it came from. Nothing changes a price, a discount or spend without asking you once more.</p>
          </SidePanel>

          <SidePanel open={panel === "counted"} title={PT_WORDS.counted} sub={BP_WORDS.countedSub} onClose={() => go({ panel: null })} data="counted">
            <CountedTab page={page} profit={profit} reload={loadProfit} put={stella.put} say={setNotice} />
          </SidePanel>
        </div>
      );
    }}</AllSeries>
  );
}

export default PlanTabsPage;
