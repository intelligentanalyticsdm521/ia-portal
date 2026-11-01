// DealSignalChips — the proposal's tracking and "Quiet N days" on a deal card
// and in the Deals list (SPARK Sales Essentials, 23 Oct 2026).
//
// The words come from src/lib/salesSignals.ts; the answer from LUMEN's
// GET /api/v1/deals/signals, which sends a part only when the business's plan
// includes it (spark_sales_quote_tracking, spark_sales_quiet_alerts).
import { Eye, Moon } from "lucide-react";
import { quoteChip, quietChip, type DealSignal } from "../../../lib/salesSignals";

const TONE: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700",
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  rose: "bg-rose-50 text-rose-700",
};

export function DealSignalChips({ signal, dealId, wide = false }: { signal?: DealSignal | null; dealId: number; wide?: boolean }) {
  const q = quoteChip(signal?.quote);
  const quiet = quietChip(signal?.quiet);
  if (!q && !quiet) return null;
  return (
    <div className={`mt-1 flex flex-wrap items-center gap-1 ${wide ? "" : "text-[10px]"}`}>
      {q && (
        <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 ${TONE[q.tone]}`} title={q.detail} data-quote-state={signal?.quote?.state} data-quote-chip={dealId}>
          <Eye className="h-2.5 w-2.5" /> {q.label}{wide ? `: ${q.detail}` : ""}
        </span>
      )}
      {quiet && (
        <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-amber-800" data-quiet-chip={dealId}
          title="Nothing has happened on this deal in this long. Its owner is told once.">
          <Moon className="h-2.5 w-2.5" /> {quiet}
        </span>
      )}
      {!wide && q && <span className="w-full text-[10px] text-slate-500" data-quote-detail={dealId}>{q.detail}</span>}
    </div>
  );
}

export default DealSignalChips;
