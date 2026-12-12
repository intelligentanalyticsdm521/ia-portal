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
import { addWidget, setOption, setSlot } from "./editOps";
import { addressFor, createPage, setAddress, startingFields } from "./newPage";
import { renamePage } from "./pagesOps";
import { widgetDef } from "./widgets";
import { allSuggestions, POST_TYPE_OF, type BusinessFacts, type Opts } from "./postsGuide";
import { pagePathOf } from "./compile";
import { addToEveryMenu, siteMenuItems } from "./siteParts";
import { NAV_MENU } from "./widgets/site";
import type { DesignSite, WidgetNode } from "./schema";

/**
 * The Posts widget on a page that is a blog page in the making: a look, filled from a blog page that is not made yet.
 *
 * D-PREWALK-DP-STEP-P2 (29 Nov 2026): a blog page the guide started and never made can also have lost its
 * blogDraft mark (the page at /blog/ on the second localhost:8084 dev site: its Posts widget read
 * landing:blog, no landing page blog existed). It was not seen as the draft, so Make it and start my post
 * made a SECOND page at /blog-2/ while the box had promised /blog/. A Posts widget filled from a blog page
 * that is not made, on the page whose own address is that blog page's, is that draft too.
 */
function draftWidget(site: DesignSite, made: Set<string>): { pageId: string; widgetId: string } | null {
  for (const d of site.pages) {
    let hit: WidgetNode | null = null;
    const own = String(d.meta?.slug ?? "").replace(/^\/+|\/+$/g, "").toLowerCase();
    const see = (w: WidgetNode) => {
      if (hit) return;
      const src = typeof w.content?.source === "string" ? w.content.source : "";
      const from = src.startsWith("landing:") ? src.slice(8).toLowerCase() : "";
      const unmade = !!from && !made.has(from);
      if (w.type === "posts" && w.options?.post_skin && unmade && (w.content?.blogDraft === true || (!!own && own === from))) hit = w;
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

/**
 * RR-a2.1 (design decisions 28 Nov 2026): "The first post is one click: IDA makes the blog page with its
 * suggestions and opens the post. The 4-step guide stays as 'Let me choose the look'."
 *
 * The guide's own "Use all my suggestions" (design/postsGuide.ts allSuggestions) on the blog page
 * ensureBlogPage starts, then what the guide's Create blog page does to the page (its name, its address,
 * the widget filled from it, the menu: DesignBuilder's PostsGuide onPage). Nothing is invented: the look is
 * the page's starting look (Signal) and every feature is the guide's suggestion for this business's facts.
 * The caller saves the site and makes the landing page with `look` (arion/sites/blogGuide.ts saveBlogPage).
 * PURE.
 */
export function oneClickBlogPage(site: DesignSite, landingSlugs: string[], facts: Omit<BusinessFacts, "kind" | "categories">, name = "Blog"): {
  site: DesignSite; pageId: string; widgetId: string; name: string; slug: string; look: { options: Opts };
} {
  const r = ensureBlogPage(site, landingSlugs, name);
  const index = r.site.pages.findIndex((d) => d.id === r.pageId);
  const page = r.site.pages[index];
  let widget: WidgetNode | null = null;
  const see = (w: WidgetNode) => { if (!widget && w.id === r.widgetId) widget = w; for (const c of w.children ?? []) see(c); };
  for (const s of page.sections) for (const c of s.columns) for (const w of c.widgets) see(w);
  const def = widgetDef("posts");
  const own = ((widget as WidgetNode | null)?.options ?? {}) as Opts;
  const start: Opts = Object.fromEntries(Object.entries(def?.options ?? {}).map(([k, o]) => [k, own[k] !== undefined ? own[k] : (o as { default?: unknown }).default])) as Opts;
  const sugg = allSuggestions({ ...start, post_type: POST_TYPE_OF.blog }, { ...facts, kind: "blog", categories: [] });
  const options: Opts = { ...sugg.options, post_type: POST_TYPE_OF.blog };
  let next = r.site;
  for (const [k, v] of Object.entries(options)) {
    if (v === undefined || v === null || JSON.stringify(v) === JSON.stringify(start[k])) continue;
    next = setOption(next, index, r.widgetId, k, v as string | number | boolean);
  }
  const slug = String(next.pages[index].meta?.slug ?? "blog").replace(/^\/+|\/+$/g, "") || "blog";
  next = renamePage(next, index, name, false);
  next = setAddress(next, index, slug);
  next = setSlot(next, index, r.widgetId, "source", `landing:${slug}`);
  next = addBlogToMenu(next, index, r.widgetId);
  return { site: next, pageId: r.pageId, widgetId: r.widgetId, name, slug, look: { options } };
}

/**
 * D-PREWALK-DP-STEP-P2 (29 Nov 2026): the address "Make it and start my post" will really use, for the box's
 * promise ("Blog at localhost:8084/blog/"): the draft blog page started before when there is one, else the
 * first free address. The same ensureBlogPage oneClickBlogPage runs, so the promise and the page made agree. PURE.
 */
export function blogPageAddress(site: DesignSite, landingSlugs: string[], name = "Blog"): string {
  const r = ensureBlogPage(site, landingSlugs, name);
  const page = r.site.pages.find((d) => d.id === r.pageId);
  return String(page?.meta?.slug ?? "blog").replace(/^\/+|\/+$/g, "") || "blog";
}
