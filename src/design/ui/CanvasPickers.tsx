/**
 * design/ui/CanvasPickers.tsx — the right panels of the approved Canvas
 * mockup's Template widget and Your designs widget (Canvas parity 16 Nov
 * 2026). The rules are design/canvasPage.ts (loadTemplateInto,
 * addDesignPages); these only list and pick.
 *
 *   Template      For (this size or any), search, the categories, Ours and
 *                 Yours with a picture of each; Load it: Replace this page or
 *                 Add as a new page.
 *   Your designs  your other designs with a picture of each; Add its pages to
 *                 this design.
 */
import { useEffect, useMemo, useState } from "react";
import type { BrandKit } from "../../lib/brandKit";
import type { DesignSite, ModeId, PageSize } from "../schema";
import { compileCanvas } from "../canvas";
import { IA_CANVAS_TEMPLATES } from "../samples/canvasTemplates";
import { CANVAS_CATEGORIES } from "../studioTemplates";
import { listTemplates, siteOfRow, type AccountApi, type AccountRow } from "../accountStore";
import { field, label, smallBtn } from "./SlotEditors";
import { browserMeasure } from "./textMeasure";

export interface PickableTemplate {
  id: string;
  name: string;
  yours: boolean;
  categories: string[];
  site: () => DesignSite;
}

/** Ours and yours, filtered by the words typed, a category, and (This size) the page's own size. */
export function filterTemplates(list: PickableTemplate[], o: { q: string; category: string; size?: PageSize | null; thisSize: boolean }): PickableTemplate[] {
  const words = o.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return list.filter((t) => {
    if (o.category && !t.categories.includes(o.category)) return false;
    if (words.length && !words.every((w) => `${t.name} ${t.categories.join(" ")}`.toLowerCase().includes(w))) return false;
    if (o.thisSize && o.size) {
      const s = t.site().pages[0]?.size;
      if (!s || s.unit !== o.size.unit || Math.abs(s.width / s.height - o.size.width / o.size.height) > 0.02) return false;
    }
    return true;
  });
}

function Thumb({ site, kit }: { site: DesignSite; kit: BrandKit }) {
  const svg = useMemo(() => {
    try { return compileCanvas(site.pages[0], { kit, withBleed: false, measure: browserMeasure() }).svg.replace("<svg ", `<svg style="width:100%;height:100%" preserveAspectRatio="xMidYMid meet" `); } catch { return ""; }
  }, [site, kit]);
  return <span style={{ display: "block", aspectRatio: "1", overflow: "hidden", background: "#F8FAFC", borderRadius: 4 }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function TemplateWidgetPanel({ api, kit, business, mode, size, onLoad }: {
  api: AccountApi;
  kit: BrandKit;
  business: string;
  mode: ModeId;
  size: PageSize | undefined;
  onLoad: (site: DesignSite, how: "replace" | "add") => void;
}) {
  const [yours, setYours] = useState<PickableTemplate[]>([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [thisSize, setThisSize] = useState(true);
  const [how, setHow] = useState<"replace" | "add">("replace");
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    listTemplates(api, mode).then((rows) => { if (live) setYours(rows.map((r) => ({ id: `yours-${r.id}`, name: r.name, yours: true, categories: [], site: () => r.site }))); }).catch(() => { /* no templates of your own: Ours still shows */ });
    return () => { live = false; };
  }, [api, mode]);
  const ours = useMemo<PickableTemplate[]>(() => IA_CANVAS_TEMPLATES.map((t) => { const s = t.site(business); return { id: t.id, name: t.name, yours: false, categories: t.categories, site: () => s }; }), [business]);
  const list = filterTemplates([...ours, ...yours], { q, category, size, thisSize });
  const chosen = list.find((t) => t.id === picked) ?? null;
  const tile = (t: PickableTemplate) => (
    <button key={t.id} type="button" aria-pressed={picked === t.id} data-testid={`ds-tpl-${t.id}`} onClick={() => setPicked(t.id)}
      style={{ border: picked === t.id ? "2px solid #2563EB" : "1px solid #CBD5E1", borderRadius: 6, background: "#fff", padding: 4, cursor: "pointer", display: "grid", gap: 4, fontSize: 11, textAlign: "left" }}>
      <Thumb site={t.site()} kit={kit} />{t.name}{t.site().pages.length > 1 ? ` (${t.site().pages.length} pages)` : ""}
    </button>
  );
  const oursShown = list.filter((t) => !t.yours), yoursShown = list.filter((t) => t.yours);
  return (
    <div data-testid="ds-template-widget" style={{ display: "grid", gap: 6 }}>
      <label style={label}>For
        <select style={field} data-testid="ds-tpl-for" value={thisSize ? "this" : "any"} onChange={(e) => setThisSize(e.target.value === "this")}>
          <option value="this">This size</option><option value="any">Any size (refit to this page)</option>
        </select>
      </label>
      <input type="search" style={field} aria-label="Search templates" placeholder="Search: try holiday, offer or hiring" data-testid="ds-tpl-search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {["", ...CANVAS_CATEGORIES].map((c) => <button key={c || "all"} type="button" style={{ ...smallBtn, padding: "2px 8px", fontSize: 11, background: category === c ? "#E0F2FE" : "#fff" }} onClick={() => setCategory(c)}>{c || "All"}</button>)}
      </div>
      <strong style={{ fontSize: 12 }}>Ours</strong>
      {oursShown.length ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{oursShown.map(tile)}</div> : <span style={{ fontSize: 12, color: "#64748B" }}>None for this size. For: Any size shows them all.</span>}
      <strong style={{ fontSize: 12 }}>Yours</strong>
      {yoursShown.length ? <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{yoursShown.map(tile)}</div> : <span style={{ fontSize: 12, color: "#64748B" }}>Save as template, in the top bar, keeps one here for everyone in your business.</span>}
      <label style={label}>Load it
        <select style={field} data-testid="ds-tpl-how" value={how} onChange={(e) => setHow(e.target.value as "replace" | "add")}>
          <option value="replace">Replace this page</option><option value="add">Add as a new page</option>
        </select>
      </label>
      <button type="button" style={{ ...smallBtn, fontWeight: 700, justifySelf: "start" }} disabled={!chosen} data-testid="ds-tpl-load" onClick={() => chosen && onLoad(chosen.site(), how)}>{chosen ? `Load ${chosen.name}` : "Pick a template"}</button>
      <span style={{ fontSize: 11, color: "#64748B" }}>Picking a template lays its widgets on the page in your colors, fonts and logo. Each stays its own widget; this Template box goes. Undo puts the page back.</span>
    </div>
  );
}

/** Your designs widget: the business's other canvas designs, and Add its pages to this design. */
export function YourDesignsPanel({ api, kit, currentId, onAdd }: { api: AccountApi; kit: BrandKit; currentId: string | null; onAdd: (site: DesignSite, name: string) => void }) {
  const [rows, setRows] = useState<{ id: string; name: string; site: DesignSite }[] | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    let live = true;
    api.get<AccountRow[]>("/api/v1/my-brand/designs?limit=50").then((r) => {
      const list = (Array.isArray(r) ? r : []).map((row) => ({ id: String(row.design_id ?? ""), name: String(row.name ?? "Design"), site: siteOfRow(row) }))
        .filter((x): x is { id: string; name: string; site: DesignSite } => !!x.site && x.id !== currentId && ["designhub", "social"].includes(x.site.pages[0]?.mode ?? ""));
      if (live) setRows(list);
    }).catch(() => { if (live) { setRows([]); setWhy("Your designs did not load. Try again in a moment."); } });
    return () => { live = false; };
  }, [api, currentId]);
  const shown = (rows ?? []).filter((d) => !q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()));
  const chosen = shown.find((d) => d.id === picked) ?? null;
  return (
    <div data-testid="ds-your-designs" style={{ display: "grid", gap: 6 }}>
      <input type="search" style={field} aria-label="Search your designs" placeholder="Search your designs by name" value={q} onChange={(e) => setQ(e.target.value)} />
      {rows === null && <span style={{ fontSize: 12, color: "#475569" }}>Loading your designs…</span>}
      {why && <span style={{ fontSize: 12, color: "#B91C1C" }}>{why}</span>}
      {rows && !shown.length && !why && <span style={{ fontSize: 12, color: "#64748B" }}>No other designs yet.</span>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, maxHeight: 320, overflowY: "auto" }}>
        {shown.map((d) => (
          <button key={d.id} type="button" aria-pressed={picked === d.id} data-testid={`ds-design-${d.id}`} onClick={() => setPicked(d.id)}
            style={{ border: picked === d.id ? "2px solid #2563EB" : "1px solid #CBD5E1", borderRadius: 6, background: "#fff", padding: 4, cursor: "pointer", display: "grid", gap: 4, fontSize: 11, textAlign: "left" }}>
            <Thumb site={d.site} kit={kit} />{d.name}{d.site.pages.length > 1 ? ` (${d.site.pages.length} pages)` : ""}
          </button>
        ))}
      </div>
      <button type="button" style={{ ...smallBtn, fontWeight: 700, justifySelf: "start" }} disabled={!chosen} data-testid="ds-design-add" onClick={() => chosen && onAdd(chosen.site, chosen.name)}>Add its pages to this design</button>
      <span style={{ fontSize: 11, color: "#64748B" }}>Its pages come after this design's last page, refit to this size; the design you pick is not changed. Undo takes them back out.</span>
    </div>
  );
}
