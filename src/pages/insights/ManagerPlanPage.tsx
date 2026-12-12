// ManagerPlanPage - each product's plan page in its Insights (IDA as your manager, approved by Brandon
// 16 Nov 2026: walks/MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 section 3b and questions 15 to 18, built as drawn).
//
//   SPARK > Insights > <SPARK's plan>    (the Growth plan by calendar quarter, LUMEN il.growth_plan)
//   ARION > Insights > <ARION's plan>    (the ARION manager's Playbook)
//   OLIVER > Insights > <OLIVER's plan>  (the OLIVER manager's Playbook)
//   STELLA > Insights > <STELLA's plan>  (the Financial Strategy: its Report holds What your jobs earn; the rest soon)
// The names and titles come from ONE table, src/lib/managerNames.ts (through lib/managers.ts).
//
// The house look of the Insights BI pages: breadcrumb, the title with its question, the pill tab row, the
// slicer bar with Year and Quarter in place of Date range. Four buttons across the top: Report | Strategy |
// Adjustments | Needs you, Report first (the Strategic Business Plan, approved 17 Nov 2026, question 6 A: Report holds
// the run's findings, each with the shared verdict and IDA's downstream note, then everything Results showed; Strategy
// is the old Plan; Adjustments cards say where a change came from). The Report is the SAME run as the Strategic
// Business Plan (GET /il/managers/:kind/report, never a fresher solo run): "Same run as your Strategic Business Plan,
// <day>", Open the plan, Run again runs all five. STELLA's Financial Strategy Report also holds What your jobs earn and
// the One job type drill-in (moved from the Profit plan, question 5 A; the engine is oliver-api's /profit-plan).
// (Until 17 Nov 2026: Plan | Results | Adjustments | Needs you, question 17.) Year and Quarter: last, this and next quarter; later
// quarters are disabled. Needs you ignores the filter (always this week). "Talk it through with IDA" opens
// the plan chat with the product's starter.
//
// The page key is a catalog row (min_tier business): PlanWall shows Pro the plan card instead of this page.
// LUMEN answers { enabled: false } until IDA_MANAGERS_ENABLED is on; then the page says so and draws nothing.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { openAskArgus } from "../../lib/askArgusOpen";
import {
  MANAGER_WORDS, PLAN_QUESTION, PLAN_TABS, dollars, planCardTitle, planSections, planTabFrom, quarterLine, sourceTag, waitingCount,
  type ManagerDef, type PlanTab,
} from "../../lib/managers";
import { MANAGER_NAMES } from "../../lib/managerNames";
import { roleRoute } from "../../lib/agentNav";
import {
  BUSINESS_PLAN_ROUTE, fitWords, fromWords, getManagerReport, notReadWords, refusalWords, runBusinessPlan, sameRunLine,
  type FitCheck, type ManagerReport, type PlanApi, type StrategyWhat,
} from "../../lib/businessPlan";
import { FindingCard, SmallAccounts } from "../ida/StrategicBusinessPlanPage";
import { HEADLINES, PERIOD_WORDS, REPORT_WORDS, findingAnchor, headlineCards, rankedColumns, reportViewFrom, strategyInside, type RankedFinding } from "../../lib/reportLayout";
import { BackToSummary, HeadlineRow, MoreBar, TopFive } from "../../components/ida/ReportSummary";
import { StrategyFlowStep } from "../../components/ida/StrategyFlow";
import { FLOW_PIECES, FLOW_TABS, flowTabFrom, type FlowStepKey, type FlowTab } from "../../lib/strategyFlow";
import { defaultPlanYear } from "../../lib/businessPlan";
import { Earn, Locked, OneType } from "../stella/ProfitPlanPage";
import { PP_WORDS, ULTRA_UPGRADE_ROUTE, profitState, type ProfitPayload } from "../../lib/profitPlan";
import { IDA_MANAGERS_ENABLED, SBP_TABS } from "../../config/featureFlags";
import { planPlaceFrom, planTabsRoute, withOld } from "../../lib/planTabs";

const LINE = "#E2E6EF";
const INK = "#0B1020";
const MUTED = "#7A8397";
const CHROME = "#0B1020";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface PagePayload {
  enabled: boolean;
  soon?: boolean;
  message?: string;
  manager?: { kind: string; name: string; plan: string; starter: string };
  choices?: { options: Array<{ year: number; quarter: number; label: string; when: string; enabled: boolean }>; this: { year: number; quarter: number } };
  plan?: Any;
  results?: Any;
  adjustments?: Any;
  needsYou?: Any;
}

function Tag({ source }: { source?: string | null }) {
  const t = sourceTag(source);
  if (!t) return null;
  return <span className="ml-1 rounded-full border px-1.5 text-[10.5px]" style={{ borderColor: LINE, color: MUTED }} data-source={source}>{t}</span>;
}

function Card({ title, children, tour, right }: { title: string; children: React.ReactNode; tour?: string; right?: React.ReactNode }) {
  return (
    <section className="rounded-[10px] border bg-white p-3" style={{ borderColor: LINE }} data-tour={tour}>
      <div className="mb-2 flex flex-wrap items-baseline gap-2"><h2 className="m-0 text-[13px] font-bold" style={{ color: INK }}>{title}</h2>{right}</div>
      {children}
    </section>
  );
}

function Btn({ children, onClick, primary, disabled, data }: { children: React.ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; data?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} data-action={data}
      className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold disabled:opacity-50 ${primary ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-800"}`}>
      {children}
    </button>
  );
}

function WasNow({ was, now, why }: { was?: string | null; now?: string | null; why?: string | null }) {
  return (
    <div className="mt-1.5 grid gap-1 text-[12.5px]" data-was-now>
      <div><span className="font-semibold" style={{ color: MUTED }}>Was </span>{was || "not said"}</div>
      <div><span className="font-semibold" style={{ color: MUTED }}>Now </span>{now || "not said"}</div>
      {why && <div className="text-[12px]" style={{ color: MUTED }}>Why: {why}</div>}
    </div>
  );
}

/**
 * Insights > <X> Strategy OPENS THE ONE PLAN SCREEN with that plan picked (approved 7 Dec 2026, decision 3 A: "keep the
 * entry, change the destination"; pages/ida/PlanTabsPage). An old link's ?tab= lands where that part went. The page as
 * it was stays reachable with ?old=1 until Brandon has walked both (Gate D), and is what shows while the managers'
 * switch is off (Ask IDA > Strategic Business Plan is not on the menu then).
 * 8 Dec 2026: behind the Portal build setting VITE_SBP_TABS (config/featureFlags.ts SBP_TABS; off in .env.production
 * until Brandon has walked both): while it is off the row opens this page as it was, with its own Tour.
 */
export function ManagerPlanPage({ m }: { m: ManagerDef }) {
  const [params] = useSearchParams();
  if (IDA_MANAGERS_ENABLED && SBP_TABS && params.get("old") !== "1") {
    const to = planPlaceFrom({ get: (k) => (k === "plan" ? m.kind : params.get(k)) });
    return <Navigate replace to={planTabsRoute(m.kind, to.tab, { sub: to.sub, panel: to.panel })} />;
  }
  return <ManagerPlanPageOld m={m} />;
}

/** The product strategy page as it was (Report | Strategy | Adjustments | Needs you): reachable with ?old=1. */
export function ManagerPlanPageOld({ m }: { m: ManagerDef }) {
  const { get, post, ready } = useSparkApi() as Any;
  const [params, setParams] = useSearchParams();
  // THE CONSULTANT FLOW (decision 1 A, approved 20 Nov 2026): a strategy that runs the five steps shows them as its
  // tabs (Discover | Where you are | Your goal | Who does what | Track | Needs you). Everything the four old tabs held
  // is still here, in its new home (Gate D): Report -> Where you are, Strategy -> Your goal + Who does what,
  // Adjustments and Weeks of the quarter -> Track, Needs you unchanged. Phase 1: the Digital Brand Strategy.
  const flow = FLOW_PIECES.includes(m.kind as (typeof FLOW_PIECES)[number]);
  const flowTab: FlowTab = flowTabFrom(params.get("tab"));
  const tab: PlanTab = flow ? (flowTab === "needs-you" ? "needs-you" : flowTab === "assess" ? "report" : flowTab === "track" ? "adjustments" : "strategy") : planTabFrom(params.get("tab"));
  const flowYear = defaultPlanYear();
  const year = params.get("year");
  const quarter = params.get("quarter");
  const [data, setData] = useState<PagePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    if (year) q.set("year", year);
    if (quarter) q.set("quarter", quarter);
    get(`/api/v1/il/managers/${m.kind}/page${q.toString() ? `?${q}` : ""}`)
      .then((r: PagePayload) => { setData(r); setError(null); })
      .catch((e: Any) => { setData(null); setError(e?.body?.message || e?.message || "Your plan could not be read just now."); });
  }, [get, ready, m.kind, year, quarter]);
  useEffect(() => { load(); }, [load]);

  const go = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null) p.delete(k); else p.set(k, v); }
    setParams(p, { replace: true });
  };
  const act = async (path: string, body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const r = await post(`/api/v1/il/managers/${m.kind}/${path}`, body);
      setNotice(r?.message || "Saved.");
      load();
    } catch (e: Any) {
      setNotice(e?.body?.message || "That did not go through. Nothing was changed.");
    } finally { setBusy(false); }
  };
  const talk = () => openAskArgus({ newChat: true, message: m.starter });

  const crumbs = `${m.agent.toUpperCase()} Insights`;
  const ny = data?.needsYou;
  const waiting = waitingCount(ny?.items) + (ny?.planAsks?.length || 0);
  const adjWaiting = data?.adjustments?.waiting?.length || 0;
  const q = data?.plan?.quarter;
  const sel = useMemo(() => (q ? { year: q.year, quarter: q.quarter } : null), [q]);
  const years = [...new Set((data?.choices?.options || []).map((o) => o.year))];

  return (
    <div className="flex flex-col gap-2.5 p-3" data-manager-plan={m.kind} data-tour="manager-plan-page">
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
          <nav aria-label="Breadcrumb" className="truncate text-[11.5px] text-slate-500">
            <span>{crumbs}</span><span className="mx-1.5 text-slate-300">›</span><b className="font-semibold text-slate-700">{m.plan}</b>
          </nav>
          <h1 className="m-0 mt-px text-[19px] font-semibold leading-6 tracking-tight text-slate-900 sm:truncate">
            {m.plan}<em className="block text-[12.5px] font-normal not-italic text-slate-500 sm:ml-2.5 sm:inline">{PLAN_QUESTION}</em>
          </h1>
        </div>
        <div role="tablist" aria-label={m.plan} data-tour="manager-plan-tabs" className="flex max-w-full flex-shrink-0 flex-wrap gap-0.5 rounded-[9px] border bg-white p-[3px]" style={{ borderColor: LINE }}>
          {(flow ? FLOW_TABS : PLAN_TABS).map((t) => {
            const on = flow ? flowTab === t.key : tab === t.key;
            const count = t.key === "adjustments" || t.key === "track" ? adjWaiting : t.key === "needs-you" ? waiting : 0;
            return (
              <button key={t.key} type="button" role="tab" aria-selected={on} data-plan-tab={t.key} onClick={() => go({ tab: t.key })}
                className="inline-flex items-center gap-1 rounded-md px-3 py-[5px] text-[13px] font-medium" style={on ? { background: CHROME, color: "#fff" } : { color: "#475569" }}>
                {t.label}{count > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800">{count}</span>}
              </button>
            );
          })}
        </div>
        <Btn onClick={talk} data="talk">{MANAGER_WORDS.talk}</Btn>
      </div>

      {data?.enabled && data.choices && tab !== "needs-you" && (
        <div className="flex min-h-[42px] flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border bg-white px-2.5 py-1" style={{ borderColor: LINE }} data-tour="manager-plan-slicers">
          <div className="flex items-center gap-1.5"><span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Year</span>
            {years.map((y) => <button key={y} type="button" aria-pressed={sel?.year === y} onClick={() => { const o = data.choices!.options.find((x) => x.year === y && x.enabled); if (o) go({ year: String(o.year), quarter: String(o.quarter) }); }} className="rounded-md border px-2 text-[12px]" style={{ borderColor: LINE, fontWeight: sel?.year === y ? 600 : 400 }}>{y}</button>)}
          </div>
          <div className="flex items-center gap-1.5"><span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Quarter</span>
            {data.choices.options.map((o) => (
              <button key={o.label} type="button" disabled={!o.enabled} aria-pressed={sel?.year === o.year && sel?.quarter === o.quarter}
                title={o.enabled ? undefined : "Not planned yet"} data-quarter={o.label}
                onClick={() => go({ year: String(o.year), quarter: String(o.quarter) })}
                className="rounded-md border px-2 text-[12px] disabled:cursor-not-allowed disabled:text-slate-300" style={{ borderColor: LINE, fontWeight: sel?.year === o.year && sel?.quarter === o.quarter ? 600 : 400 }}>
                {o.label}
              </button>
            ))}
          </div>
          {q && <span className="text-[12px] sm:whitespace-nowrap" style={{ color: MUTED }} data-quarter-line>{quarterLine(q, { weekOf: data.plan?.approved?.weekOfQuarter ?? null, version: data.plan?.approved?.version ?? data.plan?.active?.version ?? null })}</span>}
        </div>
      )}

      {notice && <div role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200" data-notice>{notice}</div>}
      {error && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200">{error}</div>}
      {data && !data.enabled && <p className="text-[13px]" style={{ color: MUTED }} data-managers-off>{data.message || "This page is not switched on yet."}</p>}
      {data?.soon && tab !== "report" && <p className="text-[13px]" style={{ color: MUTED }} data-manager-soon>{data.message || MANAGER_WORDS.soon(m)}</p>}

      {/* The five steps (the full view of what the Ask IDA chat runs one card at a time). */}
      {flow && flowTab !== "needs-you" && data?.enabled !== false && (
        <StrategyFlowStep piece={m.kind as "arion"} year={flowYear} step={flowTab as FlowStepKey} onStep={(s) => go({ tab: s })} />
      )}
      {flow && flowTab === "discover" && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-flow-chat-note>The same interview runs in Ask IDA one card at a time: type "Let's do my {flowYear} business plan". <button type="button" className="underline" onClick={() => openAskArgus({ newChat: true, message: `Let's do my ${flowYear} business plan` })} data-action="interview-in-chat">Do it in the chat</button></p>}
      {flow && flowTab === "assess" && <h2 className="m-0 mt-1 text-[13px] font-bold" style={{ color: INK }} data-flow-old-home="report">This quarter's run, one verdict each</h2>}
      {tab === "report" && (!flow || flowTab === "assess") && <ReportTab m={m} data={data} go={go} year={year} quarter={quarter} typeKey={params.get("type")} weeksElsewhere={flow} />}
      {data?.enabled && !data.soon && tab === "strategy" && !flow && (m.kind === "spark" ? <GrowthPlanTab data={data} busy={busy} act={act} talk={talk} /> : <PlaybookPlanTab data={data} m={m} talk={talk} />)}
      {/* Strategy's headings in their new homes: Goal and How we judge it under Your goal; the rest, the version history
          and the Playbook link under Who does what. */}
      {data?.enabled && !data.soon && flow && flowTab === "goal" && <PlaybookPlanTab data={data} m={m} talk={talk} only={GOAL_HEADINGS} />}
      {data?.enabled && !data.soon && flow && flowTab === "plan" && <PlaybookPlanTab data={data} m={m} talk={talk} except={GOAL_HEADINGS} />}
      {data?.enabled && !data.soon && tab === "adjustments" && <AdjustmentsTab data={data} busy={busy} act={act} />}
      {data?.enabled && !data.soon && flow && flowTab === "track" && data.results && <PlaybookResultsTab data={data} />}
      {data?.enabled && !data.soon && tab === "needs-you" && <NeedsYouTab data={data} busy={busy} act={act} go={go} />}
    </div>
  );
}

/* ── Strategy (the old Plan) ─────────────────────────────────────────────── */

const JOB = (words: Record<string, string>, s: string) => words?.[s] || s;

function GrowthPlanBlock({ p, jobWords, head, actions, quarterLabel }: { p: Any; jobWords: Record<string, string>; head: React.ReactNode; actions?: React.ReactNode; quarterLabel?: string }) {
  const g = p.goal || {};
  const pick = (k: string) => g.inputs?.[k] || null;
  return (
    <Card title={planCardTitle({ when: p.when, quarterLabel })} tour="growth-plan-card" right={head}>
      {actions}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-tour="growth-plan-goal">
        <div className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }}><div className="text-[11.5px]" style={{ color: MUTED }}>New revenue needed, 12 months</div><div className="text-[17px] font-semibold">{dollars(g.newRevenueCents)}</div><Tag source={pick("goalCents")?.source} /></div>
        <div className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }}><div className="text-[11.5px]" style={{ color: MUTED }}>New customers needed</div><div className="text-[17px] font-semibold">{g.customersNeeded ?? "not worked out"}</div><Tag source={pick("valuePerCustomerCents")?.source} /></div>
        <div className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }}><div className="text-[11.5px]" style={{ color: MUTED }}>Leads needed</div><div className="text-[17px] font-semibold">{g.leadsNeeded ?? "not worked out"}</div><Tag source={pick("closeRate")?.source} /></div>
        <div className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }}><div className="text-[11.5px]" style={{ color: MUTED }}>Budget a month</div><div className="text-[17px] font-semibold">{dollars(p.budget?.monthlyCents?.value)}</div><Tag source={p.budget?.monthlyCents?.source} />{p.budget?.gapMonthlyCents ? <div className="text-[11px]" style={{ color: MUTED }}>The goal would need about {dollars(p.budget?.neededMonthlyCents?.value)}: a {dollars(p.budget.gapMonthlyCents)} gap, never spent.</div> : null}</div>
      </div>
      {(p.channels || []).length > 0 && (
        <table className="mt-3 w-full text-[12.5px]" data-tour="growth-plan-channels"><thead><tr className="text-left" style={{ color: MUTED }}><th>Channel</th><th>Home</th><th>A month</th><th>How it is measured</th></tr></thead>
          <tbody>{p.channels.map((c: Any) => <tr key={c.channel} className="border-t" style={{ borderColor: LINE }}><td>{String(c.channel).replace(/_/g, " ")}</td><td>{String(c.home || "").toUpperCase()}</td><td>{dollars(c.monthlyCents)}</td><td>{c.kpi || "not set"}</td></tr>)}</tbody></table>
      )}
      {(p.refusedChannels || []).length > 0 && <p className="mt-1 text-[12px]" style={{ color: MUTED }}>Left out because you said no: {p.refusedChannels.join(", ")}.</p>}
      <table className="mt-3 w-full text-[12.5px]" data-tour="growth-plan-calendar"><thead><tr className="text-left" style={{ color: MUTED }}><th>Weeks</th><th>Line</th><th>Home</th><th>Budget, quarter</th><th>Target</th><th>Job</th></tr></thead>
        <tbody>{(p.lines || []).map((l: Any) => <tr key={l.id} className="border-t" style={{ borderColor: LINE }} data-plan-line={l.id}><td>{l.weeks}</td><td>{l.title}</td><td>{String(l.home || "").toUpperCase()}</td><td>{dollars(l.budgetCents)}</td><td>{l.target?.target ?? l.target?.name ?? "not set"}<Tag source={l.target?.source} /></td><td>{JOB(jobWords, l.job)}</td></tr>)}</tbody></table>
      {(p.bestCustomers || []).length > 0 && <p className="mt-2 text-[12.5px]"><b>Best customers</b> {p.bestCustomers.slice(0, 5).map((b: Any) => b.customerName).filter(Boolean).join(", ")} <Tag source="your_data" /></p>}
      {p.positioning && <p className="mt-1 text-[12.5px]"><b>Positioning and offer</b> {String(p.positioning)} {p.offer ? String(p.offer) : ""}</p>}
      {/* The Growth Strategy's two new headings (scope 2.2, row 6): Call scripts and Closing, from the plan chat. */}
      <p className="mt-1 text-[12.5px]" data-plan-heading="call-scripts"><b>Call scripts</b> {p.callScripts ? String(p.callScripts) : <span style={{ color: MUTED }}>Not written yet. Talk it through with IDA to add them.</span>}</p>
      <p className="mt-1 text-[12.5px]" data-plan-heading="closing"><b>Closing</b> {p.closing ? String(p.closing) : <span style={{ color: MUTED }}>Not written yet. Talk it through with IDA to add how a deal is closed.</span>}</p>
      {(p.notRead || []).length > 0 && <p className="mt-1 text-[12px]" style={{ color: MUTED }}><b>Not read</b> {p.notRead.map((n: Any) => `${n.source}: ${n.reason}`).join("; ")}</p>}
    </Card>
  );
}

export function GrowthPlanTab({ data, busy, act, talk }: { data: Any; busy: boolean; act: (p: string, b: Record<string, unknown>) => void; talk: () => void }) {
  const p = data.plan;
  // D-MANAGER-PAGE-WORDS (17 Nov 2026): Not now did nothing. It now puts the draft's buttons away for this
  // visit and says the draft waits; nothing is sent. Decide now brings the buttons back.
  const [notNowId, setNotNowId] = useState<string | null>(null);
  if (p.empty) {
    return <Card title={p.emptyWords} tour="growth-plan-empty"><p className="text-[12.5px]" style={{ color: MUTED }}>Pick another quarter, or talk it through with IDA to write one.</p><div className="mt-2"><Btn onClick={talk} primary>{MANAGER_WORDS.talk}</Btn></div></Card>;
  }
  return (
    <div className="flex flex-col gap-2.5">
      {p.approved && (
        <GrowthPlanBlock p={p.approved} jobWords={p.jobWords} quarterLabel={p.quarter?.label} head={<span className="text-[12px]" style={{ color: MUTED }}>version {p.approved.version} &middot; {p.approved.when === "last" ? "Ended" : "Approved"} &middot; runs {p.approved.runs}</span>} />
      )}
      {p.draft && (
        <GrowthPlanBlock p={{ ...p.draft, status: "draft" }} jobWords={p.jobWords} quarterLabel={p.quarter?.label}
          head={<span className="text-[12px]" style={{ color: MUTED }}>Draft, waits for your OK &middot; would run {p.draft.runs}</span>}
          actions={notNowId === p.draft.id
            ? <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.5px]" data-not-now-note>
                <span style={{ color: MUTED }}>{MANAGER_WORDS.notNowNote}</span>
                <Btn data="decide-now" onClick={() => setNotNowId(null)}>{MANAGER_WORDS.decideNow}</Btn>
              </div>
            : <div className="mb-2 flex flex-wrap gap-2" data-tour="growth-plan-approve">
            <Btn primary disabled={busy} data="approve-plan" onClick={() => act(`plans/${p.draft.id}/approve`, {})}>{MANAGER_WORDS.approvePlan}</Btn>
            <Btn onClick={talk} data="change-plan">{MANAGER_WORDS.change}</Btn>
            <Btn data="not-now" onClick={() => setNotNowId(p.draft.id)}>{MANAGER_WORDS.notNow}</Btn>
            <span className="self-center text-[12px]" style={{ color: MUTED }}>Approve it now and it starts on its first Monday; the plan running now keeps running until then.</span>
          </div>} />
      )}
      {(p.versions || []).length > 1 && <p className="text-[12px]" style={{ color: MUTED }} data-version-history>Version history: {p.versions.map((v: Any) => `version ${v.version} (${v.status})`).join(", ")}.</p>}
    </div>
  );
}

/** The Strategy headings that live under Your goal on a five-step strategy page (parity row 14). */
const GOAL_HEADINGS: ReadonlyArray<string> = Object.freeze(["Goal", "How we judge it"]);

export function PlaybookPlanTab({ data, m, talk, only, except }: { data: Any; m: ManagerDef; talk: () => void; only?: ReadonlyArray<string>; except?: ReadonlyArray<string> }) {
  const p = data.plan;
  // The strategy's "what" (il.strategy) wins over the Playbook plan's empty state (walk 18 Nov 2026: an approved
  // Digital Brand Strategy for Q1 2027 showed "No Digital Brand Strategy yet" because plan.empty was checked first).
  const strategy = (data.plan?.strategy as StrategyWhat | undefined) || null;
  // On a five-step page the cards above ARE the strategy: no "No strategy yet" box under them.
  if (p.empty && !strategy && (only || except)) return null;
  if (p.empty && !strategy) return <Card title={p.emptyWords} tour="manager-plan-empty"><div className="mt-1"><Btn onClick={talk} primary>{MANAGER_WORDS.talk}</Btn></div></Card>;
  return (
    <Card title={`Current strategy${data.plan?.quarter?.label ? `, ${data.plan.quarter.label}` : ""} · version ${strategy?.version ?? p.active?.version ?? 1}`} tour="manager-plan-document" right={<Btn onClick={talk} data="change-with-ida">Change it with IDA</Btn>}>
      {!strategy && p.nextNote && <p className="mb-2 text-[12px]" style={{ color: MUTED }}>{p.nextNote}</p>}
      <dl className="grid gap-2 text-[12.5px]">
        {(strategy?.sections || planSections(p.active?.bodyMd || "")).filter((s) => (only ? only.includes(s.heading) : except ? !except.includes(s.heading) : true)).map((s, i) => <div key={i} data-plan-section={s.heading}><dt className="font-semibold">{s.heading}</dt><dd className="m-0 whitespace-pre-wrap" style={s.text ? undefined : { color: MUTED }}>{s.text || "Not set yet."}</dd></div>)}
      </dl>
      <p className="mt-2 text-[12.5px]" data-playbook-link>{MANAGER_WORDS.howWorks(m)} <Link to={roleRoute(m.role, "playbook")} className="underline">Open the Playbook</Link></p>
      {(p.versions || []).length > 1 && <p className="mt-2 text-[12px]" style={{ color: MUTED }} data-version-history>Version history: {p.versions.map((v: Any) => `version ${v.version}`).join(", ")}.</p>}
    </Card>
  );
}

/* ── Report (the run's findings, then everything Results showed) ─────────────── */

/**
 * Report (question 6 A): the run's findings from the SAME run as the Strategic Business Plan (verdict + IDA's downstream
 * note under the finding; movement as a fact), the stamp "Same run as your Strategic Business Plan, <day>", Open the plan
 * and Run again (runs all five); then what Results showed (SPARK's scorecard, lines and reviews; the others' weeks of the
 * quarter). STELLA's also holds What your jobs earn and One job type (question 5 A).
 */
export function ReportTab({ m, data, go, year, quarter, typeKey, weeksElsewhere = false }: { m: ManagerDef; data: PagePayload | null; go: (n: Record<string, string | null>) => void; year: string | null; quarter: string | null; typeKey: string | null; weeksElsewhere?: boolean }) {
  const lumen = useSparkApi() as unknown as PlanApi & { ready: boolean };
  const [report, setReport] = useState<ManagerReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const load = useCallback(() => {
    if (!lumen.ready) return;
    getManagerReport(lumen, m.kind, { year, quarter })
      .then((r) => { setReport(r); setError(null); })
      .catch((e: unknown) => { setReport(null); setError(refusalWords(e, "Your report could not be read just now.")); });
  }, [lumen, m.kind, year, quarter]);
  useEffect(() => { load(); }, [load]);
  const runAgain = async () => {
    setRunning(true);
    try { await runBusinessPlan(lumen); setSaid("Done. The five reports were written again from one set of numbers."); load(); }
    catch (e) { setSaid(refusalWords(e)); }
    finally { setRunning(false); }
  };
  const stamp = sameRunLine(report?.runAt);
  const findings = (report?.findings || []) as RankedFinding[];
  const { well, focus } = rankedColumns(findings);
  const results = data?.enabled && !data.soon ? data.results : null;
  // TOP FIVE, THEN THE FULL REPORT (A-OPS-STRATEGY-LAYOUT, scope SCOPE_STRATEGY_REPORT_LAYOUT_2026-11-19, decision 3 A):
  // Report opens on the summary; Open the full report switches the tab to everything else, and the address
  // remembers it (?view=full), so the browser's Back returns to the summary. One job type is part of the full report.
  const [params, setParams] = useSearchParams();
  const view = typeKey ? "full" : reportViewFrom(params.get("view"));
  const at = params.get("f");
  const show = (next: Record<string, string | null>) => {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v === null) q.delete(k); else q.set(k, v); }
    setParams(q);
  };
  useEffect(() => {
    if (view !== "full" || !at || !report) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(findingAnchor(at));
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.setAttribute("data-finding-at", "");
    }, 60);
    return () => window.clearTimeout(id);
  }, [view, at, report]);
  const weeksLabel = results && !weeksElsewhere && m.kind !== "spark" && data?.results?.quarter?.label ? MANAGER_WORDS.weeksOf(data.results.quarter.label) : null;
  const stampRow = (
    <div className="flex flex-wrap items-center gap-2 text-[12px]" style={{ color: MUTED }} data-same-run>
      {stamp && <span className="rounded-full px-2.5 py-px font-semibold" style={{ background: "rgba(139,61,255,.08)", color: "#7A36E0" }}>{stamp}</span>}
      <Link to={withOld(BUSINESS_PLAN_ROUTE, params.get("old") === "1")} className="underline" data-open-plan>{MANAGER_WORDS.openPlan}</Link>
      <span>·</span>
      <button type="button" className="underline disabled:opacity-50" disabled={running} onClick={() => void runAgain()} data-action="run-again">{MANAGER_WORDS.runAgain}</button>
    </div>
  );
  const notices = (
    <>
      {said && <div role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200">{said}</div>}
      {error && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200" data-report-error>{error}</div>}
    </>
  );
  if (view === "summary") {
    return (
      <div className="flex flex-col gap-2.5" data-manager-report={m.kind} data-report-view="summary" data-tour="manager-report">
        {stampRow}
        {notices}
        <HeadlineRow cards={headlineCards(HEADLINES[m.kind], findings)} />
        {findings.length > 0 && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-report-period>Findings cover {PERIOD_WORDS[m.kind]}.</p>}
        {report && findings.length === 0 && <p className="text-[12.5px]" style={{ color: MUTED }} data-report-empty>{MANAGER_WORDS.reportEmpty}</p>}
        {report && findings.length > 0 && <TopFive findings={findings} onOpen={(key) => show({ view: "full", f: key })} />}
        {report && <MoreBar inside={strategyInside(m.kind, { findings: findings.length, smallAccounts: report.smallAccounts?.accounts?.length || 0, weeksLabel, hasResults: !!results && !weeksElsewhere })} onOpen={() => show({ view: "full", f: null })} />}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5" data-manager-report={m.kind} data-report-view="full" data-tour="manager-report-full">
      <BackToSummary onBack={() => show({ view: null, f: null, type: null })} />
      {stampRow}
      {notices}
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="m-0 text-[15px] font-semibold" style={{ color: INK }} data-report-full-title>Full report{data?.plan?.quarter?.label ? `, ${data.plan.quarter.label}` : ""}</h3>
        <span className="text-[12px]" style={{ color: MUTED }}>{findings.length} {findings.length === 1 ? "finding" : "findings"} · {PERIOD_WORDS[m.kind]}</span>
      </div>
      <nav aria-label="Jump to a part of the full report" className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]" data-report-jump>
        <span style={{ color: MUTED }}>{REPORT_WORDS.jump}</span>
        <a href="#report-well" className="underline" style={{ color: "#7A36E0" }}>{MANAGER_WORDS.doingWell}</a>
        <a href="#report-focus" className="underline" style={{ color: "#7A36E0" }}>Needs attention</a>
        {m.kind === "stella" && <a href="#report-small" className="underline" style={{ color: "#7A36E0" }}>Small accounts</a>}
        {m.kind === "stella" && <a href="#report-earn" className="underline" style={{ color: "#7A36E0" }}>What your jobs earn</a>}
        {results && !weeksElsewhere && <a href="#report-results" className="underline" style={{ color: "#7A36E0" }}>{m.kind === "spark" ? "Growth results" : weeksLabel || "Weeks of the quarter"}</a>}
        <a href="#report-not-read" className="underline" style={{ color: "#7A36E0" }}>Not read</a>
      </nav>
      {report && findings.length === 0 && <p className="text-[12.5px]" style={{ color: MUTED }} data-report-empty>{MANAGER_WORDS.reportEmpty}</p>}
      {report && findings.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2" data-tour="manager-report-findings">
          <div id="report-well" className="flex scroll-mt-4 flex-col gap-2" data-findings="doing-well"><h3 className="m-0 text-[13px] font-bold" style={{ color: INK }}>{MANAGER_WORDS.doingWell} <span className="font-normal" style={{ color: MUTED }}>{well.length}</span></h3>{well.length === 0 && <p className="m-0 rounded-[10px] border border-dashed bg-white p-2.5 text-[12.5px]" style={{ borderColor: LINE, color: MUTED }}>{REPORT_WORDS.wellEmpty}</p>}{well.map((f) => <FindingCard key={f.key} f={f} />)}</div>
          <div id="report-focus" className="flex scroll-mt-4 flex-col gap-2" data-findings="focus-here"><h3 className="m-0 text-[13px] font-bold" style={{ color: INK }}>{MANAGER_WORDS.focusHere} <span className="font-normal" style={{ color: MUTED }}>{focus.length}</span></h3>{focus.length === 0 && <p className="m-0 rounded-[10px] border border-dashed bg-white p-2.5 text-[12.5px]" style={{ borderColor: LINE, color: MUTED }}>{REPORT_WORDS.focusEmpty}</p>}{focus.map((f) => <FindingCard key={f.key} f={f} />)}</div>
        </div>
      )}
      {/* The small-account rule in one line, and the detailed report: accounts under 5% of spending, numbers only. */}
      {m.kind === "stella" && <div id="report-small" className="scroll-mt-4"><SmallAccounts small={report?.smallAccounts ?? null} /></div>}
      {m.kind === "stella" && <div id="report-earn" className="scroll-mt-4"><StellaEarnings typeKey={typeKey} go={go} /></div>}
      {/* On a five-step strategy page the Weeks of the quarter moved to Track (parity row 13). */}
      {results && !weeksElsewhere && <div id="report-results" className="scroll-mt-4">{m.kind === "spark" ? <GrowthResultsTab data={data} go={go} /> : <PlaybookResultsTab data={data} />}</div>}
      {/* What IDA could not read FOR THIS PRODUCT (LUMEN sends each report its own lines). */}
      <div id="report-not-read" className="scroll-mt-4 rounded-[10px] border bg-white px-3 py-2.5" style={{ borderColor: LINE }} data-report-not-read>
        <h3 className="m-0 mb-1 text-[13px] font-bold" style={{ color: INK }}>{REPORT_WORDS.notReadTitle}</h3>
        <p className="m-0 text-[12px]" style={{ color: MUTED }}>{(report?.notRead || []).length > 0 ? notReadWords(report!.notRead) : REPORT_WORDS.allRead}</p>
      </div>
    </div>
  );
}

/**
 * STELLA's Financial Strategy Report: What your jobs earn (the ranking, What IDA found, the cards, How sure IDA is) and the
 * One job type drill-in, as the Profit plan drew them (pages/stella/ProfitPlanPage Earn and OneType, kept as is). Its plan
 * and How it's counted moved to the Strategic Business Plan (question 5 A), so See the plan and How it's counted open there.
 */
export function StellaEarnings({ typeKey, go }: { typeKey: string | null; go: (n: Record<string, string | null>) => void }) {
  const { get, ready } = useStellaApi();
  const navigate = useNavigate();
  const [d, setD] = useState<ProfitPayload | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const load = useCallback(() => {
    if (!ready) return;
    get<ProfitPayload>("/profit-plan").then((r) => { setD(r); setErr(null); }).catch((e: Any) => { setD(null); setErr(e?.body?.message || PP_WORDS.readFailed); });
  }, [get, ready]);
  useEffect(() => { load(); }, [load]);
  const state = profitState(d);
  const [sp] = useSearchParams();
  const toPlan = () => navigate(withOld(BUSINESS_PLAN_ROUTE, sp.get("old") === "1"));
  const toCounted = () => navigate(withOld(`${BUSINESS_PLAN_ROUTE}&tab=counted`, sp.get("old") === "1"));
  return (
    <section className="flex flex-col gap-2" data-stella-earnings data-tour="stella-report-earn">
      <h3 className="m-0 text-[13px] font-bold" style={{ color: INK }}>What your jobs earn</h3>
      {err && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200">{err}</div>}
      {d && state === "off" && <p className="text-[12.5px]" style={{ color: MUTED }}>{d.message || "This page is not switched on yet."}</p>}
      {d && state === "locked" && <Locked words={d.words} onUpgrade={() => navigate(ULTRA_UPGRADE_ROUTE)} />}
      {d && state === "undecided" && <p className="text-[12.5px]" style={{ color: MUTED }}>{d.message}</p>}
      {d && state === "nojobs" && <p className="text-[12.5px]" style={{ color: MUTED }}>{d.noJobsWords}</p>}
      {d && state === "ready" && (typeKey
        ? <div className="flex flex-col gap-2" data-stella-one-type>
            <div><button type="button" className="text-[12.5px] font-semibold underline" onClick={() => go({ type: null })} data-back-to-report>Back to the report</button></div>
            <OneType d={d} typeKey={typeKey} onPick={(k) => go({ type: k })} onCounted={toCounted} />
          </div>
        : <Earn d={d} stepsN={null} onType={(k) => { if (k) go({ type: k }); }} onPlan={toPlan} onCounted={toCounted} reload={load} say={setSaid} />)}
      {said && <div role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200">{said}</div>}
    </section>
  );
}

/* ── What Results showed (now below the findings on Report) ─────────────────── */

export function GrowthResultsTab({ data, go }: { data: Any; go: (n: Record<string, string | null>) => void }) {
  const r = data.results;
  if (r.empty) return <Card title={data.plan?.quarter?.when === "next" ? `${data.plan.quarter.label} has not started.` : `No ${MANAGER_NAMES.spark.plan} for this quarter, so nothing to judge.`} tour="growth-results-empty"><p className="text-[12.5px]" style={{ color: MUTED }}>The Growth scorecard without a plan stays on SPARK Insights &gt; Overview.</p></Card>;
  const sc = r.scorecard;
  return (
    <div className="flex flex-col gap-2.5">
      {sc && sc.enabled !== false && (
        <Card title={`Growth scorecard, ${sc.label || ""}`} tour="growth-results-scorecard">
          <table className="w-full text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>Channel</th><th>New customers</th><th>Plan by now</th><th>Revenue</th><th>Spend</th><th>Cost per customer</th><th>Plan cost</th></tr></thead>
            <tbody>{(sc.rows || []).map((row: Any) => <tr key={row.channel} className="border-t" style={{ borderColor: LINE }}><td>{row.channel}</td><td>{row.customers}</td><td>{row.plan_customers ?? "no plan"}</td><td>${Math.round(row.revenue || 0).toLocaleString("en-US")}</td><td>{row.spend === null || row.spend === undefined ? "not seen" : `$${row.spend}`}</td><td>{row.cost_per_customer === null || row.cost_per_customer === undefined ? "n/a" : `$${row.cost_per_customer}`}</td><td>{row.plan_cost_per_customer === null || row.plan_cost_per_customer === undefined ? "n/a" : `$${row.plan_cost_per_customer}`}</td></tr>)}</tbody></table>
          <p className="mt-1 text-[12px]" style={{ color: MUTED }}>A new customer is a first paid invoice this quarter; spend is only what we can see. Nothing is guessed.</p>
        </Card>
      )}
      {(r.notRead || []).length > 0 && <p className="text-[12px]" style={{ color: MUTED }}>Not read: {r.notRead.join(", ")}.</p>}
      <Card title="Each line against its target" tour="growth-results-lines">
        <table className="w-full text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>Line</th><th>Target</th><th>So far</th></tr></thead>
          <tbody>{(r.lines || []).map((l: Any, i: number) => <tr key={i} className="border-t" style={{ borderColor: LINE }}><td>{l.title}</td><td>{l.target?.target ?? l.target?.name ?? "not set"}</td><td>{l.soFar ?? "not read yet"}</td></tr>)}</tbody></table>
        {r.linesNote && <p className="mt-1 text-[12px]" style={{ color: MUTED }}>{r.linesNote}</p>}
      </Card>
      <Card title="Monthly reviews this quarter" tour="growth-results-reviews">
        {(r.reviews || []).length === 0 ? <p className="text-[12.5px]" style={{ color: MUTED }}>No monthly review yet this quarter.</p>
          : (r.reviews || []).map((v: Any) => <p key={v.label} className="text-[12.5px]">{v.label}: {v.approved} approved, {v.declined} declined, {v.waiting} waiting. <button type="button" className="underline" onClick={() => go({ tab: "adjustments" })}>Adjustments</button></p>)}
      </Card>
    </div>
  );
}

export function PlaybookResultsTab({ data }: { data: Any }) {
  const r = data.results;
  if (r.empty) return <Card title={r.emptyWords || "Nothing to judge yet."}><span /></Card>;
  return (
    <Card title={MANAGER_WORDS.weeksOf(r.quarter.label)} tour="manager-results-weeks">
      {(r.weeks || []).length === 0 ? <p className="text-[12.5px]" style={{ color: MUTED }}>No week planned yet in this quarter.</p>
        : r.weeks.map((w: Any) => <div key={w.weekStart} className="border-t py-1.5 text-[12.5px]" style={{ borderColor: LINE }}><b>{w.title}</b> {(w.happened || []).join(" ")} <span style={{ color: MUTED }}>({w.status === "approved" ? "approved" : w.status === "skipped" ? "skipped" : "waits for you"})</span></div>)}
    </Card>
  );
}

/* ── Adjustments ──────────────────────────────────────────────────────────── */

export function AdjustmentsTab({ data, busy, act }: { data: Any; busy: boolean; act: (p: string, b: Record<string, unknown>) => void }) {
  const a = data.adjustments;
  const [note, setNote] = useState<Record<string, string>>({});
  return (
    <div className="flex flex-col gap-2.5">
      <Card title={a.waiting.length ? `${a.waiting.length} change${a.waiting.length === 1 ? "" : "s"} wait for you` : "Nothing waits for you."} tour="manager-adjustments-waiting">
        {a.endedNote && <p className="text-[12.5px]" style={{ color: MUTED }}>{a.endedNote}</p>}
        {a.waiting.map((c: Any) => (
          <div key={c.id} className="mt-2 rounded-lg border p-2.5" style={{ borderColor: LINE }} data-change={c.id}>
            <div className="text-[13px] font-semibold">{c.title} <span className="ml-1 text-[11.5px] font-normal" style={{ color: MUTED }}>Waits for you{c.review ? `, ${c.review}` : ""} · <span data-change-from>{fromWords(c)}</span></span></div>
            <WasNow was={c.was} now={c.now} why={c.why} />
            {/* The fit check (scope 3.5, question 11): shown before the yes, never blocks; phase 2 seam (c.fit). */}
            {fitWords(c.fit as FitCheck | undefined) && <span className="mt-1.5 inline-block rounded-full px-2.5 py-px text-[11.5px] font-semibold" style={(c.fit as FitCheck).fits ? { background: "rgba(22,163,74,.10)", color: "#15803D" } : { background: "rgba(217,119,6,.12)", color: "#B45309" }} data-fit-check={(c.fit as FitCheck).fits ? "fits" : "against"}>{fitWords(c.fit as FitCheck)}</span>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Btn primary disabled={busy} data="approve-change" onClick={() => act(`changes/${c.id}/decide`, { decision: "approve" })}>{MANAGER_WORDS.approve}</Btn>
              <Btn data="change-change" onClick={() => openAskArgus({ newChat: true, message: `Change this plan change: ${c.title}` })}>{MANAGER_WORDS.change}</Btn>
              <input aria-label="Your note" placeholder="Your note (optional)" value={note[c.id] || ""} onChange={(e) => setNote({ ...note, [c.id]: e.target.value })} className="rounded-lg border px-2 py-1 text-[12.5px]" style={{ borderColor: LINE }} />
              <Btn disabled={busy} data="decline-change" onClick={() => act(`changes/${c.id}/decide`, { decision: "decline", note: note[c.id] || null })}>{MANAGER_WORDS.decline}</Btn>
            </div>
          </div>
        ))}
      </Card>
      <Card title={`History, ${a.quarter.label}`} tour="manager-adjustments-history">
        {(a.history || []).length === 0 ? <p className="text-[12.5px]" style={{ color: MUTED }}>No changes yet.</p>
          : a.history.map((h: Any) => <div key={h.id} className="border-t py-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-history={h.status}>{h.review ? `${h.review} · ` : ""}{h.status === "approved" ? "Approved" : "Declined"}: {h.title || h.now || "a change"}{h.madeVersion ? ` → version ${h.madeVersion}` : ""}{h.note ? `. Your note: "${h.note}"` : ""} <span style={{ color: MUTED }} data-change-from>· {fromWords(h)}</span></div>)}
      </Card>
    </div>
  );
}

/* ── Needs you ────────────────────────────────────────────────────────────── */

export function NeedsYouTab({ data, busy, act, go }: { data: Any; busy: boolean; act: (p: string, b: Record<string, unknown>) => void; go: (n: Record<string, string | null>) => void }) {
  const n = data.needsYou;
  const waiting = waitingCount(n.items);
  return (
    <div className="flex flex-col gap-2.5">
      <Card title={n.title || "No week planned yet"} tour="manager-needs-you-week"
        right={n.weekId && waiting > 0 ? <Btn primary disabled={busy} data="approve-week" onClick={() => act(`weeks/${n.weekId}/answer`, { answer: "approve_week" })}>{MANAGER_WORDS.approveWeek}</Btn> : null}>
        {(n.happened || []).length > 0 && <p className="text-[12.5px]">{n.happened.join(" ")}</p>}
        {n.usage?.estimatePct !== null && n.usage?.estimatePct !== undefined && <p className="text-[12px]" style={{ color: MUTED }} data-usage-line>{n.usage.actualPct !== null && n.usage.actualPct !== undefined ? MANAGER_WORDS.usage(n.usage.actualPct) : MANAGER_WORDS.usageEstimate(n.usage.estimatePct)}</p>}
        {n.argus && <p className="text-[12.5px] text-amber-800" data-argus-line>{n.argus.words}{n.argus.fix ? ` ${n.argus.fix}` : ""}</p>}
        {(n.items || []).map((x: Any) => (
          <div key={x.key} className="mt-2 flex flex-wrap items-center gap-2 border-t pt-2" style={{ borderColor: LINE }} data-week-line={x.key}>
            <div className="min-w-0 flex-1 text-[12.5px]"><b>{x.title}</b> <span className="ml-1 rounded-full border px-1.5 text-[11px]" style={{ borderColor: LINE }}>{x.stateWords}</span>{x.detail && <div style={{ color: MUTED }}>{x.detail}</div>}</div>
            {x.answerable && !x.answer && n.status === "pending" && (
              <div className="flex gap-1.5">
                <Btn disabled={busy} data="approve-line" onClick={() => act(`weeks/${n.weekId}/answer`, { key: x.key, answer: "approve" })}>{MANAGER_WORDS.approve}</Btn>
                <Btn disabled={busy} data="change-line" onClick={() => act(`weeks/${n.weekId}/answer`, { key: x.key, answer: "change" })}>{MANAGER_WORDS.change}</Btn>
                <Btn disabled={busy} data="skip-line" onClick={() => act(`weeks/${n.weekId}/answer`, { key: x.key, answer: "skip" })}>{MANAGER_WORDS.skip}</Btn>
              </div>
            )}
            {x.answer && <span className="text-[12px]" style={{ color: MUTED }}>{x.answer === "approved" ? "Approved" : x.answer === "changed" ? "Change asked" : "Skipped"}</span>}
          </div>
        ))}
        {(n.notes || []).map((t: string, i: number) => <p key={i} className="mt-1 text-[12px]" style={{ color: MUTED }}>{t}</p>)}
      </Card>
      {n.suggestion && (
        <Card title="IDA suggests, this week" tour="manager-needs-you-suggests"><WasNow was={n.suggestion.was} now={n.suggestion.now} why={n.suggestion.why} /></Card>
      )}
      {(n.planAsks || []).map((a: Any, i: number) => (
        <div key={i} className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-[12.5px]" style={{ borderColor: LINE }} data-plan-ask={a.kind}>
          <span className="flex-1">{a.words}</span>
          <Btn onClick={() => go({ tab: a.open, ...(a.year ? { year: String(a.year), quarter: String(a.quarter) } : {}) })}>{a.open === "adjustments" ? "Open Adjustments" : "Open the draft"}</Btn>
        </div>
      ))}
      <p className="text-[12px]" style={{ color: MUTED }} data-filter-note>{n.filterNote || MANAGER_WORDS.filterNote}</p>
      <p className="text-[12px]" style={{ color: MUTED }} data-also-on-home>{MANAGER_WORDS.alsoOnHome} <Link to="/app" className="underline">Home</Link></p>
    </div>
  );
}

export default ManagerPlanPage;
