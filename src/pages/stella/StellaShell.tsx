// StellaShell — STELLA-branded page wrapper + shared helpers.
//
// Reuses the OLIVER component library (DataTable/Button/etc.) per the STELLA
// bootstrap (doc 61 §4.3: "match the component library used by ARION/OLIVER/
// SPARK"), but with STELLA's own identity: Raspberry #C2367F / Petal #FCE8F2 (Indigo #4C5BD4 /
// Lavender #FCE8F2 until 10 Nov 2026).
// (The shared OLIVER PageHeader is intentionally NOT used — it hardcodes an
// "OLIVER" label.)
//
// showRecord (2026-07-30, QuickBooks-replacement design pass): every LIVE
// Ledger page passes showRecord so the "+ Record" split-menu button rides in
// the shell header — record income/expense from anywhere in the Ledger, no
// hunting for the Transactions page (menu also lists Mileage/Material,
// disabled until P3). onRecorded fires after a successful POST so pages that
// show transactions can reload.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Plus } from "lucide-react";
import { RecordTransactionModal } from "./RecordTransactionModal";
import { ImportStatementModal } from "./ImportStatementModal";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useQuickAddParam } from "../../hooks/useQuickAddParam";

// The palette and the money formatter live in a LEAF module (stellaTheme.ts)
// and are re-exported here so every existing `from "./StellaShell"` import
// keeps working. They cannot live in THIS file: this file imports
// RecordTransactionModal, which imports them back, and a `const` inside an
// import cycle is in its temporal dead zone until its own module has run —
// which is what killed every STELLA page with "Cannot access
// 'STELLA_LAVENDER' before initialization (the old name)". See stellaTheme.ts.
import { STELLA_RASPBERRY, STELLA_PETAL, fmtMoney } from "./stellaTheme";
export { STELLA_RASPBERRY, STELLA_PETAL, fmtMoney };

export function StellaShell({
  title,
  subtitle,
  actions,
  error,
  loading,
  showRecord,
  onRecorded,
  eyebrow,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  error?: unknown;
  loading?: boolean;
  /** Render the global "+ Record" split-menu button in the shell header. */
  showRecord?: boolean;
  /** Fires after a successful record; pages showing transactions reload here.
   *  transactionId (when the API echoes it) lets a page mark the new row —
   *  the do-it-with-me walkthrough spotlights it via that marker. */
  onRecorded?: (msg: string, transactionId?: string) => void;
  /** The small label above the title and its color: STELLA's by default. STELLA's custom reports
   *  shown in FORGE say FORGE (lib/customReportsHome.ts, 16 Nov 2026). */
  eyebrow?: { label: string; color: string };
  children: ReactNode;
}) {
  // Phone (mobile app scope, 23 Oct 2026): the page fills the width with a
  // 12px gutter, and the header's controls wrap under the title instead of
  // pushing the page sideways.
  const { isPhone } = useBreakpoint();
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: isPhone ? "4px 12px" : "8px 4px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          background: "#fff",
          border: `1px solid ${STELLA_PETAL}`,
          borderRadius: 10,
          padding: isPhone ? "12px 14px" : "14px 18px",
          marginBottom: isPhone ? 12 : 16,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: eyebrow?.color ?? STELLA_RASPBERRY, letterSpacing: 0.4 }}>{eyebrow?.label ?? "STELLA"}</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#0B1C24", marginTop: 2 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 2 }}>{subtitle}</div>}
        </div>
        {(actions || showRecord) && (
          // PRE-WALK 1b, walk row S2 — this row is CONTROLS (the month picker,
          // the basis toggle, Export, Record), not statement. A printed P&L
          // already says its month and its basis in its own words, so none of
          // it belongs on the paper.
          <div className="stella-no-print" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {actions}
            {showRecord && <RecordSplitButton onRecorded={onRecorded} />}
          </div>
        )}
      </div>

      {error ? (
        <div
          style={{
            padding: 12,
            fontSize: 12,
            background: "#FEF2F2",
            color: "#991B1B",
            border: "1px solid #FECACA",
            borderRadius: 8,
          }}
        >
          {error instanceof Error ? error.message : "Something went wrong loading this page."}
        </div>
      ) : loading ? (
        <div style={{ padding: 24, fontSize: 13, color: "#5A7A8A" }}>Loading…</div>
      ) : (
        children
      )}
    </div>
  );
}

/**
 * RecordSplitButton — the global "+ Record" split-menu button (indigo).
 * Menu: Record income · Record expense · Mileage (P3) · Material (P3).
 * Opens the shared RecordTransactionModal; the modal fetches COA itself.
 */
function RecordSplitButton({ onRecorded }: { onRecorded?: (msg: string, transactionId?: string) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  // Close like every other menu in the app (HeaderMoreMenu): Escape, or a press anywhere outside. The old
  // full-screen click-away layer swallowed the next click on any other control and Escape did nothing
  // (D-CODEX-RECORD-MENU-STUCK, 7 Dec 2026).
  const wrap = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setMenuOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setMenuOpen(false); } };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc, true); };
  }, [menuOpen]);
  // On a phone the header's actions wrap under the title at the LEFT, so the
  // menu opens from the button's left edge; anchored right it ran off the
  // screen (D-STELLA-RECORD-MENU-OFF-SCREEN, 28 Nov 2026).
  const { isPhone } = useBreakpoint();
  const [modal, setModal] = useState<"inflow" | "outflow" | null>(null);
  // Import a statement (19 Oct 2026): a bank file straight into the Inbox.
  const [importing, setImporting] = useState(false);
  // The phone's Quick add → "Record an expense" lands here (?new=expense).
  useQuickAddParam(["expense", "income"], (what) => setModal(what === "income" ? "inflow" : "outflow"));

  // tourId → data-tour anchor for the guided-tour / do-it-with-me system
  // (journeys/content/stellaPages.ts targets these; SPARK convention).
  const item = (label: string, onClick?: () => void, disabledTag?: string, tourId?: string) => (
    <button
      key={label}
      // The three hooks the menu renders, named here so check-tour-hooks can see them.
      data-tour={tourId as "stella-record-income" | "stella-record-expense" | "stella-record-bill" | "stella-import-statement" | undefined}
      onClick={onClick}
      disabled={!onClick}
      title={disabledTag ? `Lands in ${disabledTag} with mileage & materials capture` : undefined}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        width: "100%",
        padding: "8px 12px",
        fontSize: 12,
        fontWeight: 600,
        color: onClick ? "#0B1C24" : "#94A3B8",
        background: "transparent",
        border: 0,
        textAlign: "left",
        cursor: onClick ? "pointer" : "not-allowed",
        borderRadius: 6,
      }}
      onMouseEnter={(e) => { if (onClick) e.currentTarget.style.background = "#F1F2FC"; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      <span>{label}</span>
      {disabledTag && (
        <span style={{ fontSize: 10, fontWeight: 700, color: STELLA_RASPBERRY, background: `${STELLA_RASPBERRY}14`, padding: "1px 7px", borderRadius: 99 }}>
          {disabledTag}
        </span>
      )}
    </button>
  );

  return (
    <div ref={wrap} style={{ position: "relative" }}>
      <button
        data-tour="stella-record"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "7px 13px",
          minHeight: 36,
          fontSize: 12,
          fontWeight: 600,
          color: "#fff",
          background: STELLA_RASPBERRY,
          border: 0,
          borderRadius: 6,
          cursor: "pointer",
        }}
      >
        <Plus size={13} /> Record <ChevronDown size={12} style={{ opacity: 0.8 }} />
      </button>

      {menuOpen && (
        <>
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              ...(isPhone ? { left: 0 } : { right: 0 }),
              zIndex: 901,
              width: 210,
              background: "#fff",
              border: `1px solid ${STELLA_PETAL}`,
              borderRadius: 8,
              boxShadow: "0 8px 24px rgba(11,28,36,0.12)",
              padding: 6,
              display: "grid",
              gap: 2,
            }}
          >
            {item("Record income", () => { setMenuOpen(false); setModal("inflow"); }, undefined, "stella-record-income")}
            {item("Record expense", () => { setMenuOpen(false); setModal("outflow"); }, undefined, "stella-record-expense")}
            {item("Record a bill", () => { setMenuOpen(false); navigate("/app/services/stella_bills?new=bill"); }, undefined, "stella-record-bill")}
            {item("Import a statement", () => { setMenuOpen(false); setImporting(true); }, undefined, "stella-import-statement")}
            <div style={{ height: 1, background: STELLA_PETAL, margin: "4px 6px" }} />
            {item("Mileage & Materials", () => { setMenuOpen(false); navigate("/app/services/stella_ledger_mileage_materials"); })}
          </div>
        </>
      )}

      {modal && (
        <RecordTransactionModal
          direction={modal}
          onClose={() => setModal(null)}
          onCreated={(msg, transactionId) => {
            setModal(null);
            onRecorded?.(msg, transactionId);
          }}
        />
      )}
      {importing && (
        <ImportStatementModal
          onClose={() => setImporting(false)}
          onImported={(msg) => onRecorded?.(msg)}
        />
      )}
    </div>
  );
}

/**
 * StellaTabs — the STELLA in-page tab switcher (house pattern: fewer nav
 * items, tabs inside the page — mirrors OliverRecurringPage / SparkLeadInbox).
 */
export function StellaTabs({
  tabs,
  active,
  onChange,
  dataTour,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
  /** Optional guided-tour anchor for the whole tab strip. */
  dataTour?: string;
}) {
  return (
    <div data-tour={dataTour} style={{ display: "flex", gap: 4, marginBottom: 14, borderBottom: `1px solid ${STELLA_PETAL}` }}>
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            // Each tab its own tour hook, "<strip>-<key>" (18 Nov 2026: the Self Guided for Move
            // from QuickBooks clicks the tab itself).
            data-tour={dataTour ? `${dataTour}-${t.key}` : undefined}
            style={{
              padding: "8px 14px",
              fontSize: 12,
              fontWeight: isActive ? 700 : 500,
              color: isActive ? STELLA_RASPBERRY : "#5A7A8A",
              background: "transparent",
              border: 0,
              borderBottom: isActive ? `2px solid ${STELLA_RASPBERRY}` : "2px solid transparent",
              marginBottom: -1,
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * StellaScaffoldCard — the body-only "landing in P1+" card, usable inside a
 * tabbed page. StellaScaffoldPage wraps it in a StellaShell for standalone use.
 */
export function StellaScaffoldCard({
  note,
  bullets,
  phase = "P1",
  tier,
  children,
}: {
  note?: string;
  bullets?: string[];
  phase?: string;
  tier?: "Standard" | "Pro" | "Business";
  children?: ReactNode;
}) {
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${STELLA_PETAL}`,
        borderRadius: 12,
        padding: "22px 24px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span
          style={{
            display: "inline-block",
            padding: "3px 9px",
            borderRadius: 99,
            background: `${STELLA_RASPBERRY}18`,
            color: STELLA_RASPBERRY,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 0.4,
          }}
        >
          {phase} · Building
        </span>
        {tier && (
          <span
            style={{
              display: "inline-block",
              padding: "3px 9px",
              borderRadius: 99,
              background: "#FDF1F7",
              color: "#882659",
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            {tier}+
          </span>
        )}
      </div>
      <div style={{ fontSize: 13, color: "#334155", marginTop: 12, lineHeight: 1.55, maxWidth: 640 }}>
        {note ||
          "This surface is scaffolded and wired into STELLA navigation. Its data view lands in an upcoming build phase."}
      </div>
      {bullets && bullets.length > 0 && (
        <ul style={{ margin: "12px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
          {bullets.map((b) => (
            <li key={b} style={{ fontSize: 12, color: "#5A7A8A", display: "flex", gap: 8, alignItems: "flex-start" }}>
              <span style={{ color: STELLA_RASPBERRY, fontWeight: 700, lineHeight: 1.4 }}>•</span>
              <span style={{ lineHeight: 1.5 }}>{b}</span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

/**
 * StellaScaffoldPage — a real StellaShell page whose data view is scaffolded
 * for a later build phase. The nav + route are fully wired; the body is an
 * honest "landing in P1+" notice rather than a fake table.
 */
export function StellaScaffoldPage({
  title,
  subtitle,
  note,
  bullets,
  phase = "P1",
  tier,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  note?: string;
  bullets?: string[];
  phase?: string;
  tier?: "Standard" | "Pro" | "Business";
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <StellaShell title={title} subtitle={subtitle} actions={actions}>
      <StellaScaffoldCard note={note} bullets={bullets} phase={phase} tier={tier}>
        {children}
      </StellaScaffoldCard>
    </StellaShell>
  );
}
