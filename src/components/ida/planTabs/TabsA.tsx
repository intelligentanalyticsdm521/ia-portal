// components/ida/planTabs/TabsA.tsx - Summary, Where you stand and Strategy (the first three of the seven tabs; approved
// mockup walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07, built row for row). Every box the old plan page and the four
// strategy pages drew is drawn here by the SAME component (pages/ida/StrategicBusinessPlanPage and
// pages/insights/ManagerPlanPage export them), in its new home: nothing is re-made and nothing is dropped (Gate D,
// lib/planTabsParity.ts). Each tab fits one screen: its parts are sub-pills or a segmented switch, never a long scroll.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BP_WORDS, FOCUS_WORDS, PIECE_LABEL, SERIES_ORDER, START_WORDS, STATUS_WORDS, focusSummary, notReadWords, runDay, statusTone, strategyLine, strategyMeta,
  stepChangeStarter, updateChangeStarter, decideStep, decideUpdate, decisionLine, waitingUpdates, type Piece,
} from "../../../lib/businessPlan";
import { MANAGER_NAMES } from "../../../lib/managerNames";
import { MANAGER_WORDS, managerOfKind } from "../../../lib/managers";
import { HEADLINES, PLAN_HEADLINES, PLAN_PERIOD_WORDS, PERIOD_WORDS, REPORT_WORDS, findingAnchor, headlineCards, rankedColumns, type RankedFinding } from "../../../lib/reportLayout";
import { roleRoute } from "../../../lib/agentNav";
import { HeadlineRow, TopFive } from "../ReportSummary";
import { StrategyFlowStep } from "../StrategyFlow";
import {
  FindingCard, FindingsBox, FocusBox, HistoryTab, JobsEarn, ManagerOfferBox, SmallAccounts, Stands, StartBox, StepsBox, UpdatesBox,
} from "../../../pages/ida/StrategicBusinessPlanPage";
import { AdjustmentsTab, GrowthPlanTab, PlaybookPlanTab, StellaEarnings } from "../../../pages/insights/ManagerPlanPage";
import {
  PLAN_INSIGHTS, PLAN_SHORT, PT_WORDS, STAND_CHARTS, TASK_TONE, TASK_WORDS, WHOLE_CHARTS, measuredMonths, planManager, seriesFacts, type PlanTask,
} from "../../../lib/planTabs";
import { ChartNote, MonthBars, SourceLine } from "./PlanCharts";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { Btn, Card, Eyebrow, Facts, INK, LINE, LinkBtn, MUTED, PhonePanes, PhoneStepper, Quiet, Seg, SubPills, Tag, TINT, UV, UVT, docSection, docStrategy, type PlanCtx } from "./parts";

const pieceFindings = (c: PlanCtx, piece: Piece): RankedFinding[] => (c.page.findings || []).filter((f) => f.piece === piece) as RankedFinding[];
const strategyOf = (c: PlanCtx, piece: Piece) => c.page.strategies.find((s) => s.piece === piece) || null;

/** A Watch or Off plan says so on every tab, with Set to Focus (the mockup's Watch card; the binder's On Watch note). */
export function WatchCard({ c, piece }: { c: PlanCtx; piece: Piece }) {
  const { isPhone } = useBreakpoint();
  const s = strategyOf(c, piece);
  if (!s || s.focus === "focus") return null;
  return (
    <Quiet data={{ "data-plan-watch": piece }}>
      <div className="flex flex-wrap items-center gap-2"><b>{s.strategyName}</b><Tag tone="gray">{FOCUS_WORDS[s.focus]}</Tag></div>
      <span className="text-[12.5px]">{s.focus === "off" ? PT_WORDS.offLine : isPhone ? `On Watch: the ${s.managerName} reads it every month and only flags a big move.` : PT_WORDS.watchLine(s.strategyName, s.managerName)}</span>
      {!isPhone && <span className="text-[12px]" style={{ color: MUTED }}>Same seven tabs, same order. Also opens from {PLAN_INSIGHTS[piece].path}.</span>}
      <div className="flex flex-wrap items-center gap-2">
        <Btn small disabled={c.busy === `focus:${piece}`} onClick={() => c.pickFocus(s, "focus")} data={{ "data-plan-set-focus": piece }}>{PT_WORDS.setFocus}</Btn>
      </div>
      <ManagerOfferBox offer={c.offer} busy={c.offerBusy} refusal={c.offerRefusal} onYes={c.offerYes} onNo={c.offerNo} />
    </Quiet>
  );
}
/** The manager is not switched on, or comes soon: its own words, inside the tab. */
export function ManagerNote({ c, piece }: { c: PlanCtx; piece: Piece }) {
  const d = c.mgr[piece];
  const m = managerOfKind(piece);
  if (!d || !m) return null;
  if (!d.enabled) return <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-managers-off>{d.message || "This page is not switched on yet."}</p>;
  if (d.soon) return <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-manager-soon>{d.message || MANAGER_WORDS.soon(m)}</p>;
  return null;
}

/* ── Summary ─────────────────────────────────────────────────────────────── */

export function SummaryTab({ c }: { c: PlanCtx }) {
  const sub = c.sub === "top5" || c.sub === "strategies" ? c.sub : "overview";
  const run = runDay(c.page.plan?.runAt);
  if (!c.piece) {
    const sum = docSection(c.home, "summary");
    const findings = (c.page.findings || []) as RankedFinding[];
    return (
      <>
        <SubPills label="Summary" value={sub} onPick={(k) => c.go({ sub: k === "overview" ? null : k })} tour="pt-summary-subs"
          items={[{ key: "overview", label: "Overview" }, { key: "strategies", label: BP_WORDS.strategiesTitle }, { key: "top5", label: "Going well / needs improving" }]} />
        {sub === "overview" && (() => {
          const verdict = (
            <Card data={{ "data-pt-verdict": "whole" }} tour="pt-verdict">
              <div className="flex flex-wrap items-center gap-2"><Eyebrow>Where we stand · {planManager("whole")}{run ? ` · run ${run}` : ""}</Eyebrow></div>
              {sum && sum.stand.length ? sum.stand.map((l, i) => <p key={l} className={`m-0 ${i === 0 ? "text-[14.5px] font-semibold" : "text-[12.5px]"}`} style={{ color: INK }} data-pt-stand-line>{l}</p>)
                : <p className="m-0 text-[13px]" style={{ color: MUTED }} data-pt-stand-empty>{sum?.standEmpty || c.page.plan?.summary || "Your plan is not written yet. Work on it with IDA: she asks, you answer, and she writes it from your answers and your own numbers."}</p>}
            </Card>
          );
          const numbers = (
            <>
              <HeadlineRow phoneCols={2} cards={headlineCards(PLAN_HEADLINES, findings)} />
              {findings.length > 0 && <p className="m-0 text-[11.5px]" style={{ color: MUTED }} data-pt-period>{PLAN_PERIOD_WORDS}</p>}
            </>
          );
          const goals = (
            <Card title={`Your ${c.year} goals`} data={{ "data-pt-goals": "" }}>
              {sum && sum.goals.length ? sum.goals.map((g) => (
                <div key={g.piece} className="flex flex-wrap items-baseline gap-x-2 border-t pt-1.5 text-[12.5px] first:border-t-0 first:pt-0" style={{ borderColor: LINE }} data-pt-goal={g.piece}>
                  <b className="text-[15px]" style={{ color: INK }}>{g.big || PLAN_SHORT[g.piece]}</b><span style={{ color: MUTED }}>{g.label}</span>
                  <span className="basis-full" style={{ color: INK }}>{g.headline}</span>
                </div>
              )) : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{sum?.goalsEmpty || "Your goals show here once a strategy has one."}</p>}
            </Card>
          );
          const priorities = (
            <Card title="Three priorities" data={{ "data-pt-priorities": "" }} tour="pt-moves">
              {sum && sum.priorities.length ? sum.priorities.slice(0, 3).map((p, i) => (
                <div key={`${p.name}${i}`} className="grid grid-cols-[26px_minmax(0,1fr)] gap-2.5 text-[12.5px]" data-pt-move={i + 1}>
                  <span className="grid h-[26px] w-[26px] place-items-center rounded-lg text-[12px] font-bold text-white" style={{ background: INK }}>{i + 1}</span>
                  <div><b>{p.name}.</b> <span style={{ color: MUTED }}>{p.words}</span> {p.piece && <LinkBtn onClick={() => c.go({ plan: p.piece, tab: "strategy", sub: null }, { push: true })} data={{ "data-pt-move-open": p.piece }}>{PT_WORDS.seeInitiative} ›</LinkBtn>}</div>
                </div>
              )) : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{sum?.prioritiesEmpty || "Your priorities show here once your plan is written."}</p>}
            </Card>
          );
          return (
            <PhonePanes label="Summary parts"
              panes={[{ key: "stand", label: "Where we stand", node: verdict }, { key: "numbers", label: "Numbers", node: numbers }, { key: "goals", label: "Goals", node: goals }, { key: "top3", label: "Top 3", node: priorities }]}
              desktop={<>{verdict}{numbers}<div className="grid gap-3 min-[761px]:grid-cols-2">{goals}{priorities}</div></>} />
          );
        })()}
        {sub === "strategies" && (
          <div className="grid gap-2.5 min-[761px]:grid-cols-2" data-pt-strategies data-tour="pt-strategies">
            <PhoneStepper rows={SERIES_ORDER.filter((p) => !!strategyOf(c, p))} noun="Strategy" render={(p) => {
              const s = strategyOf(c, p);
              if (!s) return null;
              const part = c.page.parts?.[p];
              const start = (c.page.start || []).find((x) => x.piece === p) || null;
              return (
                <Card key={p} data={{ "data-pt-strategy": p }}>
                  <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-[13.5px]">{s.strategyName}</b><span className="flex gap-1.5"><Tag tone={statusTone(s.status)}>{STATUS_WORDS[s.status]}</Tag><Tag tone={s.focus === "focus" ? "uv" : "gray"}>{FOCUS_WORDS[s.focus]}</Tag></span></div>
                  {/* "from your interview": the goal the owner set in that strategy's interview, else the run's most pressing line. */}
                  <span className="text-[12.5px]" style={{ color: INK }}>{part?.goal ? `From your interview: ${part.goal}` : strategyLine(s, c.page.findings) || PT_WORDS.notWritten}</span>
                  <span className="text-[11.5px]" style={{ color: MUTED }}>{strategyMeta(s)}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <LinkBtn onClick={() => c.go({ plan: p, tab: null, sub: null }, { push: true })} data={{ "data-pt-open-plan": p }}>Open {PLAN_SHORT[p]} ›</LinkBtn>
                    {start && start.live && start.state !== "written" && <Btn small primary onClick={() => c.openInterview(p)} data={{ "data-sbp-start-interview": p }}>{start.state === "not_started" ? START_WORDS.start : START_WORDS.go}</Btn>}
                    {start && !start.live && <Tag tone="gray">{START_WORDS.soon}</Tag>}
                  </div>
                </Card>
              );
            }} />
          </div>
        )}
        {sub === "top5" && (findings.length
          ? <TopFive phonePanes findings={findings} wellTitle={REPORT_WORDS.planWell} focusTitle={REPORT_WORDS.planFocus} pieceLabel={(f) => PIECE_LABEL[f.piece]} onOpen={(key) => c.go({ tab: "stand", sub: "wl", f: key }, { push: true })} />
          : <Quiet>Nothing was found yet. Findings are written at the next run of your plan.</Quiet>)}
      </>
    );
  }
  const piece = c.piece;
  const s = strategyOf(c, piece);
  const part = c.page.parts?.[piece] || null;
  const findings = pieceFindings(c, piece);
  const tasks = c.tasks[piece];
  const doc = docStrategy(c.home, piece);
  return (
    <>
      <SubPills label="Summary" value={sub === "strategies" ? "overview" : sub} onPick={(k) => c.go({ sub: k === "overview" ? null : k })} tour="pt-summary-subs"
        items={[{ key: "overview", label: "Overview" }, { key: "top5", label: "Going well / needs improving" }]} />
      <ManagerNote c={c} piece={piece} />
      {sub !== "top5" && (() => {
        const verdict = (
          <Card data={{ "data-pt-verdict": piece }} tour="pt-verdict">
            <div className="flex flex-wrap items-center gap-2">
              <Eyebrow>The verdict · {planManager(piece)}{run ? ` · run ${run}` : ""}</Eyebrow>
              {s && <Tag tone={statusTone(s.status)}>{STATUS_WORDS[s.status]}</Tag>}
              {s && <Tag tone={s.focus === "focus" ? "uv" : "gray"}>{FOCUS_WORDS[s.focus]}</Tag>}
            </div>
            <p className="m-0 text-[14.5px] leading-[1.55]" style={{ color: INK }} data-pt-verdict-words>{part?.oneLine || (s ? strategyLine(s, c.page.findings) : null) || doc?.empty || PT_WORDS.notWritten}</p>
            {part?.goal && <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-pt-goal-line><b style={{ color: INK }}>The goal:</b> {part.goal}</p>}
          </Card>
        );
        const numbers = (
          <>
            <HeadlineRow phoneCols={2} cards={headlineCards(HEADLINES[piece], findings)} />
            {findings.length > 0 && <p className="m-0 text-[11.5px]" style={{ color: MUTED }} data-pt-period>Findings cover {PERIOD_WORDS[piece]}.</p>}
          </>
        );
        const moves = (
          <Card title={PT_WORDS.topMoves} data={{ "data-pt-moves": piece }} tour="pt-moves">
            {tasks.length === 0 && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{PT_WORDS.noTasks}</p>}
            {tasks.slice(0, 3).map((t, i) => (
              <div key={t.key} className="grid grid-cols-[26px_minmax(0,1fr)] gap-2.5 text-[12.5px]" data-pt-move={i + 1}>
                <span className="grid h-[26px] w-[26px] place-items-center rounded-lg text-[12px] font-bold text-white" style={{ background: INK }}>{i + 1}</span>
                <div><b>{t.title}.</b> <span style={{ color: MUTED }}>{t.who}{t.knowBy ? ` · how we will know: ${t.knowBy}` : ""}</span> <LinkBtn onClick={() => c.go({ tab: "strategy", sub: null, open: String(i + 1) }, { push: true })} data={{ "data-pt-move-open": String(i + 1) }}>{PT_WORDS.seeInitiative} ›</LinkBtn></div>
              </div>
            ))}
          </Card>
        );
        return (
          <>
            <PhonePanes label="Summary parts"
              panes={[{ key: "verdict", label: "Verdict", node: verdict }, { key: "numbers", label: "Numbers", node: numbers }, { key: "moves", label: "Top 3 moves", node: moves }]}
              desktop={<>{verdict}{numbers}{moves}</>} />
            <WatchCard c={c} piece={piece} />
          </>
        );
      })()}
      {sub === "top5" && (findings.length
        ? <TopFive phonePanes findings={findings} onOpen={(key) => c.go({ tab: "stand", sub: "wl", f: key }, { push: true })} />
        : <Quiet data={{ "data-report-empty": "" }}>{MANAGER_WORDS.reportEmpty}</Quiet>)}
    </>
  );
}

/* ── Where you stand ─────────────────────────────────────────────────────── */

function ChartArea({ c, piece, chartKey }: { c: PlanCtx; piece: Piece; chartKey: string }) {
  const chart = STAND_CHARTS[piece].find((x) => x.key === chartKey) || STAND_CHARTS[piece][0];
  const st = c.series[piece];
  const series = useMemo(() => measuredMonths(st.months, st.metrics[chart.metric]), [st, chart.metric]);
  const chartCard = (
    <Card title={chart.title} tour="pt-chart">
      <ChartNote state={st.status} />
      {st.status === "ready" && <MonthBars piece={piece} chart={chart} series={series} />}
      <SourceLine chart={chart} />
    </Card>
  );
  const facts = <Card>{st.status === "ready" && series.data.length ? <Facts rows={seriesFacts(series, chart.fmt, chart.lowerIsBetter)} /> : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>The numbers show here once Insights has measured them.</p>}</Card>;
  return (
    <PhonePanes label="Chart" panes={[{ key: "chart", label: "Chart", node: chartCard }, { key: "facts", label: "The numbers", node: facts }]}
      desktop={<div className="grid gap-3 min-[761px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" data-pt-chart-area={chart.key}>{chartCard}{facts}</div>} />
  );
}
function NotRead({ lines }: { lines: ReadonlyArray<string> }) {
  return (
    <p className="m-0 text-[11.5px]" style={{ color: MUTED }} data-pt-not-read><b>{BP_WORDS.notRead}:</b> {lines.length ? notReadWords(lines as string[]) : REPORT_WORDS.allRead}</p>
  );
}
/** A row opened from the Summary's top five is brought into view and marked. */
function useFindingAt(key: string | null, ready: boolean) {
  useEffect(() => {
    if (!key || !ready) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(findingAnchor(key));
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      el.setAttribute("data-finding-at", "");
    }, 60);
    return () => window.clearTimeout(id);
  }, [key, ready]);
}

export function StandTab({ c, at, typeKey }: { c: PlanCtx; at: string | null; typeKey: string | null }) {
  const { isPhone } = useBreakpoint();
  useFindingAt(at, true);
  if (!c.piece) {
    const sub = ["numbers", "charts", "jobs", "wl", ...(isPhone ? ["notread"] : [])].includes(c.sub || "") ? (c.sub as string) : "numbers";
    return (
      <>
        <SubPills label="Area" value={sub} onPick={(k) => c.go({ sub: k === "numbers" ? null : k, f: null })} tour="pt-stand-subs"
          items={[{ key: "numbers", label: "The business" }, { key: "charts", label: "One chart each" }, { key: "jobs", label: "What jobs earn" }, { key: "wl", label: "Working / not" }, ...(isPhone ? [{ key: "notread", label: "Not read" }] : [])]} />
        {sub === "numbers" && <Stands page={c.page} profit={c.profit} />}
        {sub === "charts" && (
          <div className="grid gap-3 min-[761px]:grid-cols-2" data-pt-whole-charts>
            <PhoneStepper rows={[...WHOLE_CHARTS]} noun="Chart" render={({ piece, chart }) => {
              const st = c.series[piece];
              return (
                <Card key={piece} title={<span>{chart.title} <span className="text-[11px] font-semibold" style={{ color: MUTED }}>{PLAN_SHORT[piece]}</span></span>}>
                  <ChartNote state={st.status} />
                  {st.status === "ready" && <MonthBars piece={piece} chart={chart} series={measuredMonths(st.months, st.metrics[chart.metric])} height={120} />}
                  <SourceLine chart={chart} />
                </Card>
              );
            }} />
          </div>
        )}
        {sub === "jobs" && (
          <>
            <JobsEarn profit={c.profit} onType={(k) => c.go({ plan: "stella", tab: "stand", sub: "jobs", type: k }, { push: true })} />
            {!c.profit && <Quiet>What each kind of job earns shows here once your jobs and your books are read.</Quiet>}
            <LinkBtn onClick={() => c.go({ plan: "stella", tab: "stand", sub: "jobs" }, { push: true })} data={{ "data-pt-open-fin-jobs": "" }}>Open Financial › Where you stand › Job earnings ›</LinkBtn>
          </>
        )}
        {sub === "wl" && ((c.page.findings || []).length ? <FindingsBox findings={c.page.findings} /> : <Quiet>Nothing was found yet. Findings are written at the next run of your plan.</Quiet>)}
        {(!isPhone || sub === "notread") && <NotRead lines={c.page.notRead || []} />}
      </>
    );
  }
  const piece = c.piece;
  const charts = STAND_CHARTS[piece];
  const extra = [{ key: "wl", label: "Working / not" }, { key: "flow", label: "Where you are" }, ...(piece === "stella" ? [{ key: "jobs", label: "Job earnings" }, { key: "small", label: "Small accounts" }] : []), ...(isPhone ? [{ key: "notread", label: "Not read" }] : [])];
  const keys = [...charts.map((x) => x.key), ...extra.map((x) => x.key)];
  const sub = typeKey ? "jobs" : keys.includes(c.sub || "") ? (c.sub as string) : charts[0].key;
  const findings = pieceFindings(c, piece);
  const { well, focus } = rankedColumns(findings);
  const notReadBy = (c.page as unknown as { notReadBy?: Partial<Record<Piece, string[]>> }).notReadBy;
  return (
    <>
      <SubPills label="Area" value={sub} onPick={(k) => c.go({ sub: k === charts[0].key ? null : k, f: null, type: null })} tour="pt-stand-subs"
        items={[...charts.map((x) => ({ key: x.key, label: x.pill })), ...extra]} />
      <ManagerNote c={c} piece={piece} />
      {charts.some((x) => x.key === sub) && <ChartArea c={c} piece={piece} chartKey={sub} />}
      {sub === "wl" && (findings.length === 0
        ? <Quiet data={{ "data-report-empty": "" }}>{MANAGER_WORDS.reportEmpty}</Quiet>
        : (() => {
            const working = (
              <div className="flex flex-col gap-2" data-findings="doing-well"><h3 className="m-0 text-[13px] font-bold" style={{ color: "#15803D" }}>Working <span className="font-normal" style={{ color: MUTED }}>{well.length}</span></h3>{well.length === 0 && <p className="m-0 rounded-[10px] border border-dashed bg-white p-2.5 text-[12.5px]" style={{ borderColor: LINE, color: MUTED }}>{REPORT_WORDS.wellEmpty}</p>}<PhoneStepper rows={well} noun="Finding" render={(f) => <FindingCard key={f.key} f={f} />} /></div>
            );
            const notWorking = (
              <div className="flex flex-col gap-2" data-findings="focus-here"><h3 className="m-0 text-[13px] font-bold" style={{ color: "#B91C1C" }}>Not working <span className="font-normal" style={{ color: MUTED }}>{focus.length}</span></h3>{focus.length === 0 && <p className="m-0 rounded-[10px] border border-dashed bg-white p-2.5 text-[12.5px]" style={{ borderColor: LINE, color: MUTED }}>{REPORT_WORDS.focusEmpty}</p>}<PhoneStepper rows={focus} noun="Finding" render={(f) => <FindingCard key={f.key} f={f} />} /></div>
            );
            return <PhonePanes label="Findings" panes={[{ key: "well", label: `Working ${well.length}`, node: working }, { key: "focus", label: `Not working ${focus.length}`, node: notWorking }]}
              desktop={<div className="grid gap-3 min-[761px]:grid-cols-2" data-pt-working data-tour="pt-working">{working}{notWorking}</div>} />;
          })())}
      {/* Where you are: the five-step flow's second step, its cards and buttons as they were. */}
      {sub === "flow" && <StrategyFlowStep piece={piece} year={c.year} step="assess" onStep={(s) => c.go(s === "assess" ? { sub: "flow" } : s === "track" ? { tab: "review", sub: "track" } : { tab: "strategy", sub: s === "goal" ? "goal" : s === "plan" ? "who" : null, panel: s === "discover" ? "interview" : null })} />}
      {sub === "jobs" && piece === "stella" && <StellaEarnings typeKey={typeKey} go={(n) => c.go({ ...n, sub: "jobs" })} />}
      {sub === "small" && piece === "stella" && (c.page.smallAccounts ? <SmallAccounts small={c.page.smallAccounts} /> : <Quiet>No small accounts in this run.</Quiet>)}
      {(!isPhone || sub === "notread") && <NotRead lines={notReadBy?.[piece] || []} />}
    </>
  );
}

/* ── Strategy ────────────────────────────────────────────────────────────── */

function Initiative({ n, t, open, onToggle, onTasks, onChange }: { n: number; t: PlanTask; open: boolean; onToggle: () => void; onTasks: () => void; onChange: () => void }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-white" style={{ borderColor: open ? UV : LINE }} data-pt-initiative={n}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="grid w-full grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2.5 text-left">
        <span className="grid h-[26px] w-[26px] place-items-center rounded-lg text-[12px] font-bold text-white" style={{ background: INK }}>{n}</span>
        <span className="text-[13px] font-semibold" style={{ color: INK }}>{t.title}</span>
        <span className="flex flex-wrap items-center justify-end gap-1.5"><Tag tone={TASK_TONE[t.status]} data={{ "data-task-status": t.status }}>{TASK_WORDS[t.status]}</Tag>{t.effort && <span className="text-[11.5px]" style={{ color: MUTED }} data-pt-initiative-effort>{t.effort}</span>}</span>
      </button>
      {open && (
        <dl className="m-0 grid grid-cols-1 gap-x-3 gap-y-1 px-3 pb-3 text-[12.5px] min-[641px]:grid-cols-[110px_minmax(0,1fr)] min-[641px]:pl-[48px]" data-pt-initiative-detail>
          <dt className="font-semibold" style={{ color: MUTED }}>What</dt><dd className="m-0 whitespace-pre-wrap">{t.text || t.title}</dd>
          {t.why && <><dt className="font-semibold" style={{ color: MUTED }}>Why</dt><dd className="m-0" data-pt-initiative-why>{t.why}</dd></>}
          <dt className="font-semibold" style={{ color: MUTED }}>Who</dt><dd className="m-0">{t.who}</dd>
          <dt className="font-semibold" style={{ color: MUTED }}>Expected</dt><dd className="m-0">{t.knowBy ? `How we will know: ${t.knowBy}` : "Not set yet."}</dd>
          <dd className="m-0 mt-1 flex flex-wrap gap-1.5 min-[641px]:col-span-2">
            <Btn small onClick={onTasks} data={{ "data-pt-see-tasks": String(n) }}>{PT_WORDS.seeTasks}</Btn>
            <Btn small onClick={onChange} data={{ "data-pt-change-initiative": String(n) }}>{PT_WORDS.changeWithIda}</Btn>
          </dd>
        </dl>
      )}
    </div>
  );
}

/** Your actionable plan, ranked: one step on screen at a time (its Approve, Skip with a reason, Change, Mark it done, Undo), and last month's steps. */
function WholeSteps({ c }: { c: PlanCtx }) {
  const steps = useMemo(() => [...(c.page.steps || [])].sort((a, b) => a.rank - b.rank), [c.page.steps]);
  const at = c.param("step");
  const cur = at === "last" ? null : steps.find((s) => String(s.rank) === at) || steps.find((s) => s.status === "waiting") || steps[0] || null;
  return (
    <>
      <SubPills label="Step" value={at === "last" ? "last" : cur ? String(cur.rank) : ""} onPick={(k) => c.go({ step: k })} tour="pt-steps"
        items={[...steps.map((s) => ({ key: String(s.rank), label: `Step ${s.rank}${s.status === "waiting" ? "" : s.status === "approved" ? " · approved" : s.status === "done" ? " · done" : " · skipped"}` })), { key: "last", label: BP_WORDS.lastMonth }]} />
      <StepsBox steps={cur ? [cur] : []} decisions={at === "last" ? c.page.decisions : []} busy={c.busy}
        onDecide={(s, body) => void c.doing(`step:${s.id}`, () => decideStep(c.lumen, s.id, body))}
        onChange={(s) => c.ask(stepChangeStarter(s))} />
      {at === "last" && <p className="m-0 text-[12px]" style={{ color: MUTED }}>These are the steps you approved or skipped last calendar month. None shows when there were none.</p>}
    </>
  );
}

export function StrategyTab({ c, openN }: { c: PlanCtx; openN: number | null }) {
  const { isPhone } = useBreakpoint();
  const [open, setOpen] = useState<number | null>(openN ?? 1);
  useEffect(() => { if (openN) setOpen(openN); }, [openN]);
  if (!c.piece) {
    const sub = ["focus", "changes", "history"].includes(c.sub || "") ? (c.sub as string) : "plan";
    const n = waitingUpdates(c.page);
    return (
      <>
        <Seg label="Strategy view" value={sub} onPick={(k) => c.go({ sub: k === "plan" ? null : k })} tour="pt-strategy-seg"
          items={[{ key: "plan", label: BP_WORDS.stepsTitle }, { key: "focus", label: BP_WORDS.focusTitle }, { key: "changes", label: PT_WORDS.changes, count: n }, { key: "history", label: PT_WORDS.history }]} />
        {sub === "plan" && (
          <>
            {/* Your focus, at the top of Strategy, with Change. */}
            <p className="m-0 text-[12.5px]" style={{ color: INK }} data-sbp-focus-summary><span className="mr-1 text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: MUTED }}>{BP_WORDS.focusTitle}</span>{focusSummary(c.page.strategies)} <LinkBtn onClick={() => c.go({ sub: "focus" })} data={{ "data-pt-focus-change": "" }}>{BP_WORDS.focusChange}</LinkBtn></p>
            {c.page.plan ? <WholeSteps c={c} /> : (
              <>
                <Quiet data={{ "data-pt-no-plan": "" }}>{BP_WORDS.noPlan(c.year)}</Quiet>
                <StartBox year={c.year} rows={c.page.start || []} hasPlan={false} busy={c.busy === "run"} onStart={(r) => c.openInterview(r.piece)} onDataOnly={c.runFromData} />
              </>
            )}
          </>
        )}
        {sub === "focus" && (
          <>
            <FocusBox strategies={c.page.strategies} busy={c.busy} hasNot={c.hasNot} onPick={c.pickFocus} />
            <ManagerOfferBox offer={c.offer} busy={c.offerBusy} refusal={c.offerRefusal} onYes={c.offerYes} onNo={c.offerNo} />
          </>
        )}
        {sub === "changes" && ((c.page.updates || []).length
          ? <UpdatesBox updates={c.page.updates} busy={c.busy} onDecide={(u, body) => void c.doing(`update:${u.id}`, () => decideUpdate(c.lumen, u.id, body))} onChange={(u) => c.ask(updateChangeStarter(u))} />
          : <Quiet data={{ "data-pt-no-changes": "" }}>No update waits for your yes.</Quiet>)}
        {sub === "history" && <HistoryTab page={c.page} />}
      </>
    );
  }
  const piece = c.piece;
  const m = managerOfKind(piece);
  const d = c.mgr[piece];
  const part = c.page.parts?.[piece] || null;
  const doc = docStrategy(c.home, piece);
  const start = (c.page.start || []).find((r) => r.piece === piece) || null;
  const tasks = c.tasks[piece];
  const adjN = d?.adjustments?.waiting?.length || 0;
  const sub = ["goal", "who", "changes"].includes(c.sub || "") ? (c.sub as string) : "plan";
  const version = d?.plan?.strategy?.version ?? d?.plan?.approved?.version ?? d?.plan?.active?.version ?? c.page.strategies.find((s) => s.piece === piece)?.version ?? null;
  const talk = () => c.ask(`Change something in my ${MANAGER_NAMES[piece].plan}: `);
  const live = d?.enabled && !d?.soon;
  const pieceDecisions = (c.page.decisions || []).filter((x) => x.piece === piece);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Seg label="Strategy view" value={sub} onPick={(k) => c.go({ sub: k === "plan" ? null : k })} tour="pt-strategy-seg"
          items={[{ key: "plan", label: PT_WORDS.thePlan(version) }, { key: "goal", label: "Your goal" }, { key: "who", label: "Who does what" }, { key: "changes", label: PT_WORDS.changes, count: adjN }]} />
        <Btn small onClick={talk} data={{ "data-action": "change-with-ida" }}>{PT_WORDS.changeWithIda}</Btn>
      </div>
      <ManagerNote c={c} piece={piece} />
      {sub === "plan" && (
        <>
          {/* Not written yet: the interview starts here and runs in the Ask IDA panel. */}
          {start && start.state !== "written" && (
            <Quiet data={{ "data-pt-start": piece }}>
              <div className="flex flex-wrap items-center gap-2"><b>{PT_WORDS.notWritten}</b><span style={{ color: MUTED }}>{start.words}</span></div>
              <div className="flex flex-wrap items-center gap-2">
                {start.live
                  ? <Btn primary small onClick={() => c.openInterview(piece)} data={{ "data-sbp-start-interview": piece }}>{start.state === "not_started" ? START_WORDS.start : START_WORDS.go}</Btn>
                  : <Tag tone="gray" data={{ "data-sbp-start-soon": "" }}>{START_WORDS.soon}</Tag>}
                <Btn small onClick={() => c.openInterview(piece)} data={{ "data-sbp-work": piece }}>Work on it with IDA</Btn>
              </div>
            </Quiet>
          )}
          {start && start.state === "written" && <div><LinkBtn onClick={() => c.openInterview(piece)} data={{ "data-sbp-start-interview": piece }}>{START_WORDS.again} ›</LinkBtn></div>}
          {(() => {
            const goalCard = part?.goal ? <Card data={{ "data-pt-goal": piece }}><Eyebrow>The goal</Eyebrow><p className="m-0 text-[14px] font-semibold" style={{ color: INK }}>{part.goal}</p>{part.recommended && <p className="m-0 text-[12.5px]"><b>How:</b> {part.recommended.title.replace(/^[A-C]\.\s*/, "")}. {part.recommended.math}</p>}{part.rateLine && <p className="m-0 text-[12px]" style={{ color: MUTED }}>{part.rateLine}</p>}</Card> : null;
            const initiatives = (
              <div className="flex flex-col gap-2" data-pt-initiatives data-tour="pt-initiatives">
                <PhoneStepper rows={tasks} noun="Initiative" start={Math.max(0, (openN ?? 1) - 1)} render={(t, i) => (
                  <Initiative key={t.key} n={i + 1} t={t} open={isPhone || open === i + 1} onToggle={() => { if (!isPhone) setOpen(open === i + 1 ? null : i + 1); }}
                    onTasks={() => c.go({ tab: "days", sub: null }, { push: true })} onChange={() => c.ask(`Change initiative ${i + 1} of my ${MANAGER_NAMES[piece].plan}: ${t.title}`)} />
                )} />
                {tasks.length === 0 && start?.state === "written" && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{PT_WORDS.noTasks}</p>}
              </div>
            );
            const detail = part ? (
              <Card data={{ "data-pt-part": piece }}>
                {part.gaps.length > 0 && <p className="m-0 text-[12.5px]"><b>Gaps it closes:</b> {part.gaps.map((g) => g.title).join("; ")}.</p>}
                {part.working.length > 0 && <p className="m-0 text-[12.5px]"><b>What's working:</b> {part.working.map((g) => g.title).join("; ")}.</p>}
                {part.consultant.some((x) => x.status === "asked") && <p className="m-0 text-[12.5px]"><b>Consultant work asked for:</b> {part.consultant.filter((x) => x.status === "asked").map((x) => x.title).join("; ")}. A quote comes first; nothing is billed without your yes.</p>}
                {part.brief && <details className="text-[12.5px]" data-pt-told><summary className="cursor-pointer font-semibold">What you told IDA</summary><p className="m-0 mt-1 whitespace-pre-wrap">{part.brief}</p></details>}
                {part.watchOnly && <p className="m-0 text-[12px]" style={{ color: MUTED }}>On Watch: the interview, where you are and the goal only.</p>}
                <p className="m-0 text-[11.5px]" style={{ color: MUTED }}>{part.label}{part.checkInDay ? ` · check-in on day ${part.checkInDay} of each month` : ""}</p>
              </Card>
            ) : null;
            return (
              <PhonePanes label="The plan"
                panes={[{ key: "init", label: "Initiatives", node: initiatives }, ...(goalCard ? [{ key: "goal", label: "The goal", node: goalCard }] : []), ...(detail ? [{ key: "detail", label: "Gaps and notes", node: detail }] : [])]}
                desktop={<>{goalCard}{initiatives}{detail}</>} />
            );
          })()}
          {!part && doc?.empty && start?.state === "written" && <Quiet>{doc.empty}</Quiet>}
          <WatchCard c={c} piece={piece} />
        </>
      )}
      {/* Your goal: the flow's goal cards with their buttons, and the strategy's Goal and How we judge it headings. */}
      {sub === "goal" && (
        <>
          <StrategyFlowStep piece={piece} year={c.year} step="goal" onStep={(s) => c.go(s === "plan" ? { sub: "who" } : s === "goal" ? { sub: "goal" } : s === "assess" ? { tab: "stand", sub: "flow" } : s === "track" ? { tab: "review", sub: "track" } : { sub: null, panel: "interview" })} />
          {live && piece !== "spark" && m && <PlaybookPlanTab data={d} m={m} talk={talk} only={["Goal", "How we judge it"]} />}
        </>
      )}
      {/* Who does what: the flow's plan cards, then the strategy document (Growth: goal cards, channels, calendar, best
          customers, positioning, call scripts, closing, not read, version history; the others: its sections, Change it
          with IDA, Open the Playbook, version history). */}
      {sub === "who" && (
        <>
          <StrategyFlowStep piece={piece} year={c.year} step="plan" onStep={(s) => c.go(s === "plan" ? { sub: "who" } : s === "goal" ? { sub: "goal" } : s === "assess" ? { tab: "stand", sub: "flow" } : s === "track" ? { tab: "review", sub: "track" } : { sub: null, panel: "interview" })} />
          {live && m && (piece === "spark"
            ? <GrowthPlanTab data={d} busy={c.mgrBusy} act={(p, b) => c.act(piece, p, b)} talk={() => c.ask(m.starter)} />
            : <PlaybookPlanTab data={d} m={m} talk={talk} except={["Goal", "How we judge it"]} />)}
          {m && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-playbook-link>{MANAGER_WORDS.howWorks(m)} <Link to={roleRoute(m.role, "playbook")} className="underline">Open the Playbook</Link></p>}
        </>
      )}
      {sub === "changes" && (
        <>
          {live && d.adjustments ? <AdjustmentsTab data={d} busy={c.mgrBusy} act={(p, b) => c.act(piece, p, b)} />
            : <Quiet data={{ "data-pt-no-changes": "" }}>No change waits for your yes.</Quiet>}
          {pieceDecisions.length > 0 && (
            <Card title={BP_WORDS.decisionsTitle} data={{ "data-pt-decisions": piece }}>
              {pieceDecisions.map((x, i) => <p key={`${x.at}-${i}`} className="m-0 border-t py-1.5 text-[12.5px] first:border-t-0" style={{ borderColor: LINE }}>{decisionLine(x)}</p>)}
            </Card>
          )}
          <div style={{ background: TINT }} className="rounded-lg px-3 py-1.5 text-[12px]"><LinkBtn onClick={() => c.go({ plan: null, tab: "strategy", sub: "history" }, { push: true })} data={{ "data-pt-open-history": "" }}>Every version of your plan and all your decisions: Whole business › Strategy › History ›</LinkBtn></div>
        </>
      )}
    </>
  );
}
