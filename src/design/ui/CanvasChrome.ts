/**
 * design/ui/CanvasChrome.ts — the Elementor-style editing layer drawn over
 * the canvas iframe (28 Oct 2026, D-BUILDER-SECTION-HANDLE,
 * D-BUILDER-SELECTION-OUTLINE, D-BUILDER-DRAG-BETWEEN,
 * D-BUILDER-ADD-SECTION-ON-CANVAS, D-BUILDER-DRAG-FROM-PANEL):
 *
 *   · hover a section: its handle (+ add section above, the six dots that
 *     select it and drag it, duplicate, delete);
 *   · hover a column of a multi-column section: a small handle selects it;
 *   · one click on a widget selects THE WIDGET; a click on a section's empty
 *     space selects the section;
 *   · the selection box is the union of everything the widget draws, so the
 *     whole widget sits inside it;
 *   · drag a widget (or a widget tile from the panel) to any column or
 *     Container, with a line where it will land; drag a section by its
 *     handle to reorder;
 *   · after the last section: "+ Add section" (pick a structure) and "Add
 *     template".
 *
 * 1 Nov 2026 (parity spec item 1): the widget handle is a toolbar (Edit,
 * Duplicate, Delete), the column handle can delete, a right-click opens the
 * builder's menu, and keys pressed on the canvas reach the builder. Empty
 * columns and Containers say "Drop widgets here"; an empty page opens the
 * structure picker ("Add your first section").
 *
 * Plain DOM, no React: the iframe document is rebuilt on every edit (it IS
 * the compiler's output), so the layer is installed again on each load. The
 * iframe runs no scripts; this module's listeners belong to the Portal. None
 * of it is in the published bytes: it is added to the canvas document only.
 */
import type { DropTarget } from "../editOps";

export type NodeKind = "section" | "column" | "widget" | "box";

/** What is being dragged: a tile from the panel, a widget on the canvas, or a section by its handle. */
export type DragPayload = { kind: "new"; type: string } | { kind: "move"; id: string } | { kind: "section"; id: string };

export interface Structure {
  label: string;
  spans: number[];
}

export interface ChromeApi {
  kindOf: (id: string) => NodeKind | null;
  /** The page's sections, in order (the header and footer of a site are not reordered here). */
  sectionIds: () => string[];
  /** Index (among sectionIds) where the bottom "Add section" area goes: the end, or above an email's footer. */
  addAreaIndex: () => number;
  /** The section a column or widget belongs to. */
  sectionOf: (id: string) => string | null;
  columnsOf: (sectionId: string) => string[];
  /** The ids a column or Container holds, in order. */
  childrenOf: (ownerId: string) => string[];
  /** Is this column / Container laid out side by side (drop by x, not y)? */
  ownerIsRow: (ownerId: string) => boolean;
  ownerOf: (widgetId: string) => { ownerId: string; index: number } | null;
  canDrop: (movingId: string | null, ownerId: string) => boolean;
  label: (id: string) => string;
  structures: Structure[];
  selected: () => string | null;
  /** An "Add section" area opened above a section by its handle's +, or null. */
  openAddAt: () => number | null;
  setOpenAddAt: (index: number | null) => void;
  /** The area in the "pick a structure" state. */
  picking: () => number | null;
  setPicking: (index: number | null) => void;
  payload: () => DragPayload | null;
  setPayload: (p: DragPayload | null) => void;
  onSelect: (id: string | null) => void;
  /** Shift-click a widget: add it to the selection, or take it away (multi-select). */
  onSelectMore?: (id: string) => void;
  /** The others selected with the one the panel shows. */
  others?: () => string[];
  onAddSection: (index: number, spans: number[]) => void;
  onOpenTemplates: (index: number) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onDropNew: (type: string, to: DropTarget | { newSectionAt: number }) => void;
  onDropMove: (id: string, to: DropTarget | { newSectionAt: number }) => void;
  onDropSection: (id: string, index: number) => void;
  /** Right-click on the canvas: the element under the pointer (null: the page), at the pointer, in the iframe's own coordinates. */
  onContext?: (id: string | null, x: number, y: number) => void;
  /** A key pressed while the canvas has the focus (Delete, Ctrl+D, Ctrl+C...). */
  onKey?: (e: KeyboardEvent) => void;
  /** Double-click on words: type them in place (the builder decides which slot and when it is kept). */
  onEditText?: (id: string, target: Element) => boolean;
}

const BLUE = "#38BDF8";
/** Small handle icons (inline SVG, drawn in the canvas only). */
const I_EDIT = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
const I_DUP = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>';
const I_DEL = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
const SECTION = "#2563EB";

export const CHROME_CSS = `
[data-ds-id]{cursor:default}
[data-ds-hidden]{display:none!important}
.ds-col:empty,.ds-box:empty{min-height:56px;outline:1px dashed #94A3B8;outline-offset:-4px;display:flex;align-items:center;justify-content:center}
.ds-col:empty::before,.ds-box:empty::before{content:"Drop widgets here";font:12px/1.3 Inter,system-ui,sans-serif;color:#64748B;pointer-events:none}
/* A section holding an open menu sits over the sections after it (each section's inner box is z-index 1, so a later one, its empty "Drop widgets here" column too, painted over an open mega panel). */
.ds-s:has(.ds-mm-open),.ds-s:has(.ds-nav.ds-open){z-index:25}
#ds-chrome{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none;font:12px/1 Inter,system-ui,sans-serif}
#ds-chrome .b{position:absolute;box-sizing:border-box;pointer-events:none}
#ds-chrome .hov{border:1px dashed ${BLUE}}
#ds-chrome .hs{border:1px solid ${SECTION}}
#ds-chrome .sel{border:2px solid ${BLUE}}
#ds-chrome .sels{border:2px solid ${SECTION}}
#ds-chrome .tag{position:absolute;pointer-events:auto;display:flex;gap:0;background:${SECTION};border-radius:0 0 6px 6px;box-shadow:0 2px 6px rgba(0,0,0,.2);transform:translateX(-50%)}
#ds-chrome .tag [data-ds-act],#ds-chrome .wtag [data-ds-act]{all:unset;cursor:pointer;color:#fff;width:24px;height:22px;display:grid;place-items:center;font-size:13px;line-height:1}
#ds-chrome .tag [data-ds-act]:hover,#ds-chrome .wtag [data-ds-act]:hover{background:rgba(255,255,255,.22)}
#ds-chrome .tag [data-ds-act=grab]{cursor:grab;font-size:15px;letter-spacing:-2px}
#ds-chrome .tag [draggable=true],#ds-chrome .wtag [draggable=true]{-webkit-user-drag:element;user-select:none}
#ds-chrome .wtag{position:absolute;pointer-events:auto;display:flex;background:${BLUE};border-radius:4px 4px 0 0}
#ds-chrome .wtag span.n{color:#0F1F2A;font-weight:700;padding:0 6px;display:grid;place-items:center;font-size:11px}
#ds-chrome .wtag [data-ds-act]{color:#0F1F2A}
#ds-chrome .wtag [data-ds-act=wdel]:hover,#ds-chrome .ctag [data-ds-act=cdel]:hover{background:#DC2626;color:#fff}
#ds-chrome .ctag{position:absolute;pointer-events:auto;background:#64748B;border-radius:0 0 4px 0}
#ds-chrome .ctag{display:flex}
#ds-chrome .ctag button{all:unset;cursor:pointer;color:#fff;padding:3px 6px;font-size:11px;display:inline-flex;align-items:center;gap:4px}
#ds-chrome .line{position:absolute;background:${BLUE};pointer-events:none;border-radius:2px;box-shadow:0 0 0 1px #fff}
#ds-chrome .zone{position:absolute;pointer-events:none;background:rgba(56,189,248,.12);border:2px dashed ${BLUE};box-sizing:border-box}
.ds-add-area{margin:18px auto;max-width:860px;border:2px dashed #94A3B8;border-radius:8px;padding:22px 16px;text-align:center;font:13px/1.4 Inter,system-ui,sans-serif;color:#475569;background:rgba(255,255,255,.65)}
.ds-add-area.ds-drop{border-color:${BLUE};background:rgba(56,189,248,.12)}
.ds-add-area button{all:unset;cursor:pointer}
.ds-add-area .ds-round{width:40px;height:40px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font-size:22px;margin:0 6px;vertical-align:middle}
.ds-add-area .ds-plus{background:#D63A6C}
.ds-add-area .ds-tpl{background:#475569;font-size:16px}
.ds-add-area .ds-hint{display:block;margin-top:10px}
.ds-add-area .ds-x{float:right;color:#64748B;font-size:16px;padding:0 4px}
.ds-add-area .ds-structs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:10px}
.ds-add-area .ds-struct{display:flex;gap:3px;width:86px;height:44px;padding:4px;border:1px solid #CBD5E1;border-radius:4px;background:#fff;box-sizing:border-box}
.ds-add-area .ds-struct:hover{border-color:${SECTION}}
.ds-add-area .ds-struct i{display:block;background:#CBD5E1;border-radius:2px}
.ds-add-area .ds-struct:hover i{background:#93C5FD}
td.ds-add-cell{padding:0 16px}
`;

interface Box { left: number; top: number; right: number; bottom: number }

/** Install the layer on a freshly loaded canvas document. Returns repaint, for a selection change. */
export function installChrome(win: Window, d: Document, api: ChromeApi): { repaint: () => void } {
  let st = d.getElementById("ds-builder-chrome");
  if (!st) {
    st = d.createElement("style");
    st.id = "ds-builder-chrome";
    st.textContent = CHROME_CSS;
    d.head.appendChild(st);
  }
  // The phone menu's style (phoneMenuStyles.ts) shows while a Menu is folded and its script has marked it;
  // the canvas runs no scripts, so the layer marks it the same way: its Menu button is showing.
  const markFolded = () => d.querySelectorAll(".ds-nav.ds-ps-s,.ds-nav.ds-ps-a,.ds-nav.ds-ps-d").forEach((n) => {
    const b = n.querySelector(".ds-nav-tg");
    n.classList.toggle("ds-pxj", !!b && win.getComputedStyle(b).display !== "none");
  });
  markFolded();
  win.addEventListener("resize", markFolded);
  const layer = d.createElement("div");
  layer.id = "ds-chrome";
  d.body.appendChild(layer);
  let hoverWidget: string | null = null;
  let hoverSection: string | null = null;
  let hoverColumn: string | null = null;
  let drop: { line?: Box; zone?: Box; vertical?: boolean } | null = null;

  const els = (id: string): Element[] => [...d.querySelectorAll(`[data-ds-id="${cssEsc(id)}"]`)];
  const sx = () => win.scrollX;
  const sy = () => win.scrollY;

  /** Everything an id draws, as one box in viewport coordinates; widgets include what overflows them. */
  const rectOf = (id: string): Box | null => {
    const list = els(id);
    if (!list.length) return null;
    const kind = api.kindOf(id);
    let b: Box | null = null;
    const add = (r: DOMRect) => {
      if (!r.width && !r.height) return;
      b = b ? { left: Math.min(b.left, r.left), top: Math.min(b.top, r.top), right: Math.max(b.right, r.right), bottom: Math.max(b.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };
    for (const el of list) {
      add(el.getBoundingClientRect());
      if (kind === "widget" || kind === "box") {
        const kids = el.querySelectorAll("*");
        for (let i = 0; i < kids.length && i < 400; i++) add(kids[i].getBoundingClientRect());
      }
    }
    return b;
  };
  /** A column's box; an email draws a one-column section without a column element, so its section's box. */
  const colRect = (id: string): Box | null => rectOf(id) ?? (api.sectionOf(id) ? rectOf(api.sectionOf(id)!) : null);

  const place = (el: HTMLElement, b: Box, pad = 0) => {
    el.style.left = `${b.left + sx() - pad}px`;
    el.style.top = `${b.top + sy() - pad}px`;
    el.style.width = `${Math.max(0, b.right - b.left + pad * 2)}px`;
    el.style.height = `${Math.max(0, b.bottom - b.top + pad * 2)}px`;
  };
  const box = (cls: string, b: Box, pad = 0) => {
    const el = d.createElement("div");
    el.className = `b ${cls}`;
    place(el, b, pad);
    layer.appendChild(el);
    return el;
  };

  /* ── The Add section areas: at the end (or above an email's footer), and above a section when its + is pressed. ── */
  // An empty page opens the picker by itself: "Add your first section".
  const areaHtml = (index: number) => (api.picking() === index || !api.sectionIds().length
    ? `${api.sectionIds().length ? `<button type="button" class="ds-x" data-ds-act="close-add" data-ds-index="${index}" title="Close">✕</button><strong>Select your structure</strong>` : "<strong>Add your first section: pick its columns</strong>"}<div class="ds-structs">${api.structures.map((s, i) => `<button type="button" class="ds-struct" data-ds-act="structure" data-ds-index="${index}" data-ds-struct="${i}" title="${escAttr(s.label)}" aria-label="${escAttr(s.label)}">${s.spans.map((x) => `<i style="flex:${x}"></i>`).join("")}</button>`).join("")}</div>${api.sectionIds().length ? "" : `<span class="ds-hint"><button type="button" data-ds-act="template" data-ds-index="${index}" style="text-decoration:underline">Or start from a template</button>, or drag a widget here.</span>`}`
    : `<button type="button" class="ds-round ds-plus" data-ds-act="pick" data-ds-index="${index}" title="Add section">+</button><button type="button" class="ds-round ds-tpl" data-ds-act="template" data-ds-index="${index}" title="Add template">▤</button><span class="ds-hint">Drag a widget here, or add a section</span>`);
  const placeArea = (index: number) => {
    const ids = api.sectionIds();
    const area = d.createElement("div");
    area.className = "ds-add-area";
    area.setAttribute("data-ds-area", String(index));
    area.innerHTML = areaHtml(index);
    // Above section `index`, or after the one before it.
    const anchorId = index < ids.length ? ids[index] : ids[ids.length - 1];
    const anchor = anchorId ? d.querySelector(`[data-ds-id="${cssEsc(anchorId)}"]`) : null;
    const before = index < ids.length;
    if (anchor && anchor.tagName === "TD") {
      const tr = d.createElement("tr");
      const td = d.createElement("td");
      td.className = "ds-add-cell";
      td.appendChild(area);
      tr.appendChild(td);
      const row = anchor.parentElement!;
      row.parentElement!.insertBefore(tr, before ? row : row.nextSibling);
    } else if (anchor) {
      anchor.parentElement!.insertBefore(area, before ? anchor : anchor.nextSibling);
    } else {
      const main = d.querySelector("main") ?? d.querySelector("table.ec > tbody, table.ec") ?? d.body;
      if (main.tagName === "TBODY" || main.tagName === "TABLE") {
        const tr = d.createElement("tr");
        const td = d.createElement("td");
        td.className = "ds-add-cell";
        td.appendChild(area);
        tr.appendChild(td);
        main.appendChild(tr);
      } else main.appendChild(area);
    }
  };
  const placeAreas = () => {
    d.querySelectorAll("[data-ds-area]").forEach((a) => { const cell = a.parentElement; if (cell?.classList.contains("ds-add-cell")) cell.parentElement?.remove(); else a.remove(); });
    const end = api.addAreaIndex();
    const open = api.openAddAt();
    if (open !== null && open !== end) placeArea(open);
    placeArea(end);
  };

  /* ── Paint ── */
  const repaint = () => {
    layer.textContent = "";
    const sel = api.selected();
    if (hoverSection && hoverSection !== sel) { const r = rectOf(hoverSection); if (r) box("hs", r); }
    if (hoverWidget && hoverWidget !== sel) { const r = rectOf(hoverWidget); if (r) box("hov", r, 2); }
    for (const o of api.others?.() ?? []) { const r = rectOf(o); if (r) box("sel", r, 3); }
    if (sel) {
      const k = api.kindOf(sel);
      const r = k === "column" ? colRect(sel) : rectOf(sel);
      if (r) box(k === "section" ? "sels" : "sel", r, k === "section" ? 0 : 3);
    }
    // The section handle: on the hovered section, else on the selected one.
    const handleFor = hoverSection ?? (sel && api.kindOf(sel) === "section" ? sel : sel ? api.sectionOf(sel) : null);
    if (handleFor && api.sectionIds().includes(handleFor)) {
      const r = rectOf(handleFor);
      if (r) {
        const tag = d.createElement("div");
        tag.className = "tag";
        tag.style.left = `${(r.left + r.right) / 2 + sx()}px`;
        tag.style.top = `${r.top + sy()}px`;
        tag.innerHTML = `<button type="button" data-ds-act="add-above" data-ds-for="${escAttr(handleFor)}" title="Add section">+</button><span role="button" tabindex="0" data-ds-act="grab" data-ds-for="${escAttr(handleFor)}" draggable="true" title="Select section (drag to move)">⠿</span><button type="button" data-ds-act="dup" data-ds-for="${escAttr(handleFor)}" title="Duplicate section" aria-label="Duplicate section">${I_DUP}</button><button type="button" data-ds-act="del" data-ds-for="${escAttr(handleFor)}" title="Delete section" aria-label="Delete section">${I_DEL}</button>`;
        layer.appendChild(tag);
      }
    }
    // A column handle, in a section with more than one column.
    if (hoverColumn) {
      const r = colRect(hoverColumn);
      if (r && rectOf(hoverColumn)) {
        const tag = d.createElement("div");
        tag.className = "ctag";
        tag.style.left = `${r.left + sx()}px`;
        tag.style.top = `${r.top + sy()}px`;
        tag.innerHTML = `<button type="button" data-ds-act="select" data-ds-for="${escAttr(hoverColumn)}" title="Edit column">${I_EDIT} Column</button><button type="button" data-ds-act="cdel" data-ds-for="${escAttr(hoverColumn)}" title="Delete column" aria-label="Delete column">${I_DEL}</button>`;
        layer.appendChild(tag);
      }
    }
    // The widget's own handle: its name; drag it to move the widget.
    const wFor = hoverWidget ?? (sel && (api.kindOf(sel) === "widget" || api.kindOf(sel) === "box") ? sel : null);
    if (wFor) {
      const r = rectOf(wFor);
      if (r) {
        const tag = d.createElement("div");
        tag.className = "wtag";
        tag.style.left = `${Math.max(0, r.right - 3 + sx())}px`;
        tag.style.top = `${Math.max(0, r.top - 25 + sy())}px`;
        tag.style.transform = "translateX(-100%)";
        const f = escAttr(wFor);
        tag.innerHTML = `<span class="n">${escHtml(api.label(wFor))}</span><span role="button" tabindex="0" data-ds-act="wgrab" data-ds-for="${f}" draggable="true" title="Edit (drag to move)" aria-label="Edit">${I_EDIT}</span><button type="button" data-ds-act="wdup" data-ds-for="${f}" title="Duplicate" aria-label="Duplicate">${I_DUP}</button><button type="button" data-ds-act="wdel" data-ds-for="${f}" title="Delete" aria-label="Delete">${I_DEL}</button>`;
        layer.appendChild(tag);
      }
    }
    if (drop?.zone) box("zone", drop.zone);
    if (drop?.line) {
      const l = d.createElement("div");
      l.className = "line";
      const b = drop.line;
      if (drop.vertical) { l.style.left = `${b.left + sx() - 2}px`; l.style.top = `${b.top + sy()}px`; l.style.width = "4px"; l.style.height = `${b.bottom - b.top}px`; }
      else { l.style.left = `${b.left + sx()}px`; l.style.top = `${b.top + sy() - 2}px`; l.style.width = `${b.right - b.left}px`; l.style.height = "4px"; }
      layer.appendChild(l);
    }
  };

  /* ── What is under the pointer ── */
  const annotatedAt = (x: number, y: number): Element | null => {
    const el = d.elementFromPoint(x, y);
    return el?.closest?.("[data-ds-id]") ?? null;
  };
  const inside = (b: Box | null, x: number, y: number) => !!b && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  /** The widget under the pointer: the deepest one whose drawn box holds the point (margins between paragraphs included). */
  const widgetAt = (x: number, y: number): string | null => {
    let el = annotatedAt(x, y);
    while (el) {
      const id = el.getAttribute("data-ds-id")!;
      const k = api.kindOf(id);
      if (k === "widget" || k === "box") return id;
      if (k === "column" || k === "section") {
        // The point is on a column or section: is it inside one of its widgets' boxes (between two paragraphs)?
        const cols = k === "section" ? api.columnsOf(id) : [id];
        const deep = (ids: string[]): string | null => {
          for (const w of ids) {
            if (!inside(rectOf(w), x, y)) continue;
            if (api.kindOf(w) === "box") return deep(api.childrenOf(w)) ?? w;
            return w;
          }
          return null;
        };
        for (const c of cols) { const hit = deep(api.childrenOf(c)); if (hit) return hit; }
        return null;
      }
      el = el.parentElement?.closest("[data-ds-id]") ?? null;
    }
    return null;
  };
  const sectionAt = (x: number, y: number): string | null => {
    for (const id of api.sectionIds()) if (inside(rectOf(id), x, y)) return id;
    return null;
  };
  const columnAt = (sectionId: string, x: number, y: number): string | null => {
    const cols = api.columnsOf(sectionId);
    if (cols.length < 2) return null;
    for (const c of cols) if (inside(rectOf(c), x, y)) return c;
    return null;
  };

  /** Where a drop at (x, y) lands, and the line that shows it. */
  const targetAt = (x: number, y: number, movingId: string | null): { to: DropTarget | { newSectionAt: number }; line?: Box; zone?: Box; vertical?: boolean } | null => {
    const el = d.elementFromPoint(x, y);
    const area = el?.closest?.("[data-ds-area]");
    if (area) return { to: { newSectionAt: Number(area.getAttribute("data-ds-area")) } };
    const inOwner = (ownerId: string): { to: DropTarget; line?: Box; zone?: Box; vertical?: boolean } => {
      const kids = api.childrenOf(ownerId);
      const row = api.ownerIsRow(ownerId);
      const ob = colRect(ownerId) ?? { left: x - 40, right: x + 40, top: y - 10, bottom: y + 10 };
      if (!kids.length) return { to: { ownerId, index: 0 }, zone: ob };
      for (let i = 0; i < kids.length; i++) {
        const r = rectOf(kids[i]);
        if (!r) continue;
        const before = row ? x < (r.left + r.right) / 2 : y < (r.top + r.bottom) / 2;
        if (before) return { to: { ownerId, index: i }, vertical: row, line: row ? { left: r.left - 4, right: r.left - 4, top: r.top, bottom: r.bottom } : { left: r.left, right: r.right, top: r.top - 4, bottom: r.top - 4 } };
      }
      const last = rectOf(kids[kids.length - 1]) ?? ob;
      return { to: { ownerId, index: kids.length }, vertical: row, line: row ? { left: last.right + 4, right: last.right + 4, top: last.top, bottom: last.bottom } : { left: last.left, right: last.right, top: last.bottom + 4, bottom: last.bottom + 4 } };
    };
    let ann = annotatedAt(x, y);
    while (ann) {
      const id = ann.getAttribute("data-ds-id")!;
      const k = api.kindOf(id);
      if (k === "widget" || (k === "box" && id === movingId)) {
        const o = api.ownerOf(id);
        if (o && api.canDrop(movingId, o.ownerId)) {
          const r = rectOf(id)!;
          const row = api.ownerIsRow(o.ownerId);
          const after = row ? x > (r.left + r.right) / 2 : y > (r.top + r.bottom) / 2;
          return { to: { ownerId: o.ownerId, index: o.index + (after ? 1 : 0) }, vertical: row, line: row ? { left: after ? r.right + 4 : r.left - 4, right: after ? r.right + 4 : r.left - 4, top: r.top, bottom: r.bottom } : { left: r.left, right: r.right, top: after ? r.bottom + 4 : r.top - 4, bottom: after ? r.bottom + 4 : r.top - 4 } };
        }
      } else if (k === "box" || k === "column") {
        if (api.canDrop(movingId, id)) return inOwner(id);
      } else if (k === "section") {
        const cols = api.columnsOf(id);
        let best = cols[0];
        let dist = Infinity;
        for (const c of cols) {
          const r = colRect(c);
          if (!r) continue;
          const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
          if (dx < dist) { dist = dx; best = c; }
        }
        if (best && api.canDrop(movingId, best)) return inOwner(best);
      }
      ann = ann.parentElement?.closest("[data-ds-id]") ?? null;
    }
    return null;
  };
  const sectionDropAt = (y: number): { index: number; line: Box } | null => {
    const ids = api.sectionIds();
    if (!ids.length) return null;
    for (let i = 0; i < ids.length; i++) {
      const r = rectOf(ids[i]);
      if (r && y < (r.top + r.bottom) / 2) return { index: i, line: { left: r.left, right: r.right, top: r.top, bottom: r.top } };
    }
    const r = rectOf(ids[ids.length - 1])!;
    return { index: ids.length, line: { left: r.left, right: r.right, top: r.bottom, bottom: r.bottom } };
  };

  /* ── Listeners ── */
  d.addEventListener("mousemove", (e) => {
    // While a button is held a drag may be starting from a handle: repainting now would remove the handle and cancel it.
    if (api.payload() || e.buttons) return;
    const t = e.target as Element | null;
    if (t?.closest?.("#ds-chrome")) return;
    const w = widgetAt(e.clientX, e.clientY);
    const s = sectionAt(e.clientX, e.clientY);
    const c = s ? columnAt(s, e.clientX, e.clientY) : null;
    if (w !== hoverWidget || s !== hoverSection || c !== hoverColumn) { hoverWidget = w; hoverSection = s; hoverColumn = c; repaint(); }
  });
  d.addEventListener("mouseleave", () => { hoverWidget = hoverSection = hoverColumn = null; repaint(); });

  d.addEventListener("click", (e) => {
    e.preventDefault();
    const t = e.target as Element | null;
    const act = t?.closest?.("[data-ds-act]");
    if (act) {
      e.stopPropagation();
      const a = act.getAttribute("data-ds-act");
      const id = act.getAttribute("data-ds-for") ?? "";
      const index = Number(act.getAttribute("data-ds-index"));
      if (a === "grab" || a === "select" || a === "wgrab") api.onSelect(id);
      else if (a === "dup" || a === "wdup") api.onDuplicate(id);
      else if (a === "del" || a === "wdel" || a === "cdel") api.onDelete(id);
      else if (a === "add-above") { const i = api.sectionIds().indexOf(id); api.setOpenAddAt(i); api.setPicking(i); placeAreas(); repaint(); }
      else if (a === "pick") { api.setPicking(index); placeAreas(); repaint(); }
      else if (a === "close-add") { api.setPicking(null); if (api.openAddAt() === index) api.setOpenAddAt(null); placeAreas(); repaint(); }
      else if (a === "structure") { const s = api.structures[Number(act.getAttribute("data-ds-struct"))]; if (s) api.onAddSection(index, s.spans); }
      else if (a === "template") api.onOpenTemplates(index);
      return;
    }
    if (t?.closest?.("[data-ds-area]")) return;
    // One click on a widget selects the widget; on a section's own space, the section.
    const w = widgetAt(e.clientX, e.clientY);
    if (w && e.shiftKey && api.onSelectMore) { api.onSelectMore(w); return; }
    if (w) { api.onSelect(w); return; }
    const ann = annotatedAt(e.clientX, e.clientY);
    const id = ann?.getAttribute("data-ds-id") ?? null;
    if (id && api.kindOf(id) === "column") { api.onSelect(id); return; }
    api.onSelect(sectionAt(e.clientX, e.clientY) ?? id);
  }, true);

  // Right-click: the builder's menu (Edit, Duplicate, Copy, Paste, Paste style, Reset style, Delete).
  d.addEventListener("contextmenu", (e) => {
    if (!api.onContext) return;
    const t = e.target as Element | null;
    if (t?.closest?.("[contenteditable=true]")) return;
    e.preventDefault();
    const handle = t?.closest?.("[data-ds-for]");
    let id: string | null = handle?.getAttribute("data-ds-for") ?? widgetAt(e.clientX, e.clientY);
    if (!id) {
      const ann = annotatedAt(e.clientX, e.clientY);
      const aid = ann?.getAttribute("data-ds-id") ?? null;
      id = aid && api.kindOf(aid) === "column" ? aid : sectionAt(e.clientX, e.clientY) ?? aid;
    }
    if (id) api.onSelect(id);
    api.onContext(id, e.clientX, e.clientY);
  });
  // Keys pressed on the canvas (it has the focus after a click) reach the builder.
  d.addEventListener("keydown", (e) => api.onKey?.(e));
  // Double-click on words: type them in place.
  d.addEventListener("dblclick", (e) => {
    if (!api.onEditText) return;
    const t = e.target as Element | null;
    if (!t || t.closest?.("#ds-chrome") || t.closest?.("[contenteditable=true]")) return;
    const id = widgetAt(e.clientX, e.clientY);
    if (id && api.onEditText(id, t)) { e.preventDefault(); hoverWidget = null; repaint(); }
  });

  // Widgets drag on the canvas (sections drag by their handle only).
  d.querySelectorAll("[data-ds-id]").forEach((el) => {
    const k = api.kindOf(el.getAttribute("data-ds-id")!);
    if (k === "widget" || k === "box") el.setAttribute("draggable", "true");
  });
  d.addEventListener("dragstart", (e) => {
    const t = e.target as Element | null;
    if (t?.closest?.("[contenteditable=true]")) return;
    const grab = t?.closest?.("[data-ds-act=grab]");
    const wgrab = t?.closest?.("[data-ds-act=wgrab]");
    let p: DragPayload | null = null;
    if (grab) p = { kind: "section", id: grab.getAttribute("data-ds-for")! };
    else if (wgrab) p = { kind: "move", id: wgrab.getAttribute("data-ds-for")! };
    else {
      const ann = t?.closest?.("[data-ds-id]");
      const id = ann?.getAttribute("data-ds-id");
      const k = id ? api.kindOf(id) : null;
      if (id && (k === "widget" || k === "box")) p = { kind: "move", id };
    }
    if (!p) { e.preventDefault(); return; }
    api.setPayload(p);
    try { e.dataTransfer?.setData("text/plain", "ds"); if (e.dataTransfer) e.dataTransfer.effectAllowed = "move"; } catch { /* some browsers refuse; the payload is kept here */ }
  });
  const onOver = (e: DragEvent) => {
    const p = api.payload();
    if (!p) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = p.kind === "new" ? "copy" : "move";
    d.querySelectorAll(".ds-add-area.ds-drop").forEach((a) => a.classList.remove("ds-drop"));
    if (p.kind === "section") {
      const s = sectionDropAt(e.clientY);
      drop = s ? { line: s.line } : null;
    } else {
      const t = targetAt(e.clientX, e.clientY, p.kind === "move" ? p.id : null);
      if (t && "newSectionAt" in t.to) {
        d.querySelector(`[data-ds-area="${t.to.newSectionAt}"]`)?.classList.add("ds-drop");
        drop = null;
      } else drop = t ? { line: t.line, zone: t.zone, vertical: t.vertical } : null;
    }
    repaint();
  };
  d.addEventListener("dragover", onOver);
  d.addEventListener("dragenter", onOver);
  d.addEventListener("drop", (e) => {
    const p = api.payload();
    if (!p) return;
    e.preventDefault();
    drop = null;
    api.setPayload(null);
    if (p.kind === "section") {
      const s = sectionDropAt(e.clientY);
      if (s) api.onDropSection(p.id, s.index);
      return;
    }
    const t = targetAt(e.clientX, e.clientY, p.kind === "move" ? p.id : null);
    // Dropped below everything: a new section at the end.
    const to = t?.to ?? { newSectionAt: api.addAreaIndex() };
    if (p.kind === "new") api.onDropNew(p.type, to); else api.onDropMove(p.id, to);
  });
  d.addEventListener("dragend", () => { api.setPayload(null); drop = null; d.querySelectorAll(".ds-add-area.ds-drop").forEach((a) => a.classList.remove("ds-drop")); repaint(); });
  d.addEventListener("dragleave", (e) => { if (!e.relatedTarget) { drop = null; repaint(); } });
  // Pictures arrive after the layout: the boxes follow them.
  d.addEventListener("load", () => repaint(), true);
  win.addEventListener("resize", () => repaint());

  placeAreas();
  repaint();
  return { repaint };
}

function cssEsc(s: string): string {
  return s.replace(/["\\]/g, "\\$&");
}
function escAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
