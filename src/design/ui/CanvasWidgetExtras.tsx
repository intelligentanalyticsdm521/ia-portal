/**
 * design/ui/CanvasWidgetExtras.tsx — the right-panel pieces of Canvas
 * Studio's new widgets that a plain field cannot be (approved Canvas mockup,
 * Canvas parity 16 Nov 2026):
 *   · Graphic: the library picker (search, Show, a picture of each);
 *   · Text combination: one button per combination (its words and its look);
 *   · Table: Paste from a spreadsheet, and Merge cells;
 *   · Chart: Paste from a spreadsheet into its data table.
 * And `OptionField`: one option drawn on its own (the options a widget puts
 * under Style, OptionSpec.tab "style").
 */
import { useState } from "react";
import type { SlotValue, WidgetNode } from "../schema";
import type { OptionSpec } from "../widgets/types";
import { findGraphics, graphicSvg, GRAPHIC_CATEGORIES } from "../graphics";
import { pastedTable, TEXT_COMBOS, tableGrid, tableText } from "../widgets/canvasMore";
import { field, label, smallBtn } from "./SlotEditors";
import { ColorPick } from "./StyleControls";

/** One option as a field (color, select, on/off, number, words). */
export function OptionField({ spec, value, onChange }: { spec: OptionSpec; value: string | number | boolean | undefined; onChange: (v: string | number | boolean) => void }) {
  const v = value === undefined || value === "" ? spec.default : value;
  if (spec.type === "color") return <ColorPick label={spec.label} value={typeof v === "string" && v ? v : undefined} onChange={(c) => onChange(c ?? "")} />;
  if (spec.type === "select") return <label style={label}>{spec.label}<select style={field} value={String(v)} onChange={(e) => onChange(e.target.value)}>{spec.choices!.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>;
  if (spec.type === "bool") return <label style={{ ...label, display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={v === true} onChange={(e) => onChange(e.target.checked)} />{spec.label}</label>;
  if (spec.type === "number") return <label style={label}>{spec.label}<input type="number" style={field} min={spec.min} max={spec.max} value={Number(v)} onChange={(e) => onChange(Number(e.target.value))} /></label>;
  return <label style={label}>{spec.label}<input style={field} value={String(v)} onChange={(e) => onChange(e.target.value)} /></label>;
}

/** Chart rows from pasted spreadsheet words: a label and a number per line (a header line without a number is skipped). */
export function pastedChartRows(text: string): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  for (const line of String(text ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    if (!line.trim()) continue;
    const cells = line.includes("\t") ? line.split("\t") : line.split(/\s*[|,;]\s*/);
    const value = (cells[1] ?? "").replace(/[^0-9.\-]/g, "");
    if (!value || !Number.isFinite(Number(value))) continue;
    out.push({ label: (cells[0] ?? "").trim(), value });
  }
  return out;
}

/** Merge cells: the cells after `from` up to `to` in a row become "<" (joined to the one on their left). Rows and columns count from 1. */
export function mergeCells(data: string, rows: number, cols: number, row: number, from: number, to: number): string {
  const grid = tableGrid(data, rows, cols);
  const i = Math.min(rows, Math.max(1, row)) - 1;
  const a = Math.min(cols, Math.max(1, Math.min(from, to))), b = Math.min(cols, Math.max(1, Math.max(from, to)));
  for (let j = a; j < b; j++) grid[i][j] = "<";
  return tableText(grid);
}

function PasteBox({ testId, onUse, hint }: { testId: string; onUse: (text: string) => string | null; hint: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  if (!open) return <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid={testId} onClick={() => { setOpen(true); setSaid(null); }}>Paste from a spreadsheet</button>;
  return (
    <div style={{ display: "grid", gap: 6, border: "1px solid #CBD5E1", borderRadius: 8, padding: 8, background: "#F8FAFC" }}>
      <label style={label}>Paste the cells here
        <textarea style={{ ...field, minHeight: 90, fontFamily: "Consolas, monospace" }} data-testid={`${testId}-text`} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Copy the cells in your spreadsheet, then paste them here (Ctrl+V)."} />
      </label>
      <span style={{ fontSize: 11, color: "#64748B" }}>{hint}</span>
      {said && <span style={{ fontSize: 12, color: "#B91C1C" }}>{said}</span>}
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" style={{ ...smallBtn, fontWeight: 700 }} data-testid={`${testId}-use`} onClick={() => { const why = onUse(text); if (why) setSaid(why); else { setOpen(false); setText(""); } }}>Use these</button>
        <button type="button" style={smallBtn} onClick={() => { setOpen(false); setText(""); }}>Cancel</button>
      </div>
    </div>
  );
}

export function CanvasWidgetExtras({ w, setOptions, setContent }: {
  w: WidgetNode;
  /** Several options at once (one change, one Undo). */
  setOptions: (patch: Record<string, string | number | boolean>) => void;
  /** Content and options together (one change, one Undo). */
  setContent: (content: Record<string, SlotValue>, options?: Record<string, string | number | boolean>) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [merge, setMerge] = useState({ row: 1, from: 1, to: 2 });
  const o = (w.options ?? {}) as Record<string, string | number | boolean>;

  if (w.type === "graphic") {
    const list = findGraphics(q, cat || undefined);
    const now = String(o.graphic ?? "sparkle-drawn");
    return (
      <div data-testid="ds-graphic-picker" style={{ display: "grid", gap: 6 }}>
        <input type="search" style={field} placeholder="Search graphics: try leaf, sale or snow" aria-label="Search graphics" data-testid="ds-graphic-search" value={q} onChange={(e) => setQ(e.target.value)} />
        <label style={label}>Show
          <select style={field} data-testid="ds-graphic-category" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Everything</option>
            {GRAPHIC_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4, maxHeight: 220, overflowY: "auto", border: "1px solid #E2E8F0", borderRadius: 6, padding: 4, background: "#F8FAFC" }}>
          {list.map((g) => (
            <button key={g.id} type="button" title={g.label} aria-label={g.label} aria-pressed={now === g.id} data-testid={`ds-graphic-${g.id}`} onClick={() => setOptions({ graphic: g.id })}
              style={{ aspectRatio: "1", border: now === g.id ? "2px solid #2563EB" : "1px solid transparent", borderRadius: 5, background: "#fff", cursor: "pointer", padding: 4 }}>
              <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" dangerouslySetInnerHTML={{ __html: graphicSvg(g.id, 100, 100, "#0F1F2A", "#ffffff") }} />
            </button>
          ))}
        </div>
        {!list.length && <span style={{ fontSize: 12, color: "#64748B" }}>No graphic matches. Try another word, or Show: Everything.</span>}
        <span style={{ fontSize: 11, color: "#64748B" }}>Made by us: free to use, and free to sell on what you make. Its colors are under Style.</span>
      </div>
    );
  }

  if (w.type === "text-combo") {
    const now = String(o.combo ?? "big-sale");
    return (
      <div data-testid="ds-combo-picker" style={{ display: "grid", gap: 6 }}>
        <span style={label}>Combination</span>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {TEXT_COMBOS.map((c) => (
            <button key={c.id} type="button" aria-pressed={now === c.id} data-testid={`ds-combo-${c.id}`} style={{ ...smallBtn, background: now === c.id ? "#E0F2FE" : "#fff", borderColor: now === c.id ? "#7DD3FC" : "#CBD5E1" }}
              onClick={() => setContent({ ...w.content, top: c.top, bottom: c.bottom }, { combo: c.id })}>{c.label}</button>
          ))}
        </div>
        <span style={{ fontSize: 11, color: "#64748B" }}>A heading and a line that already look right together. Each line stays editable below.</span>
      </div>
    );
  }

  if (w.type === "table") {
    const rows = Number(o.rows ?? 3) || 3, cols = Number(o.cols ?? 3) || 3;
    const data = String(w.content?.data ?? "");
    return (
      <div data-testid="ds-table-tools" style={{ display: "grid", gap: 8 }}>
        <PasteBox testId="ds-table-paste" hint="Each row of the spreadsheet becomes a row; the table takes its size."
          onUse={(text) => { const t = pastedTable(text); if (!t) return "Nothing to use: paste the cells first."; setContent({ ...w.content, data: t.data }, { rows: t.rows, cols: t.cols }); return null; }} />
        <div style={{ display: "grid", gap: 4 }} data-testid="ds-table-merge">
          <span style={label}>Merge cells</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
            <label style={label}>Row<input type="number" min={1} max={rows} style={field} value={merge.row} onChange={(e) => setMerge({ ...merge, row: Number(e.target.value) || 1 })} /></label>
            <label style={label}>From column<input type="number" min={1} max={cols} style={field} value={merge.from} onChange={(e) => setMerge({ ...merge, from: Number(e.target.value) || 1 })} /></label>
            <label style={label}>To column<input type="number" min={1} max={cols} style={field} value={merge.to} onChange={(e) => setMerge({ ...merge, to: Number(e.target.value) || 1 })} /></label>
          </div>
          <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-table-merge-go" onClick={() => setContent({ ...w.content, data: mergeCells(data, rows, cols, merge.row, merge.from, merge.to) })}>Merge cells</button>
          <span style={{ fontSize: 11, color: "#64748B" }}>The cells become one, with the first cell's words. To split them again, type words in place of the &lt; in the cells.</span>
        </div>
      </div>
    );
  }

  if (w.type === "chart") {
    return (
      <PasteBox testId="ds-chart-paste" hint="Two columns: a label and its number. A first row without a number (the headings) is skipped."
        onUse={(text) => { const rowsIn = pastedChartRows(text); if (!rowsIn.length) return "No numbers found: paste a label column and a number column."; setContent({ ...w.content, rows: rowsIn as unknown as SlotValue }); return null; }} />
    );
  }
  return null;
}
