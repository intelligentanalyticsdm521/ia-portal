/**
 * breakpoints.ts — THE Portal's one layout system (phone, tablet, desktop).
 *
 * SCOPE_MOBILE_TABLET_APP_2026-10-23, design rule 1: "phone, tablet and
 * desktop breakpoints, set as shared tokens and hooks (useBreakpoint), never
 * one-off media queries per page."
 *
 * The numbers live in config/breakpoints.json so tailwind.config.js reads the
 * SAME file (it becomes the `tablet:` and `desk:` screens; Tailwind's own
 * `md` is 768 = tabletMin, so `max-md:` is "phone"). This module turns them
 * into answers a component (useBreakpoint) and a node test can both ask.
 *
 *   phone    width <= 767             bottom tab bar, menu sheet, cards
 *   tablet   768 <= width <= 1180     portrait: icon rail; landscape: full rail
 *   desktop  width >= 1181            unchanged
 *
 * 1180 is the iPad Air / iPad 10th gen landscape width, the widest screen
 * someone holds in a truck; anything wider is a computer.
 *
 * (The builder keeps its own CHROME_DRAWER_MAX in builder/responsive.ts: that
 * number is about three editing panes fitting, not about the device.)
 */
import tokens from "../config/breakpoints.json";

export const PHONE_MAX: number = tokens.phoneMax;
export const TABLET_MIN: number = tokens.tabletMin;
export const TABLET_MAX: number = tokens.tabletMax;
export const DESKTOP_MIN: number = tokens.desktopMin;
/** Smallest tap target in the shell, in CSS px (Apple HIG 44pt). */
export const MIN_TAP: number = tokens.minTap;

export type Breakpoint = "phone" | "tablet" | "desktop";
export type Orientation = "portrait" | "landscape";

/** The breakpoint for a viewport width. Pure, so a test can ask it. */
export function breakpointFor(width: number): Breakpoint {
  if (width <= PHONE_MAX) return "phone";
  if (width <= TABLET_MAX) return "tablet";
  return "desktop";
}

export function orientationFor(width: number, height: number): Orientation {
  return height > width ? "portrait" : "landscape";
}

/**
 * How the left navigation is drawn at a size.
 *   sheet  phone: no rail; the bottom tab bar's Menu opens it full screen
 *   icons  tablet portrait: the rail is icons only, the menu slides over
 *   full   tablet landscape and desktop: rail and menu side by side
 */
export type NavMode = "sheet" | "icons" | "full";

export function navModeFor(width: number, height: number): NavMode {
  const bp = breakpointFor(width);
  if (bp === "phone") return "sheet";
  if (bp === "tablet" && orientationFor(width, height) === "portrait") return "icons";
  return "full";
}

/** Media query strings, one spelling each. */
export const PHONE_QUERY = `(max-width: ${PHONE_MAX}px)`;
export const TABLET_QUERY = `(min-width: ${TABLET_MIN}px) and (max-width: ${TABLET_MAX}px)`;
export const DESKTOP_QUERY = `(min-width: ${DESKTOP_MIN}px)`;

/** The three sizes every phase is clicked at and the layout test runs at. */
export const VERIFY_SIZES: ReadonlyArray<{ name: string; width: number; height: number }> = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1180, height: 820 },
];
