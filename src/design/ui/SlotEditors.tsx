/**
 * design/ui/SlotEditors.tsx — one editor per slot type. Content only: nothing
 * here can write a color, a size or a font.
 */
import { useState } from "react";
import type { ImageValue, LinkValue, SlotRecord, SlotValue } from "../schema";
import type { SlotSpec } from "../widgets/types";
import { ICON_NAMES } from "../icons";

export const field: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "7px 9px", border: "1px solid #CBD5E1", borderRadius: 6,
  fontSize: 13, fontFamily: "inherit", background: "#fff", color: "#0F1F2A",
};
export const label: React.CSSProperties = { display: "grid", gap: 4, fontSize: 12, fontWeight: 600, color: "#334155" };
export const smallBtn: React.CSSProperties = {
  border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "4px 9px", fontSize: 12, cursor: "pointer", color: "#0F1F2A",
};

/**
 * "Write with AI" for one field (Email Studio, 23 Oct 2026). The caller draws
 * it; the builder only says which field and hands back the words. `rich`: the
 * value is a rich-text block (paragraphs kept as HTML).
 */
export type TextAssist = (a: { kind: "subject" | "text"; value: string; source?: string; rich?: boolean; onChange: (v: string) => void }) => React.ReactNode;

export interface PickImage {
  (current: ImageValue | null): Promise<ImageValue | null>;
}

export function SlotEditor({ name, spec, value, onChange, pickImage, assist }: {
  name: string;
  spec: SlotSpec;
  value: SlotValue | undefined;
  onChange: (v: SlotValue) => void;
  pickImage?: PickImage;
  /** Email Studio's "Write with AI" for a text or rich-text block. */
  assist?: (value: string, onChange: (v: string) => void, rich: boolean) => React.ReactNode;
}) {
  const id = `slot-${name}`;
  switch (spec.type) {
    case "text":
    case "data":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          {spec.multiline
            ? <textarea id={id} style={{ ...field, minHeight: 70 }} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
            : <input id={id} style={field} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />}
          {assist && spec.type === "text" && spec.multiline && assist(String(value ?? ""), (v) => onChange(v), false)}
        </label>
      );
    case "richtext":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <textarea id={id} style={{ ...field, minHeight: 110 }} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
          <span style={{ fontWeight: 400, color: "#64748B" }}>Paragraphs, bold, italic, links and lists are kept.</span>
          {assist && assist(String(value ?? ""), (v) => onChange(v), true)}
        </label>
      );
    case "html":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <textarea id={id} style={{ ...field, minHeight: 160, fontFamily: "Consolas, monospace", fontSize: 12 }} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
    case "number":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <input id={id} type="number" style={field} value={value === null || value === undefined ? "" : Number(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />
        </label>
      );
    case "bool":
      return (
        <label style={{ ...label, display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />{spec.label}
        </label>
      );
    case "icon":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <select id={id} style={field} value={String(value ?? "")} onChange={(e) => onChange(e.target.value || null)}>
            <option value="">None</option>
            {ICON_NAMES.map((n) => <option key={n} value={n}>{n.replace(/-/g, " ")}</option>)}
          </select>
        </label>
      );
    case "link":
      return <LinkEditor id={id} spec={spec} value={value} onChange={onChange} />;
    case "image":
      return <ImageEditor spec={spec} value={value} onChange={onChange} pickImage={pickImage} />;
    case "list":
      return <ListEditor name={name} spec={spec} value={value} onChange={onChange} pickImage={pickImage} />;
    default:
      return null;
  }
}

function LinkEditor({ id, spec, value, onChange }: { id: string; spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void }) {
  const l: LinkValue = value && typeof value === "object" && !Array.isArray(value) ? (value as unknown as LinkValue) : { href: typeof value === "string" ? value : "" };
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <label style={label} htmlFor={id}>{spec.label}
        <input id={id} style={field} placeholder="/contact/ or https://…" value={l.href ?? ""} onChange={(e) => onChange(e.target.value ? ({ ...l, href: e.target.value } as unknown as SlotValue) : null)} />
      </label>
      <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", color: "#475569" }}>
        <input type="checkbox" checked={!!l.newTab} onChange={(e) => onChange({ ...l, newTab: e.target.checked } as unknown as SlotValue)} />Open in a new tab
      </label>
    </div>
  );
}

function ImageEditor({ spec, value, onChange, pickImage }: { spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void; pickImage?: PickImage }) {
  const img: ImageValue | null = value && typeof value === "object" && !Array.isArray(value) && typeof (value as unknown as ImageValue).src === "string" ? (value as unknown as ImageValue) : null;
  const set = (patch: Partial<ImageValue>) => onChange({ ...(img ?? { src: "", alt: "" }), ...patch } as unknown as SlotValue);
  return (
    <div style={{ display: "grid", gap: 6, ...label }}>
      <span>{spec.label}</span>
      {img?.src && <img src={img.src} alt="" style={{ maxWidth: "100%", maxHeight: 110, objectFit: "contain", background: "#F1F5F9", borderRadius: 6 }} />}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {pickImage && (
          <button type="button" style={smallBtn} onClick={async () => { const got = await pickImage(img); if (got) onChange(got as unknown as SlotValue); }}>
            {img?.src ? "Change picture" : "Choose picture"}
          </button>
        )}
        {img && <button type="button" style={smallBtn} onClick={() => onChange(null)}>Remove</button>}
      </div>
      <input style={field} placeholder="Picture address" value={img?.src ?? ""} onChange={(e) => set({ src: e.target.value })} aria-label="Picture address" />
      <input style={field} placeholder="Describe the picture (alt text)" value={img?.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} aria-label="Describe the picture" />
      <div style={{ display: "flex", gap: 6 }}>
        <input style={field} type="number" placeholder="Width" value={img?.width ?? ""} onChange={(e) => set({ width: e.target.value ? Number(e.target.value) : undefined })} aria-label="Width in pixels" />
        <input style={field} type="number" placeholder="Height" value={img?.height ?? ""} onChange={(e) => set({ height: e.target.value ? Number(e.target.value) : undefined })} aria-label="Height in pixels" />
      </div>
    </div>
  );
}

function ListEditor({ name, spec, value, onChange, pickImage }: { name: string; spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void; pickImage?: PickImage }) {
  const rows: SlotRecord[] = Array.isArray(value) ? (value as SlotRecord[]) : [];
  const [open, setOpen] = useState<number | null>(rows.length ? 0 : null);
  const item = spec.item ?? {};
  const first = Object.keys(item)[0];
  const set = (next: SlotRecord[]) => onChange(next as SlotValue);
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ ...label, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{spec.label}</span>
        <button type="button" style={smallBtn} onClick={() => { set([...rows, {}]); setOpen(rows.length); }}>+ Add</button>
      </div>
      {rows.map((r, i) => (
        <div key={i} style={{ border: "1px solid #E2E8F0", borderRadius: 6, background: "#F8FAFC" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 8px" }}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} style={{ flex: 1, textAlign: "left", background: "none", border: 0, cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#0F1F2A" }}>
              {open === i ? "▾" : "▸"} {String((first && typeof r[first] === "string" ? r[first] : "") || `Item ${i + 1}`).slice(0, 40)}
            </button>
            <button type="button" style={smallBtn} aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...rows]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }}>↑</button>
            <button type="button" style={smallBtn} aria-label="Move down" disabled={i === rows.length - 1} onClick={() => { const n = [...rows]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n); }}>↓</button>
            <button type="button" style={smallBtn} aria-label="Remove" onClick={() => set(rows.filter((_, j) => j !== i))}>✕</button>
          </div>
          {open === i && (
            <div style={{ display: "grid", gap: 8, padding: "4px 8px 10px" }}>
              {Object.entries(item).map(([k, s]) => (
                <SlotEditor key={k} name={`${name}-${i}-${k}`} spec={s} value={r[k] ?? null} pickImage={pickImage}
                  onChange={(v) => set(rows.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
