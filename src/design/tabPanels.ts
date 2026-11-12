/**
 * design/tabPanels.ts — Tabs that hold widgets (G10, getida.ai design call, Brandon 12 Nov 2026:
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

const rows = (w: WidgetNode): SlotRecord[] => (Array.isArray(w.content?.items) ? (w.content.items as SlotRecord[]) : []);

/** True when this Tabs widget's panels hold widgets (it has `children`). */
export function holdsWidgets(w: WidgetNode | null | undefined): boolean {
  return !!w && w.type === "tabs" && Array.isArray(w.children);
}

/** The Container that is tab `i`'s panel: the one its row names, else the one in the same place. */
export function panelFor(w: WidgetNode, i: number): WidgetNode | null {
  const kids = (w.children ?? []).filter((c) => c.type === "group");
  const named = rows(w)[i]?.panel;
  const byId = typeof named === "string" ? kids.find((c) => c.id === named) : undefined;
  return byId ?? kids[i] ?? null;
}

/** An empty panel, optionally holding a Text widget with these words. */
function newPanel(newId: NewId, body?: string): WidgetNode {
  const id = newId("tab-panel");
  const kids: WidgetNode[] = body && body.trim() ? [{ id: newId("text"), type: "text", content: { body } }] : [];
  return { id, type: "group", content: {}, options: { direction: "column" }, children: kids };
}

/**
 * Keep the panels in step with the tab rows after the list changed: every row names a panel of its
 * own (a new or duplicated row gets a new empty one), a panel whose row was removed goes, and the
 * panels sit in the rows' order. Anything that is not a Container is left out (only panels live here).
 */
export function syncTabPanels(w: WidgetNode, newId: NewId): WidgetNode {
  if (!holdsWidgets(w)) return w;
  const kids = (w.children ?? []).filter((c) => c.type === "group");
  const used = new Set<string>();
  const panels: WidgetNode[] = [];
  const items = rows(w).map((r, i) => {
    const named = typeof r.panel === "string" ? kids.find((c) => c.id === r.panel && !used.has(c.id)) : undefined;
    // A row with no panel name (made before names, or by hand) takes the unclaimed panel in its place.
    const fallback = r.panel === undefined && kids[i] && !used.has(kids[i].id) && !rows(w).some((x) => x.panel === kids[i].id) ? kids[i] : undefined;
    const p = named ?? fallback ?? newPanel(newId);
    used.add(p.id);
    panels.push(p);
    const { body: _b, ...rest } = r;
    void _b;
    return { ...rest, panel: p.id } as SlotRecord;
  });
  return { ...w, content: { ...w.content, items }, children: panels };
}

/** Words to widgets: each tab's words become a Text widget in its own Container. Nothing is lost. */
export function tabsToWidgets(w: WidgetNode, newId: NewId): WidgetNode {
  if (w.type !== "tabs" || holdsWidgets(w)) return w;
  const panels: WidgetNode[] = [];
  const items = rows(w).map((r) => {
    const p = newPanel(newId, typeof r.body === "string" ? r.body : "");
    panels.push(p);
    const { body: _b, ...rest } = r;
    void _b;
    return { ...rest, panel: p.id } as SlotRecord;
  });
  return { ...w, content: { ...w.content, items }, children: panels };
}

/**
 * Widgets to words: each panel's Text widgets become that tab's words. Other widgets cannot be
 * words; `lost` counts them so the panel can say so (Undo brings them back).
 */
export function tabsToWords(w: WidgetNode): { widget: WidgetNode; lost: number } {
  if (!holdsWidgets(w)) return { widget: w, lost: 0 };
  let lost = 0;
  const texts = (list: WidgetNode[]): string[] => list.flatMap((c) => {
    if (c.type === "text") return [typeof c.content.body === "string" ? c.content.body : ""];
    if (c.type === "group") return texts(c.children ?? []);
    lost++;
    return [];
  });
  const items = rows(w).map((r, i) => {
    const p = panelFor(w, i);
    const { panel: _p, ...rest } = r;
    void _p;
    return { ...rest, body: p ? texts(p.children ?? []).join("") : "" } as SlotRecord;
  });
  const { children: _c, ...rest } = w;
  void _c;
  return { widget: { ...rest, content: { ...w.content, items } }, lost };
}

/** After a copy gave the panels new ids: the rows name the new ones (old id → new id). */
export function remapPanels(w: WidgetNode, ids: Map<string, string>): WidgetNode {
  if (!holdsWidgets(w)) return w;
  const items = rows(w).map((r) => (typeof r.panel === "string" && ids.has(r.panel) ? { ...r, panel: ids.get(r.panel)! } : r));
  return { ...w, content: { ...w.content, items } };
}

/** A new Tabs widget holds widgets: each default tab's words in a Text widget inside its Container. */
export function newTabsWidget(w: WidgetNode, newId: NewId): WidgetNode {
  return w.type === "tabs" && !w.children ? tabsToWidgets(w, newId) : w;
}
