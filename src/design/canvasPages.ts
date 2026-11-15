/**
 * design/canvasPages.ts — more than one page in a Canvas Studio design (port
 * from the older Creative Studio, builder/adapters/mybrand/scene.ts addPage,
 * duplicatePage, removePage, movePage, MAX_PAGES; 11 Nov 2026): a business
 * card's front and back, a set of slides.
 *
 * A canvas design is already a site of pages (DesignSite.pages, one canvas
 * each); this is the bottom page strip's rules on that seam. Duplicate reuses
 * the Pages manager's copy (design/pagesOps.ts duplicatePage: fresh ids for
 * everything on it); adding, deleting and moving are the canvas's own,
 * because a canvas has no home page and no addresses.
 *
 * Pure: site in, NEW site out (one undo step each).
 */
import type { DesignDoc, DesignSite } from "./schema";
import { duplicatePage } from "./pagesOps";

/** The older studio's cap. */
export const MAX_CANVAS_PAGES = 20;

/** "Page 3": the first page name not taken. */
function pageName(site: DesignSite): string {
  let n = site.pages.length + 1;
  while (site.pages.some((p) => p.title === `Page ${n}`)) n++;
  return `Page ${n}`;
}

function freshPageId(site: DesignSite, base: string): string {
  let id = base;
  let n = 2;
  while (site.pages.some((p) => p.id === id || p.sections.some((s) => s.id === `${id}-canvas`))) id = `${base}-${n++}`;
  return id;
}

/** A new, empty page right after `index`: the same size, theme and background as that page. */
export function addCanvasPage(site: DesignSite, index: number): { site: DesignSite; index: number } {
  const from = site.pages[index] ?? site.pages[site.pages.length - 1];
  if (!from || site.pages.length >= MAX_CANVAS_PAGES) return { site, index };
  const id = freshPageId(site, `page-${site.pages.length + 1}`);
  const bg = from.sections[0]?.style;
  const page: DesignDoc = {
    ...JSON.parse(JSON.stringify({ ...from, sections: [] })),
    id, title: pageName(site),
    sections: [{ id: `${id}-canvas`, ...(bg ? { style: JSON.parse(JSON.stringify(bg)) } : {}), columns: [{ id: `${id}-canvas-c1`, widgets: [] }] }],
  };
  delete (page as Partial<DesignDoc>).meta;
  const at = Math.min(site.pages.length, Math.max(0, index + 1));
  return { site: { ...site, pages: [...site.pages.slice(0, at), page, ...site.pages.slice(at)] }, index: at };
}

/** A copy of the page right after it, everything on it with fresh ids. */
export function duplicateCanvasPage(site: DesignSite, index: number): { site: DesignSite; index: number } {
  if (!site.pages[index] || site.pages.length >= MAX_CANVAS_PAGES) return { site, index };
  const r = duplicatePage(site, index);
  // A canvas page has no address: keep the copy's name plain.
  const pages = r.site.pages.map((p, i) => {
    if (i !== r.index) return p;
    const { meta, ...rest } = p;
    void meta;
    return { ...rest, title: pageName(site) } as DesignDoc;
  });
  return { site: { ...r.site, pages }, index: r.index };
}

/** Delete a page (never the last one). */
export function deleteCanvasPage(site: DesignSite, index: number): DesignSite {
  if (site.pages.length <= 1 || !site.pages[index]) return site;
  return { ...site, pages: site.pages.filter((_, i) => i !== index) };
}

/** Move a page one place left (-1) or right (1); any page may move, the first too. */
export function moveCanvasPage(site: DesignSite, index: number, delta: -1 | 1): DesignSite {
  const to = index + delta;
  if (!site.pages[index] || to < 0 || to >= site.pages.length) return site;
  const pages = [...site.pages];
  [pages[index], pages[to]] = [pages[to], pages[index]];
  return { ...site, pages };
}
