/**
 * design/ui/StyleControls.tsx — the controls of the right panel's Style and
 * Advanced tabs (Elementor's Content | Style | Advanced, D-BUILDER-PANEL-TABS,
 * 28 Oct 2026). Look only: nothing here reads or writes a slot.
 */
import { useState } from "react";
import type { FlexSpec, Sides, StyleProps, StyleSet } from "../schema";
import { field, label, smallBtn } from "./SlotEditors";

export const COLOR_TOKENS: { value: string; label: string }[] = [
  { value: "", label: "As the theme" },
  { value: "@action", label: "Button color" }, { value: "@primary", label: "Brand primary" }, { value: "@secondary", label: "Brand secondary" },
  { value: "@brand-accent", label: "Brand accent" }, { value: "@accent", label: "Theme accent" }, { value: "@text", label: "Text" },
  { value: "@muted", label: "Quiet text" }, { value: "@bg", label: "Page background" }, { value: "@surface", label: "Card background" },
  { value: "@border", label: "Line" }, { value: "@white", label: "White" },
];

export const h4: React.CSSProperties = { margin: "14px 0 6px", fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "#64748B" };

export function ColorPick({ label: l, value, onChange }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const isToken = !value || value.startsWith("@");
  return (
    <label style={label}>{l}
      <div style={{ display: "flex", gap: 6 }}>
        <select style={field} value={isToken ? value ?? "" : "custom"} onChange={(e) => onChange(e.target.value === "custom" ? "#000000" : e.target.value || undefined)}>
          {COLOR_TOKENS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          <option value="custom">Other color…</option>
        </select>
        {!isToken && <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${l}: other color`} style={{ width: 40, height: 32, padding: 0, border: "1px solid #CBD5E1", borderRadius: 6 }} />}
      </div>
    </label>
  );
}

export function NumberIn({ label: l, value, onChange, min, max, step, placeholder }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; min?: number; max?: number; step?: number; placeholder?: string }) {
  return (
    <label style={label}>{l}
      <input type="number" style={field} min={min} max={max} step={step} placeholder={placeholder} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))} />
    </label>
  );
}

export function Choice<T extends string>({ label: l, value, onChange, choices }: { label: string; value: T | undefined; onChange: (v: T | undefined) => void; choices: [T | "", string][] }) {
  return (
    <label style={label}>{l}
      <select style={field} value={value ?? ""} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
        {choices.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

export function Check({ label: l, checked, onChange, testId }: { label: string; checked: boolean; onChange: (v: boolean) => void; testId?: string }) {
  return <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid={testId} checked={checked} onChange={(e) => onChange(e.target.checked)} />{l}</label>;
}

/** Four sides, Elementor's linked box: top, right, bottom, left in px. */
export function SidesIn({ label: l, value, onChange }: { label: string; value: Sides | undefined; onChange: (v: Sides | undefined) => void }) {
  const set = (k: keyof Sides, v: string) => {
    const next: Sides = { ...(value ?? {}) };
    if (v === "") delete next[k]; else next[k] = Number(v);
    onChange(Object.keys(next).length ? next : undefined);
  };
  return (
    <div style={label}>
      <span>{l} (px)</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4 }}>
        {(["top", "right", "bottom", "left"] as const).map((k) => (
          <label key={k} style={{ display: "grid", gap: 2, fontSize: 10, fontWeight: 500, color: "#64748B", textAlign: "center" }}>
            <input type="number" aria-label={`${l} ${k}`} style={{ ...field, padding: "6px 4px", textAlign: "center" }} value={value?.[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
            {k[0].toUpperCase() + k.slice(1)}
          </label>
        ))}
      </div>
    </div>
  );
}

/** A collapsible group, like Elementor's sections inside a tab. */
export function Group({ title, children, open: start = true, testId }: { title: string; children: React.ReactNode; open?: boolean; testId?: string }) {
  const [open, setOpen] = useState(start);
  return (
    <div style={{ borderBottom: "1px solid #E2E8F0", padding: "6px 0" }} data-testid={testId}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} style={{ all: "unset", cursor: "pointer", display: "flex", width: "100%", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "#0F1F2A", padding: "6px 0" }}>
        <span>{title}</span><span aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && <div style={{ display: "grid", gap: 10, padding: "4px 0 8px" }}>{children}</div>}
    </div>
  );
}

const WEIGHTS: ["" | string, string][] = [["", "As the theme"], ["300", "Light"], ["400", "Normal"], ["500", "Medium"], ["600", "Semi-bold"], ["700", "Bold"], ["800", "Extra bold"]];

export function Typography({ st, set, fonts, compact }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; fonts: { heading: string; body: string }; compact?: boolean }) {
  return (
    <>
      <Choice label="Font" value={st.fontFamily as "heading" | "body" | undefined} onChange={(v) => set({ fontFamily: v })} choices={[["", "As the theme"], ["heading", `Brand heading font (${fonts.heading})`], ["body", `Brand body font (${fonts.body})`]]} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <NumberIn label="Size (px)" value={st.fontSize} onChange={(v) => set({ fontSize: v })} min={6} max={200} />
        <label style={label}>Weight
          <select style={field} value={st.fontWeight ? String(st.fontWeight) : ""} onChange={(e) => set({ fontWeight: e.target.value ? Number(e.target.value) : undefined })}>
            {WEIGHTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
      </div>
      {!compact && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <NumberIn label="Line height" value={st.lineHeight} onChange={(v) => set({ lineHeight: v })} min={0.5} max={4} step={0.05} placeholder="1.5" />
            <NumberIn label="Letter spacing (px)" value={st.letterSpacing} onChange={(v) => set({ letterSpacing: v })} min={-5} max={20} step={0.5} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
            <Choice label="Capitals" value={st.textTransform} onChange={(v) => set({ textTransform: v })} choices={[["", "As written"], ["uppercase", "ALL CAPS"], ["capitalize", "Title Case"], ["none", "None"]]} />
            <Choice label="Style" value={st.fontStyle} onChange={(v) => set({ fontStyle: v })} choices={[["", "Normal"], ["italic", "Italic"]]} />
            <Choice label="Line" value={st.textDecoration} onChange={(v) => set({ textDecoration: v })} choices={[["", "As the theme"], ["underline", "Underline"], ["line-through", "Strike"], ["none", "None"]]} />
          </div>
        </>
      )}
    </>
  );
}

/** A row of segment buttons (Elementor's choose control). "" is the inherited value. */
export function Segments<T extends string>({ label: l, value, onChange, choices, testId }: { label: string; value: T | undefined; onChange: (v: T | undefined) => void; choices: readonly (readonly [T | "", string])[]; testId?: string }) {
  return (
    <div role="group" aria-label={l} style={label} data-testid={testId}>
      <span>{l}</span>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {choices.map(([v, t]) => (
          <button key={v} type="button" aria-pressed={(value ?? "") === v} data-value={v} style={{ ...smallBtn, flex: 1, minWidth: 0, padding: "4px 5px", background: (value ?? "") === v ? "#E0F2FE" : "#fff", borderColor: (value ?? "") === v ? "#38BDF8" : "#CBD5E1" }}
            onClick={() => onChange((v || undefined) as T | undefined)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

/** A number with its unit (px, %, vw...), Elementor's slider unit switch. */
export function UnitNumber({ label: l, value, unit, units, onChange, min, max, step, testId }: { label: string; value: number | undefined; unit: string | undefined; units: string[]; onChange: (v: number | undefined, unit: string) => void; min?: number; max?: number; step?: number; testId?: string }) {
  const u = unit && units.includes(unit) ? unit : units[0];
  return (
    <label style={label}>{l}
      <div style={{ display: "flex", gap: 4 }}>
        <input type="number" data-testid={testId} style={field} min={min} max={max} step={step} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value), u)} />
        <select aria-label={`${l}: unit`} style={{ ...field, width: 64 }} value={u} onChange={(e) => onChange(value, e.target.value)}>
          {units.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
      </div>
    </label>
  );
}

/**
 * Advanced > Layout (parity spec item 5): Width (Default, Full width, Inline,
 * Custom), Align self, Max width, each with its unit. The fix for the
 * full-width button: a button is its own width by default and these move it.
 */
export function LayoutFields({ st, set, widget }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; widget: boolean }) {
  return (
    <>
      {widget && (
        <Segments label="Width" testId="ds-adv-width" value={st.widthMode} onChange={(v) => set({ widthMode: v, ...(v !== "custom" ? { width: undefined, widthUnit: undefined } : { width: st.width ?? 300, widthUnit: st.widthUnit ?? "px" }) })}
          choices={[["", "Default"], ["full", "Full width"], ["inline", "Inline"], ["custom", "Custom"]]} />
      )}
      {widget && st.widthMode === "custom" && (
        <UnitNumber label="Custom width" testId="ds-adv-width-custom" value={st.width} unit={st.widthUnit} units={["px", "%", "vw"]} min={1} max={4000} onChange={(v, u) => set({ width: v, widthUnit: u as StyleProps["widthUnit"] })} />
      )}
      {widget && (
        <Segments label="Align self" testId="ds-adv-align-self" value={st.alignSelf} onChange={(v) => set({ alignSelf: v })}
          choices={[["", "Default"], ["start", "Start"], ["center", "Center"], ["end", "End"], ["stretch", "Stretch"]]} />
      )}
      <UnitNumber label="Max width" value={st.maxWidth} unit={st.maxWidthUnit} units={["px", "%", "vw"]} min={1} max={4000} onChange={(v, u) => set({ maxWidth: v, maxWidthUnit: v === undefined ? undefined : (u as StyleProps["maxWidthUnit"]) })} />
    </>
  );
}

/** Widgets whose Alignment moves the BOX (align-self), not the words inside it (spec C3). */
export const BOX_ALIGN = new Set(["button", "image", "icon", "rating", "social-icons", "countdown", "qr-code", "site-logo", "video", "map"]);

/** Style > Alignment for a box widget: left, center, right, or Justified (full width). Writes align-self. */
export function BoxAlignment({ value, onChange }: { value: StyleProps["alignSelf"]; onChange: (v: StyleProps["alignSelf"]) => void }) {
  return <Segments label="Alignment" testId="ds-style-box-align" value={value} onChange={onChange} choices={[["", "Default"], ["start", "Left"], ["center", "Center"], ["end", "Right"], ["stretch", "Justified"]]} />;
}

export function Alignment({ value, onChange }: { value: StyleProps["align"]; onChange: (v: StyleProps["align"]) => void }) {
  return (
    <div role="group" aria-label="Alignment" style={label}>
      <span>Alignment</span>
      <div style={{ display: "flex", gap: 4 }}>
        {([["", "Theme"], ["left", "Left"], ["center", "Center"], ["right", "Right"], ["justify", "Justified"]] as const).map(([v, t]) => (
          <button key={v} type="button" aria-pressed={(value ?? "") === v} style={{ ...smallBtn, flex: 1, background: (value ?? "") === v ? "#E0F2FE" : "#fff" }} onClick={() => onChange((v || undefined) as StyleProps["align"])}>{t}</button>
        ))}
      </div>
    </div>
  );
}

export function BorderFields({ st, set, shadow = true }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; shadow?: boolean }) {
  const b = st.border;
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <NumberIn label="Border width (px)" value={b?.width} min={0} max={20} onChange={(v) => set({ border: v === undefined ? undefined : { width: v, color: b?.color ?? "@border", style: b?.style } })} />
        <Choice label="Border type" value={b?.style} onChange={(v) => b && set({ border: { ...b, style: v } })} choices={[["", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"]]} />
      </div>
      {b && <ColorPick label="Border color" value={b.color} onChange={(v) => set({ border: { ...b, color: v ?? "@border" } })} />}
      <NumberIn label="Rounded corners (px)" value={st.radius} min={0} max={200} onChange={(v) => set({ radius: v })} />
      {shadow && <Choice label="Shadow" value={st.shadow} onChange={(v) => set({ shadow: v })} choices={[["", "As the theme"], ["none", "None"], ["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} />}
    </>
  );
}

/** One part of a compound widget (Image box title, Testimonial quote), styled on its own. */
export function PartFields({ kind, st, set, fonts }: { kind: "text" | "picture" | "box"; st: StyleProps; set: (p: Partial<StyleProps>) => void; fonts: { heading: string; body: string } }) {
  return (
    <>
      {kind !== "picture" && <ColorPick label="Color" value={st.color} onChange={(v) => set({ color: v })} />}
      {kind === "box" && <ColorPick label="Background" value={st.background} onChange={(v) => set({ background: v })} />}
      {kind !== "picture" && <Typography st={st} set={set} fonts={fonts} compact />}
      {kind === "text" && <Alignment value={st.align} onChange={(v) => set({ align: v })} />}
      {kind === "picture" && <NumberIn label="Width (px)" value={st.width} min={8} max={2000} onChange={(v) => set({ width: v })} />}
      {kind !== "text" && <NumberIn label="Rounded corners (px)" value={st.radius} min={0} max={200} onChange={(v) => set({ radius: v })} />}
      <NumberIn label="Space below (px)" value={st.margin?.bottom} onChange={(v) => set({ margin: { ...st.margin, bottom: v } })} />
    </>
  );
}

const DIRS: ["" | "row" | "column", string][] = [["", "As it is"], ["row", "Side by side (row)"], ["column", "Under each other (column)"]];

/** Elementor's Container: direction, reverse, justify, align, wrap, gap. */
export function FlexFields({ value, onChange, what }: { value: FlexSpec | undefined; onChange: (p: Partial<FlexSpec> | null) => void; what: string }) {
  const f = value ?? {};
  return (
    <>
      <span style={{ fontSize: 12, color: "#475569" }}>How {what} sit.</span>
      <Choice<"row" | "column"> label="Direction" value={f.direction} onChange={(v) => onChange({ direction: v })} choices={DIRS} />
      <Check label={f.direction === "column" ? "Reverse (bottom to top)" : "Reverse (right to left)"} checked={!!f.reverse} onChange={(v) => onChange({ reverse: v || undefined })} />
      <Choice label="Justify content" value={f.justify} onChange={(v) => onChange({ justify: v })} choices={[["", "Start"], ["center", "Center"], ["end", "End"], ["between", "Space between"], ["around", "Space around"], ["evenly", "Space evenly"]]} />
      <Choice label="Align items" value={f.align} onChange={(v) => onChange({ align: v })} choices={[["", "As the theme"], ["start", "Start"], ["center", "Center"], ["end", "End"], ["stretch", "Stretch"]]} />
      <Choice label="Wrap" value={f.wrap === undefined ? undefined : f.wrap ? "wrap" : "nowrap"} onChange={(v) => onChange({ wrap: v === undefined ? undefined : v === "wrap" })} choices={[["", "As it is"], ["wrap", "Wrap onto the next line"], ["nowrap", "Keep on one line"]]} />
      <NumberIn label="Gap (px)" value={f.gap} min={0} max={200} onChange={(v) => onChange({ gap: v })} />
      {value && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => onChange(null)}>Back to the default layout</button>}
    </>
  );
}

/** Advanced → Responsive: Hide on Desktop / Tablet / Phone (email: desktop and phone). */
export function HideOnFields({ value, onChange, email }: { value: StyleSet["hideOn"]; onChange: (h: NonNullable<StyleSet["hideOn"]>) => void; email?: boolean }) {
  const h = value ?? {};
  return (
    <>
      <Check label="Hide on desktop" checked={!!h.desktop} testId="ds-hide-desktop" onChange={(v) => onChange({ ...h, desktop: v })} />
      {!email && <Check label="Hide on tablet" checked={!!h.tablet} testId="ds-hide-tablet" onChange={(v) => onChange({ ...h, tablet: v })} />}
      <Check label="Hide on phone" checked={!!h.phone} testId="ds-hide-phone" onChange={(v) => onChange({ ...h, phone: v })} />
      {email && <span style={{ fontSize: 11, color: "#64748B" }}>Outlook for Windows shows hidden parts anyway (it reads no screen sizes).</span>}
    </>
  );
}

/** Content | Style | Advanced, Elementor's three tabs. */
export function PanelTabs({ tab, setTab, first = "Content" }: { tab: "content" | "style" | "advanced"; setTab: (t: "content" | "style" | "advanced") => void; first?: string }) {
  return (
    <div role="tablist" aria-label="Settings" data-testid="ds-panel-tabs" style={{ display: "flex", borderBottom: "1px solid #E2E8F0", margin: "8px -14px 4px" }}>
      {([["content", first], ["style", "Style"], ["advanced", "Advanced"]] as const).map(([k, t]) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} data-testid={`ds-tab-${k}`} onClick={() => setTab(k)}
          style={{ flex: 1, border: 0, borderBottom: tab === k ? "3px solid #D63A6C" : "3px solid transparent", background: "none", padding: "10px 0 8px", fontSize: 12, fontWeight: 700, color: tab === k ? "#0F1F2A" : "#64748B", cursor: "pointer" }}>{t}</button>
      ))}
    </div>
  );
}
