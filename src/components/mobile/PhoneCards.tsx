/**
 * PhoneCards — "Lists become cards on a phone" (mobile app scope, design rules).
 *
 * A wide table becomes stacked cards carrying the 3-4 fields that matter,
 * plus "More". A page keeps its table for tablet and desktop and renders
 * this instead when useBreakpoint().isPhone:
 *
 *   {isPhone ? (
 *     <PhoneCardList items={rows} keyOf={(r) => r.id} empty="No invoices yet."
 *       render={(r) => ({
 *         title: r.customer, meta: r.number, amount: money(r.total),
 *         status: <StatusBadge … />, lines: [`Due ${r.due}`],
 *         onOpen: () => open(r), actions: [{ label: "Send", onSelect: … }],
 *       })} />
 *   ) : <table>…</table>}
 */
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { RowActions, type RowAction } from "./Sheet";

export interface PhoneCard {
  title: ReactNode;
  /** Small grey line above the title (a number, a date). */
  meta?: ReactNode;
  /** Right-aligned, bold (money). */
  amount?: ReactNode;
  status?: ReactNode;
  /** Up to two more lines of detail. */
  lines?: ReactNode[];
  /** Tapping the card opens the record. */
  onOpen?: () => void;
  /** The ⋯ sheet. */
  actions?: RowAction[];
  /** Selection checkbox for bulk actions, when the page has them. */
  leading?: ReactNode;
}

export function PhoneCardList<T>({
  items, keyOf, render, empty, label,
}: {
  items: readonly T[];
  keyOf: (item: T) => string;
  render: (item: T) => PhoneCard;
  empty?: ReactNode;
  /** Accessible name for the list. */
  label?: string;
}) {
  if (items.length === 0) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">{empty ?? "Nothing here yet."}</div>;
  }
  return (
    <ul aria-label={label} data-phone-cards className="space-y-2">
      {items.map((item) => {
        const c = render(item);
        const titleText = typeof c.title === "string" ? c.title : "this item";
        return (
          <li key={keyOf(item)} className="flex items-stretch rounded-xl border border-slate-200 bg-white shadow-sm">
            {c.leading && <div className="flex items-center pl-3">{c.leading}</div>}
            <button
              type="button"
              onClick={c.onOpen}
              disabled={!c.onOpen}
              className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left disabled:cursor-default"
            >
              <div className="min-w-0 flex-1">
                {c.meta && <div className="truncate text-[11px] text-slate-500">{c.meta}</div>}
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate text-[15px] font-semibold text-slate-900">{c.title}</span>
                  {c.amount && <span className="shrink-0 text-[15px] font-semibold tabular-nums text-slate-900">{c.amount}</span>}
                </div>
                {(c.status || (c.lines && c.lines.length > 0)) && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-600">
                    {c.status}
                    {(c.lines || []).slice(0, 2).map((l, i) => <span key={i} className="min-w-0 truncate">{l}</span>)}
                  </div>
                )}
              </div>
              {c.onOpen && <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-slate-400" />}
            </button>
            {c.actions && c.actions.length > 0 && (
              <div className="flex items-center pr-1">
                <RowActions title={titleText} actions={c.actions} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
