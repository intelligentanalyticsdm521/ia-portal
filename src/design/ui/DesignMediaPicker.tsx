/**
 * design/ui/DesignMediaPicker.tsx — THE media picker for every mode
 * (ARION redesign scope: "Upload · Generate with AI · Choose existing").
 *
 *   Choose existing  everything the business already has, from anywhere:
 *                    the Creative Studio asset library (uploads, AI pictures,
 *                    designs), the website's media library when there is a
 *                    website, the Brand kit logo, and the pictures already on
 *                    this design.
 *   Upload           into the asset library (the website's library when the
 *                    plan has no asset library), so it shows up everywhere next
 *                    time.
 *   Generate with AI the Image Studio as a tool, not a page: describe it, pick
 *                    one, it lands in the library and in the design.
 *
 * Every picture comes back with its width and height (no layout shift) and a
 * description (alt text) the author is asked for.
 *
 * `inline` (8 Dec 2026, Website > Media on a Website Studio site): the same
 * library drawn in the page instead of over it, for looking after the
 * website's own pictures: Choose existing shows the website's library (its
 * design's pictures and uploads, arion-api studioMedia), Upload puts a picture
 * there. Nothing is picked, so there is no description and no "Use this
 * picture"; no Generate with AI (Image Studio is a plan of its own).
 *
 * The Creative Studio library is optional: a plan without it (ARION Free), or
 * a library that is not open yet, says nothing when the website's own library
 * is here, and an upload then goes to the website's library.
 */
import { productColor, textOnColor } from "../../config/productTheme";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLumenApi } from "../../hooks/useLumenApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { refusedByPlanOrLaunch } from "../../lib/planRefusal";
import type { ImageValue } from "../schema";
import type { DesignMediaApi } from "./DesignBuilder";
import { field, label, smallBtn } from "./SlotEditors";

export interface MediaChoice {
  src: string;
  assetId?: string;
  alt: string;
  width?: number;
  height?: number;
  from: string;
}

type Tab = "existing" | "upload" | "generate";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("That file could not be read."));
    fr.readAsDataURL(file);
  });
}

function sizeOf(src: string): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || undefined, height: img.naturalHeight || undefined });
    img.onerror = () => resolve({});
    img.src = src;
  });
}

export function DesignMediaPicker({ current, logoUrl, onDesign, site, onPick, onClose, accent = productColor("arion"), inline = false }: {
  /** Drawn in the page (Website > Media): the website's own library only, nothing picked. */
  inline?: boolean;
  /** The opening studio's product color for the verb (walk 11 Nov 2026 step 1.6); ARION's, whose pages open it, otherwise. */
  accent?: string;
  current: ImageValue | null;
  logoUrl: string | null;
  /** Pictures already on this design. */
  onDesign: string[];
  /** The website's media library, when the design belongs to a website. */
  site?: DesignMediaApi | null;
  onPick: (img: ImageValue) => void;
  onClose: () => void;
}) {
  const lumen = useLumenApi();
  const [tab, setTab] = useState<Tab>("existing");
  const [items, setItems] = useState<MediaChoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<MediaChoice | null>(current?.src ? { src: current.src, alt: current.alt, width: current.width, height: current.height, from: "This design" } : null);
  const [alt, setAlt] = useState(current?.alt ?? "");
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("photorealistic");
  const [shape, setShape] = useState("1024x1024");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const out: MediaChoice[] = [];
    if (logoUrl) out.push({ src: logoUrl, alt: "Logo", from: "Brand kit" });
    for (const s of onDesign) if (s && !out.some((o) => o.src === s)) out.push({ src: s, alt: "", from: "This design" });
    if (!inline) try {
      const r = await lumen.get<{ rows?: Array<{ asset_id: string; url: string; width_px?: number; height_px?: number; metadata?: { filename?: string }; kind?: string }> } & { data?: { rows?: unknown[] } }>("/api/v1/my-brand/assets?limit=120&offset=0");
      const rows = ((r as { rows?: unknown[] }).rows ?? (r as { data?: { rows?: unknown[] } }).data?.rows ?? []) as Array<{ asset_id: string; url: string; width_px?: number; height_px?: number; metadata?: { filename?: string }; kind?: string }>;
      for (const a of rows) if (a.url && (!a.kind || a.kind === "image")) out.push({ src: a.url, assetId: String(a.asset_id).toLowerCase(), alt: a.metadata?.filename?.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ") ?? "", width: a.width_px, height: a.height_px, from: "Creative Studio library" });
    } catch (e) {
      // A plan without the Creative Studio library (or one not open yet) is not an error when the website has its own.
      if (!(site && refusedByPlanOrLaunch(e))) setError(`Creative Studio library: ${apiErrorMessage(e)}`);
    }
    if (site) {
      try {
        const r = await site.list({ page: 1, perPage: 60, search: "" });
        for (const m of (r?.items ?? []) as Array<{ url?: string; source_url?: string; alt?: string; width?: number; height?: number }>) {
          const src = m.url ?? m.source_url;
          if (src && !out.some((o) => o.src === src)) out.push({ src, alt: m.alt ?? "", width: m.width ?? undefined, height: m.height ?? undefined, from: "Website media" });
        }
      } catch (e) {
        setError((prev) => prev ?? `Website media: ${apiErrorMessage(e)}`);
      }
    }
    setItems(out);
    setLoading(false);
  }, [lumen, logoUrl, onDesign, site, inline]);

  // Once, when the API is ready: the list is a snapshot for this pick.
  const loaded = useRef(false);
  useEffect(() => {
    if (!lumen.ready || loaded.current) return;
    loaded.current = true;
    void load();
  }, [lumen.ready, load]);

  const shown = useMemo(() => items.filter((i) => !search || `${i.alt} ${i.from}`.toLowerCase().includes(search.toLowerCase())), [items, search]);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = await readAsDataUrl(file);
      let url = "";
      let uploadedId: string | undefined;
      if (inline && site) {
        // Website > Media: straight into the website's own library.
        url = (await site.upload(file)).url;
      } else try {
        const r = await lumen.post<{ url?: string; assetId?: string; data?: { url?: string; assetId?: string } }>("/api/v1/my-brand/assets/upload", { data, filename: file.name });
        url = r?.url ?? r?.data?.url ?? "";
        uploadedId = String(r?.assetId ?? r?.data?.assetId ?? "").toLowerCase() || undefined;
      } catch (e) {
        if (!site) throw e;
        const r = await site.upload(file);
        url = r.url;
      }
      if (!url) throw new Error("The picture was not stored. Please try again.");
      const size = await sizeOf(url);
      const choice = { src: url, assetId: uploadedId, alt: file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " "), ...size, from: "Uploaded" };
      setItems((x) => [choice, ...x]);
      setChosen(choice);
      setAlt(choice.alt);
      setTab("existing");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const generate = async () => {
    if (prompt.trim().length < 8) { setError("Describe the picture in a sentence."); return; }
    setBusy(true);
    setError(null);
    try {
      const r = await lumen.post<{ assets?: Array<{ url: string; assetId?: string; prompt?: string }> }>("/api/v1/my-brand/image-studio/generate", { prompt: prompt.trim(), count: 1, style, size: shape });
      const made = (r?.assets ?? []).filter((a) => a.url);
      if (!made.length) throw new Error("No picture came back. Try saying it another way.");
      const [w, h] = shape.split("x").map(Number);
      const choices = made.map((a) => ({ src: a.url, assetId: a.assetId ? String(a.assetId).toLowerCase() : undefined, alt: prompt.trim().slice(0, 120), width: w, height: h, from: "Made with AI" }));
      setItems((x) => [...choices, ...x]);
      setChosen(choices[0]);
      setAlt(choices[0].alt);
      setTab("existing");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const useThisPicture = async () => {
    if (!chosen) return;
    const size = chosen.width && chosen.height ? { width: chosen.width, height: chosen.height } : await sizeOf(chosen.src);
    onPick({ src: chosen.src, ...(chosen.assetId ? { assetId: chosen.assetId } : {}), alt: alt.trim(), ...size, origin: chosen.from === "Made with AI" ? "ai" : chosen.from === "Uploaded" ? "upload" : "library" });
  };

  const tabBtn = (t: Tab, l: string) => (
    <button type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} style={{ ...smallBtn, padding: "8px 14px", fontWeight: tab === t ? 700 : 500, background: tab === t ? "#E0F2FE" : "#fff" }}>{l}</button>
  );

  const body = (
      <div style={inline
        ? { display: "flex", flexDirection: "column", background: "#fff", borderRadius: 12, border: "1px solid #E2E8F0", color: "#0F1F2A", fontFamily: "Inter, system-ui, sans-serif" }
        : { width: "min(900px, 94vw)", maxHeight: "88vh", display: "flex", flexDirection: "column", background: "#fff", borderRadius: 12, overflow: "hidden", color: "#0F1F2A", fontFamily: "Inter, system-ui, sans-serif" }}>
        {!inline && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderBottom: "1px solid #E2E8F0" }}>
            <strong style={{ flex: 1 }}>Choose a picture</strong>
            <button type="button" style={smallBtn} onClick={onClose}>Close</button>
          </div>
        )}
        <div role="tablist" style={{ display: "flex", gap: 6, padding: "10px 16px", flexWrap: "wrap" }}>
          {tabBtn("existing", inline ? "Your website's pictures" : "Choose existing")}{tabBtn("upload", "Upload")}{!inline && tabBtn("generate", "Generate with AI")}
        </div>
        {error && <p role="alert" style={{ margin: "0 16px 8px", fontSize: 13, color: "#B91C1C" }}>{error}</p>}
        <div style={inline ? { padding: "0 16px 16px" } : { flex: 1, overflowY: "auto", padding: "0 16px 12px" }}>
          {tab === "existing" && (
            <>
              <input style={{ ...field, marginBottom: 10 }} placeholder="Search your pictures" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search your pictures" />
              {loading && <p style={{ fontSize: 13 }}>Loading your pictures…</p>}
              {!loading && shown.length === 0 && <p style={{ fontSize: 13 }}>{inline ? "No pictures yet. Upload one, and it is ready to use on any page." : "Nothing here yet. Upload one, or make one with AI."}</p>}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 10 }}>
                {shown.map((i) => (
                  <button key={i.src} type="button" onClick={() => { if (inline) return; setChosen(i); setAlt(i.alt); }} title={i.from}
                    style={{ border: chosen?.src === i.src ? "3px solid #38BDF8" : "1px solid #E2E8F0", borderRadius: 8, padding: 4, background: "#F8FAFC", cursor: "pointer", textAlign: "left" }}>
                    <img src={i.src} alt="" loading="lazy" style={{ width: "100%", height: 90, objectFit: "contain", display: "block" }} />
                    <span style={{ display: "block", fontSize: 10, color: "#64748B", marginTop: 3 }}>{i.from}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === "upload" && (
            <label style={{ ...label, border: "2px dashed #CBD5E1", borderRadius: 10, padding: 30, textAlign: "center", cursor: "pointer" }}>
              {busy ? "Uploading…" : "Pick a picture from your computer (PNG, JPG, WebP, SVG)"}
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
            </label>
          )}
          {tab === "generate" && !inline && (
            <div style={{ display: "grid", gap: 10, maxWidth: 560 }}>
              <label style={label}>Describe the picture
                <textarea style={{ ...field, minHeight: 80 }} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="A tidy front lawn in spring, early morning light" />
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <label style={label}>Look<select style={field} value={style} onChange={(e) => setStyle(e.target.value)}><option value="photorealistic">Photo</option><option value="illustration">Illustration</option><option value="flat">Flat</option><option value="watercolor">Watercolor</option></select></label>
                <label style={label}>Shape<select style={field} value={shape} onChange={(e) => setShape(e.target.value)}><option value="1024x1024">Square</option><option value="1536x1024">Wide</option><option value="1024x1536">Tall</option></select></label>
              </div>
              <button type="button" disabled={busy} style={{ ...smallBtn, background: accent, color: textOnColor(accent), border: "none", fontWeight: 700, padding: "9px 14px", justifySelf: "start" }} onClick={() => void generate()}>{busy ? "Making it…" : "Make the picture"}</button>
              <span style={{ fontSize: 12, color: "#64748B" }}>Uses your AI usage. The picture is kept in your Creative Studio library.</span>
            </div>
          )}
        </div>
        {!inline && <div style={{ display: "flex", gap: 10, alignItems: "end", padding: "12px 16px", borderTop: "1px solid #E2E8F0" }}>
          <label style={{ ...label, flex: 1 }}>Describe the picture for people who cannot see it
            <input style={field} value={alt} onFocus={(e) => e.target.select()} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Our crew edging a front lawn" />
          </label>
          <button type="button" disabled={!chosen} style={{ ...smallBtn, background: chosen ? "#0F1F2A" : "#94A3B8", color: "#fff", padding: "9px 16px", fontWeight: 700 }} onClick={() => void useThisPicture()}>Use this picture</button>
        </div>}
      </div>
  );
  if (inline) return <div data-testid="website-media-library">{body}</div>;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Choose a picture" data-testid="design-media-picker" style={{ position: "fixed", inset: 0, zIndex: 1300, background: "rgba(15,31,42,.55)", display: "grid", placeItems: "center" }}>
      {body}
    </div>,
    document.body,
  );
}
