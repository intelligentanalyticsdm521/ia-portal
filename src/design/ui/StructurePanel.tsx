/**
 * design/ui/StructurePanel.tsx — Structure (parity spec item 19, E6; 1 Nov
 * 2026): a floating list of everything on the page (sections, columns,
 * Containers, widgets). Click selects; drag a widget onto another to move it
 * there; the eye hides or shows it in the EDITOR only (as the page builder's
 * Navigator does; hiding on the published page is Advanced > Responsive); double-click renames (the
 * name is only for you); right-click opens the same menu as the page.
 * Opened with Ctrl+Shift+I, the Structure button, or Structure on the menu.
 */
import { useState } from "react";
import type { DesignDoc, Section, WidgetNode } from "../schema";
import { WIDGETS } from "../widgets";
import { smallBtn } from "./SlotEditors";
import { TileIcon } from "./WidgetPanel";

export interface StructureRow {
  id: string;
  kind: "section" | "column" | "widget";
  depth: number;
  label: string;
  hidden: boolean;
  /** Widgets only: the type, for its picture. */
  type?: string;
}

/** The page as rows, in order (pure, for the test). */
export function structureRows(doc: DesignDoc): StructureRow[] {
  const out: StructureRow[] = [];
  const widget = (w: WidgetNode, depth: number) => {
    out.push({ id: w.id, kind: "widget", depth, type: w.type, label: w.label || (w.type === "group" ? "Container" : WIDGETS[w.type]?.label ?? w.type), hidden: !!w.editorHidden });
    for (const c of w.children ?? []) widget(c, depth + 1);
  };
  doc.sections.forEach((s: Section, si) => {
    out.push({ id: s.id, kind: "section", depth: 0, label: s.label || `Section ${si + 1}`, hidden: !!s.editorHidden });
    s.columns.forEach((c, ci) => {
      const many = s.columns.length > 1;
      if (many) out.push({ id: c.id, kind: "column", depth: 1, label: `Column ${ci + 1}`, hidden: !!c.editorHidden });
      for (const w of c.widgets) widget(w, many ? 2 : 1);
    });
  });
  return out;
}

export function StructurePanel({ doc, selected, onSelect, onToggleHidden, onRename, onMove, onContext, onClose }: {
  doc: DesignDoc;
  selected: string | null;
  onSelect: (id: string) => void;
  onToggleHidden: (id: string, hidden: boolean) => void;
  onRename: (id: string, kind: StructureRow["kind"], name: string) => void;
  /** Drop a widget onto another row: it goes right after that widget (or into that column or Container). */
  onMove: (id: string, onto: string) => void;
  onContext: (id: string, x: number, y: number) => void;
  onClose: () => void;
}) {
  const rows = structureRows(doc);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  return (
    <div role="dialog" aria-label="Structure" data-testid="ds-structure" style={{ position: "absolute", top: 12, left: 312, zIndex: 18, width: 280, maxHeight: "70%", display: "flex", flexDirection: "column", background: "#fff", color: "#0F1F2A", borderRadius: 10, boxShadow: "0 12px 40px rgba(0,0,0,.25)", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", padding: "8px 10px", borderBottom: "1px solid #E2E8F0" }}>
        <strong style={{ flex: 1 }}>Structure</strong>
        <span style={{ color: "#94A3B8", marginRight: 8 }}>Ctrl+Shift+I</span>
        <button type="button" style={smallBtn} onClick={onClose} aria-label="Close Structure">✕</button>
      </div>
      <div role="tree" style={{ overflowY: "auto", padding: 4 }}>
        {rows.length === 0 && <p style={{ color: "#64748B", padding: 8 }}>Nothing on this page yet.</p>}
        {rows.map((r) => (
          <div key={r.id} role="treeitem" aria-selected={selected === r.id} data-ds-row={r.id}
            draggable={r.kind === "widget"}
            onDragStart={(e) => { setDragging(r.id); try { e.dataTransfer.setData("text/plain", r.id); } catch { /* kept in state */ } }}
            onDragEnd={() => { setDragging(null); setOver(null); }}
            onDragOver={(e) => { if (dragging && dragging !== r.id && r.kind !== "section") { e.preventDefault(); setOver(r.id); } }}
            onDrop={(e) => { e.preventDefault(); if (dragging && dragging !== r.id) onMove(dragging, r.id); setDragging(null); setOver(null); }}
            onClick={() => onSelect(r.id)}
            onDoubleClick={() => setRenaming(r.id)}
            onContextMenu={(e) => { e.preventDefault(); onSelect(r.id); onContext(r.id, e.clientX, e.clientY); }}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: `4px 6px 4px ${6 + r.depth * 14}px`, borderRadius: 5, cursor: "pointer", background: selected === r.id ? "#E0F2FE" : over === r.id ? "#F1F5F9" : "transparent", borderTop: over === r.id ? "2px solid #38BDF8" : "2px solid transparent", opacity: r.hidden ? 0.5 : 1, fontWeight: r.kind === "section" ? 700 : 500 }}>
            <span aria-hidden="true" style={{ width: 18, display: "inline-grid", placeItems: "center", color: "#64748B" }}>{r.kind === "widget" ? <TileIcon type={r.type!} /> : r.kind === "section" ? "▤" : "▥"}</span>
            {renaming === r.id
              ? <input autoFocus defaultValue={r.label} aria-label="Name (only you see it)" style={{ flex: 1, fontSize: 12, padding: "2px 4px" }}
                  onBlur={(e) => { onRename(r.id, r.kind, e.target.value.trim()); setRenaming(null); }}
                  onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setRenaming(null); }} />
              : <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>}
            {(
              <button type="button" title={r.hidden ? "Show it in the editor again" : "Hide it in the editor only (the published page still shows it; the Advanced tab's Responsive group hides it on the page)"} aria-label={r.hidden ? "Show" : "Hide"} data-ds-eye={r.id}
                onClick={(e) => { e.stopPropagation(); onToggleHidden(r.id, !r.hidden); }}
                style={{ border: 0, background: "none", cursor: "pointer", color: r.hidden ? "#B91C1C" : "#64748B", fontSize: 13 }}>{r.hidden ? "◌" : "◉"}</button>
            )}
          </div>
        ))}
      </div>
      <p style={{ margin: 0, padding: "6px 10px", borderTop: "1px solid #E2E8F0", color: "#64748B", fontSize: 11 }}>Drag a widget onto another row to move it. Double-click to rename. The eye hides it here in the editor only. Right-click for the menu.</p>
    </div>
  );
}
