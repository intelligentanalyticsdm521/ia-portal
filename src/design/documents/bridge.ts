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
import type { Column, DesignDoc, Section, SlotValue, StyleSet, WidgetNode } from "../schema";
import type { ElementStyle } from "../../builder/style";
import { designFromElement, elementFromDesign, sectionDesignStyle, sectionFromDesign, type StyleMapOpts } from "../styleMap";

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
export function forward(w: BWidget): Pick<WidgetNode, "type" | "content" | "options"> | null {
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

export function sameContent(a: Pick<WidgetNode, "content" | "options">, b: Pick<WidgetNode, "content" | "options">): boolean {
  return JSON.stringify(a.content) === JSON.stringify(b.content) && JSON.stringify(a.options ?? {}) === JSON.stringify(b.options ?? {});
}

/** A proposal box's layout as the engine Box's options. */
export function boxOptions(w: BWidget): Record<string, string | number> {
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

/**
 * WHAT DOCUMENT STUDIO ADDS THAT A PROPOSAL WIDGET HAS NO FIELD FOR (one
 * Creative Studio, 11 Nov 2026): the Style tab's look and the name the author
 * gave it in Structure. It rides on the proposal widget as `_ds` (props for a
 * widget, the node itself for a box), so a proposal saved from Document
 * Studio and opened again comes back exactly as it was left.
 *
 * THE LOOK ALSO REACHES THE CUSTOMER (11 Nov 2026, loose end 2: "Style-tab
 * changes in Document Studio don't reach the customer's copy or the PDF").
 * A Style-tab change is written into the proposal widget's, box's, column's
 * and section's OWN style (design/styleMap.ts: the 11.8 ElementStyle the
 * customer's page, the sent email and oliver-api's PDF already read), so the
 * document the studio edits is the document the customer gets. `_ds` keeps
 * the whole look for the studio (hover and effects have no stored field).
 * A document nobody restyled is not touched: no `_ds`, the same bytes.
 */
interface DsCarry { style?: WidgetNode["style"]; label?: string }

function withDs<T extends Json>(holder: T, ds: DsCarry | null): T {
  const out = { ...holder } as Json;
  if (ds) out._ds = ds; else delete out._ds;
  return out as T;
}

/** A box's layout keys live in its style; the Box's options say them, never the Style tab. */
const BOX_SKIP: StyleMapOpts = { skip: ["gap"] };

function dsOfStored(w: BWidget, box: boolean): DsCarry | undefined {
  const ds = box ? (w as unknown as Json)._ds : ((w.props ?? {}) as Json)._ds;
  return ds && typeof ds === "object" ? (ds as DsCarry) : undefined;
}

/** The look a stored widget opens with in the Style tab: its `_ds` look, else its own style. */
export function openedLook(w: BWidget, box: boolean): StyleSet | undefined {
  const ds = dsOfStored(w, box);
  if (ds?.style) return ds.style;
  return designFromElement((w as unknown as { style?: ElementStyle }).style, box ? BOX_SKIP : {});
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
    const look = openedLook(w, true);
    if (look) node.style = clone(look);
    const label = dsOfStored(w, true)?.label;
    return label ? { ...node, label } : node;
  }
  const f = forward(w);
  const ext = { source: clone(w) };
  const look = openedLook(w, false);
  const label = dsOfStored(w, false)?.label;
  const node: WidgetNode = f ? { id: w.id, ...f, ext } : { id: w.id, type: "proposal-block", content: { kind: w.kind }, ext };
  return { ...node, ...(look ? { style: clone(look) } : {}), ...(label ? { label } : {}) };
}

/**
 * The Style tab's look onto a stored widget or box. Untouched when the look is
 * the one it opened with and nothing rode in `_ds`; otherwise the stored style
 * says the look (styleMap.elementFromDesign, only the keys that changed) and
 * `_ds` keeps the look whole for the studio.
 */
function lookOnto(out: Json, n: WidgetNode, source: BWidget | null, box: boolean, o: StyleMapOpts): DsCarry | null {
  const srcDs = source ? dsOfStored(source, box) : undefined;
  const opened = source ? openedLook(source, box) : undefined;
  const want = n.style && Object.keys(n.style).length ? n.style : undefined;
  const ds: DsCarry = {};
  if (!srcDs?.style && JSON.stringify(want ?? null) === JSON.stringify(opened ?? null)) {
    // Not restyled: the stored widget keeps its own style and bytes.
  } else {
    const style = elementFromDesign(want, (out.style ?? undefined) as ElementStyle | undefined, { ...o, ...(box ? BOX_SKIP : {}) });
    if (style && Object.keys(style).length) out.style = style; else delete out.style;
    if (want) ds.style = clone(want);
  }
  if (n.label) ds.label = n.label;
  return Object.keys(ds).length ? ds : null;
}

/** The engine widget as a proposal widget: the source when nothing changed, else the source patched. */
export function widgetTo(n: WidgetNode, o: StyleMapOpts = {}): BWidget {
  const source = (n.ext?.source ?? null) as BWidget | null;
  if (n.type === "group") {
    const children = (n.children ?? []).flatMap((c) => (c.type === "line-items" && !c.ext?.source ? lineItemWidgets(c) : [widgetTo(c, o)]));
    let out: Json;
    if (source) {
      const same = JSON.stringify(boxOptions(source)) === JSON.stringify(n.options ?? {});
      out = { ...clone(source as unknown as Json), id: n.id, children } as Json;
      if (!same) {
        const op = n.options ?? {};
        out.style = { ...((source as unknown as { style?: Json }).style ?? {}), direction: String(op.direction ?? "column"), columns: Number(op.columns ?? 3), gap: Number(op.gap ?? 16), alignItems: String(op.align ?? "stretch"), justify: String(op.justify ?? "start") };
      }
    } else {
      const op = n.options ?? {};
      out = { id: n.id, kind: "container", props: {}, style: { direction: String(op.direction ?? "column"), columns: Number(op.columns ?? 2), gap: Number(op.gap ?? 16) }, children } as Json;
    }
    return withDs(out, lookOnto(out, n, source, true, o)) as unknown as BWidget;
  }
  const finish = (bw: BWidget): BWidget => {
    const out = { ...(bw as unknown as Json) } as Json;
    const ds = lookOnto(out, n, source, false, o);
    return { ...out, props: withDs({ ...((out.props ?? {}) as Json) }, ds) } as unknown as BWidget;
  };
  if (source) {
    const f = forward(source);
    // The id is the page's: a part put on the page twice gets its own id there (insertWidgets).
    if (!f || n.type === "proposal-block" || sameContent(f, n)) return finish({ ...clone(source), id: n.id });
    return finish({ ...clone(source), id: n.id, props: { ...(source.props as Json), ...propsOf(n) } } as BWidget);
  }
  return finish({ id: n.id, kind: kindOf(n), props: propsOf(n) } as BWidget);
}

export function kindOf(n: WidgetNode): string {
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

export function propsOf(n: WidgetNode): Json {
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
    const cols: Column[] = (s.columns ?? []).map((c) => {
      const col: Column = { id: c.id, widgets: (c.widgets ?? []).map(widgetFrom), ext: { source: clone({ ...c, widgets: null }) } };
      const look = designFromElement((c as unknown as { style?: ElementStyle }).style);
      if (look) col.style = look;
      return col;
    });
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
    const look = openedSectionLook(s);
    if (look) out.style = clone(look);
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

/** The look a stored section opens with: its `_ds` look, else its background and own style. */
function openedSectionLook(s: BSection): StyleSet | undefined {
  const ds = (s as unknown as Json)._ds as DsCarry | undefined;
  if (ds?.style) return ds.style;
  return sectionDesignStyle(s as unknown as { background?: string; style?: ElementStyle });
}

/**
 * The design document as a proposal document. `o` resolves the Style tab's
 * brand colors and fonts ("@primary", "heading") for the stored style; the
 * studio passes its theme's (ProposalStudio). Without it a token is dropped.
 */
export function toBuilderDocument(dd: DesignDoc, o: StyleMapOpts = {}): BuilderDocument {
  const settings = (dd.ext?.settings as BuilderDocument["settings"] | undefined) ?? { style: "plain" };
  const sections = dd.sections.map((s): BSection => {
    const src = (s.ext?.source ?? null) as Json | null;
    const widgetsOf = (c: Column): BWidget[] => c.widgets.flatMap((w) => (w.type === "line-items" && !w.ext?.source ? lineItemWidgets(w) : [widgetTo(w, o)]));
    const columns = s.columns.map((c) => {
      const csrc = (c.ext?.source ?? null) as Json | null;
      const base: Json = csrc ? { ...clone(csrc) } : { id: c.id, widgets: null };
      const out: Json = { ...base, id: c.id, widgets: widgetsOf(c) };
      const opened = designFromElement((csrc?.style ?? undefined) as ElementStyle | undefined);
      if (JSON.stringify(c.style ?? null) !== JSON.stringify(opened ?? null)) {
        const style = elementFromDesign(c.style, (csrc?.style ?? undefined) as ElementStyle | undefined, o);
        if (style) out.style = style; else delete out.style;
      }
      return out as unknown as BSection["columns"][number];
    });
    const want = s.style && Object.keys(s.style).length ? s.style : undefined;
    // The section's look: untouched when it is what it opened with and nothing rode in _ds.
    const look = (holder: Json): DsCarry | null => {
      const srcDs = (src?._ds ?? undefined) as DsCarry | undefined;
      const opened = src ? openedSectionLook(src as unknown as BSection) : undefined;
      if (!srcDs?.style && JSON.stringify(want ?? null) === JSON.stringify(opened ?? null)) return null;
      const r = sectionFromDesign(want, { background: String(holder.background ?? ""), style: (holder.style ?? undefined) as ElementStyle | undefined }, o);
      holder.background = r.background;
      if (r.style && Object.keys(r.style).length) holder.style = r.style; else delete holder.style;
      return want ? { style: clone(want) } : null;
    };
    if (src) {
      const out = { ...clone(src), id: s.id, columns } as Json;
      return withDs(out, look(out)) as unknown as BSection;
    }
    const layout = Math.max(1, Math.min(3, columns.length)) as 1 | 2 | 3;
    const out: Json = {
      id: s.id, label: s.label, numbered: !!s.numbered, layout, width: s.width === "full" ? "full" : s.width === "narrow" ? "narrow" : "contained",
      background: "", headingFont: "", padding: 24, theme: s.invert ? "dark" : "light", recommended: false,
      pageBreakBefore: !!s.pageBreakBefore, visibility: s.audience === "internal" ? "internal" : "customer",
      columns: layout === columns.length ? columns : [{ id: columns[0]?.id ?? `${s.id}-c1`, widgets: columns.flatMap((c) => c.widgets) }],
    };
    return withDs(out, look(out)) as unknown as BSection;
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

/* ── What a document cannot keep (18 Nov 2026) ─────────────────────────────
   Brandon in Document Studio: "the heading widget I can't edit the font size
   I can only pick small through extra large" and, on the Style tab, "none of
   that changes anything". `propsOf` above is everything a Documents-mode
   widget keeps when the proposal is saved, and so everything the customer's
   page and the PDF can print. These engine slots and options are NOT in it:
   they changed the canvas and were dropped on save. In Document Studio they
   are not offered (DesignBuilder `documentDef`); the Heading's size is the
   Style tab's px Size, with the presets beside it (DesignBuilder). */
export const DOCUMENT_UNSTORED: Readonly<Record<string, readonly string[]>> = {
  heading: ["link", "highlight", "size", "hlLook", "hlFrom", "hlVia", "hlTo", "hlAngle", "hlLine", "hlDraw", "hlWipe", "effect", "effectColor", "curve", "curveAmount"],
  image: ["link", "signals", "sigX", "sigY", "sigEvery", "sigFlare", "sigGlow", "fit", "ratio", "height", "lightbox", "cropShape", "zoom", "panX", "panY", "straighten", "flipH", "flipV", "brightness", "contrast", "saturation", "warmth", "tint", "tintAmount", "blur", "clarity", "vignette"],
  button: ["icon", "variant", "size", "iconPosition", "iconGap", "iconSize"],
  divider: ["text", "icon", "weight", "lineStyle", "lineColor", "width", "align", "gap"],
  spacer: ["unit"],
  "icon-list": ["inline", "iconSize", "gap"],
};

/** Heading levels a document keeps: H1, H2 and H3 (H4 to H6 and Paragraph were saved as H2). */
export const DOCUMENT_HEADING_LEVELS = ["h1", "h2", "h3"] as const;

/** A widget's definition as Document Studio offers it: without what a document cannot keep. */
export function documentDef<D extends { type: string; slots: Record<string, unknown>; options?: Record<string, { choices?: { value: string }[] }>; parts?: Record<string, unknown> }>(def: D): D {
  const drop = DOCUMENT_UNSTORED[def.type];
  const slots = drop ? Object.fromEntries(Object.entries(def.slots).filter(([k]) => !drop.includes(k))) : def.slots;
  let options = def.options && drop ? Object.fromEntries(Object.entries(def.options).filter(([k]) => !drop.includes(k))) : def.options;
  if (def.type === "heading" && options?.level) {
    options = { ...options, level: { ...options.level, choices: (options.level.choices ?? []).filter((c) => (DOCUMENT_HEADING_LEVELS as readonly string[]).includes(c.value)) } };
  }
  // Style per part (a heading's highlighted words, a list's icons) is not kept either.
  return { ...def, slots, ...(options ? { options } : {}), ...(drop && def.parts ? { parts: undefined } : {}) };
}
