/**
 * design/ui/NewDesignDialog.tsx — "+ New Canvas" (Canvas Studio) and
 * "+ New Media" (Media Studio), approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screens 2 and 5.
 *
 * Blank Canvas | Start from a Template. Blank: pick a size (Canvas Studio:
 * social sizes first, then print with its bleed, then Presentation and
 * Custom; Media Studio: Logo, Wide logo, Icon, Banner, Custom) and a Name
 * ("Untitled canvas"), then Create. Start from a Template opens THE studio
 * template picker. Every New Canvas is a NEW design: it never reopens the
 * last one (D-DESIGN-NEW-OPENS-LAST).
 */
import { useState } from "react";
import { IadmModal } from "../../components/IadmModal";
import { CUSTOM_SIZE, chosenSize, defaultDesignName, sizeText, sizesFor } from "../canvasSizes";
import type { PageSize } from "../schema";
import { brandColor } from "../../config/brand";

export interface NewDesignDialogProps {
  kind: "canvas" | "media";
  onClose: () => void;
  /** Create a blank design at this size, under this name. */
  onCreate: (size: PageSize, name: string) => void;
  /** Start from a Template: open the template picker. */
  onTemplates: () => void;
}

/** A small outline of the size's shape, as the mockup draws it. */
function Shape({ w, h, dashed }: { w: number; h: number; dashed?: boolean }) {
  const k = 22 / Math.max(w, h);
  return <span aria-hidden="true" style={{ display: "inline-block", width: Math.max(8, Math.round(w * k)), height: Math.max(8, Math.round(h * k)), border: `2px ${dashed ? "dashed" : "solid"} #94A3B8`, borderRadius: 3 }} />;
}

export function NewDesignDialog({ kind, onClose, onCreate, onTemplates }: NewDesignDialogProps) {
  const mode = kind === "media" ? "logo" : "designhub";
  const sizes = sizesFor(mode);
  const [sizeId, setSizeId] = useState(sizes[0].id);
  const [custom, setCustom] = useState<{ width: number; height: number; unit: "px" | "in" }>({ width: 1080, height: 1080, unit: "px" });
  const [name, setName] = useState(defaultDesignName(mode));
  const Thing = kind === "media" ? "Media" : "Canvas";
  const create = () => onCreate(chosenSize(mode, sizeId, custom), name.trim() || defaultDesignName(mode));
  const tile = (on: boolean): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: 10, textAlign: "left", border: brandColor(`${on ? 2 : 1}px solid ${on ? "#EF6C33" : "#E2E8F0"}`), background: on ? "#FFF7F2" : "#fff", borderRadius: 10, padding: on ? "9px 11px" : "10px 12px", cursor: "pointer", fontSize: 13, color: "#0F172A" });

  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow={kind === "media" ? "MEDIA STUDIO" : "CANVAS STUDIO"} title={`New ${Thing}`} size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} title="Close without starting anything" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" data-testid="new-design-create" onClick={create} title={`Open a blank ${Thing.toLowerCase()} at this size, in your brand`}
            className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#d75a25]">{kind === "media" ? "Create" : "Create canvas"}</button>
        </>
      }>
      <div className="grid gap-4 p-5 text-sm text-slate-700" data-testid="new-design-dialog">
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" style={tile(true)} aria-pressed="true" data-testid="new-design-blank" data-tour={`new-${kind}-blank`} title="Start empty, at the size you pick below">
            <span><strong>Blank {Thing}</strong><br /><span className="text-xs text-slate-500">{kind === "media" ? "Start empty. Pick what you are making." : "An empty canvas in your brand. Pick a size below."}</span></span>
          </button>
          <button type="button" style={tile(false)} aria-pressed="false" data-testid="new-design-template" data-tour={`new-${kind}-template`} onClick={onTemplates} title="Our templates or yours, with a preview">
            <span><strong>Start from a Template</strong><br /><span className="text-xs text-slate-500">{kind === "media" ? "Logo starters made from your business name, icons, banners." : "Our templates or yours, with a preview."}</span></span>
          </button>
        </div>
        <div>
          <div className="mb-2 text-xs font-semibold text-slate-600">Pick a size{kind === "canvas" ? " (you can change it any time inside the canvas)" : ""}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" role="radiogroup" aria-label="Size" data-testid="new-design-sizes">
            {[...sizes.map((s) => ({ id: s.id, label: s.label, sub: sizeText(s.size), w: s.size.width, h: s.size.height })), { id: CUSTOM_SIZE, label: "Custom", sub: "your size", w: 22, h: 16 }].map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={sizeId === s.id} data-size={s.id} onClick={() => setSizeId(s.id)} style={tile(sizeId === s.id)}>
                <Shape w={s.w} h={s.h} dashed={s.id === CUSTOM_SIZE} />
                <span><strong className="text-xs">{s.label}</strong><br /><span className="text-[11px] text-slate-500">{s.sub}</span></span>
              </button>
            ))}
          </div>
          {sizeId === CUSTOM_SIZE && (
            <div className="mt-2 flex flex-wrap items-end gap-2" data-testid="new-design-custom">
              {(["width", "height"] as const).map((k) => (
                <label key={k} className="grid gap-1 text-xs font-semibold">{k === "width" ? "Width" : "Height"}
                  <input type="number" min={custom.unit === "px" ? 16 : 0.5} step={custom.unit === "px" ? 1 : 0.125} value={custom[k]}
                    onChange={(e) => { const v = Number(e.target.value); setCustom((c) => ({ ...c, [k]: v })); }}
                    className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm font-normal" />
                </label>
              ))}
              {kind === "canvas" && <label className="grid gap-1 text-xs font-semibold">Unit
                <select value={custom.unit} onChange={(e) => setCustom((c) => ({ ...c, unit: e.target.value === "in" ? "in" : "px" }))} className="rounded-md border border-slate-300 px-2 py-1 text-sm font-normal">
                  <option value="px">pixels (screen)</option>
                  <option value="in">inches (print, with bleed)</option>
                </select>
              </label>}
            </div>
          )}
        </div>
        <label className="grid max-w-sm gap-1 text-xs font-semibold">Name
          <input data-testid="new-design-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal" />
          <span className="font-normal text-slate-500">Shown in Your designs. Rename it any time.</span>
        </label>
      </div>
    </IadmModal>
  );
}

export default NewDesignDialog;
