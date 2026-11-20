// StrategyFlow - the strategy consultant flow, drawn ONCE for both screens (A-SBP-CONSULTANT-FLOW; approved by Brandon
// 20 Nov 2026: walks/MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20, all 10 decisions as recommended).
//
//   StrategyFlowChatCard   the Ask IDA chat's strategy_flow part: THE WHOLE JOB IN THE CHAT, one card at a time
//                          (memory feedback_ida_chat_first: "I should just be able to chat with IDA and not have to
//                          go to shit tons of different screens"). Discover (Approve / Change / Skip), Where you are,
//                          Your goal (Accept / Adjust), Who does what (Approve / Change / Skip, Ask IA about this),
//                          Track (the monthly check-in), then "Write my plan from my answers".
//   StrategyFlowStep       one step as a tab's body on the strategy page (the optional full view, decision 1 A).
// Both read LUMEN's one FlowView (GET /il/business-plan/flow/:piece) and post the same decisions, so an answer given
// in the chat is there on the page and the other way round. Every number shows the screen it came from; a number
// nobody has says "Not measured yet". No model is called by a card: only the brief (once, when the interview ends)
// and writing the plan use AI, and the card says so.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { BUSINESS_PLAN_ROUTE, refusalWords, setPieceFocus, type Piece, type PlanApi } from "../../lib/businessPlan";
import {
  COLUMN_LABEL, FLOW_WORDS as W, SOURCE_TAG, cardStatusWords, decideCard, decideCheckIn, decideGoal, decidePlanCard, getFlow, goalAsk, goalEntryValue, goalSuggestedWords, goalTargetRow, setCheckIn, writePlanFromFlow,
  type Assess, type AssessRow, type CompareRow, type DiscoverCard, type RetiredAnswer, type FlowSource, type FlowStepKey, type FlowView, type Goal, type PlanCard, type PlanColumn,
} from "../../lib/strategyFlow";

const LINE = "#E2E6EF";
const MUTED = "#7A8397";
const BTN = "rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-50";
const PLAIN = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-800 disabled:opacity-50";
const TONE: Record<string, { bg: string; fg: string }> = {
  doing_well: { bg: "rgba(22,163,74,.10)", fg: "#15803D" }, watch: { bg: "rgba(217,119,6,.12)", fg: "#B45309" }, focus: { bg: "rgba(220,38,38,.10)", fg: "#B91C1C" },
};

type Api = PlanApi & { ready: boolean };
type Act = (run: () => Promise<FlowView>) => Promise<boolean>;

/** The flow's state for one strategy and year: the view, and one function that runs a decision and keeps its answer. */
export function useStrategyFlow(piece: Piece, year: number) {
  const api = useSparkApi() as unknown as Api;
  const [view, setView] = useState<FlowView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback((refresh = false) => {
    if (!api.ready) return;
    getFlow(api, piece, year, refresh).then((v) => { setView(v); setError(null); }).catch((e: unknown) => { setError(refusalWords(e, W.loadFailed)); });
  }, [api, piece, year]);
  useEffect(() => { load(); }, [load]);
  const act: Act = useCallback(async (run) => {
    setBusy(true); setSaid(null); setError(null);
    try { const v = await run(); setView(v); if (v.message) setSaid(v.message); return true; }
    catch (e) { setError(refusalWords(e)); return false; }
    finally { setBusy(false); }
  }, []);
  return { api, view, error, said, busy, act, load, setSaid };
}

function SourceLinks({ sources }: { sources: Array<FlowSource | null> }) {
  const list = sources.filter((s): s is FlowSource => !!s && !!s.label);
  if (!list.length) return null;
  return (
    <span className="text-[11.5px]" style={{ color: MUTED }} data-flow-source>
      Source: {list.map((s, i) => <span key={`${s.label}${i}`}>{i > 0 ? ", " : ""}<Link to={s.path} className="underline">{s.label}</Link></span>)}
    </span>
  );
}

function Usage({ words }: { words?: string }) {
  if (!words) return null;
  return <p className="m-0 text-[11.5px]" style={{ color: MUTED }} data-flow-usage><b>AI usage:</b> {words}</p>;
}

/** The five steps as a row of pills (the chat card's head; the page uses its own tab row). */
function StepRow({ view }: { view: FlowView }) {
  return (
    <div className="flex flex-wrap gap-1" data-flow-steps>
      {(view.steps || []).map((s) => (
        <span key={s.key} data-flow-step={s.key} data-state={s.state}
          className="inline-flex items-center gap-1 rounded-full border px-2 py-px text-[11.5px] font-semibold"
          style={s.state === "current" ? { background: "#0B1020", color: "#fff", borderColor: "#0B1020" } : s.state === "done" ? { borderColor: LINE, color: "#15803D" } : { borderColor: LINE, color: MUTED }}>
          {s.state === "done" ? <Check className="h-3 w-3" aria-hidden /> : s.n} {s.label}
        </span>
      ))}
    </div>
  );
}

/* ── 1 Discover ─────────────────────────────────────────────────────────── */

function CardData({ card }: { card: DiscoverCard }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-2" data-flow-card-data>
      <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{W.has}</div>
      {card.data.length === 0 && <div className="text-[12.5px]" style={{ color: MUTED }}>Nothing: only you can answer this one.</div>}
      {card.data.map((d, i) => (
        <div key={i} className="mt-0.5 text-[12.5px]" data-measured={d.measured ? "yes" : "no"}>
          {d.measured ? d.text : <span><span className="rounded-full border border-dashed px-1.5 text-[11px]" style={{ borderColor: "#CBD5E1", color: MUTED }}>{W.notMeasured}</span> {d.text.replace(/:\s*not measured yet/i, "")}</span>}
          {d.source && <> <SourceLinks sources={[d.source]} /></>}
        </div>
      ))}
    </div>
  );
}

/** One interview card, open: the question, why, the data, IDA's draft, and Approve / Change / Skip. */
function OpenCard({ card, total, busy, onDecide }: { card: DiscoverCard; total: number; busy: boolean; onDecide: (action: "approve" | "change" | "skip", answer?: string) => void }) {
  const [typing, setTyping] = useState(!card.draft);
  const [text, setText] = useState(card.status === "changed" ? card.answer || "" : "");
  useEffect(() => { setTyping(!card.draft); setText(card.status === "changed" ? card.answer || "" : ""); }, [card.key, card.draft, card.status, card.answer]);
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-card={card.key} data-tour="strategy-card-decide">
      <div className="text-[11.5px] font-semibold" style={{ color: MUTED }}>Question {card.seq} of {total}</div>
      <div className="text-[14px] font-semibold text-slate-900" data-flow-question>{card.question}</div>
      <div className="text-[12.5px]"><b>{W.why}:</b> {card.why}</div>
      {/* D-SBP-QUESTIONS-TOO-ABSTRACT (Brandon's walk, 20 Nov 2026: "what am I supposed to put here"): generic examples as
          chips; a tap puts the words in the answer box, to edit before Save my answer. Nothing is saved by the tap. */}
      {(card.examples || []).length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" data-flow-examples>
          <span className="text-[11.5px] font-semibold" style={{ color: MUTED }}>{W.forExample}</span>
          {(card.examples || []).map((e) => (
            <button key={e} type="button" disabled={busy} onClick={() => { setText(e); setTyping(true); }} data-action="use-example"
              className="rounded-full border bg-white px-2.5 py-0.5 text-left text-[12px] text-slate-700 hover:bg-slate-50 disabled:opacity-50" style={{ borderColor: "#CBD5E1" }}>{e}</button>
          ))}
          <span className="text-[11px]" style={{ color: MUTED }}>{W.exampleHint}</span>
        </div>
      )}
      <CardData card={card} />
      {card.draft && (
        <div className="rounded-lg border px-2.5 py-2" style={{ borderColor: LINE }} data-flow-draft>
          <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: MUTED }}>{W.draft}</div>
          <div className="whitespace-pre-wrap text-[12.5px]">{card.draft}</div>
        </div>
      )}
      {typing && (
        <textarea aria-label="Your answer" value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={card.draft ? "Type your own answer" : "Type your answer"}
          className="w-full rounded-lg border px-2.5 py-2 text-[13px]" style={{ borderColor: LINE }} data-flow-answer />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {card.draft && !typing && <button type="button" className={BTN} disabled={busy} onClick={() => onDecide("approve")} data-action="approve-card">{W.approve}</button>}
        {!typing && <button type="button" className={PLAIN} disabled={busy} onClick={() => setTyping(true)} data-action="change-card">{W.change}</button>}
        {typing && <button type="button" className={BTN} disabled={busy || !text.trim()} onClick={() => onDecide("change", text.trim())} data-action="save-card">{W.save}</button>}
        {typing && card.draft && <button type="button" className={PLAIN} disabled={busy} onClick={() => setTyping(false)} data-action="back-card">{W.back}</button>}
        <button type="button" className={PLAIN} disabled={busy} onClick={() => onDecide("skip")} data-action="skip-card">{W.skip}</button>
        <span className="text-[11.5px]" style={{ color: MUTED }}>{W.skipNote}</span>
      </div>
    </div>
  );
}

/** The answered cards, as a list: status, the answer, and Change to open one again. */
function AnsweredList({ cards, retired = [], busy, onReopen, open }: { cards: DiscoverCard[]; retired?: RetiredAnswer[]; busy: boolean; onReopen: (key: string) => void; open?: boolean }) {
  const done = cards.filter((c) => c.status !== "waiting");
  if (!done.length && !retired.length) return null;
  return (
    <details className="rounded-lg border bg-white px-2.5 py-1.5" style={{ borderColor: LINE }} data-flow-answered open={open}>
      <summary className="cursor-pointer text-[12.5px] font-semibold">{W.allQuestions(cards.length)} · {done.length} answered or skipped</summary>
      {cards.map((c) => (
        <div key={c.key} className="mt-1.5 border-t pt-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-flow-row={c.key} data-status={c.status}>
          <div><b>{c.seq}. {c.question}</b> <span className="ml-1 rounded-full border px-1.5 text-[11px]" style={{ borderColor: LINE, color: MUTED }}>{cardStatusWords(c.status)}</span>
            {c.status !== "waiting" && <button type="button" className="ml-2 text-[11.5px] underline disabled:opacity-50" disabled={busy} onClick={() => onReopen(c.key)} data-action="reopen-card">Change my answer</button>}</div>
          {c.answer && <div className="whitespace-pre-wrap" style={{ color: "#334155" }}>{c.answer}</div>}
          {c.decidedBy && c.status !== "waiting" && <div className="text-[11px]" style={{ color: MUTED }}>answered by {c.decidedBy}</div>}
        </div>
      ))}
      {/* An answer to a question IDA no longer asks is never lost: it stays here under its own question. */}
      {retired.filter((r) => r.answer).map((r) => (
        <div key={r.key} className="mt-1.5 border-t pt-1.5 text-[12.5px]" style={{ borderColor: LINE }} data-flow-retired={r.key}>
          <div className="text-[11px]" style={{ color: MUTED }}>{W.retiredTitle}</div>
          <div><b>{r.question}</b></div>
          <div className="whitespace-pre-wrap" style={{ color: "#334155" }}>{r.answer}</div>
        </div>
      ))}
    </details>
  );
}

function DiscoverStep({ view, busy, act, api, all }: { view: FlowView; busy: boolean; act: Act; api: Api; all?: boolean }) {
  const d = view.discover!;
  const current = d.cards.find((c) => c.key === d.currentKey) || null;
  const decide = (key: string) => (action: "approve" | "change" | "skip", answer?: string) => { void act(() => decideCard(api, view.piece, view.year, key, { action, answer })); };
  const reopen = (key: string) => { void act(() => decideCard(api, view.piece, view.year, key, { action: "reopen" })); };
  return (
    <div className="flex flex-col gap-2" data-flow-section="discover" data-tour="strategy-step-discover">
      <div className="text-[12.5px]" style={{ color: MUTED }}>{d.answered} of {d.total} answered · IDA already has data for {d.withData} of them</div>
      {current && <OpenCard card={current} total={d.total} busy={busy} onDecide={decide(current.key)} />}
      {!current && <div className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200" data-flow-discover-done>{W.discoverDone(d.total)}</div>}
      {view.brief && <div className="rounded-lg border bg-white px-2.5 py-2 text-[12.5px]" style={{ borderColor: LINE }} data-flow-brief><b>Your brief:</b> <span className="whitespace-pre-wrap">{view.brief.text}</span></div>}
      <AnsweredList cards={d.cards} retired={d.retired} busy={busy} onReopen={reopen} open={all} />
      <Usage words={view.usage?.discover} />
    </div>
  );
}

/* ── 2 Where you are ────────────────────────────────────────────────────── */

function Row({ r }: { r: AssessRow }) {
  const tone = TONE[r.verdict] || TONE.watch;
  return (
    <div className="rounded-lg border bg-white px-2.5 py-2" style={{ borderColor: LINE }} data-flow-finding={r.key}>
      <div className="flex flex-wrap items-center gap-2"><b className="text-[13px]">{r.title}</b><span className="rounded-full px-2 py-px text-[11px] font-semibold" style={{ background: tone.bg, color: tone.fg }} data-verdict={r.verdict}>{r.verdictWords}</span></div>
      <div className="text-[12.5px]">{r.detail}</div>
      <SourceLinks sources={r.sources} />
    </div>
  );
}

export function AssessBlock({ a, usage }: { a: Assess; usage?: string }) {
  return (
    <div className="flex flex-col gap-2.5" data-flow-section="assess" data-tour="strategy-step-assess">
      <p className="m-0 text-[11.5px]" style={{ color: MUTED }} data-flow-stamp>{a.stamp}</p>
      <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]" data-flow-tiles>
        {a.tiles.map((t) => (
          <div key={t.key} className="rounded-lg border bg-white px-2.5 py-1.5" style={{ borderColor: LINE }} data-flow-tile={t.key} data-measured={t.measured ? "yes" : "no"}>
            <div className="text-[11.5px]" style={{ color: MUTED }}>{t.label}</div>
            <div className={t.measured ? "text-[17px] font-semibold" : "text-[12.5px]"} style={t.measured ? undefined : { color: MUTED }}>{t.value}</div>
            {t.sub && <div className="text-[11.5px]" style={{ color: t.move === "up" ? "#1D9E75" : t.move === "down" ? "#D85A30" : MUTED }}>{t.sub}</div>}
          </div>
        ))}
      </div>
      <div className="rounded-lg border bg-white px-2.5 py-2 text-[13px]" style={{ borderColor: LINE }} data-flow-one-line><b>In one line</b> {a.oneLine}</div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-2" data-flow-column="working">
          <h3 className="m-0 text-[13px] font-bold text-slate-900">{W.working} <span className="font-normal" style={{ color: MUTED }}>{a.working.total > a.working.top.length ? `top ${a.working.top.length} of ${a.working.total}` : `${a.working.total}`}</span></h3>
          {a.working.top.map((r) => <Row key={r.key} r={r} />)}
          {a.working.total === 0 && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>Nothing measured here yet.</p>}
        </div>
        <div className="flex flex-col gap-2" data-flow-column="gaps">
          <h3 className="m-0 text-[13px] font-bold text-slate-900">{W.gaps} <span className="font-normal" style={{ color: MUTED }}>{a.gaps.total > a.gaps.top.length ? `top ${a.gaps.top.length} of ${a.gaps.total} · by what they cost you` : `${a.gaps.total}`}</span></h3>
          {a.gaps.top.map((r) => <Row key={r.key} r={r} />)}
          {a.gaps.total === 0 && <p className="m-0 text-[12.5px]" style={{ color: MUTED }}>No gap can be read from your numbers yet.</p>}
        </div>
      </div>
      {a.compared.rows.length > 0 && (
        <div className="rounded-lg border bg-white px-2.5 py-2" style={{ borderColor: LINE }} data-flow-compared>
          <h3 className="m-0 text-[13px] font-bold text-slate-900">{W.compared} <span className="font-normal" style={{ color: MUTED }}>{W.publicOnly}</span></h3>
          <table className="mt-1 w-full text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>Site</th><th>Avg position</th><th>On page one</th><th>Where from</th></tr></thead>
            <tbody>{a.compared.rows.map((r) => <tr key={r.site} className="border-t" style={{ borderColor: LINE, fontWeight: r.you ? 600 : 400 }}><td>{r.site}</td><td>{r.avgPosition}</td><td>{r.onPageOne}</td><td>{r.from}</td></tr>)}</tbody></table>
        </div>
      )}
      <p className="m-0 text-[12px]" style={{ color: MUTED }} data-flow-privacy>{a.compared.privacy}</p>
      <div className="rounded-lg border bg-white px-2.5 py-2" style={{ borderColor: LINE }} data-flow-cant-control>
        <h3 className="m-0 text-[13px] font-bold text-slate-900">{W.cantControl}</h3>
        <ul className="m-0 mt-1 list-disc pl-5 text-[12.5px]">{a.cantControl.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
      <details className="rounded-lg border bg-white px-2.5 py-1.5" style={{ borderColor: LINE }} data-flow-full-report>
        <summary className="cursor-pointer text-[12.5px] font-semibold">{W.fullReport(a.report.total)}</summary>
        <table className="mt-1.5 w-full text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>Check</th><th>What IDA found</th><th>Source</th></tr></thead>
          <tbody>{a.report.rows.map((r) => (
            <tr key={r.check} className="border-t align-top" style={{ borderColor: LINE }} data-measured={r.measured ? "yes" : "no"}>
              <td className="pr-2 font-semibold">{r.check}</td>
              <td className="pr-2">{r.measured ? r.found : <span><span className="rounded-full border border-dashed px-1.5 text-[11px]" style={{ borderColor: "#CBD5E1", color: MUTED }}>{W.notMeasured}</span>{r.flag ? ` ${r.flag}` : ""}</span>}</td>
              <td>{r.source ? <Link to={r.source.path} className="underline">{r.source.label}</Link> : ""}</td>
            </tr>
          ))}</tbody></table>
        <div className="mt-1 text-[11.5px]" style={{ color: MUTED }}>{a.report.measured} of {a.report.total} checks have a number today.</div>
      </details>
      <Usage words={usage} />
    </div>
  );
}

/* ── 3 Your goal ────────────────────────────────────────────────────────── */

/**
 * Your goal. EACH STRATEGY CARRIES ITS OWN GOAL WORDS (A-SBP-GROWTH-FLOW, 20 Nov 2026): the question, the box and the
 * row come from the strategy's view (Digital Brand: website quote requests a quarter; Growth: your revenue goal for the
 * year, in dollars, with its four goal tiles). Every owner-set number is a GOAL (Brandon, 20 Nov 2026: "we need to say
 * goal or target, probably goal").
 */
export function GoalStep({ view, busy, act, api }: { view: FlowView; busy: boolean; act: Act; api: Api }) {
  const g = view.goal as Goal;
  const [adjusting, setAdjusting] = useState(g.needsTarget);
  const [n, setN] = useState<string>(goalEntryValue(g));
  useEffect(() => { setAdjusting(g.needsTarget); }, [g.needsTarget]);
  const row = goalTargetRow(g);
  const num = Math.round(Number(String(n).replace(/[$,\s]/g, "")));
  const save = async () => { if (!Number.isFinite(num) || num < 1) return; if (await act(() => decideGoal(api, view.piece, view.year, { action: "adjust", target: num }))) setAdjusting(false); };
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-section="goal" data-tour="strategy-goal-accept">
      <div className="text-[11.5px] font-semibold" style={{ color: MUTED }}>{g.title} for {view.year}</div>
      <div className="text-[14px] font-semibold text-slate-900" data-flow-goal-headline>{g.headline}</div>
      <table className="w-full text-[12.5px]"><tbody>
        {g.inputs.map((i) => <tr key={i.label} className="border-t" style={{ borderColor: LINE }}><td>{i.label}{i.detail ? <span style={{ color: MUTED }}> ({i.detail})</span> : null}</td><td className="text-right font-semibold">{i.value}{i.source && <span className="ml-1 rounded-full border px-1.5 text-[10.5px] font-normal" style={{ borderColor: LINE, color: MUTED }}>{SOURCE_TAG[i.source] || i.source}</span>}</td></tr>)}
        <tr className="border-t" style={{ borderColor: LINE }}><td colSpan={2}>{g.rateLine}</td></tr>
        {row && <tr className="border-t" style={{ borderColor: LINE }} data-flow-goal-row><td>{row.label}</td><td className="text-right font-semibold">{row.value}<span className="ml-1 rounded-full border px-1.5 text-[10.5px] font-normal" style={{ borderColor: LINE, color: MUTED }}>{SOURCE_TAG[row.source] || "You said"}</span></td></tr>}
      </tbody></table>
      {/* The strategy's own goal tiles (Growth: the four of the Growth Strategy page, each with its source). */}
      {(g.tiles || []).length > 0 && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-flow-goal-tiles>
          {(g.tiles || []).map((t) => (
            <div key={t.key} className="rounded-lg border px-2.5 py-1.5" style={{ borderColor: LINE }} data-flow-goal-tile={t.key}>
              <div className="text-[11.5px]" style={{ color: MUTED }}>{t.label}</div>
              <div className="text-[17px] font-semibold">{t.value}</div>
              {t.source && <span className="rounded-full border px-1.5 text-[10.5px]" style={{ borderColor: LINE, color: MUTED }}>{SOURCE_TAG[t.source] || t.source}</span>}
              {t.note && <div className="text-[11px]" style={{ color: MUTED }}>{t.note}</div>}
            </div>
          ))}
        </div>
      )}
      {g.notMeasured && <p className="m-0 text-[12.5px] text-amber-800" data-flow-goal-unmeasured>{g.notMeasured}</p>}
      {g.paths.length > 0 && (
        <div data-flow-goal-paths>
          <div className="text-[12.5px] font-semibold">What it takes{g.paths.length > 1 ? `: ${g.paths.length} ways` : ""}</div>
          {g.paths.map((p) => (
            <div key={p.key} className="mt-1 rounded-lg border px-2.5 py-1.5 text-[12.5px]" style={{ borderColor: p.recommended ? "#0B1020" : LINE }} data-flow-path={p.key} data-realistic={p.realistic ? "yes" : "no"}>
              <b>{p.title}</b>{p.recommended && <span className="ml-1.5 rounded-full bg-slate-900 px-1.5 text-[10.5px] font-semibold text-white">IDA recommends</span>} {p.math}{p.note && <span className="ml-1 font-semibold text-rose-700">{p.note}</span>}
            </div>
          ))}
        </div>
      )}
      {g.supporting.length > 0 && (
        <table className="w-full text-[12.5px]" data-flow-goal-supporting><thead><tr className="text-left" style={{ color: MUTED }}><th>Also watched</th><th>Now</th><th>Goal</th><th>Why this goal</th></tr></thead>
          <tbody>{g.supporting.map((s) => <tr key={s.label} className="border-t" style={{ borderColor: LINE }}><td>{s.label}</td><td>{s.now}</td><td>{s.target || "your goal"}</td><td>{s.why}</td></tr>)}</tbody></table>
      )}
      <p className="m-0 text-[12px]" style={{ color: MUTED }}><b>What we can't promise</b> {g.cantPromise}</p>
      {g.status === "accepted" && !adjusting && <div className="text-[12.5px] font-semibold text-emerald-700" data-flow-goal-accepted>Accepted{g.acceptedBy ? ` by ${g.acceptedBy}` : ""}.</div>}
      {adjusting ? (
        <div className="flex flex-wrap items-center gap-2" data-flow-goal-target>
          <label className="text-[12.5px]" htmlFor={`goal-${view.piece}`}>{goalAsk(g)}</label>
          <span className="inline-flex items-center gap-1">
            {g.entry?.prefix && <span className="text-[13px] font-semibold">{g.entry.prefix}</span>}
            <input id={`goal-${view.piece}`} type="number" min={g.entry?.min ?? 1} value={n} onChange={(e) => setN(e.target.value)} className={`${g.entry?.prefix ? "w-32" : "w-24"} rounded-lg border px-2 py-1 text-[13px]`} style={{ borderColor: LINE }} data-flow-goal-entry />
          </span>
          <button type="button" className={BTN} disabled={busy || !(num >= 1)} onClick={() => void save()} data-action="set-target">{W.setTarget}</button>
          {!g.needsTarget && <button type="button" className={PLAIN} disabled={busy} onClick={() => setAdjusting(false)}>{W.back}</button>}
          {g.suggested && g.needsTarget && <span className="text-[11.5px]" style={{ color: MUTED }}>IDA suggests {goalSuggestedWords(g)}: {g.suggested.why} The goal is yours to set.</span>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {g.status !== "accepted" && <button type="button" className={BTN} disabled={busy} onClick={() => void act(() => decideGoal(api, view.piece, view.year, { action: "accept" }))} data-action="accept-goal">{W.accept}</button>}
          <button type="button" className={PLAIN} disabled={busy} onClick={() => setAdjusting(true)} data-action="adjust-goal">{W.adjust}</button>
          <span className="text-[11.5px]" style={{ color: MUTED }}>{g.adjustNote}</span>
        </div>
      )}
      <Usage words={view.usage?.goal} />
    </div>
  );
}

/* ── 4 Who does what ────────────────────────────────────────────────────── */

function PlanCardBox({ c, view, busy, act, api }: { c: PlanCard; view: FlowView; busy: boolean; act: Act; api: Api }) {
  const plan = view.plan!;
  const [mode, setMode] = useState<"" | "change" | "skip">("");
  const [text, setText] = useState("");
  const send = (body: Parameters<typeof decidePlanCard>[4]) => act(() => decidePlanCard(api, view.piece, view.year, c.key, body)).then((ok) => { if (ok) { setMode(""); setText(""); } });
  const decided = c.status !== "waiting";
  return (
    <div className="rounded-lg border bg-white px-2.5 py-2" style={{ borderColor: LINE }} data-flow-plan-card={c.key} data-column={c.column} data-status={c.status}>
      <div className="text-[13px]">{c.product && <span className="mr-1.5 rounded-full border px-1.5 text-[10.5px] font-semibold" style={{ borderColor: LINE }}>{c.product}</span>}<b>{c.title}</b></div>
      <div className="text-[12.5px]">{c.detail}</div>
      <div className="text-[11.5px]" style={{ color: MUTED }}>{[c.closes ? `Closes: ${c.closes}` : null, c.knowBy ? `Know it by: ${c.knowBy}` : null, c.effort].filter(Boolean).join(" · ")}</div>
      {c.change && <div className="text-[12.5px]"><b>Your change:</b> {c.change}</div>}
      {decided ? (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px]">
          <span className="font-semibold" style={{ color: c.status === "skipped" ? MUTED : "#15803D" }} data-flow-plan-status>{c.status === "asked" ? W.asked : `${cardStatusWords(c.status)}${c.status === "skipped" && c.reason ? `: ${c.reason}` : ""}${c.handedTo && c.status !== "skipped" ? ` · handed to ${c.product}` : ""}`}</span>
          {c.status !== "asked" && <button type="button" className="underline disabled:opacity-50" disabled={busy} onClick={() => void send({ action: "reopen" })} data-action="reopen-plan-card">Undo</button>}
        </div>
      ) : mode === "change" ? (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <input aria-label="What to change" value={text} onChange={(e) => setText(e.target.value)} placeholder="What should change on this card?" className="min-w-[220px] flex-1 rounded-lg border px-2 py-1 text-[12.5px]" style={{ borderColor: LINE }} />
          <button type="button" className={BTN} disabled={busy || !text.trim()} onClick={() => void send({ action: "change", text: text.trim() })} data-action="save-plan-change">Keep it with my change</button>
          <button type="button" className={PLAIN} onClick={() => setMode("")}>{W.back}</button>
        </div>
      ) : mode === "skip" ? (
        <div className="mt-1 flex flex-wrap items-center gap-1.5" data-flow-skip-reasons>
          <span className="text-[12px]" style={{ color: MUTED }}>Why? (optional)</span>
          {plan.skipReasons.map((r) => <button key={r} type="button" className={PLAIN} disabled={busy} onClick={() => void send({ action: "skip", reason: r })}>{r}</button>)}
          <button type="button" className={PLAIN} disabled={busy} onClick={() => void send({ action: "skip" })} data-action="skip-plan-no-reason">Just skip</button>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {c.column === "consultant"
            ? (plan.ownConsultant ? <span className="text-[12px]" style={{ color: MUTED }}>Yours to sell: nobody to ask.</span>
              : <button type="button" className={BTN} disabled={busy} onClick={() => void send({ action: "ask" })} data-action="ask-ia" data-tour="strategy-consultant-ask">{W.askIa}</button>)
            : <>
                <button type="button" className={BTN} disabled={busy} onClick={() => void send({ action: "approve" })} data-action="approve-plan-card">{W.approve}</button>
                <button type="button" className={PLAIN} disabled={busy} onClick={() => setMode("change")} data-action="change-plan-card">{W.change}</button>
              </>}
          <button type="button" className={PLAIN} disabled={busy} onClick={() => setMode("skip")} data-action="skip-plan-card">{W.skip}</button>
        </div>
      )}
    </div>
  );
}

function PlanStepView({ view, busy, act, api, all, onFocus }: { view: FlowView; busy: boolean; act: Act; api: Api; all?: boolean; onFocus: () => void }) {
  const plan = view.plan!;
  if (plan.watchOnly) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-section="plan" data-flow-watch>
        <div className="text-[13px]">{plan.watchWords}</div>
        {plan.watchKept ? <div className="text-[12.5px] font-semibold" style={{ color: MUTED }}>Kept on Watch: no plan cards and no weekly work.</div> : null}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BTN} disabled={busy} onClick={onFocus} data-action="make-focus">{W.makeFocus}</button>
          {!plan.watchKept && <button type="button" className={PLAIN} disabled={busy} onClick={() => void act(() => decidePlanCard(api, view.piece, view.year, "__watch", { action: "skip" }))} data-action="keep-watch">{W.keepWatch}</button>}
        </div>
      </div>
    );
  }
  const cols: PlanColumn[] = ["you", "ida", "consultant"];
  const shown = all ? plan.cards : plan.cards.filter((c) => c.status !== "waiting" || c.key === plan.current?.key);
  return (
    <div className="flex flex-col gap-2" data-flow-section="plan" data-tour="strategy-plan-columns">
      <div className="text-[12.5px]" style={{ color: MUTED }}>{plan.decided} of {plan.total} cards decided{plan.removed.length ? ` · left out because you said no: ${plan.removed.join(", ")}` : ""}</div>
      <div className={all ? "grid gap-3 md:grid-cols-3" : "flex flex-col gap-2"}>
        {cols.map((col) => {
          const mine = shown.filter((c) => c.column === col);
          if (!mine.length) return null;
          return (
            <div key={col} className="flex flex-col gap-2" data-flow-plan-column={col}>
              <h3 className="m-0 text-[13px] font-bold text-slate-900">{COLUMN_LABEL(col, plan.ownConsultant)} <span className="font-normal" style={{ color: MUTED }}>{plan.cards.filter((c) => c.column === col).length} cards</span></h3>
              {mine.map((c) => <PlanCardBox key={c.key} c={c} view={view} busy={busy} act={act} api={api} />)}
            </div>
          );
        })}
      </div>
      <p className="m-0 text-[12px]" style={{ color: MUTED }} data-flow-consultant-note>{plan.consultantNote}</p>
      <Usage words={`${view.usage?.plan || ""} Approving an IDA card hands the work to that product's manager; nothing is posted, spent or switched on without your yes, and a price, discount or spend change still asks once more.`} />
    </div>
  );
}

/* ── 5 Track, and writing the plan ──────────────────────────────────────── */

/**
 * The check-in's comparison (Brandon's rule, 20 Nov 2026: answers are the owner's starting beliefs; "If some says facebook
 * ads get us the most business and then we analyze the plan for a few months and say actually google business is
 * providing more value ... we may want to boost more focus there"). What you said sits beside what your data shows;
 * where they disagree ONE change card waits (Was / Now / Why, Approve the change / Keep what I said). IDA never changes
 * the plan alone.
 */
export function CheckInCompare({ rows, words, busy, onDecide }: { rows: CompareRow[]; words?: string | null; busy: boolean; onDecide: (key: string, action: "approve" | "decline" | "reopen") => void }) {
  if (!rows.length) return null;
  return (
    <div className="flex flex-col gap-1.5" data-flow-compare data-tour="strategy-check-in-compare">
      <div className="text-[13px] font-semibold text-slate-900">{W.compareTitle}</div>
      {words && <p className="m-0 text-[12px]" style={{ color: MUTED }}>{words}</p>}
      <table className="w-full text-[12.5px]"><thead><tr className="text-left" style={{ color: MUTED }}><th>What</th><th>{W.youSaid}</th><th>{W.dataShows}</th><th /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.key} className="border-t align-top" style={{ borderColor: LINE }} data-flow-compare-row={r.key} data-agree={r.agree ? "yes" : "no"}>
            <td className="pr-2 font-semibold">{r.label}</td><td className="pr-2">{r.said}</td>
            <td className="pr-2">{r.data}{r.source && <> <SourceLinks sources={[r.source]} /></>}</td>
            <td style={{ color: r.agree ? "#15803D" : "#B45309" }}>{r.agree ? W.agree : "They differ"}</td>
          </tr>
        ))}</tbody></table>
      {rows.filter((r) => r.change).map((r) => (
        <div key={r.key} className="rounded-lg border bg-white px-2.5 py-2 text-[12.5px]" style={{ borderColor: LINE }} data-flow-change={r.key} data-status={r.change!.status}>
          <div className="font-semibold">{r.label}</div>
          <div><span className="font-semibold" style={{ color: MUTED }}>Was </span>{r.change!.was}</div>
          <div><span className="font-semibold" style={{ color: MUTED }}>Now </span>{r.change!.now}</div>
          <div className="text-[12px]" style={{ color: MUTED }}>Why: {r.change!.why}</div>
          {r.change!.status === "waiting" ? (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button type="button" className={BTN} disabled={busy} onClick={() => onDecide(r.key, "approve")} data-action="approve-check-in">{W.approveChange}</button>
              <button type="button" className={PLAIN} disabled={busy} onClick={() => onDecide(r.key, "decline")} data-action="decline-check-in">{W.declineChange}</button>
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="font-semibold" style={{ color: r.change!.status === "approved" ? "#15803D" : MUTED }}>{r.change!.status === "approved" ? W.changeApproved : W.changeDeclined}</span>
              <button type="button" className="underline disabled:opacity-50" disabled={busy} onClick={() => onDecide(r.key, "reopen")} data-action="reopen-check-in">Undo</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function TrackStepView({ view, busy, act, api }: { view: FlowView; busy: boolean; act: Act; api: Api }) {
  const t = view.track!;
  const [day, setDay] = useState<number>(t.day || t.suggestedDay);
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-section="track" data-tour="strategy-track">
      <div className="text-[13px] font-semibold text-slate-900">Your goal, month by month</div>
      <table className="w-full text-[12.5px]" data-flow-track-rows><thead><tr className="text-left" style={{ color: MUTED }}><th>What we track</th><th>Start</th><th>Next months</th><th>Goal</th></tr></thead>
        <tbody>{t.rows.map((r) => <tr key={r.label} className="border-t" style={{ borderColor: LINE }}><td>{r.label}</td><td>{r.start}</td><td style={{ color: MUTED }}>not measured yet</td><td>{r.target}</td></tr>)}</tbody></table>
      <p className="m-0 text-[12px]" style={{ color: MUTED }}>{t.monthsNote}</p>
      <div className="text-[12.5px]" data-flow-track-happened>
        <b>What happened so far</b> {t.happened.approved.length} card{t.happened.approved.length === 1 ? "" : "s"} approved, {t.happened.skipped.length} skipped, {t.happened.asked.length} sent to IA.
      </div>
      <p className="m-0 text-[12.5px]">{t.words}</p>
      <div className="flex flex-wrap items-center gap-2" data-flow-track-day>
        <span className="text-[12.5px]">Check in on day</span>
        {t.dayChoices.map((d) => <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)} className="rounded-md border px-2 py-0.5 text-[12.5px]" style={{ borderColor: day === d ? "#0B1020" : LINE, fontWeight: day === d ? 700 : 400 }} data-day={d}>{d}</button>)}
        <span className="text-[12.5px]">of each month</span>
        <button type="button" className={t.set && day === t.day ? PLAIN : BTN} disabled={busy || (t.set && day === t.day)} onClick={() => void act(() => setCheckIn(api, view.piece, view.year, day))} data-action="set-check-in">{t.set && day === t.day ? "Check-in set" : W.setCheckIn}</button>
      </div>
      <CheckInCompare rows={t.compare || []} words={t.compareWords} busy={busy} onDecide={(key, action) => void act(() => decideCheckIn(api, view.piece, view.year, key, action))} />
      <p className="m-0 text-[12px]" style={{ color: MUTED }}>{t.rule}</p>
    </div>
  );
}

function WriteStep({ view, busy, act, api }: { view: FlowView; busy: boolean; act: Act; api: Api }) {
  if (view.written) {
    return (
      <div className="flex flex-col gap-1.5 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-section="written">
        <div className="text-[13px] font-semibold text-emerald-700" data-flow-written>{W.written(view.written.version)}</div>
        <div className="text-[12.5px]">{view.written.keptEarlier ? `${W.keptEarlier} ` : ""}{W.waitsApproval}</div>
        <div className="flex flex-wrap gap-2">
          <Link to={BUSINESS_PLAN_ROUTE} className={BTN} data-action="open-plan">{W.openPlan}</Link>
          <button type="button" className={PLAIN} disabled={busy} onClick={() => void act(() => writePlanFromFlow(api, view.piece, view.year))} data-action="write-again">Write it again from my answers</button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-section="write">
      <div className="text-[13px] font-semibold text-slate-900">Your answers are in. Ready to write the plan.</div>
      <div className="text-[12.5px]">{W.writeNote}</div>
      <div><button type="button" className={BTN} disabled={busy} onClick={() => void act(() => writePlanFromFlow(api, view.piece, view.year))} data-action="write-plan">{busy ? "Writing your plan..." : W.write(view.year)}</button></div>
      <Usage words={view.usage?.write} />
    </div>
  );
}

function Shell({ children, view, error, said, busy }: { children: React.ReactNode; view: FlowView | null; error: string | null; said: string | null; busy: boolean }) {
  return (
    <>
      {error && <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200" data-flow-error>{error}</div>}
      {said && <div role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] ring-1 ring-slate-200" data-flow-said>{said}</div>}
      {!view && !error && <div className="flex items-center gap-2 text-[12.5px]" style={{ color: MUTED }}><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Reading your numbers...</div>}
      {view && view.enabled === false && <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-flow-off>{view.message || "This is not switched on yet."}</p>}
      {view?.locked && <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-flow-locked>{view.lockedWords}</p>}
      {view?.soon && <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-flow-soon>{view.message}</p>}
      {children}
      {busy && <div className="flex items-center gap-2 text-[11.5px]" style={{ color: MUTED }}><Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Saving...</div>}
    </>
  );
}

const live = (v: FlowView | null): v is FlowView => !!v && v.enabled !== false && !v.locked && !v.soon && !!v.discover;

/**
 * THE CHAT CARD: the whole job, in order, in Ask IDA's chat. It shows what is decided so far (collapsed) and the
 * ONE thing that needs the owner now; "Where you are" is read before the goal ("See my goal").
 */
export function StrategyFlowChatCard({ piece, year }: { piece: Piece; year: number }) {
  const f = useStrategyFlow(piece, year);
  const { view, api, busy, act } = f;
  const [sawAssess, setSawAssess] = useState(false);
  // Once this strategy's plan is written the card offers the next one, right here in the same chat (the plan runs
  // Digital Brand first, then Growth).
  const [nextOpen, setNextOpen] = useState(false);
  const makeFocus = async () => { try { await setPieceFocus(api, piece, "focus"); f.load(); } catch (e) { f.setSaid(refusalWords(e)); } };
  const step = view?.step;
  const next = live(view) && view.written ? view.next || null : null;
  // "Where you are" is read first: the goal opens on "See my goal" (and stays open once it is accepted).
  const goalOpen = live(view) && !!view.goal && (sawAssess || step !== "goal");
  return (
    <>
    <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-[13px] text-slate-800" data-do-part="strategy_flow" data-flow-piece={piece} data-tour="ida-strategy-flow-card">
      {live(view) && (
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-[13.5px]">{view.name}</b>
          <span className="text-[11.5px]" style={{ color: MUTED }}>{view.site?.domain ? `${view.site.domain} · ` : ""}{view.year}</span>
          <StepRow view={view} />
        </div>
      )}
      <Shell view={view} error={f.error} said={f.said} busy={busy}>
        {live(view) && (
          <>
            <DiscoverStep view={view} busy={busy} act={act} api={api} />
            {view.assess && (
              <>
                <AssessBlock a={view.assess} usage={view.usage?.assess} />
                {!goalOpen && <div><button type="button" className={BTN} onClick={() => setSawAssess(true)} data-action="see-goal">{W.seeGoal}</button></div>}
              </>
            )}
            {goalOpen && <GoalStep view={view} busy={busy} act={act} api={api} />}
            {view.plan && <PlanStepView view={view} busy={busy} act={act} api={api} onFocus={() => void makeFocus()} />}
            {view.track && <TrackStepView view={view} busy={busy} act={act} api={api} />}
            {(step === "write" || step === "done") && <WriteStep view={view} busy={busy} act={act} api={api} />}
            {next && !nextOpen && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3" style={{ borderColor: LINE }} data-flow-next={next.piece} data-tour="ida-strategy-flow-next">
                <span className="min-w-0 flex-1 text-[12.5px]">{next.words}</span>
                <button type="button" className={BTN} onClick={() => setNextOpen(true)} data-action="start-next-strategy">{W.startNext(next)}</button>
              </div>
            )}
            <div className="text-[11.5px]" style={{ color: MUTED }}>
              <Link to={`${view.path}?tab=${step === "write" || step === "done" ? "track" : step}`} className="underline" data-action="open-full-view">{W.openFull}</Link> (optional: the same cards as tabs on the {view.name} page)
            </div>
          </>
        )}
      </Shell>
    </div>
    {next && nextOpen && <StrategyFlowChatCard piece={next.piece} year={year} />}
    </>
  );
}

/** ONE STEP as a tab's body on the strategy page (the full view): every card of the step, not one at a time. */
export function StrategyFlowStep({ piece, year, step, onStep }: { piece: Piece; year: number; step: FlowStepKey; onStep: (s: FlowStepKey) => void }) {
  const f = useStrategyFlow(piece, year);
  const { view, api, busy, act } = f;
  const makeFocus = async () => { try { await setPieceFocus(api, piece, "focus"); f.load(); } catch (e) { f.setSaid(refusalWords(e)); } };
  const wait = (words: string, to: FlowStepKey, label: string) => (
    <div className="rounded-lg border bg-white px-3 py-2 text-[12.5px]" style={{ borderColor: LINE }} data-flow-wait={step}>
      {words} <button type="button" className="underline" onClick={() => onStep(to)}>{label}</button>
    </div>
  );
  return (
    <div className="flex flex-col gap-2.5" data-flow-page-step={step}>
      <Shell view={view} error={f.error} said={f.said} busy={busy}>
        {live(view) && step === "discover" && <DiscoverStep view={view} busy={busy} act={act} api={api} all />}
        {live(view) && step === "assess" && (view.assess ? <AssessBlock a={view.assess} usage={view.usage?.assess} /> : wait(`IDA builds Where you are when all ${view.discover!.total} questions are answered or skipped (${view.discover!.answered} so far).`, "discover", "Go to the interview"))}
        {live(view) && step === "goal" && (view.goal ? <GoalStep view={view} busy={busy} act={act} api={api} /> : wait("Your goal is built from your answers.", "discover", "Go to the interview"))}
        {live(view) && step === "plan" && (view.plan ? <PlanStepView view={view} busy={busy} act={act} api={api} all onFocus={() => void makeFocus()} /> : wait("The cards are built to reach your goal. Accept it first.", "goal", "Go to your goal"))}
        {live(view) && step === "track" && (view.track
          ? <><TrackStepView view={view} busy={busy} act={act} api={api} />{(view.step === "write" || view.step === "done") && <WriteStep view={view} busy={busy} act={act} api={api} />}</>
          : wait("The monthly check-in starts once the Who does what cards are decided.", "plan", "Go to Who does what"))}
      </Shell>
    </div>
  );
}

export default StrategyFlowChatCard;
