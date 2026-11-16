/**
 * design/ui/LogoPanels.tsx — Media Studio's logo tools in the one Design
 * Studio's right panel (approved mockup knowledge-base/walks/
 * MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11.html v4, "Media mockup approved",
 * Brandon 12 Nov 2026; built 16 Nov 2026). No new rails, strips or menus:
 *
 *   Page settings (nothing selected): Start from, Layout, Versions (with the
 *     all black and all white versions, the brand sheet and Save all to Brand
 *     kit), Small-size preview, Guides, Download settings; Clean vector under
 *     Brand checks.
 *   Logo template widget: Content (Template: kind, trade, the options, Shuffle
 *     8 new options; Start from your name; Yours), Style (Styles), Advanced
 *     (What this widget is).
 *   Shift-click two or more shapes: Combine shapes.
 *   Shape > Outline: Outline to shape; a combined shape: Break apart.
 *   Image > Trace into clean shapes, Change it with AI.
 *   Text mark > Advanced > Words to shapes.
 *   Any widget: the options its definition puts under Style or Advanced.
 *
 * The work itself is design/logoKit.ts, design/logoOps.ts, design/trace.ts
 * and design/glyphs.ts (our code; the only AI is Change it with AI, one image
 * use a change, through the Media Library's own call).
 */
import { useEffect, useMemo, useState } from "react";
import type { BrandKit, BrandKitPatch } from "../../lib/brandKit";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { textOnColor } from "../../config/productTheme";
import { compileCanvas } from "../canvas";
import { logoVersions, type LogoSet } from "../logo";
import {
  applyLogoLayout, applyStyle, applyTemplate, brandKitProposal, buildTemplate, cleanVector, downloadSettings, FONT_PAIRS, LOGO_LAYOUTS, logoSettings,
  optionsFromName, PALETTES, setLogoSettings, SMALL_SIZES, TEMPLATE_KINDS, templateDoc, templateSpecs, TRADES, type IconLookup, type LogoTemplate, type TemplateKind,
} from "../logoKit";
import { breakApart, combineShapes, outlineToShape, traceInto, wordsToShapes } from "../logoOps";
import { COMBINE_CHOICES, type CombineOp } from "../pathGeom";
import { tracePixels } from "../trace";
import { logoStartingPoints } from "../samples/canvas";
import type { DesignDoc, DesignSite, ImageValue, ModeId, WidgetNode } from "../schema";
import { toolOn } from "../tools";
import type { StudioId } from "../studios";
import { optionShown, type WidgetDef } from "../widgets/types";
import { pictureAfterRemoval } from "../imageTools";
import { LogoVersionsPanel } from "./CanvasParts";
import { versionSvg } from "./logoFiles";
import { svgBase64 } from "./exporters";
import { browserMeasure } from "./textMeasure";
import { field, label, smallBtn } from "./SlotEditors";
import { ColorPick, h4 } from "./StyleControls";

type Commit = (site: DesignSite) => void;
type Toast = (t: { text: string; undo?: boolean }) => void;

const note: React.CSSProperties = { fontSize: 11, color: "#64748B", margin: 0 };
const pressed = (on: boolean): React.CSSProperties => (on ? { background: "#1E293B", color: "#fff", borderColor: "#1E293B" } : {});
const thumbOf = (doc: DesignDoc, kit: BrandKit) => `data:image/svg+xml;base64,${svgBase64(compileCanvas(doc, { kit, withBleed: false, measure: browserMeasure() }).svg)}`;

/* ── The icon library, loaded when a template is drawn ───────────────────── */

let ICONS: Record<string, string> | null = null;
/** The icon library's drawings for the templates (loaded once, when the Logo template's panel opens). */
export function useIconLookup(): IconLookup | null {
  const [, bump] = useState(0);
  useEffect(() => {
    if (ICONS) return;
    let live = true;
    void import("../iconLibrary").then((m) => { ICONS = m.ICON_LIBRARY as Record<string, string>; if (live) bump((n) => n + 1); });
    return () => { live = false; };
  }, []);
  return ICONS ? (name: string) => ICONS![name] ?? null : null;
}

/* ── Page settings (nothing selected) ────────────────────────────────────── */

export function LogoPageSettings({ site, page, doc, kit, commit, toast, accent, onSetBusinessLogo, onSaveIcon, onSaveAll, deselect }: {
  site: DesignSite;
  page: number;
  /** The open page, with the site's theme. */
  doc: DesignDoc;
  kit: BrandKit;
  commit: Commit;
  toast: Toast;
  accent: string;
  onSetBusinessLogo?: (svg: string, version: LogoSet["version"]) => Promise<void>;
  onSaveIcon?: (svg: string) => Promise<void>;
  onSaveAll?: (sets: LogoSet[]) => void;
  deselect: () => void;
}) {
  const s = logoSettings(doc);
  const dl = downloadSettings(doc);
  const set = (patch: Parameters<typeof setLogoSettings>[2]) => commit(setLogoSettings(site, page, patch));
  const icon = useMemo(() => logoVersions(doc, kit, browserMeasure()).find((v) => v.version === "icon") ?? null, [doc, kit]);
  const iconSrc = icon ? `data:image/svg+xml;base64,${svgBase64(icon.compiled.svg)}` : "";
  const [widthText, setWidthText] = useState(String(dl.width ?? 2000));
  return (
    <div data-testid="logo-page-settings" style={{ display: "grid", gap: 4 }}>
      {/* Logo starting points (item 23, M2): built from the business name; Undo puts the design back. */}
      <h4 style={h4}>Start from</h4>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} data-testid="logo-starts" data-tour="logo-starts">
        {logoStartingPoints(site.name).map((t) => (
          <button key={t.id} type="button" style={smallBtn} onClick={() => { commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...t.site.pages[0], id: p.id, title: p.title } : p)) }); deselect(); toast({ text: `Started from ${t.name}. Undo puts the design back.`, undo: true }); }}>{t.name}</button>
        ))}
      </div>
      <h4 style={h4}>Layout</h4>
      <div role="group" aria-label="Layout" style={{ display: "flex", gap: 4, flexWrap: "wrap" }} data-testid="logo-layouts" data-tour="logo-layouts">
        {LOGO_LAYOUTS.map((l) => (
          <button key={l.value} type="button" aria-pressed={s.layout === l.value} data-testid={`logo-layout-${l.value}`} style={{ ...smallBtn, ...pressed(s.layout === l.value) }}
            onClick={() => { commit(applyLogoLayout(site, page, l.value)); toast({ text: `${l.label}: the same widgets, moved. Undo puts them back.`, undo: true }); }}>{l.label}</button>
        ))}
      </div>
      <p style={note}>One click rearranges the same widgets.</p>
      <h4 style={h4}>Versions</h4>
      <LogoVersionsPanel accent={accent} doc={doc} kit={kit} onSetBusinessLogo={onSetBusinessLogo} onSaveIcon={onSaveIcon} onSaveAll={onSaveAll} />
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-make-black" checked={!!s.black} onChange={(e) => set({ black: e.target.checked || undefined })} />Make an all black version</label>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-make-white" checked={!!s.white} onChange={(e) => set({ white: e.target.checked || undefined })} />Make an all white version</label>
      <h4 style={h4}>Small-size preview</h4>
      <div data-testid="logo-small-sizes" style={{ display: "flex", gap: 14, alignItems: "flex-end" }}>
        {SMALL_SIZES.map((px) => (
          <span key={px} style={{ display: "grid", justifyItems: "center", gap: 4, fontSize: 11, color: "#475569" }}>
            {iconSrc ? <img alt={`The icon at ${px} pixels`} src={iconSrc} width={px} height={px} style={{ width: px, height: px, imageRendering: "auto", border: "1px solid #E2E8F0", background: "#fff" }} /> : <span style={{ width: px, height: px, border: "1px dashed #CBD5E1" }} />}
            {px} px
          </span>
        ))}
      </div>
      <p style={note}>How the icon reads as a browser tab, an app icon and a profile picture.</p>
      <h4 style={h4}>Guides</h4>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-guides" checked={!!s.guides} onChange={(e) => set({ guides: e.target.checked || undefined })} />Center lines</label>
      <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-safe" checked={!!s.safe} onChange={(e) => set({ safe: e.target.checked || undefined })} />Safe zone</label>
      <p style={note}>Drawn on the design while you work; never in a download.</p>
      <h4 style={h4}>Download settings</h4>
      <div data-testid="logo-download-settings" style={{ display: "grid", gap: 6 }}>
        <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-dl-clear" checked={dl.clear} onChange={(e) => set({ download: { ...(s.download ?? {}), clear: e.target.checked } })} />See-through background (PNG)</label>
        <label style={label}>PNG size
          <select style={field} data-testid="logo-dl-size" value={dl.width ? "width" : String(dl.scale)} onChange={(e) => {
            const v = e.target.value;
            set({ download: { ...(s.download ?? {}), ...(v === "width" ? { width: Number(widthText) || 2000 } : { scale: Number(v) as 1 | 2 | 4, width: undefined }) } });
          }}>
            <option value="1">1x</option><option value="2">2x</option><option value="4">4x</option><option value="width">A width…</option>
          </select>
        </label>
        {dl.width !== undefined && (
          <label style={label}>Width in pixels
            <input type="number" min={16} max={10000} style={field} data-testid="logo-dl-width" value={widthText} onChange={(e) => { setWidthText(e.target.value); const n = Number(e.target.value); if (n >= 16) set({ download: { ...(s.download ?? {}), width: Math.min(10000, Math.round(n)) } }); }} />
          </label>
        )}
        <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" data-testid="logo-dl-sign" checked={dl.signPdf} onChange={(e) => set({ download: { ...(s.download ?? {}), signPdf: e.target.checked } })} />PDF and SVG for sign shops: words as shapes</label>
        <p style={note}>The PNG, JPG, PDF and SVG buttons in the top bar use these. Words as shapes works for the logo fonts (Montserrat, Playfair Display, Bebas Neue, Oswald, Lora, Poppins); other fonts stay as words.</p>
      </div>
    </div>
  );
}

/** Brand checks > Clean vector: yes, or no with Trace into clean shapes. */
export function CleanVectorCheck({ doc, onTrace }: { doc: DesignDoc; onTrace: (id: string) => void }) {
  const cv = cleanVector(doc);
  return (
    <div data-testid="logo-clean-vector" style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 8, fontSize: 12, marginTop: 6 }}>
      <strong>Clean vector</strong><br />
      {cv.clean
        ? <span><strong style={{ color: "#166534" }}>Yes.</strong> Every part is a shape or lettering, so the SVG stays sharp at any size and a sign shop can cut it.</span>
        : <span><strong style={{ color: "#B91C1C" }}>No.</strong> The Image widget is a picture. It blurs when made big and a sign shop cannot cut it.
            <span style={{ display: "flex", gap: 6, marginTop: 6 }}><button type="button" style={smallBtn} data-testid="logo-clean-trace" onClick={() => onTrace(cv.pictures[0].id)}>Trace into clean shapes</button></span></span>}
    </div>
  );
}

/* ── The Logo template widget ────────────────────────────────────────────── */

function TemplateGrid({ list, base, kit, onPick, testId }: { list: LogoTemplate[]; base: DesignDoc; kit: BrandKit; onPick: (t: LogoTemplate) => void; testId: string }) {
  return (
    <div data-testid={testId} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
      {list.map((t) => (
        <button key={t.id} type="button" title={t.name} data-ds-template={t.id} onClick={() => onPick(t)}
          style={{ border: "1px solid #E2E8F0", background: "#fff", borderRadius: 8, padding: 4, cursor: "pointer", display: "grid", gap: 2, fontSize: 10, color: "#475569", textAlign: "left" }}>
          <img alt="" src={thumbOf(templateDoc(base, t), kit)} style={{ width: "100%", aspectRatio: "1", objectFit: "contain", background: "repeating-conic-gradient(#f1f5f9 0 25%, #fff 0 50%) 0 0/12px 12px", borderRadius: 4 }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
        </button>
      ))}
    </div>
  );
}

export function LogoTemplateContent({ site, page, doc, kit, commit, toast, yours }: {
  site: DesignSite;
  page: number;
  doc: DesignDoc;
  kit: BrandKit;
  commit: Commit;
  toast: Toast;
  /** The business's own logo templates (Save as template), or null while they load. */
  yours: { id: string; name: string; site: DesignSite }[] | null;
}) {
  const look = useIconLookup();
  const [kind, setKind] = useState<TemplateKind | "All">("All");
  const [trade, setTrade] = useState<string>("Lawn and garden");
  const [round, setRound] = useState(1);
  const parts = doc.sections[0]?.columns[0]?.widgets.find((w) => w.type === "text-mark");
  const [name, setName] = useState(String(parts?.content.text ?? site.name ?? ""));
  const [tagline, setTagline] = useState(String(parts?.content.tagline ?? ""));
  const [nameTrade, setNameTrade] = useState(trade);
  const [wall, setWall] = useState<LogoTemplate[] | null>(null);
  const who = { name: String(parts?.content.text ?? site.name ?? ""), tagline: String(parts?.content.tagline ?? "") };
  const list = useMemo(() => (look ? templateSpecs(kind, trade, round).slice(0, 8).map((sp) => buildTemplate(sp, who, look)) : []), [look, kind, trade, round, who.name, who.tagline]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (t: LogoTemplate) => { commit(applyTemplate(site, page, t)); toast({ text: `${t.name} applied. Each part stays its own widget; Undo puts the design back.`, undo: true }); };
  return (
    <div data-testid="logo-template-panel" style={{ display: "grid", gap: 8 }}>
      <h4 style={h4}>Template</h4>
      <label style={label}>Kind
        <select style={field} data-testid="logo-template-kind" value={kind} onChange={(e) => setKind(e.target.value as TemplateKind | "All")}>
          <option value="All">All</option>
          {TEMPLATE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
      </label>
      <label style={label}>Trade
        <select style={field} data-testid="logo-template-trade" value={trade} onChange={(e) => setTrade(e.target.value)}>
          <option value="Any">Any</option>
          {Object.keys(TRADES).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      {!look ? <p style={note}>Opening the templates…</p> : <TemplateGrid list={list} base={doc} kit={kit} onPick={pick} testId="logo-template-grid" />}
      <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-template-shuffle" onClick={() => setRound((r) => r + 1)}>Shuffle 8 new options</button>
      <p style={note}>Each opens in your name, colors and fonts. Every kind, trade, icon, color set and font pair: over a thousand.</p>
      <h4 style={h4}>Start from your name</h4>
      <label style={label}>Business name<input style={field} data-testid="logo-name-name" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label style={label}>Tagline<input style={field} data-testid="logo-name-tagline" value={tagline} placeholder="Optional" onChange={(e) => setTagline(e.target.value)} /></label>
      <label style={label}>Trade
        <select style={field} data-testid="logo-name-trade" value={nameTrade} onChange={(e) => setNameTrade(e.target.value)}>
          {Object.keys(TRADES).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </label>
      <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-name-make" disabled={!look || !name.trim()}
        onClick={() => setWall(optionsFromName({ name, tagline, trade: nameTrade }, look!, (wall?.length ? round + 1 : 0)))}>Make 8 options</button>
      <p style={note}>Our code lays out the options; no AI, so no image uses.</p>
      {wall && <TemplateGrid list={wall} base={doc} kit={kit} testId="logo-name-wall" onPick={(t) => {
        // The name and tagline typed here go on the design with the option picked.
        const named = { ...t, widgets: t.widgets.map((w) => (w.ext?.logoRole === "name" ? { ...w, content: { ...w.content, text: name, tagline } } : w)) };
        let next = applyTemplate(site, page, named);
        next = { ...next, pages: next.pages.map((p, i) => (i !== page ? p : { ...p, sections: p.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((w) => (w.ext?.logoRole === "name" ? { ...w, content: { ...w.content, text: name, tagline } } : w)) })) })) })) };
        commit(next);
        toast({ text: `${t.name} applied with your name. Undo puts the design back.`, undo: true });
      }} />}
      <h4 style={h4}>Yours</h4>
      {yours === null ? <p style={note}>Opening your templates…</p> : !yours.length ? <p style={note}>Templates saved with Save as template, shared with everyone in your business. None yet.</p> : (
        <div style={{ display: "grid", gap: 4 }} data-testid="logo-template-yours">
          {yours.map((t) => (
            <button key={t.id} type="button" style={{ ...smallBtn, textAlign: "left" }} onClick={() => {
              const p0 = t.site.pages[0];
              if (!p0) return;
              commit({ ...site, pages: site.pages.map((p, i) => (i === page ? { ...p0, id: p.id, title: p.title } : p)) });
              toast({ text: `${t.name} applied. Undo puts the design back.`, undo: true });
            }}>{t.name}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Logo template widget > Style > Styles: a palette or a font pair for the whole logo. */
export function LogoTemplateStyles({ site, page, commit, toast }: { site: DesignSite; page: number; commit: Commit; toast: Toast }) {
  return (
    <div data-testid="logo-styles" style={{ display: "grid", gap: 6 }}>
      <h4 style={h4}>Styles</h4>
      <span style={{ ...label, fontWeight: 600 }}>Colors</span>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {PALETTES.map((p, i) => (
          <button key={p.name} type="button" data-testid={`logo-style-palette-${i}`} style={{ ...smallBtn, display: "inline-flex", gap: 6, alignItems: "center" }}
            onClick={() => { commit(applyStyle(site, page, { palette: i })); toast({ text: `${p.name} on the whole logo. Undo puts it back.`, undo: true }); }}>
            <span aria-hidden="true" style={{ display: "inline-flex" }}>{[p.shape, p.words, p.tag].map((c, k) => <span key={k} style={{ width: 10, height: 10, borderRadius: 2, background: c.startsWith("#") ? c : "#94A3B8", border: "1px solid #CBD5E1" }} />)}</span>{p.name}
          </button>
        ))}
      </div>
      <span style={{ ...label, fontWeight: 600 }}>Fonts</span>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {FONT_PAIRS.map((f, i) => (
          <button key={f.name} type="button" data-testid={`logo-style-fonts-${i}`} style={{ ...smallBtn, fontFamily: f.heading.startsWith("'") ? f.heading : undefined }}
            onClick={() => { commit(applyStyle(site, page, { fonts: i })); toast({ text: `${f.name} on the whole logo. Undo puts it back.`, undo: true }); }}>{f.name}</button>
        ))}
      </div>
      <p style={note}>A palette or a font pair for the whole logo.</p>
    </div>
  );
}

export function LogoTemplateAdvanced() {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <h4 style={h4}>What this widget is</h4>
      <p style={{ ...note, fontSize: 12, color: "#475569" }}>Picking a template sets the Shape, Icon and Text mark widgets on the page. Each stays its own widget: click it to change it. Delete removes this frame and keeps the parts.</p>
    </div>
  );
}

/* ── Shift-click two or more shapes: Combine shapes ──────────────────────── */

function CombineDemo({ op }: { op: CombineOp }) {
  const c = "#2F7D4F";
  const m: Record<CombineOp, string> = {
    join: `<circle cx="22" cy="20" r="12" fill="${c}"/><circle cx="34" cy="20" r="12" fill="${c}"/>`,
    cut: `<mask id="cmk"><rect width="56" height="40" fill="#fff"/><circle cx="34" cy="20" r="12" fill="#000"/></mask><circle cx="22" cy="20" r="12" fill="${c}" mask="url(#cmk)"/>`,
    overlap: `<clipPath id="ccp"><circle cx="34" cy="20" r="12"/></clipPath><circle cx="22" cy="20" r="12" fill="${c}" clip-path="url(#ccp)"/>`,
    knock: `<path fill-rule="evenodd" fill="${c}" d="M10 20a12 12 0 1 0 24 0 12 12 0 1 0-24 0zM22 20a12 12 0 1 0 24 0 12 12 0 1 0-24 0z"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 40"><circle cx="22" cy="20" r="12" fill="none" stroke="#94A3B8" stroke-dasharray="3 2"/><circle cx="34" cy="20" r="12" fill="none" stroke="#94A3B8" stroke-dasharray="3 2"/><text x="56" y="24" text-anchor="middle" font-size="10" fill="#64748B">=</text><g transform="translate(56,0)">${m[op]}</g></svg>`;
  return <img alt="" src={`data:image/svg+xml;base64,${svgBase64(svg)}`} style={{ width: "100%", height: "auto", display: "block", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 6 }} />;
}

export function CombineShapesPanel({ site, page, ids, commit, select, toast }: { site: DesignSite; page: number; ids: string[]; commit: Commit; select: (id: string) => void; toast: Toast }) {
  const [op, setOp] = useState<CombineOp>("join");
  const [why, setWhy] = useState<string | null>(null);
  return (
    <div data-testid="logo-combine" style={{ display: "grid", gap: 6, borderTop: "1px solid #E2E8F0", paddingTop: 8 }}>
      <strong style={{ fontSize: 12 }}>Combine shapes</strong>
      <span style={note}>Pick how the shapes join. The result is one clean shape.</span>
      <div role="group" aria-label="Combine shapes" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
        {COMBINE_CHOICES.map((c) => (
          <button key={c.value} type="button" data-testid={`logo-combine-${c.value}`} aria-pressed={op === c.value} style={{ ...smallBtn, ...pressed(op === c.value) }}
            onMouseEnter={() => setOp(c.value)} onFocus={() => setOp(c.value)}
            onClick={() => {
              setOp(c.value);
              const r = combineShapes(site, page, ids, c.value);
              if (!r.ok) { setWhy(r.why); return; }
              setWhy(null); commit(r.site); select(r.id);
              toast({ text: `${c.label}: one shape now. Break apart, on the shape, puts them back; so does Undo.`, undo: true });
            }}>{c.label}</button>
        ))}
      </div>
      <CombineDemo op={op} />
      {why && <span role="alert" style={{ ...note, color: "#B91C1C" }}>{why}</span>}
    </div>
  );
}

/* ── A shape's outline, a combined shape ─────────────────────────────────── */

export function ShapeLogoTools({ site, page, w, commit, select, toast }: { site: DesignSite; page: number; w: WidgetNode; commit: Commit; select: (id: string) => void; toast: Toast }) {
  const [why, setWhy] = useState<string | null>(null);
  const combined = Array.isArray(w.ext?.combinedFrom);
  return (
    <div data-testid="logo-shape-tools" style={{ display: "grid", gap: 6 }}>
      <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-outline-to-shape" onClick={() => {
        const r = outlineToShape(site, page, w.id);
        if (!r.ok) { setWhy(r.why); return; }
        setWhy(null); commit(r.site); select(r.id); toast({ text: "The outline is now its own shape. Undo puts it back.", undo: true });
      }}>Outline to shape</button>
      <span style={note}>The outline becomes a shape of its own, in the outline's color, so a sign shop cuts it as drawn.</span>
      {combined && (
        <>
          <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-break-apart" onClick={() => {
            const r = breakApart(site, page, w.id);
            if (!r.ok) { setWhy(r.why); return; }
            setWhy(null); commit(r.site); select(r.id); toast({ text: "The shape is back to its parts. Undo puts it together again.", undo: true });
          }}>Break apart</button>
          <span style={note}>Puts back the shapes this one was combined from.</span>
        </>
      )}
      {why && <span role="alert" style={{ ...note, color: "#B91C1C" }}>{why}</span>}
    </div>
  );
}

/* ── Image: Trace into clean shapes, Change it with AI ───────────────────── */

/** A picture's pixels, at most 512 on its long side (our tracer reads them). */
export async function picturePixels(src: string): Promise<{ data: Uint8ClampedArray; w: number; h: number }> {
  const r = await fetch(src, { mode: "cors" });
  if (!r.ok) throw new Error("the picture could not be read");
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("the picture could not be drawn")); img.src = url; });
    const k = Math.min(1, 512 / Math.max(1, img.naturalWidth || 512, img.naturalHeight || 512));
    const w = Math.max(1, Math.round((img.naturalWidth || 512) * k)), h = Math.max(1, Math.round((img.naturalHeight || 512) * k));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, w, h);
    return { data: g.getImageData(0, 0, w, h).data, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Trace a picture widget into an Icon widget (our code). Answers the new design, or a sentence why not. */
export async function tracePicture(site: DesignSite, page: number, id: string): Promise<{ ok: true; site: DesignSite; id: string } | { ok: false; why: string }> {
  const w = site.pages[page]?.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((x) => x.id === id);
  const img = w?.content?.image as ImageValue | undefined;
  if (!img?.src) return { ok: false, why: "Pick a picture first." };
  try {
    const px = await picturePixels(img.src);
    return traceInto(site, page, id, tracePixels(px.data, px.w, px.h));
  } catch (e) {
    return { ok: false, why: `Trace did not work: ${e instanceof Error ? e.message : String(e)}. Your picture is as it was.` };
  }
}

/** LUMEN's Change it with AI (one image use a change): the Media Library picture changed by a description, kept as a new picture. */
export const CHANGE_WITH_AI = {
  feature: "my_brand_image_studio",
  path: (assetId: string) => `/api/v1/my-brand/image-studio/${encodeURIComponent(assetId)}/ai-change`,
} as const;

export function ImageLogoTools({ site, page, w, commit, toast, post, aiAllowed, aiLockedNeeds, showTrace, showAi }: {
  site: DesignSite;
  page: number;
  w: WidgetNode;
  commit: Commit;
  toast: Toast;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  aiAllowed: boolean;
  aiLockedNeeds: string | null;
  showTrace: boolean;
  showAi: boolean;
}) {
  const img = (w.content?.image && typeof w.content.image === "object" && !Array.isArray(w.content.image) ? w.content.image : null) as ImageValue | null;
  const [busy, setBusy] = useState<"trace" | "ai" | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [ask, setAsk] = useState("");
  const [thenTrace, setThenTrace] = useState(true);
  const trace = async (from: DesignSite) => {
    const r = await tracePicture(from, page, w.id);
    if (!r.ok) { setWhy(r.why); return false; }
    commit(r.site);
    toast({ text: "Traced into clean shapes. The Image widget is now an Icon widget you can recolor. Undo puts the picture back.", undo: true });
    return true;
  };
  const aiWhy = !img ? "Pick a picture first." : aiLockedNeeds ? `Change it with AI comes with ${aiLockedNeeds}.` : !img.assetId ? "Pick the picture from your Media Library to change it with AI." : !aiAllowed ? "Change it with AI waits until your plan is checked." : null;
  return (
    <>
      {showTrace && (
        <div data-testid="logo-trace" style={{ display: "grid", gap: 6, borderTop: "1px solid #E2E8F0", paddingTop: 8 }}>
          <strong style={{ fontSize: 12 }}>Trace into clean shapes</strong>
          <span style={note}>A picture blurs when made big, a sign shop cannot cut it, and the one-color versions cannot recolor it. Tracing turns it into shapes.</span>
          <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-trace-run" disabled={!img || !!busy}
            onClick={async () => { setBusy("trace"); setWhy(null); try { await trace(site); } finally { setBusy(null); } }}>{busy === "trace" ? "Tracing…" : "Trace into clean shapes"}</button>
        </div>
      )}
      {showAi && (
        <div data-testid="logo-ai-change" style={{ display: "grid", gap: 6, borderTop: "1px solid #E2E8F0", paddingTop: 8 }}>
          <strong style={{ fontSize: 12 }}>Change it with AI</strong>
          <label style={label}>Describe the change
            <input style={field} data-testid="logo-ai-change-ask" value={ask} placeholder="make the leaf look hand-drawn" onChange={(e) => setAsk(e.target.value)} />
          </label>
          <label style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" checked={thenTrace} onChange={(e) => setThenTrace(e.target.checked)} />Then trace the answer into clean shapes</label>
          <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-ai-change-run" disabled={!!aiWhy || !ask.trim() || !!busy}
            onClick={async () => {
              if (!img?.assetId) return;
              setBusy("ai"); setWhy(null);
              try {
                const answer = await post<unknown>(CHANGE_WITH_AI.path(img.assetId), { prompt: ask.trim() });
                const next = pictureAfterRemoval(img, answer);
                if (!next) throw new Error("no picture came back");
                const changed = { ...site, pages: site.pages.map((p, i) => (i !== page ? p : { ...p, sections: p.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((x) => (x.id === w.id ? { ...x, content: { ...x.content, image: { ...next, alt: next.alt || ask.trim().slice(0, 120) } as never } } : x)) })) })) })) };
                if (thenTrace) { commit(changed); if (!(await trace(changed))) toast({ text: "IDA changed the picture (1 image use). Undo puts the first one back.", undo: true }); }
                else { commit(changed); toast({ text: "IDA changed the picture (1 image use). Undo puts the first one back.", undo: true }); }
                setAsk("");
              } catch (e) {
                setWhy(`Change it with AI did not work: ${e instanceof Error ? e.message : String(e)}. Your picture is as it was.`);
              } finally { setBusy(null); }
            }}>{busy === "ai" ? "Changing it…" : "Change it"}</button>
          <span style={note}>{aiWhy ?? "Each change uses 1 image use. Undo puts it back."}</span>
        </div>
      )}
      {why && <span role="alert" style={{ ...note, color: "#B91C1C" }}>{why}</span>}
    </>
  );
}

/* ── Text mark > Advanced > Words to shapes ──────────────────────────────── */

export function WordsToShapesField({ site, page, w, kit, commit, select, toast }: { site: DesignSite; page: number; w: WidgetNode; kit: BrandKit; commit: Commit; select: (id: string) => void; toast: Toast }) {
  const [why, setWhy] = useState<string | null>(null);
  return (
    <div data-testid="logo-words-to-shapes" style={{ display: "grid", gap: 6 }}>
      <h4 style={h4}>Words to shapes</h4>
      <p style={note}>So a sign shop or printer needs no font. Every SVG and PDF download does it for you.</p>
      <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="logo-words-to-shapes-run" onClick={() => {
        const r = wordsToShapes(site, page, w.id, kit, site.theme);
        if (!r.ok) { setWhy(r.why); return; }
        setWhy(null); commit(r.site); select(r.id); toast({ text: "The words are now shapes. Undo puts the words back.", undo: true });
      }}>Turn into shapes</button>
      {why && <span role="alert" style={{ ...note, color: "#B91C1C" }}>{why}</span>}
    </div>
  );
}

/* ── The options a widget puts under Style or Advanced ───────────────────── */

export function TabOptions({ w, def, mode, studio, tab, onPut }: { w: WidgetNode; def: WidgetDef; mode: ModeId; studio: StudioId; tab: "style" | "advanced"; onPut: (key: string, v: string | number | boolean) => void }) {
  const entries = Object.entries(def.options ?? {}).filter(([, o]) => o.tab === tab && (!o.modes || o.modes.includes(mode)) && toolOn(studio, o.tool) && optionShown(w, def, o));
  if (!entries.length) return null;
  const sections = [...new Set(entries.map(([, o]) => o.section ?? def.label))];
  return (
    <div data-testid={`ds-${tab}-options`} style={{ display: "grid", gap: 8 }}>
      {sections.map((sec) => (
        <div key={sec} style={{ display: "grid", gap: 6 }} data-testid={`ds-${tab}-options-${sec.toLowerCase()}`}>
          <h4 style={h4}>{sec}</h4>
          {entries.filter(([, o]) => (o.section ?? def.label) === sec).map(([k, o]) => {
            const own = w.options?.[k];
            const v = own !== undefined && own !== "" ? own : o.default;
            if (o.type === "color") return <ColorPick key={k} label={o.label} value={typeof v === "string" && v ? v : undefined} onChange={(c) => onPut(k, c ?? "")} />;
            if (o.type === "select") return <label key={k} style={label}>{o.label}<select style={field} value={String(v)} onChange={(e) => onPut(k, e.target.value)}>{(o.choices ?? []).filter((c) => toolOn(studio, c.tool)).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>;
            if (o.type === "bool") return <label key={k} style={{ ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" checked={v === true} onChange={(e) => onPut(k, e.target.checked)} />{o.label}</label>;
            if (o.type === "number") return <label key={k} style={label}>{o.label}<input type="number" style={field} min={o.min} max={o.max} step={o.max !== undefined && o.max <= 4 ? 0.5 : 1} value={Number(v)} onChange={(e) => onPut(k, Number(e.target.value))} /></label>;
            return <label key={k} style={label}>{o.label}<input style={field} value={String(v)} onChange={(e) => onPut(k, e.target.value)} /></label>;
          })}
        </div>
      ))}
    </div>
  );
}

/* ── Save all to Brand kit ───────────────────────────────────────────────── */

/** What Save all to Brand kit hands the screen that opened the studio. */
export interface SaveAllPayload {
  /** Every version as its own SVG file, for the Media Library. */
  versions: { name: string; svg: string }[];
  /** The primary version: the business logo. */
  primarySvg: string;
  /** The Brand kit changes the person said yes to (nothing when they kept their colors and fonts). */
  patch: BrandKitPatch;
}

/**
 * Save all to Brand kit (approved mockup: "Saves every version, the colors
 * and the fonts in one step; changing brand colors or fonts asks you first").
 * The window lists what would change in the Brand kit; Save all keeps the
 * versions and the logo, and changes the colors and fonts only when ticked.
 */
export function SaveAllDialog({ doc, kit, sets, onSave, onClose, accent }: { doc: DesignDoc; kit: BrandKit; sets: LogoSet[]; onSave: (p: SaveAllPayload) => Promise<void>; onClose: () => void; accent: string }) {
  const proposal = useMemo(() => brandKitProposal(doc, kit), [doc, kit]);
  const [colors, setColors] = useState(proposal.colours.length > 0);
  const [fonts, setFonts] = useState(proposal.fonts.length > 0);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setSaid(null);
    try {
      const patch: BrandKitPatch = {};
      if (colors && proposal.colours.length) patch.colours = Object.fromEntries(proposal.colours.map((c) => [c.key, c.next]));
      if (fonts && proposal.fonts.length) patch.fonts = Object.fromEntries(proposal.fonts.map((f) => [f.key, f.next]));
      const primary = sets.find((s) => s.version === "primary");
      await onSave({
        versions: sets.map((s) => ({ name: `logo-${s.version}.svg`, svg: versionSvg(s, kit).svg })),
        primarySvg: primary ? primary.compiled.svg : "",
        patch,
      });
      onClose();
    } catch (e) {
      setSaid(apiErrorMessage(e));
    } finally { setBusy(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Save all to Brand kit" data-testid="logo-save-all-dialog" style={{ position: "fixed", inset: 0, zIndex: 1400, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, width: 460, maxWidth: "94vw", padding: 18, display: "grid", gap: 10, boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <strong style={{ fontSize: 16 }}>Save all to Brand kit</strong>
        <span style={{ fontSize: 13, color: "#475569" }}>Every version ({sets.length}) goes to your Media Library, and the primary version becomes your business logo: the website header, invoices, proposals and emails use it.</span>
        {proposal.colours.length > 0 && (
          <div style={{ display: "grid", gap: 4 }} data-testid="logo-save-all-colors">
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={colors} onChange={(e) => setColors(e.target.checked)} />Change my brand colors</label>
            {proposal.colours.map((c) => (
              <span key={c.key} style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                {c.label}: <span style={{ width: 12, height: 12, background: c.now, border: "1px solid #CBD5E1", borderRadius: 2 }} />{c.now} becomes <span style={{ width: 12, height: 12, background: c.next, border: "1px solid #CBD5E1", borderRadius: 2 }} />{c.next}
              </span>
            ))}
          </div>
        )}
        {proposal.fonts.length > 0 && (
          <div style={{ display: "grid", gap: 4 }} data-testid="logo-save-all-fonts">
            <label style={{ ...label, display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={fonts} onChange={(e) => setFonts(e.target.checked)} />Change my brand fonts</label>
            {proposal.fonts.map((f) => <span key={f.key} style={{ fontSize: 12 }}>{f.label}: {f.now} becomes {f.next}</span>)}
          </div>
        )}
        {!proposal.colours.length && !proposal.fonts.length && <span style={{ fontSize: 12, color: "#166534" }}>The logo already uses your brand colors and fonts.</span>}
        {proposal.skipped.length > 0 && <span style={{ fontSize: 12, color: "#64748B" }}>Your Brand kit does not offer {proposal.skipped.join(" or ")}, so its fonts stay as they are.</span>}
        {said && <span role="alert" style={{ fontSize: 12, color: "#B91C1C" }}>{said}</span>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button type="button" style={smallBtn} disabled={busy} onClick={onClose}>Cancel</button>
          <button type="button" data-testid="logo-save-all-go" style={{ ...smallBtn, background: accent, color: textOnColor(accent), border: "none", fontWeight: 700 }} disabled={busy} onClick={() => { void save(); }}>{busy ? "Saving…" : "Save all"}</button>
        </div>
      </div>
    </div>
  );
}
