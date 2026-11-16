/**
 * design/searchData.ts — what a published website tells search engines and AI tools beyond its words
 * (Website Studio search builds, MOCKUP_IA_SEO_PAGE_2026-11-15 + PLAN_IA_SITE_SEO_AI_SEARCH_2026-11-15,
 * approved by Brandon 15 Nov 2026). Pure; compile.ts calls it.
 *
 *   B1  llms.txt beside sitemap.xml: the site's name, Site settings > About this business, for AI tools,
 *       then every page in search as "- [Title](address): search description", grouped by the header's
 *       menu, then the newest posts under Articles.
 *   B2  This page > Page > Structured data: "What this page is" (Service, Software product, About,
 *       Contact, Articles, Nothing extra; the home page is automatic) writes that page's search data and
 *       its BreadcrumbList into the head; every FAQ Accordion on a page becomes ONE FAQPage block.
 *   B4  This page > Page > Show when this page was last updated: a small dated line at the end of the
 *       page. arion-api writes the real date at publish (the day the page's content last changed) and
 *       the sitemap's lastmod dates (lib/sitePublish/pageDates.js).
 *
 * The home page's business data (B3) is arion-api's (lib/sitePublish/structuredData.js), so the business
 * is described once, from the facts the platform holds. A post's BlogPosting and BreadcrumbList are
 * arion-api's too, so nothing here is written for a post's page.
 */
import type { DesignDoc, DesignSite, PageKind, PageSearchData, WidgetNode } from "./schema";
import { jsonForScript } from "./widgets/general";
import { regionsFor } from "./siteParts";

export const PAGE_KINDS: readonly { value: PageKind | ""; label: string }[] = [
  { value: "", label: "Nothing extra" },
  { value: "service", label: "Service" },
  { value: "software", label: "Software product" },
  { value: "about", label: "About" },
  { value: "contact", label: "Contact" },
  { value: "articles", label: "Articles" },
];

type Target = { type?: string } | undefined;
const targetOf = (d: Pick<DesignDoc, "ext">): Target => (d.ext as { target?: Target } | undefined)?.target;
/** A post's page (arion/sites/postPages.ts): arion-api writes its BlogPosting and breadcrumbs. */
export const isPostPage = (d: Pick<DesignDoc, "ext">): boolean => targetOf(d)?.type === "post";

const one = (s: unknown, max = 300): string => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** The site's name for search engines: its own Brand kit name when it sets one, else the website's name. */
export function siteNameOf(site: Pick<DesignSite, "name"> & { settings?: unknown }): string {
  const brand = (site.settings as { brand?: { name?: unknown } } | undefined)?.brand;
  return one(brand?.name, 120) || one(site.name, 120);
}

/** Every widget on a page, nested ones too. */
function widgetsOf(doc: Pick<DesignDoc, "sections">): WidgetNode[] {
  const out: WidgetNode[] = [];
  const walk = (list: WidgetNode[]) => list.forEach((w) => { out.push(w); if (w.children) walk(w.children); });
  for (const s of doc.sections ?? []) for (const c of s.columns ?? []) walk(c.widgets ?? []);
  return out;
}

/** An address inside the site as a path ("/services/"), or null for another website, a mail or a phone link. */
export function internalPath(href: unknown, origin = ""): string | null {
  let h = typeof href === "string" ? href.trim() : "";
  if (!h) return null;
  if (origin && h.toLowerCase().startsWith(origin.toLowerCase())) h = h.slice(origin.length) || "/";
  if (!h.startsWith("/") || h.startsWith("//")) return null;
  h = h.replace(/[?#].*$/, "");
  if (!h) return null;
  return h.endsWith("/") || /\.[a-z0-9]+$/i.test(h) ? h : `${h}/`;
}

/* ── B2: a page's own search data ─────────────────────────────────────────── */

/** The page's breadcrumbs: its Breadcrumbs widget's steps, else Home and each page above it by address. */
export function breadcrumbsFor(site: DesignSite, doc: DesignDoc, path: string, origin: string, paths: string[]): { name: string; item: string }[] {
  const crumbs = widgetsOf(doc).find((w) => w.type === "breadcrumbs");
  const rows = Array.isArray(crumbs?.content?.items) ? (crumbs!.content.items as { label?: unknown; link?: { href?: unknown } }[]) : null;
  if (rows && rows.length) {
    return rows.map((r, i) => {
      const p = i === rows.length - 1 ? path : internalPath(r.link?.href, origin);
      return { name: one(r.label, 120), item: p ? origin + p : "" };
    }).filter((r) => r.name && r.item);
  }
  const out = [{ name: "Home", item: `${origin}/` }];
  const parts = path.split("/").filter(Boolean);
  for (let i = 1; i < parts.length; i++) {
    const p = `/${parts.slice(0, i).join("/")}/`;
    const at = paths.indexOf(p);
    if (at >= 0) out.push({ name: one(site.pages[at].title, 120), item: origin + p });
  }
  out.push({ name: one(doc.title, 120), item: origin + path });
  return out;
}

/**
 * The search data a page writes into its head (B2), or null: the page says what it is (This page > Page >
 * Structured data), or carries a Breadcrumbs widget. Nothing for the home page (arion-api writes the
 * business there), a post (arion-api), a page out of search, or a site with no address yet.
 */
export function pageGraph(site: DesignSite, doc: DesignDoc, index: number, path: string, paths: string[]): Record<string, unknown> | null {
  const origin = site.origin?.replace(/\/+$/, "");
  if (!origin || index === 0 || doc.meta?.noindex || isPostPage(doc)) return null;
  const sd: PageSearchData = doc.meta?.schema ?? {};
  const kind = sd.kind;
  const hasCrumbs = widgetsOf(doc).some((w) => w.type === "breadcrumbs");
  if (!kind && !hasCrumbs) return null;
  const url = origin + path;
  const name = one(doc.title, 120);
  const description = one(doc.meta?.description, 300) || undefined;
  const business = { "@type": "Organization", "@id": `${origin}/#business`, name: siteNameOf(site) || undefined };
  const nodes: Record<string, unknown>[] = [];
  if (kind === "service") {
    nodes.push(clean({
      "@type": "Service", "@id": `${url}#service`, name: one(sd.name, 120) || name, description, url,
      provider: business, areaServed: one(sd.area, 200) || undefined,
      audience: one(sd.audience, 200) ? { "@type": "Audience", audienceType: one(sd.audience, 200) } : undefined,
    }));
  } else if (kind === "software") {
    nodes.push(clean({
      "@type": "SoftwareApplication", "@id": `${url}#software`, name: one(sd.name, 120) || name, description, url,
      applicationCategory: one(sd.category, 80) || "BusinessApplication", operatingSystem: "Web", publisher: business,
    }));
  } else if (kind === "about") {
    nodes.push(clean({ "@type": "AboutPage", "@id": `${url}#page`, url, name, description, about: business }));
  } else if (kind === "contact") {
    nodes.push(clean({ "@type": "ContactPage", "@id": `${url}#page`, url, name, description, about: business }));
  } else if (kind === "articles") {
    nodes.push(clean({ "@type": "CollectionPage", "@id": `${url}#page`, url, name, description, publisher: business }));
  }
  const crumbs = breadcrumbsFor(site, doc, path, origin, paths);
  if (crumbs.length > 1) {
    nodes.push({ "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })) });
  }
  return nodes.length ? { "@context": "https://schema.org", "@graph": nodes } : null;
}

function clean(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

/** One <script type="application/ld+json"> for a head. */
export function jsonLdScript(v: unknown): string {
  return `<script type="application/ld+json">${jsonForScript(v)}</script>`;
}

const FAQ_RE = /<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"FAQPage".*?)<\/script>/g;

/**
 * Every FAQ Accordion on a page becomes one FAQPage block in the head (B2): two accordions with the FAQ
 * markup on wrote two blocks, which search engines may read as two pages of questions. One block (or none)
 * stays where it is, so those pages keep their bytes.
 */
export function mergeFaq(html: string): { html: string; faq: Record<string, unknown> | null } {
  const found = [...html.matchAll(FAQ_RE)];
  if (found.length < 2) return { html, faq: null };
  const questions: unknown[] = [];
  for (const m of found) {
    try { questions.push(...((JSON.parse(m[1]) as { mainEntity?: unknown[] }).mainEntity ?? [])); } catch { return { html, faq: null }; }
  }
  return { html: html.replace(FAQ_RE, ""), faq: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions } };
}

/* ── B4: the dated line ───────────────────────────────────────────────────── */

/** "November 2026" (UTC), the words the dated line shows. */
export function monthYear(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
}

/**
 * This page > Page > Show when this page was last updated (B4): a small line at the end of the page. The
 * date is the compile's (the preview shows today); at publish arion-api writes the day the page's content
 * last changed into the same <time data-ds-updated> (lib/sitePublish/pageDates.js).
 */
export function updatedLine(today: string): string {
  const day = today.slice(0, 10);
  return `<p class="ds-updated" style="max-width:var(--ds-content,1200px);margin:0 auto;padding:12px 20px 28px;font-size:13px;color:var(--ds-muted)">Page updated <time data-ds-updated datetime="${day}">${monthYear(day)}</time></p>`;
}

/* ── B1: llms.txt ─────────────────────────────────────────────────────────── */

const mdText = (s: string) => s.replace(/[\[\]]/g, (c) => (c === "[" ? "(" : ")"));

/** Every address a menu item links to, in order (its own link, its list, a mega menu's links). */
function hrefsIn(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) { for (const x of v) hrefsIn(x, out); return out; }
  if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (k === "href" && typeof x === "string") out.push(x);
      else hrefsIn(x, out);
    }
  }
  return out;
}

export interface LlmsPage { path: string; doc: DesignDoc }

/**
 * /llms.txt (B1): a plain summary of the website for AI tools (llmstxt.org). The site's name, the About
 * this business, for AI tools words, then every page in search grouped by the header's menu (a top link
 * with a list or a mega menu is a group of its own), the pages the menu does not name, then the newest
 * posts under Articles. Category, tag and further list pages are left out. "" when the site has no address.
 */
export function llmsTxt(site: DesignSite, pages: LlmsPage[], about = ""): string {
  const origin = site.origin?.replace(/\/+$/, "");
  if (!origin) return "";
  const listed = pages.filter(({ path, doc }) => !doc.meta?.noindex && !/^\/(category|tag)\//.test(path) && !/\/page\/\d+\/$/.test(path));
  const posts = listed.filter(({ doc }) => isPostPage(doc));
  const plain = listed.filter(({ doc }) => !isPostPage(doc));
  const byPath = new Map(plain.map((p) => [p.path, p]));
  const used = new Set<string>();
  const row = ({ path, doc }: LlmsPage) => {
    const d = one(doc.meta?.description, 300);
    return `- [${mdText(one(doc.title, 120) || path)}](${origin}${path})${d ? `: ${d}` : ""}`;
  };
  const take = (hrefs: string[]) => {
    const rows: string[] = [];
    for (const h of hrefs) {
      const p = internalPath(h, origin);
      const page = p ? byPath.get(p) : undefined;
      if (page && !used.has(page.path)) { used.add(page.path); rows.push(row(page)); }
    }
    return rows;
  };
  // The header's menu on the home page: its first Menu widget.
  const home = site.pages[0];
  const header = home ? regionsFor(site, home).header?.sections ?? [] : [];
  const menu = widgetsOf({ sections: header }).find((w) => w.type === "nav-menu");
  const items = Array.isArray(menu?.content?.items) ? (menu!.content.items as Record<string, unknown>[]) : [];
  const sections: { heading: string; rows: string[] }[] = [];
  const main: string[] = take(["/"]);
  const groups: { heading: string; rows: string[] }[] = [];
  for (const it of items) {
    const all = hrefsIn(it);
    const own = hrefsIn((it as { link?: unknown }).link);
    if (all.length <= own.length) { main.push(...take(all)); continue; }
    const rows = take(all);
    if (rows.length) groups.push({ heading: mdText(one(it.label, 80) || "Pages"), rows });
  }
  if (main.length) sections.push({ heading: "Pages", rows: main });
  sections.push(...groups);
  const rest = take(plain.map((p) => p.path));
  if (rest.length) sections.push({ heading: sections.length ? "More pages" : "Pages", rows: rest });
  if (posts.length) sections.push({ heading: "Articles", rows: posts.slice(0, 100).map(row) });
  const summary = one(about, 1000);
  const blocks = [`# ${mdText(siteNameOf(site) || "Website")}`, ...(summary ? [`> ${summary}`] : []), ...sections.map((x) => [`## ${x.heading}`, ...x.rows].join("\n"))];
  return `${blocks.join("\n\n")}\n`;
}
