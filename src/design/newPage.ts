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
import { relink, setHomePage, slugFor } from "./pagesOps";
import type { DesignDoc, DesignSite, PartChoice, Section } from "./schema";
import { addToEveryMenu } from "./siteParts";
import { NAV_MENU } from "./widgets/site";

/** The lengths Google shows (the counters turn amber past them). */
export const SEARCH_TITLE_MAX = 60;
export const SEARCH_DESCRIPTION_MAX = 160;

/** "12 / 60", and whether it is past the length Google shows. */
export function counter(text: string, max: number): { text: string; over: boolean } {
  const n = String(text ?? "").length;
  return { text: `${n} / ${max}`, over: n > max };
}

/** The address made from the name, not used by another page: "snow-removal"; under a parent page, "services/snow-removal". */
export function addressFor(site: DesignSite, name: string, parent = ""): string {
  const pre = parentAddress(site, parent);
  if (!pre) return slugFor(site, name);
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  const taken = new Set(site.pages.map((p, i) => pagePathOf(p, i)));
  let slug = `${pre}/${base}`;
  let n = 2;
  while (taken.has(`/${slug}/`)) slug = `${pre}/${base}-${n++}`;
  return slug;
}

/**
 * When the address made from the name is already another page's, what the page will use instead and why (Codex 9 Dec 2026 r3:
 * "Fall Aeration Special" silently got /fall-aeration-special-2/). null when the made address is free, or no name yet. PURE.
 */
export function addressTakenNote(site: DesignSite, name: string, parent = ""): string | null {
  if (!name.trim()) return null;
  const used = addressFor(site, name, parent);
  const pre = parentAddress(site, parent);
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  const wanted = pre ? `${pre}/${base}` : base;
  if (used === wanted) return null;
  const i = site.pages.findIndex((p, k) => pagePathOf(p, k) === `/${wanted}/`);
  const owner = i >= 0 ? (site.pages[i].title || "another page") : "another page";
  return `/${wanted} is already ${owner}'s address, so this page will use /${used}.`;
}

/** A parent page's address without slashes ("services"; the home page and none: ""). */
export function parentAddress(site: DesignSite, parent: string): string {
  const i = parent ? site.pages.findIndex((p) => p.id === parent) : -1;
  if (i <= 0) return "";
  return pagePathOf(site.pages[i], i).replace(/^\/+|\/+$/g, "");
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
  /** The page it sits under (its id), or "" for the top level. */
  parent?: string;
  /**
   * Make this the home page ("/"). Codex 9 Dec 2026: the first page made became the home page without a word, so the
   * "Fall Aeration Special" offer became the home page. On by default only while the website has no home page yet.
   */
  makeHome?: boolean;
  /** Its own header and footer (a part id or "none"); absent = the rules in Brand & Layout. */
  parts?: PartChoice;
}

/** Whether a page of the website is at "/" (its home page). */
export function hasHomePage(site: DesignSite): boolean {
  return site.pages.some((p, i) => pagePathOf(p, i) === "/");
}

/** The screen's starting fields for a name. */
export function startingFields(site: DesignSite, name: string, business: string): NewPageFields {
  return {
    name, address: addressFor(site, name), searchTitle: suggestSearchTitle(name, business),
    searchDescription: suggestSearchDescription(name, business), image: "", showInSearch: true, addToMenu: true, parent: "", parts: {}, makeHome: !hasHomePage(site),
  };
}

/** Every Menu widget in every header and footer, with the new page's link added at the end. */
function addToMenus(site: DesignSite, label: string, href: string): DesignSite {
  return addToEveryMenu(site, label, href, (NAV_MENU.slots.items as { default: Record<string, unknown>[] }).default);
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
  let index = r.index;
  // A home page only when asked (the box is on while the website has none): any other page has an address of its own.
  const wantHome = f.makeHome ?? !hasHomePage(site);
  const slug = wantHome && site.pages.length === 0 ? "" : cleanAddress(f.address) || addressFor(site, name);
  const meta: NonNullable<DesignDoc["meta"]> = { slug };
  if (f.searchTitle.trim()) meta.title = f.searchTitle.trim();
  if (f.searchDescription.trim()) meta.description = f.searchDescription.trim();
  if (f.image) meta.image = f.image;
  if (!f.showInSearch) meta.noindex = true;
  if (!wantHome && f.parent && site.pages.some((p) => p.id === f.parent)) meta.parent = f.parent;
  let sections: Section[] = [];
  const tpl = from?.pages[0];
  if (tpl) {
    const taken = new Set<string>();
    sections = tpl.sections.map((s) => copySection(next, s, taken));
  }
  const own: PartChoice = {};
  if (f.parts?.header) own.header = f.parts.header;
  if (f.parts?.footer) own.footer = f.parts.footer;
  next = { ...next, pages: next.pages.map((p, i) => (i === index ? { ...p, meta, sections, ...(own.header || own.footer ? { parts: own } : {}) } : p)) };
  // Home asked on a website that has pages: it moves to the front, "/" is its address, the old home page gets one of its own.
  if (wantHome && site.pages.length > 0) { next = setHomePage(next, index); index = 0; }
  if (f.addToMenu) next = addToMenus(next, name, pagePathOf(next.pages[index], index));
  return { site: next, index };
}

/** This page > Page: a new address; every link to the old one follows (menus, buttons, any link). */
export function setAddress(site: DesignSite, index: number, address: string): DesignSite {
  const p = site.pages[index];
  if (!p || (index === 0 && pagePathOf(p, 0) === "/")) return site;
  const before = pagePathOf(p, index);
  const slug = cleanAddress(address);
  const next = { ...site, pages: site.pages.map((x, i) => (i === index ? { ...x, meta: { ...x.meta, slug: slug || undefined } } : x)) };
  return relink(next, before, pagePathOf(next.pages[index], index));
}
