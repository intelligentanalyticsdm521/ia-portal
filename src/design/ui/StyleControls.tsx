/**
 * design/ui/StyleControls.tsx — the controls of the right panel's Style and
 * Advanced tabs (Elementor's Content | Style | Advanced, D-BUILDER-PANEL-TABS,
 * 28 Oct 2026). Look only: nothing here reads or writes a slot.
 */
import { createContext, useContext, useEffect, useState } from "react";
import { FONT_CHOICES, fontChoice } from "../fonts";
import { LOGO_FONT_FAMILIES } from "../widgets/logo";
import type { FlexSpec, Glow, Sides, StyleProps, StyleSet } from "../schema";
import { field, label, smallBtn } from "./SlotEditors";
import type { PartKind } from "../widgets/types";

export const COLOR_TOKENS: { value: string; label: string }[] = [
  { value: "", label: "As the theme" },
  { value: "@action", label: "Button color" }, { value: "@primary", label: "Brand primary" }, { value: "@secondary", label: "Brand secondary" },
  { value: "@brand-accent", label: "Brand accent" }, { value: "@accent", label: "Theme accent" }, { value: "@text", label: "Text" },
  { value: "@muted", label: "Quiet text" }, { value: "@bg", label: "Page background" }, { value: "@surface", label: "Card background" },
  { value: "@border", label: "Line" }, { value: "@white", label: "White" },
];

export const h4: React.CSSProperties = { margin: "14px 0 6px", fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "#64748B" };

/**
 * The look of a token on THIS design (brand kit + theme), so a swatch shows
 * the real color. DesignBuilder provides it; without it swatches are grey.
 */
export const ColorResolve = createContext<(token: string) => string>(() => "#CBD5E1");
/** Site settings > Colors (item 24): the website's own named colors, offered in every color box. */
export const GlobalSwatches = createContext<{ value: string; label: string }[]>([]);
/** The colors the open design already uses (Canvas parity 16 Nov 2026: "Document colors"); empty outside a canvas. */
export const DocumentColors = createContext<string[]>([]);

const RECENT_COLORS = "ia.design.colors.recent.v1";
function recentColors(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_COLORS) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 10) : []; } catch { return []; }
}
function keepColor(c: string) {
  try { localStorage.setItem(RECENT_COLORS, JSON.stringify([c, ...recentColors().filter((x) => x !== c)].slice(0, 10))); } catch { /* private window */ }
}

/** "#rrggbb" + alpha 0-1 as the stored value: hex when opaque, rgba() otherwise. */
export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const a = Math.max(0, Math.min(1, Math.round(alpha * 100) / 100));
  if (a >= 1) return `#${full.toLowerCase()}`;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
}

/** A literal color read back into hex + alpha (for the picker's fields). */
export function splitColor(v: string | undefined): { hex: string; alpha: number } {
  const s = String(v ?? "").trim();
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(s);
  if (m) return { hex: `#${[m[1], m[2], m[3]].map((x) => Math.max(0, Math.min(255, Number(x))).toString(16).padStart(2, "0")).join("")}`, alpha: m[4] === undefined ? 1 : Number(m[4]) };
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return { hex: s.length === 4 ? `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}` : s.slice(0, 7), alpha: s.length === 9 ? parseInt(s.slice(7, 9), 16) / 255 : 1 };
  return { hex: "#000000", alpha: 1 };
}

/**
 * The color control (parity spec item 10): a swatch that opens your brand
 * and theme colors, a hex box, transparency, your recent colors and the
 * eyedropper (where the browser has one). A token follows the Brand kit
 * when it changes; a hex is fixed (the brand check flags it).
 */
export function ColorPick({ label: l, value, onChange }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const resolve = useContext(ColorResolve);
  const globals = useContext(GlobalSwatches);
  const used = useContext(DocumentColors);
  const [open, setOpen] = useState(false);
  const isToken = !value || value.startsWith("@");
  const shown = !value ? "" : isToken ? resolve(value) : value;
  const name = !value ? "As the theme" : isToken ? [...COLOR_TOKENS, ...globals].find((t) => t.value === value)?.label ?? value : value;
  const { hex, alpha } = splitColor(isToken ? (shown.startsWith("#") ? shown : "#000000") : value);
  const [text, setText] = useState(hex);
  useEffect(() => setText(hex), [hex]);
  const pick = (v: string | undefined) => { if (v && !v.startsWith("@")) keepColor(v); onChange(v); };
  const eye = typeof window !== "undefined" && "EyeDropper" in window;
  return (
    <div style={label}>
      <span>{l}</span>
      <button type="button" aria-expanded={open} aria-label={`${l}: ${name}`} data-testid="ds-color" onClick={() => setOpen((o) => !o)}
        style={{ ...smallBtn, display: "flex", alignItems: "center", gap: 8, padding: "5px 8px", justifyContent: "flex-start" }}>
        <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 5, border: "1px solid #CBD5E1", background: shown || "repeating-conic-gradient(#e2e8f0 0 25%,#fff 0 50%) 0 0/8px 8px" }} />
        <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
      </button>
      {open && (
        <div data-testid="ds-color-popover" style={{ border: "1px solid #CBD5E1", borderRadius: 8, padding: 8, display: "grid", gap: 8, background: "#F8FAFC" }}>
          <span style={{ fontSize: 11, color: "#64748B" }}>Your brand and theme (these follow your Brand kit)</span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 4 }}>
            {COLOR_TOKENS.map((t) => (
              <button key={t.value || "theme"} type="button" title={t.label} aria-label={t.label} aria-pressed={(value ?? "") === t.value} onClick={() => pick(t.value || undefined)}
                style={{ height: 26, borderRadius: 5, cursor: "pointer", border: (value ?? "") === t.value ? "2px solid #2563EB" : "1px solid #CBD5E1", background: t.value ? resolve(t.value) : "repeating-conic-gradient(#e2e8f0 0 25%,#fff 0 50%) 0 0/8px 8px" }} />
            ))}
          </div>
          {globals.length > 0 && (
            <>
              <span style={{ fontSize: 11, color: "#64748B" }}>Your site's colors (Site settings)</span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 4 }} data-testid="ds-color-globals">
                {globals.map((t) => (
                  <button key={t.value} type="button" title={t.label} aria-label={t.label} aria-pressed={value === t.value} onClick={() => pick(t.value)}
                    style={{ height: 26, borderRadius: 5, cursor: "pointer", border: value === t.value ? "2px solid #2563EB" : "1px solid #CBD5E1", background: resolve(t.value) }} />
                ))}
              </div>
            </>
          )}
          {used.length > 0 && (
            <>
              <span style={{ fontSize: 11, color: "#64748B" }}>This design's colors</span>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} data-testid="ds-color-document">
                {used.map((c) => <button key={c} type="button" title={c} aria-label={c} aria-pressed={value?.toUpperCase() === c} onClick={() => pick(c)} style={{ width: 24, height: 24, borderRadius: 5, border: value?.toUpperCase() === c ? "2px solid #2563EB" : "1px solid #CBD5E1", background: c, cursor: "pointer" }} />)}
              </div>
            </>
          )}
          {recentColors().length > 0 && (
            <>
              <span style={{ fontSize: 11, color: "#64748B" }}>Recent</span>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                {recentColors().map((c) => <button key={c} type="button" title={c} aria-label={c} onClick={() => pick(c)} style={{ width: 24, height: 24, borderRadius: 5, border: "1px solid #CBD5E1", background: c, cursor: "pointer" }} />)}
              </div>
            </>
          )}
          <span style={{ fontSize: 11, color: "#64748B" }}>A color of your own</span>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <input type="color" aria-label={`${l}: pick a color`} value={hex} onChange={(e) => pick(withAlpha(e.target.value, alpha))} style={{ width: 36, height: 30, padding: 0, border: "1px solid #CBD5E1", borderRadius: 6 }} />
            <input aria-label={`${l}: hex code`} data-testid="ds-color-hex" style={{ ...field, fontFamily: "Consolas, monospace" }} value={text} placeholder="#1a2b3c"
              onChange={(e) => { setText(e.target.value); if (/^#?[0-9a-fA-F]{6}$/.test(e.target.value.trim())) pick(withAlpha(`#${e.target.value.trim().replace("#", "")}`, alpha)); }} />
            {eye && <button type="button" style={smallBtn} title="Pick a color from the screen" onClick={async () => { try { const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open(); pick(withAlpha(r.sRGBHex, alpha)); } catch { /* cancelled */ } }}>Eyedropper</button>}
          </div>
          <label style={{ ...label, fontWeight: 500 }}>Transparency: {Math.round((1 - alpha) * 100)}%
            <input type="range" min={0} max={100} value={Math.round(alpha * 100)} data-testid="ds-color-alpha" onChange={(e) => pick(withAlpha(hex, Number(e.target.value) / 100))} />
          </label>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" style={smallBtn} onClick={() => pick(undefined)}>As the theme</button>
            <button type="button" style={smallBtn} onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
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

const SIDE_KEYS = ["top", "right", "bottom", "left"] as const;

/** One side's box: keeps what is being typed ("-", "au") until it reads as a value. */
function SideBox({ label: l, value, auto, onText }: { label: string; value: number | "auto" | undefined; auto: boolean; onText: (t: string) => void }) {
  const [t, setT] = useState(value === undefined ? "" : String(value));
  useEffect(() => { if (parseSide(t, auto) !== value) setT(value === undefined ? "" : String(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input aria-label={l} inputMode={auto ? "text" : "decimal"} placeholder={auto ? "auto" : ""} style={{ ...field, padding: "6px 4px", textAlign: "center" }} value={t}
      onChange={(e) => { setT(e.target.value); const p = parseSide(e.target.value, auto); if (p !== undefined || !e.target.value.trim()) onText(e.target.value); }} />
  );
}

/** One side typed in a box: a number (negative allowed), "auto" (margin), or empty. */
export function parseSide(v: string, auto: boolean): number | "auto" | undefined {
  const s = v.trim().toLowerCase();
  if (!s) return undefined;
  if (auto && s === "auto") return "auto";
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Four sides with the link toggle and the unit (parity spec item 12):
 * linked, one number sets all four; a margin side may be "auto".
 */
export function SidesIn({ label: l, value, onChange, auto = false }: { label: string; value: Sides | undefined; onChange: (v: Sides | undefined) => void; auto?: boolean }) {
  const vals = SIDE_KEYS.map((k) => value?.[k]);
  const [linked, setLinked] = useState(() => vals.every((x) => x === vals[0]) && vals[0] !== undefined);
  const emit = (next: Sides) => {
    const clean: Sides = {};
    for (const k of SIDE_KEYS) if (next[k] !== undefined) clean[k] = next[k];
    if (next.unit && next.unit !== "px" && Object.keys(clean).length) clean.unit = next.unit;
    onChange(Object.keys(clean).length ? clean : undefined);
  };
  const set = (k: (typeof SIDE_KEYS)[number], raw: string) => {
    const v = parseSide(raw, auto);
    const next: Sides = { ...(value ?? {}) };
    for (const key of linked ? SIDE_KEYS : [k]) { if (v === undefined) delete next[key]; else next[key] = v; }
    emit(next);
  };
  return (
    <div style={label}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ flex: 1 }}>{l}</span>
        <select aria-label={`${l}: unit`} style={{ ...field, width: 62, padding: "3px 4px" }} value={value?.unit ?? "px"} onChange={(e) => emit({ ...(value ?? {}), unit: e.target.value as Sides["unit"] })}>
          {["px", "%", "em", "rem", "vw"].map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <button type="button" aria-pressed={linked} title={linked ? "Linked: one number sets all four sides" : "Not linked: each side on its own"} aria-label={`Link the four sides of ${l}`} data-testid={`ds-link-${l.toLowerCase()}`}
          onClick={() => setLinked((x) => !x)} style={{ ...smallBtn, padding: "3px 7px", background: linked ? "#E0F2FE" : "#fff" }}>{linked ? "Linked" : "Link"}</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4 }}>
        {SIDE_KEYS.map((k) => (
          <label key={k} style={{ display: "grid", gap: 2, fontSize: 10, fontWeight: 500, color: "#64748B", textAlign: "center" }}>
            <SideBox label={`${l} ${k}`} auto={auto} value={value?.[k]} onText={(t) => set(k, t)} />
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
      {open && <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10, padding: "4px 0 8px" }}>{children}</div>}
    </div>
  );
}

const WEIGHT_NAMES: Record<number, string> = { 100: "Thin", 200: "Extra light", 300: "Light", 400: "Normal", 500: "Medium", 600: "Semi-bold", 700: "Bold", 800: "Extra bold", 900: "Black" };

/**
 * Typography (parity spec item 11): the brand's two fonts first, then fonts
 * every computer has, then web fonts (only the ones used load); size with
 * its unit; weight 100 to 900 for the chosen family; capitals (incl.
 * lowercase), style, line; line height, letter and word spacing; text shadow.
 */
export function Typography({ st, set, fonts, compact, canvas, logoFonts, offer }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; fonts: { heading: string; body: string }; compact?: boolean; canvas?: boolean; /** Media Studio's logo fonts (their files travel with every download; 16 Nov 2026). */ logoFonts?: boolean; /** What this studio can store and print (styleOffer). */ offer?: StyleOffer }) {
  const chosen = fontChoice(st.fontFamily);
  const weights = chosen?.weights ?? [300, 400, 500, 600, 700, 800, 900];
  const sh = st.textShadow;
  return (
    <>
      <label style={label}>Font
        <select style={field} data-testid="ds-font-family" value={st.fontFamily ?? ""} onChange={(e) => set({ fontFamily: e.target.value || undefined })}>
          <option value="">As the theme</option>
          <optgroup label="Your brand">
            <option value="heading">Brand heading font ({fonts.heading})</option>
            <option value="body">Brand body font ({fonts.body})</option>
          </optgroup>
          <optgroup label="On every computer">{FONT_CHOICES.filter((f) => f.kind === "system").map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</optgroup>
          {!canvas && <optgroup label="Web fonts (loaded only when used)">{FONT_CHOICES.filter((f) => f.kind === "web").map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</optgroup>}
          {canvas && logoFonts && <optgroup label="Logo fonts">{FONT_CHOICES.filter((f) => f.kind === "web" && (LOGO_FONT_FAMILIES as readonly string[]).includes(f.label)).map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</optgroup>}
          {st.fontFamily && st.fontFamily !== "heading" && st.fontFamily !== "body" && !chosen && <option value={st.fontFamily}>{st.fontFamily}</option>}
        </select>
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <UnitNumber label="Size" testId="ds-font-size" value={st.fontSize} unit={st.fontSizeUnit} units={canvas ? ["px"] : offer?.sizeUnits ?? ["px", "em", "rem", "vw"]} min={1} max={400} step={st.fontSizeUnit && st.fontSizeUnit !== "px" ? 0.05 : 1}
          onChange={(v, u) => set({ fontSize: v, fontSizeUnit: v === undefined || u === "px" ? undefined : (u as StyleProps["fontSizeUnit"]) })} />
        <label style={label}>Weight
          <select style={field} value={st.fontWeight ? String(st.fontWeight) : ""} onChange={(e) => set({ fontWeight: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">As the theme</option>
            {weights.map((v) => <option key={v} value={v}>{v} {WEIGHT_NAMES[v] ?? ""}</option>)}
          </select>
        </label>
      </div>
      {canvas && <CanvasTypeButtons st={st} set={set} />}
      {!compact && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
            <NumberIn label="Line height" value={st.lineHeight} onChange={(v) => set({ lineHeight: v })} min={0.5} max={4} step={0.05} placeholder="1.5" />
            <NumberIn label="Letter spacing (px)" value={st.letterSpacing} onChange={(v) => set({ letterSpacing: v })} min={-5} max={20} step={0.5} />
            {!canvas && offer?.wordSpacing !== false && <NumberIn label="Word spacing (px)" value={st.wordSpacing} onChange={(v) => set({ wordSpacing: v })} min={-10} max={50} step={0.5} />}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
            <Choice label="Capitals" value={st.textTransform} onChange={(v) => set({ textTransform: v })} choices={[["", "As written"], ["uppercase", "ALL CAPS"], ["lowercase", "lowercase"], ["capitalize", "Title Case"], ["none", "None"]]} />
            <Choice label="Style" value={st.fontStyle} onChange={(v) => set({ fontStyle: v })} choices={[["", "Normal"], ["italic", "Italic"]]} />
            <Choice label="Line" value={st.textDecoration} onChange={(v) => set({ textDecoration: v })} choices={[["", "As the theme"], ["underline", "Underline"], ["line-through", "Strike"], ["none", "None"]]} />
          </div>
          {!canvas && offer?.textShadow !== false && (
            <div style={{ display: "grid", gap: 4 }}>
              <Check label="Text shadow" checked={!!sh} onChange={(v) => set({ textShadow: v ? { x: 0, y: 2, blur: 4, color: "rgba(0,0,0,0.3)" } : undefined })} testId="ds-text-shadow" />
              {sh && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                  <NumberIn label="Across (px)" value={sh.x} onChange={(v) => set({ textShadow: { ...sh, x: v ?? 0 } })} min={-40} max={40} />
                  <NumberIn label="Down (px)" value={sh.y} onChange={(v) => set({ textShadow: { ...sh, y: v ?? 0 } })} min={-40} max={40} />
                  <NumberIn label="Blur (px)" value={sh.blur} onChange={(v) => set({ textShadow: { ...sh, blur: v ?? 0 } })} min={0} max={80} />
                </div>
              )}
              {sh && <ColorPick label="Shadow color" value={sh.color} onChange={(c) => set({ textShadow: { ...sh, color: c ?? "rgba(0,0,0,0.3)" } })} />}
            </div>
          )}
        </>
      )}
    </>
  );
}

/** The aA button's turn: as written, ALL CAPS, lowercase, Title Case, then as written again. */
export function nextCase(t: StyleProps["textTransform"]): StyleProps["textTransform"] {
  return t === "uppercase" ? "lowercase" : t === "lowercase" ? "capitalize" : t === "capitalize" ? undefined : "uppercase";
}

/** The List button's turn: none, bullets, numbers, then none again. */
export function nextList(l: StyleProps["list"]): StyleProps["list"] {
  return l === "bullet" ? "number" : l === "number" ? undefined : "bullet";
}

/**
 * Canvas Studio's type buttons (approved Canvas mockup, Style > Typography:
 * B, I, U, S, aA, List; Canvas parity 16 Nov 2026). Bold, Italic, Underline
 * and Strike switch on and off; aA steps through the capitals; List steps
 * through bullets and numbers. Each is the same setting the selects hold.
 */
export function CanvasTypeButtons({ st, set }: { st: StyleProps; set: (p: Partial<StyleProps>) => void }) {
  const bold = (st.fontWeight ?? 0) >= 700;
  const b = (on: boolean): React.CSSProperties => ({ ...smallBtn, minWidth: 30, padding: "4px 8px", background: on ? "#E0F2FE" : "#fff", borderColor: on ? "#7DD3FC" : "#CBD5E1" });
  const caseName = st.textTransform === "uppercase" ? "ALL CAPS" : st.textTransform === "lowercase" ? "lowercase" : st.textTransform === "capitalize" ? "Title Case" : "As written";
  const listName = st.list === "bullet" ? "Bullets" : st.list === "number" ? "Numbers" : "No list";
  return (
    <div role="group" aria-label="Type" data-testid="ds-type-buttons" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      <button type="button" style={{ ...b(bold), fontWeight: 800 }} aria-pressed={bold} title="Bold" aria-label="Bold" data-testid="ds-type-bold" onClick={() => set({ fontWeight: bold ? undefined : 700 })}>B</button>
      <button type="button" style={{ ...b(st.fontStyle === "italic"), fontStyle: "italic" }} aria-pressed={st.fontStyle === "italic"} title="Italic" aria-label="Italic" data-testid="ds-type-italic" onClick={() => set({ fontStyle: st.fontStyle === "italic" ? undefined : "italic" })}>I</button>
      <button type="button" style={{ ...b(st.textDecoration === "underline"), textDecoration: "underline" }} aria-pressed={st.textDecoration === "underline"} title="Underline" aria-label="Underline" data-testid="ds-type-underline" onClick={() => set({ textDecoration: st.textDecoration === "underline" ? undefined : "underline" })}>U</button>
      <button type="button" style={{ ...b(st.textDecoration === "line-through"), textDecoration: "line-through" }} aria-pressed={st.textDecoration === "line-through"} title="Strike" aria-label="Strike" data-testid="ds-type-strike" onClick={() => set({ textDecoration: st.textDecoration === "line-through" ? undefined : "line-through" })}>S</button>
      <button type="button" style={b(!!st.textTransform && st.textTransform !== "none")} title={`Capitals: ${caseName} (click for the next)`} aria-label={`Capitals: ${caseName}`} data-testid="ds-type-case" onClick={() => set({ textTransform: nextCase(st.textTransform) })}>aA</button>
      <button type="button" style={b(!!st.list)} title={`List: ${listName} (click for the next)`} aria-label={`List: ${listName}`} data-testid="ds-type-list" onClick={() => set({ list: nextList(st.list) })}>List</button>
    </div>
  );
}

/**
 * WHICH STYLE CONTROLS A STUDIO OFFERS (18 Nov 2026).
 *
 * Brandon in Document Studio: "I'm in style on that widget and I'm trying to
 * edit like background type and everything and none of that changes
 * anything." A document is stored as a proposal (design/styleMap.ts) and
 * printed by oliver-api's PDF painter, and both say only part of what a web
 * page can: hover, glows, radial and three-color gradients, a custom or preset
 * shadow, opacity and filters, word spacing, text shadow and text gradient,
 * width and max width, transform, position, sticky, entrance and ambient
 * effects, per-screen Hide on and font sizes in em / rem / vw. In Documents
 * those are not offered; everything that IS offered changes the canvas, the
 * customer's page and the PDF (test/document-studio-style-reaches-every-surface.test.mjs).
 */
export interface StyleOffer {
  hover: boolean; wordSpacing: boolean; textShadow: boolean; textGradient: boolean;
  glows: boolean; radial: boolean; gradientVia: boolean; boxShadow: boolean; shadowPreset: boolean;
  effects: boolean; width: boolean; transform: boolean; position: boolean; sticky: boolean;
  motion: boolean; hideOn: boolean; boxAlign: boolean; sizeUnits: string[];
}

export function styleOffer(mode: string): StyleOffer {
  const doc = mode === "document";
  return {
    hover: !doc, wordSpacing: !doc, textShadow: !doc, textGradient: !doc, glows: !doc, radial: !doc,
    gradientVia: !doc, boxShadow: !doc, shadowPreset: !doc, effects: !doc, width: !doc, transform: !doc,
    position: !doc, sticky: !doc, motion: !doc, hideOn: !doc, boxAlign: !doc,
    sizeUnits: doc ? ["px"] : ["px", "em", "rem", "vw"],
  };
}

/** Small to Extra large, as pixel sizes (a Heading in Document Studio). */
export const SIZE_PRESETS: ReadonlyArray<readonly [string, number]> = [["Small", 16], ["Medium", 20], ["Large", 26], ["Extra large", 34]];

/**
 * A SIZE AS A NUMBER, WITH THE PRESETS BESIDE IT (18 Nov 2026).
 *
 * Brandon: "the heading widget I can't edit the font size I can only pick
 * small through extra large." The presets were a separate setting a saved
 * proposal did not even keep. Now a preset fills the number, the number is
 * any size in px, and both are the Style tab's Typography Size: one value,
 * on the canvas, the customer's page and the PDF.
 */
export function SizeWithPresets({ value, onChange }: { value: number | undefined; onChange: (v: number | undefined) => void }) {
  return (
    <div style={{ display: "grid", gap: 4 }} data-testid="ds-size-presets">
      <NumberIn label="Size (px)" value={value} min={6} max={200} placeholder="As the level" onChange={onChange} />
      <div role="group" aria-label="Size presets" style={{ display: "flex", gap: 4 }}>
        {SIZE_PRESETS.map(([name, px]) => (
          <button key={name} type="button" aria-pressed={value === px} title={`${name}: ${px} px`} data-size-preset={px}
            style={{ ...smallBtn, flex: 1, padding: "4px 2px", background: value === px ? "#E0F2FE" : "#fff" }}
            onClick={() => onChange(value === px ? undefined : px)}>{name === "Extra large" ? "XL" : name[0]}</button>
        ))}
      </div>
    </div>
  );
}

/** Style > Box shadow, your own (wins over the preset): across, down, blur, spread, color, inside. */
export function ShadowFields({ st, set }: { st: StyleProps; set: (p: Partial<StyleProps>) => void }) {
  const b = st.boxShadow;
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <Check label="My own shadow" checked={!!b} testId="ds-box-shadow" onChange={(v) => set({ boxShadow: v ? { x: 0, y: 6, blur: 18, spread: 0, color: "rgba(0,0,0,0.18)" } : undefined })} />
      {b && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4 }}>
            <NumberIn label="Across" value={b.x} min={-80} max={80} onChange={(v) => set({ boxShadow: { ...b, x: v ?? 0 } })} />
            <NumberIn label="Down" value={b.y} min={-80} max={80} onChange={(v) => set({ boxShadow: { ...b, y: v ?? 0 } })} />
            <NumberIn label="Blur" value={b.blur} min={0} max={160} onChange={(v) => set({ boxShadow: { ...b, blur: v ?? 0 } })} />
            <NumberIn label="Spread" value={b.spread} min={-80} max={80} onChange={(v) => set({ boxShadow: { ...b, spread: v ?? 0 } })} />
          </div>
          <ColorPick label="Shadow color" value={b.color} onChange={(c) => set({ boxShadow: { ...b, color: c ?? "rgba(0,0,0,0.18)" } })} />
          <Check label="Inside the box" checked={!!b.inset} onChange={(v) => set({ boxShadow: { ...b, inset: v || undefined } })} />
        </>
      )}
    </div>
  );
}

/**
 * Background type: one color or a gradient (linear or radial, with an optional middle color), and
 * Glows laid over it (G7, 12 Nov 2026: Elementor's Gradient type Linear / Radial and its position,
 * plus layered radial glows as on the approved getida.ai mockup's dark bands). Radial since the
 * 11 Nov 2026 port too: Background type's "Radial gradient" and Gradient type's "Radial" are the
 * same switch (both write kind and type), so either one shows the other set.
 */
export function BackgroundFields({ st, set, label: l = "Background", glows = true, radialOk = true, viaOk = true }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; label?: string; glows?: boolean; /** Radial gradient offered (not in Documents: styleOffer). */ radialOk?: boolean; /** A middle color offered. */ viaOk?: boolean }) {
  const g = st.gradient;
  const radial = !!g && (g.kind === "radial" || g.type === "radial");
  const kind = !g ? undefined : radial ? "radial" : "gradient";
  const setG = (p: Partial<NonNullable<StyleProps["gradient"]>>) => {
    const next = { ...g!, ...p } as NonNullable<StyleProps["gradient"]> & Record<string, unknown>;
    for (const k of Object.keys(p)) if (next[k] === undefined) delete next[k];
    set({ gradient: next });
  };
  /** Radial on or off, from either control: kind (11 Nov port) and type (G7) move together. */
  const setRadial = (on: boolean) => setG(on ? { kind: "radial", type: "radial" } : { kind: undefined, type: undefined, at: undefined });
  const list = st.glows ?? [];
  const setGlow = (i: number, p: Partial<Glow> | null) => {
    const next = p === null ? list.filter((_, j) => j !== i) : list.map((x, j) => (j === i ? { ...x, ...p } : x));
    set({ glows: next.length ? next : undefined });
  };
  return (
    <>
      <Segments label={`${l} type`} value={kind} onChange={(v) => {
        if (!v) return set({ gradient: undefined });
        if (g) return setRadial(v === "radial");
        set({ gradient: { from: st.background ?? "@action", to: "@brand-accent", angle: 135, ...(v === "radial" ? { kind: "radial" as const, type: "radial" as const } : {}) } });
      }} choices={radialOk ? [["", "Color"], ["gradient", "Gradient"], ["radial", "Radial gradient"]] : [["", "Color"], ["gradient", "Gradient"]]} />
      {!g && <ColorPick label={l} value={st.background} onChange={(v) => set({ background: v })} />}
      {g && (
        <>
          {radialOk && <Segments label="Gradient type" testId="ds-gradient-type" value={radial ? "radial" : undefined} onChange={(v) => setRadial(v === "radial")} choices={[["", "Linear"], ["radial", "Radial"]]} />}
          <ColorPick label={radial ? "Gradient: color in the middle" : "Gradient: first color"} value={g.from} onChange={(v) => setG({ from: v ?? "@action" })} />
          {viaOk && <ColorPick label="Gradient: color between (optional)" value={g.via} onChange={(v) => setG({ via: v })} />}
          <ColorPick label={radial ? "Gradient: color at the edge" : "Gradient: second color"} value={g.to} onChange={(v) => setG({ to: v ?? "@brand-accent" })} />
          {!radial && <NumberIn label="Angle (degrees)" value={g.angle} min={0} max={360} onChange={(v) => setG({ angle: v })} />}
          {radial && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              <NumberIn label="Center across (%)" value={g.at?.x} min={0} max={100} placeholder="50" onChange={(v) => setG({ type: "radial", at: { x: v ?? 50, y: g.at?.y ?? 50 } })} />
              <NumberIn label="Center down (%)" value={g.at?.y} min={0} max={100} placeholder="50" onChange={(v) => setG({ type: "radial", at: { x: g.at?.x ?? 50, y: v ?? 50 } })} />
            </div>
          )}
        </>
      )}
      {glows && (
        <div data-testid="ds-glows" style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 12, color: "#475569" }}>Glows: soft round light laid over the {g ? "gradient" : "color"}, the first one on top.</span>
          {list.map((x, i) => (
            <div key={i} data-testid="ds-glow" style={{ display: "grid", gap: 4, padding: 6, border: "1px solid #E2E8F0", borderRadius: 6 }}>
              <ColorPick label={`Glow ${i + 1}: color`} value={x.color} onChange={(v) => setGlow(i, { color: v ?? "@action" })} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
                <NumberIn label="Center across (%)" value={x.x} min={0} max={100} onChange={(v) => setGlow(i, { x: v ?? 50 })} />
                <NumberIn label="Center down (%)" value={x.y} min={0} max={100} onChange={(v) => setGlow(i, { y: v ?? 50 })} />
                <NumberIn label="Width (px)" value={x.width} min={20} max={4000} onChange={(v) => setGlow(i, { width: v ?? 600 })} />
                <NumberIn label="Height (px)" value={x.height} min={20} max={4000} placeholder={String(x.width)} onChange={(v) => setGlow(i, { height: v })} />
                <NumberIn label="Fades out by (%)" value={x.fade} min={0} max={100} placeholder="60" onChange={(v) => setGlow(i, { fade: v })} />
                <NumberIn label="Strength (%)" value={x.strength} min={0} max={100} placeholder="100" onChange={(v) => setGlow(i, { strength: v })} />
              </div>
              <button type="button" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => setGlow(i, null)}>Remove glow</button>
            </div>
          ))}
          {list.length < 4 && <button type="button" data-testid="ds-glow-add" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => set({ glows: [...list, { color: "@action", x: 80, y: 20, width: 900, height: 460, fade: 62, strength: 35 }] })}>+ Add a glow</button>}
        </div>
      )}
    </>
  );
}

/** Style > Colors > Text gradient (11 Nov 2026 port): the words painted with two colors, linear or radial. */
export function TextGradientFields({ st, set }: { st: StyleProps; set: (p: Partial<StyleProps>) => void }) {
  const g = st.textGradient;
  const kind = !g ? undefined : g.kind === "radial" ? "radial" : "linear";
  return (
    <div style={{ display: "grid", gap: 6 }} data-testid="ds-text-gradient">
      <Segments label="Text fill" value={kind} onChange={(v) => set({ textGradient: v ? { from: g?.from ?? st.color ?? "@action", to: g?.to ?? "@brand-accent", angle: g?.angle ?? 90, ...(v === "radial" ? { kind: "radial" as const } : {}) } : undefined })} choices={[["", "Color"], ["linear", "Gradient"], ["radial", "Radial gradient"]]} />
      {g && (
        <>
          <ColorPick label="Text gradient: first color" value={g.from} onChange={(v) => set({ textGradient: { ...g, from: v ?? "@action" } })} />
          <ColorPick label="Text gradient: second color" value={g.to} onChange={(v) => set({ textGradient: { ...g, to: v ?? "@brand-accent" } })} />
          {g.kind !== "radial" && <NumberIn label="Angle (degrees)" value={g.angle} min={0} max={360} onChange={(v) => set({ textGradient: { ...g, angle: v } })} />}
        </>
      )}
    </div>
  );
}

/** Opacity and CSS filters (Image, Video, Map and every box). */
export function EffectsFields({ st, set, filters }: { st: StyleProps; set: (p: Partial<StyleProps>) => void; filters: boolean }) {
  const f = st.filter ?? {};
  const setF = (k: keyof NonNullable<StyleProps["filter"]>, v: number | undefined) => {
    const next = { ...f, [k]: v } as Record<string, number | undefined>;
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    set({ filter: Object.keys(next).length ? next : undefined });
  };
  return (
    <>
      <label style={label}>Opacity: {Math.round((st.opacity ?? 1) * 100)}%
        <input type="range" min={0} max={100} data-testid="ds-opacity" value={Math.round((st.opacity ?? 1) * 100)} onChange={(e) => set({ opacity: Number(e.target.value) >= 100 ? undefined : Number(e.target.value) / 100 })} />
      </label>
      {filters && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <NumberIn label="Blur (px)" value={f.blur} min={0} max={40} onChange={(v) => setF("blur", v)} />
          <NumberIn label="Brightness (%)" value={f.brightness} min={0} max={300} placeholder="100" onChange={(v) => setF("brightness", v)} />
          <NumberIn label="Contrast (%)" value={f.contrast} min={0} max={300} placeholder="100" onChange={(v) => setF("contrast", v)} />
          <NumberIn label="Saturation (%)" value={f.saturate} min={0} max={300} placeholder="100" onChange={(v) => setF("saturate", v)} />
          <NumberIn label="Hue (degrees)" value={f.hue} min={-180} max={180} onChange={(v) => setF("hue", v)} />
          <NumberIn label="Black and white (%)" value={f.grayscale} min={0} max={100} onChange={(v) => setF("grayscale", v)} />
        </div>
      )}
    </>
  );
}

/** Transform: rotate, scale, move (the Hover tab uses it for its own state too). */
export function TransformFields({ st, set }: { st: StyleProps; set: (p: Partial<StyleProps>) => void }) {
  const t = st.transform ?? {};
  const setT = (k: keyof NonNullable<StyleProps["transform"]>, v: number | undefined) => {
    const next = { ...t, [k]: v } as Record<string, number | undefined>;
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    set({ transform: Object.keys(next).length ? next : undefined });
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
      <NumberIn label="Rotate (degrees)" value={t.rotate} min={-360} max={360} onChange={(v) => setT("rotate", v)} />
      <NumberIn label="Scale (1 = as it is)" value={t.scale} min={0.1} max={4} step={0.05} onChange={(v) => setT("scale", v)} />
      <NumberIn label="Move across (px)" value={t.x} min={-400} max={400} onChange={(v) => setT("x", v)} />
      <NumberIn label="Move down (px)" value={t.y} min={-400} max={400} onChange={(v) => setT("y", v)} />
    </div>
  );
}

/** Normal | Hover, at the top of the Style tab (parity spec item 9). */
export function StateTabs({ value, onChange }: { value: "normal" | "hover"; onChange: (v: "normal" | "hover") => void }) {
  return (
    <div role="tablist" aria-label="State" data-testid="ds-style-state" style={{ display: "flex", background: "#F1F5F9", borderRadius: 999, padding: 3, margin: "6px 0" }}>
      {(["normal", "hover"] as const).map((s) => (
        <button key={s} type="button" role="tab" aria-selected={value === s} data-testid={`ds-state-${s}`} onClick={() => onChange(s)}
          style={{ flex: 1, border: 0, borderRadius: 999, padding: "5px 0", fontSize: 12, fontWeight: 700, cursor: "pointer", background: value === s ? "#fff" : "transparent", color: value === s ? "#0F1F2A" : "#64748B", boxShadow: value === s ? "0 1px 3px rgba(0,0,0,.15)" : "none" }}>
          {s === "normal" ? "Normal" : "Hover"}
        </button>
      ))}
    </div>
  );
}

/** The Hover tab's own extras: an animation and how long the change takes. */
export function HoverExtras({ style, onChange }: { style: StyleSet | undefined; onChange: (p: { transition?: number; hoverAnimation?: StyleSet["hoverAnimation"] }) => void }) {
  return (
    <>
      <Choice label="Hover animation" value={style?.hoverAnimation} onChange={(v) => onChange({ hoverAnimation: v })}
        choices={[["", "None"], ["grow", "Grow"], ["shrink", "Shrink"], ["pulse", "Pulse"], ["push", "Push"], ["bob", "Bob"], ["hang", "Hang"], ["skew", "Skew"], ["rotate", "Rotate"], ["float", "Float"]]} />
      <NumberIn label="Change takes (ms)" value={style?.transition} min={0} max={3000} step={50} placeholder="300" onChange={(v) => onChange({ transition: v })} />
      <span style={{ fontSize: 11, color: "#64748B" }}>Shows when a mouse is over it. Phones and tablets without a mouse keep the normal look; people who turned off motion see no animation.</span>
    </>
  );
}

/**
 * Style > Hover > Spinning gradient border (15 Nov 2026, getida.ai's product cards): on or off, its own color
 * (empty: its shadow or border color) and up to three more (empty: your brand colors).
 */
export function HoverSpinFields({ style, onChange }: { style: StyleSet | undefined; onChange: (v: StyleSet["hoverSpin"] | null) => void }) {
  const hs = style?.hoverSpin;
  const colors = hs?.colors ?? [];
  const put = (i: number, v: string | undefined) => { const next = [0, 1, 2].map((n) => (n === i ? v ?? "" : colors[n] ?? "")); onChange({ ...hs, colors: next }); };
  return (
    <>
      <Check label="A border of its color and your brand colors runs around it while the pointer is over it" checked={!!hs} testId="ds-hover-spin-on" onChange={(v) => onChange(v ? {} : null)} />
      {hs && (
        <>
          <ColorPick label="Its own color (empty: its shadow color, else its border color)" value={hs.color} onChange={(v) => onChange({ ...hs, color: v })} />
          {[0, 1, 2].map((i) => <ColorPick key={i} label={`Color ${i + 2}${i === 0 ? " (empty: your brand colors)" : " (optional)"}`} value={colors[i] || undefined} onChange={(v) => put(i, v)} />)}
          <span style={{ fontSize: 11, color: "#64748B" }}>Its shadow takes its color too. Shows only with a mouse; people who turned off motion see the border still.</span>
        </>
      )}
    </>
  );
}

const PROP_NAMES: Partial<Record<keyof StyleProps, string>> = {
  color: "Text color", background: "Background", fontFamily: "Font", fontSize: "Size", fontWeight: "Weight", lineHeight: "Line height",
  letterSpacing: "Letter spacing", textTransform: "Capitals", align: "Alignment", padding: "Padding", margin: "Margin", radius: "Rounded corners",
  border: "Border", shadow: "Shadow", maxWidth: "Max width", minHeight: "Min height", gap: "Gap", hidden: "Hidden", width: "Width",
  widthMode: "Width", alignSelf: "Align self", opacity: "Opacity", filter: "Filters", gradient: "Gradient", textGradient: "Text gradient", glows: "Glows", boxShadow: "Shadow",
  wordSpacing: "Word spacing", textShadow: "Text shadow", fontStyle: "Style", textDecoration: "Line", transform: "Transform",
};

/**
 * What this element changes on tablets and phones (parity spec item 13):
 * every override named, with Reset (back to the All screens value).
 */
export function DeviceOverrides({ style, device, onReset }: { style: StyleSet | undefined; device: "base" | "tablet" | "phone"; onReset: (dev: "tablet" | "phone", key: keyof StyleProps) => void }) {
  const rows = (["tablet", "phone"] as const).flatMap((d) => Object.keys(style?.[d] ?? {}).map((k) => ({ d, k: k as keyof StyleProps })));
  if (!rows.length) return null;
  return (
    <div data-testid="ds-device-overrides" style={{ fontSize: 11, color: "#475569", background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 6, padding: "6px 8px", display: "grid", gap: 3 }}>
      <strong style={{ color: "#9A3412" }}>Changed for smaller screens</strong>
      {rows.map(({ d, k }) => (
        <span key={`${d}-${k}`} style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: device === d ? 700 : 400 }}>
          <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: d === "tablet" ? "#F59E0B" : "#EA580C" }} />
          <span style={{ flex: 1 }}>{d === "tablet" ? "Tablet" : "Phone"}: {PROP_NAMES[k] ?? k}</span>
          <button type="button" style={{ ...smallBtn, padding: "1px 6px", fontSize: 11 }} title="Use the All screens value again" onClick={() => onReset(d, k)}>Reset</button>
        </span>
      ))}
    </div>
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

/**
 * One part of a compound widget (Image box title, Testimonial quote, Tabs
 * selected title), styled on its own with the controls that part's Style
 * section has (parity spec item 20): words get color and full typography;
 * a picture its size, border, corners, opacity and filters; an icon its
 * color, size and turn; a box its colors, typography, padding, border,
 * corners and shadow.
 */
export function PartFields({ kind, st, set, fonts }: { kind: PartKind; st: StyleProps; set: (p: Partial<StyleProps>) => void; fonts: { heading: string; body: string } }) {
  const below = <NumberIn label="Space below (px)" value={typeof st.margin?.bottom === "number" ? st.margin.bottom : undefined} onChange={(v) => set({ margin: { ...st.margin, bottom: v } })} />;
  if (kind === "icon") {
    return (
      <>
        <ColorPick label="Color" value={st.color} onChange={(v) => set({ color: v })} />
        <NumberIn label="Size (px)" value={st.width} min={8} max={400} onChange={(v) => set({ width: v, height: v })} />
        <NumberIn label="Turn (degrees)" value={st.transform?.rotate} min={-360} max={360} onChange={(v) => set({ transform: v === undefined && !st.transform?.scale ? undefined : { ...st.transform, rotate: v } })} />
        {below}
      </>
    );
  }
  if (kind === "picture") {
    return (
      <>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <NumberIn label="Width (px)" value={st.width} min={8} max={2000} onChange={(v) => set({ width: v })} />
          <NumberIn label="Height (px)" value={st.height} min={8} max={2000} onChange={(v) => set({ height: v })} />
        </div>
        <BorderFields st={st} set={set} shadow={false} />
        <EffectsFields st={st} set={set} filters />
        {below}
      </>
    );
  }
  if (kind === "box") {
    return (
      <>
        <ColorPick label="Color" value={st.color} onChange={(v) => set({ color: v })} />
        <BackgroundFields st={st} set={set} />
        <Typography st={st} set={set} fonts={fonts} compact />
        <SidesIn label="Padding" value={st.padding} onChange={(v) => set({ padding: v })} />
        <BorderFields st={st} set={set} />
        {below}
      </>
    );
  }
  return (
    <>
      <ColorPick label="Color" value={st.color} onChange={(v) => set({ color: v })} />
      <Typography st={st} set={set} fonts={fonts} />
      <Alignment value={st.align} onChange={(v) => set({ align: v })} />
      {below}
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
