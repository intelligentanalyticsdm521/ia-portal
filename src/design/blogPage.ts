/**
 * design/blogPage.ts — the blog page in Website Studio (approved flow 11 Nov
 * 2026, guide moved into Website Studio 12 Nov 2026): "+ New post with no
 * blog page: a popup 'Create your blog page first' whose button opens Website
 * Studio on a new blog page with the Posts widget placed and the guide open.
 * The blog page is a normal Website Studio page, editable any time."
 *
 * Pure: the site in, the site with its blog page out. The blog page itself
 * (arion-api's landing page, its look and its categories) is made when the
 * owner presses Create blog page in IDA's guide (design/ui/PostsGuide.tsx).
 */
import { addWidget } from "./editOps";
import { addressFor, createPage, startingFields } from "./newPage";
import { pagePathOf } from "./compile";
import { addToEveryMenu, siteMenuItems } from "./siteParts";
import { NAV_MENU } from "./widgets/site";
import type { DesignSite, WidgetNode } from "./schema";

/** The Posts widget on a page that is a blog page in the making: a look, filled from a blog page that is not made yet. */
function draftWidget(site: DesignSite, made: Set<string>): { pageId: string; widgetId: string } | null {
  for (const d of site.pages) {
    let hit: WidgetNode | null = null;
    const see = (w: WidgetNode) => {
      if (hit) return;
      const src = typeof w.content?.source === "string" ? w.content.source : "";
      if (w.type === "posts" && w.options?.post_skin && w.content?.blogDraft === true && src.startsWith("landing:") && !made.has(src.slice(8).toLowerCase())) hit = w;
      for (const c of w.children ?? []) see(c);
    };
    for (const s of d.sections) for (const c of s.columns) for (const w of c.widgets) see(w);
    if (hit) return { pageId: d.id, widgetId: (hit as WidgetNode).id };
  }
  return null;
}

/**
 * The blog page to set up: the one started before and not made yet (pressing
 * the popup twice never makes two), else a new page "Blog" at a free address
 * with a Posts widget in the Signal look, filled from that address. It joins
 * the menu when Create blog page makes it (addBlogToMenu).
 */
export function ensureBlogPage(site: DesignSite, landingSlugs: string[], name = "Blog"): { site: DesignSite; pageId: string; widgetId: string; reused: boolean } {
  const made = new Set(landingSlugs.map((s) => s.toLowerCase()));
  const old = draftWidget(site, made);
  if (old) return { site, ...old, reused: true };
  const f = startingFields(site, name, site.name ?? "");
  // A blog page never takes the address of a blog page already made.
  let address = f.address;
  for (let n = 2; made.has(address.toLowerCase()); n++) address = `${addressFor(site, name)}-${n}`;
  const r = createPage(site, { ...f, address, addToMenu: false });
  const w = addWidget(r.site, r.index, "posts", null);
  const slug = String(w.site.pages[r.index].meta?.slug ?? address);
  const next: DesignSite = {
    ...w.site,
    pages: w.site.pages.map((d, i) => (i !== r.index ? d : {
      ...d,
      sections: d.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((x) => (x.id === w.id ? { ...x, content: { ...x.content, posts: [], source: `landing:${slug}`, blogDraft: true } } : x)) })) })),
    })),
  };
  return { site: next, pageId: next.pages[r.index].id, widgetId: w.id, reused: false };
}

/** Create blog page: the page joins every menu (once) and stops being a draft. */
export function addBlogToMenu(site: DesignSite, pageIndex: number, widgetId: string): DesignSite {
  const d = site.pages[pageIndex];
  if (!d) return site;
  const href = pagePathOf(d, pageIndex);
  const undrafted: DesignSite = {
    ...site,
    pages: site.pages.map((p, i) => (i !== pageIndex ? p : {
      ...p,
      sections: p.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((x) => (x.id === widgetId && x.content?.blogDraft ? { ...x, content: Object.fromEntries(Object.entries(x.content).filter(([k]) => k !== "blogDraft")) } : x)) })) })),
    })),
  };
  if (siteMenuItems(undrafted, pagePathOf).some((m) => (m.link as { href?: string } | undefined)?.href === href)) return undrafted;
  return addToEveryMenu(undrafted, d.title, href, (NAV_MENU.slots.items as { default: Record<string, unknown>[] }).default);
}
