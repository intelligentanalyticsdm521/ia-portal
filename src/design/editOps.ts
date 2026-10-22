/**
 * design/editOps.ts — every change the builder makes, as a pure function:
 * document in, NEW document out. Undo is a list of these values.
 *
 * Content edits (`setSlot`) never touch style; style edits (`setStyle`) and
 * theme switches (`setTheme`) never touch content. The tests pin both.
 */
import type { Column, DesignDoc, DesignSite, Section, SlotValue, StyleProps, StyleSet, ThemeRef, WidgetNode } from "./schema";
import { WIDGETS } from "./widgets";
import { blankWidget } from "./widgets/types";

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
}

/** The next free id with this prefix, across the whole site. */
export function freshId(site: DesignSite, prefix: string): string {
  const used = new Set<string>();
  const add = (ss: Section[]) => ss.forEach((s) => { used.add(s.id); s.columns.forEach((c) => { used.add(c.id); c.widgets.forEach((w) => used.add(w.id)); }); });
  add(site.header); add(site.footer); site.pages.forEach((p) => add(p.sections));
  const base = prefix.toLowerCase().replace(/[^a-z0-9]+/g, "") || "x";
  let n = 1;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function regionSections(site: DesignSite, page: number, region: Region): Section[] {
  return region === "header" ? site.header : region === "footer" ? site.footer : site.pages[page]?.sections ?? [];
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
        const wi = c.widgets.findIndex((w) => w.id === id);
        if (wi >= 0) return { kind: "widget", region, section: s, sectionIndex: si, column: c, columnIndex: ci, widget: c.widgets[wi], widgetIndex: wi };
      }
    }
  }
  return null;
}

/** Rebuild the region holding `sectionId` with `fn` applied to its section list. */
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

function mapWidget(site: DesignSite, page: number, id: string, fn: (w: WidgetNode) => WidgetNode): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind !== "widget") return site;
  return mapSection(site, page, hit.section.id, (s) => ({
    ...s,
    columns: s.columns.map((c) => (c.id === hit.column!.id ? { ...c, widgets: c.widgets.map((w) => (w.id === id ? fn(w) : w)) } : c)),
  }));
}

/* ── Content ─────────────────────────────────────────────────────────────── */

export function setSlot(site: DesignSite, page: number, widgetId: string, slot: string, value: SlotValue): DesignSite {
  return mapWidget(site, page, widgetId, (w) => ({ ...w, content: { ...w.content, [slot]: value } }));
}

export function setOption(site: DesignSite, page: number, widgetId: string, key: string, value: string | number | boolean): DesignSite {
  return mapWidget(site, page, widgetId, (w) => ({ ...w, options: { ...(w.options ?? {}), [key]: value } }));
}

/* ── Look ────────────────────────────────────────────────────────────────── */

function patchStyle(style: StyleSet | undefined, device: "base" | "tablet" | "phone", patch: Partial<StyleProps>): StyleSet | undefined {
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

/** Set look on a section, column or widget. Content is never read or written. */
export function setStyle(site: DesignSite, page: number, id: string, device: "base" | "tablet" | "phone", patch: Partial<StyleProps>): DesignSite {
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

function withStyle<T extends { style?: StyleSet }>(o: T, style: StyleSet | undefined): T {
  const next = { ...o };
  if (style) next.style = style; else delete next.style;
  return next;
}

/** A theme switch: one field on the site and on every page; no slot is touched. */
export function setTheme(site: DesignSite, theme: ThemeRef): DesignSite {
  return { ...site, theme, pages: site.pages.map((p) => ({ ...p, theme })) };
}

export function patchSection(site: DesignSite, page: number, id: string, patch: Partial<Omit<Section, "id" | "columns">>): DesignSite {
  return mapSection(site, page, id, (s) => ({ ...s, ...patch }));
}

/* ── Structure ───────────────────────────────────────────────────────────── */

/** Add a widget of `type` after the selected widget, or at the end of the selected column/section. */
export function addWidget(site: DesignSite, page: number, type: string, at: string | null): { site: DesignSite; id: string } {
  const def = WIDGETS[type];
  if (!def) return { site, id: "" };
  const id = freshId(site, type);
  const w = blankWidget(def, id);
  const hit = at ? findInSite(site, page, at) : null;
  if (!hit) {
    const sid = freshId(site, "section");
    const s: Section = { id: sid, columns: [{ id: `${sid}-c1`, widgets: [w] }] };
    return { site: mapRegion(site, page, "page", (list) => [...list, s]), id };
  }
  const colId = hit.column?.id ?? hit.section.columns[hit.section.columns.length - 1].id;
  const after = hit.kind === "widget" ? hit.widgetIndex! + 1 : null;
  return {
    id,
    site: mapSection(site, page, hit.section.id, (s) => ({
      ...s,
      columns: s.columns.map((c) => {
        if (c.id !== colId) return c;
        const ws = [...c.widgets];
        ws.splice(after ?? ws.length, 0, w);
        return { ...c, widgets: ws };
      }),
    })),
  };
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
  return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.filter((w) => w.id !== id) })) }));
}

export function moveNode(site: DesignSite, page: number, id: string, delta: -1 | 1): DesignSite {
  const hit = findInSite(site, page, id);
  if (!hit) return site;
  const swap = <T>(arr: T[], i: number): T[] => {
    const j = i + delta;
    if (j < 0 || j >= arr.length) return arr;
    const out = [...arr];
    [out[i], out[j]] = [out[j], out[i]];
    return out;
  };
  if (hit.kind === "section") return mapRegion(site, page, hit.region, (list) => swap(list, hit.sectionIndex));
  if (hit.kind === "column") return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: swap(s.columns, hit.columnIndex!) }));
  return mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: s.columns.map((c) => (c.id === hit.column!.id ? { ...c, widgets: swap(c.widgets, hit.widgetIndex!) } : c)) }));
}

/** Copy a widget or section with fresh ids, placed right after it. */
export function duplicateNode(site: DesignSite, page: number, id: string): { site: DesignSite; id: string } {
  const hit = findInSite(site, page, id);
  if (!hit || hit.kind === "column") return { site, id };
  if (hit.kind === "widget") {
    const nid = freshId(site, hit.widget!.type);
    const copy: WidgetNode = { ...JSON.parse(JSON.stringify(hit.widget)), id: nid };
    return {
      id: nid,
      site: mapSection(site, page, hit.section.id, (s) => ({ ...s, columns: s.columns.map((c) => (c.id === hit.column!.id ? { ...c, widgets: [...c.widgets.slice(0, hit.widgetIndex! + 1), copy, ...c.widgets.slice(hit.widgetIndex! + 1)] } : c)) })),
    };
  }
  let next = site;
  const sid = freshId(next, "section");
  const copy: Section = JSON.parse(JSON.stringify(hit.section));
  copy.id = sid;
  copy.columns = copy.columns.map((c, ci) => ({ ...c, id: `${sid}-c${ci + 1}`, widgets: c.widgets.map((w, wi) => ({ ...w, id: `${sid}-c${ci + 1}-${w.type.replace(/[^a-z]/g, "")}${wi + 1}` })) }));
  next = mapRegion(next, page, hit.region, (list) => [...list.slice(0, hit.sectionIndex + 1), copy, ...list.slice(hit.sectionIndex + 1)]);
  return { site: next, id: sid };
}

export function addPage(site: DesignSite, title: string): { site: DesignSite; index: number } {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  let id = slug;
  let n = 2;
  while (site.pages.some((p) => p.id === id)) id = `${slug}-${n++}`;
  const page: DesignDoc = { schema: "ia-design", version: 1, mode: "website", id, title, meta: { slug: id }, theme: site.theme, sections: [] };
  return { site: { ...site, pages: [...site.pages, page] }, index: site.pages.length };
}

/** Every slot value in the site, in order: the content fingerprint the theme test compares. */
export function contentOf(site: DesignSite): string {
  const out: unknown[] = [];
  const add = (ss: Section[]) => ss.forEach((s) => s.columns.forEach((c) => c.widgets.forEach((w) => out.push([w.id, w.type, w.content]))));
  add(site.header); site.pages.forEach((p) => add(p.sections)); add(site.footer);
  return JSON.stringify(out);
}
