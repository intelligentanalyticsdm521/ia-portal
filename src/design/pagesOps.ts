/**
 * design/pagesOps.ts — the Pages manager (parity spec item 25, S5, S6): rename
 * (the address and every link to it follow), duplicate, delete, reorder, set
 * as home, and the pictures that still need words for search engines and
 * screen readers. Pure: site in, NEW site out (one undo step each).
 */
import type { DesignDoc, DesignSite, SlotValue } from "./schema";
import { pagePathOf } from "./compile";
import { copySection } from "./editOps";
import { mapChrome } from "./siteParts";
import { NAV_MENU } from "./widgets/site";

/** An address made from a page's name, not used by another page. */
export function slugFor(site: DesignSite, title: string, except = -1): string {
  const base = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  const taken = new Set(site.pages.map((p, i) => (i === except ? "" : String(p.meta?.slug ?? (i === 0 ? "" : p.id)))));
  let s = base;
  let n = 2;
  while (taken.has(s)) s = `${base}-${n++}`;
  return s;
}

/** Every link in the site that goes to `from` now goes to `to` (menus, buttons, any link slot). */
export function relink(site: DesignSite, from: string, to: string): DesignSite {
  if (from === to) return site;
  const fix = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(fix);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(o)) out[k] = k === "href" && x === from ? to : fix(x);
      return out;
    }
    return v;
  };
  const sections = (list: DesignDoc["sections"]) => list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((w) => fix(w) as typeof w) })) }));
  // Every header and footer too (Brand & Layout > Headers & footers), so a menu in any of them follows.
  return { ...mapChrome(site, sections), pages: site.pages.map((p) => ({ ...p, sections: sections(p.sections) })) };
}

/** Rename a page; with `moveAddress` (not the home page) its address follows the name and every link to it is updated. */
export function renamePage(site: DesignSite, index: number, title: string, moveAddress = true): DesignSite {
  const p = site.pages[index];
  const t = title.trim();
  if (!p || !t) return site;
  let next: DesignSite = { ...site, pages: site.pages.map((x, i) => (i === index ? { ...x, title: t } : x)) };
  if (moveAddress && index > 0) {
    const before = pagePathOf(p, index);
    const slug = slugFor(next, t, index);
    next = { ...next, pages: next.pages.map((x, i) => (i === index ? { ...x, meta: { ...x.meta, slug } } : x)) };
    next = relink(next, before, pagePathOf(next.pages[index], index));
  }
  return next;
}

/** A copy of the page right after it, "(copy)" on its name, its own address and fresh ids. */
export function duplicatePage(site: DesignSite, index: number): { site: DesignSite; index: number } {
  const p = site.pages[index];
  if (!p) return { site, index };
  const title = `${p.title} (copy)`;
  const slug = slugFor(site, title);
  let id = slug;
  let n = 2;
  while (site.pages.some((x) => x.id === id)) id = `${slug}-${n++}`;
  const taken = new Set<string>();
  const sections = p.sections.map((s) => copySection(site, s, taken));
  const copy: DesignDoc = { ...JSON.parse(JSON.stringify(p)), id, title, meta: { ...p.meta, slug }, sections };
  const pages = [...site.pages.slice(0, index + 1), copy, ...site.pages.slice(index + 1)];
  return { site: { ...site, pages }, index: index + 1 };
}

/** The page address a link points at, for comparing: no ?query, no #part, no end slash ("/blog/#faq" is "/blog"). Empty when it is not an address on this site. */
function addressOf(href: unknown): string {
  if (typeof href !== "string" || !href.startsWith("/") || href.startsWith("//")) return "";
  return href.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
}

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);

/** One list of menu links without the rows that go to `address`; a link that opened a list keeps what is under it. */
function dropRows(rows: unknown[], address: string, hit: { n: number }): unknown[] {
  const out: unknown[] = [];
  for (const r of rows) {
    if (!isRow(r)) { out.push(r); continue; }
    // Lists inside the row (Under it, a mega menu's groups and links) first.
    const inner: Row = {};
    for (const [k, v] of Object.entries(r)) inner[k] = Array.isArray(v) ? dropRows(v, address, hit) : v;
    const goes = isRow(inner.link) && addressOf(inner.link.href) === address;
    if (!goes) { out.push(inner); continue; }
    hit.n++;
    const kids = Array.isArray(inner.children) ? inner.children : [];
    const others = Object.entries(inner).some(([k, v]) => k !== "children" && Array.isArray(v) && v.length > 0);
    if (kids.length) out.push(...kids);
    else if (others) { const { link: _gone, ...rest } = inner; out.push(rest); }
  }
  return out;
}

/** A Menu with no list of its own shows the standard three links (Home, About, Contact). */
function menuItemsOf(w: DesignSite["header"][number]["columns"][number]["widgets"][number]): unknown[] | null {
  if (Array.isArray(w.content?.items)) return w.content.items as unknown[];
  return w.type === "nav-menu" ? (NAV_MENU.slots.items.default as unknown[] | undefined) ?? [] : null;
}

/**
 * The site without every menu link to the page at `address`: the Menus and link
 * lists in every header and footer (old and new), and the Menus on pages.
 * `n` is how many links went.
 */
function withoutLinksTo(site: DesignSite, address: string): { site: DesignSite; n: number } {
  const hit = { n: 0 };
  type Ws = DesignDoc["sections"][number]["columns"][number]["widgets"];
  const walk = (ws: Ws, onlyMenus: boolean): Ws => ws.map((w) => {
    const kids = w.children ? { children: walk(w.children, onlyMenus) } : {};
    if (onlyMenus && w.type !== "nav-menu") return { ...w, ...kids };
    let content = w.content;
    for (const k of new Set([...Object.keys(w.content ?? {}), ...(w.type === "nav-menu" ? ["items"] : [])])) {
      const rows = k === "items" ? menuItemsOf(w) : (w.content as Record<string, unknown>)[k];
      if (!Array.isArray(rows)) continue;
      const before = hit.n;
      const next = dropRows(rows, address, hit);
      if (hit.n !== before) content = { ...content, [k]: next } as typeof content;
    }
    return { ...w, ...kids, ...(content !== w.content ? { content } : {}) };
  });
  const sections = (onlyMenus: boolean) => (list: DesignDoc["sections"]) => list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: walk(c.widgets, onlyMenus) })) }));
  const chrome = mapChrome(site, sections(false));
  return { site: { ...chrome, pages: site.pages.map((p) => ({ ...p, sections: sections(true)(p.sections) })) }, n: hit.n };
}

/** How many menu links (menus, headers, footers) go to the page at `index`, and so go when it is deleted. The home page's "/" stays: the next page takes it. */
export function menuLinksTo(site: DesignSite, index: number): number {
  const p = site.pages[index];
  if (!p || index === 0) return 0;
  return withoutLinksTo(site, addressOf(pagePathOf(p, index))).n;
}

/**
 * Delete a page (never the last one) and every menu link to it, so the published
 * site has no dead links. When the home page goes, the next page becomes home at "/".
 */
export function deletePage(site: DesignSite, index: number): DesignSite {
  if (site.pages.length <= 1 || !site.pages[index]) return site;
  if (index === 0) {
    const pages = site.pages.filter((_, i) => i !== index);
    return setHomePage({ ...site, pages: [{ ...pages[0] }, ...pages.slice(1)] }, 0, pagePathOf(site.pages[1], 1));
  }
  const gone = withoutLinksTo(site, addressOf(pagePathOf(site.pages[index], index))).site;
  return { ...gone, pages: gone.pages.filter((_, i) => i !== index) };
}

/** Move a page up or down the list; the home page stays first (Set as home moves it). */
export function movePage(site: DesignSite, index: number, delta: -1 | 1): DesignSite {
  const to = index + delta;
  if (index <= 0 || to <= 0 || to >= site.pages.length) return site;
  const pages = [...site.pages];
  [pages[index], pages[to]] = [pages[to], pages[index]];
  return { ...site, pages };
}

/**
 * The page at `index` becomes the home page ("/", first in the list); the old
 * home page gets an address of its own. Links to the new home's old address
 * now go to "/".
 */
export function setHomePage(site: DesignSite, index: number, oldPath?: string): DesignSite {
  const p = site.pages[index];
  if (!p) return site;
  const before = oldPath ?? pagePathOf(p, index);
  let pages = [...site.pages];
  if (index > 0) {
    const old = pages[0];
    pages = [p, ...pages.filter((_, i) => i !== index)];
    pages[1] = { ...old, meta: { ...old.meta, slug: slugFor({ ...site, pages }, old.title || "page", 1) } };
  }
  pages[0] = { ...pages[0], meta: { ...pages[0].meta, slug: "" } };
  return relink({ ...site, pages }, before, "/");
}

/** Pictures on a page with no words for search engines and screen readers (alt text), by widget. */
export function missingAlt(doc: DesignDoc): { id: string; type: string }[] {
  const out: { id: string; type: string }[] = [];
  const isImg = (v: SlotValue | undefined): v is { src: string; alt: string } => !!v && typeof v === "object" && !Array.isArray(v) && typeof (v as { src?: unknown }).src === "string";
  const scan = (v: SlotValue | undefined): boolean => {
    if (isImg(v)) return !!v.src && !String(v.alt ?? "").trim();
    if (Array.isArray(v)) return v.some((r) => Object.values(r ?? {}).some((x) => scan(x as SlotValue)));
    return false;
  };
  const visit = (ws: DesignDoc["sections"][number]["columns"][number]["widgets"]) => {
    for (const w of ws) {
      // A background picture behind a call to action is decoration: it needs no words.
      const slots = Object.entries(w.content ?? {}).filter(([k]) => !(w.type === "cta" && k === "image"));
      if (slots.some(([, v]) => scan(v))) out.push({ id: w.id, type: w.type });
      if (w.children) visit(w.children);
    }
  };
  for (const s of doc.sections) for (const c of s.columns) visit(c.widgets);
  return out;
}
