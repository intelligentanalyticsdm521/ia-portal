/**
 * design/ui/CanvasSizeField.tsx — This design > Size (approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 4): the same sizes as
 * + New Canvas (or + New Media) plus Custom, changeable at any time. A new
 * size asks how: "Keep things where they are" (you move things yourself) or
 * "Fit things to the new size" (scaled and centered). Either is one change,
 * so Undo puts it back (canvasSizes.resizeDesign).
 */
import { useState } from "react";
import { CUSTOM_SIZE, chosenSize, matchSize, resizeDesign, sizeText, sizesFor, type ResizeHow } from "../canvasSizes";
import { setSize } from "../editOps";
import type { DesignSite, ModeId, PageSize } from "../schema";
import { field, label, smallBtn } from "./SlotEditors";

export function CanvasSizeField({ mode, site, page, onChange }: { mode: ModeId; site: DesignSite; page: number; onChange: (next: DesignSite) => void }) {
  const doc = site.pages[page];
  const [asking, setAsking] = useState<PageSize | null>(null);
  const [custom, setCustom] = useState(false);
  if (!doc?.size) return null;
  const size = doc.size;
  const named = matchSize(mode, size);
  const value = custom || !named ? CUSTOM_SIZE : named.id;
  const apply = (how: ResizeHow) => { if (asking) onChange(resizeDesign(site, page, asking, how)); setAsking(null); };
  return (
    <div data-testid="ds-size-field">
      <label style={label}>Size
        <select data-testid="ds-size" style={field} value={value}
          onChange={(e) => {
            const id = e.target.value;
            if (id === CUSTOM_SIZE) { setCustom(true); setAsking(null); return; }
            setCustom(false);
            const next = chosenSize(mode, id);
            if (named?.id !== id) setAsking(next);
          }}>
          {sizesFor(mode).map((s) => <option key={s.id} value={s.id}>{s.label}, {sizeText(s.size)}</option>)}
          <option value={CUSTOM_SIZE}>Custom…</option>
        </select>
      </label>
      {asking && (
        <div role="group" aria-label="How to change the size" data-testid="ds-resize-how" style={{ display: "grid", gap: 6, margin: "6px 0 8px", padding: 8, border: "1px solid #E2E8F0", borderRadius: 8, background: "#F8FAFC" }}>
          <span style={{ fontSize: 12, color: "#475569" }}>Change to {sizeText(asking)}:</span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" style={smallBtn} data-testid="ds-resize-keep" title="Everything stays where it is; you move things yourself" onClick={() => apply("keep")}>Keep things where they are</button>
            <button type="button" style={smallBtn} data-testid="ds-resize-fit" title="Everything is scaled to the new size and centered" onClick={() => apply("fit")}>Fit things to the new size</button>
            <button type="button" style={{ ...smallBtn, borderColor: "transparent" }} onClick={() => setAsking(null)}>Cancel</button>
          </div>
          <span style={{ fontSize: 11, color: "#64748B" }}>Undo puts it back either way.</span>
        </div>
      )}
      {value === CUSTOM_SIZE && (
        // Custom size (canvas basics K24): any width and height, in the size's own unit.
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }} data-testid="ds-custom-size">
          {(["width", "height"] as const).map((k) => (
            <label key={k} style={label}>{k === "width" ? "Width" : "Height"} ({size.unit})
              <input type="number" min={size.unit === "px" ? 16 : 0.5} step={size.unit === "px" ? 1 : 0.125} style={field} value={size[k]}
                onChange={(e) => { const v = Number(e.target.value); if (v > 0) onChange(setSize(site, page, { ...size, name: undefined, [k]: v })); }} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default CanvasSizeField;
