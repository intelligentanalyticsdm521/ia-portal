// components/ida/planTabs/TabsB.tsx - 90 days, Forecast, Budget and Monthly review (the last four of the seven tabs;
// approved mockup walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07, built row for row).
//
//   90 days          the plan's tasks by month, each with the status its own record proves (Waiting on you / Scheduled /
//                    Live / Done; decision 5 A) and a "Do it" link to the exact screen; the month picker for the rest
//                    of the year; the weeks of the quarter and the Growth calendar, as the strategy pages drew them
//   Forecast         a measure's Insights series, then "No change" and (with a goal) "With the plan"
//   Budget           only what is stored: the Growth budget, channels and lines, and consultant work still to price
//   Monthly review   forecast beside actual for a month, the check-ins (day N each month, changes waiting, your
//                    decisions), the Growth scorecard, and Track
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { BP_WORDS, SERIES_ORDER, decisionLine, type Piece } from "../../../lib/businessPlan";
import { MANAGER_NAMES } from "../../../lib/managerNames";
import { MANAGER_WORDS, dollars, quarterLine } from "../../../lib/managers";
import { changeWords, trackLine } from "../../../lib/planHome";
import { StrategyFlowStep } from "../StrategyFlow";
import { GrowthResultsTab, PlaybookResultsTab } from "../../../pages/insights/ManagerPlanPage";
import {
  FORECAST_MEASURES, PLAN_SHORT, PT_WORDS, STAND_CHARTS, TASK_TONE, TASK_WORDS, budgetRows, budgetTotals, chartSeries, decisionsIn, fmtValue, goalFor, measuredMonths,
  monthChecks, monthLabel, monthNotes, pageRoute, planMonths, reviewRows, type BudgetRow, type PlanTask,
} from "../../../lib/planTabs";
import { ChartNote, ForecastChart, SourceLine } from "./PlanCharts";
import { ManagerNote, WatchCard } from "./TabsA";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { Any, Btn, Card, Eyebrow, INK, LINE, LinkBtn, MUTED, PhonePanes, PhoneStepper, Quiet, Seg, SubPills, Tag, UVT, docSection, type PlanCtx } from "./parts";

/** Year and Quarter of a product strategy (last, this and next quarter; later ones are disabled), with its quarter line. */
function QuarterPicker({ c, piece }: { c: PlanCtx; piece: Piece }) {
  const d = c.mgr[piece];
  if (!d?.enabled || !d.choices) return null;
  const q = d.plan?.quarter;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]" data-pt-quarter data-tour="pt-quarter">
      <span className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: MUTED }}>Quarter</span>
      {d.choices.options.map((o: Any) => {
        const on = q && q.year === o.year && q.quarter === o.quarter;
        return <button key={o.label} type="button" disabled={!o.enabled} aria-pressed={!!on} title={o.enabled ? undefined : "Not planned yet"} data-quarter={o.label} onClick={() => c.go({ qy: String(o.year), qq: String(o.quarter) })} className="rounded-md border px-2 text-[12px] disabled:cursor-not-allowed disabled:text-slate-300" style={{ borderColor: LINE, fontWeight: on ? 700 : 400 }}>{o.label}</button>;
      })}
      {q && <span style={{ color: MUTED }} data-quarter-line>{quarterLine(q, { weekOf: d.plan?.approved?.weekOfQuarter ?? null, version: d.plan?.approved?.version ?? d.plan?.active?.version ?? null })}</span>}
    </div>
  );
}

/* ── 90 days ─────────────────────────────────────────────────────────────── */

function TaskRow({ t, showPlan }: { t: PlanTask; showPlan?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5 border-b py-2 last:border-b-0" style={{ borderColor: LINE }} data-pt-task={t.key} data-task-status={t.status} data-task-proof={t.proof ? "record" : "none"}>
      <div className="min-w-0">
        <div className="text-[13px]" style={{ color: INK }}>{t.title}</div>
        <div className="text-[11.5px]" style={{ color: MUTED }}>{showPlan ? `${PLAN_SHORT[t.piece]} · ` : ""}{t.who}{t.knowBy ? ` · how we will know: ${t.knowBy}` : ""}</div>
        <Link to={t.doIt.route} className="text-[12px] font-semibold hover:underline" style={{ color: UVT }} data-pt-do-it={t.doIt.exact ? "exact" : "area"}>{PT_WORDS.doIt}: {t.doIt.path} ›</Link>
      </div>
      <Tag tone={TASK_TONE[t.status]} data={{ "data-task-pill": t.status }}>{TASK_WORDS[t.status]}</Tag>
    </div>
  );
}

export function DaysTab({ c }: { c: PlanCtx }) {
  const { first, rest } = planMonths(c.year);
  const month = [...first, ...rest].includes(c.sub || "") ? (c.sub as string) : first[0];
  const months = docSection(c.home, "months");
  const checkins = docSection(c.home, "checkins");
  const filter = c.piece ? null : (SERIES_ORDER.find((p) => p === c.param("only")) || null);
  const pieces = c.piece ? [c.piece] : filter ? [filter] : SERIES_ORDER;
  const tasks = pieces.flatMap((p) => c.tasks[p]);
  const notes = monthNotes(months, month);
  const isFirst = month === first[0];
  const checks = monthChecks(checkins, c.piece);
  const d = c.piece ? c.mgr[c.piece] : null;
  const growth = c.piece === "spark" && d?.enabled && !d.soon ? d.plan?.approved || d.plan?.draft || null : null;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Seg label="Month" value={first.includes(month) ? month : ""} onPick={(k) => c.go({ sub: k === first[0] ? null : k })} items={first.map((m) => ({ key: m, label: m }))} tour="pt-months" />
          <label className="flex items-center gap-1.5 text-[12px]" style={{ color: MUTED }}><span className="hidden min-[641px]:inline">Rest of the year</span>
            <select aria-label="Rest of the year" value={rest.includes(month) ? month : ""} onChange={(e) => c.go({ sub: e.target.value || null })} className="rounded-lg border bg-white px-2 py-1 text-[12.5px]" style={{ borderColor: "#D3D9E8", color: INK }} data-pt-month-picker>
              <option value="">Pick a month</option>
              {rest.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
        </div>
        <span className="hidden text-[12px] min-[641px]:inline" style={{ color: MUTED }}>{c.piece ? PT_WORDS.everyTask : PT_WORDS.wholeTasks}</span>
      </div>
      {!c.piece && (
        <SubPills label="Plan" value={filter || "all"} onPick={(k) => c.go({ only: k === "all" ? null : k })}
          items={[{ key: "all", label: "Every plan" }, ...SERIES_ORDER.map((p) => ({ key: p as string, label: PLAN_SHORT[p], count: c.tasks[p].filter((t) => t.status === "waiting").length }))]} />
      )}
      {c.piece && <ManagerNote c={c} piece={c.piece} />}
      {(() => {
        const taskCard = (
          <Card data={{ "data-pt-tasks": month }} tour="pt-tasks">
            {/* The plan stores when a task starts as the plan year's first month; later months hold the quarter's checks. */}
            {isFirst && <PhoneStepper rows={tasks} noun="Task" render={(t) => <TaskRow key={t.key} t={t} showPlan={!c.piece} />} />}
            {isFirst && tasks.length === 0 && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{PT_WORDS.noTasks}</p>}
            {notes.map((l) => <div key={l} className="border-b py-2 text-[13px] last:border-b-0" style={{ borderColor: LINE, color: INK }} data-pt-month-note>{l}</div>)}
            {(months?.every || []).map((l) => <div key={l} className="border-b py-2 text-[12.5px] last:border-b-0" style={{ borderColor: LINE, color: MUTED }} data-pt-every>{l}</div>)}
            {!isFirst && notes.length === 0 && !(months?.every || []).length && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{months?.empty || `Nothing new starts in ${month}. Your tasks from ${first[0]} keep running.`}</p>}
            <p className="m-0 pt-1 text-[11.5px]" style={{ color: MUTED }} data-pt-status-note>{PT_WORDS.statusNote}</p>
          </Card>
        );
        const checkCard = checks.length > 0 ? (
          <Card data={{ "data-pt-checks": "" }}>
            <Eyebrow>{PT_WORDS.monthEnd}</Eyebrow>
            <div className="flex flex-wrap gap-1.5">{checks.map((x, i) => <Tag key={`${x}${i}`} tone="gray">○ {x}</Tag>)}</div>
          </Card>
        ) : null;
        {/* The Growth calendar (weeks, line, home, budget, target, job), as the Growth Strategy drew it. */}
        const calendar = growth && (growth.lines || []).length > 0 ? (
          <Card title="Calendar" data={{ "data-pt-calendar": "" }} tour="growth-plan-calendar">
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>Weeks</th><th>Line</th><th>Home</th><th>Budget, quarter</th><th>Target</th><th>Job</th></tr></thead>
              <tbody>{growth.lines.map((l: Any) => <tr key={l.id} className="border-t" style={{ borderColor: LINE }} data-plan-line={l.id}><td>{l.weeks}</td><td>{l.title}</td><td>{String(l.home || "").toUpperCase()}</td><td>{dollars(l.budgetCents)}</td><td>{l.target?.target ?? l.target?.name ?? "not set"}</td><td>{d.plan?.jobWords?.[l.job] || l.job}</td></tr>)}</tbody></table></div>
          </Card>
        ) : null;
        {/* Weeks of the quarter (ARION, OLIVER, STELLA), by week, with the quarter picker. */}
        const weeks = c.piece && c.piece !== "spark" && d?.enabled && !d.soon && d.results ? (
          <div className="flex flex-col gap-2" data-pt-weeks>
            <QuarterPicker c={c} piece={c.piece} />
            <PlaybookResultsTab data={d} />
          </div>
        ) : null;
        return (
          <PhonePanes label="This month"
            panes={[{ key: "tasks", label: "Tasks", node: taskCard }, { key: "checks", label: PT_WORDS.monthEnd, node: checkCard }, { key: "calendar", label: "Calendar", node: calendar }, { key: "weeks", label: "By week", node: weeks }]}
            desktop={<>{taskCard}{checkCard}{calendar}{weeks}</>} />
        );
      })()}
      {c.piece && <WatchCard c={c} piece={c.piece} />}
    </>
  );
}

/* ── Forecast ────────────────────────────────────────────────────────────── */

export function ForecastTab({ c }: { c: PlanCtx }) {
  const piece: Piece = c.piece || (SERIES_ORDER.find((p) => p === c.sub) || c.page.strategies.find((s) => s.focus === "focus")?.piece || "arion");
  const measures = FORECAST_MEASURES[piece];
  const key = c.piece ? (measures.find((m) => m.key === c.sub)?.key || measures[0].key) : measures[0].key;
  const chart = measures.find((m) => m.key === key) || measures[0];
  const st = chartSeries(chart, piece, c.series);
  const series = useMemo(() => measuredMonths(st.months, st.data, new Date(), 9), [st.months, st.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const goal = goalFor(piece, chart.metric, c.page.parts?.[piece] as Any);
  const tracks = (docSection(c.home, "checkins")?.tracks || []).filter((t) => t.piece === piece);
  return (
    <>
      {c.piece
        ? <SubPills label="Measure" value={key} onPick={(k) => c.go({ sub: k === measures[0].key ? null : k })} items={measures.map((m) => ({ key: m.key, label: m.pill }))} tour="pt-measures" />
        : <SubPills label="Plan" value={piece} onPick={(k) => c.go({ sub: k })} items={SERIES_ORDER.map((p) => ({ key: p as string, label: PLAN_SHORT[p] }))} tour="pt-measures" />}
      {(() => {
        const head = (
          <>
            <div className="flex flex-wrap items-center gap-2"><h3 className="m-0 text-[14px] font-bold" style={{ color: INK }}>{chart.title.replace(/ by month$/, " a month")}</h3>{series.data.filter((v) => v !== null).length < 12 && st.status === "ready" && <Tag tone="warn">Low confidence: {series.data.filter((v) => v !== null).length} months measured</Tag>}</div>
            <ChartNote state={st.status} />
            {st.status === "ready" && <ForecastChart chart={chart} series={series} goalMonthly={goal?.monthly ?? null} />}
          </>
        );
        const notes = (
          <>
            {goal ? <p className="m-0 text-[12px]" style={{ color: INK }} data-pt-goal-words>{goal.words}</p> : st.status === "ready" && <p className="m-0 text-[12px]" style={{ color: MUTED }} data-pt-no-goal>{PT_WORDS.forecastNoGoal}</p>}
            <SourceLine chart={chart} />
          </>
        );
        const note = <p className="m-0 text-[12px]" style={{ color: MUTED }} data-pt-forecast-note>{PT_WORDS.forecastNote}</p>;
        const chartCard = (
          <>
            <Card data={{ "data-pt-forecast": chart.key }} tour="pt-forecast">{head}{notes}</Card>
            {note}
          </>
        );
        const phoneChart = <Card data={{ "data-pt-forecast": chart.key }} tour="pt-forecast">{head}</Card>;
        const phoneNotes = <Card>{notes}{note}</Card>;
        const trackCards = tracks.length ? (
          <>
            {tracks.map((t) => (
              <Card key={t.piece} title={`${t.short}: the numbers your check-in follows`} data={{ "data-pt-track-rows": t.piece }}>
                {t.rows.map((r) => <p key={r.label} className="m-0 text-[12.5px]" style={{ color: INK }}>{trackLine(r)}</p>)}
              </Card>
            ))}
          </>
        ) : null;
        return (
          <PhonePanes label="Forecast parts"
            panes={[{ key: "chart", label: "Forecast", node: phoneChart }, { key: "notes", label: "How to read it", node: phoneNotes }, { key: "tracks", label: "Check-in numbers", node: trackCards }]}
            desktop={<>{chartCard}{trackCards}</>} />
        );
      })()}
      {c.piece && <WatchCard c={c} piece={c.piece} />}
    </>
  );
}

/* ── Budget ──────────────────────────────────────────────────────────────── */

const usd = (n: number | null) => (n === null ? PT_WORDS.budgetToPrice : `$${Math.round(n).toLocaleString("en-US")}`);

export function BudgetTab({ c }: { c: PlanCtx }) {
  const pieces = c.piece ? [c.piece] : SERIES_ORDER;
  const rows: BudgetRow[] = pieces.flatMap((p) => budgetRows(p, c.page.parts?.[p], c.mgr[p]?.enabled && !c.mgr[p]?.soon ? c.mgr[p]?.plan : null));
  const t = budgetTotals(rows);
  const g = c.piece === "spark" || !c.piece ? c.mgr.spark?.plan : null;
  const gp = g && !g.empty ? g.approved || g.draft : null;
  return (
    <>
      {(() => {
        const tiles = (
          <>
            <div className="grid grid-cols-3 gap-2 min-[641px]:gap-2.5" data-pt-budget-tiles data-tour="pt-budget">
              <Tile label="Known spend a month" big={`$${Math.round(t.monthly).toLocaleString("en-US")}`} sub="from your strategies' own budgets" />
              <Tile label="Planned in all" big={`$${Math.round(t.total).toLocaleString("en-US")}`} sub="the rows below, added up" />
              <Tile label="Still to price" big={String(t.toPrice)} sub="a quote comes first; nothing is billed without your yes" />
            </div>
            {gp?.budget?.gapMonthlyCents ? <p className="m-0 text-[12px]" style={{ color: MUTED }} data-pt-budget-gap>The Growth goal would need about {dollars(gp.budget?.neededMonthlyCents?.value)} a month: a {dollars(gp.budget.gapMonthlyCents)} gap, never spent.</p> : null}
          </>
        );
        const empty = <Quiet data={{ "data-pt-budget-empty": "" }}><b>{PT_WORDS.budgetNone}</b><span className="text-[12.5px]" style={{ color: MUTED }}>A budget is set in the Growth Strategy (its channels and its lines) or by asking for consultant work in a strategy's interview. Nothing is spent without your yes.</span><div><Btn small onClick={() => c.ask(`What will my ${c.piece ? MANAGER_NAMES[c.piece].plan : `${c.year} plan`} cost me a month?`)}>{PT_WORDS.talk}</Btn></div></Quiet>;
        const table = (
          <Card data={{ "data-pt-budget-table": "" }}>
            <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[12.5px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED }}>{!c.piece && <th className="py-1 pr-2">Plan</th>}<th className="py-1 pr-2">Item</th><th className="py-1 pr-2">For</th><th className="py-1 pr-2">When</th><th className="py-1 pr-2 text-right">A month</th><th className="py-1 text-right">Total</th></tr></thead>
              <tbody>
                {rows.map((r) => <tr key={`${r.piece}${r.key}`} className="border-t" style={{ borderColor: LINE }} data-pt-budget-row={r.key}>{!c.piece && <td className="py-1.5 pr-2">{PLAN_SHORT[r.piece]}</td>}<td className="py-1.5 pr-2">{r.item}</td><td className="py-1.5 pr-2">{r.forWhat}</td><td className="py-1.5 pr-2">{r.when}</td><td className="py-1.5 pr-2 text-right">{r.monthly === null && r.total !== null ? "" : usd(r.monthly)}</td><td className="py-1.5 text-right">{usd(r.total)}</td></tr>)}
                <tr className="border-t font-semibold" style={{ borderColor: LINE }} data-pt-budget-total><td className="py-1.5 pr-2" colSpan={c.piece ? 3 : 4}>One total</td><td className="py-1.5 pr-2 text-right">${Math.round(t.monthly).toLocaleString("en-US")}</td><td className="py-1.5 text-right">${Math.round(t.total).toLocaleString("en-US")}</td></tr>
              </tbody>
            </table></div>
          </Card>
        );
        // A phone reads one line of the budget at a time (Back / Next), never a table that scrolls sideways.
        const lines = (
          <PhoneStepper rows={rows} noun="Line" render={(r) => (
            <Card key={`${r.piece}${r.key}`} data={{ "data-pt-budget-row": r.key }}>
              <b className="text-[13.5px]" style={{ color: INK }}>{r.item}</b>
              <span className="text-[12.5px]" style={{ color: MUTED }}>{!c.piece ? `${PLAN_SHORT[r.piece]} · ` : ""}{r.forWhat} · {r.when}</span>
              <span className="text-[12.5px]" style={{ color: INK }}>A month: <b>{r.monthly === null && r.total !== null ? "none" : usd(r.monthly)}</b> · Total: <b>{usd(r.total)}</b></span>
            </Card>
          )} />
        );
        const books = (c.piece === "stella" || !c.piece) ? <p className="m-0 text-[12px]" style={{ color: MUTED }}>Your books' own budget, month by month against actual, is on <Link to={pageRoute("stella_budgets")} className="font-semibold hover:underline" style={{ color: UVT }} data-pt-open-budgets>Ledger &amp; Reporting › Bills, Assets &amp; Budgets › Budgets ›</Link></p> : null;
        return (
          <PhonePanes label="Budget parts"
            panes={[{ key: "totals", label: "Totals", node: tiles }, { key: "lines", label: "Line by line", node: rows.length === 0 ? empty : lines }, { key: "books", label: "Your books", node: books }]}
            desktop={<>{tiles}{rows.length === 0 ? empty : table}{books}</>} />
        );
      })()}
      {c.piece && <WatchCard c={c} piece={c.piece} />}
    </>
  );
}
function Tile({ label, big, sub }: { label: string; big: string; sub: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border bg-white px-3 py-2.5" style={{ borderColor: LINE }} data-pt-tile={label}>
      <span className="text-[11.5px] min-[641px]:text-[12px]" style={{ color: MUTED }}>{label}</span>
      <span className="text-[18px] font-bold min-[641px]:text-[21px]" style={{ color: INK }}>{big}</span>
      <span className="hidden text-[11.5px] min-[641px]:block" style={{ color: MUTED }}>{sub}</span>
    </div>
  );
}

/* ── Monthly review ──────────────────────────────────────────────────────── */

const TRACK_TONE = { yes: "ok", zero: "bad", under: "warn", unread: "gray" } as const;

export function ReviewTab({ c }: { c: PlanCtx }) {
  const { isPhone } = useBreakpoint();
  const checkins = docSection(c.home, "checkins");
  if (!c.piece) {
    const wholeReview = (
      <Card title="One review, every plan" data={{ "data-pt-review-whole": "" }} tour="pt-review">
          <p className="m-0 text-[12.5px]" style={{ color: INK }}>{checkins?.rule || "Each month IDA puts what you said beside what your data shows. A change waits for your yes; IDA never changes your plan alone."}</p>
          {checkins?.empty && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{checkins.empty}</p>}
          <PhoneStepper rows={checkins?.tracks || []} noun="Plan" render={(t) => (
            <div key={t.piece} className="border-t pt-2 text-[12.5px]" style={{ borderColor: LINE }} data-pt-track={t.piece}>
              <div className="flex flex-wrap items-center gap-2"><b>{t.short}: day {t.day} of each month</b>{t.waiting > 0 && <Tag tone="warn">{t.waiting} {t.waiting === 1 ? "change waits" : "changes wait"}</Tag>}<LinkBtn onClick={() => c.go({ plan: t.piece, tab: "review", sub: null }, { push: true })}>Open {t.short} ›</LinkBtn></div>
              {t.rows.map((r) => <div key={r.label}>{trackLine(r)}</div>)}
              {t.changes.map((x) => <div key={x.label} style={{ color: MUTED }}>{changeWords(x)}</div>)}
            </div>
          )} />
        </Card>
    );
    const wholeDecisions = (
      <Card title={BP_WORDS.decisionsTitle} data={{ "data-pt-review-decisions": "" }}>
          {(checkins?.decisions || c.page.decisions || []).length === 0 ? <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{BP_WORDS.decisionsEmpty}</p>
            : (checkins?.decisions || c.page.decisions).slice(0, 6).map((x, i) => <p key={`${x.at}-${i}`} className="m-0 border-t py-1.5 text-[12.5px] first:border-t-0" style={{ borderColor: LINE }}>{decisionLine(x)}</p>)}
        </Card>
    );
    return (
      <>
        <PhonePanes label="Review parts"
          panes={[
            { key: "tracks", label: "Each plan", node: wholeReview },
            { key: "decisions", label: BP_WORDS.decisionsTitle, node: wholeDecisions },
          ]}
          desktop={<>{wholeReview}{wholeDecisions}</>} />
      </>
    );
  }
  const piece = c.piece;
  const d = c.mgr[piece];
  const st = c.series[piece];
  const charts = STAND_CHARTS[piece];
  const now = new Date();
  const cur = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const full = st.months.filter((m) => m < cur).slice(-3).reverse();
  const month = full.includes(c.param("m") || "") ? (c.param("m") as string) : full[0] || "";
  const track = (checkins?.tracks || []).find((t) => t.piece === piece) || null;
  const subs = [{ key: "month", label: "This month" }, { key: "checkins", label: "Check-ins", count: track?.waiting || 0 }, { key: "track", label: "Track" }, ...(piece === "spark" ? [{ key: "scorecard", label: "Growth scorecard" }] : [])];
  const sub = subs.some((s) => s.key === c.sub) ? (c.sub as string) : "month";
  const rows = month ? reviewRows(charts, st.months, st.metrics, month) : [];
  const findings = (c.page.findings || []).filter((f) => f.piece === piece);
  const changed = month ? decisionsIn(c.page.decisions, month, piece) : [];
  const waiting = c.tasks[piece].filter((t) => t.status !== "done").slice(0, 4);
  const happened = <Card title="What happened">{findings.length ? <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-[12.5px]">{findings.slice(0, 3).map((f) => <li key={f.key}>{f.words}</li>)}</ul> : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{MANAGER_WORDS.reportEmpty}</p>}</Card>;
  const changedCard = <Card title="What we changed">{changed.length ? <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-[12.5px]">{changed.slice(0, 4).map((x, i) => <li key={`${x.at}${i}`}>{x.kind === "approved" ? "Approved" : x.kind === "declined" ? "Declined" : "Skipped"}: {x.words}</li>)}</ul> : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>No decision was recorded in {month ? monthLabel(month, true) : "this month"}.</p>}</Card>;
  const nextCard = <Card title="Next month's focus">{waiting.length ? <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-[12.5px]">{waiting.map((t) => <li key={t.key}>{t.title}</li>)}</ul> : <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{PT_WORDS.noTasks}</p>}</Card>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Seg label="Review" value={sub} onPick={(k) => c.go({ sub: k === "month" ? null : k })} items={subs} tour="pt-review" />
        <div className="flex flex-wrap items-center gap-2">
          {sub === "month" && full.length > 0 && (
            <select aria-label="Month" value={month} onChange={(e) => c.go({ m: e.target.value })} className="rounded-lg border bg-white px-2 py-1 text-[12.5px]" style={{ borderColor: "#D3D9E8", color: INK }} data-pt-review-month>
              {full.map((m) => <option key={m} value={m}>{monthLabel(m, true)}</option>)}
            </select>
          )}
          <Btn small onClick={() => c.ask(`Walk me through the ${month ? monthLabel(month, true) : "latest"} review of my ${MANAGER_NAMES[piece].plan}`)} data={{ "data-action": "talk" }}>{PT_WORDS.talk}</Btn>
        </div>
      </div>
      <ManagerNote c={c} piece={piece} />
      {sub === "month" && (() => {
        const measures = st.status === "ready" && rows.length > 0 ? (
          <Card data={{ "data-pt-review-table": month }}>
                      {isPhone ? (
                        <PhoneStepper rows={rows} noun="Measure" render={(r) => (
                          <div key={r.key} className="flex flex-col gap-1 text-[12.5px]" data-pt-review-row={r.key}>
                            <b className="text-[14px]" style={{ color: INK }}>{r.measure}</b>
                            <span style={{ color: MUTED }}>Forecast {r.forecast}</span>
                            <span>Actual <b className="text-[16px]">{r.actual}</b></span>
                            <span><Tag tone={TRACK_TONE[r.onTrack]}>{r.words}</Tag></span>
                          </div>
                        )} />
                      ) : (
                        <>
                          <div className="overflow-x-auto"><table className="w-full min-w-[440px] text-[12.5px]">
                            <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: MUTED }}><th className="py-1 pr-2">Measure</th><th className="py-1 pr-2 text-right">Forecast</th><th className="py-1 pr-2 text-right">Actual</th><th className="py-1">On track?</th></tr></thead>
                            <tbody>{rows.map((r) => <tr key={r.key} className="border-t" style={{ borderColor: LINE }} data-pt-review-row={r.key}><td className="py-1.5 pr-2">{r.measure}</td><td className="py-1.5 pr-2 text-right">{r.forecast}</td><td className="py-1.5 pr-2 text-right"><b>{r.actual}</b></td><td className="py-1.5"><Tag tone={TRACK_TONE[r.onTrack]}>{r.words}</Tag></td></tr>)}</tbody>
                          </table></div>
                          <p className="m-0 text-[11.5px]" style={{ color: MUTED }}>{PT_WORDS.reviewForecast}</p>
                          <SourceLine chart={charts[0]} />
                        </>
                      )}
                    </Card>
        ) : null;
        const nextLine = <Quiet data={{ "data-pt-review-next": "" }}><span className="text-[12.5px]">{PT_WORDS.reviewNext(track?.day ?? c.page.parts?.[piece]?.checkInDay ?? null)}</span></Quiet>;
        return (
          <>
            <ChartNote state={st.status} />
            <PhonePanes label="This month in parts"
              panes={[{ key: "measures", label: "Measures", node: measures }, { key: "happened", label: "What happened", node: happened }, { key: "changed", label: "What we changed", node: changedCard }, { key: "next", label: "Next month", node: <>{nextCard}{nextLine}</> }]}
              desktop={<>{measures}<div className="grid gap-2.5 min-[761px]:grid-cols-3" data-pt-review-three>{happened}{changedCard}{nextCard}</div>{nextLine}</>} />
          </>
        );
      })()}
      {/* Check-ins: day N each month, changes waiting, your decisions. */}
      {sub === "checkins" && (
        <Card title={track ? `${track.short}: day ${track.day} of each month` : "Check-ins"} data={{ "data-pt-checkins": piece }}>
          <p className="m-0 text-[12.5px]" style={{ color: INK }}>{checkins?.rule || "Each month IDA puts what you said beside what your data shows. A change waits for your yes; IDA never changes your plan alone."}</p>
          {!track && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>{checkins?.empty || "No check-in day is set for this strategy yet. It is picked in the interview's Track step."}</p>}
          {track && track.waiting > 0 && <div className="flex flex-wrap items-center gap-2"><Tag tone="warn">{track.waiting} {track.waiting === 1 ? "change waits" : "changes wait"} for your yes</Tag><LinkBtn onClick={() => c.go({ sub: "track" })}>Decide in Track ›</LinkBtn></div>}
          {track?.rows.map((r) => <p key={r.label} className="m-0 text-[12.5px]">{trackLine(r)}</p>)}
          {track?.changes.map((x) => <p key={x.label} className="m-0 text-[12.5px]" style={{ color: MUTED }}>{changeWords(x)}</p>)}
          {(c.page.decisions || []).filter((x) => x.piece === piece).slice(0, 5).map((x, i) => <p key={`${x.at}-${i}`} className="m-0 border-t py-1.5 text-[12.5px]" style={{ borderColor: LINE }}>{decisionLine(x)}</p>)}
        </Card>
      )}
      {/* Track: the flow's fifth step (its check-in day, the numbers, what you said beside your data, each card's buttons). */}
      {sub === "track" && <StrategyFlowStep piece={piece} year={c.year} step="track" onStep={(s) => c.go(s === "track" ? { sub: "track" } : s === "assess" ? { tab: "stand", sub: "flow" } : { tab: "strategy", sub: s === "goal" ? "goal" : s === "plan" ? "who" : null, panel: s === "discover" ? "interview" : null })} />}
      {/* Growth scorecard, each line against its target, monthly review counts (with the quarter picker). */}
      {sub === "scorecard" && piece === "spark" && (d?.enabled && !d.soon && d.results
        ? <div className="flex flex-col gap-2"><QuarterPicker c={c} piece={piece} /><GrowthResultsTab data={d} go={(n) => c.go(n.tab === "adjustments" ? { tab: "strategy", sub: "changes" } : n)} /></div>
        : <Quiet>The Growth scorecard shows here once a Growth Strategy runs for a quarter.</Quiet>)}
      <WatchCard c={c} piece={piece} />
    </>
  );
}
