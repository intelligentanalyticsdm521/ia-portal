/**
 * design/ui/SiteSettingsPanel.tsx — Site settings (parity spec item 24): one
 * place for the website's own colors, fonts, buttons, layout and form fields.
 * Every page follows; a widget's own Style tab still wins.
 */
import { useState } from "react";
import { FONT_CHOICES, fontChoice } from "../fonts";
import type { SiteIcon } from "../siteIcon";
import { drawSiteIcon } from "./siteIconDraw";
import { DAY_CHOICES, GLOBAL_COLOR_TOKENS, SITE_BRAND_COLORS, type SiteBrand, type SiteSearch, type SiteSearchBusiness, type SiteSearchHours, type SiteSettings } from "../siteSettings";
import type { BrandKit } from "../../lib/brandKit";
import { ColorPick, Group, NumberIn, h4 } from "./StyleControls";
import { field, label, smallBtn, type PickImage } from "./SlotEditors";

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

/**
 * Site settings > Brand kit for this site (G2, 12 Nov 2026): off = the business's Brand kit (its
 * colors shown); on = this website's own colors, fonts and logo, starting from the business's.
 */
export function SiteBrandFields({ brand, kit, onChange, pickImage }: { brand: SiteBrand | undefined; kit?: BrandKit; onChange: (b: SiteBrand | undefined) => void; pickImage?: PickImage }) {
  const on = !!brand;
  const logoSrc = typeof brand?.logo === "string" ? brand.logo : brand?.logo?.src ?? "";
  const put = (p: Partial<SiteBrand>) => {
    const next: Record<string, unknown> = { ...(brand ?? {}), ...p };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "") delete next[k];
    onChange(next as SiteBrand);
  };
  const fontSel = (lbl: string, k: "heading" | "body") => (
    <label style={label}>{lbl}
      <select style={field} value={brand?.[k] ?? ""} onChange={(e) => put({ [k]: e.target.value || undefined })}>
        <option value="">{kit ? `As the business's Brand kit (${kit.fonts[k]})` : "As the business's Brand kit"}</option>
        <optgroup label="On every computer">{FONT_CHOICES.filter((x) => x.kind === "system").map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</optgroup>
        <optgroup label="Web fonts (loaded only when used)">{FONT_CHOICES.filter((x) => x.kind === "web").map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</optgroup>
        {brand?.[k] && !fontChoice(brand[k]) && <option value={brand[k]}>{brand[k]}</option>}
      </select>
    </label>
  );
  return (
    <Group title="Brand kit for this site" testId="ds-site-brand">
      <span style={{ fontSize: 12, color: "#475569" }}>
        {on ? "This website uses its own brand: your brand colors, fonts and logo follow these on every page of this website only. Your business's Brand kit and your other websites do not change."
          : "This website uses your business's Brand kit. A website for a second brand can have its own colors, fonts and logo."}
      </span>
      <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
        <input type="checkbox" data-testid="ds-site-brand-on" checked={on}
          onChange={(e) => onChange(e.target.checked ? { primary: kit?.colours.primary, secondary: kit?.colours.secondary, accent: kit?.colours.accent, text: kit?.colours.text, background: kit?.colours.background } : undefined)} />
        This website has its own brand kit
      </label>
      {!on && kit && (
        <div aria-label="Your business's Brand kit colors" style={{ display: "flex", gap: 4 }}>
          {SITE_BRAND_COLORS.map((c) => <span key={c.key} title={`${c.label}: ${kit.colours[c.key]}`} style={{ width: 22, height: 22, borderRadius: 5, border: "1px solid #CBD5E1", background: kit.colours[c.key] }} />)}
        </div>
      )}
      {on && (
        <>
          {SITE_BRAND_COLORS.map((c) => (
            <ColorPick key={c.key} label={c.label} value={brand?.[c.key]} onChange={(v) => put({ [c.key]: v && !v.startsWith("@") ? v : undefined })} />
          ))}
          {fontSel("Heading font", "heading")}
          {fontSel("Body font", "body")}
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, color: "#475569", flex: "1 1 100%" }}>Logo (the Site logo widget and the phone menu show it)</span>
            {logoSrc && <img src={logoSrc} alt="This website's logo" style={{ height: 32, maxWidth: 120, objectFit: "contain", background: "#F1F5F9", borderRadius: 4 }} />}
            {pickImage && <button type="button" style={smallBtn} data-testid="ds-site-brand-logo" onClick={async () => { const img = await pickImage(logoSrc ? { src: logoSrc, alt: "" } : null); if (img?.src) put({ logo: { src: img.src, alt: img.alt ?? "", ...(img.assetId ? { assetId: img.assetId } : {}) } }); }}>{logoSrc ? "Change logo" : "Choose logo"}</button>}
            {brand?.logo && <button type="button" style={smallBtn} onClick={() => put({ logo: undefined })}>Use the business's logo</button>}
          </div>
        </>
      )}
    </Group>
  );
}

const hoursLabel = (days: string[]) => DAY_CHOICES.find((c) => c.days.length === days.length && c.days.every((d, i) => d === days[i]))?.label ?? "";

/**
 * Site settings > Business details for search (studio build B3) and About this business, for AI tools (B1),
 * MOCKUP_IA_SEO_PAGE_2026-11-15 approved 15 Nov 2026. What the home page tells search engines about the business,
 * and the words at the top of the website's llms.txt. Empty = nothing extra.
 */
export function SiteSearchFields({ search, siteLinks = [], onChange }: { search: SiteSearch | undefined; siteLinks?: string[]; onChange: (s: SiteSearch | undefined) => void }) {
  const biz = search?.business ?? {};
  const hours = biz.hours ?? [];
  const put = (patch: Partial<SiteSearch>) => {
    const next: Record<string, unknown> = { ...(search ?? {}), ...patch };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "") delete next[k];
    onChange(Object.keys(next).length ? (next as SiteSearch) : undefined);
  };
  const putBiz = (patch: Partial<SiteSearchBusiness>) => {
    // The first detail typed brings the website's own social links with it (only links the business gave).
    const start: SiteSearchBusiness = search?.business ? {} : siteLinks.length ? { sameAs: siteLinks } : {};
    const next: Record<string, unknown> = { ...start, ...biz, ...patch };
    for (const k of Object.keys(next)) {
      const v = next[k];
      if (v === undefined || v === "" || v === false || (Array.isArray(v) && !v.length)) delete next[k];
    }
    put({ business: Object.keys(next).length ? (next as SiteSearchBusiness) : undefined });
  };
  const setRow = (i: number, patch: Partial<SiteSearchHours>) => putBiz({ hours: hours.map((h, j) => (j === i ? { ...h, ...patch } : h)) });
  const links = (biz.sameAs ?? []).join("\n");
  const newLinks = siteLinks.filter((l) => !(biz.sameAs ?? []).includes(l));
  return (
    <>
      <Group title="Business details for search" testId="ds-site-search-business">
        <span style={{ fontSize: 12, color: "#475569" }}>Search engines and AI tools read these on your home page. Only what you fill in is used. Your street address is never sent. Your phone and email are sent only when a page of your website shows them.</span>
        <label style={label}>Phone
          <input style={field} data-testid="ds-search-phone" value={biz.phone ?? ""} placeholder="515-200-2100" onChange={(e) => putBiz({ phone: e.target.value })} />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <label style={label}>City
            <input style={field} data-testid="ds-search-city" value={biz.city ?? ""} onChange={(e) => putBiz({ city: e.target.value })} />
          </label>
          <label style={label}>State
            <input style={field} data-testid="ds-search-state" value={biz.state ?? ""} onChange={(e) => putBiz({ state: e.target.value })} />
          </label>
        </div>
        <label style={label}>Area served
          <input style={field} data-testid="ds-search-area" value={biz.areaServed ?? ""} placeholder="As your business profile" onChange={(e) => putBiz({ areaServed: e.target.value })} />
        </label>
        <div style={label}>Opening hours
          {hours.map((h, i) => (
            <div key={i} data-testid="ds-search-hours-row" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 4, alignItems: "center" }}>
              {/* 20 Nov 2026 (D-STUDIO-SEARCH-HOURS-ROW-OVERFLOW): the days and Remove on one line, opens and closes side by side on the next, so the row fits the 300 px panel (the days picker and Remove were cut off, and three across clipped "AM"). */}
              <div style={{ gridColumn: "1 / -1", display: "flex", gap: 4, alignItems: "center" }}>
                <select style={{ ...field, flex: 1, minWidth: 0 }} aria-label="Days" value={hoursLabel(h.days)} onChange={(e) => setRow(i, { days: [...(DAY_CHOICES.find((c) => c.label === e.target.value)?.days ?? [])] })}>
                  {!hoursLabel(h.days) && <option value="">{h.days.join(", ")}</option>}
                  {DAY_CHOICES.map((c) => <option key={c.label} value={c.label}>{c.label}</option>)}
                </select>
                <button type="button" style={{ ...smallBtn, color: "#B91C1C" }} aria-label="Remove these hours" onClick={() => putBiz({ hours: hours.filter((_, j) => j !== i) })}>Remove</button>
              </div>
              <input type="time" style={{ ...field, minWidth: 0 }} aria-label="Opens" value={h.opens} onChange={(e) => setRow(i, { opens: e.target.value })} />
              <input type="time" style={{ ...field, minWidth: 0 }} aria-label="Closes" value={h.closes} onChange={(e) => setRow(i, { closes: e.target.value })} />
            </div>
          ))}
          <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-search-add-hours" onClick={() => putBiz({ hours: [...hours, { days: [...DAY_CHOICES[0].days], opens: "09:00", closes: "17:00" }] })}>+ Add hours</button>
        </div>
        <label style={label}>Social profiles (one link per line)
          <textarea style={{ ...field, minHeight: 56 }} data-testid="ds-search-sameas" value={links} placeholder="https://www.linkedin.com/company/..." onChange={(e) => putBiz({ sameAs: e.target.value.split(/\n/).map((x) => x.trim()).filter(Boolean) })} />
          <span style={{ fontSize: 11, color: "#64748B", fontWeight: 400 }}>Only your own profiles. Links that do not start with https:// are left out.</span>
        </label>
        {newLinks.length > 0 && <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-search-use-site-links" onClick={() => putBiz({ sameAs: [...(biz.sameAs ?? []), ...newLinks] })}>Add the {newLinks.length === 1 ? "link" : `${newLinks.length} links`} from your Social icons</button>}
        <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
          <input type="checkbox" data-testid="ds-search-show-email" checked={biz.showEmail === true} onChange={(e) => putBiz({ showEmail: e.target.checked || undefined })} />
          Show our email to search engines
        </label>
        <span style={{ fontSize: 11, color: "#64748B" }}>Off: search engines never get your email from here. On: they get it only when a page of your website shows it.</span>
      </Group>
      <Group title="About this business, for AI tools" testId="ds-site-search-about">
        <span style={{ fontSize: 12, color: "#475569" }}>Two to four sentences: who you are, what you do and where. They open the summary of your website that AI tools read (llms.txt), followed by your pages and your newest posts.</span>
        <textarea style={{ ...field, minHeight: 72 }} data-testid="ds-search-about" value={search?.about ?? ""} onChange={(e) => put({ about: e.target.value })} />
      </Group>
    </>
  );
}

/** The icon at 16 and 32 px, as a browser tab shows it, on a light and a dark tab. */
function IconSizes({ icon, label: what }: { icon: SiteIcon; label: string }) {
  const at = (size: 16 | 32) => icon.png?.[String(size) as "16" | "32"];
  return (
    <div aria-label={`${what} at 16 and 32 pixels`} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {(["#F1F5F9", "#1E293B"] as const).map((bg) => (
        <span key={bg} style={{ display: "inline-flex", gap: 8, alignItems: "center", background: bg, borderRadius: 6, padding: "6px 10px" }}>
          {([16, 32] as const).map((size) => at(size)
            ? <img key={size} src={at(size)} width={size} height={size} alt={`${what}, ${size} px`} title={`${size} px`} style={{ width: size, height: size }} />
            : null)}
        </span>
      ))}
      <span style={{ fontSize: 11, color: "#64748B" }}>16 px and 32 px, as browser tabs show it</span>
    </div>
  );
}

/**
 * Site settings > Site icon (WordPress parity: Site Identity > Site Icon, 15 Nov 2026): the picture
 * in the browser tab and on a phone's home screen, on every page. Empty = the Brand kit icon.
 */
export function SiteIconFields({ icon, brandIcon, onChange, pickImage }: { icon: SiteIcon | undefined; brandIcon?: SiteIcon | null; onChange: (i: SiteIcon | undefined) => void; pickImage?: PickImage }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const choose = async () => {
    if (!pickImage) return;
    const img = await pickImage(icon ? { src: icon.src, alt: icon.alt ?? "" } : null);
    if (!img?.src) return;
    setBusy(true);
    setNote(null);
    try {
      const drawn = await drawSiteIcon(img.src);
      onChange({ src: img.src, ...(img.alt ? { alt: img.alt } : {}), ...(img.assetId ? { assetId: img.assetId } : {}), png: drawn.png });
      const vector = /^data:image\/svg\+xml/i.test(img.src);
      if (!vector && drawn.width !== drawn.height) setNote(`This picture is ${drawn.width} by ${drawn.height} px, not square: it is centered on a clear square. A square picture fills the icon.`);
      else if (!vector && drawn.width < 512) setNote(`This picture is ${drawn.width} px. At least 512 px is recommended, so a phone's home screen icon stays sharp.`);
    } catch (e) {
      setNote(`${(e as Error).message || "The picture could not be drawn."} Choose another picture, or upload it to your Media Library first.`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Group title="Site icon" testId="ds-site-icon">
      <span style={{ fontSize: 12, color: "#475569" }}>The small picture in the browser tab, in bookmarks and on a phone's home screen, on every page. Square, at least 512 px recommended.</span>
      {icon ? <IconSizes icon={icon} label="Site icon" />
        : brandIcon ? (<><span style={{ fontSize: 12, color: "#475569" }}>None chosen: your Brand kit icon (from your logo) is used.</span><IconSizes icon={brandIcon} label="Brand kit icon" /></>)
        : <span style={{ fontSize: 12, color: "#475569" }}>None chosen, and there is no Brand kit icon for this website: browsers show their own blank icon.</span>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {pickImage && <button type="button" style={smallBtn} data-testid="ds-site-icon-choose" disabled={busy} onClick={choose}>{busy ? "Drawing the sizes..." : icon ? "Change site icon" : "Choose site icon"}</button>}
        {icon && <button type="button" style={smallBtn} data-testid="ds-site-icon-remove" onClick={() => { setNote(null); onChange(undefined); }}>{brandIcon ? "Use the Brand kit icon" : "Remove site icon"}</button>}
      </div>
      {note && <span role="status" style={{ fontSize: 12, color: "#92400E" }}>{note}</span>}
    </Group>
  );
}

export function SiteSettingsPanel({ settings, onChange, onClose, kit, pickImage, brandIcon, siteLinks }: { settings: SiteSettings | undefined; onChange: (s: SiteSettings | undefined) => void; onClose: () => void; kit?: BrandKit; pickImage?: PickImage; brandIcon?: SiteIcon | null; siteLinks?: string[] }) {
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
      <SiteBrandFields brand={s.brand} kit={kit} pickImage={pickImage} onChange={(b) => {
        const next: Record<string, unknown> = { ...(settings ?? {}) };
        if (b) next.brand = b; else delete next.brand;
        onChange(Object.keys(next).length ? (next as SiteSettings) : undefined);
      }} />
      <SiteIconFields icon={s.icon} brandIcon={s.brand?.logo ? null : brandIcon} pickImage={pickImage} onChange={(i) => {
        const next: Record<string, unknown> = { ...(settings ?? {}) };
        if (i) next.icon = i; else delete next.icon;
        onChange(Object.keys(next).length ? (next as SiteSettings) : undefined);
      }} />
      <SiteSearchFields search={s.search} siteLinks={siteLinks} onChange={(x) => {
        const next: Record<string, unknown> = { ...(settings ?? {}) };
        if (x) next.search = x; else delete next.search;
        onChange(Object.keys(next).length ? (next as SiteSettings) : undefined);
      }} />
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
