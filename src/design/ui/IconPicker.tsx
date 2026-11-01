/**
 * design/ui/IconPicker.tsx — the Icon library (parity spec item 8, 1 Nov
 * 2026): a preview button that opens a window with categories, a search box,
 * your recent icons and Upload SVG. Replaces the plain list of 38 names.
 *
 * A built-in icon is stored by name (as before); a library icon or an upload
 * is stored WITH its drawing ({ name, svg }), so the page and every export
 * draw it without the library. The library loads only when the window opens.
 */
import { useEffect, useMemo, useState } from "react";
import type { IconValue, SlotValue } from "../schema";
import { ICON_NAMES, builtInPath, isIconValue, sanitizeSvg, svgIcon } from "../icons";
import { field, smallBtn } from "./SlotEditors";

const SOCIAL = new Set(["facebook", "instagram", "linkedin", "x-social", "youtube", "tiktok", "google", "website"]);
const RECENT_KEY = "ia.design.icons.recent.v1";

function readRecent(): SlotValue[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); return Array.isArray(v) ? v.slice(0, 24) : []; } catch { return []; }
}
function keepRecent(v: SlotValue) {
  try {
    const key = (x: SlotValue) => (isIconValue(x) ? `lib:${x.name}` : String(x));
    const next = [v, ...readRecent().filter((x) => key(x) !== key(v))].slice(0, 24);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* private window: no recent list */ }
}

/** The preview of whatever an icon slot holds. */
export function IconPreview({ value, size = 22 }: { value: SlotValue | undefined; size?: number }) {
  const html = value ? svgIcon(value, size) : "";
  return <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", width: size + 4, height: size + 4, color: "#0F1F2A" }} dangerouslySetInnerHTML={{ __html: html }} />;
}

const labelOf = (v: SlotValue | undefined) => (isIconValue(v) ? v.name : typeof v === "string" && v ? v : "").replace(/-/g, " ");

export function IconPicker({ label, value, onChange, id }: { label: string; value: SlotValue | undefined; onChange: (v: SlotValue) => void; id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: "grid", gap: 4, fontSize: 12, fontWeight: 600, color: "#334155" }}>
      <span id={`${id}-l`}>{label}</span>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <button type="button" aria-labelledby={`${id}-l`} data-testid="ds-icon-choose" onClick={() => setOpen(true)}
          style={{ ...smallBtn, display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", flex: 1, justifyContent: "flex-start" }}>
          {value ? <IconPreview value={value} /> : <span style={{ width: 26, height: 26, border: "1px dashed #CBD5E1", borderRadius: 4 }} />}
          <span style={{ fontWeight: 500 }}>{value ? labelOf(value) : "No icon"}</span>
          <span style={{ marginLeft: "auto", color: "#2563EB" }}>Choose icon</span>
        </button>
        {value && <button type="button" style={smallBtn} aria-label="No icon" title="No icon" onClick={() => onChange(null)}>✕</button>}
      </div>
      {open && <IconLibraryDialog value={value} onClose={() => setOpen(false)} onPick={(v) => { keepRecent(v); onChange(v); setOpen(false); }} />}
    </div>
  );
}

type Lib = { icons: Record<string, string>; cats: Record<string, readonly string[]> };

export function IconLibraryDialog({ value, onPick, onClose }: { value: SlotValue | undefined; onPick: (v: SlotValue) => void; onClose: () => void }) {
  const [lib, setLib] = useState<Lib | null>(null);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void import("../iconLibrary").then((m) => { if (live) setLib({ icons: m.ICON_LIBRARY as Record<string, string>, cats: m.ICON_CATEGORIES }); });
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", esc, true);
    return () => { live = false; window.removeEventListener("keydown", esc, true); };
  }, [onClose]);
  const recent = useMemo(readRecent, []);
  const builtIn = ICON_NAMES.filter((n) => n !== "dot");
  const cats = ["All", "Recent", "Basic", "Social", ...Object.keys(lib?.cats ?? {})];
  // Every icon as [key, value to store, words to search].
  const all: [string, SlotValue, string][] = useMemo(() => {
    const out: [string, SlotValue, string][] = builtIn.map((n) => [`b:${n}`, n, `${n} ${SOCIAL.has(n) ? "social" : ""}`]);
    for (const [n, svg] of Object.entries(lib?.icons ?? {})) {
      const v: IconValue = { name: n, svg, viewBox: "0 0 24 24", paint: "stroke" };
      out.push([`l:${n}`, v as unknown as SlotValue, `${n} ${Object.entries(lib!.cats).filter(([, list]) => list.includes(n)).map(([c]) => c).join(" ")}`]);
    }
    return out;
  }, [lib]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = (cat === "Recent" ? recent.map((v, i): [string, SlotValue, string] => [`r:${i}`, v, labelOf(v)])
    : all.filter(([k]) => cat === "All" || (cat === "Basic" ? k.startsWith("b:") && !SOCIAL.has(k.slice(2)) : cat === "Social" ? k.startsWith("b:") && SOCIAL.has(k.slice(2)) : k.startsWith("l:") && (lib?.cats[cat] ?? []).includes(k.slice(2)))))
    .filter(([, , text]) => words.every((w) => text.replace(/-/g, " ").includes(w)));
  const upload = async (f: File | undefined) => {
    setErr(null);
    if (!f) return;
    if (!/svg/i.test(f.type) && !/\.svg$/i.test(f.name)) { setErr("Upload an SVG file (a drawing, not a photo)."); return; }
    if (f.size > 200_000) { setErr("That SVG is over 200 KB. A simpler drawing works better as an icon."); return; }
    const clean = sanitizeSvg(await f.text());
    if (!clean.svg) { setErr("Nothing in that file can be drawn as an icon."); return; }
    const stroke = /stroke="currentColor"/.test(clean.svg) && !/fill="currentColor"/.test(clean.svg);
    onPick({ name: f.name.replace(/\.svg$/i, "").slice(0, 40) || "my icon", svg: clean.svg, viewBox: clean.viewBox, paint: stroke ? "stroke" : "fill" } as unknown as SlotValue);
  };
  const current = isIconValue(value) ? `l:${value.name}` : typeof value === "string" ? `b:${value}` : "";
  return (
    <div role="dialog" aria-modal="true" aria-label="Icon library" data-testid="ds-icon-library" style={{ position: "fixed", inset: 0, zIndex: 1400, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: "#fff", color: "#0F1F2A", borderRadius: 12, width: 760, maxWidth: "96vw", height: 560, maxHeight: "90vh", display: "grid", gridTemplateColumns: "170px 1fr", gridTemplateRows: "auto 1fr", overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,.3)" }}>
        <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8, alignItems: "center", padding: "12px 14px", borderBottom: "1px solid #E2E8F0" }}>
          <strong style={{ fontSize: 15 }}>Icon library</strong>
          <input type="search" autoFocus aria-label="Search icons" placeholder="Search icons (phone, truck, leaf...)" data-testid="ds-icon-search" value={q} onChange={(e) => setQ(e.target.value)} style={{ ...field, flex: 1 }} />
          <label style={{ ...smallBtn, cursor: "pointer", whiteSpace: "nowrap" }}>Upload SVG
            <input type="file" accept=".svg,image/svg+xml" data-testid="ds-icon-upload" style={{ display: "none" }} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <button type="button" style={smallBtn} onClick={onClose}>Close</button>
        </div>
        <nav aria-label="Icon categories" style={{ borderRight: "1px solid #E2E8F0", overflowY: "auto", padding: 6 }}>
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              style={{ display: "block", width: "100%", textAlign: "left", border: 0, borderRadius: 6, padding: "7px 9px", fontSize: 12, cursor: "pointer", background: cat === c ? "#E0F2FE" : "none", color: "#0F1F2A", fontWeight: cat === c ? 700 : 500 }}>{c}</button>
          ))}
        </nav>
        <div style={{ overflowY: "auto", padding: 10 }}>
          {err && <p role="alert" style={{ color: "#B91C1C", fontSize: 12, margin: "0 0 8px" }}>{err}</p>}
          {!lib && cat !== "Basic" && cat !== "Social" && cat !== "Recent" && <p style={{ fontSize: 12, color: "#64748B" }}>Opening the library…</p>}
          {cat === "Recent" && !shown.length && <p style={{ fontSize: 12, color: "#64748B" }}>Icons you pick show here.</p>}
          {lib && !shown.length && cat !== "Recent" && <p style={{ fontSize: 12, color: "#64748B" }}>No icon matches "{q}".</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(76px,1fr))", gap: 6 }}>
            {shown.map(([k, v]) => (
              <button key={k} type="button" title={labelOf(v)} data-ds-icon={labelOf(v)} onClick={() => onPick(v)}
                style={{ border: `1px solid ${k === current ? "#2563EB" : "#E2E8F0"}`, background: k === current ? "#EFF6FF" : "#fff", borderRadius: 8, padding: "10px 4px 6px", cursor: "pointer", display: "grid", justifyItems: "center", gap: 4 }}>
                <IconPreview value={v} size={24} />
                <span style={{ fontSize: 10, color: "#475569", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%" }}>{labelOf(v)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** For tests: the built-in drawing exists for every built-in name. */
export const BUILT_IN_COUNT = ICON_NAMES.filter((n) => builtInPath(n)).length;
