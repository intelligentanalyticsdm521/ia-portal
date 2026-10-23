/**
 * Sheet — the phone's bottom sheet, and the "⋯" row-action sheet built on it.
 *
 * Mobile app scope, design rules: "Row actions go in a ⋯ sheet, never as
 * hover-only buttons"; "Modals become full-screen sheets on a phone." This is
 * the one sheet; the menu, Quick add and every row's ⋯ use it.
 *
 *   <Sheet open title="Invoice 1042" onClose={…}>…</Sheet>          bottom sheet
 *   <Sheet open full title="Menu" onClose={…}>…</Sheet>             whole screen
 *   <RowActions title="Invoice 1042" actions={[{label:"Send", onSelect}]} />
 *
 * Safe areas: the bottom padding includes env(safe-area-inset-bottom), so the
 * last button is never under the iPhone's home bar.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, X } from "lucide-react";

export function Sheet({
  open, onClose, title, full = false, children, footer, labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** Whole screen (the menu, a form). Default is a bottom sheet. */
  full?: boolean;
  children: ReactNode;
  /** Pinned at the bottom, above the safe area (a form's Save). */
  footer?: ReactNode;
  labelledBy?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    // The page behind must not scroll under a thumb that is moving the sheet.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      data-sheet={full ? "full" : "bottom"}
      className="fixed inset-0 z-[9500] flex flex-col justify-end"
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/40"
      />
      <div
        className={
          "relative flex w-full flex-col bg-white shadow-2xl " +
          (full ? "h-full" : "max-h-[85vh] rounded-t-2xl")
        }
        style={{
          paddingTop: full ? "env(safe-area-inset-top)" : undefined,
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        {!full && <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300" />}
        {(title || full) && (
          <div className="flex min-h-[52px] shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4">
            <h2 id={labelledBy} className="min-w-0 truncate text-base font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              title="Close"
              className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer ? (
          <div
            className="shrink-0 border-t border-slate-200 bg-white px-4 pt-3"
            style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
          >
            {footer}
          </div>
        ) : (
          <div aria-hidden className="shrink-0" style={{ height: "calc(8px + env(safe-area-inset-bottom))" }} />
        )}
      </div>
    </div>,
    document.body,
  );
}

export interface RowAction {
  label: string;
  onSelect?: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** A link (directions, call): rendered as <a> so the phone handles it. */
  href?: string;
}

/** A 44px "⋯" button that opens the row's actions in a bottom sheet. */
export function RowActions({ title, actions, label = "More actions" }: { title: ReactNode; actions: RowAction[]; label?: string }) {
  const [open, setOpen] = useState(false);
  if (actions.length === 0) return null;
  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <ul className="py-1">
          {actions.map((a) => {
            const cls = `flex min-h-[48px] w-full items-center px-5 text-left text-[15px] ${a.danger ? "text-red-600" : "text-slate-800"} ${a.disabled ? "opacity-40" : "hover:bg-slate-50 active:bg-slate-100"}`;
            return (
              <li key={a.label}>
                {a.href ? (
                  <a href={a.href} className={cls} onClick={() => setOpen(false)}>{a.label}</a>
                ) : (
                  <button
                    type="button"
                    disabled={a.disabled}
                    className={cls}
                    onClick={(e) => { e.stopPropagation(); setOpen(false); a.onSelect?.(); }}
                  >
                    {a.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}
