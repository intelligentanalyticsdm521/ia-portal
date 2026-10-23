/**
 * useBreakpoint — the React half of lib/breakpoints.ts. Every component that
 * changes its layout by device asks this, never its own media query.
 */
import { useEffect, useState } from "react";
import { breakpointFor, navModeFor, orientationFor, type Breakpoint, type NavMode, type Orientation } from "../lib/breakpoints";

export interface BreakpointState {
  breakpoint: Breakpoint;
  orientation: Orientation;
  navMode: NavMode;
  isPhone: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  width: number;
}

function read(): BreakpointState {
  const w = typeof window === "undefined" ? 1440 : window.innerWidth;
  const h = typeof window === "undefined" ? 900 : window.innerHeight;
  const breakpoint = breakpointFor(w);
  return {
    breakpoint,
    orientation: orientationFor(w, h),
    navMode: navModeFor(w, h),
    isPhone: breakpoint === "phone",
    isTablet: breakpoint === "tablet",
    isDesktop: breakpoint === "desktop",
    width: w,
  };
}

export function useBreakpoint(): BreakpointState {
  const [state, setState] = useState<BreakpointState>(read);
  useEffect(() => {
    // requestAnimationFrame batches a resize burst into one render; a renderer
    // without it (a node test) updates at once.
    const hasRaf = typeof requestAnimationFrame === "function";
    let raf = 0;
    const on = () => {
      if (hasRaf) cancelAnimationFrame(raf);
      const apply = () => {
        const next = read();
        setState((prev) =>
          prev.breakpoint === next.breakpoint && prev.navMode === next.navMode && prev.orientation === next.orientation && prev.width === next.width
            ? prev
            : next,
        );
      };
      if (hasRaf) raf = requestAnimationFrame(apply); else apply();
    };
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    return () => {
      if (hasRaf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", on);
      window.removeEventListener("orientationchange", on);
    };
  }, []);
  return state;
}

/** Shorthand for the common question. */
export function useIsPhone(): boolean {
  return useBreakpoint().isPhone;
}
