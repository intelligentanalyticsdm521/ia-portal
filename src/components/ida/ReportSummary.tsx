// components/ida/ReportSummary.tsx - THE SUMMARY HALF OF "TOP FIVE, THEN THE FULL REPORT" (A-OPS-STRATEGY-LAYOUT; mockup
// walks/MOCKUP_STRATEGY_REPORT_LAYOUT_2026-11-19, built row for row with the Recommended answers). Drawn on the
// Strategic Business Plan page and on the four strategy pages' Report tab, so the five look and work the same way:
//
//   HeadlineRow    the fixed headline numbers: one row on a wide screen, one column on a narrow one
//   TopFive        two columns, at most five short rows each (the number, the name, the verdict, one line of change,
//                  IDA's note in one line); a row opens the full report at that finding; an empty column says so
//   MoreBar        "In the full report: ..." and Open the full report
//
// Words and order come from lib/reportLayout.ts (the order is LUMEN's rank). Nothing is worked out here.
import { PhonePanes } from "./planTabs/parts";
import { findingValue, verdictPill, verdictTone } from "../../lib/businessPlan";
import { REPORT_WORDS, changeLine, columnCount, noteLine, topFive, type HeadlineCard, type RankedFinding } from "../../lib/reportLayout";

const INK = "#0B1020";
const MUTED = "#5A6478";
const LINE = "#E2E6F0";
const UV = "#8B3DFF";
const UVT = "#7A36E0";
const TONES = { ok: { background: "rgba(22,163,74,.10)", color: "#15803D" }, warn: { background: "rgba(217,119,6,.12)", color: "#B45309" }, bad: { background: "rgba(220,38,38,.10)", color: "#B91C1C" } } as const;

/** phoneCols: tiles per row on a phone (the plan screen asks for 2, as the approved mockup draws it); default one per row. */
export function HeadlineRow({ cards, phoneCols = 1 }: { cards: ReadonlyArray<HeadlineCard>; phoneCols?: 1 | 2 }) {
  if (!cards.length) return null;
  return (
    <div className={`grid ${phoneCols === 2 ? "grid-cols-2" : "grid-cols-1"} gap-2 min-[761px]:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]`} style={{ ["--n" as string]: cards.length }} data-report-headlines data-tour="report-headlines">
      {cards.map((c) => (
        <div key={c.key} className="min-w-0 rounded-lg border bg-white px-2.5 py-1.5" style={{ borderColor: LINE }} data-headline={c.key}>
          <div className="text-[11.5px]" style={{ color: MUTED }}>{c.label}</div>
          <div className="text-[17px] font-semibold" style={{ color: INK }}>{c.big}</div>
          {c.sub && <div className="text-[11.5px]" style={{ color: c.movement === "up" ? "#1D9E75" : c.movement === "down" ? "#D85A30" : MUTED }}>{c.sub}</div>}
        </div>
      ))}
    </div>
  );
}

function Row({ f, showPiece, onOpen }: { f: RankedFinding; showPiece?: string | null; onOpen: (key: string) => void }) {
  const note = noteLine(f);
  return (
    <button type="button" onClick={() => onOpen(f.key)} title={REPORT_WORDS.rowTitle} data-top-row={f.key} data-verdict={f.verdict}
      className="flex w-full flex-col gap-0.5 rounded-[10px] border bg-white px-2.5 py-2 text-left hover:bg-slate-50" style={{ borderColor: f.downstreamNote ? UV : LINE }}>
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="whitespace-nowrap text-[15px] font-bold" style={{ color: INK }}>{findingValue(f) ?? "Not read"}</span>
        <span className="min-w-0 flex-1 basis-[140px] text-[13px] font-semibold" style={{ color: INK }}>{f.metric}{showPiece ? <span className="ml-1.5 text-[11px] font-semibold" style={{ color: MUTED }}>{showPiece}</span> : null}</span>
        <span className="inline-flex whitespace-nowrap rounded-full px-2 text-[11.5px] font-semibold" style={TONES[verdictTone(f.verdict)]} data-verdict-pill={f.verdict}>{verdictPill(f)}</span>
      </span>
      <span className="text-[12px]" style={{ color: MUTED }} data-top-change>{changeLine(f)}</span>
      {note && <span className="text-[12px]" style={{ color: UVT }} data-top-note>{note}</span>}
    </button>
  );
}

export function TopFive({ findings, onOpen, wellTitle = REPORT_WORDS.well, focusTitle = REPORT_WORDS.focus, pieceLabel, phonePanes }: {
  findings: ReadonlyArray<RankedFinding>;
  /** A row was pressed: open the full report at that finding. */
  onOpen: (key: string) => void;
  wellTitle?: string;
  focusTitle?: string;
  /** The Strategic Business Plan names each row's product ("OLIVER"); a strategy page does not. */
  pieceLabel?: (f: RankedFinding) => string | null;
  /** The Strategic Business Plan on a phone: going well and needs improving are two panes behind one switch, not one long page. */
  phonePanes?: boolean;
}) {
  const t = topFive(findings);
  const col = (key: "well" | "focus", title: string, empty: string) => (
    <div className="flex min-w-0 flex-col gap-1.5" data-top-column={key}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="m-0 text-[13px] font-bold" style={{ color: INK }}>{title}</h3>
        <span className="text-[11.5px]" style={{ color: MUTED }} data-top-count>{columnCount(t[key].total)}</span>
      </div>
      {t[key].total === 0 && <div className="rounded-[10px] border border-dashed bg-white p-2.5 text-[12.5px]" style={{ borderColor: LINE, color: MUTED }} data-top-empty>{empty}</div>}
      {t[key].rows.map((f) => <Row key={f.key} f={f} showPiece={pieceLabel ? pieceLabel(f) : null} onOpen={onOpen} />)}
    </div>
  );
  const both = (
    <div className="grid grid-cols-1 gap-3 min-[761px]:grid-cols-2" data-top-five data-tour="manager-report-top5">
      {col("well", wellTitle, REPORT_WORDS.wellEmpty)}
      {col("focus", focusTitle, REPORT_WORDS.focusEmpty)}
    </div>
  );
  if (!phonePanes) return both;
  return (
    <PhonePanes label="Findings" desktop={both}
      panes={[{ key: "well", label: "Going well", node: <div data-top-five data-tour="manager-report-top5">{col("well", wellTitle, REPORT_WORDS.wellEmpty)}</div> }, { key: "focus", label: "Needs improving", node: <div data-top-five data-tour="manager-report-top5">{col("focus", focusTitle, REPORT_WORDS.focusEmpty)}</div> }]} />
  );
}

export function MoreBar({ inside, onOpen }: { inside: string; onOpen: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[10px] border bg-white px-3 py-2 text-[12.5px]" style={{ borderColor: LINE }} data-report-more>
      {/* The button comes first: the page's bottom right corner belongs to the Ask IDA button, and nothing sits under it. */}
      <button type="button" onClick={onOpen} className="rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold" style={{ borderColor: INK, background: INK, color: "#fff" }} data-open-full data-tour="manager-report-open-full">{REPORT_WORDS.openFull}</button>
      <span className="min-w-0 flex-1 basis-[260px]" style={{ color: MUTED }} data-report-inside>{inside}</span>
    </div>
  );
}

/** "← Back to the summary", top left of a full report (the back-button rule). */
export function BackToSummary({ onBack, label = REPORT_WORDS.back }: { onBack: () => void; label?: string }) {
  return <div><button type="button" onClick={onBack} className="text-[12.5px] font-semibold underline" style={{ color: INK }} data-back-to-summary>← {label}</button></div>;
}
