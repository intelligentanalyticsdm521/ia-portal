/**
 * design/wordpress/bridge.ts — a WordPress page in Website Studio (the one
 * Design Studio, its WordPress config; 11 Nov 2026, loose end 1).
 *
 * A WordPress page is what arion-api reads off the client's own website: an
 * ordered list of ARION sections, each a server-built archetype (a hero, your
 * prices) carrying its Elementor node, or a free "Words and pictures" section
 * whose blocks are content widgets. builder/adapters/website/siteModel.ts
 * turns that list into a BuilderDocument and back (toDocument / toPayload /
 * toDraftPayload); this module turns that BuilderDocument into the design
 * document Website Studio edits, and back, so the WordPress round trip stays
 * exactly the one arion-api already publishes:
 *
 *   fromSitePage(bd)   every section, column and widget keeps its id; the
 *                      original rides in `ext.source` (the node, the fields,
 *                      the lock);
 *   toSitePage(dd)     the BuilderDocument again; untouched, deep-equal.
 *
 * Where the engine does the same job it draws the widget itself (heading,
 * text, image, button, divider, spacer, list, box); a section's own part
 * (`site_*`) and the website kinds the engine has no widget for are drawn by
 * the website renderer through the `wp-block` widget (design/wordpress/widgets.ts).
 *
 * The Style tab's look is written into the stored style (design/styleMap.ts):
 * a block's `__style` and a section's box, which arion-api publishes as
 * Elementor settings, and a section's background field.
 *
 * A page is made of sections (arion-api's rule): a section's own part stays
 * alone in its section, and anything else put beside it moves into a section
 * of its own after it (normalizeSitePage). A section made here has no
 * Elementor node yet; the studio host asks arion-api to build one before a
 * save (WebsitePageStudio ensureNodes).
 */
import { makeContainer, makeSection, type BuilderDocument, type Section as BSection, type Widget as BWidget } from "../../builder/model";
import { withLayer, type ElementStyle } from "../../builder/style";
import { boxOptions, htmlToParagraph, paragraphToHtml, sameContent } from "../documents/bridge";
import { designFromElement, elementFromDesign, sectionDesignStyle, sectionFromDesign, type StyleMapOpts } from "../styleMap";
import { DEFAULT_THEME, type Column, type DesignDoc, type DesignSite, type Section, type StyleSet, type ThemeRef, type WidgetNode } from "../schema";

type Json = Record<string, unknown>;
const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The design widget that draws a website block the engine has no widget for. */
export const WP_BLOCK = "wp-block";
/** A box's layout keys live in its style; the Box's options say them. */
const BOX: StyleMapOpts = { skip: ["gap"] };

const isSitePart = (kind: string) => kind.startsWith("site_");

/* ── One widget ─────────────────────────────────────────────────────────── */

const str = (v: unknown) => (v === null || v === undefined || typeof v === "object" ? "" : String(v));

/**
 * What the engine draws for a website block it has its own widget for. The
 * website kinds' own props (builder/registry.ts defaults, the props arion-api
 * publishes): heading text + level, paragraph text, image `image`, button
 * `text` + `link`, spacer `space`, list `items`.
 */
export function wpForward(w: BWidget): Pick<WidgetNode, "type" | "content" | "options"> | null {
  const p = (w.props ?? {}) as Json;
  switch (w.kind) {
    case "heading": {
      const n = Math.round(Number(p.level));
      const level = n >= 1 && n <= 6 ? n : 2;
      return { type: "heading", content: { text: str(p.text) }, options: { level: `h${level}` } };
    }
    case "paragraph": return { type: "text", content: { body: paragraphToHtml(p.text) } };
    case "image": return str(p.image) ? { type: "image", content: { image: { src: str(p.image), alt: str(p.alt) }, ...(p.caption ? { caption: str(p.caption) } : {}) } } : null;
    case "button": return { type: "button", content: { label: str(p.text), link: { href: str(p.link) || "#" } } };
    case "divider": return { type: "divider", content: {} };
    case "spacer": return { type: "spacer", content: {}, options: { height: Number(p.space) || 50 } };
    case "list": {
      const raw = Array.isArray(p.items) ? (p.items as unknown[]) : [];
      // Items that are more than words (an icon, a link each) are drawn by the website renderer.
      if (raw.some((x) => x !== null && typeof x === "object")) return null;
      return { type: "icon-list", content: { items: raw.map((x) => ({ text: str(x), icon: "dot" })) } };
    }
    default: return null;
  }
}

/** The engine widget's words as the website block's own props. */
function wpPropsOf(n: WidgetNode): Json {
  const c = n.content ?? {};
  switch (n.type) {
    case "heading": { const lv = Number(String(n.options?.level ?? "h2").slice(1)) || 2; return { text: str(c.text), level: lv, header_size: `h${lv}` }; }
    case "text": return { text: htmlToParagraph(c.body) };
    case "image": { const img = (c.image ?? {}) as { src?: string; alt?: string }; return { image: img.src ?? "", alt: img.alt ?? "", ...(c.caption ? { caption: str(c.caption) } : {}) }; }
    case "button": return { text: str(c.label), link: (c.link as { href?: string } | null)?.href ?? "" };
    case "spacer": return { space: Number(n.options?.height) || 50 };
    case "icon-list": return { items: (Array.isArray(c.items) ? c.items : []).map((r) => str((r as Json).text)) };
    default: return { text: str(c.text) || htmlToParagraph(c.body) };
  }
}

function wpKindOf(n: WidgetNode): string {
  switch (n.type) {
    case "heading": return "heading";
    case "image": return "image";
    case "button": return "button";
    case "divider": return "divider";
    case "spacer": return "spacer";
    case "icon-list": return "list";
    default: return "paragraph";
  }
}

function lookOf(w: BWidget, box: boolean): StyleSet | undefined {
  return designFromElement((w as unknown as { style?: ElementStyle }).style, box ? BOX : {});
}

export function wpWidgetFrom(w: BWidget): WidgetNode {
  const kids = (w as unknown as { children?: BWidget[] }).children;
  if (w.kind === "container" && Array.isArray(kids)) {
    const node: WidgetNode = {
      id: w.id, type: "group", content: {}, options: boxOptions(w),
      children: kids.map(wpWidgetFrom),
      ext: { source: clone({ ...(w as unknown as Json), children: null }) },
    };
    const look = lookOf(w, true);
    return look ? { ...node, style: look } : node;
  }
  const ext = { source: clone(w) };
  if (isSitePart(w.kind)) return { id: w.id, type: WP_BLOCK, content: { kind: w.kind }, ext };
  const f = wpForward(w);
  const node: WidgetNode = f ? { id: w.id, ...f, ext } : { id: w.id, type: WP_BLOCK, content: { kind: w.kind }, ext };
  const look = lookOf(w, false);
  return look ? { ...node, style: look } : node;
}

/** The look onto a stored block: untouched unless the Style tab changed it. */
function restyle(out: Json, n: WidgetNode, source: BWidget | null, box: boolean, o: StyleMapOpts) {
  const opened = source ? lookOf(source, box) : undefined;
  const want = n.style && Object.keys(n.style).length ? n.style : undefined;
  if (same(want, opened)) return;
  const style = elementFromDesign(want, (out.style ?? undefined) as ElementStyle | undefined, { ...o, ...(box ? BOX : {}) });
  if (style && Object.keys(style).length) out.style = style; else delete out.style;
}

export function wpWidgetTo(n: WidgetNode, o: StyleMapOpts = {}): BWidget {
  const source = (n.ext?.source ?? null) as BWidget | null;
  if (n.type === "group") {
    const children = (n.children ?? []).map((c) => wpWidgetTo(c, o));
    let out: Json;
    if (source) {
      out = { ...clone(source as unknown as Json), id: n.id, children };
      if (!same(boxOptions(source), n.options ?? {})) {
        const op = n.options ?? {};
        out.style = { ...((source as unknown as { style?: Json }).style ?? {}), direction: String(op.direction ?? "column"), columns: Number(op.columns ?? 3), gap: Number(op.gap ?? 16), alignItems: String(op.align ?? "stretch"), justify: String(op.justify ?? "start") };
      }
    } else {
      const op = n.options ?? {};
      out = { ...makeContainer({ direction: String(op.direction ?? "column") as "row" | "column" | "grid", columns: Number(op.columns ?? 2), gap: Number(op.gap ?? 16) }, children), id: n.id } as unknown as Json;
    }
    restyle(out, n, source, true, o);
    return out as unknown as BWidget;
  }
  let out: Json;
  if (source) {
    const f = wpForward(source);
    out = !f || n.type === WP_BLOCK || sameContent(f, n)
      ? { ...clone(source as unknown as Json), id: n.id }
      : { ...clone(source as unknown as Json), id: n.id, props: { ...((source.props ?? {}) as Json), ...wpPropsOf(n) } };
  } else if (n.type === WP_BLOCK) {
    out = { id: n.id, kind: str(n.content?.kind) || "paragraph", props: {} };
  } else {
    out = { id: n.id, kind: wpKindOf(n), props: wpPropsOf(n) };
  }
  restyle(out, n, source, false, o);
  return out as unknown as BWidget;
}

/* ── Sections and the page ──────────────────────────────────────────────── */

function sectionSource(s: BSection): Json {
  // `columns: null` holds the key's place, so a section saved back serialises to the same bytes.
  return clone({ ...(s as unknown as Json), columns: null }) as Json;
}

function sectionLook(s: BSection): StyleSet | undefined {
  return sectionDesignStyle(s as unknown as { background?: string; style?: ElementStyle });
}

/** One stored section as a design section (exported for the host's inserts). */
export function wpSectionFrom(s: BSection): Section {
  const columns: Column[] = (s.columns ?? []).map((c) => ({
    id: c.id, widgets: (c.widgets ?? []).map(wpWidgetFrom), ext: { source: clone({ ...c, widgets: null }) },
  }));
  const out: Section = {
    id: s.id,
    label: s.label,
    width: s.width === "narrow" ? "narrow" : s.width === "contained" ? "contained" : "full",
    columns: columns.length ? columns : [{ id: `${s.id}-c1`, widgets: [] }],
    ext: { source: sectionSource(s) },
  };
  if (s.theme === "dark") out.invert = true;
  const look = sectionLook(s);
  if (look) out.style = look;
  return out;
}

export function fromSitePage(bd: BuilderDocument, o: { id?: string; title?: string; theme?: ThemeRef } = {}): DesignDoc {
  const theme = o.theme ?? { ...DEFAULT_THEME };
  return {
    schema: "ia-design", version: 1, mode: "website",
    id: o.id ?? "wordpress-page", title: o.title ?? "Page", theme,
    sections: (bd.sections ?? []).map(wpSectionFrom),
    ext: { settings: clone(bd.settings) },
  };
}

/** The page as Website Studio's work: one page, no site header or footer of its own (WordPress draws those). */
export function siteOfPage(bd: BuilderDocument, o: { title: string; name: string }): DesignSite {
  const theme = { ...DEFAULT_THEME };
  const page = fromSitePage(bd, { id: "wordpress-page", title: o.title, theme });
  return { schema: "ia-design-site", version: 1, id: "wordpress-page", name: o.name || "Your website", lang: "en-US", theme, header: [], footer: [], pages: [page] };
}

/** A design section as a stored section; a new one has no node yet (the host builds it). */
function wpSectionTo(s: Section, o: StyleMapOpts): BSection {
  const src = (s.ext?.source ?? null) as Json | null;
  const columns = s.columns.map((c) => {
    const csrc = (c.ext?.source ?? null) as Json | null;
    const base: Json = csrc ? { ...clone(csrc) } : { id: c.id, widgets: null };
    return { ...base, id: c.id, widgets: c.widgets.map((w) => wpWidgetTo(w, o)) } as unknown as BSection["columns"][number];
  });
  const want = s.style && Object.keys(s.style).length ? s.style : undefined;
  const holder: Json = src
    ? { ...clone(src), id: s.id, columns }
    : { ...makeSection({ id: s.id, label: s.label || "Words and pictures", width: "full", padding: 0, layout: 1 }), columns };
  if (!src && s.label) holder.label = s.label;
  const opened = src ? sectionLook(src as unknown as BSection) : undefined;
  if (!same(want, opened)) {
    const r = sectionFromDesign(want, { background: String(holder.background ?? ""), style: (holder.style ?? undefined) as ElementStyle | undefined }, o);
    holder.background = r.background;
    if (r.style && Object.keys(r.style).length) holder.style = r.style; else delete holder.style;
  }
  return fitColumns(holder as unknown as BSection);
}

/**
 * A free section holds one to three columns (arion-api's `layout`). More than
 * three: one column holding a row Box with a cell per column, the shape
 * arion-api's buildContentBox publishes (the same one the older builder made
 * for "Select your structure").
 */
function fitColumns(s: BSection): BSection {
  const n = s.columns.length;
  if (n >= 1 && n <= 3) return { ...s, layout: n as 1 | 2 | 3 };
  if (n === 0) return { ...s, layout: 1, columns: [{ id: `${s.id}-c1`, widgets: [] }] };
  const cells = s.columns.map((c) => makeContainer(undefined, c.widgets));
  const row = makeContainer(withLayer({ direction: "row", gap: 16 }, "desktop", { columnWidths: s.columns.map(() => 1 / n) }), cells);
  return { ...s, layout: 1, columns: [{ id: s.columns[0].id, widgets: [row] }] };
}

/**
 * A PAGE IS MADE OF SECTIONS. A section's own part (`site_*`) is alone in its
 * section; anything put beside it, and a part dragged into another section,
 * moves into a section of its own, in order. Untouched pages come back as
 * they were (every section already obeys this).
 */
export function normalizeSitePage(bd: BuilderDocument): BuilderDocument {
  const out: BSection[] = [];
  for (const s of bd.sections) {
    const all = s.columns.flatMap((c) => c.widgets);
    const parts = all.filter((w) => isSitePart(w.kind));
    if (!parts.length || (parts.length === 1 && all.length === 1)) { out.push(s); continue; }
    // The section's own part stays where it was, with the section's node, look and fields.
    const own = parts[0];
    out.push({ ...s, layout: 1, columns: [{ ...s.columns[0], widgets: [own] }] });
    let loose: BWidget[] = [];
    const flush = () => {
      if (!loose.length) return;
      out.push(makeSection({ id: `${s.id}-x${out.length}`, label: "Words and pictures", width: "full", padding: 0, layout: 1, columns: [{ id: `${s.id}-x${out.length}-c1`, widgets: loose }] }));
      loose = [];
    };
    for (const w of all) {
      if (w === own) continue;
      if (isSitePart(w.kind)) {
        flush();
        out.push(makeSection({ id: `${s.id}-p${out.length}`, label: s.label, width: "full", padding: 0, layout: 1, columns: [{ id: `${s.id}-p${out.length}-c1`, widgets: [w] }] }));
      } else loose.push(w);
    }
    flush();
  }
  return out.length === bd.sections.length && out.every((s, i) => s === bd.sections[i]) ? bd : { ...bd, sections: out };
}

/** The design page as the BuilderDocument siteModel publishes. */
export function toSitePage(dd: DesignDoc, o: StyleMapOpts = {}): BuilderDocument {
  const settings = (dd.ext?.settings as BuilderDocument["settings"] | undefined) ?? { style: "site" };
  return normalizeSitePage({ v: 2, settings: clone(settings), sections: dd.sections.map((s) => wpSectionTo(s, o)) });
}
