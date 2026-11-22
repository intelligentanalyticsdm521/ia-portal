// components/ida/PlanWork.tsx - THE INTERVIEW LIVES INSIDE THE PLAN (approved mockup walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT
// _2026-11-20 v6, decisions 2 and 3; Brandon on Intelligent Analytics, 22 Nov 2026: "I don't know if things are
// running I don't know if I'm done, it also started a digital brand chat instead of keeping it inside the business
// plan.").
//
//   PlanWorkHead    the top of the plan while you work on it: its name and status, Your plan | Work on it with IDA,
//                   the four strategies each with its status (not started / step N of 5 / done), the five steps of
//                   the one you are in (done, current, next), and ONE line: where you are and whether anything is
//                   running.
//   PlanHappening   the right pane's What's happening tab: each thing Waiting on you, Running (in which product,
//                   since when) or Done, and After this.
//
// Both draw LUMEN's GET /il/business-plan/home (lib/planHome.ts); nothing is worked out here.
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useChatPane } from "./ChatPane";
import { PANE_WORDS } from "../../lib/chatDocuments";
import { HOME_WORDS, TAG_WORDS, happeningRows, sinceWords, type Happening, type HappeningState, type PlanHome } from "../../lib/planHome";
import type { Piece } from "../../lib/businessPlan";

const INK = "#0B1020";
const MUTED = "#5A6478";
const LINE = "#E2E6F0";
const UV = "#8B3DFF";
const TINT = "rgba(139,61,255,.08)";
const OK = "#15803D";
const OK_BG = "rgba(22,163,74,.10)";

/** Your plan | Work on it with IDA (the same switch on the document and on the interview). */
export function PlanMode({ mode, onPlan, onWork }: { mode: "plan" | "work"; onPlan: () => void; onWork: () => void }) {
  const btn = (on: boolean) => ({ background: on ? INK : "#fff", color: on ? "#fff" : MUTED });
  return (
    <span className="inline-flex flex-none overflow-hidden rounded-[10px] border" style={{ borderColor: LINE }} role="group" aria-label="Mode" data-plan-mode={mode}>
      <button type="button" aria-pressed={mode === "plan"} onClick={onPlan} className="px-3 py-1.5 text-[12.5px] font-semibold" style={btn(mode === "plan")} data-plan-mode-plan>{HOME_WORDS.modePlan}</button>
      <button type="button" aria-pressed={mode === "work"} onClick={onWork} className="px-3 py-1.5 text-[12.5px] font-semibold" style={btn(mode === "work")} data-plan-mode-work>{HOME_WORDS.modeWork}</button>
    </span>
  );
}

/** The pane's two doors while it is closed (always on a phone, after Hide on a computer): Documents, What's happening. */
export function PlanPaneButtons() {
  const pane = useChatPane();
  if (!pane || (!pane.phone && !pane.hidden)) return null;
  const btn = "rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50";
  return (
    <span className="flex flex-none gap-1.5" data-plan-pane-buttons>
      <button type="button" className={btn} onClick={() => { pane.setTab("prog"); pane.show(); }} data-plan-open-happening>{PANE_WORDS.prog}</button>
      <button type="button" className={btn} onClick={() => { pane.setTab("docs"); pane.show(); }} data-plan-open-docs>{PANE_WORDS.docs}{pane.docs.length ? ` (${pane.docs.length})` : ""}</button>
    </span>
  );
}

export function PlanWorkHead({ home, piece, onPiece, onPlan, right = null }: { home: PlanHome; piece: Piece; onPiece: (p: Piece) => void; onPlan: () => void; right?: ReactNode }) {
  const cur = home.strategies.find((s) => s.piece === piece) || home.strategies[0];
  return (
    <div className="flex flex-none flex-col gap-2 border-b bg-white px-4 py-2.5" style={{ borderColor: LINE }} data-plan-work-head data-tour="sbp-work-head">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className="min-w-0 flex-1 basis-[200px]"><b className="text-[15px]" style={{ color: INK }} data-plan-work-title>{home.title}</b> <span className="whitespace-nowrap text-[12.5px]" style={{ color: MUTED }} data-plan-work-status>{home.status.words}</span></span>
        <PlanMode mode="work" onPlan={onPlan} onWork={() => undefined} />
      </div>
      <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label={HOME_WORDS.strategies} data-plan-strategies data-tour="sbp-work-strategies">
        {home.strategies.map((s) => {
          const on = s.piece === cur.piece;
          return (
            <button key={s.piece} type="button" aria-pressed={on} onClick={() => onPiece(s.piece)} data-plan-strategy={s.piece} data-plan-strategy-state={s.state}
              className="flex flex-none flex-col items-start rounded-[10px] border px-2.5 py-[5px] text-[12.5px] font-semibold" style={{ borderColor: on ? UV : LINE, background: on ? TINT : "#fff", color: INK }}>
              {s.short}<span className="text-[11.5px] font-normal" style={{ color: s.state === "done" ? OK : MUTED }}>{s.words}</span>
            </button>
          );
        })}
      </div>
      {cur.state !== "soon" && (
        <ol className="m-0 flex list-none gap-1 overflow-x-auto p-0 min-[641px]:flex-wrap" aria-label={`The five steps of ${cur.short}`} data-plan-steps data-tour="sbp-work-steps">
          {cur.steps.map((st) => (
            <li key={st.n} data-plan-step={st.state} aria-current={st.state === "current" ? "step" : undefined}
              className="flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full border py-[3px] pl-1.5 pr-2.5 text-[12px]"
              style={st.state === "done" ? { borderColor: OK, color: OK } : st.state === "current" ? { borderColor: UV, color: INK, fontWeight: 600 } : { borderColor: LINE, color: MUTED }}>
              <span className="grid h-4 w-4 place-items-center rounded-full text-[10.5px]" style={st.state === "done" ? { background: OK_BG, color: OK } : st.state === "current" ? { background: UV, color: "#fff" } : { background: LINE, color: INK }}>
                {st.state === "done" ? <Check className="h-3 w-3" aria-label="done" /> : st.n}
              </span>
              {st.label}
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-[220px] text-[12.5px]" style={{ color: MUTED }} data-plan-now>{cur.line}</div>
        {right}
      </div>
    </div>
  );
}

const TAG: Readonly<Record<HappeningState, { background: string; color: string }>> = Object.freeze({
  waiting: { background: "#FFF3D6", color: "#7A5300" },
  running: { background: TINT, color: "#7A36E0" },
  done: { background: OK_BG, color: OK },
  held: { background: "#EEF1F8", color: MUTED },
});

/** The right pane's What's happening tab, for the strategy on screen. */
export function PlanHappening({ happening, short }: { happening: Happening | null; short: string }) {
  const { rows, more } = happeningRows(happening);
  const anyRunning = rows.some((r) => r.state === "running");
  return (
    <div className="flex flex-col gap-2 p-2.5 text-[12.5px]" data-plan-happening data-tour="sbp-happening">
      {rows.map((r, i) => (
        <div key={i} className="flex flex-col gap-0.5 rounded-[10px] border px-2.5 py-2" style={{ borderColor: LINE, color: INK }} data-happening={r.state}>
          <span className="self-start rounded-full px-2 py-px text-[11px] font-semibold" style={TAG[r.state]}>{TAG_WORDS[r.state]}{r.state === "running" && r.since ? ` ${sinceWords(r.since)}` : ""}</span>
          {r.words}
        </div>
      ))}
      {more > 0 && <div style={{ color: MUTED }}>And {more} more finished {more === 1 ? "step" : "steps"}, in the {short} section of your plan.</div>}
      {!anyRunning && rows.length > 0 && <div style={{ color: MUTED }} data-happening-none>{HOME_WORDS.nothing}</div>}
      {happening?.after && (
        <div className="flex flex-col gap-0.5 rounded-[10px] border px-2.5 py-2" style={{ borderColor: LINE, color: INK }} data-happening="after">
          <span className="self-start rounded-full px-2 py-px text-[11px] font-semibold" style={{ background: "#EEF1F8", color: MUTED }}>{HOME_WORDS.after}</span>
          {happening.after}
        </div>
      )}
    </div>
  );
}
