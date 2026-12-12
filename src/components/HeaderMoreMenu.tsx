// HeaderMoreMenu - a page header's "More" (design decisions 28 Nov 2026, section 1.1 "The page frame":
// "Secondary actions sit to its left; more than three go in a 'More' menu"; RR-a2.2 Website > Posts first).
// The record window's More (components/RecordWindowFooter.tsx) opens upward from a footer; this one opens
// downward from a header. Escape or a press outside closes it.
import { useEffect, useRef, useState } from "react";
import { MORE_LABEL } from "../lib/recordWindow";

/** The menu's narrowest width (px). */
export const MENU_MIN_WIDTH = 240;

export interface HeaderMoreItem {
  key: string;
  label: string;
  onClick: () => void;
  tour?: string;
  disabled?: boolean;
  title?: string;
}

export function HeaderMoreMenu({ items, tour, style, className }: { items: HeaderMoreItem[]; tour?: string; style?: React.CSSProperties; className?: string }) {
  const [open, setOpen] = useState(false);
  // The menu opens under More, lined up on its right edge; when More sits near the left edge (a phone, where the
  // header's actions wrap under the title), it lines up on More's left edge instead so it never leaves the screen
  // (Wave 7 click, 29 Nov 2026: HESTIA's More at 390 opened its menu 124 px off the left of the screen).
  const [alignLeft, setAlignLeft] = useState(false);
  const wrap = useRef<HTMLSpanElement | null>(null);
  const toggle = () => {
    const r = wrap.current?.getBoundingClientRect();
    setAlignLeft(!!r && r.right - MENU_MIN_WIDTH < 8);
    setOpen((v) => !v);
  };
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc, true); };
  }, [open]);
  if (items.length === 0) return null;
  return (
    <span ref={wrap} style={{ position: "relative", display: "inline-flex" }} data-header-more>
      <button type="button" className={className} style={style} aria-haspopup="menu" aria-expanded={open} data-tour={tour} onClick={toggle}>
        {MORE_LABEL} {open ? "▴" : "▾"}
      </button>
      {open && (
        <div role="menu" data-header-more-menu
          style={{ position: "absolute", top: "calc(100% + 6px)", ...(alignLeft ? { left: 0 } : { right: 0 }), minWidth: MENU_MIN_WIDTH, maxWidth: "calc(100vw - 32px)", background: "#fff", border: "1px solid #E2E8F0", borderRadius: 10, boxShadow: "0 10px 30px rgba(11,28,36,0.18)", padding: 6, zIndex: 30 }}>
          {items.map((a) => (
            <button key={a.key} type="button" role="menuitem" data-action={a.key} data-tour={a.tour} title={a.title} disabled={a.disabled}
              onClick={() => { setOpen(false); a.onClick(); }}
              style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", minHeight: 44, fontSize: 13, color: "#0B1C24", background: "transparent", border: "none", borderRadius: 6, cursor: a.disabled ? "not-allowed" : "pointer", opacity: a.disabled ? 0.55 : 1 }}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

export default HeaderMoreMenu;
