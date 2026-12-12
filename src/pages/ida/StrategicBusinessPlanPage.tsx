// StrategicBusinessPlanPage - Ask IDA > Strategic Business Plan: the IDA Business Manager's report (approved by Brandon
// 17 Nov 2026 with all 14 Recommended answers: walks/MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17 section 2, built row for
// row; scope SCOPE_STRATEGIC_BUSINESS_PLAN_2026-11-17 sections 2, 5 and 6; contract projects/BUILD_SBP_CONTRACT_2026-11-18).
//
//   head      Ask IDA > Strategic Business Plan; "<year> Strategic Business Plan" with "What do we do next year, and why?";
//             The plan | How it's counted | History
//   slicer    Year; Your focus (the Focus pieces, Change); the plan's status, version, when it was written, the period
//   buttons   Approve the plan, Change something, Not now (the managers' Not now: the plan waits, nothing is sent)
//   report    Where the business stands (the summary, the privacy line); the cards; What each kind of job really earns
//             (the Profit Analyst's ranking, a row opens One job type); Your actionable plan (the Profit plan's Your plan,
//             moved here with every button: Approve / Skip with a reason / Change / Undo / Mark it done with a second yes;
//             last month's steps); The four strategies; What IDA found, one verdict each, with her downstream notes;
//             Updates to the platforms (was / now / why; Approve / Change something / note / Decline); Your focus;
//             Not read; Run again
//   beside    her chat (the Ask IDA chat itself, drawn by AskArgusPage beside this report with the Business Manager's
//             starter: question 2 A)
//   tabs      How it's counted (moved from the Profit plan: one place, read by all) and History (your decisions, the version)
//
// THE PAGE IS BROKEN DOWN INTO FOUR VIEWS (22 Nov 2026; Brandon: "there is too much on the business plan page, it needs
// broken down so that I can see the plan and it opens the document then I can see where we stand with our plan and
// what's going well and what needs improving"; 19 Nov: "only doing the top five doing well/needs you and opens to a
// full report"). Scope SCOPE_STRATEGY_REPORT_LAYOUT_2026-11-19 + mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20 v6.
// The address remembers the view (?show=):
//
//   (none)    THE SUMMARY, top to bottom and nothing else: the header (the plan's name, its status, Open the plan,
//             Work on it with IDA); Where we stand in one or two sentences; the headline numbers; Going well and Needs
//             improving, the top five each by money at stake (a row opens the full report at that finding); Open the
//             full report.
//   full      THE FULL REPORT: everything the page showed before (listed above), unchanged, with Back to the summary.
//   doc       THE PLAN, a binder document (components/ida/PlanBinder.tsx): Summary, Where you stand, each strategy,
//             Month by month, Check-ins; Approve the plan / Change something / Download PDF.
//   work      the interview inside the plan (drawn by AskArgusPage with components/ida/PlanWork.tsx).
// Gate D: every feature of the old page has a home in the full report or the document (test/sbp-plan-page-parity).
//
// IDA Ultra only (question 14): without it the page says what it is and how to get it, in the managers' words
// ("comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade"). Behind VITE_IDA_MANAGERS like the managers.
// No stubbed data: a failed read shows its error; an empty plan says so and offers Run it now.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useJobWriter } from "../../hooks/useTeam";
import { agentRoute } from "../../lib/team";
import { openAskArgus } from "../../lib/askArgusOpen";
import { ULTRA_UPGRADE_ROUTE, money, profitState, rankingRows, barWidth, numOrDash, daysOrDash, sureLine, type ProfitPayload, type ProfitSettings } from "../../lib/profitPlan";
import { MANAGER_NAMES } from "../../lib/managerNames";
import { Counted, JobsWithoutService, OneType } from "../stella/ProfitPlanPage";
import {
  BP_TABS, BP_WORDS, FOCUS_CHOICES, FOCUS_WORDS, OFFER_WORDS, PIECE_COLOR, PIECE_LABEL, SMALL_WORDS, smallRuleShort, STATUS_WORDS, STEP_SKIP_REASONS, offerPatch, smallAccountRows,
  approveBusinessPlan, bpTabFrom, decideStep, decideUpdate, decisionLine, defaultPlanYear, focusMeaning, focusSummary, getBusinessPlan,
  movementLine, noteWho, notReadWords, planStamp, planYears, refusalWords, runBusinessPlan, setPieceFocus, statusTone, stepButtons, stepChangeStarter,
  stepPill, strategyLine, strategyMeta, updateChangeStarter, verdictPill, verdictTone, waitingUpdates, whoName, worthWords,
  type BusinessPlanPage, type Finding, type Focus, type ManagerOffer, type Piece, type SmallAccounts, type PlanApi, type PlanDecision, type PlanStep, type PlatformUpdate, type Strategy, START_WORDS, versionLineOf, SERIES_ORDER, type StartRow, type PlanPart,
} from "../../lib/businessPlan";
import { FLOW_STARTER_FOR as FLOW_STARTER } from "../../lib/strategyFlow";
import { PLAN_HEADLINES, PLAN_PAGE_WORDS, PLAN_PERIOD_WORDS, REPORT_WORDS, findingAnchor, headlineCards, planInside, planShowFrom, standLines } from "../../lib/reportLayout";
import { HOME_WORDS, getPlanHome, type PlanHome } from "../../lib/planHome";
import { BackToSummary, HeadlineRow, MoreBar, TopFive } from "../../components/ida/ReportSummary";
import { PhonePanes, PhoneStepper } from "../../components/ida/planTabs/parts";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { PlanBinder } from "../../components/ida/PlanBinder";
import { PlanMode } from "../../components/ida/PlanWork";
import { withOld } from "../../lib/planTabs";

const INK = "#0B1020";
const MUTED = "#5A6478";
const LINE = "#E2E6F0";
const UV = "#8B3DFF";
const UVT = "#7A36E0";
const TINT = "rgba(139,61,255,.08)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const TONES: Record<string, { bg: string; fg: string }> = {
  ok: { bg: "rgba(22,163,74,.10)", fg: "#15803D" },
  warn: { bg: "rgba(217,119,6,.12)", fg: "#B45309" },
  bad: { bg: "rgba(220,38,38,.10)", fg: "#B91C1C" },
  gray: { bg: "#EEF1F8", fg: "#5A6478" },
  uv: { bg: TINT, fg: UVT },
};

export function Pill({ tone, children, data }: { tone: keyof typeof TONES; children: ReactNode; data?: Record<string, string> }) {
  const t = TONES[tone] || TONES.gray;
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-px text-[11.5px] font-semibold" style={{ background: t.bg, color: t.fg }} {...data}>{children}</span>;
}
export function PiecePill({ piece }: { piece: Piece | "ida" }) {
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-px text-[11.5px] font-semibold" style={{ background: `${PIECE_COLOR[piece]}22`, color: piece === "oliver" ? "#1A3A4A" : PIECE_COLOR[piece] }} data-piece={piece}>{PIECE_LABEL[piece]}</span>;
}
export function WhoPill({ who }: { who: Piece | "ida" }) {
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-px text-[11.5px] font-semibold" style={{ background: `${PIECE_COLOR[who]}22`, color: who === "oliver" ? "#1A3A4A" : who === "ida" ? UVT : PIECE_COLOR[who] }} data-who={who}>{whoName(who)}</span>;
}
function Btn({ children, onClick, primary, disabled, data, small }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; data?: Record<string, string>; small?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} {...data}
      className={`whitespace-nowrap rounded-lg border font-semibold disabled:opacity-50 ${small ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]"}`}
      style={primary ? { background: UV, borderColor: UV, color: "#fff" } : { background: "#fff", borderColor: "#D6DCEB", color: INK }}>
      {children}
    </button>
  );
}
function Box({ title, right, children, data, tour, fresh }: { title?: ReactNode; right?: ReactNode; children: ReactNode; data?: Record<string, string>; tour?: string; fresh?: boolean }) {
  return (
    <section className="flex min-w-0 flex-col gap-2.5 rounded-xl border bg-white px-4 py-3" style={{ borderColor: fresh ? "#22C3D6" : LINE }} data-tour={tour} {...data}>
      {(title || right) && <div className="flex flex-wrap items-baseline justify-between gap-2">{title && <h3 className="m-0 text-[15px] font-bold" style={{ color: INK }}>{title}</h3>}{right}</div>}
      {children}
    </section>
  );
}

export interface StrategicBusinessPlanPageProps {
  /** Her chat beside the report (AskArgusPage passes the Ask IDA chat; question 2 A). */
  chat?: ReactNode;
  /** Ask in that chat (Change something, a step's Change). Without it, the Ask IDA panel opens on a new chat. */
  onAsk?: (text: string) => void;
  /** Start / Continue in chat / Open the interview: opens that strategy's OWN chat in the regular Ask IDA chat (approved
   *  mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20 decision 1). Left out: the starter is asked in a new chat. */
  onInterview?: (row: { piece: Piece; name: string }, year: number) => void;
  /** Work on it with IDA: the interview inside the plan (one strategy, or wherever the plan is). `fill` starts the
   *  owner's words in its box (Change something); nothing is sent for them. */
  onWork?: (piece: Piece | null, fill?: string | null) => void;
}

export function StrategicBusinessPlanPage({ chat, onAsk, onInterview, onWork }: StrategicBusinessPlanPageProps) {
  const lumen = useSparkApi() as unknown as PlanApi & { ready: boolean };
  const stella = useStellaApi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = bpTabFrom(params.get("tab"));
  const typeKey = params.get("type");
  // What the page shows. How it's counted, History and One job type are parts of the full report.
  const asked = planShowFrom(params.get("show"));
  const show = asked === "doc" ? "doc" : asked === "full" || tab !== "plan" || !!typeKey ? "full" : "summary";
  const section = params.get("sec");
  const at = params.get("f");
  const yearParam = Number(params.get("year")) || null;
  const [page, setPage] = useState<BusinessPlanPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notNow, setNotNow] = useState(false);
  const [profit, setProfit] = useState<ProfitPayload | null>(null);
  const { isLockedOnRail } = useProductAccess();
  // Choosing Focus while that manager is off: LUMEN's offer to switch it on (17 Nov 2026, item 6). It asks; only
  // the owner's click switches it, through the role's own write (the same one Settings > IDA > Agents uses).
  const [offer, setOffer] = useState<ManagerOffer | null>(null);
  const [offerRefusal, setOfferRefusal] = useState<string | null>(null);
  const writer = useJobWriter();
  const pickFocus = async (s: Strategy, f: Focus) => {
    setOfferRefusal(null);
    await doing(`focus:${s.piece}`, async () => {
      const r = await setPieceFocus(lumen, s.piece, f);
      setOffer(f === "focus" ? r.managerOffer ?? null : null);
    }, `${s.strategyName}: ${FOCUS_WORDS[f]}.`);
  };
  const switchManagerOn = async () => {
    if (!offer) return;
    const out = await writer.write({ job_key: offer.role, display_name: offer.managerName, enabled: false, mode: "review" }, offerPatch());
    if (out.ok) { setNotice(OFFER_WORDS.switched(offer.managerName)); setOffer(null); setOfferRefusal(null); }
    else setOfferRefusal(out.words);
  };

  const ask = useCallback((text: string) => { if (onAsk) onAsk(text); else openAskArgus({ newChat: true, message: text }); }, [onAsk]);
  const year = yearParam || page?.plan?.year || defaultPlanYear();

  const load = useCallback(() => {
    if (!lumen.ready) return;
    getBusinessPlan(lumen, yearParam)
      .then((r) => { setPage(r); setError(null); })
      .catch((e: unknown) => { setPage(null); setError(refusalWords(e, BP_WORDS.readFailed)); });
  }, [lumen, yearParam]);
  useEffect(() => { load(); }, [load]);
  // The Profit Analyst's ranking and How it's counted (oliver-api /profit-plan): the engine stays in STELLA (question 5 A).
  const loadProfit = useCallback(() => {
    if (!stella.ready) return;
    stella.get<ProfitPayload>("/profit-plan").then(setProfit).catch(() => setProfit(null));
  }, [stella]);
  useEffect(() => { if (page?.gate?.ultra) loadProfit(); }, [page?.gate?.ultra, loadProfit]);

  // A view is a place: Open the full report, Open the plan and a section each add a step the browser's Back undoes.
  const go = (next: Record<string, string | null>, opts: { push?: boolean } = {}) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null) p.delete(k); else p.set(k, v); }
    setParams(p, { replace: !opts.push });
  };
  // The plan as a document (LUMEN /il/business-plan/home): read when the document is opened.
  const [home, setHome] = useState<PlanHome | null>(null);
  const [homeError, setHomeError] = useState<string | null>(null);
  const loadHome = useCallback(() => {
    if (!lumen.ready) return;
    getPlanHome(lumen, yearParam || defaultPlanYear()).then((h) => { setHome(h); setHomeError(null); }).catch((e: unknown) => { setHome(null); setHomeError(refusalWords(e, HOME_WORDS.loadFailed)); });
  }, [lumen, yearParam]);
  useEffect(() => { if (show === "doc") loadHome(); }, [show, loadHome]);
  const work = (piece: Piece | null, fill?: string | null) => {
    if (onWork) onWork(piece, fill);
    else go({ show: "work", piece: piece || null, sec: null, f: null }, { push: true });
  };
  // Another view starts at its top (the summary, the full report, the document and a section are each their own screen).
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (at) return;
    for (let n: HTMLElement | null = top.current; n; n = n.parentElement) { if (n.scrollTop > 0) n.scrollTop = 0; }
  }, [show, section, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  // A summary row opened the full report at one finding: it is brought into view and marked.
  useEffect(() => {
    if (show !== "full" || !at || !page) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(findingAnchor(at));
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.setAttribute("data-finding-at", "");
    }, 60);
    return () => window.clearTimeout(id);
  }, [show, at, page]);
  const doing = async (key: string, fn: () => Promise<unknown>, words?: string) => {
    setBusy(key);
    try { await fn(); if (words) setNotice(words); load(); }
    catch (e) { setNotice(refusalWords(e)); }
    finally { setBusy(null); }
  };

  const plan = page?.plan || null;
  const stand = standLines(plan?.summary);
  // THE SUMMARY'S HEADER (and the document's): the plan's name, its status, and the two ways in.
  const shortHead = (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2" data-sbp-head={show}>
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="truncate text-[11.5px] text-slate-500" data-sbp-crumb>
          <span>Ask IDA</span><span className="mx-1.5 text-slate-300">›</span><b className="font-semibold text-slate-700">{BP_WORDS.crumb}</b>
        </nav>
        <h1 className="m-0 mt-px text-[19px] font-semibold leading-6 tracking-tight text-slate-900" data-sbp-title>
          {BP_WORDS.title(year)}<em className="ml-2.5 text-[12.5px] font-normal not-italic text-slate-500" data-sbp-status>{page?.gate?.ultra ? PLAN_PAGE_WORDS.status(plan && (plan.summary || plan.runId) ? plan : null) : BP_WORDS.question}</em>
        </h1>
      </div>
      {page?.gate?.ultra && (show === "doc"
        ? <PlanMode mode="plan" onPlan={() => undefined} onWork={() => work(null)} />
        : <div className="flex flex-shrink-0 flex-wrap gap-2" data-sbp-doors data-tour="sbp-doors">
            <Btn primary onClick={() => go({ show: "doc", sec: null, f: null }, { push: true })} data={{ "data-sbp-open-plan": "" }}>{PLAN_PAGE_WORDS.openPlan}</Btn>
            <Btn onClick={() => work(null)} data={{ "data-sbp-work": "" }}>{PLAN_PAGE_WORDS.work}</Btn>
          </div>)}
    </div>
  );
  const head = (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="truncate text-[11.5px] text-slate-500" data-sbp-crumb>
          <span>Ask IDA</span><span className="mx-1.5 text-slate-300">›</span><b className="font-semibold text-slate-700">{BP_WORDS.crumb}</b>
        </nav>
        <h1 className="m-0 mt-px text-[19px] font-semibold leading-6 tracking-tight text-slate-900" data-sbp-title>
          {BP_WORDS.title(year)}<em className="ml-2.5 text-[12.5px] font-normal not-italic text-slate-500">{BP_WORDS.question}</em>
        </h1>
      </div>
      <div role="tablist" aria-label={BP_WORDS.crumb} data-tour="sbp-tabs" className="flex flex-shrink-0 gap-0.5 rounded-[9px] border bg-white p-[3px]" style={{ borderColor: LINE }}>
        {BP_TABS.map((t) => {
          const on = tab === t.key;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} data-sbp-tab={t.key} onClick={() => go({ tab: t.key === "plan" ? null : t.key, type: null, show: "full" })}
              className="rounded-md px-3 py-[5px] text-[13px] font-medium" style={on ? { background: INK, color: "#fff" } : { color: "#475569" }}>{t.label}</button>
          );
        })}
      </div>
    </div>
  );

  let body: ReactNode = null;
  if (error) body = <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200" data-sbp-error>{error}</div>;
  else if (!page) body = <p className="text-[13px]" style={{ color: MUTED }} role="status">Loading your {BP_WORDS.crumb}...</p>;
  else if (!page.gate?.ultra) body = <LockedBox words={page.gate?.lockedWords || null} onUpgrade={() => navigate(ULTRA_UPGRADE_ROUTE)} />;
  else if (show === "summary") {
    const ran = !!plan && (page.findings || []).length > 0;
    body = (
      <div className="flex flex-col gap-3" data-sbp-summary data-tour="sbp-summary">
        {/* 2. Where we stand: one or two sentences of the plan's own summary. */}
        <div className="flex flex-col gap-1 rounded-r-xl border-l-4 px-4 py-2.5" style={{ borderColor: UV, background: TINT }} data-tour="sbp-stands" data-sbp-stands>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: UVT }}>{PLAN_PAGE_WORDS.standTitle}</div>
          {stand.headline ? (
            <>
              <p className="m-0 text-[14px]" style={{ color: INK }} data-sbp-stand-headline><b>{stand.headline}</b></p>
              {stand.lines.map((l) => <p key={l} className="m-0 text-[12.5px]" style={{ color: INK }} data-sbp-stand-line>{l}</p>)}
            </>
          ) : <p className="m-0 text-[13px]" style={{ color: MUTED }} data-sbp-stand-empty>{plan ? PLAN_PAGE_WORDS.standEmpty : PLAN_PAGE_WORDS.noRun}</p>}
        </div>
        {ran && (
          <>
            {/* 3. The headline numbers. */}
            <HeadlineRow cards={headlineCards(PLAN_HEADLINES, page.findings)} />
            <p className="m-0 text-[12px]" style={{ color: MUTED }} data-sbp-period>{PLAN_PERIOD_WORDS}{planStamp(page) ? ` ${planStamp(page)}.` : ""}</p>
            {/* 4. Going well and Needs improving: the top five each, by money at stake. */}
            <TopFive findings={page.findings} wellTitle={REPORT_WORDS.planWell} focusTitle={REPORT_WORDS.planFocus} pieceLabel={(f) => PIECE_LABEL[f.piece]} onOpen={(key) => go({ show: "full", f: key }, { push: true })} />
          </>
        )}
        {/* 5. Everything else lives in the full report. */}
        <MoreBar inside={planInside({ findings: (page.findings || []).length, steps: (page.steps || []).length, updates: waitingUpdates(page) })} onOpen={() => go({ show: "full", f: null }, { push: true })} />
      </div>
    );
  } else if (show === "doc") {
    body = (
      <div className="flex flex-col gap-3" data-sbp-doc>
        <BackToSummary onBack={() => go({ show: null, sec: null })} />
        {homeError && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200">{homeError}</div>}
        {!home && !homeError && <p className="text-[13px]" style={{ color: MUTED }} role="status">Opening your plan...</p>}
        {home?.document && (
          <PlanBinder doc={home.document} section={section} onSection={(key) => go({ sec: key === "summary" ? null : key })} busy={busy === "approve"}
            onApprove={() => { if (home.document.planId) void doing("approve", async () => { await approveBusinessPlan(lumen, home.document.planId as string); loadHome(); }, HOME_WORDS.approved); }}
            onChange={() => work(null, `${BP_WORDS.change} in my ${BP_WORDS.title(year)}: `)}
            onWork={(piece) => work(piece)} />
        )}
      </div>
    );
  }
  else if (tab === "counted") body = <CountedTab page={page} profit={profit} reload={loadProfit} put={stella.put} say={setNotice} />;
  else if (tab === "history") body = <HistoryTab page={page} />;
  else if (typeKey && profit && profitState(profit) === "ready") {
    body = (
      <div className="flex flex-col gap-2" data-sbp-one-type>
        <div><button type="button" className="text-[12.5px] font-semibold underline" style={{ color: UVT }} onClick={() => go({ type: null })} data-sbp-back>Back to the plan</button></div>
        <OneType d={profit} typeKey={typeKey} onPick={(k) => go({ type: k })} onCounted={() => go({ tab: "counted", type: null })} />
      </div>
    );
  } else {
    body = (
      <>
        <div className="flex min-h-[42px] flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[10px] border bg-white px-2.5 py-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-tour="sbp-slicer">
          <span className="flex items-center gap-1.5"><span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Year</span>
            {planYears().map((y) => <button key={y} type="button" aria-pressed={year === y} data-sbp-year={y} onClick={() => go({ year: String(y) })} className="rounded-md border px-2 text-[12px]" style={{ borderColor: LINE, fontWeight: year === y ? 700 : 400, background: year === y ? INK : "#fff", color: year === y ? "#fff" : INK }}>{y}</button>)}
          </span>
          <span data-sbp-focus-summary><span className="mr-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">{BP_WORDS.focusTitle}</span>{focusSummary(page.strategies)} <a href="#sbp-focus" className="underline" style={{ color: UVT }}>{BP_WORDS.focusChange}</a></span>
          {planStamp(page) && <span style={{ color: MUTED }} data-sbp-stamp>{planStamp(page)}</span>}
        </div>
        {plan && plan.status === "draft" && (notNow
          ? <div className="flex flex-wrap items-center gap-2 text-[12.5px]" data-sbp-not-now-note><span style={{ color: MUTED }}>{BP_WORDS.notNowNote}</span><Btn small onClick={() => setNotNow(false)} data={{ "data-sbp-decide-now": "" }}>{BP_WORDS.decideNow}</Btn></div>
          : <div className="flex flex-wrap items-center gap-2" data-tour="sbp-approve">
              <Btn primary disabled={busy === "approve"} onClick={() => void doing("approve", () => approveBusinessPlan(lumen, plan.id), "Approved. Each step and each update still waits for its own yes.")} data={{ "data-sbp-approve-plan": "" }}>{BP_WORDS.approvePlan}</Btn>
              <Btn onClick={() => ask(`${BP_WORDS.change} in my ${BP_WORDS.title(plan.year)}`)} data={{ "data-sbp-change-plan": "" }}>{BP_WORDS.change}</Btn>
              <Btn onClick={() => setNotNow(true)} data={{ "data-sbp-not-now": "" }}>{BP_WORDS.notNow}</Btn>
              <span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.approveNote}</span>
            </div>)}
        <div className={chat ? "grid items-start gap-4 min-[1180px]:grid-cols-[minmax(0,1fr)_340px]" : ""}>
          <div className="flex min-w-0 flex-col gap-3.5" data-sbp-report>
            {/* THE CONSULTANT FLOW (decision 2 A): the page starts with the four strategies and their interviews; no plan
                word is written before the owner answers, unless they press "Write it from my data only". */}
            <StartBox year={year} rows={page.start || []} hasPlan={!!plan} busy={busy === "run"} onStart={(r) => (onInterview ? onInterview(r, year) : onWork ? onWork(r.piece) : ask(FLOW_STARTER(year, r)))}
              onDataOnly={() => void doing("run", () => runBusinessPlan(lumen), "Done. Written from your data only, before your interview.")} />
            {!plan ? null : (
              <>
                <Stands page={page} profit={profit} />
                <PartsBox parts={page.parts || null} paths={Object.fromEntries(page.strategies.map((s) => [s.piece, withOld(s.path, params.get("old") === "1")]))} />
                <JobsEarn profit={profit} onType={(k) => go({ type: k })} />
                <StepsBox steps={page.steps} decisions={page.decisions} busy={busy}
                  onDecide={(s, body) => void doing(`step:${s.id}`, () => decideStep(lumen, s.id, body))}
                  onChange={(s) => ask(stepChangeStarter(s))} />
                <StrategiesBox strategies={page.strategies.map((s) => ({ ...s, path: withOld(s.path, params.get("old") === "1") }))} findings={page.findings} />
                <FindingsBox findings={page.findings} />
                <SmallAccounts small={page.smallAccounts ?? null} ruleOnly />
                <UpdatesBox updates={page.updates} busy={busy}
                  onDecide={(u, body) => void doing(`update:${u.id}`, () => decideUpdate(lumen, u.id, body))}
                  onChange={(u) => ask(updateChangeStarter(u))} />
              </>
            )}
            <FocusBox strategies={page.strategies} busy={busy} hasNot={(p) => isLockedOnRail(p) === true}
              onPick={(s, f) => void pickFocus(s, f)} />
            <ManagerOfferBox offer={offer} busy={!!offer && writer.busy === offer.role} refusal={offerRefusal} onYes={() => void switchManagerOn()}
              onNo={() => { if (offer) setNotice(OFFER_WORDS.kept(offer.managerName)); setOffer(null); setOfferRefusal(null); }} />
            {(page.notRead || []).length > 0 && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-sbp-not-read><b>{BP_WORDS.notRead}:</b> {notReadWords(page.notRead)}</p>}
            {plan && (
              <div className="flex flex-wrap items-center gap-2" data-tour="sbp-run-again">
                <Btn disabled={busy === "run"} onClick={() => void doing("run", () => runBusinessPlan(lumen), "Done. The five reports were written again from one set of numbers.")} data={{ "data-sbp-run-again": "" }}>{BP_WORDS.runAgain}</Btn>
                <span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.runAgainNote}</span>
              </div>
            )}
          </div>
          {chat}
        </div>
      </>
    );
  }

  const full = show === "full" && !!page?.gate?.ultra && !error;
  return (
    <div ref={top} className="flex flex-col gap-3" data-strategic-business-plan data-sbp-show={show} data-tour="sbp-page">
      {full && <BackToSummary onBack={() => go({ show: null, tab: null, type: null, f: null })} />}
      {full ? head : shortHead}
      {notice && <div role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200" data-sbp-notice>{notice}</div>}
      {body}
    </div>
  );
}

export function LockedBox({ words, onUpgrade }: { words: string | null; onUpgrade: () => void }) {
  return (
    <Box data={{ "data-sbp-locked": "" }}>
      <div><Pill tone="gray">IDA Ultra</Pill></div>
      <p className="m-0 text-[13px]" style={{ color: INK }}>{BP_WORDS.lockedWhat}</p>
      <p className="m-0 text-[13px] font-semibold" style={{ color: INK }}>{words || BP_WORDS.lockedLine}</p>
      <div><Btn primary onClick={onUpgrade} data={{ "data-sbp-upgrade": "" }}>{BP_WORDS.lockedButton}</Btn></div>
    </Box>
  );
}

/**
 * The four strategies to start (approved mockup section 1, decision 2 A). Start opens the interview IN THE CHAT (the
 * chat beside this page, or Ask IDA): one card at a time. No AI is called by this box. The small link "Write it from
 * my data only" is today's run, labeled as written before the interview.
 */
export function StartBox({ year, rows, hasPlan, busy, onStart, onDataOnly }: { year: number; rows: StartRow[]; hasPlan: boolean; busy: boolean; onStart: (r: StartRow) => void; onDataOnly: () => void }) {
  if (!rows.length) return null;
  return (
    <Box title={START_WORDS.title(year)} data={{ "data-sbp-start": "" }} tour="sbp-start" fresh={!hasPlan}>
      <p className="m-0 text-[13px]" style={{ color: INK }}>{START_WORDS.intro}</p>
      {rows.map((r) => (
        <div key={r.piece} className="flex flex-wrap items-center gap-2 border-t pt-2" style={{ borderColor: LINE }} data-sbp-start-row={r.piece} data-state={r.state}>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-semibold" style={{ color: INK }}>{r.name} <span className="ml-1 text-[11px] font-semibold" style={{ color: PIECE_COLOR[r.piece] }}>{r.agent}</span></div>
            <div className="text-[12px]" style={{ color: MUTED }}>{r.words} · {FOCUS_WORDS[r.focus]}{r.focus === "watch" ? ": interview, where you are and your goal only" : ""}</div>
          </div>
          {r.live
            ? <Btn primary={r.state !== "written"} small onClick={() => onStart(r)} data={{ "data-sbp-start-interview": r.piece }}>{r.state === "not_started" ? START_WORDS.start : r.state === "written" ? START_WORDS.again : START_WORDS.go}</Btn>
            : <span className="rounded-full border px-2 py-px text-[11.5px]" style={{ borderColor: LINE, color: MUTED }} data-sbp-start-soon>{START_WORDS.soon}</span>}
        </div>
      ))}
      {!hasPlan && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-2 text-[12px]" style={{ borderColor: LINE, color: MUTED }}>
          <button type="button" className="underline disabled:opacity-50" disabled={busy} onClick={onDataOnly} data-sbp-run-first data-sbp-data-only>{busy ? "Writing..." : START_WORDS.dataOnly}</button><span>{START_WORDS.dataOnlyNote}</span>
        </div>
      )}
    </Box>
  );
}

/** Each strategy's part of the plan, written from its interview: the goal, what works, the gaps, who does what. */
export function PartsBox({ parts, paths }: { parts: Partial<Record<Piece, PlanPart>> | null; paths: Record<string, string> }) {
  const list = SERIES_ORDER.map((p) => parts?.[p]).filter((p): p is PlanPart => !!p);
  if (!list.length) return null;
  return (
    <>
      {list.map((p) => (
        <Box key={p.piece} title={START_WORDS.partTitle(p.name)} data={{ "data-sbp-part": p.piece }} tour="sbp-part" right={<Link to={paths[p.piece] || "/app"} className="text-[12.5px] font-semibold underline" style={{ color: UVT }}>Open the strategy</Link>}>
          {p.goal && <p className="m-0 text-[13.5px] font-semibold" style={{ color: INK }} data-sbp-part-goal>{p.goal}</p>}
          {p.recommended && <p className="m-0 text-[12.5px]" style={{ color: INK }}><b>How:</b> {p.recommended.title.replace(/^[A-C]\.\s*/, "")}. {p.recommended.math}</p>}
          {p.brief && <p className="m-0 whitespace-pre-wrap text-[12.5px]" style={{ color: INK }}><b>What you told IDA:</b> {p.brief}</p>}
          {p.gaps.length > 0 && <p className="m-0 text-[12.5px]" style={{ color: INK }}><b>Gaps it closes:</b> {p.gaps.map((g) => g.title).join("; ")}.</p>}
          {p.working.length > 0 && <p className="m-0 text-[12.5px]" style={{ color: INK }}><b>What's working:</b> {p.working.map((g) => g.title).join("; ")}.</p>}
          {p.you.length > 0 && <div className="text-[12.5px]" style={{ color: INK }}><b>You</b><ul className="m-0 list-disc pl-5">{p.you.map((c) => <li key={c.title}>{c.title}{c.change ? ` (your change: ${c.change})` : ""}</li>)}</ul></div>}
          {p.ida.length > 0 && <div className="text-[12.5px]" style={{ color: INK }}><b>IDA, in your products</b><ul className="m-0 list-disc pl-5">{p.ida.map((c) => <li key={c.title}>{c.product ? `${c.product}: ` : ""}{c.title}{c.change ? ` (your change: ${c.change})` : ""}</li>)}</ul></div>}
          {p.consultant.some((c) => c.status === "asked") && <p className="m-0 text-[12.5px]" style={{ color: INK }}><b>Consultant work asked for:</b> {p.consultant.filter((c) => c.status === "asked").map((c) => c.title).join("; ")}. A quote comes first; nothing is billed without your yes.</p>}
          {p.watchOnly && <p className="m-0 text-[12px]" style={{ color: MUTED }}>On Watch: the interview, where you are and the goal only.</p>}
          <p className="m-0 text-[12px]" style={{ color: MUTED }}>{p.label}{p.checkInDay ? ` · check-in on day ${p.checkInDay} of each month` : ""}</p>
        </Box>
      ))}
    </>
  );
}

/** Where the business stands: her summary, the privacy line, how sure the numbers are; the cards. */
export function Stands({ page, profit }: { page: BusinessPlanPage; profit: ProfitPayload | null }) {
  const t = profit && profitState(profit) === "ready" ? profit.totals : null;
  const sure = profit?.sure ? sureLine(profit.sure).text : null;
  const summary = (
    <div className="flex flex-col gap-1.5 rounded-r-xl border-l-4 px-4 py-3" style={{ borderColor: UV, background: TINT }} data-tour="sbp-stands" data-sbp-stands>
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: UVT }}>{BP_WORDS.standsEyebrow}</div>
      {page.plan?.summary ? <p className="m-0 text-[13px] min-[641px]:text-[14px]" style={{ color: INK }}><b>{page.plan.summary}</b></p> : <p className="m-0 text-[13px]" style={{ color: MUTED }}>The summary is written at the next run.</p>}
      <p className="m-0 text-[11.5px]" style={{ color: MUTED }}>{page.howCounted?.privacy || BP_WORDS.privacyFallback}{sure ? ` ${sure}` : ""}</p>
    </div>
  );
  const cards = t ? (
    <div className="grid grid-cols-2 gap-2.5 min-[641px]:[grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]" data-sbp-cards>
      <Card label="Revenue, 12 months" big={money(t.revenue)} sub="paid invoices" />
      <Card label="Profit after everything" big={money(t.profit)} sub={`${Math.round(t.profitPct)}% of what you collected`} />
      <Card label="Earned per hour of all the work" big={money(t.profitPerHour, true)} sub="after selling, office and drive time" />
      <Card label="Hours of work, all in" big={`${Math.round(t.effortHours).toLocaleString("en-US")} h`} sub="crew, drive, selling, office, return visits" />
    </div>
  ) : null;
  return (
    <PhonePanes label="The business" desktop={<>{summary}{cards}</>}
      panes={[{ key: "summary", label: "Summary", node: summary }, { key: "numbers", label: "Numbers", node: cards }]} />
  );
}
function Card({ label, big, sub }: { label: string; big: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border px-3 py-2.5" style={{ borderColor: LINE, background: "#FAFBFE" }} data-sbp-card={label}>
      <span className="text-[12px] font-semibold" style={{ color: MUTED }}>{label}</span>
      <span className="text-[21px] font-bold" style={{ color: INK }}>{big}</span>
      {sub && <span className="text-[12px]" style={{ color: MUTED }}>{sub}</span>}
    </div>
  );
}

/** What each kind of job really earns: the Profit Analyst's ranking, read by the plan; a row opens One job type. */
export function JobsEarn({ profit, onType }: { profit: ProfitPayload | null; onType: (k: string) => void }) {
  const { isPhone } = useBreakpoint();
  if (!profit || profitState(profit) !== "ready") return null;
  const { ranked, tooFew } = rankingRows(profit.types);
  const max = Math.max(0, ...ranked.map((t) => t.profitPerHour));
  // A phone reads one job type at a time (Back / Next) instead of a table that scrolls sideways.
  if (isPhone) {
    const rows = [...ranked.map((x) => ({ x, few: false })), ...tooFew.map((x) => ({ x, few: true }))];
    return (
      <Box title={BP_WORDS.earnTitle} tour="sbp-earn" data={{ "data-sbp-earn": "" }}>
        <PhoneStepper rows={rows} noun="Job type" render={({ x, few }) => few ? (
          <div key={x.key} className="flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-[12.5px]" style={{ borderColor: LINE }} data-sbp-too-few={x.key}><b>{x.name}</b><span style={{ color: MUTED }}>{x.jobs} jobs: too few to judge</span></div>
        ) : (
          <div key={x.key} className="flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-[12.5px]" style={{ borderColor: LINE }} data-sbp-earn-row={x.key}>
            <button type="button" className="self-start text-left text-[13.5px] font-semibold underline-offset-2 hover:underline" style={{ color: UVT }} onClick={() => onType(x.key)} data-sbp-type-link={x.key}>{x.name}</button>
            <div className="text-[19px] font-bold" style={{ color: INK }}>{money(x.profitPerHour, true)} <span className="text-[12px] font-normal" style={{ color: MUTED }}>per hour of all the work</span></div>
            <div style={{ color: MUTED }}>{x.jobs} jobs, average price {money(x.avgPrice)}, {Number(x.crewPerJob).toFixed(1)} crew hours a job</div>
            <div style={{ color: MUTED }}>{numOrDash(x.touchesPerWin)} touches to win, {daysOrDash(x.daysToPaid)} to paid</div>
          </div>
        )} />
      </Box>
    );
  }
  return (
    <Box title={BP_WORDS.earnTitle} right={<span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.earnSub}</span>} tour="sbp-earn" data={{ "data-sbp-earn": "" }}>
      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: LINE }}>
        <table className="w-full min-w-[640px] text-[12.5px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED, background: "#FAFBFE" }}>
            <th className="px-2.5 py-1.5">Job type</th><th className="px-2.5 py-1.5 text-right">Jobs</th><th className="px-2.5 py-1.5 text-right">Avg price</th><th className="px-2.5 py-1.5 text-right">Crew hours a job</th><th className="px-2.5 py-1.5 text-right">Touches to win</th><th className="px-2.5 py-1.5 text-right">Days to paid</th><th className="px-2.5 py-1.5 text-right">Per hour of all the work</th><th className="px-2.5 py-1.5" aria-hidden="true"></th>
          </tr></thead>
          <tbody>
            {ranked.map((x) => (
              <tr key={x.key} className="border-t" style={{ borderColor: LINE }} data-sbp-earn-row={x.key}>
                <td className="px-2.5 py-1.5"><button type="button" className="text-left font-semibold underline-offset-2 hover:underline" style={{ color: UVT }} onClick={() => onType(x.key)} data-sbp-type-link={x.key}>{x.name}</button></td>
                <td className="px-2.5 py-1.5 text-right">{x.jobs}</td>
                <td className="px-2.5 py-1.5 text-right">{money(x.avgPrice)}</td>
                <td className="px-2.5 py-1.5 text-right">{Number(x.crewPerJob).toFixed(1)}</td>
                <td className="px-2.5 py-1.5 text-right">{numOrDash(x.touchesPerWin)}</td>
                <td className="px-2.5 py-1.5 text-right">{daysOrDash(x.daysToPaid)}</td>
                <td className="px-2.5 py-1.5 text-right"><b>{money(x.profitPerHour, true)}</b></td>
                <td className="w-[110px] px-2.5 py-1.5" aria-hidden="true"><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><i className="block h-full rounded-full" style={{ width: `${barWidth(x.profitPerHour, max)}%`, background: x.profitPerHour < max * 0.5 ? "#D85A30" : UV }} /></div></td>
              </tr>
            ))}
            {tooFew.map((x) => <tr key={x.key} className="border-t text-slate-400" style={{ borderColor: LINE }} data-sbp-too-few={x.key}><td className="px-2.5 py-1.5">{x.name}</td><td className="px-2.5 py-1.5 text-right">{x.jobs}</td><td className="px-2.5 py-1.5" colSpan={6}>Too few to judge</td></tr>)}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.earnOpen}</p>
    </Box>
  );
}

/**
 * Your actionable plan: the Profit plan's Your plan, moved here with every button (scope row 19): Approve, Skip with a
 * reason (the four reasons), Change (the chat beside), Undo, and Mark it done; a price, discount or spend step is done
 * only with the owner's own second yes (the 338 CHECK, ported). Last month's steps from the decisions IDA keeps.
 */
export function StepsBox({ steps, decisions, busy, onDecide, onChange }: {
  steps: PlanStep[]; decisions: PlanDecision[]; busy: string | null;
  onDecide: (s: PlanStep, body: { action: "approve" | "skip" | "undo" | "done"; reason?: string; secondYes?: boolean }) => void;
  onChange: (s: PlanStep) => void;
}) {
  const [skipping, setSkipping] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const ordered = useMemo(() => [...(steps || [])].sort((a, b) => a.rank - b.rank), [steps]);
  const lastMonth = useMemo(() => lastMonthDecisions(decisions), [decisions]);
  return (
    <Box fresh title={BP_WORDS.stepsTitle} right={<span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.stepsSub}</span>} tour="sbp-steps" data={{ "data-sbp-steps": "" }}>
      {ordered.length === 0 && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>No steps this run.</p>}
      {ordered.map((s) => {
        const worth = worthWords(s);
        const pill = stepPill(s);
        const isSkipping = s.status === "waiting" && skipping[s.id] !== undefined;
        const isBusy = busy === `step:${s.id}`;
        return (
          <div key={s.id} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3 rounded-xl border bg-white px-3.5 py-3" style={{ borderColor: s.status === "approved" ? "#A7F3D0" : LINE, opacity: s.status === "skipped" ? 0.75 : 1 }} data-sbp-step={s.id} data-sbp-step-status={s.status}>
            <span className="grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold" style={{ background: TINT, color: UVT }}>{s.rank}</span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <b className="text-[13.5px]" style={{ color: INK }}>{s.title}</b>
              <span className="text-[12.5px]" style={{ color: INK }}>{s.why}</span>
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px]" style={{ color: MUTED }}>
                {worth && <span data-sbp-worth>Worth <b style={{ color: INK }}>{worth}</b></span>}
                <span>Who <WhoPill who={s.who} /></span>
                {s.asksOnceMore && <Pill tone="warn" data={{ "data-sbp-asks-once-more": "" }}>{BP_WORDS.asksOnceMore}</Pill>}
                {s.howWeKnow && <span>How we will know: {s.howWeKnow}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pill && <Pill tone={s.status === "skipped" ? "gray" : "ok"} data={{ "data-sbp-step-pill": s.status }}>{pill}</Pill>}
                {isSkipping && (
                  <>
                    <label htmlFor={`sbp-why-${s.id}`} className="text-[12px] font-semibold">{BP_WORDS.whySkip}</label>
                    <select id={`sbp-why-${s.id}`} value={skipping[s.id]} onChange={(e) => setSkipping((m) => ({ ...m, [s.id]: e.target.value }))} className="rounded-md border px-2 py-1 text-[12px]" style={{ borderColor: LINE }} data-sbp-skip-reason>
                      {STEP_SKIP_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Btn small primary disabled={isBusy} onClick={() => { onDecide(s, { action: "skip", reason: skipping[s.id] || STEP_SKIP_REASONS[0] }); setSkipping((m) => { const n = { ...m }; delete n[s.id]; return n; }); }} data={{ "data-sbp-skip-ok": s.id }}>{BP_WORDS.skipIt}</Btn>
                    <Btn small onClick={() => setSkipping((m) => { const n = { ...m }; delete n[s.id]; return n; })} data={{ "data-sbp-skip-cancel": s.id }}>{BP_WORDS.cancel}</Btn>
                  </>
                )}
                {!isSkipping && confirming !== s.id && stepButtons(s).map((b) => {
                  if (b === "approve") return <Btn key={b} small primary disabled={isBusy} onClick={() => onDecide(s, { action: "approve" })} data={{ "data-sbp-step-approve": s.id }}>{BP_WORDS.approve}</Btn>;
                  if (b === "skip") return <Btn key={b} small disabled={isBusy} onClick={() => setSkipping((m) => ({ ...m, [s.id]: STEP_SKIP_REASONS[0] }))} data={{ "data-sbp-step-skip": s.id }}>{BP_WORDS.skip}</Btn>;
                  if (b === "change") return <Btn key={b} small onClick={() => onChange(s)} data={{ "data-sbp-step-change": s.id }}>{BP_WORDS.stepChange}</Btn>;
                  if (b === "done") return <Btn key={b} small disabled={isBusy} onClick={() => (s.asksOnceMore ? setConfirming(s.id) : onDecide(s, { action: "done" }))} data={{ "data-sbp-step-done": s.id }}>{BP_WORDS.markDone}</Btn>;
                  return <Btn key={b} small disabled={isBusy} onClick={() => onDecide(s, { action: "undo" })} data={{ "data-sbp-step-undo": s.id }}>{BP_WORDS.undo}</Btn>;
                })}
                {confirming === s.id && (
                  <span className="flex flex-wrap items-center gap-2" data-sbp-second-yes={s.id}>
                    <span className="text-[12px]" style={{ color: INK }}>{BP_WORDS.secondYesAsk}</span>
                    <Btn small primary disabled={isBusy} onClick={() => { onDecide(s, { action: "done", secondYes: true }); setConfirming(null); }} data={{ "data-sbp-second-yes-ok": s.id }}>{BP_WORDS.secondYes}</Btn>
                    <Btn small onClick={() => setConfirming(null)} data={{ "data-sbp-second-yes-cancel": s.id }}>{BP_WORDS.notYet}</Btn>
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
      {lastMonth.length > 0 && (
        <div className="flex flex-col gap-1.5" data-sbp-last-month>
          <h4 className="m-0 text-[13px] font-bold" style={{ color: INK }}>{BP_WORDS.lastMonth}</h4>
          <div className="overflow-x-auto rounded-lg border" style={{ borderColor: LINE }}>
            <table className="w-full text-[12.5px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED, background: "#FAFBFE" }}><th className="px-2.5 py-1.5">Step</th><th className="px-2.5 py-1.5">What you decided</th></tr></thead>
              <tbody>{lastMonth.map((d, i) => <tr key={`${d.at}-${i}`} className="border-t" style={{ borderColor: LINE }}><td className="px-2.5 py-1.5">{d.words}</td><td className="px-2.5 py-1.5"><Pill tone={d.kind === "approved" ? "ok" : "gray"}>{d.kind === "approved" ? "Approved" : d.kind === "declined" ? "Declined" : "Skipped"}</Pill></td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </Box>
  );
}

/** The decisions dated last calendar month (the steps' approved and skipped rows IDA keeps, contract: decisions). PURE. */
export function lastMonthDecisions(ds: PlanDecision[] | null | undefined, now: Date = new Date()): PlanDecision[] {
  const y = now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  const m = now.getUTCMonth() === 0 ? 11 : now.getUTCMonth() - 1;
  return (ds || []).filter((d) => {
    const t = new Date(d.at);
    return !Number.isNaN(t.getTime()) && t.getUTCFullYear() === y && t.getUTCMonth() === m && d.kind !== "declined";
  });
}

export function StrategiesBox({ strategies, findings }: { strategies: Strategy[]; findings: Finding[] }) {
  return (
    <Box title={BP_WORDS.strategiesTitle} tour="sbp-strategies" data={{ "data-sbp-strategies": "" }}>
      <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {(strategies || []).map((s) => {
          const line = strategyLine(s, findings);
          return (
            <div key={s.piece} className="flex flex-col gap-1.5 rounded-xl border border-t-4 bg-white px-3 py-2.5" style={{ borderColor: LINE, borderTopColor: PIECE_COLOR[s.piece] }} data-sbp-strategy={s.piece}>
              <div className="flex flex-wrap items-center justify-between gap-1.5"><b className="text-[13.5px]" style={{ color: INK }}>{s.strategyName}</b><Pill tone={statusTone(s.status)} data={{ "data-sbp-status": s.status }}>{STATUS_WORDS[s.status]}</Pill></div>
              {line && <span className="text-[12.5px]" style={{ color: INK }}>{line}</span>}
              <span className="text-[11.5px]" style={{ color: MUTED }}>{strategyMeta(s)}</span>
              <Link to={s.path} className="text-[12.5px] font-semibold underline" style={{ color: UVT }} data-sbp-open-strategy={s.piece}>{BP_WORDS.openStrategy}</Link>
            </div>
          );
        })}
      </div>
    </Box>
  );
}

/** One finding: the fact, the shared verdict, IDA's downstream note under it; movement stated as a fact. Used on every page. */
export function FindingCard({ f, showPiece }: { f: Finding; showPiece?: boolean }) {
  const move = f.downstreamNote ? movementLine(f) : null;
  return (
    <div id={findingAnchor(f.key)} className="flex scroll-mt-4 flex-col gap-1.5 rounded-xl border px-3 py-2.5 data-[finding-at]:shadow-[0_0_0_3px_rgba(139,61,255,.35)]" style={{ borderColor: f.downstreamNote ? UV : LINE }} data-finding={f.key} data-verdict={f.verdict}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="flex flex-wrap items-center gap-1.5">{showPiece && <PiecePill piece={f.piece} />}<b className="text-[13px]" style={{ color: INK }}>{f.words}</b></span>
        <Pill tone={verdictTone(f.verdict)} data={{ "data-verdict-pill": f.verdict }}>{verdictPill(f)}</Pill>
      </div>
      {f.evidence && <span className="text-[12.5px]" style={{ color: INK }}>{f.evidence}</span>}
      {move && <span className="text-[12px]" style={{ color: MUTED }} data-movement>{move}</span>}
      {f.downstreamNote && (
        <div className="flex flex-col gap-0.5 rounded-lg border border-dashed px-3 py-2 text-[12.5px]" style={{ borderColor: UV, background: TINT }} data-downstream-note>
          <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: UVT }}>{noteWho(f)}</span>
          <span style={{ color: INK }}>{f.downstreamNote}</span>
        </div>
      )}
    </div>
  );
}

/**
 * The small-account rule (Brandon, 17 Nov 2026, approvals item 4): the rule in one plain line, and the detailed report:
 * the expense accounts under 5% of spending with their numbers. Nothing is said about them: no verdict, no praise, no
 * recommendation, no arrow. `ruleOnly` (the plan page) shows the line and where the list is.
 */
export function SmallAccounts({ small, ruleOnly }: { small: SmallAccounts | null; ruleOnly?: boolean }) {
  if (!small || !small.rule) return null;
  const rows = smallAccountRows(small);
  return (
    <div className="flex flex-col gap-1.5" data-small>
      <p className="m-0 text-[12px]" style={{ color: MUTED }} data-small-rule>{ruleOnly ? smallRuleShort(small) : small.rule}</p>
      {!ruleOnly && rows.length > 0 && (
        <details className="rounded-lg border bg-white px-3 py-2" style={{ borderColor: LINE }} data-small-accounts>
          <summary className="cursor-pointer text-[12.5px] font-semibold" style={{ color: INK }}>{SMALL_WORDS.open(rows.length)}</summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED }}>
                <th className="py-1 pr-2">{SMALL_WORDS.account}</th><th className="py-1 pr-2 text-right">{small.period}</th><th className="py-1 pr-2 text-right">{small.before}</th><th className="py-1 text-right">{SMALL_WORDS.budget}</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-t" style={{ borderColor: LINE }} data-small-account={r.key}>
                    <td className="py-1 pr-2">{r.name}</td><td className="py-1 pr-2 text-right">{r.amount}</td><td className="py-1 pr-2 text-right">{r.before}</td><td className="py-1 text-right">{r.budget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}

/**
 * Focus chosen while that strategy's manager is switched off (17 Nov 2026, item 6): the server's offer, as a question
 * with two buttons. Nothing is switched until the owner presses yes. No offer (other plans, or already on): nothing.
 */
export function ManagerOfferBox({ offer, busy, refusal, onYes, onNo }: { offer: ManagerOffer | null; busy: boolean; refusal: string | null; onYes: () => void; onNo: () => void }) {
  if (!offer) return null;
  return (
    <div role="group" aria-label={offer.yes} className="flex flex-col gap-2 rounded-xl border px-3.5 py-3" style={{ borderColor: UV, background: TINT }} data-manager-offer={offer.piece}>
      <p className="m-0 text-[13px]" style={{ color: INK }}>{offer.words}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Btn primary disabled={busy} onClick={onYes} data={{ "data-offer-yes": "" }}>{offer.yes}</Btn>
        <Btn disabled={busy} onClick={onNo} data={{ "data-offer-no": "" }}>{offer.no}</Btn>
      </div>
      {refusal && (
        // The switch's own answer, as it is (a manager first needs the day and time the owner picks on its page:
        // IDA never picks them), with the way there. Not an error: nothing was switched and the focus is saved.
        <p className="m-0 text-[12.5px]" style={{ color: INK }} role="status" data-offer-refusal>
          {refusal} <Link to={agentRoute(offer.piece, null, offer.role)} className="font-semibold underline" style={{ color: UVT }} data-offer-open-agents>{OFFER_WORDS.openAgents(offer.managerName)}</Link>
        </p>
      )}
    </div>
  );
}

export function FindingsBox({ findings }: { findings: Finding[] }) {
  if (!(findings || []).length) return null;
  return (
    <Box title={BP_WORDS.findingsTitle} right={<span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.findingsSub}</span>} tour="sbp-findings" data={{ "data-sbp-findings": "" }}>
      <PhoneStepper rows={findings} noun="Finding" render={(f) => <FindingCard key={f.key} f={f} showPiece />} />
    </Box>
  );
}

export function UpdatesBox({ updates, busy, onDecide, onChange }: {
  updates: PlatformUpdate[]; busy: string | null;
  onDecide: (u: PlatformUpdate, body: { action: "approve" | "decline"; note?: string }) => void;
  onChange: (u: PlatformUpdate) => void;
}) {
  const [note, setNote] = useState<Record<string, string>>({});
  const n = waitingUpdates({ updates });
  if (!(updates || []).length) return null;
  return (
    <Box fresh title={BP_WORDS.updatesTitle} right={n > 0 ? <Pill tone="warn" data={{ "data-sbp-updates-count": String(n) }}>{n} wait</Pill> : undefined} tour="sbp-updates" data={{ "data-sbp-updates": "" }}>
      <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{BP_WORDS.updatesNote}</p>
      {updates.map((u) => {
        const isBusy = busy === `update:${u.id}`;
        return (
          <div key={u.id} className="flex flex-col gap-1.5 rounded-xl border border-l-4 px-3 py-2.5" style={{ borderColor: LINE, borderLeftColor: PIECE_COLOR[u.piece] }} data-sbp-update={u.id} data-sbp-update-status={u.status}>
            <div className="flex flex-wrap items-center justify-between gap-1.5"><b className="text-[13px]" style={{ color: INK }}>{MANAGER_NAMES[u.piece].plan}</b><PiecePill piece={u.piece} /></div>
            <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-[12.5px]" data-was-now>
              <span className="font-semibold" style={{ color: MUTED }}>Was</span><span>{u.was}</span>
              <span className="font-semibold" style={{ color: MUTED }}>Now</span><span>{u.now}</span>
            </div>
            {u.why && <span className="text-[12px]" style={{ color: MUTED }}>Why: {u.why}</span>}
            {u.asksOnceMore === true && <span className="self-start"><Pill tone="warn" data={{ "data-sbp-update-asks-once-more": u.id }}>{BP_WORDS.updateAsksOnceMore}</Pill></span>}
            {u.status === "waiting" ? (
              <div className="flex flex-wrap items-center gap-2">
                <Btn small primary disabled={isBusy} onClick={() => onDecide(u, { action: "approve" })} data={{ "data-sbp-update-approve": u.id }}>{BP_WORDS.updateApprove}</Btn>
                <Btn small onClick={() => onChange(u)} data={{ "data-sbp-update-change": u.id }}>{BP_WORDS.updateChange}</Btn>
                <input aria-label="Your note" placeholder={BP_WORDS.notePlaceholder} value={note[u.id] || ""} onChange={(e) => setNote({ ...note, [u.id]: e.target.value })} className="rounded-lg border px-2 py-1 text-[12.5px]" style={{ borderColor: LINE }} data-sbp-update-note={u.id} />
                <Btn small disabled={isBusy} onClick={() => onDecide(u, { action: "decline", ...(note[u.id] ? { note: note[u.id] } : {}) })} data={{ "data-sbp-update-decline": u.id }}>{BP_WORDS.updateDecline}</Btn>
              </div>
            ) : (
              <span className="text-[12px]" style={{ color: MUTED }} data-sbp-update-answered>{u.status === "approved" ? `Approved. It is in the ${MANAGER_NAMES[u.piece].plan}'s Adjustments as a new version.` : `Declined.${u.note ? ` Your note: "${u.note}"` : ""}`}</span>
            )}
          </div>
        );
      })}
    </Box>
  );
}

/** Your focus: Focus / Watch / Off per strategy, one line each; Off only for a product the business does not have. */
export function FocusBox({ strategies, busy, hasNot, onPick }: { strategies: Strategy[]; busy: string | null; hasNot: (p: Piece) => boolean; onPick: (s: Strategy, f: Focus) => void }) {
  return (
    <Box fresh title={<span id="sbp-focus">{BP_WORDS.focusTitle}</span>} right={<span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.focusSetBy}</span>} tour="sbp-focus" data={{ "data-sbp-focus": "" }}>
      <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{BP_WORDS.focusNote}</p>
      <div className="overflow-x-auto rounded-lg border" style={{ borderColor: LINE }}>
        <table className="w-full text-[12.5px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED, background: "#FAFBFE" }}><th className="px-2.5 py-1.5">Strategy</th><th className="px-2.5 py-1.5">Focus</th><th className="px-2.5 py-1.5">What that means this quarter</th></tr></thead>
          <tbody>
            {(strategies || []).map((s) => (
              <tr key={s.piece} className="border-t" style={{ borderColor: LINE }} data-sbp-focus-row={s.piece}>
                <td className="px-2.5 py-1.5 font-semibold">{s.strategyName}</td>
                <td className="px-2.5 py-1.5">
                  <span className="inline-flex overflow-hidden rounded-lg border" style={{ borderColor: "#D6DCEB" }} role="radiogroup" aria-label={`${s.strategyName} focus`}>
                    {FOCUS_CHOICES.map((f) => {
                      const on = s.focus === f;
                      const offered = f !== "off" || hasNot(s.piece);
                      return (
                        <button key={f} type="button" role="radio" aria-checked={on} disabled={!offered || busy === `focus:${s.piece}`}
                          title={offered ? undefined : "Only offered when you do not have this product"}
                          onClick={() => { if (!on) onPick(s, f); }} data-sbp-focus-pick={`${s.piece}:${f}`}
                          className="border-r px-2.5 py-0.5 text-[12px] last:border-r-0 disabled:cursor-not-allowed" style={{ borderColor: "#D6DCEB", background: on ? INK : "#fff", color: on ? "#fff" : offered ? INK : "#B6BCCB", fontWeight: on ? 600 : 400 }}>
                          {FOCUS_WORDS[f]}
                        </button>
                      );
                    })}
                  </span>
                </td>
                <td className="px-2.5 py-1.5" style={{ color: INK }}>{focusMeaning(s.piece, s.focus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.focusFoot}</p>
    </Box>
  );
}

/** How it's counted: moved from the Profit plan (scope row 20), one place read by every report. */
export function CountedTab({ page, profit, reload, put, say }: { page: BusinessPlanPage; profit: ProfitPayload | null; reload: () => void; put: <T>(p: string, b: unknown) => Promise<T>; say: (t: string) => void }) {
  const hc = page.howCounted;
  const [picking, setPicking] = useState(false);
  const settings: ProfitSettings | undefined = profit && profitState(profit) === "ready" ? profit.settings : undefined;
  const sure = profit?.sure ? sureLine(profit.sure) : null;
  return (
    <div className="flex flex-col gap-3" data-sbp-counted data-tour="sbp-counted">
      <Box title={BP_WORDS.countedTitle} right={<span className="text-[11.5px]" style={{ color: MUTED }}>{BP_WORDS.countedSub}</span>}>
        {hc ? (
          <dl className="m-0 grid gap-x-4 gap-y-1 text-[12.5px] [grid-template-columns:minmax(140px,max-content)_1fr]" data-sbp-counted-summary>
            <dt className="font-semibold">A call, email or visit</dt><dd className="m-0">{hc.minutesPerTouch} minutes each</dd>
            <dt className="font-semibold">Sharing overhead</dt><dd className="m-0">{hc.overheadShare}</dd>
            <dt className="font-semibold">Too few to judge</dt><dd className="m-0">fewer than {hc.tooFewJobs} finished jobs</dd>
            <dt className="font-semibold">Period</dt><dd className="m-0">{hc.period}</dd>
            <dt className="font-semibold">Whose numbers</dt><dd className="m-0">{hc.privacy}</dd>
          </dl>
        ) : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>Set at the first run.</p>}
      </Box>
      {settings && <Counted s={settings} save={async (patch, words) => { try { await put("/profit-plan/settings", patch); say(words); reload(); } catch { say(BP_WORDS.failed); } }} />}
      {sure && (
        <Box title="Jobs with no service" data={{ "data-sbp-no-service": "" }}>
          <p className="m-0 text-[12.5px]">{sure.text}{sure.notSet && <> {sure.notSet} <button type="button" className="font-semibold underline" style={{ color: UVT }} onClick={() => setPicking((v) => !v)} data-pp-pick-services>pick one for each</button>.</>}</p>
          {picking && <JobsWithoutService onDone={() => { setPicking(false); reload(); }} onPicked={() => say("Saved. That job counts under its service now.")} />}
        </Box>
      )}
    </div>
  );
}

/** History: your decisions (the last 10, with your reasons) and this plan's version. */
export function HistoryTab({ page }: { page: BusinessPlanPage }) {
  return (
    <div className="flex flex-col gap-3" data-sbp-history data-tour="sbp-history">
      <Box title={BP_WORDS.decisionsTitle}>
        {(page.decisions || []).length === 0 ? <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{BP_WORDS.decisionsEmpty}</p>
          : page.decisions.map((d, i) => <p key={`${d.at}-${i}`} className="m-0 border-t py-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-sbp-decision={d.kind}>{decisionLine(d)}</p>)}
      </Box>
      {page.plan && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-sbp-version>{BP_WORDS.versionLine(page.plan)}</p>}
      {/* Every written version is kept (decision 8 A): one written before the interview says so, with its words. */}
      {(page.versions || []).length > 0 && (
        <Box title={START_WORDS.versionsTitle} data={{ "data-sbp-versions": "" }}>
          {(page.versions || []).map((v) => (
            <details key={v.id} className="border-t py-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-sbp-plan-version={v.version} data-written-from={v.writtenFrom}>
              <summary className="cursor-pointer">{versionLineOf(v)}</summary>
              <p className="m-0 mt-1 whitespace-pre-wrap" style={{ color: INK }}>{v.summary || "No words were written for this version."}</p>
            </details>
          ))}
        </Box>
      )}
    </div>
  );
}

export default StrategicBusinessPlanPage;
