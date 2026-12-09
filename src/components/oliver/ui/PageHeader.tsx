// PageHeader — THE page header of the base list page (BASE-1, design decisions
// 28 Nov 2026, DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 section 1.1).
//
// One white card: the product eyebrow, the title (18 px, the menu's own words),
// one plain subtitle (11 px) and the actions on the right with the primary
// action right-most. OLIVER pages draw it directly, StellaShell draws it with
// product="stella", and SparkPageShell's base frame draws it with
// product="spark". On a phone the actions wrap to their own row.
//
// OLIVER Invoices and STELLA Ledger are the reference: each product's look
// below is exactly what that product's header drew before 28 Nov, so moving a
// page onto this component changes nothing on screen. (OLIVER's eyebrow stays
// ink: its yellow is not readable as text on white.)
import type { ReactNode } from "react";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { PRODUCT_COLORS } from "../../../config/productTheme";
import { SparkTooltip } from "../../spark/SparkTooltip";

export type PageProduct = "oliver" | "stella" | "spark";

interface HeaderLook {
  eyebrow: string;
  eyebrowColor: string;
  eyebrowSize: number;
  eyebrowWeight: number;
  eyebrowSpacing?: number;
  border: string;
  gap: number;
  /** The title block grows (OLIVER) or keeps its own width (STELLA). */
  titleFlex?: string;
  /** A phone gets the tighter padding (STELLA's 23 Oct 2026 phone pass). */
  compactOnPhone: boolean;
  actionsAlign?: "center";
}

/** Each product's header, as it looked on 28 Nov 2026. Pure, so a test can read it. */
export const HEADER_LOOK: Record<PageProduct, HeaderLook> = {
  oliver: {
    eyebrow: "OLIVER", eyebrowColor: "#0B1C24", eyebrowSize: 14, eyebrowWeight: 600,
    border: "rgba(45,156,219,0.12)", gap: 12, titleFlex: "1 1 240px", compactOnPhone: false,
  },
  stella: {
    eyebrow: "STELLA", eyebrowColor: "#C2367F", eyebrowSize: 12, eyebrowWeight: 700, eyebrowSpacing: 0.4,
    border: "#FCE8F2", gap: 10, compactOnPhone: true, actionsAlign: "center",
  },
  spark: {
    eyebrow: "SPARK", eyebrowColor: PRODUCT_COLORS.spark, eyebrowSize: 12, eyebrowWeight: 700, eyebrowSpacing: 0.4,
    border: "rgba(230,74,40,0.14)", gap: 12, titleFlex: "1 1 240px", compactOnPhone: true, actionsAlign: "center",
  },
};

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Whose header. OLIVER when left out (every OLIVER page before 28 Nov). */
  product?: PageProduct;
  /** Overrides the eyebrow's words and colour (STELLA custom reports shown in FORGE say FORGE). */
  eyebrow?: { label: string; color: string };
  /** The way back, before the title (standing convention 15 Sep 2026). */
  leading?: ReactNode;
  /** A (?) beside the subtitle that explains the page. */
  help?: ReactNode;
  /** Read-only things under the subtitle (SPARK's usage meters), so the
   *  actions keep the right-hand side with the primary right-most. */
  meta?: ReactNode;
  /** Extra class on the actions group (STELLA's stella-no-print). */
  actionsClassName?: string;
}

export function PageHeader({ title, subtitle, actions, product = "oliver", eyebrow, leading, help, meta, actionsClassName }: Props) {
  const look = HEADER_LOOK[product];
  const { isPhone } = useBreakpoint();
  const compact = look.compactOnPhone && isPhone;
  return (
    // PHONE PASS 2026-09-06: `flexWrap` + `minWidth: 0`. At 375px this header
    // gave the title block whatever the actions did not take, so "Track every
    // job from inquiry to paid" became a four-line column ~90px wide, the
    // List/Kanban toggle clipped the "n" off Kanban, and "+ New job" wrapped
    // onto three lines. Wrapping puts the actions on their own row when they
    // do not fit and changes nothing at all above ~700px, where they always
    // did. No media query needed: the layout answers the question itself.
    <div
      data-page-header={product}
      style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: look.gap,
        background: "#fff", border: `1px solid ${look.border}`,
        borderRadius: 10, padding: compact ? "12px 14px" : "14px 18px", marginBottom: compact ? 12 : 16,
      }}
    >
      {leading && <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>{leading}</div>}
      <div style={{ minWidth: 0, ...(look.titleFlex ? { flex: look.titleFlex } : null) }}>
        <div
          data-page-eyebrow
          style={{
            fontSize: look.eyebrowSize, fontWeight: look.eyebrowWeight, color: eyebrow?.color ?? look.eyebrowColor,
            ...(look.eyebrowSpacing ? { letterSpacing: look.eyebrowSpacing } : null),
          }}
        >
          {eyebrow?.label ?? look.eyebrow}
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, color: "#0B1C24", marginTop: 2 }}>{title}</div>
        {(subtitle || help) && !isPhone && (
          <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 2, display: help ? "flex" : undefined, alignItems: "center", gap: 6 }}>
            {subtitle}
            {help && <SparkTooltip content={help} maxWidth={320} side="bottom" />}
          </div>
        )}
        {meta && <div data-page-meta style={{ marginTop: 8, maxWidth: "100%", minWidth: 0 }}>{meta}</div>}
      </div>
      {actions && (
        <div
          className={actionsClassName}
          data-page-actions
          style={{
            display: "flex", gap: 8, flexWrap: isPhone ? "nowrap" : "wrap",
            // Codex phone r8: on a phone the buttons are one sideways row, so the list is not pushed below the first screen.
            ...(isPhone ? { overflowX: "auto", maxWidth: "100%", whiteSpace: "nowrap" } : null),
            ...(look.actionsAlign ? { alignItems: look.actionsAlign } : null),
          }}
        >
          {actions}
        </div>
      )}
    </div>
  );
}
