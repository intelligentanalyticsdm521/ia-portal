/**
 * design/tabPanels.ts: Tabs that hold widgets (G10, getida.ai design call, Brandon 12 Nov 2026:
 * "Build tabs that hold widgets first"), as Elementor's Nested Tabs.
 *
 * A Tabs widget holds its panels as `children`: one Container (`group`) per tab, so every widget,
 * every drop, the Structure panel and the Container's own layout controls work inside a tab as
 * anywhere else. Each tab row in `content.items` names its panel by id (`panel`), so reordering,
 * adding and removing tabs in the list keeps each panel with its tab; a row whose panel is missing
 * falls back to the panel in the same place.
 *
 * A Tabs widget WITHOUT `children` is the words-only Tabs every design had before (each tab's
 * panel is rich text, `items[].body`), compiled byte for byte as before. New Tabs hold widgets.
 *
 * PURE: no React, no DOM.
 */
import type { SlotRecord, WidgetNode } from "./schema";

/** Makes a fresh id with this prefix (editOps passes freshId over the whole site). */
export type NewId = (prefix: string) => string;

/**
 * The widgets whose panels hold widgets, each with the list whose rows own the panels (26 Nov 2026):
 * Tabs (its tabs), a Carousel whose slides hold widgets (Elementor's nested Carousel: its slides), and
 * Off-canvas (ONE panel and no list: the panel is the widget's own and never goes).
 */
const PANEL_LIST: Readonly<Record<string, string | null>> = { tabs: "items", carousel: "slides", "off-canvas": null };
const isHolder = (type: string) => Object.prototype.hasOwnProperty.call(PANEL_LIST, type);

/** The content list whose rows own this widget's panels ("items", "slides"), or null (no list, or not a holder). */
export function panelListKey(w: Pick<WidgetNode, "type"> | null | undefined): string | null {
  return w && isHolder(w.type) ? PANEL_LIST[w.type] : null;
}

const rows = (w: WidgetNode): SlotRecord[] => { const k = panelListKey(w); const v = k ? w.content?.[k] : null; return Array.isArray(v) ? (v as SlotRecord[]) : []; };
const withRows = (w: WidgetNode, items: SlotRecord[]): WidgetNode["content"] => { const k = panelListKey(w); return k ? { ...w.content, [k]: items } : w.content; };

/** True when this widget's panels hold widgets (a Tabs, a Carousel or an Off-canvas that has `children`). */
export function holdsWidgets(w: WidgetNode | null | undefined): boolean {
  return !!w && isHolder(w.type) && Array.isArray(w.children);
}

/** The Container that is tab `i`'s panel: the one its row names, else the one in the same place. */
export function panelFor(w: WidgetNode, i: number): WidgetNode | null {
  const kids = (w.children ?? []).filter((c) => c.type === "group");
  const named = rows(w)[i]?.panel;
  const byId = typeof named === "string" ? kids.find((c) => c.id === named) : undefined;
  return byId ?? kids[i] ?? null;
}

/** An empty panel, optionally holding a Text widget with these words. */
function newPanel(newId: NewId, body?: string, prefix = "tab-panel"): WidgetNode {
  const id = newId(prefix);
  const kids: WidgetNode[] = body && body.trim() ? [{ id: newId("text"), type: "text", content: { body } }] : [];
  return { id, type: "group", content: {}, options: { direction: "column" }, children: kids };
}

const escWords = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plainWords = (html: string) => html.replace(/<\/(p|div|li|h[1-6])>/gi, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** A slide's panel: its picture, its title and its words as an Image, a Heading and a Text widget. */
function slidePanel(newId: NewId, r: SlotRecord): WidgetNode {
  const p = newPanel(newId, undefined, "slide");
  const kids: WidgetNode[] = [];
  if (r.image && typeof r.image === "object") kids.push({ id: newId("image"), type: "image", content: { image: r.image } });
  if (typeof r.title === "string" && r.title.trim()) kids.push({ id: newId("heading"), type: "heading", content: { text: r.title }, options: { level: "h3" } });
  if (typeof r.body === "string" && r.body.trim()) kids.push({ id: newId("text"), type: "text", content: { body: `<p>${escWords(r.body)}</p>` } });
  return { ...p, children: kids };
}

/**
 * Keep the panels in step with the tab rows after the list changed: every row names a panel of its
 * own (a new or duplicated row gets a new empty one), a panel whose row was removed goes, and the
 * panels sit in the rows' order. Anything that is not a Container is left out (only panels live here).
 */
export function syncTabPanels(w: WidgetNode, newId: NewId): WidgetNode {
  if (!holdsWidgets(w) || !panelListKey(w)) return w;
  const kids = (w.children ?? []).filter((c) => c.type === "group");
  const used = new Set<string>();
  const panels: WidgetNode[] = [];
  const items = rows(w).map((r, i) => {
    const named = typeof r.panel === "string" ? kids.find((c) => c.id === r.panel && !used.has(c.id)) : undefined;
    // A row with no panel name (made before names, or by hand) takes the unclaimed panel in its place.
    const fallback = r.panel === undefined && kids[i] && !used.has(kids[i].id) && !rows(w).some((x) => x.panel === kids[i].id) ? kids[i] : undefined;
    const p = named ?? fallback ?? newPanel(newId, undefined, w.type === "carousel" ? "slide" : "tab-panel");
    used.add(p.id);
    panels.push(p);
    const { body: _b, ...rest } = r;
    void _b;
    if (w.type === "carousel") delete rest.image;
    return { ...rest, panel: p.id } as SlotRecord;
  });
  return { ...w, content: withRows(w, items), children: panels };
}

/** Words to widgets: each tab's words become a Text widget in its own Container (a slide's picture, title and words: an Image, a Heading, a Text). Nothing is lost. */
export function tabsToWidgets(w: WidgetNode, newId: NewId): WidgetNode {
  if (!panelListKey(w) || holdsWidgets(w)) return w;
  const slide = w.type === "carousel";
  const panels: WidgetNode[] = [];
  const items = rows(w).map((r) => {
    const p = slide ? slidePanel(newId, r) : newPanel(newId, typeof r.body === "string" ? r.body : "");
    panels.push(p);
    const { body: _b, ...rest } = r;
    void _b;
    if (slide) delete rest.image;
    return { ...rest, panel: p.id } as SlotRecord;
  });
  return { ...w, content: withRows(w, items), children: panels };
}

/**
 * Widgets to words: each panel's Text widgets become that tab's words (a slide: its first Image is the
 * picture, its first Heading the title, its Text widgets the words). Other widgets cannot be words;
 * `lost` counts them so the panel can say so (Undo brings them back).
 */
export function tabsToWords(w: WidgetNode): { widget: WidgetNode; lost: number } {
  if (!holdsWidgets(w) || !panelListKey(w)) return { widget: w, lost: 0 };
  const slide = w.type === "carousel";
  let lost = 0;
  const items = rows(w).map((r, i) => {
    const p = panelFor(w, i);
    let image: SlotRecord[string] | undefined;
    let title = "";
    const texts = (list: WidgetNode[]): string[] => list.flatMap((c) => {
      if (c.type === "text") return [typeof c.content.body === "string" ? c.content.body : ""];
      if (c.type === "group") return texts(c.children ?? []);
      if (slide && c.type === "image" && image === undefined && c.content.image) { image = c.content.image as SlotRecord[string]; return []; }
      if (slide && c.type === "heading" && !title && typeof c.content.text === "string") { title = c.content.text; return []; }
      lost++;
      return [];
    });
    const words = p ? texts(p.children ?? []) : [];
    const { panel: _p, ...rest } = r;
    void _p;
    if (!slide) return { ...rest, body: words.join("") } as SlotRecord;
    const body = plainWords(words.join(" "));
    return { ...rest, ...(image !== undefined ? { image } : {}), ...(title ? { title } : {}), ...(body ? { body } : {}) } as SlotRecord;
  });
  const { children: _c, ...rest } = w;
  void _c;
  return { widget: { ...rest, content: withRows(w, items) }, lost };
}

/** After a copy gave the panels new ids: the rows name the new ones (old id → new id). */
export function remapPanels(w: WidgetNode, ids: Map<string, string>): WidgetNode {
  if (!holdsWidgets(w)) return w;
  if (!panelListKey(w)) return w;
  const items = rows(w).map((r) => (typeof r.panel === "string" && ids.has(r.panel) ? { ...r, panel: ids.get(r.panel)! } : r));
  return { ...w, content: withRows(w, items) };
}

/** A new Tabs widget holds widgets: each default tab's words in a Text widget inside its Container. */
export function newTabsWidget(w: WidgetNode, newId: NewId): WidgetNode {
  return w.type === "tabs" && !w.children ? tabsToWidgets(w, newId) : w;
}

/** A new Off-canvas comes with its one panel: an empty Container the author fills (26 Nov 2026). */
export function newOffCanvasWidget(w: WidgetNode, newId: NewId): WidgetNode {
  return w.type === "off-canvas" && !w.children ? { ...w, children: [newPanel(newId, undefined, "off-canvas-panel")] } : w;
}
