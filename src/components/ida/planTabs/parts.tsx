// components/ida/planTabs/parts.tsx - the small shared pieces of the plan screen (pills, cards, the segmented switch,
// the sub-pill row) and the one bag of data and actions every tab reads. The look is the plan pages' own (the same
// ink, line, UV accent and pill tones as pages/ida/StrategicBusinessPlanPage): no new visual style.
import { Fragment, useState, type ReactNode } from "react";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import type { BusinessPlanPage, Focus, ManagerOffer, Piece, PlanApi, Strategy } from "../../../lib/businessPlan";
import type { PlanHome, DocSection } from "../../../lib/planHome";
import type { ProfitPayload } from "../../../lib/profitPlan";
import type { PlanKey, PlanTabKey, PlanTask } from "../../../lib/planTabs";
import type { SeriesState } from "./PlanCharts";

export const INK = "#0B1020";
export const MUTED = "#5A6478";
export const LINE = "#E2E6F0";
export const UV = "#8B3DFF";
export const UVT = "#7A36E0";
export const TINT = "rgba(139,61,255,.08)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

/** Everything a tab reads and can do. Built once by pages/ida/PlanTabsPage. */
export interface PlanCtx {
  plan: PlanKey; piece: Piece | null; tab: PlanTabKey; sub: string | null; year: number;
  go: (next: Record<string, string | null>, opts?: { push?: boolean }) => void;
  /** A word of the address (the month of a review, the plan filter of the whole-business task list). */
  param: (k: string) => string | null;
  page: BusinessPlanPage; home: PlanHome | null; profit: ProfitPayload | null;
  /** Each product strategy's own page payload (GET /il/managers/:kind/page): its strategy, changes, weeks and Needs you. */
  mgr: Record<Piece, Any | null>;
  series: Record<Piece, SeriesState>;
  tasks: Record<Piece, PlanTask[]>;
  busy: string | null; mgrBusy: boolean;
  lumen: PlanApi & { ready: boolean };
  doing: (key: string, fn: () => Promise<unknown>, words?: string) => Promise<void>;
  act: (piece: Piece, path: string, body: Record<string, unknown>) => void;
  ask: (text: string) => void;
  say: (text: string) => void;
  openInterview: (piece: Piece) => void;
  pickFocus: (s: Strategy, f: Focus) => void;
  offer: ManagerOffer | null; offerBusy: boolean; offerRefusal: string | null; offerYes: () => void; offerNo: () => void;
  hasNot: (p: Piece) => boolean;
  runFromData: () => void;
  stellaPut: <T>(path: string, body: unknown) => Promise<T>;
  reloadProfit: () => void;
  /** Year and quarter of the product strategy pages (the quarter picker in 90 days and Monthly review). */
  quarter: { year: string | null; quarter: string | null };
}

export function docSection<K extends DocSection["kind"]>(home: PlanHome | null, kind: K): Extract<DocSection, { kind: K }> | null {
  return (home?.document?.sections.find((s) => s.kind === kind) as Extract<DocSection, { kind: K }> | undefined) || null;
}
export function docStrategy(home: PlanHome | null, piece: Piece) {
  const s = home?.document?.sections.find((x) => x.kind === "strategy" && x.piece === piece);
  return s && s.kind === "strategy" ? s : null;
}

const TONES: Record<string, { background: string; color: string }> = {
  ok: { background: "rgba(22,163,74,.10)", color: "#15803D" },
  warn: { background: "rgba(217,119,6,.12)", color: "#B45309" },
  bad: { background: "rgba(220,38,38,.10)", color: "#B91C1C" },
  gray: { background: "#EEF1F8", color: "#5A6478" },
  uv: { background: TINT, color: UVT },
};
export function Tag({ tone = "gray", children, data }: { tone?: keyof typeof TONES | string; children: ReactNode; data?: Record<string, string> }) {
  return <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-px text-[11.5px] font-semibold" style={TONES[tone] || TONES.gray} {...data}>{children}</span>;
}
export function Btn({ children, onClick, primary, disabled, small, data, title }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; small?: boolean; data?: Record<string, string>; title?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} {...data}
      className={`whitespace-nowrap rounded-lg border font-semibold disabled:opacity-50 ${small ? "px-2.5 py-1 text-[12px]" : "px-3 py-1.5 text-[13px]"}`}
      style={primary ? { background: UV, borderColor: UV, color: "#fff" } : { background: "#fff", borderColor: "#D6DCEB", color: INK }}>
      {children}
    </button>
  );
}
export function LinkBtn({ children, onClick, data }: { children: ReactNode; onClick: () => void; data?: Record<string, string> }) {
  return <button type="button" onClick={onClick} className="text-left text-[12.5px] font-semibold hover:underline" style={{ color: UVT }} {...data}>{children}</button>;
}
export function Card({ title, right, children, data, tour }: { title?: ReactNode; right?: ReactNode; children: ReactNode; data?: Record<string, string>; tour?: string }) {
  return (
    <section className="flex min-w-0 flex-col gap-2 rounded-xl border bg-white px-3.5 py-3" style={{ borderColor: LINE }} data-tour={tour} {...data}>
      {(title || right) && <div className="flex flex-wrap items-center justify-between gap-2">{title && <h3 className="m-0 text-[14px] font-bold" style={{ color: INK }}>{title}</h3>}{right}</div>}
      {children}
    </section>
  );
}
export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="text-[10.5px] font-semibold uppercase tracking-[0.11em]" style={{ color: MUTED }}>{children}</span>;
}
/** The pills inside a tab (areas, measures): one row that scrolls sideways on a phone, never a long page. */
export function SubPills({ label, items, value, onPick, tour }: { label: string; items: ReadonlyArray<{ key: string; label: string; count?: number }>; value: string; onPick: (key: string) => void; tour?: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]" data-plan-sub data-tour={tour}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <button key={it.key} type="button" aria-pressed={on} onClick={() => onPick(it.key)} data-sub={it.key}
            className="flex-none whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] font-semibold" style={on ? { background: UV, borderColor: UV, color: "#fff" } : { background: "#F8F9FD", borderColor: "#D3D9E8", color: INK }}>
            {it.label}{it.count ? <span className="ml-1.5 rounded-full px-1.5 text-[10.5px]" style={{ background: on ? "rgba(255,255,255,.25)" : UV, color: "#fff" }}>{it.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
/** The segmented switch (The plan | Changes; the months). */
export function Seg({ label, items, value, onPick, tour }: { label: string; items: ReadonlyArray<{ key: string; label: string; count?: number }>; value: string; onPick: (key: string) => void; tour?: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-[9px] border bg-white [scrollbar-width:none]" style={{ borderColor: "#D3D9E8" }} data-plan-seg data-tour={tour}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <button key={it.key} type="button" aria-pressed={on} onClick={() => onPick(it.key)} data-seg={it.key}
            className="flex-none whitespace-nowrap px-3 py-[5px] text-[12.5px] font-semibold" style={on ? { background: TINT, color: UVT } : { color: MUTED }}>
            {it.label}{it.count ? <span className="ml-1.5 rounded-full px-1.5 text-[10.5px] text-white" style={{ background: UV }}>{it.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
export function Facts({ rows }: { rows: ReadonlyArray<{ label: string; value: string }> }) {
  return (
    <div className="flex flex-col gap-1.5 text-[12.5px]" data-plan-facts>
      {rows.map((r) => <div key={r.label} className="flex justify-between gap-3 border-b border-dashed pb-1" style={{ borderColor: LINE }}><span style={{ color: MUTED }}>{r.label}</span><b className="text-right" style={{ color: INK }}>{r.value}</b></div>)}
    </div>
  );
}
export function Quiet({ children, data }: { children: ReactNode; data?: Record<string, string> }) {
  return <div className="flex flex-col gap-2 rounded-xl border border-dashed bg-white px-4 py-3.5 text-[13px]" style={{ borderColor: "#D3D9E8", color: INK }} {...data}>{children}</div>;
}

/** Back / "2 of 5" / Next under one pane or one item (phone only). */
function BackNext({ i, n, noun, onGo }: { i: number; n: number; noun: string; onGo: (next: number) => void }) {
  if (n < 2) return null;
  const btn = "rounded-full border bg-white px-3.5 py-1.5 text-[12.5px] font-semibold disabled:opacity-40";
  return (
    <div className="flex flex-none items-center justify-between gap-2" data-phone-nav>
      <button type="button" className={btn} style={{ borderColor: "#D3D9E8", color: INK }} disabled={i <= 0} onClick={() => onGo(i - 1)} data-phone-back>Back</button>
      <span className="text-[12px]" style={{ color: MUTED }} data-phone-count>{noun} {i + 1} of {n}</span>
      <button type="button" className={btn} style={{ borderColor: "#D3D9E8", color: INK }} disabled={i >= n - 1} onClick={() => onGo(i + 1)} data-phone-next>Next</button>
    </div>
  );
}

/**
 * Phone only (390 px, the approved mockup's phone layout, 7 Dec 2026; Codex round 2: no "Show" folds that grow the page):
 * a tab's parts are panes behind a segmented switch with Back / Next, one on screen at a time, so the tab fits one phone
 * screen. Every other width draws every part, in `wide` (the grid the parts sat in), exactly as before.
 */
export function PhonePanes({ label, panes, wide, desktop, tour }: { label: string; panes: ReadonlyArray<{ key: string; label: string; node: ReactNode }>; wide?: string; desktop?: ReactNode; tour?: string }) {
  const { isPhone } = useBreakpoint();
  const [at, setAt] = useState(panes[0]?.key || "");
  const live = panes.filter((p) => p.node !== null && p.node !== false && p.node !== undefined);
  if (!isPhone && desktop !== undefined) return <>{desktop}</>;
  if (!isPhone) return wide ? <div className={wide}>{live.map((p) => <Fragment key={p.key}>{p.node}</Fragment>)}</div> : <>{live.map((p) => <Fragment key={p.key}>{p.node}</Fragment>)}</>;
  if (!live.length) return null;
  const i = Math.max(0, live.findIndex((p) => p.key === at));
  return (
    <div className="flex min-w-0 flex-col gap-2" data-phone-panes={label} data-tour={tour}>
      {live.length > 1 && <Seg label={label} value={live[i].key} onPick={setAt} items={live.map((p) => ({ key: p.key, label: p.label }))} />}
      <div className="flex min-w-0 flex-col gap-2" data-phone-pane={live[i].key}>{live[i].node}</div>
      <BackNext i={i} n={live.length} noun={live.length > 1 ? live[i].label : ""} onGo={(k) => setAt(live[k].key)} />
    </div>
  );
}

/** Phone only: a long list shown one item at a time with Back / Next; every other width shows them all. */
export function PhoneStepper<T>({ rows, noun, render, start = 0 }: { rows: T[]; noun: string; render: (row: T, i: number) => ReactNode; start?: number }) {
  const { isPhone } = useBreakpoint();
  const [at, setAt] = useState(start);
  if (!isPhone) return <>{rows.map(render)}</>;
  if (!rows.length) return null;
  const i = Math.min(at, rows.length - 1);
  return (
    <div className="flex min-w-0 flex-col gap-2" data-phone-stepper={noun}>
      <div className="flex min-w-0 flex-col gap-2" data-phone-item={i + 1}>{render(rows[i], i)}</div>
      <BackNext i={i} n={rows.length} noun={noun} onGo={setAt} />
    </div>
  );
}
