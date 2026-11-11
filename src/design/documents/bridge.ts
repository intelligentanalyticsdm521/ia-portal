/**
 * design/documents/bridge.ts — proposals and quotes on the Design Builder's
 * engine (phase 2, Documents mode).
 *
 * A stored proposal is a BuilderDocument (oliver.proposal.document_json, v2).
 * Two functions, and the promise between them:
 *
 *   fromBuilderDocument(bd)  → a Documents-mode design doc. Every section,
 *                              column and widget keeps its id; the original
 *                              node rides along in `ext.source`.
 *   toBuilderDocument(dd)    → the BuilderDocument again.
 *
 *   toBuilderDocument(fromBuilderDocument(bd)) deep-equals bd.
 *
 * That round trip is what lets an existing proposal open here and still save
 * and PRINT identically: oliver-api's PDF (lib/proposalPdf.js + pdfFamilies)
 * prints the BuilderDocument it is given, and it is given the same one. The
 * money is always counted by the one money module, builder/totals.ts (mirrored
 * in oliver-api lib/documentModel.js), over the projection made here.
 *
 * Where the engine does the same job it draws the widget itself (heading,
 * paragraph, image, spacer, divider, page break, button, list); the rest
 * (priced lines, clauses, signature, records, the families) is drawn by the
 * proposal renderer through the `proposal-block` widget, so nothing on an
 * existing proposal stops being drawn while those move over.
 */
import type { BuilderDocument, Section as BSection, Widget as BWidget } from "../../builder/model";
import { boldRuns } from "../../builder/render";
import { esc } from "../html";
import type { Column, DesignDoc, Section, SlotValue, WidgetNode } from "../schema";

type Json = Record<string, unknown>;

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/* ── Text: proposal paragraphs (**bold**, blank-line paragraphs) ⇄ rich text ── */

export function paragraphToHtml(text: unknown): string {
  const s = String(text ?? "");
  if (!s.trim()) return "";
  return s.split(/\n{2,}/).map((p) => `<p>${boldRuns(esc(p.trim())).replace(/\n/g, "<br>")}</p>`).join("");
}

export function htmlToParagraph(html: unknown): string {
  return String(html ?? "")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(strong|b)>/gi, "**")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .trim();
}

/* ── One widget ─────────────────────────────────────────────────────────── */

/** What the engine draws for a proposal widget it has its own widget for. */
function forward(w: BWidget): Pick<WidgetNode, "type" | "content" | "options"> | null {
  const p: Json = (w.props ?? {}) as Json;
  switch (w.kind) {
    case "heading": {
      const level = p.level === "Page title" || p.level === 1 ? 1 : p.level === "Sub-section" || p.level === 3 ? 3 : 2;
      return { type: "heading", content: { text: String(p.text ?? "") }, options: { level: `h${level}` } };
    }
    case "paragraph":
      return { type: "text", content: { body: paragraphToHtml(p.text) } };
    case "image":
      return p.src
        ? { type: "image", content: { image: { src: String(p.src), alt: String(p.alt ?? ""), ...(Number(p.width) ? { width: Number(p.width) } : {}) }, ...(p.caption ? { caption: String(p.caption) } : {}) } }
        : null;
    case "spacer":
      return { type: "spacer", content: {}, options: { height: Number(p.height) || 24 } };
    case "divider":
      return { type: "divider", content: {} };
    case "page_break":
      return { type: "page-break", content: {} };
    case "button":
      return { type: "button", content: { label: String(p.label ?? ""), link: { href: String(p.url ?? "#") } } };
    case "list": {
      const items = Array.isArray(p.items) ? (p.items as unknown[]).map((x) => String(x ?? "")).filter((x) => x.trim()) : [];
      return { type: "icon-list", content: { items: items.map((text) => ({ text, icon: "dot" })) } };
    }
    default:
      return null;
  }
}

function sameContent(a: Pick<WidgetNode, "content" | "options">, b: Pick<WidgetNode, "content" | "options">): boolean {
  return JSON.stringify(a.content) === JSON.stringify(b.content) && JSON.stringify(a.options ?? {}) === JSON.stringify(b.options ?? {});
}

/** A proposal box's layout as the engine Box's options. */
function boxOptions(w: BWidget): Record<string, string | number> {
  const st = ((w as unknown as { style?: Json }).style ?? {}) as Json;
  const dir = st.direction === "grid" ? "grid" : st.direction === "row" || st.direction === "row-reverse" ? "row" : "column";
  const j = String(st.justify ?? "start");
  return {
    direction: dir,
    columns: Math.max(1, Math.min(6, Math.round(Number(st.columns ?? 3)))),
    gap: st.gap === undefined ? 16 : Math.max(0, Math.round(Number(st.gap))),
    align: ["start", "center", "end", "stretch"].includes(String(st.alignItems)) ? String(st.alignItems) : "stretch",
    justify: j === "around" || j === "evenly" ? "between" : ["start", "center", "end", "between"].includes(j) ? j : "start",
  };
}

/** The proposal box's own look the engine can draw: background color, padding, corners, border. */
function boxStyle(w: BWidget): WidgetNode["style"] | undefined {
  const st = ((w as unknown as { style?: Json }).style ?? {}) as Json;
  const base: Record<string, unknown> = {};
  const bg = st.background as { color?: string; type?: string } | undefined;
  if (bg?.color && (!bg.type || bg.type === "classic")) base.background = bg.color;
  if (st.padding && typeof st.padding === "object") base.padding = st.padding;
  if (typeof st.radius === "number") base.radius = st.radius;
  const b = st.border as { width?: number; color?: string } | undefined;
  if (b && typeof b.width === "number" && b.width > 0) base.border = { width: b.width, color: b.color ?? "@border" };
  return Object.keys(base).length ? { base } : undefined;
}

/**
 * WHAT DOCUMENT STUDIO ADDS THAT A PROPOSAL WIDGET HAS NO FIELD FOR (one
 * Creative Studio, 11 Nov 2026): the Style tab's look and the name the author
 * gave it in Structure. It rides on the proposal widget as `_ds` (props for a
 * widget, the node itself for a box), so a proposal saved from Document
 * Studio and opened again comes back exactly as it was left. The proposal's
 * own renderers and oliver-api never read it; absent when there is nothing.
 */
interface DsCarry { style?: WidgetNode["style"]; label?: string }

function dsOf(n: Pick<WidgetNode, "style" | "label">): DsCarry | null {
  const out: DsCarry = {};
  if (n.style && Object.keys(n.style).length) out.style = clone(n.style);
  if (n.label) out.label = n.label;
  return Object.keys(out).length ? out : null;
}

function withDs<T extends Json>(holder: T, ds: DsCarry | null): T {
  const out = { ...holder } as Json;
  if (ds) out._ds = ds; else delete out._ds;
  return out as T;
}

function applyDs(node: WidgetNode, ds: unknown): WidgetNode {
  const d = (ds && typeof ds === "object" ? ds : null) as DsCarry | null;
  if (!d) return node;
  return { ...node, ...(d.style ? { style: clone(d.style) } : {}), ...(d.label ? { label: d.label } : {}) };
}

/** A proposal widget as the engine's widget (exported for Document Studio's own inserts). */
export function widgetFrom(w: BWidget): WidgetNode {
  const kids = (w as unknown as { children?: BWidget[] }).children;
  if (w.kind === "container" && Array.isArray(kids)) {
    const node: WidgetNode = {
      id: w.id, type: "group", content: {}, options: boxOptions(w),
      children: kids.map(widgetFrom),
      ext: { source: clone({ ...(w as unknown as Json), children: null }) },
    };
    const look = boxStyle(w);
    if (look) node.style = look;
    return applyDs(node, (w as unknown as Json)._ds);
  }
  const f = forward(w);
  const ext = { source: clone(w) };
  const ds = ((w.props ?? {}) as Json)._ds;
  if (f) return applyDs({ id: w.id, ...f, ext }, ds);
  return applyDs({ id: w.id, type: "proposal-block", content: { kind: w.kind }, ext }, ds);
}

/** The engine widget as a proposal widget: the source when nothing changed, else the source patched. */
export function widgetTo(n: WidgetNode): BWidget {
  const source = (n.ext?.source ?? null) as BWidget | null;
  if (n.type === "group") {
    const children = (n.children ?? []).flatMap((c) => (c.type === "line-items" && !c.ext?.source ? lineItemWidgets(c) : [widgetTo(c)]));
    // The box's own look is the proposal's (boxStyle) unless the Style tab changed it: then it rides in _ds.
    const boxDs = (src: BWidget | null): DsCarry | null => {
      const ds = dsOf(n);
      if (!ds) return null;
      const own = src ? boxStyle(src) : undefined;
      if (ds.style && own && JSON.stringify(ds.style) === JSON.stringify(own)) delete ds.style;
      return Object.keys(ds).length ? ds : null;
    };
    if (source) {
      const same = JSON.stringify(boxOptions(source)) === JSON.stringify(n.options ?? {});
      const out = { ...clone(source as unknown as Json), id: n.id, children } as Json;
      if (!same) {
        const o = n.options ?? {};
        out.style = { ...((source as unknown as { style?: Json }).style ?? {}), direction: String(o.direction ?? "column"), columns: Number(o.columns ?? 3), gap: Number(o.gap ?? 16), alignItems: String(o.align ?? "stretch"), justify: String(o.justify ?? "start") };
      }
      return withDs(out, boxDs(source)) as unknown as BWidget;
    }
    const o = n.options ?? {};
    return withDs({ id: n.id, kind: "container", props: {}, style: { direction: String(o.direction ?? "column"), columns: Number(o.columns ?? 2), gap: Number(o.gap ?? 16) }, children } as Json, boxDs(null)) as unknown as BWidget;
  }
  const carry = (bw: BWidget): BWidget => ({ ...bw, props: withDs({ ...((bw.props ?? {}) as Json) }, dsOf(n)) } as BWidget);
  if (source) {
    const f = forward(source);
    // The id is the page's: a part put on the page twice gets its own id there (insertWidgets).
    if (!f || n.type === "proposal-block" || sameContent(f, n)) return carry({ ...clone(source), id: n.id });
    return carry({ ...clone(source), id: n.id, props: { ...(source.props as Json), ...propsOf(n) } } as BWidget);
  }
  return carry({ id: n.id, kind: kindOf(n), props: propsOf(n) } as BWidget);
}

function kindOf(n: WidgetNode): string {
  switch (n.type) {
    case "heading": return "heading";
    case "text": case "data-field": return "paragraph";
    case "image": return "image";
    case "spacer": return "spacer";
    case "divider": return "divider";
    case "page-break": return "page_break";
    case "button": return "button";
    case "icon-list": return "list";
    case "totals": return "totals";
    case "signature": return "signature";
    case "line-items": return "priced_line";
    default: return "paragraph";
  }
}

const str = (v: SlotValue | undefined) => (v === null || v === undefined || typeof v === "object" ? "" : String(v));

function propsOf(n: WidgetNode): Json {
  const c = n.content ?? {};
  switch (n.type) {
    case "heading": {
      const lv = String(n.options?.level ?? "h2");
      return { text: str(c.text), level: lv === "h1" ? 1 : lv === "h3" ? 3 : 2 };
    }
    case "text": return { text: htmlToParagraph(c.body) };
    case "data-field": return { text: [str(c.label), str(c.text)].filter(Boolean).join(": ") };
    case "image": {
      const img = (c.image ?? {}) as { src?: string; alt?: string; width?: number };
      return { src: img.src ?? "", alt: img.alt ?? "", ...(img.width ? { width: img.width } : {}), ...(c.caption ? { caption: str(c.caption) } : {}) };
    }
    case "spacer": return { height: Number(n.options?.height) || 24 };
    case "button": return { label: str(c.label), url: (c.link as { href?: string } | null)?.href ?? "#" };
    case "icon-list": return { items: (Array.isArray(c.items) ? c.items : []).map((r) => str((r as Json).text as SlotValue)) };
    case "totals": {
      const out: Json = {};
      if (n.options?.taxRatePercent !== undefined && n.options.taxRatePercent !== "") { out.tax_mode = "document"; out.tax_rate = Number(n.options.taxRatePercent); }
      if (Number(n.options?.discountPercent)) out.discountPercent = Number(n.options!.discountPercent);
      return out;
    }
    case "signature": return { heading: str(c.heading), body: str(c.body), ...(c.signedName ? { signedName: str(c.signedName) } : {}) };
    default: return { text: str(c.text) || str(c.body) };
  }
}

/* ── Sections and the document ──────────────────────────────────────────── */

/** The proposal section's own fields, without its columns. */
function sectionSource(s: BSection): Json {
  // `columns: null` holds the key's PLACE, so the section saved back
  // serialises to the same bytes (JSON keeps insertion order).
  return clone({ ...(s as unknown as Json), columns: null }) as Json;
}

export function fromBuilderDocument(bd: BuilderDocument, o: { id?: string; title?: string } = {}): DesignDoc {
  const sections: Section[] = (bd.sections ?? []).map((s) => {
    const cols: Column[] = (s.columns ?? []).map((c) => ({ id: c.id, widgets: (c.widgets ?? []).map(widgetFrom), ext: { source: clone({ ...c, widgets: null }) } }));
    const out: Section = {
      id: s.id,
      label: s.label,
      width: s.width === "full" ? "full" : s.width === "narrow" ? "narrow" : "contained",
      columns: cols.length ? cols : [{ id: `${s.id}-c1`, widgets: [] }],
      ext: { source: sectionSource(s) },
    };
    if (s.visibility && s.visibility !== "customer") out.audience = "internal";
    if (s.numbered) out.numbered = true;
    if (s.pageBreakBefore) out.pageBreakBefore = true;
    if (s.theme === "dark") out.invert = true;
    const ds = (s as unknown as Json)._ds as DsCarry | undefined;
    if (ds?.style) out.style = clone(ds.style);
    return out;
  });
  return {
    schema: "ia-design", version: 1, mode: "document",
    id: o.id ?? "document", title: o.title ?? "Document",
    size: { name: "letter", width: 8.5, height: 11, unit: "in", margin: 0.75 },
    // Classic: white paper and the brand's color on headings, like the proposal it came from.
    theme: { skin: "signal", scheme: "light", preset: "classic", useBrandColors: true },
    sections,
    ext: { settings: clone(bd.settings) },
  };
}

export function toBuilderDocument(dd: DesignDoc): BuilderDocument {
  const settings = (dd.ext?.settings as BuilderDocument["settings"] | undefined) ?? { style: "plain" };
  const sections = dd.sections.map((s): BSection => {
    const src = (s.ext?.source ?? null) as Json | null;
    const widgetsOf = (c: Column): BWidget[] => c.widgets.flatMap((w) => (w.type === "line-items" && !w.ext?.source ? lineItemWidgets(w) : [widgetTo(w)]));
    const columns = s.columns.map((c) => {
      const csrc = (c.ext?.source ?? null) as Json | null;
      const base: Json = csrc ? { ...clone(csrc) } : { id: c.id, widgets: null };
      return { ...base, id: c.id, widgets: widgetsOf(c) } as unknown as BSection["columns"][number];
    });
    const sds: DsCarry | null = s.style && Object.keys(s.style).length ? { style: clone(s.style) } : null;
    if (src) return withDs({ ...clone(src), id: s.id, columns } as Json, sds) as unknown as BSection;
    const layout = Math.max(1, Math.min(3, columns.length)) as 1 | 2 | 3;
    return withDs({
      id: s.id, label: s.label, numbered: !!s.numbered, layout, width: s.width === "full" ? "full" : s.width === "narrow" ? "narrow" : "contained",
      background: "", headingFont: "", padding: 24, theme: s.invert ? "dark" : "light", recommended: false,
      pageBreakBefore: !!s.pageBreakBefore, visibility: s.audience === "internal" ? "internal" : "customer",
      columns: layout === columns.length ? columns : [{ id: columns[0]?.id ?? `${s.id}-c1`, widgets: columns.flatMap((c) => c.widgets) }],
    } as Json, sds) as unknown as BSection;
  });
  return { v: 2, settings: clone(settings), sections };
}

/** A Documents-mode line-items widget is one priced line per row on the proposal side. */
export function lineItemWidgets(w: WidgetNode): BWidget[] {
  const rows = Array.isArray(w.content.items) ? (w.content.items as Json[]) : [];
  return rows.map((r, i) => ({
    id: `${w.id}-l${i + 1}`,
    kind: "priced_line",
    props: {
      name: String(r.name ?? ""),
      ...(r.description ? { description: String(r.description) } : {}),
      quantity: Number(r.quantity ?? 1) || 0,
      unit_price: Number(r.unit_price ?? 0) || 0,
      ...(r.cadence ? { cadence: String(r.cadence) } : {}),
    },
  } as unknown as BWidget));
}
