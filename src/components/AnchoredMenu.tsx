// AnchoredMenu: a header button's drop-down list, drawn on top of the page (DEFECT 11 Nov 2026).
//
// The founder "Acting as" list (FounderTenantPicker) and the local-dev business list
// (DevBusinessPicker) sit in HeaderBar inside a wrapper that clips (`overflow-hidden`, so the
// button truncates on a tablet). Their lists were `absolute` children of that wrapper, so the
// wrapper clipped them too: the list opened, but could not be seen or clicked, and a click
// landed on the page behind it. This draws the list in document.body (a portal) at a fixed
// position under its button, right edges lined up, so no header wrapper can clip it.
import { useLayoutEffect, useState, type CSSProperties, type MutableRefObject, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const EDGE = 8; // px kept clear of the window's edges

/** Where the list sits: just under its button, right edges lined up, inside the window. PURE. */
export function anchoredMenuStyle(
  rect: { bottom: number; right: number },
  viewport: { width: number; height: number },
  gap = 8,
): CSSProperties {
  const top = Math.round(rect.bottom + gap);
  return {
    position: "fixed",
    top,
    right: Math.max(EDGE, Math.round(viewport.width - rect.right)),
    maxHeight: Math.max(160, Math.round(viewport.height - top - EDGE)),
    overflowY: "auto",
  };
}

export function AnchoredMenu({
  anchorRef,
  menuRef,
  className,
  role,
  ariaLabel,
  children,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  menuRef?: MutableRefObject<HTMLDivElement | null>;
  className?: string;
  role?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const [style, setStyle] = useState<CSSProperties | null>(null);

  useLayoutEffect(() => {
    function place() {
      const el = anchorRef.current;
      if (!el) return;
      setStyle(anchoredMenuStyle(el.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }));
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchorRef]);

  if (!style || typeof document === "undefined") return null;
  return createPortal(
    <div ref={menuRef} className={className} style={style} role={role} aria-label={ariaLabel} data-anchored-menu>
      {children}
    </div>,
    document.body,
  );
}
