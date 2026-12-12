// IadmModal — the standard modal across SPARK / OLIVER / ARION.
//
// User spec (locked 2026-05-28):
//   - STATIC size: medium (800px × 70vh) or large (1200px × 80vh).
//     Stripe pattern — same dimensions every open, whitespace if light
//     content. No content-driven jumps between calls.
//   - Ink gradient header (#0B1C24 → #1a3540, the SPARK Customer Modal look).
//     OLIVER's old white DetailDrawer header gets replaced by this so every
//     product feels the same.
//   - Product-color accent for the eyebrow + accent UI (orange for SPARK,
//     yellow for OLIVER, blue for ARION).
//   - Footer button policy: FIRST button = Core Blue (#2563eb).
//     SECOND/positive-action button = Platform SaaS color.
//   - Esc to close, click-outside to close (with the drag-text safe-guard
//     pattern OLIVER's DetailDrawer already used).
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useBreakpoint } from "../hooks/useBreakpoint";
// The size table lives in its own module so a test can drive it without a DOM
// (the Portal runner is `node --test` over pure modules). One table, one home.
import {
  MODAL_SIZES, BUILDER_PANE_WIDTH, BUILDER_INSPECTOR_WIDTH,
  type IadmModalSize,
} from "./iadmModalSizes";
import { PRODUCT_COLORS as THEME } from "../config/productTheme";
// 9 Nov 2026: an open modal tells the Ask ARGUS bubble to step aside (it covered the footer buttons).
import { openModal } from "../lib/modalOpen";
// 11 Nov 2026 (Brandon, walk step 1.6): an Ask IDA panel wears IDA's own brand.
import { IDA_DARK, IDA_GLOW, IdaOrb } from "./ida/IdaParts";
// BASE-15 (28 Nov 2026): a record window with unsaved changes asks before it closes. The rule and the
// words are lib/recordWindow.ts; the question is this same modal at size "confirm".
import { closeVerdict, UNSAVED_WORDS, isTopWindow } from "../lib/recordWindow";

/** Every open IadmModal, oldest first. Escape belongs to the last one only (the question on top). */
const OPEN_WINDOWS: symbol[] = [];

/**
 * The window's own way out, for anything rendered inside it (a footer's Close button): it goes through
 * the unsaved-changes question when the window says it is `dirty`. Outside a modal it does nothing.
 */
const IadmModalCloseContext = createContext<(() => void) | null>(null);
export function useIadmModalRequestClose(): () => void {
  const fn = useContext(IadmModalCloseContext);
  return fn || (() => {});
}

export type IadmModalProduct = "spark" | "oliver" | "arion" | "argus" | "stella" | "forge";

/**
 * IadmModalSize — F-107 modal size standards, plus the 2026-09-15 "builder"
 * surface. The table, every dimension and the reasoning now live in
 * ./iadmModalSizes.ts; this re-export keeps the 102 call sites importing the
 * type from where they always have.
 */
export type { IadmModalSize } from "./iadmModalSizes";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Which product owns this modal — drives eyebrow + accent color. */
  product: IadmModalProduct;
  /** Optional eyebrow override; defaults to product name in UPPERCASE. */
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Rendered on the right side of the header row, before the close X. */
  headerActions?: ReactNode;
  /**
   * THE WHOLE HEADER, for a surface that owns its own bar (D-172).
   *
   * The builder's top bar is a copy of the reference editor's: a menu at the
   * far left, the page's name CENTRED with a chevron, the device switcher
   * centred beside it, and the verb at the right. That is not an eyebrow, a
   * title and a row of actions with a close X on the end — it is one bar, and
   * a header built out of the four slots above cannot be made to read like it.
   *
   * When this is supplied it REPLACES eyebrow, title, subtitle, headerActions
   * and the close X; the caller owns every control in the strip, the way out
   * included. One additive prop, so no existing call site moves.
   */
  chrome?: ReactNode;
  /** Footer area. Caller is responsible for button order (Core Blue first,
   *  Platform color second). Sticky to bottom. */
  footer?: ReactNode;
  /** Which surface this is. See ./iadmModalSizes.ts for the table and the
   *  reasoning. "builder" is the full-viewport three-pane shell every builder
   *  gets (SD-010 addendum, 2026-09-15). */
  size?: IadmModalSize;
  /**
   * Raise the modal above a same-layer element. The backdrop is z-50, which
   * ties with any nav drawer also at z-50 — and a tie is decided by DOM order,
   * which is not something a caller controls. FORGE hits this: its drawer
   * stays mounted off-screen at desktop widths, so it kept an invisible hit
   * area over the modal's tab strip. Opt-in, so no existing call site moves.
   */
  z?: number;
  /**
   * When the title and the header's buttons cannot share one row, put the
   * buttons on a second row instead of squeezing the title to nothing. The
   * title column keeps at least HEADER_TITLE_MIN_PX.
   *
   * Pane test 2 Oct 2026 at 1024×768 (CPP-T2, CPP-T3): the proposal builder's
   * nine header buttons took the whole row, the title column shrank to a
   * sliver, the title box could not be clicked (its 420px overflowed under the
   * buttons and the customer search) and the "Sent to …" line wrapped one word
   * per line, pushing the canvas to the bottom third. BuilderFrame turns this
   * on for its wide layout; its narrow layout moves the buttons to the bottom
   * bar instead. Opt-in, so no other call site moves.
   */
  wrapHeader?: boolean;
  /**
   * An Ask IDA panel (11 Nov 2026, Brandon's walk step 1.6: "ask IDA, needs our
   * branding"): the header is IDA Midnight with the HD IDA node beside the
   * eyebrow, in IDA Aqua, the same as the main chat's head
   * (components/ida/IdaParts.tsx IdaHead). IDA is not a product, so the
   * product's accent is not used. Opt-in, so no other call site moves.
   */
  brand?: "ida";
  /**
   * BASE-15 (28 Nov 2026): the window holds changes that are not saved. Closing it (the X, Escape, a click
   * outside, or a footer button that uses useIadmModalRequestClose) asks first: Save / Leave without
   * saving / Keep editing. Built once here so every record window asks the same way. Opt-in: a window
   * that never passes `dirty` closes exactly as before.
   */
  dirty?: boolean;
  /**
   * Run by "Save" in that question. Resolve false (or throw) to keep the window open, anything else to
   * close it. Without it the question offers only Leave without saving and Keep editing.
   */
  onSaveBeforeClose?: () => boolean | void | Promise<boolean | void>;
  /** A click on the backdrop outside the window, with where it landed, just before the window closes (the calendar's day dialog opens the day under it). */
  onOutsideClick?: (x: number, y: number) => void;
  /**
   * Phone only: a sheet that is this tall (e.g. "70dvh") and sits at the top, so the dimmed page under it can be tapped to close
   * the window. Every other window stays the full-screen sheet. (Codex phone r6, 9 Dec 2026: Search was a full-screen white sheet
   * with nothing to tap outside it.)
   */
  phoneSheetHeight?: string;
  children: ReactNode;
}

/** The narrowest the title column gets in a wrapping header — room for a
 *  builder's title box (ProposalBuilder's is 420px) and a sentence under it. */
export const HEADER_TITLE_MIN_PX = 420;

// IA Brand Standards v2.1 (1 Nov 2026): every product's accent is its
// config/productTheme primary (SPARK Coral Red, ARION Sky Blue, STELLA Indigo,
// FORGE Build Green, ARGUS Signal Lime, OLIVER Signal Gold).
export const PRODUCT_ACCENT: Record<IadmModalProduct, string> = {
  spark:  THEME.spark,
  oliver: THEME.oliver,
  arion:  THEME.arion,
  argus:  THEME.argus,
  stella: THEME.stella,
  forge:  THEME.forge,
};

/** Tailwind blue-600 — the "Core Blue" primary across the platform. */
export const CORE_BLUE = "#2563eb";

/**
 * The ink header's foreground, published as CSS custom properties so anything
 * drawn inside the header reads it instead of hard-coding a colour.
 *
 * 2026-09-25 (Brandon, walk W-OB-05): "the month/day is black and hard to read
 * the buttons are also black … make sure that nothing in the head on the
 * calendars is black." The OLIVER Button's ghost variant painted #0B1C24 — the
 * header's own background colour — so the calendar's ‹ › and ← Month were
 * invisible, and every other page that puts a ghost button in a modal header
 * had the same trap. The Button now reads these (with its old colours as the
 * fallback), so the fix lives here once, not per page.
 *
 * The modal's root resets them, so a modal opened from inside a header (or a
 * body) never inherits the dark-header values.
 */
export const HEADER_FG_VARS = {
  "--iadm-head-fg": "#FFFFFF",
  "--iadm-head-btn-bg": "rgba(255,255,255,0.10)",
  "--iadm-head-btn-border": "rgba(255,255,255,0.35)",
} as React.CSSProperties;
const HEADER_FG_RESET = {
  "--iadm-head-fg": "initial",
  "--iadm-head-btn-bg": "initial",
  "--iadm-head-btn-border": "initial",
} as React.CSSProperties;

/* Agent output r3 (Codex 9 Dec 2026, Social Hub > Edit the draft): the docked Ask IDA panel is
   `fixed z-[9000]` and sat OVER every ordinary dialog (z-50), so Cancel and Close could not be
   clicked. One home: a dialog with no explicit z now sits above the panel. (A full-bleed builder
   stays at 70 on purpose: the Ask bubble floats over it.) */
export const MODAL_OVER_ASK_IDA_Z = 9100;

/* Codex phone round 2 (9 Dec 2026, Void): a window opened from inside another window (the invoice window's
   Void / Mark uncollectible / Refund questions and its Record payment form pass z 60) drew UNDER its parent,
   which has sat at 9100 since the Ask IDA fix, so the question was hidden and its Not now / Close never got a
   tap. One home: an ordinary (not full-bleed) window is never lower than 9100, whatever z it asks for, and a
   tie goes to the one opened later (it is added to the page after its parent). A full-bleed builder keeps its z. */
export function modalZ(z: number | undefined, fullBleed: boolean | undefined): number {
  if (fullBleed) return z ?? 70;
  return Math.max(z ?? 0, MODAL_OVER_ASK_IDA_Z);
}

export function IadmModal({
  open, onClose, product, eyebrow, title, subtitle,
  headerActions, chrome, footer, size = "lg", z, wrapHeader = false, brand, dirty, onSaveBeforeClose, onOutsideClick, phoneSheetHeight, children,
}: Props) {
  const windowId = useRef(Symbol("iadm-window"));
  const [askLeave, setAskLeave] = useState(false);
  const [savingLeave, setSavingLeave] = useState(false);
  const requestClose = useCallback(() => {
    if (closeVerdict(dirty) === "ask") setAskLeave(true); else onClose();
  }, [dirty, onClose]);
  // Mobile app scope (23 Oct 2026): "Modals become full-screen sheets on a
  // phone." Every size, the builder included, takes the whole screen below
  // 768px, with the safe areas padded and the footer pinned at the bottom.
  // Tablet and desktop keep the F-107 table untouched.
  const { isPhone } = useBreakpoint();
  useEffect(() => {
    if (!open) return;
    // Escape closes only the window on top (N-ESCAPE-CLOSES-WINDOW-UNDER-A-QUESTION, 28 Nov 2026: Escape
    // on a question over a record window closed the question AND the window, since both listened).
    // While the unsaved-changes question is up, Escape answers IT ("Keep editing"), not this window.
    const me = windowId.current;
    function onKey(e: KeyboardEvent) { if (e.key === "Escape" && !askLeave && isTopWindow(OPEN_WINDOWS, me)) requestClose(); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, requestClose, askLeave]);
  // Its place in the stack is taken when it opens and given up when it closes, never on a re-render:
  // a window that re-registered would jump above the question that sits on it.
  useEffect(() => {
    if (!open) return;
    const me = windowId.current;
    OPEN_WINDOWS.push(me);
    return () => { const i = OPEN_WINDOWS.lastIndexOf(me); if (i >= 0) OPEN_WINDOWS.splice(i, 1); };
  }, [open]);
  useEffect(() => (open ? openModal() : undefined), [open]);

  if (!open) return null;

  // Drag-text-safe backdrop close: close only when both mousedown AND
  // mouseup happen on the backdrop. Stops "text drag that escapes the
  // panel" from wrongly dismissing the modal.
  function onBackdropDown(e: React.MouseEvent) {
    if (e.target === e.currentTarget) {
      (e.currentTarget as HTMLDivElement).dataset.iadmModalDown = "1";
    }
  }
  function onBackdropUp(e: React.MouseEvent) {
    const t = e.currentTarget as HTMLDivElement;
    if (t.dataset.iadmModalDown === "1" && e.target === t) { onOutsideClick?.(e.clientX, e.clientY); requestClose(); }
    delete t.dataset.iadmModalDown;
  }

  const ida = brand === "ida";
  const accent = ida ? IDA_GLOW : PRODUCT_ACCENT[product];
  const eyebrowText = eyebrow ?? product.toUpperCase();
  const dims = MODAL_SIZES[size];
  // The one size whose width changes with the screen: on a wide monitor a
  // gutter buys nothing and the inspector is what gets squeezed.
  const wide = dims.widthAtWide !== undefined && dims.wideFrom !== undefined
    && typeof window !== "undefined" && window.innerWidth >= dims.wideFrom;
  const width = isPhone ? "100vw" : wide ? dims.widthAtWide! : dims.width;
  const sheet = isPhone;

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 flex justify-center ${sheet && phoneSheetHeight ? "items-start" : "items-center"}`}
      /* A FULL-BLEED SURFACE HAS NO BACKDROP (D-172, round 2) — there is
         nothing behind it to dim, and a scrim over a window-filling editor is
         a grey wash over the author's own colours.
         HEADER_FG_RESET first (W-OB-05, 2026-09-25): the root resets the
         header's foreground tokens, so a modal opened from inside a header
         (or a body) never inherits the dark-header values. */
      style={{
        ...HEADER_FG_RESET,
        ...(dims.fullBleed ? null : { background: "rgba(0,0,0,0.5)" }),
        /* A full-bleed editor sits above the amber "Working in" strip
           (ConsultantModeBanner, sticky at z 60); at z-50 the strip covered
           the editor's top bar (Menu, Send, Measure the property) in a client
           workspace (D-BUILDER-UNDER-WORKSPACE-BANNER, 2 Nov 2026). */
        ...({ zIndex: modalZ(z, dims.fullBleed) }),
      }}
      onMouseDown={onBackdropDown}
      onMouseUp={onBackdropUp}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        data-iadm-modal-full={dims.fullBleed ? "1" : undefined}
        data-iadm-modal-sheet={sheet ? "1" : undefined}
        className={`flex flex-col overflow-hidden bg-white${dims.fullBleed || sheet ? "" : " rounded-xl shadow-2xl"}`}
        style={sheet ? {
          width,
          height: phoneSheetHeight ?? "100dvh",
          maxHeight: phoneSheetHeight ?? "100dvh",
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        } : {
          width,
          // "auto" height (confirm only) lets the modal size to its content
          // — no body scroll, no fixed canvas. Every other size is fixed.
          height: dims.height,
          maxHeight: dims.height === "auto" ? "90vh" : undefined,
        }}
      >
        {/* Ink gradient header. A surface that owns its own bar (the builder,
            D-172) hands one in through `chrome` and gets the strip to itself. */}
        <div
          data-header-wrap={wrapHeader && !chrome ? "1" : undefined}
          className={chrome
            ? "flex items-center gap-2 px-3 py-2"
            : `flex items-center justify-between ${sheet ? "px-4 py-2" : "px-5 py-3"} ${wrapHeader || sheet ? "flex-wrap gap-x-3 gap-y-2" : "gap-3"}`}
          style={{
            ...HEADER_FG_VARS, color: "var(--iadm-head-fg)", background: ida ? IDA_DARK : "linear-gradient(to right, #0B1C24, #1a3540)",
            ...(sheet ? { paddingTop: "calc(8px + env(safe-area-inset-top))" } : null),
            /* A builder's bar (the only `chrome`) wears its product's color as
               the rule under it (walk 11 Nov 2026 step 1.6): Website Studio
               ARION blue, Document Studio OLIVER yellow, SPARK's studios coral. */
            ...(chrome ? { borderBottom: `3px solid ${accent}` } : null),
          }}
          data-ida-head={ida ? "" : undefined}
          data-modal-product={ida ? "ida" : product}
        >
          {chrome ?? (
            <>
          <div className="min-w-0" style={wrapHeader && !sheet ? { flex: `1 1 ${HEADER_TITLE_MIN_PX}px` } : sheet ? { flex: "1 1 55%" } : undefined}>
            <div
              className={`text-[10px] font-bold uppercase tracking-wider${ida ? " flex items-center gap-1.5" : ""}`}
              style={{ color: accent }}
            >
              {ida && <IdaOrb size={16} />}
              {eyebrowText}
            </div>
            <h2 className="mt-0.5 truncate text-base font-semibold">{title}</h2>
            {subtitle && (
              <div className={typeof subtitle === "string" ? "mt-0.5 truncate text-[11px] text-white/60" : "relative z-30 mt-0.5 text-[11px] text-white/60"}>{subtitle}</div>
            )}
          </div>
          <div className={`flex items-center gap-2 flex-shrink-0${wrapHeader || sheet ? " ml-auto" : ""}${sheet ? " max-w-full flex-wrap justify-end" : ""}`}>
            {headerActions}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              data-tour="modal-close"
              // SD-010: a tooltip on every button, the close X included.
              title="Close"
              className={`rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white ${sheet ? "flex h-11 w-11 items-center justify-center" : "p-1.5"}`}
            >
              <X className={sheet ? "h-5 w-5" : "h-4 w-4"} />
            </button>
          </div>
            </>
          )}
        </div>

        {/* Body — internal scroll only. Fixed-size canvas means short
            content shows whitespace; long content scrolls. */}
        <IadmModalCloseContext.Provider value={requestClose}>
        <div className="flex-1 overflow-y-auto">{children}</div>

        {/* Sticky footer (renders when footer prop is provided). */}
        {footer && (
          <div
            data-iadm-modal-footer
            className={`flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 ${sheet ? "flex-wrap px-4 pt-3" : "px-5 py-3"}`}
            style={sheet ? { paddingBottom: "calc(12px + env(safe-area-inset-bottom))" } : undefined}
          >
            {footer}
          </div>
        )}
        </IadmModalCloseContext.Provider>
      </div>
      {askLeave && (
        <IadmModal
          open
          onClose={() => setAskLeave(false)}
          product={product}
          eyebrow={UNSAVED_WORDS.eyebrow}
          title={UNSAVED_WORDS.title}
          size="confirm"
          z={(z ?? (dims.fullBleed ? 70 : 50)) + 10}
          footer={
            <>
              <IadmButton variant="ghost" data-tour="unsaved-keep" onClick={() => setAskLeave(false)} title="Go back to the window; nothing is lost">{UNSAVED_WORDS.keep}</IadmButton>
              <IadmButton variant="ghost" data-tour="unsaved-leave" disabled={savingLeave} onClick={() => { setAskLeave(false); onClose(); }} title="Close the window and drop the changes">{UNSAVED_WORDS.leave}</IadmButton>
              {onSaveBeforeClose && (
                <IadmButton variant="accent" product={product} data-tour="unsaved-save" disabled={savingLeave} title="Save the changes, then close"
                  onClick={async () => {
                    setSavingLeave(true);
                    try {
                      const ok = await onSaveBeforeClose();
                      setAskLeave(false);
                      if (ok !== false) onClose();
                    } catch {
                      setAskLeave(false);
                    } finally {
                      setSavingLeave(false);
                    }
                  }}>
                  {savingLeave ? "Saving…" : UNSAVED_WORDS.save}
                </IadmButton>
              )}
            </>
          }
        >
          <div data-unsaved-body style={{ padding: 18, fontSize: 13, lineHeight: 1.55, color: "#334155" }}>{UNSAVED_WORDS.body}</div>
        </IadmModal>
      )}
    </div>
  );
  // On the page itself, never inside whatever opened it: a dialog nested in a fixed panel (the draft drawer is z-44) shared that
  // panel's stacking and sat under the docked Ask IDA (z-45), so Cancel and Close could not be clicked (agent output r3).
  // (A full-bleed builder stays where it is: it is not opened from inside a drawer.)
  return typeof document !== "undefined" && !dims.fullBleed ? createPortal(node, document.body) : node;
}

/**
 * IadmButton — standard footer button used inside IadmModal footers.
 * variant="primary" = Core Blue (first action).
 * variant="accent"  = Platform SaaS color (second action — Save / Create / Confirm).
 * variant="ghost"   = bordered white (Cancel / secondary).
 *
 * For a "danger" delete button, just inline-style it red — those are rare
 * enough that a dedicated variant isn't worth the API surface.
 */
export function IadmButton({
  variant, product, onClick, disabled, type = "button", children, icon, title,
  "data-tour": dataTour,
}: {
  variant: "primary" | "accent" | "ghost";
  product?: IadmModalProduct;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  children: ReactNode;
  icon?: ReactNode;
  /**
   * The tooltip. SD-010 asks for one on EVERY button, which a shared button
   * component has to be able to carry — otherwise every caller works around
   * it with a wrapping span and half of them forget. A builder footer is
   * where the buttons that commit something live — "Save as a template",
   * "Use in a post" — and each needs a sentence saying what happens next.
   * Optional, so no existing call site moves.
   */
  title?: string;
  /** InteractiveWalkthrough hook — lets flows spotlight this button by selector. */
  "data-tour"?: string;
}) {
  // PHONE PASS 2026-09-06: 28px is a comfortable button under a mouse and a
  // miss under a thumb. `max-md:` raises it to 40px BELOW 768px only, so
  // every dense desktop modal this button appears in is byte-identical.
  const baseClass = "inline-flex items-center gap-1 rounded px-3 py-1.5 max-md:min-h-[40px] max-md:px-4 text-xs font-semibold transition-colors disabled:opacity-50";
  if (variant === "primary") {
    return (
      <button data-tour={dataTour} title={title} type={type} onClick={onClick} disabled={disabled} className={baseClass + " text-white"} style={{ background: CORE_BLUE }}>
        {icon}{children}
      </button>
    );
  }
  if (variant === "accent") {
    const c = product ? PRODUCT_ACCENT[product] : PRODUCT_ACCENT.spark;
    return (
      <button data-tour={dataTour} title={title} type={type} onClick={onClick} disabled={disabled} className={baseClass + " text-white"} style={{ background: c }}>
        {icon}{children}
      </button>
    );
  }
  return (
    <button data-tour={dataTour} title={title} type={type} onClick={onClick} disabled={disabled} className={baseClass + " border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}>
      {icon}{children}
    </button>
  );
}

/**
 * IadmBuilderPanes — the three-pane frame every builder gets.
 *
 * SD-010: "a side pane of widgets/blocks … sections on a canvas … tooltips on
 * every button". The frame is part of the SHELL, not per-builder furniture,
 * because the inventory found sixteen authoring surfaces and no two of them
 * laid themselves out the same way: the form builder has a 260px palette, the
 * Template Studio a 240px insert rail, the OLIVER signup builder three equal
 * columns, and the other thirteen have no pane at all. One frame ends that.
 *
 * Put it directly inside an IadmModal size="builder" body. It fills the height
 * it is given and scrolls each pane independently — the canvas must be able to
 * scroll without taking the widget list with it, which is the single most
 * common complaint about a builder in a modal.
 *
 *   <IadmModal open onClose={…} product="oliver" title="Proposal" size="builder">
 *     <IadmBuilderPanes
 *       pane={<WidgetPane adapter="proposal" onInsert={…} />}
 *       inspector={selected ? <SectionInspector … /> : null}
 *     >
 *       <Canvas … />
 *     </IadmBuilderPanes>
 *   </IadmModal>
 *
 * `inspector` is optional and the column disappears when it is null, so a
 * builder with nothing selected gives the canvas the whole width instead of
 * holding 320px of empty grey — the Template Studio holds it today.
 */
export function IadmBuilderPanes({
  pane, children, inspector = null, paneWidth = BUILDER_PANE_WIDTH,
  inspectorWidth = BUILDER_INSPECTOR_WIDTH, canvasBackground = "#F1F5F9",
}: {
  /** LEFT — the widget pane. Picture + label + one line per widget. */
  pane: ReactNode;
  /** CENTRE — the canvas. Sections, edited in place. */
  children: ReactNode;
  /** RIGHT — the inspector for whatever is selected. null hides the column. */
  inspector?: ReactNode;
  paneWidth?: number;
  inspectorWidth?: number;
  /** The paper the canvas sits on. A document builder may want white. */
  canvasBackground?: string;
}) {
  return (
    <div className="flex h-full min-h-0 w-full">
      {/* LEFT pane — fixed width, its own scroll.
          NO responsive class of its own (2026-09-16 phone pass): this frame is
          the WIDE layout and nothing else. `max-md:hidden` used to make the
          widget list disappear below 768 with no way to reach it, and
          `max-lg:hidden` did the same to the inspector below 1024 — two more
          breakpoints, neither of them the one the builder actually changes at.
          BuilderFrame now decides, once, off responsive.ts, and swaps this
          whole frame for drawers. */}
      <aside
        data-builder-slot="pane"
        className="flex-shrink-0 overflow-y-auto border-r border-slate-200 bg-white"
        style={{ width: paneWidth }}
      >
        {pane}
      </aside>

      {/* CENTRE — the canvas. min-w-0 is what stops a wide section from
          pushing the inspector off the modal instead of scrolling. */}
      <main
        data-builder-slot="canvas"
        className="min-w-0 flex-1 overflow-y-auto"
        style={{ background: canvasBackground }}
      >
        {children}
      </main>

      {/* RIGHT inspector — only when something is selected. */}
      {inspector === null ? null : (
        <aside
          data-builder-slot="inspector"
          className="flex-shrink-0 overflow-y-auto border-l border-slate-200 bg-white"
          style={{ width: inspectorWidth }}
        >
          {inspector}
        </aside>
      )}
    </div>
  );
}

export default IadmModal;
