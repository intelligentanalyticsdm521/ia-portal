/**
 * design/ui/CanvasPagePanel.tsx — the page settings of Canvas Studio (nothing
 * selected) that the approved Canvas mockup adds under This design
 * (walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html; Canvas parity 16 Nov 2026), in
 * its order: Photo or pattern behind it, Copy into other sizes, Layouts for
 * this page, Styles, Guides, Page notes, Download settings, Share and present.
 * The rules are design/canvasPage.ts; this file only draws them.
 */
import { useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import type { DesignSite, ImageValue, StyleProps } from "../schema";
import { canvasBox } from "../canvas";
import { setStyle } from "../editOps";
import { setFrames } from "../multiSelect";
import { arrangeWidget } from "../editOps";
import { CANVAS_SIZES, matchSize } from "../canvasSizes";
import { DESIGN_STYLES, PAGE_LAYOUTS, applyDesignStyle, copyToSize, downloadSettingsOf, guidesOf, isStoryShape, layoutPage, notesOf, withPageExt, type DownloadSettings, type PageGuides } from "../canvasPage";
import { field, label, smallBtn, type PickImage } from "./SlotEditors";
import { PAGE_MOVES, PAGE_SECONDS, MAX_PAGE_SECONDS, MIN_PAGE_SECONDS, VIDEO_SIZES, defaultVideoSize, pageMotionOf, setPageMotion, timeline, type PageMove } from "../animate";
import { ColorPick, h4 } from "./StyleControls";

const note: React.CSSProperties = { fontSize: 11, color: "#64748B", margin: 0 };
const check: React.CSSProperties = { ...label, display: "flex", gap: 8, alignItems: "center", fontWeight: 500 };

export function CanvasPagePanel({ site, page, kit, commit, pickImage, canCopy, saveCopy, setMessage, setToast, onPresent, animate = false }: {
  site: DesignSite;
  page: number;
  kit: BrandKit;
  commit: (s: DesignSite) => void;
  pickImage: PickImage;
  /** Copy into other sizes makes new designs on the account: only when the design is kept there. */
  canCopy: boolean;
  saveCopy: (s: DesignSite) => Promise<string>;
  setMessage: (m: string) => void;
  setToast: (t: { text: string; undo?: boolean }) => void;
  onPresent: () => void;
  /** Animate is on in this studio (tools.ts "animate"): Page move, Page length and the MP4 and GIF size. */
  animate?: boolean;
}) {
  void kit;
  const doc = site.pages[page];
  const first = site.pages[0];
  const sec = doc?.sections[0];
  const base: StyleProps = sec?.style?.base ?? {};
  const [copyTo, setCopyTo] = useState<string[]>([]);
  const [copying, setCopying] = useState(false);
  const [styleTurn, setStyleTurn] = useState<{ id: string; n: number } | null>(null);
  if (!doc || !sec) return null;
  const current = matchSize(doc.mode, doc.size)?.id ?? null;
  const setBase = (patch: Partial<StyleProps>) => commit(setStyle(site, page, sec.id, "base", patch));
  const behind = base.backgroundImage?.src ? "photo" : base.bgPattern?.kind ?? "";
  const g: PageGuides = guidesOf(doc);
  const setGuides = (patch: Partial<PageGuides>) => commit(withPageExt(site, page, "guides", { ...g, ...patch }));
  const dl: DownloadSettings = downloadSettingsOf(first);
  const setDl = (patch: Partial<DownloadSettings>) => commit(withPageExt(site, 0, "download", { ...dl, ...patch }));
  const pagesMode = !dl.pages || dl.pages === "all" ? "all" : dl.pages === "this" ? "this" : "pick";

  const copyNow = async () => {
    const sizes = CANVAS_SIZES.filter((s) => copyTo.includes(s.id));
    if (!sizes.length) return;
    setCopying(true);
    setMessage(`Making ${sizes.length} new design${sizes.length === 1 ? "" : "s"}…`);
    const made: string[] = [];
    try {
      for (const s of sizes) { await saveCopy(copyToSize(site, s.size, s.label)); made.push(s.label); }
      setMessage(`${made.length} new design${made.length === 1 ? "" : "s"} made: ${made.join(" and ")}. They are in Your designs; this one is unchanged.`);
      setCopyTo([]);
    } catch (e) {
      setMessage(`${made.length ? `Made ${made.join(" and ")}; ` : ""}the next copy did not save: ${(e as Error).message || "try again"}.`);
    } finally { setCopying(false); }
  };

  return (
    <div data-testid="ds-canvas-page-panel" data-tour="ds-canvas-page-panel" style={{ display: "grid", gap: 6 }}>
      {/* This design > Photo or pattern behind it */}
      <label style={label}>Photo or pattern behind it
        <select style={field} data-testid="ds-page-behind" value={behind} onChange={async (e) => {
          const v = e.target.value;
          if (v === "photo") { const got = await pickImage(base.backgroundImage ?? null); if (got) setBase({ backgroundImage: got as ImageValue, bgPattern: undefined }); return; }
          if (!v) { setBase({ backgroundImage: undefined, bgPattern: undefined }); return; }
          setBase({ backgroundImage: undefined, bgPattern: { kind: v as NonNullable<StyleProps["bgPattern"]>["kind"], color: base.bgPattern?.color ?? "@white", size: base.bgPattern?.size ?? 24 } });
        }}>
          <option value="">None</option>
          <option value="photo">Photo…</option>
          <option value="stripes">Stripes</option>
          <option value="dots">Dots</option>
          <option value="grid">Grid</option>
          <option value="checks">Checks</option>
        </select>
      </label>
      {behind === "photo" && (
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" style={smallBtn} onClick={async () => { const got = await pickImage(base.backgroundImage ?? null); if (got) setBase({ backgroundImage: got as ImageValue }); }}>Change photo</button>
          <button type="button" style={smallBtn} onClick={() => setBase({ backgroundImage: undefined })}>Remove photo</button>
        </div>
      )}
      {base.bgPattern && (
        <>
          <ColorPick label="Pattern color" value={base.bgPattern.color} onChange={(c) => setBase({ bgPattern: { ...base.bgPattern!, color: c ?? "@white" } })} />
          <label style={label}>Pattern size (px)<input type="number" min={4} max={200} style={field} value={base.bgPattern.size ?? 24} onChange={(e) => setBase({ bgPattern: { ...base.bgPattern!, size: Number(e.target.value) || 24 } })} /></label>
        </>
      )}

      <h4 style={h4}>Copy into other sizes</h4>
      <div data-testid="ds-copy-sizes" style={{ display: "grid", gap: 2 }}>
        {CANVAS_SIZES.filter((s) => s.id !== current).map((s) => (
          <label key={s.id} style={check}><input type="checkbox" checked={copyTo.includes(s.id)} onChange={(e) => setCopyTo((l) => (e.target.checked ? [...l, s.id] : l.filter((x) => x !== s.id)))} />{s.label} {s.size.width} x {s.size.height}{s.size.unit === "px" ? "" : ` ${s.size.unit}`}</label>
        ))}
      </div>
      <button type="button" style={{ ...smallBtn, justifySelf: "start", fontWeight: 700 }} data-testid="ds-copy-sizes-go" disabled={!canCopy || !copyTo.length || copying} onClick={() => void copyNow()}>
        Copy and resize{copyTo.length ? ` (${copyTo.length} new design${copyTo.length === 1 ? "" : "s"})` : ""}
      </button>
      <p style={note}>{canCopy ? "Everything is refit to each size: words stay readable, pictures keep their place. Each copy is a new design in Your designs; this one stays as it is." : "Copies are new designs on your account, so this works once the design is kept on your account."}</p>

      <h4 style={h4}>Layouts for this page</h4>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} data-testid="ds-page-layouts">
        {PAGE_LAYOUTS.map((l) => (
          <button key={l.value} type="button" style={smallBtn} data-testid={`ds-layout-${l.value}`} onClick={() => {
            const r = layoutPage({ ...doc, theme: site.theme }, l.value);
            if (!r) { setToast({ text: "Layouts arrange the photo and the words; this page has no photo yet. Add an Image first." }); return; }
            commit(arrangeWidget(setFrames(site, page, r.patches), page, r.photo, "back"));
            setToast({ text: `${l.label}: the same words and pictures, arranged another way.`, undo: true });
          }}>{l.label}</button>
        ))}
      </div>
      <p style={note}>The same words and pictures, arranged another way. Undo puts them back.</p>

      <h4 style={h4}>Styles</h4>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} data-testid="ds-page-styles">
        {DESIGN_STYLES.map((s) => (
          <button key={s.id} type="button" style={{ ...smallBtn, background: styleTurn?.id === s.id ? "#E0F2FE" : "#fff" }} data-testid={`ds-style-${s.id}`} onClick={() => {
            const n = styleTurn?.id === s.id ? styleTurn.n + 1 : 0;
            setStyleTurn({ id: s.id, n });
            commit(applyDesignStyle(site, s.id, n));
            setToast({ text: n ? `${s.label}, shuffled.` : `${s.label} on every page.`, undo: true });
          }}>{s.label}</button>
        ))}
      </div>
      <p style={note}>A palette and a font pair for the whole design. Click the same one again to shuffle its colors. Undo puts it back.</p>

      <h4 style={h4}>Guides</h4>
      <div data-testid="ds-page-guides" style={{ display: "grid", gap: 4 }}>
        <label style={check}><input type="checkbox" data-testid="ds-guides-rulers" checked={!!g.rulers} onChange={(e) => setGuides({ rulers: e.target.checked || undefined })} />Rulers</label>
        <label style={check}><input type="checkbox" data-testid="ds-guides-margins" checked={!!g.margins} onChange={(e) => setGuides({ margins: e.target.checked || undefined })} />Margins</label>
        {isStoryShape(canvasBox(doc).width, canvasBox(doc).height) && <label style={check}><input type="checkbox" data-testid="ds-guides-safe" checked={!!g.safeZone} onChange={(e) => setGuides({ safeZone: e.target.checked || undefined })} />Story safe zones (top 14%, bottom 20%)</label>}
        <label style={check}><input type="checkbox" data-testid="ds-guides-bleed" checked={!!g.bleed} onChange={(e) => setGuides({ bleed: e.target.checked || undefined })} />Bleed and cut line (print)</label>
        <label style={label}>Ready guides
          <select style={field} data-testid="ds-guides-ready" value={g.ready ?? ""} onChange={(e) => setGuides({ ready: (e.target.value || undefined) as PageGuides["ready"] })}>
            <option value="">None</option><option value="3-columns">3 columns</option><option value="12-columns">12 columns</option><option value="3x3">3 by 3 grid</option>
          </select>
        </label>
        <p style={note}>Guides show here only, never in a download. Snapping to the page and to other things is on as you drag.</p>
      </div>

      <h4 style={h4}>Page notes</h4>
      <label style={label}>Notes for you or the printer
        <textarea style={{ ...field, minHeight: 56 }} data-testid="ds-page-notes" placeholder="Use the matte stock" value={notesOf(doc)} onChange={(e) => commit(withPageExt(site, page, "notes", e.target.value))} />
      </label>

      {/* Animate (approved Canvas mockup piece 14, 16 Nov 2026): Page move, between Page notes and Download settings. */}
      {animate && (() => {
        const pm = pageMotionOf(doc);
        const total = timeline(site.pages).total;
        return (
          <>
            <h4 style={h4}>Page move</h4>
            <div data-testid="ds-page-move" data-tour="ds-page-move" style={{ display: "grid", gap: 4 }}>
              <label style={label}>When this page is shown as slides or video
                <select style={field} data-testid="ds-page-move-kind" value={pm.move ?? ""} onChange={(e) => commit(setPageMotion(site, page, { move: (e.target.value || undefined) as PageMove | undefined }))}>
                  <option value="">None</option>
                  {PAGE_MOVES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </label>
              <label style={label}>Page length (seconds)
                <input type="number" min={MIN_PAGE_SECONDS} max={MAX_PAGE_SECONDS} step={0.5} style={field} data-testid="ds-page-seconds" value={pm.seconds ?? PAGE_SECONDS}
                  onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v > 0) commit(setPageMotion(site, page, { seconds: v })); }} />
              </label>
              <p style={note} data-testid="ds-page-move-note">{page === 0 && pm.move ? "This is the first page: its move plays when it comes after another page. " : ""}How this page comes in after the page before it. The whole design plays for {Math.round(total * 10) / 10} seconds ({site.pages.length} page{site.pages.length === 1 ? "" : "s"}).</p>
            </div>
          </>
        );
      })()}

      <h4 style={h4}>Download settings</h4>
      <div data-testid="ds-download-settings" style={{ display: "grid", gap: 4 }}>
        <label style={check}><input type="checkbox" data-testid="ds-dl-transparent" checked={!!dl.transparent} onChange={(e) => setDl({ transparent: e.target.checked || undefined })} />See-through background (PNG)</label>
        <label style={label}>PNG and JPG size
          <select style={field} data-testid="ds-dl-scale" value={String(dl.scale ?? 2)} onChange={(e) => setDl({ scale: Number(e.target.value) as 1 | 2 | 3 })}>
            <option value="1">1x</option><option value="2">2x</option><option value="3">3x</option>
          </select>
        </label>
        <label style={label}>JPG quality (10 to 100)<input type="number" min={10} max={100} style={field} data-testid="ds-dl-quality" value={dl.quality ?? 92} onChange={(e) => setDl({ quality: Math.max(10, Math.min(100, Number(e.target.value) || 92)) })} /></label>
        <label style={check}><input type="checkbox" data-testid="ds-dl-bleed" checked={dl.bleed !== false} onChange={(e) => setDl({ bleed: e.target.checked ? undefined : false })} />Print PDF: bleed</label>
        <label style={check}><input type="checkbox" data-testid="ds-dl-crop" checked={!!dl.cropMarks} onChange={(e) => setDl({ cropMarks: e.target.checked || undefined })} />Print PDF: crop marks</label>
        <label style={label}>Pages (PDF)
          <select style={field} data-testid="ds-dl-pages" value={pagesMode} onChange={(e) => setDl({ pages: e.target.value === "all" ? undefined : e.target.value === "this" ? "this" : "1" })}>
            <option value="all">All pages</option><option value="this">This page</option><option value="pick">Pick pages…</option>
          </select>
        </label>
        {pagesMode === "pick" && <label style={label}>Page numbers (for example 1, 3-4)<input style={field} data-testid="ds-dl-pick" value={dl.pages ?? ""} onChange={(e) => setDl({ pages: e.target.value || "1" })} /></label>}
        {animate && (
          <label style={label}>MP4 and GIF size
            <select style={field} data-testid="ds-dl-video-size" value={dl.videoSize ?? defaultVideoSize(first)} onChange={(e) => setDl({ videoSize: e.target.value as "reel" | "square" | "wide" })}>
              {VIDEO_SIZES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
        )}
        <p style={note}>The PNG, JPG and PDF buttons in the top bar use these. Print sizes are always made at 300 dots per inch.{animate ? " MP4 and GIF are silent and play every page; a page of another shape is fit to the video's size, centered." : ""}</p>
      </div>

      <h4 style={h4}>Share and present</h4>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        <button type="button" style={smallBtn} data-testid="ds-present-open" onClick={onPresent}>Present full screen</button>
      </div>
    </div>
  );
}
