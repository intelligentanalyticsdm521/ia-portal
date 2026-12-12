// lib/recordWindow.ts — the rules of the standard record window's footer and its unsaved-changes question.
//
// DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 section 1.1 ("The standard record window") and rows
// BASE-11, BASE-12, BASE-14, BASE-15, cleared by Brandon 28 Nov 2026: "OLIVER invoices and STELLA ledger
// should feel the same ... The modal pop ups when selecting a record and what to do with it."
//
//   Footer = what you can do with this record, chosen by its status:
//     left   destructive actions (Delete, Void, Refund) as red-outline buttons            (BASE-11)
//     right  the next step as the ONE accent button, at most two ghost buttons beside it,
//            everything else under "More"                                                 (BASE-14)
//     More   also holds the downloads and links that used to sit in the header
//            ("Download PDF", "Open in Stripe"); the header's right side is the status    (BASE-12)
//   Nothing is ever removed: an action that does not fit goes to "More".
//
// PURE, so test/record-window-footer.test.mjs can drive it without a DOM. The component is
// components/RecordWindowFooter.tsx; the question is asked by components/IadmModal.tsx.

export type RecordActionTone = "accent" | "ghost" | "danger";

export interface RecordAction {
  key: string;
  label: string;
  /** danger sits on the left; accent is the one next step; ghost is everything else. */
  tone?: RecordActionTone;
  onClick?: () => void;
  /** A link instead of a press (always opens in a new tab). */
  href?: string;
  title?: string;
  busy?: boolean;
  disabled?: boolean;
  /** Always under "More", however much room there is (downloads and outside links, BASE-12). */
  inMore?: boolean;
  /** data-tour hook for the Tour and Self Guided. */
  tour?: string;
  /** This action closes the window: it goes through the unsaved-changes question (BASE-15), like the X. */
  closes?: boolean;
}

/** How many ghost buttons show beside the accent before the rest go under "More". */
export const MAX_GHOST_SHOWN = 2;
export const MORE_LABEL = "More";

export interface RecordFooterLayout {
  danger: RecordAction[];
  ghosts: RecordAction[];
  accent: RecordAction | null;
  more: RecordAction[];
}

/**
 * Lay the actions out. Order in = order of importance: the first accent action is THE accent (a second
 * accent is shown as a ghost: one window, one next step); ghosts keep their order, the first two show.
 */
export function layoutRecordFooter(actions: Array<RecordAction | null | undefined | false>): RecordFooterLayout {
  const list = actions.filter(Boolean) as RecordAction[];
  const danger = list.filter((a) => a.tone === "danger" && !a.inMore);
  const accent = list.find((a) => a.tone === "accent" && !a.inMore) || null;
  const rest = list.filter((a) => a !== accent && !(a.tone === "danger" && !a.inMore));
  const free = rest.filter((a) => !a.inMore);
  const ghosts = free.slice(0, MAX_GHOST_SHOWN);
  const more = [...free.slice(MAX_GHOST_SHOWN), ...rest.filter((a) => a.inMore)];
  return { danger, ghosts, accent, more };
}

/** Every action the layout holds, once: the parity check that nothing was dropped. */
export function allActionKeys(layout: RecordFooterLayout): string[] {
  return [...layout.danger, ...layout.ghosts, ...(layout.accent ? [layout.accent] : []), ...layout.more].map((a) => a.key);
}

/** The unsaved-changes question (BASE-15; the words are Design Studio's "Leave with unsaved changes?"). */
export const UNSAVED_WORDS = {
  eyebrow: "Just checking",
  title: "Leave with unsaved changes?",
  body: "You have changes that are not saved.",
  save: "Save",
  leave: "Leave without saving",
  keep: "Keep editing",
} as const;

/** Is this window the one on top? Escape closes only that one (a question over a record window). */
export function isTopWindow<T>(open: T[], me: T): boolean {
  return open.length > 0 && open[open.length - 1] === me;
}

/** What a close attempt does: close at once, or ask first. */
export function closeVerdict(dirty: boolean | undefined): "close" | "ask" {
  return dirty ? "ask" : "close";
}
