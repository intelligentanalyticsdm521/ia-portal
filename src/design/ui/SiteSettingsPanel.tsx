/**
 * design/ui/SiteSettingsPanel.tsx — Site settings (parity spec item 24): one
 * place for the website's own colors, fonts, buttons, layout and form fields.
 * Every page follows; a widget's own Style tab still wins.
 */
import { FONT_CHOICES } from "../fonts";
import { GLOBAL_COLOR_TOKENS, type SiteSettings } from "../siteSettings";
import { ColorPick, Group, NumberIn, h4 } from "./StyleControls";
import { field, label, smallBtn } from "./SlotEditors";

/** One section of the settings changed (empty values removed, so nothing stays behind). */
export function patchSettings(s: SiteSettings | undefined, key: keyof SiteSettings, patch: Record<string, unknown> | SiteSettings["colors"]): SiteSettings | undefined {
  const next: Record<string, unknown> = { ...(s ?? {}) };
  if (Array.isArray(patch)) { if (patch.length) next[key] = patch; else delete next[key]; }
  else {
    const cur: Record<string, unknown> = { ...((s?.[key] as Record<string, unknown> | undefined) ?? {}), ...patch };
    for (const k of Object.keys(cur)) if (cur[k] === undefined || cur[k] === "") delete cur[k];
    if (Object.keys(cur).length) next[key] = cur; else delete next[key];
  }
  return Object.keys(next).length ? (next as SiteSettings) : undefined;
}

export function SiteSettingsPanel({ settings, onChange, onClose }: { settings: SiteSettings | undefined; onChange: (s: SiteSettings | undefined) => void; onClose: () => void }) {
  const s = settings ?? {};
  const colors = s.colors ?? [];
  const t = s.typography ?? {};
  const b = s.buttons ?? {};
  const l = s.layout ?? {};
  const f = s.forms ?? {};
  const set = (key: keyof SiteSettings, patch: Record<string, unknown>) => onChange(patchSettings(settings, key, patch));
  const fontSelect = (lbl: string, value: string | undefined, put: (v: string | undefined) => void) => (
    <label style={label}>{lbl}
      <select style={field} value={value ?? ""} onChange={(e) => put(e.target.value || undefined)}>
        <option value="">As the Brand kit</option>
        <optgroup label="On every computer">{FONT_CHOICES.filter((x) => x.kind === "system").map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</optgroup>
        <optgroup label="Web fonts (loaded only when used)">{FONT_CHOICES.filter((x) => x.kind === "web").map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</optgroup>
      </select>
    </label>
  );
  const free = GLOBAL_COLOR_TOKENS.find((tok) => !colors.some((c) => c.token === tok));
  return (
    <div data-testid="ds-site-settings" style={{ display: "grid", gap: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
        <h4 style={{ ...h4, flex: 1, margin: 0 }}>Site settings</h4>
        <button type="button" style={smallBtn} onClick={onClose}>Back to this page</button>
      </div>
      <span style={{ fontSize: 12, color: "#475569" }}>Every page of your website follows these. A widget's own Style tab still wins.</span>
      <Group title="Colors" testId="ds-site-colors">
        <span style={{ fontSize: 12, color: "#475569" }}>Your site's own colors, by name. They show in every color box; change one here and every place that uses it follows.</span>
        {colors.map((c, i) => (
          <div key={c.token} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, alignItems: "end" }}>
            <label style={label}>Name
              <input style={field} value={c.name} onChange={(e) => onChange(patchSettings(settings, "colors", colors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x))))} />
            </label>
            <button type="button" style={{ ...smallBtn, color: "#B91C1C" }} aria-label={`Remove ${c.name}`} onClick={() => onChange(patchSettings(settings, "colors", colors.filter((_, j) => j !== i)))}>Remove</button>
            <div style={{ gridColumn: "1 / -1" }}>
              <ColorPick label="Color" value={c.value} onChange={(v) => onChange(patchSettings(settings, "colors", colors.map((x, j) => (j === i ? { ...x, value: v && !v.startsWith("@") ? v : x.value } : x))))} />
            </div>
          </div>
        ))}
        {free && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-site-add-color" onClick={() => onChange(patchSettings(settings, "colors", [...colors, { token: free, name: `Color ${colors.length + 1}`, value: "#1F6FEB" }]))}>+ Add a color</button>}
      </Group>
      <Group title="Typography" testId="ds-site-typography">
        {fontSelect("Heading font", t.heading, (v) => set("typography", { heading: v }))}
        {fontSelect("Body font", t.body, (v) => set("typography", { body: v }))}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <NumberIn label="Body text size (px)" value={t.baseSize} min={12} max={24} placeholder="16" onChange={(v) => set("typography", { baseSize: v })} />
          <NumberIn label="Heading weight (100-900)" value={t.headingWeight} min={100} max={900} step={100} onChange={(v) => set("typography", { headingWeight: v })} />
        </div>
      </Group>
      <Group title="Buttons" testId="ds-site-buttons">
        <span style={{ fontSize: 12, color: "#475569" }}>Every button on the site, the Form's and the Price table's too.</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <NumberIn label="Rounded corners (px)" value={b.radius} min={0} max={200} onChange={(v) => set("buttons", { radius: v })} />
          <NumberIn label="Weight (100-900)" value={b.weight} min={100} max={900} step={100} onChange={(v) => set("buttons", { weight: v })} />
          <NumberIn label="Padding up and down (px)" value={b.padY} min={0} max={60} onChange={(v) => set("buttons", { padY: v })} />
          <NumberIn label="Padding left and right (px)" value={b.padX} min={0} max={120} onChange={(v) => set("buttons", { padX: v })} />
        </div>
        <label style={label}>Capitals
          <select style={field} value={b.caps === true ? "caps" : b.caps === false ? "none" : ""} onChange={(e) => set("buttons", { caps: e.target.value === "caps" ? true : e.target.value === "none" ? false : undefined })}>
            <option value="">As the theme</option><option value="caps">ALL CAPS</option><option value="none">As written</option>
          </select>
        </label>
        <ColorPick label="Background" value={b.background} onChange={(v) => set("buttons", { background: v })} />
        <ColorPick label="Text color" value={b.color} onChange={(v) => set("buttons", { color: v })} />
        <ColorPick label="Background (pointer over it)" value={b.hoverBackground} onChange={(v) => set("buttons", { hoverBackground: v })} />
      </Group>
      <Group title="Layout" open={false} testId="ds-site-layout">
        <NumberIn label="Content width (px), for boxed sections" value={l.contentWidth} min={600} max={2400} placeholder="1200" onChange={(v) => set("layout", { contentWidth: v })} />
        <NumberIn label="Space between columns (px)" value={l.columnGap} min={0} max={200} placeholder="32" onChange={(v) => set("layout", { columnGap: v })} />
        <span style={{ fontSize: 11, color: "#64748B" }}>A page's own content width (This page, Style) wins over this one.</span>
      </Group>
      <Group title="Form fields" open={false} testId="ds-site-forms">
        <NumberIn label="Rounded corners (px)" value={f.radius} min={0} max={40} onChange={(v) => set("forms", { radius: v })} />
        <ColorPick label="Border color" value={f.border} onChange={(v) => set("forms", { border: v })} />
        <ColorPick label="Background" value={f.background} onChange={(v) => set("forms", { background: v })} />
      </Group>
      {settings && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-site-clear" onClick={() => onChange(undefined)}>Clear every site setting (Undo brings them back)</button>}
    </div>
  );
}
