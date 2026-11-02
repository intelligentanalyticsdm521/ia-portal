/**
 * design/newPage.ts — Website Studio's New page screen (approved mockup
 * MOCKUP_STUDIO_NEW_AND_TEMPLATES_2026-11-02 screen 6), the rules behind it.
 *
 * Page name; Address (made from the name, editable); Search title (a
 * counter out of 60, amber past 60) and Search description (out of 160,
 * amber past 160), the lengths Google shows; Share picture; Show this page
 * in search engines (checked); Add it to the menu (checked); a Google-style
 * preview; Start from Blank page | A page template; Create page. The
 * starting title and description are filled by OUR code from the page name
 * and the business name (no AI call). The same fields stay editable on
 * This page > Page.
 *
 * Pure: site in, NEW site out (one Undo step).
 */
import { pagePathOf } from "./compile";
import { addPage, copySection } from "./editOps";
import { relink, slugFor } from "./pagesOps";
import type { DesignDoc, DesignSite, Section, WidgetNode } from "./schema";
import { NAV_MENU } from "./widgets/site";

/** The lengths Google shows (the counters turn amber past them). */
export const SEARCH_TITLE_MAX = 60;
export const SEARCH_DESCRIPTION_MAX = 160;

/** "12 / 60", and whether it is past the length Google shows. */
export function counter(text: string, max: number): { text: string; over: boolean } {
  const n = String(text ?? "").length;
  return { text: `${n} / ${max}`, over: n > max };
}

/** The address made from the name, not used by another page: "snow-removal". */
export function addressFor(site: DesignSite, name: string): string {
  return slugFor(site, name);
}

/** An address typed in: lower case, letters, numbers and dashes, no slashes at the ends. */
export function cleanAddress(v: string): string {
  return String(v ?? "").toLowerCase().replace(/[^a-z0-9-/]+/g, "-").replace(/-{2,}/g, "-").replace(/^[/-]+|[/-]+$/g, "");
}

/** The starting search title, from the page name and the business name (our code, no AI). */
export function suggestSearchTitle(name: string, business: string): string {
  const n = name.trim(), b = business.trim();
  if (!n) return b;
  return b && b.toLowerCase() !== n.toLowerCase() ? `${n} | ${b}` : n;
}

/** The starting search description, from the page name and the business name (our code, no AI). */
export function suggestSearchDescription(name: string, business: string): string {
  const n = name.trim(), b = business.trim() || "us";
  if (!n) return "";
  return `${n} from ${b}. See what we offer, what it costs and how to get in touch. Call or send a message for a free quote.`;
}

export interface NewPageFields {
  name: string;
  /** The address without slashes ("snow-removal"). */
  address: string;
  searchTitle: string;
  searchDescription: string;
  /** The share picture's address, or "". */
  image: string;
  showInSearch: boolean;
  addToMenu: boolean;
}

/** The screen's starting fields for a name. */
export function startingFields(site: DesignSite, name: string, business: string): NewPageFields {
  return {
    name, address: addressFor(site, name), searchTitle: suggestSearchTitle(name, business),
    searchDescription: suggestSearchDescription(name, business), image: "", showInSearch: true, addToMenu: true,
  };
}

/** Every Menu widget in the header (and the footer), with the new page's link added at the end. */
function addToMenus(site: DesignSite, label: string, href: string): DesignSite {
  const fix = (w: WidgetNode): WidgetNode => {
    const kids = w.children ? { children: w.children.map(fix) } : {};
    if (w.type !== "nav-menu") return { ...w, ...kids };
    const items = (Array.isArray(w.content?.items) ? w.content.items : (NAV_MENU.slots.items as { default: unknown[] }).default) as Record<string, unknown>[];
    if (items.some((i) => (i.link as { href?: string } | undefined)?.href === href)) return { ...w, ...kids };
    return { ...w, ...kids, content: { ...w.content, items: [...items, { label, link: { href } }] } as WidgetNode["content"] };
  };
  const sections = (list: Section[]) => list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(fix) })) }));
  return { ...site, header: sections(site.header), footer: sections(site.footer) };
}

/**
 * Create page: a new page with these fields, empty (Blank page: the site's
 * header and footer around it) or with a template's sections copied in
 * (fresh ids; the template never changes), added to the menu when asked.
 */
export function createPage(site: DesignSite, f: NewPageFields, from?: DesignSite | null): { site: DesignSite; index: number } {
  const name = f.name.trim() || "New page";
  const r = addPage(site, name);
  let next = r.site;
  const slug = cleanAddress(f.address) || addressFor(site, name);
  const meta: NonNullable<DesignDoc["meta"]> = { slug };
  if (f.searchTitle.trim()) meta.title = f.searchTitle.trim();
  if (f.searchDescription.trim()) meta.description = f.searchDescription.trim();
  if (f.image) meta.image = f.image;
  if (!f.showInSearch) meta.noindex = true;
  let sections: Section[] = [];
  const tpl = from?.pages[0];
  if (tpl) {
    const taken = new Set<string>();
    sections = tpl.sections.map((s) => copySection(next, s, taken));
  }
  next = { ...next, pages: next.pages.map((p, i) => (i === r.index ? { ...p, meta, sections } : p)) };
  if (f.addToMenu) next = addToMenus(next, name, pagePathOf(next.pages[r.index], r.index));
  return { site: next, index: r.index };
}

/** This page > Page: a new address; every link to the old one follows (menus, buttons, any link). */
export function setAddress(site: DesignSite, index: number, address: string): DesignSite {
  const p = site.pages[index];
  if (!p || index === 0) return site;
  const before = pagePathOf(p, index);
  const slug = cleanAddress(address);
  const next = { ...site, pages: site.pages.map((x, i) => (i === index ? { ...x, meta: { ...x.meta, slug: slug || undefined } } : x)) };
  return relink(next, before, pagePathOf(next.pages[index], index));
}
