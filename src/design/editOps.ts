/**
 * design/editOps.ts — every change the builder makes, as a pure function:
 * document in, NEW document out. Undo is a list of these values.
 *
 * Content edits (`setSlot`) never touch style; style edits (`setStyle`) and
 * theme switches (`setTheme`) never touch content. The tests pin both.
 *
 * Widgets live in a column or inside a Box (`group`), which nests; every
 * operation finds a node by id at any depth. The list a widget sits in is
 * its OWNER's list: the column's `widgets` or the Box's `children`.
 */
import type { Column, DesignDoc, DesignSite, FlexSpec, Frame, PageSize, Section, SlotRecord, SlotValue, StyleProps, StyleSet, ThemeRef, WidgetNode } from "./schema";
import { MAX_BOX_DEPTH } from "./schema";
import { WIDGETS } from "./widgets";
import { blankWidget } from "./widgets/types";
import { holdsWidgets, newOffCanvasWidget, newTabsWidget, panelListKey, remapPanels, syncTabPanels, tabsToWidgets, tabsToWords, type NewId } from "./tabPanels";

/** Fresh ids for several new nodes in one change (none taken twice). */
function idMaker(site: DesignSite, taken: Set<string> = new Set()): NewId {
  return (prefix) => { const id = freshId(site, prefix, taken); taken.add(id); return id; };
}

/** The rows that own a holder's panels (a Tabs' tabs, a Carousel's slides); none for an Off-canvas. */
function panelRows(box: WidgetNode): { key: string | null; items: SlotRecord[] } {
  const key = panelListKey(box);
  const v = key ? box.content?.[key] : null;
  return { key, items: Array.isArray(v) ? (v as SlotRecord[]) : [] };
}

/** Is this widget a panel of a Tabs widget that holds widgets (G10)? Its tab row owns it. The same for a Carousel's slide and an Off-canvas's panel. */
function tabPanelHit(hit: Hit | null): hit is Hit & { box: WidgetNode } {
  return !!hit && hit.kind === "widget" && hit.widget!.type === "group" && !!hit.box && holdsWidgets(hit.box);
}
import { arrangeOrder, type Arrange } from "./canvasTools";

export type Region = "header" | "page" | "footer";

export interface Hit {
  kind: "section" | "column" | "widget";
  region: Region;
  section: Section;
  sectionIndex: number;
  column?: Column;
  columnIndex?: number;
  widget?: WidgetNode;
  widgetIndex?: number;
  /** The column or Box whose list holds this widget. */
  ownerId?: string;
  /** The Box holding it, when it is inside one. */
  box?: WidgetNode;
  depth?: number;
}

function eachNode(list: WidgetNode[], fn: (w: WidgetNode) => void) {
  for (const w of list) { fn(w); if (w.children) eachNode(w.children, fn); }
}

/** The next free id with this prefix, across the whole site. */
export function freshId(site: DesignSite, prefix: string, also: Set<string> = new Set()): string {
  const used = new Set<string>(also);
  const add = (ss: Section[]) => ss.forEach((s) => { used.add(s.id); s.columns.forEach((c) => { used.add(c.id); eachNode(c.widgets, (w) => used.add(w.id)); }); });
  add(site.header); add(site.footer); (site.parts ?? []).forEach((p) => add(p.sections)); site.pages.forEach((p) => add(p.sections));
  const base = prefix.replace(/[^A-Za-z0-9-]+/g, "") || "x";
  let n = 1;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function regionSections(site: DesignSite, page: number, region: Region): Section[] {
  return region === "header" ? site.header : region === "footer" ? site.footer : site.pages[page]?.sections ?? [];
}

function findInList(list: WidgetNode[], id: string, ownerId: string, box: WidgetNode | undefined, depth: number): { widget: WidgetNode; index: number; ownerId: string; box?: WidgetNode; depth: number } | null {
  for (let i = 0; i < list.length; i++) {
    const w = list[i];
    if (w.id === id) return { widget: w, index: i, ownerId, box, depth };
    if (w.children) {
      const deep = findInList(w.children, id, w.id, w, depth + 1);
      if (deep) return deep;
    }
  }
  return null;
}

export function findInSite(site: DesignSite, page: number, id: string): Hit | null {
  for (const region of ["header", "page", "footer"] as Region[]) {
    const list = regionSections(site, page, region);
    for (let si = 0; si < list.length; si++) {
      const s = list[si];
      if (s.id === id) return { kind: "section", region, section: s, sectionIndex: si };
      for (let ci = 0; ci < s.columns.length; ci++) {
        const c = s.columns[ci];
        if (c.id === id) return { kind: "column", region, section: s, sectionIndex: si, column: c, columnIndex: ci };
        const f = findInList(c.widgets, id, c.id, undefined, 0);
        if (f) return { kind: "widget", region, section: s, sectionIndex: si, column: c, columnIndex: ci, widget: f.widget, widgetIndex: f.index, ownerId: f.ownerId, box: f.box, depth: f.depth };
      }
    }
  }
  return null;
}

function mapRegion(site: DesignSite, page: number, region: Region, fn: (list: Section[]) => Section[]): DesignSite {
  if (region === "header") return { ...site, header: fn(site.header) };
  if (region === "footer") return { ...site, footer: fn(site.footer) };
  return { ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, sections: fn(p.sections) } : p)) };
}

function mapSection(site: DesignSite, page: number, id: string, fn: (s: Section) => Section): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  return mapRegion(site, page, hit.region, (list) => list.map((s) => (s.id === hit.section.id ? fn(s) : s)));
}

function deepMapWidget(list: WidgetNode[], id: string, fn: (w: WidgetNode) => WidgetNode): WidgetNode[] {
  return list.map((w) => (w.id === id ? fn(w) : w.children ? { ...w, children: deepMapWidget(w.children, id, fn) } : w));
}

function deepMapOwner(list: WidgetNode[], ownerId: string, fn: (l: WidgetNode[]) => WidgetNode[]): WidgetNode[] {
  return list.map((w) => (w.id === ownerId ? { ...w, children: fn(w.children ?? []) } : w.children ? { ...w, children: deepMapOwner(w.children, ownerId, fn) } : w));
}

function mapWidget(site: DesignSite, page: number, id: string, fn: (w: WidgetNode) => WidgetNode): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "widget") return site;
  return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: s.columns.map((c) => (c.id === hit.column!.id ? { ...c, widgets: deepMapWidget(c.widgets, id, fn) } : c)) }));
}

/** Change the list a column or a Box holds. */
function mapOwner(site: DesignSite, page: number, sectionId: string, ownerId: string, fn: (l: WidgetNode[]) => WidgetNode[]): DesignSite {
  return mapSection(site, page, sectionId, (s) => ({
    ...s,
    columns: s.columns.map((c) => (c.id === ownerId ? { ...c, widgets: fn(c.widgets) } : { ...c, widgets: deepMapOwner(c.widgets, ownerId, fn) })),
  }));
}

/* ── Content ─────────────────────────────────────────────────────────────── */

export function setSlot(site: DesignSite, page: number, widgetId: string, slot: string, value: SlotValue): DesignSite {
  // Tabs that hold widgets (G10): a tab added, removed or moved in the list takes its panel with it.
  return mapWidget(site, page, widgetId, (w) => {
    const next = { ...w, content: { ...w.content, [slot]: value } };
    return slot === panelListKey(next) && holdsWidgets(next) ? syncTabPanels(next, idMaker(site)) : next;
  });
}

/** Tabs (G10): the tab panels hold widgets (each its own Container) or words (rich text). Nothing is lost going to widgets. */
export function setTabsHold(site: DesignSite, page: number, widgetId: string, hold: "widgets" | "words"): { site: DesignSite; lost: number } {
  const hit = findInSite(site, page, widgetId);
  if (!hit || hit.kind !== "widget" || hit.widget!.type !== "tabs") return { site, lost: 0 };
  return setPanelsHold(site, page, widgetId, hold);
}

/** The same switch for any widget whose rows own panels: Tabs, and a Carousel's slides (Elementor's nested Carousel, 26 Nov 2026). */
export function setPanelsHold(site: DesignSite, page: number, widgetId: string, hold: "widgets" | "words"): { site: DesignSite; lost: number } {
  const hit = findInSite(site, page, widgetId);
  if (!hit || hit.kind !== "widget" || !panelListKey(hit.widget!)) return { site, lost: 0 };
  let lost = 0;
  const next = mapWidget(site, page, widgetId, (w) => {
    if (hold === "widgets") return tabsToWidgets(w, idMaker(site));
    const r = tabsToWords(w);
    lost = r.lost;
    return r.widget;
  });
  return { site: next, lost };
}

export function setOption(site: DesignSite, page: number, widgetId: string, key: string, value: string | number | boolean): DesignSite {
  return mapWidget(site, page, widgetId, (w) => ({ ...w, options: { ...(w.options ?? {}), [key]: value } }));
}

/** Canvas modes: move, resize or turn a widget. */
export function setFrame(site: DesignSite, page: number, widgetId: string, patch: Partial<Frame>): DesignSite {
  return mapWidget(site, page, widgetId, (w) => {
    const f = { ...(w.frame ?? { x: 0, y: 0, w: 200, h: 100 }), ...patch };
    f.w = Math.max(4, Math.round(f.w)); f.h = Math.max(4, Math.round(f.h)); f.x = Math.round(f.x); f.y = Math.round(f.y);
    // A flag switched off leaves no key behind (the saved design stays as it was).
    for (const k of ["lock", "group", "hidden", "ratioLock", "anim"] as const) if (k in patch && (patch[k] === undefined || patch[k] === false || patch[k] === "")) delete f[k];
    return { ...w, frame: f };
  });
}

/** Canvas and document modes: the page size. */
export function setSize(site: DesignSite, page: number, size: PageSize): DesignSite {
  return { ...site, pages: site.pages.map((p, i) => (i === page ? { ...p, size } : p)) };
}

/* ── Look ────────────────────────────────────────────────────────────────── */

/** A look's place: per device, or the Hover tab's (parity spec item 9). */
export type StyleSlot = "base" | "tablet" | "phone" | "hover";

function patchStyle(style: StyleSet | undefined, device: StyleSlot, patch: Partial<StyleProps>): StyleSet | undefined {
  const cur = { ...(style?.[device] ?? {}) } as Record<string, unknown>;
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === "" || v === null) delete cur[k];
    else cur[k] = v;
  }
  const next: StyleSet = { ...(style ?? {}) };
  if (Object.keys(cur).length) next[device] = cur as StyleProps;
  else delete next[device];
  return Object.keys(next).length ? next : undefined;
}

function withStyle<T extends { style?: StyleSet }>(o: T, style: StyleSet | undefined): T {
  const next = { ...o };
  if (style) next.style = style; else delete next.style;
  return next;
}

/** Set look on a section, column or widget. Content is never read or written. */
export function setStyle(site: DesignSite, page: number, id: string, device: StyleSlot, patch: Partial<StyleProps>): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "widget") return mapWidget(site, page, id, (w) => withStyle(w, patchStyle(w.style, device, patch)));
  return mapSection(site, page, hit.section.id, (s) => {
    if (hit.kind === "section") return withStyle(s, patchStyle(s.style, device, patch));
    return { ...s, columns: s.columns.map((c) => (c.id === id ? withStyle(c, patchStyle(c.style, device, patch)) : c)) };
  });
}

export function setAnimation(site: DesignSite, page: number, id: string, anim: StyleSet["animation"] | undefined): DesignSite {
  const apply = <T extends { style?: StyleSet }>(o: T): T => {
    const next: StyleSet = { ...(o.style ?? {}) };
    if (anim) next.animation = anim; else delete next.animation;
    return withStyle(o, Object.keys(next).length ? next : undefined);
  };
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "widget") return mapWidget(site, page, id, apply);
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? apply(s) : { ...s, columns: s.columns.map((c) => (c.id === id ? apply(c) : c)) }));
}

/** Motion effects > Ambient effect (15 Nov 2026): set or clear the continuous effect on a section, column or widget. */
export function setAmbient(site: DesignSite, page: number, id: string, ambient: StyleSet["ambient"] | undefined): DesignSite {
  const apply = <T extends { style?: StyleSet }>(o: T): T => {
    const next: StyleSet = { ...(o.style ?? {}) };
    if (ambient) {
      next.ambient = {
        name: ambient.name, strength: ambient.strength === "bold" ? "bold" : "subtle",
        // Start after (s) and the Ring's color (15 Nov 2026): written only when set, so an effect without them keeps its bytes.
        ...(typeof ambient.delay === "number" && Number.isFinite(ambient.delay) && ambient.delay > 0 ? { delay: Math.min(30, Math.round(ambient.delay * 100) / 100) } : {}),
        ...(typeof ambient.color === "string" && ambient.color ? { color: ambient.color } : {}),
        // Aurora's colors and Dim behind the words (15 Nov 2026): written only when set.
        ...(Array.isArray(ambient.colors) && ambient.colors.some((c) => typeof c === "string" && c) ? { colors: ambient.colors.slice(0, 3).map((c) => (typeof c === "string" ? c : "")) } : {}),
        ...(ambient.dim === "right" || ambient.dim === "even" ? { dim: ambient.dim } : {}),
      };
    } else delete next.ambient;
    return withStyle(o, Object.keys(next).length ? next : undefined);
  };
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "widget") return mapWidget(site, page, id, apply);
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? apply(s) : { ...s, columns: s.columns.map((c) => (c.id === id ? apply(c) : c)) }));
}

/** A theme switch: one field on the site and on every page; no slot is touched. */
export function setTheme(site: DesignSite, theme: ThemeRef): DesignSite {
  return { ...site, theme, pages: site.pages.map((p) => ({ ...p, theme })) };
}

export function patchSection(site: DesignSite, page: number, id: string, patch: Partial<Omit<Section, "id" | "columns">>): DesignSite {
  return mapSection(site, page, id, (s) => {
    const next = { ...s, ...patch } as Section & Record<string, unknown>;
    // An emptied setting is taken off, so the section compiles as it did before it was set.
    for (const [k, v] of Object.entries(patch)) if (v === undefined) delete next[k];
    return next;
  });
}

/** A column's own settings (share of the row, flex). An undefined value takes the setting off. */
export function patchColumn(site: DesignSite, page: number, columnId: string, patch: Partial<Omit<Column, "id" | "widgets">>): DesignSite {
  const hit = findInSite(site, page, columnId);
  if (!hit || hit.kind !== "column") return site;
  return mapSection(site, page, hit.section.id, (s) => ({
    ...s,
    columns: s.columns.map((c) => {
      if (c.id !== columnId) return c;
      const next = { ...c, ...patch } as Column & Record<string, unknown>;
      for (const [k, v] of Object.entries(patch)) if (v === undefined) delete next[k];
      return next;
    }),
  }));
}

/**
 * Flex settings on a section (how its columns sit) or a column (how its
 * widgets sit): Elementor's Container direction, reverse, justify, align,
 * wrap and gap. A key set to undefined is taken off; null takes all off.
 */
export function setFlex(site: DesignSite, page: number, id: string, patch: Partial<FlexSpec> | null): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || (hit.kind !== "section" && hit.kind !== "column")) return site;
  const cur = (hit.kind === "section" ? hit.section.flex : hit.column!.flex) ?? {};
  let next: FlexSpec | undefined;
  if (patch) {
    const f = { ...cur, ...patch } as Record<string, unknown>;
    for (const [k, v] of Object.entries(f)) if (v === undefined || v === "") delete f[k];
    next = Object.keys(f).length ? (f as FlexSpec) : undefined;
  }
  return hit.kind === "section" ? patchSection(site, page, id, { flex: next }) : patchColumn(site, page, id, { flex: next });
}

/** The look of one part of a compound widget (Image box title, Testimonial quote). Content is never touched. */
export function setPartStyle(site: DesignSite, page: number, widgetId: string, part: string, patch: Partial<StyleProps>): DesignSite {
  return mapWidget(site, page, widgetId, (w) => {
    const parts = { ...(w.style?.parts ?? {}) };
    const cur = { ...(parts[part] ?? {}) } as Record<string, unknown>;
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === "" || v === null) delete cur[k];
      else cur[k] = v;
    }
    if (Object.keys(cur).length) parts[part] = cur as StyleProps; else delete parts[part];
    const style: StyleSet = { ...(w.style ?? {}) };
    if (Object.keys(parts).length) style.parts = parts; else delete style.parts;
    return withStyle(w, Object.keys(style).length ? style : undefined);
  });
}

/** Advanced: hide on desktop / tablet / phone, the CSS id and the CSS classes, on a section, column or widget. */
export function setStyleMeta(site: DesignSite, page: number, id: string, patch: { hideOn?: StyleSet["hideOn"] | null; cssId?: string; className?: string; transition?: number; hoverAnimation?: StyleSet["hoverAnimation"]; hoverSpin?: StyleSet["hoverSpin"] | null }): DesignSite {
  const apply = <T extends { style?: StyleSet }>(o: T): T => {
    const s: StyleSet = { ...(o.style ?? {}) };
    // Style > Hover > Spinning gradient border (15 Nov 2026): its own color and the others, only what is set.
    if ("hoverSpin" in patch) {
      const hs = patch.hoverSpin;
      if (hs) {
        const colors = (Array.isArray(hs.colors) ? hs.colors : []).slice(0, 3).map((c) => (typeof c === "string" ? c : ""));
        while (colors.length && !colors[colors.length - 1]) colors.pop();
        s.hoverSpin = { ...(typeof hs.color === "string" && hs.color ? { color: hs.color } : {}), ...(colors.length ? { colors } : {}) };
      } else delete s.hoverSpin;
    }
    if ("transition" in patch) { if (typeof patch.transition === "number") s.transition = patch.transition; else delete s.transition; }
    if ("hoverAnimation" in patch) { if (patch.hoverAnimation) s.hoverAnimation = patch.hoverAnimation; else delete s.hoverAnimation; }
    if ("hideOn" in patch) {
      const h = { ...(s.hideOn ?? {}), ...(patch.hideOn ?? {}) } as Record<string, boolean | undefined>;
      for (const k of Object.keys(h)) if (!h[k]) delete h[k];
      if (patch.hideOn && Object.keys(h).length) s.hideOn = h; else delete s.hideOn;
    }
    if ("cssId" in patch) { if (patch.cssId) s.cssId = patch.cssId; else delete s.cssId; }
    if ("className" in patch) { if (patch.className) s.className = patch.className; else delete s.className; }
    return withStyle(o, Object.keys(s).length ? s : undefined);
  };
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "widget") return mapWidget(site, page, id, apply);
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? apply(s) : { ...s, columns: s.columns.map((c) => (c.id === id ? apply(c) : c)) }));
}

/* ── Structure ───────────────────────────────────────────────────────────── */

/**
 * Add a widget of `type`: into a selected Box, after a selected widget, at the
 * end of a selected column/section, or in a new section at the end.
 */
export function addWidget(site: DesignSite, page: number, type: string, at: string | null, frame?: Frame): { site: DesignSite; id: string } {
  const def = WIDGETS[type];
  if (!def) return { site, id: "" };
  const id = freshId(site, type);
  let w = blankWidget(def, id);
  if (type === "group") w.children = [];
  if (type === "tabs") w = newTabsWidget(w, idMaker(site, new Set([id])));
  if (type === "off-canvas") w = newOffCanvasWidget(w, idMaker(site, new Set([id])));
  if (frame) w.frame = frame;
  const hit = at ? findInSite(site, page, at) : null;
  if (!hit) {
    const sid = freshId(site, "section", new Set([id]));
    const s: Section = { id: sid, columns: [{ id: `${sid}-c1`, widgets: [w] }] };
    return { site: mapRegion(site, page, "page", (list) => [...list, s]), id };
  }
  if (hit.kind === "widget" && hit.widget!.type === "group" && (hit.depth ?? 0) < MAX_BOX_DEPTH - 1) {
    return { id, site: mapOwner(site, page, hit.section.id, hit.widget!.id, (l) => [...l, w]) };
  }
  if (hit.kind === "widget") {
    const idx = hit.widgetIndex! + 1;
    return { id, site: mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => [...l.slice(0, idx), w, ...l.slice(idx)]) };
  }
  const colId = hit.column?.id ?? hit.section.columns[hit.section.columns.length - 1].id;
  return { id, site: mapOwner(site, page, hit.section.id, colId, (l) => [...l, w]) };
}

/**
 * A studio host's own controls change a widget whole (Document Studio: a
 * proposal part's settings, drawn from the proposal widget's definition).
 */
export function replaceWidget(site: DesignSite, page: number, id: string, next: WidgetNode): DesignSite {
  return mapWidget(site, page, id, () => ({ ...next, id }));
}

/**
 * Widgets a studio host made (Document Studio: catalogue picks, clauses, a
 * property map's lines), put after `at` (the selection), inside it when it is
 * a Box, or at the end of the page in a section of their own. Ids already on
 * the page get a fresh one.
 */
export function insertWidgets(site: DesignSite, page: number, nodes: WidgetNode[], at: string | null): { site: DesignSite; ids: string[] } {
  if (!nodes.length) return { site, ids: [] };
  const taken = new Set<string>();
  const fresh = (list: WidgetNode[]): WidgetNode[] => list.map((w) => {
    const clash = !!findInSite(site, page, w.id) || taken.has(w.id);
    const id = clash ? freshId(site, w.type, taken) : w.id;
    taken.add(id);
    return { ...w, id, ...(w.children ? { children: fresh(w.children) } : {}) };
  });
  const list = fresh(nodes);
  const ids = list.map((w) => w.id);
  const hit = at ? findInSite(site, page, at) : null;
  if (!hit) {
    const sid = freshId(site, "section", taken);
    const s: Section = { id: sid, columns: [{ id: `${sid}-c1`, widgets: list }] };
    return { site: mapRegion(site, page, "page", (l) => [...l, s]), ids };
  }
  if (hit.kind === "widget" && hit.widget!.type === "group" && (hit.depth ?? 0) < MAX_BOX_DEPTH - 1) {
    return { ids, site: mapOwner(site, page, hit.section.id, hit.widget!.id, (l) => [...l, ...list]) };
  }
  if (hit.kind === "widget") {
    const idx = hit.widgetIndex! + 1;
    return { ids, site: mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => [...l.slice(0, idx), ...list, ...l.slice(idx)]) };
  }
  const colId = hit.column?.id ?? hit.section.columns[hit.section.columns.length - 1].id;
  return { ids, site: mapOwner(site, page, hit.section.id, colId, (l) => [...l, ...list]) };
}

/** A new section with `cols` empty columns, after the given section (or at the end). */
export function addSection(site: DesignSite, page: number, cols: number, after: string | null, perRow?: number): { site: DesignSite; id: string } {
  const sid = freshId(site, "section");
  const s: Section = { id: sid, columns: Array.from({ length: Math.max(1, cols) }, (_, i) => ({ id: `${sid}-c${i + 1}`, widgets: [] })) };
  if (perRow) s.perRow = perRow;
  const hit = after ? findInSite(site, page, after) : null;
  const region: Region = hit?.region ?? "page";
  return {
    id: sid,
    site: mapRegion(site, page, region, (list) => {
      const idx = hit ? list.findIndex((x) => x.id === hit.section.id) : list.length - 1;
      const out = [...list];
      out.splice(idx + 1, 0, s);
      return out;
    }),
  };
}

export function addColumn(site: DesignSite, page: number, sectionId: string): DesignSite {
  const cid = freshId(site, `${sectionId}-c`);
  return mapSection(site, page, sectionId, (s) => ({ ...s, columns: [...s.columns, { id: cid, widgets: [] }] }));
}

export function removeNode(site: DesignSite, page: number, id: string): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "section") return mapRegion(site, page, hit.region, (list) => list.filter((s) => s.id !== id));
  if (hit.kind === "column") {
    if (hit.section.columns.length <= 1) return site;
    return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: s.columns.filter((c) => c.id !== id) }));
  }
  // A tab's panel goes with its tab (G10): the row and the panel together; the last tab stays.
  if (tabPanelHit(hit)) {
    const { key, items } = panelRows(hit.box);
    if (!key || items.length <= 1) return site;
    const at = items.findIndex((r) => r.panel === id);
    const keep = items.filter((_, i) => i !== (at >= 0 ? at : hit.widgetIndex!));
    return setSlot(site, page, hit.box.id, key, keep);
  }
  return mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => l.filter((w) => w.id !== id));
}

function swap<T>(arr: T[], i: number, delta: number): T[] {
  const j = i + delta;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

export function moveNode(site: DesignSite, page: number, id: string, delta: -1 | 1): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "section") return mapRegion(site, page, hit.region, (list) => swap(list, hit.sectionIndex, delta));
  if (hit.kind === "column") return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: swap(s.columns, hit.columnIndex!, delta) }));
  // Moving a tab's panel up or down moves its tab (G10).
  if (tabPanelHit(hit)) {
    const { key, items } = panelRows(hit.box);
    const at = items.findIndex((r) => r.panel === id);
    return !key || at < 0 ? site : setSlot(site, page, hit.box.id, key, swap(items, at, delta));
  }
  return mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => swap(l, hit.widgetIndex!, delta));
}

/* ── Drag and drop ───────────────────────────────────────────────────────── */

/** Where a dragged widget lands: the list of a column or of a Container (Box), at a position. */
export interface DropTarget {
  /** A column id or a Container (`group`) widget id. */
  ownerId: string;
  index: number;
}

function heightOf(w: WidgetNode): number {
  return w.children && w.children.length ? 1 + Math.max(...w.children.map(heightOf)) : 0;
}

function containsId(w: WidgetNode, id: string): boolean {
  return !!w.children?.some((c) => c.id === id || containsId(c, id));
}

/** The depth a widget would have as a child of this owner (0 = straight in a column), or null when the owner is no list. */
function ownerDepth(site: DesignSite, page: number, ownerId: string): { depth: number; sectionId: string } | null {
  const o = findInSite(site, page, ownerId);
  if (!o) return null;
  if (o.kind === "column") return { depth: 0, sectionId: o.section.id };
  if (o.kind === "widget" && o.widget!.type === "group") return { depth: (o.depth ?? 0) + 1, sectionId: o.section.id };
  return null;
}

/**
 * Can this widget (or a new one, `id` null) go into that owner? Never into
 * itself or a Container inside it, never past MAX_BOX_DEPTH.
 */
export function canDrop(site: DesignSite, page: number, id: string | null, ownerId: string): boolean {
  const o = ownerDepth(site, page, ownerId);
  if (!o) return false;
  if (!id) return o.depth <= MAX_BOX_DEPTH - 1;
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "widget") return false;
  // A tab's panel stays in its tab (it is the tab's content, G10).
  if (tabPanelHit(hit)) return false;
  const w = hit.widget!;
  if (w.id === ownerId || containsId(w, ownerId)) return false;
  return o.depth + heightOf(w) <= MAX_BOX_DEPTH - 1;
}

/** A new widget of `type` dropped at a place (Elementor: drag from the panel onto the page). */
export function insertWidgetAt(site: DesignSite, page: number, type: string, to: DropTarget): { site: DesignSite; id: string } {
  const def = WIDGETS[type];
  if (!def || !canDrop(site, page, null, to.ownerId)) return { site, id: "" };
  const id = freshId(site, type);
  let w = blankWidget(def, id);
  if (type === "group") w.children = [];
  if (type === "tabs") w = newTabsWidget(w, idMaker(site, new Set([id])));
  if (type === "off-canvas") w = newOffCanvasWidget(w, idMaker(site, new Set([id])));
  const o = ownerDepth(site, page, to.ownerId)!;
  return { id, site: mapOwner(site, page, o.sectionId, to.ownerId, (l) => { const i = Math.max(0, Math.min(l.length, to.index)); return [...l.slice(0, i), w, ...l.slice(i)]; }) };
}

/**
 * Move a widget to a place in any column or Container, in any section: the
 * drag on the canvas. Index is the position in the target list as it is
 * BEFORE the move (the drop indicator's position).
 */
export function moveWidgetTo(site: DesignSite, page: number, id: string, to: DropTarget): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "widget" || !canDrop(site, page, id, to.ownerId)) return site;
  let index = to.index;
  if (hit.ownerId === to.ownerId) {
    if (index === hit.widgetIndex || index === hit.widgetIndex! + 1) return site;
    if (hit.widgetIndex! < index) index -= 1;
  }
  const w = hit.widget!;
  const without = mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => l.filter((x) => x.id !== id));
  const o = ownerDepth(without, page, to.ownerId);
  if (!o) return site;
  return mapOwner(without, page, o.sectionId, to.ownerId, (l) => { const i = Math.max(0, Math.min(l.length, index)); return [...l.slice(0, i), w, ...l.slice(i)]; });
}

/** Move a section to a position among its region's sections (the index as it is before the move). */
export function moveSectionTo(site: DesignSite, page: number, id: string, index: number): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "section") return site;
  const from = hit.sectionIndex;
  if (index === from || index === from + 1) return site;
  return mapRegion(site, page, hit.region, (list) => {
    const out = list.filter((s) => s.id !== id);
    const to = Math.max(0, Math.min(out.length, from < index ? index - 1 : index));
    out.splice(to, 0, hit.section);
    return out;
  });
}

/**
 * Elementor's "+ Add section" → "Select your structure": a new section with
 * one column per share (e.g. [1, 2] is a third and two thirds), at a position
 * among the page's sections.
 */
export function addSectionAt(site: DesignSite, page: number, spans: number[], index: number, region: Region = "page"): { site: DesignSite; id: string } {
  const sid = freshId(site, "section");
  const shares = spans.length ? spans : [1];
  const same = shares.every((x) => x === shares[0]);
  const s: Section = { id: sid, columns: shares.map((x, i) => ({ id: `${sid}-c${i + 1}`, widgets: [], ...(same ? {} : { span: Math.max(1, Math.min(12, Math.round(x))) }) })) };
  return { id: sid, site: mapRegion(site, page, region, (list) => { const out = [...list]; out.splice(Math.max(0, Math.min(out.length, index)), 0, s); return out; }) };
}

/**
 * The section's structure (how many columns, what share each): columns are
 * added empty; a column taken away hands its widgets to the last one kept,
 * so nothing is lost.
 */
export function setStructure(site: DesignSite, page: number, sectionId: string, spans: number[]): DesignSite {
  const hit = findInSite(site, page, sectionId);
  if (!hit || hit.kind !== "section" || !spans.length) return site;
  const same = spans.every((x) => x === spans[0]);
  const taken = new Set<string>();
  return mapSection(site, page, sectionId, (s) => {
    const kept = s.columns.slice(0, spans.length);
    const spill = s.columns.slice(spans.length).flatMap((c) => c.widgets);
    const cols: Column[] = spans.map((x, i) => {
      const base: Column = kept[i] ? { ...kept[i] } : { id: freshId(site, `${s.id}-c`, taken), widgets: [] };
      taken.add(base.id);
      if (same) delete base.span; else base.span = Math.max(1, Math.min(12, Math.round(x)));
      return base;
    });
    if (spill.length) cols[cols.length - 1] = { ...cols[cols.length - 1], widgets: [...cols[cols.length - 1].widgets, ...spill] };
    const next = { ...s, columns: cols };
    if (s.perRow && spans.length !== s.columns.length) delete next.perRow;
    return next;
  });
}

/** Saved sections (a template) put on the page at a position, with fresh ids so nothing clashes. */
export function insertSections(site: DesignSite, page: number, sections: Section[], index: number): { site: DesignSite; ids: string[] } {
  const taken = new Set<string>();
  const copies = sections.map((sec) => copySection(site, sec, taken));
  return {
    ids: copies.map((c) => c.id),
    site: mapRegion(site, page, "page", (list) => { const out = [...list]; out.splice(Math.max(0, Math.min(out.length, index)), 0, ...copies); return out; }),
  };
}

export function copySection(site: DesignSite, sec: Section, taken: Set<string>): Section {
  const sid = freshId(site, "section", taken);
  taken.add(sid);
  const src: Section = JSON.parse(JSON.stringify(sec));
  delete src.ext;
  const copy: Section = { ...src, id: sid, columns: src.columns.map((c, ci) => { const col: Column = { ...c, id: `${sid}-c${ci + 1}`, widgets: c.widgets.map((w) => copyWithIds(site, w, taken)) }; taken.add(col.id); delete col.ext; return col; }) };
  return copy;
}

/** A deep copy of a widget with fresh ids for it and everything inside it. */
function copyWithIds(site: DesignSite, w: WidgetNode, taken: Set<string>): WidgetNode {
  const id = freshId(site, w.type.replace(/[^a-z]/g, "") || "w", taken);
  taken.add(id);
  const copy: WidgetNode = { ...JSON.parse(JSON.stringify(w)), id };
  delete copy.ext;
  if (w.children) copy.children = w.children.map((c) => copyWithIds(site, c, taken));
  // A copied Tabs' rows name their copied panels (G10).
  if (holdsWidgets(w) && copy.children) return remapPanels(copy, new Map(w.children!.map((c, i) => [c.id, copy.children![i].id])));
  return copy;
}

/** Copy a widget or section with fresh ids, placed right after it. */
export function duplicateNode(site: DesignSite, page: number, id: string): { site: DesignSite; id: string } {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind === "column") return { site, id };
  // Duplicating a tab's panel duplicates the tab: its row and its widgets, right after it (G10).
  if (tabPanelHit(hit)) {
    const { key, items } = panelRows(hit.box);
    // An Off-canvas has ONE panel: it is never copied beside itself.
    if (!key) return { site, id };
    const copy = copyWithIds(site, hit.widget!, new Set());
    const at = Math.max(0, items.findIndex((r) => r.panel === id));
    const row: SlotRecord = { ...(items[at] ?? { title: "Tab" }), panel: copy.id };
    const next = mapWidget(site, page, hit.box.id, (t) => syncTabPanels({ ...t, content: { ...t.content, [key]: [...items.slice(0, at + 1), row, ...items.slice(at + 1)] }, children: [...(t.children ?? []), copy] }, idMaker(site)));
    return { site: next, id: copy.id };
  }
  if (hit.kind === "widget") {
    const copy = copyWithIds(site, hit.widget!, new Set());
    const idx = hit.widgetIndex! + 1;
    return { id: copy.id, site: mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => [...l.slice(0, idx), copy, ...l.slice(idx)]) };
  }
  const copy = copySection(site, hit.section, new Set<string>());
  const next = mapRegion(site, page, hit.region, (list) => [...list.slice(0, hit.sectionIndex + 1), copy, ...list.slice(hit.sectionIndex + 1)]);
  return { site: next, id: copy.id };
}

export function addPage(site: DesignSite, title: string, mode: DesignDoc["mode"] = "website"): { site: DesignSite; index: number } {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  let id = slug;
  let n = 2;
  while (site.pages.some((p) => p.id === id)) id = `${slug}-${n++}`;
  const page: DesignDoc = { schema: "ia-design", version: 1, mode, id, title, meta: { slug: id }, theme: site.theme, sections: [] };
  if (mode === "document") page.size = { name: "letter", width: 8.5, height: 11, unit: "in", margin: 0.75 };
  return { site: { ...site, pages: [...site.pages, page] }, index: site.pages.length };
}

/** Every slot value in the site, in order: the content fingerprint the theme test compares. */
export function contentOf(site: DesignSite): string {
  const out: unknown[] = [];
  const add = (ss: Section[]) => ss.forEach((s) => s.columns.forEach((c) => eachNode(c.widgets, (w) => out.push([w.id, w.type, w.content]))));
  add(site.header); site.pages.forEach((p) => add(p.sections)); add(site.footer);
  return JSON.stringify(out);
}

/**
 * Library pictures carry an asset id; their addresses are signed and expire.
 * Swap every such picture's `src` for the current address (and nothing else).
 */
export function refreshAssetUrls(site: DesignSite, urls: Record<string, string>): DesignSite {
  let changed = false;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== "object") return v;
    const o = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(o)) out[k] = walk(x);
    const id = typeof o.assetId === "string" ? o.assetId.toLowerCase() : "";
    if (id && typeof o.src === "string" && urls[id] && urls[id] !== o.src) { out.src = urls[id]; changed = true; }
    return out;
  };
  const next = walk(site) as DesignSite;
  return changed ? next : site;
}

/** Every asset id a site's pictures refer to. */
export function assetIdsOf(site: DesignSite): string[] {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    if (typeof o.assetId === "string" && o.assetId) out.add(o.assetId.toLowerCase());
    Object.values(o).forEach(walk);
  };
  walk(site);
  return [...out].sort();
}

/** Structure's eye: hide or show a section, column or widget in the EDITOR only (the published page is not changed). */
export function setEditorHidden(site: DesignSite, page: number, id: string, hidden: boolean): DesignSite {
  const apply = <T extends { editorHidden?: boolean }>(o: T): T => { const next = { ...o }; if (hidden) next.editorHidden = true; else delete next.editorHidden; return next; };
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  if (hit.kind === "widget") return mapWidget(site, page, id, apply);
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? apply(s) : { ...s, columns: s.columns.map((c) => (c.id === id ? apply(c) : c)) }));
}

/** Structure: a widget's own name (only the author sees it). */
export function renameWidget(site: DesignSite, page: number, id: string, name: string): DesignSite {
  return mapWidget(site, page, id, (w) => { const next = { ...w }; if (name) next.label = name.slice(0, 60); else delete next.label; return next; });
}

/** Structure: drop a widget onto a row: after that widget, or at the end of that column or Container. */
export function moveOnto(site: DesignSite, page: number, id: string, onto: string): DesignSite {
  const t = findInSite(site, page, onto);
  if (!t) return site;
  if (t.kind === "column") return moveWidgetTo(site, page, id, { ownerId: t.column!.id, index: t.column!.widgets.length });
  if (t.kind === "widget" && t.widget!.type === "group" && canDrop(site, page, id, t.widget!.id)) return moveWidgetTo(site, page, id, { ownerId: t.widget!.id, index: (t.widget!.children ?? []).length });
  if (t.kind === "widget") return moveWidgetTo(site, page, id, { ownerId: t.ownerId!, index: t.widgetIndex! + 1 });
  return site;
}

/** Canvas modes: Bring to front, Bring forward, Send backward, Send to back (paint order = list order). */
export function arrangeWidget(site: DesignSite, page: number, id: string, how: Arrange): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "widget") return site;
  return mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => {
    const order = arrangeOrder(l.map((w) => w.id), id, how);
    return order.map((x) => l.find((w) => w.id === x)!);
  });
}

/* ── Clipboard: copy, paste, paste style, reset style (1 Nov 2026, parity spec item 1) ── */

/**
 * What Copy keeps: a widget or a section as JSON. Session state of the
 * builder (not the system clipboard), so it crosses pages of the same work.
 */
export interface Clip {
  kind: "widget" | "section";
  /** The widget type (paste style only copies options between the same type). */
  type?: string;
  node: WidgetNode | Section;
}

/** Copy a widget (with everything inside it) or a section. A column is not copied on its own. */
export function copyNode(site: DesignSite, page: number, id: string): Clip | null {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind === "column") return null;
  if (hit.kind === "widget") return { kind: "widget", type: hit.widget!.type, node: JSON.parse(JSON.stringify(hit.widget)) };
  return { kind: "section", node: JSON.parse(JSON.stringify(hit.section)) };
}

/**
 * Paste what was copied, with fresh ids. A widget lands after the selected
 * widget, inside a selected Container, at the end of a selected column or
 * section, or in a new section at the end; a section lands after the
 * selected section (or the section of what is selected), or at the end.
 */
export function pasteNode(site: DesignSite, page: number, clip: Clip, at: string | null): { site: DesignSite; id: string } {
  const hit = at ? findInSite(site, page, at) : null;
  if (clip.kind === "section") {
    const copy = copySection(site, clip.node as Section, new Set());
    const region: Region = hit?.region ?? "page";
    const next = mapRegion(site, page, region, (list) => {
      const idx = hit ? list.findIndex((s) => s.id === hit.section.id) + 1 : list.length;
      return [...list.slice(0, idx), copy, ...list.slice(idx)];
    });
    return { site: next, id: copy.id };
  }
  const w = copyWithIds(site, clip.node as WidgetNode, new Set());
  // On a canvas the copy sits a little down and to the right, so it is seen.
  if (w.frame) w.frame = { ...w.frame, x: w.frame.x + 20, y: w.frame.y + 20 };
  if (!hit) {
    const sid = freshId(site, "section", new Set([w.id]));
    const s: Section = { id: sid, columns: [{ id: `${sid}-c1`, widgets: [w] }] };
    const doc = site.pages[page];
    // A canvas keeps everything in its one section.
    if (doc && doc.sections.length && w.frame) {
      const first = doc.sections[0];
      return { id: w.id, site: mapOwner(site, page, first.id, first.columns[0].id, (l) => [...l, w]) };
    }
    return { site: mapRegion(site, page, "page", (list) => [...list, s]), id: w.id };
  }
  if (hit.kind === "widget" && hit.widget!.type === "group" && (hit.depth ?? 0) + heightOf(w) < MAX_BOX_DEPTH - 1) {
    return { id: w.id, site: mapOwner(site, page, hit.section.id, hit.widget!.id, (l) => [...l, w]) };
  }
  if (hit.kind === "widget") {
    const idx = hit.widgetIndex! + 1;
    return { id: w.id, site: mapOwner(site, page, hit.section.id, hit.ownerId!, (l) => [...l.slice(0, idx), w, ...l.slice(idx)]) };
  }
  const colId = hit.column?.id ?? hit.section.columns[hit.section.columns.length - 1].id;
  return { id: w.id, site: mapOwner(site, page, hit.section.id, colId, (l) => [...l, w]) };
}

/** The look of a style set: everything but the Advanced tab's own id, classes and screen hiding. */
function lookOf(s: StyleSet | undefined): StyleSet {
  const out: StyleSet = { ...(s ?? {}) };
  delete out.cssId; delete out.className; delete out.hideOn; delete out.animation;
  return JSON.parse(JSON.stringify(out));
}

function keepAdvanced(s: StyleSet | undefined): StyleSet {
  const out: StyleSet = {};
  if (s?.cssId) out.cssId = s.cssId;
  if (s?.className) out.className = s.className;
  if (s?.hideOn) out.hideOn = s.hideOn;
  if (s?.animation) out.animation = s.animation;
  return out;
}

/**
 * Paste style: the copied element's look (every device, its parts, hover)
 * onto another element; for two widgets of the same type, its options too
 * (a Button's look and size). Content is never touched; the target keeps its
 * own CSS id, classes, screen hiding and entrance effect.
 */
export function pasteStyle(site: DesignSite, page: number, clip: Clip, toId: string): DesignSite {
  const hit = findInSite(site, page, toId);
  if (!hit) return site;
  const from = clip.node as WidgetNode | Section;
  const look = lookOf(from.style);
  const merge = <T extends { style?: StyleSet }>(o: T): T => {
    const s = { ...keepAdvanced(o.style), ...look };
    return withStyle(o, Object.keys(s).length ? s : undefined);
  };
  if (hit.kind === "widget") {
    return mapWidget(site, page, toId, (w) => {
      const next = merge(w);
      if (clip.kind === "widget" && clip.type === w.type && (from as WidgetNode).options) next.options = { ...(from as WidgetNode).options };
      return next;
    });
  }
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? merge(s) : { ...s, columns: s.columns.map((c) => (c.id === toId ? merge(c) : c)) }));
}

/** Reset style: the element looks as the theme draws it again. Advanced settings (id, classes, hiding, effect) stay. */
export function resetStyle(site: DesignSite, page: number, id: string): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  const clear = <T extends { style?: StyleSet }>(o: T): T => { const s = keepAdvanced(o.style); return withStyle(o, Object.keys(s).length ? s : undefined); };
  if (hit.kind === "widget") return mapWidget(site, page, id, clear);
  return mapSection(site, page, hit.section.id, (s) => (hit.kind === "section" ? clear(s) : { ...s, columns: s.columns.map((c) => (c.id === id ? clear(c) : c)) }));
}

/** Delete, saying what went (the toast reads "Deleted Button. Undo"). A section's last column stays: deleting it says so. */
export function deleteNode(site: DesignSite, page: number, id: string): { site: DesignSite; what: string } {
  const hit = findInSite(site, page, id);
  if (!hit) return { site, what: "" };
  const what = hit.kind === "section" ? "section" : hit.kind === "column" ? "column" : (WIDGETS[hit.widget!.type]?.label ?? hit.widget!.type).toLowerCase();
  const next = removeNode(site, page, id);
  return { site: next, what: next === site ? "" : what };
}
