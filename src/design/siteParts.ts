/**
 * design/siteParts.ts — a website's headers and footers, and where each one
 * shows (Brandon's approved mockup, 6 Nov 2026, "Website: new pages, and
 * headers and footers you build": "pass, more specific wins, posts use the
 * same flow"; register ASK-WEBSITE-NEW-PAGE-AND-HEADER-FOOTER-FLOW).
 *
 * A website keeps a list of PARTS (`DesignSite.parts`): each is a header or a
 * footer with a name, its own sections (built in Website Studio like a page)
 * and its rules, Elementor's display conditions in plain words:
 *
 *   Show on | Not on   Entire site, All pages, All posts, Blog list,
 *                      Chosen pages, Chosen posts
 *
 * THE RULE (resolvePart), one function for the Studio's preview, the Pages
 * list's Header / footer column and publishing:
 *
 *   1. A page's or post's own choice (New page > Header and footer) wins: a
 *      part's id, or "none". A choice naming a part that is gone is ignored.
 *   2. A part with a "Not on" rule that fits the page never shows there.
 *   3. Of the parts with a "Show on" rule that fits, the MORE SPECIFIC wins:
 *      a chosen page or post (3) beats All pages / All posts / Blog list (2)
 *      beats Entire site (1).
 *   4. Two equally specific: the one changed last wins, then the first listed.
 *
 * A site from before this change has no `parts`: its one `header` and
 * `footer` read as "Main header" and "Main footer" on the entire site
 * (siteParts), so every page looks exactly as it did. The first change made
 * in Brand & Layout writes them as parts (ensureParts) and empties the old
 * fields, so nothing is kept twice.
 *
 * Pure: no React, no DOM, no Date.
 */
import type { DesignDoc, DesignSite, PartChoice, Section, WidgetNode } from "./schema";

export type PartKind = "header" | "footer";
/** Where a rule points: the whole site, every page, every post, the blog lists, chosen pages, chosen posts. */
export type PartPlace = "site" | "pages" | "posts" | "blog" | "page" | "post";

export interface PartRule {
  /** true: Show on; false: Not on. */
  show: boolean;
  place: PartPlace;
  /** Chosen pages (page ids) or chosen posts (post ids). */
  ids?: string[];
}

/** Header settings (Website Studio, header): stick to the top, its background when stuck, hide on phones or desktops. */
export interface PartSettings {
  sticky?: boolean;
  /** A token ("@surface") or a color, shown once the page has scrolled under a sticky header. */
  stuckBackground?: string;
  hideOnPhone?: boolean;
  hideOnDesktop?: boolean;
}

export interface SitePart {
  id: string;
  kind: PartKind;
  name: string;
  rules: PartRule[];
  sections: Section[];
  settings?: PartSettings;
  /** When it last changed (ISO), for the list and the tie rule. */
  updatedAt?: string;
}

/** What a page of the published website is, for the rules. */
export type PartTarget =
  | { type: "page"; id: string }
  | { type: "post"; id: string }
  | { type: "blog"; id?: string };

/** The rule places in the order the setup screen offers them, with their words. */
export const PLACES: { place: PartPlace; label: string }[] = [
  { place: "site", label: "Entire site" },
  { place: "pages", label: "All pages" },
  { place: "posts", label: "All posts" },
  { place: "blog", label: "Blog list" },
  { place: "page", label: "Chosen pages" },
  { place: "post", label: "Chosen posts" },
];
export const PLACE_LABEL: Record<PartPlace, string> = Object.fromEntries(PLACES.map((p) => [p.place, p.label])) as Record<PartPlace, string>;

/** How specific a place is: chosen 3, a kind of page 2, the entire site 1. */
export function specificity(place: PartPlace): number {
  return place === "page" || place === "post" ? 3 : place === "site" ? 1 : 2;
}

/** Does this rule's place cover this page of the website? */
export function ruleFits(rule: PartRule, t: PartTarget): boolean {
  switch (rule.place) {
    case "site": return true;
    case "pages": return t.type === "page";
    case "posts": return t.type === "post";
    case "blog": return t.type === "blog";
    case "page": return t.type === "page" && (rule.ids ?? []).includes(t.id);
    case "post": return t.type === "post" && (rule.ids ?? []).includes(t.id);
    default: return false;
  }
}

/**
 * How strongly a part claims a page: 0 when it does not show there (no Show
 * on rule fits, or a Not on rule fits), else the most specific fitting Show on.
 */
export function partScore(part: Pick<SitePart, "rules">, t: PartTarget): number {
  if (part.rules.some((r) => !r.show && ruleFits(r, t))) return 0;
  let best = 0;
  for (const r of part.rules) if (r.show && ruleFits(r, t)) best = Math.max(best, specificity(r.place));
  return best;
}

/** THE rule: the header (or footer) this page gets, or null for none. */
export function resolvePart(parts: SitePart[], kind: PartKind, t: PartTarget, choice?: PartChoice | null): SitePart | null {
  const own = choice?.[kind];
  if (own === "none") return null;
  if (own) {
    const hit = parts.find((p) => p.kind === kind && p.id === own);
    if (hit) return hit;
  }
  let win: SitePart | null = null;
  let winScore = 0;
  for (const p of parts) {
    if (p.kind !== kind) continue;
    const s = partScore(p, t);
    if (s === 0) continue;
    if (s > winScore || (s === winScore && win && String(p.updatedAt ?? "") > String(win.updatedAt ?? ""))) {
      win = p;
      winScore = s;
    }
  }
  return win;
}

/* ── the site's parts, old sites included ──────────────────────────────── */

export const MAIN_HEADER_ID = "main-header";
export const MAIN_FOOTER_ID = "main-footer";

/**
 * The site's headers and footers. A site from before this change (no `parts`)
 * reads as its one header and footer, "Main header" and "Main footer" on the
 * entire site; one that has none of either has no part of that kind.
 */
export function siteParts(site: Pick<DesignSite, "parts" | "header" | "footer">): SitePart[] {
  if (Array.isArray(site.parts)) return site.parts;
  const out: SitePart[] = [];
  if (site.header?.length) out.push({ id: MAIN_HEADER_ID, kind: "header", name: "Main header", rules: [{ show: true, place: "site" }], sections: site.header });
  if (site.footer?.length) out.push({ id: MAIN_FOOTER_ID, kind: "footer", name: "Main footer", rules: [{ show: true, place: "site" }], sections: site.footer });
  return out;
}

/** The site with its headers and footers written as parts (the old fields emptied, nothing kept twice). */
export function ensureParts(site: DesignSite): DesignSite {
  if (Array.isArray(site.parts)) return site;
  return { ...site, parts: siteParts(site), header: [], footer: [] };
}

/** What a page of the site is (a generated post or blog list says so in ext.target). */
export function targetOfDoc(doc: Pick<DesignDoc, "id" | "ext">): PartTarget {
  const t = (doc.ext as { target?: { type?: string; id?: string } } | undefined)?.target;
  if (t && (t.type === "post" || t.type === "blog" || t.type === "page")) {
    return t.type === "blog" ? { type: "blog", id: t.id } : { type: t.type, id: String(t.id ?? "") };
  }
  return { type: "page", id: doc.id };
}

export interface Regions {
  header: SitePart | null;
  footer: SitePart | null;
}

/** The header and footer one page of the site gets. */
export function regionsFor(site: Pick<DesignSite, "parts" | "header" | "footer">, doc: Pick<DesignDoc, "id" | "ext" | "parts">): Regions {
  const parts = siteParts(site);
  const t = targetOfDoc(doc);
  return { header: resolvePart(parts, "header", t, doc.parts), footer: resolvePart(parts, "footer", t, doc.parts) };
}

/** "Main header · Main footer", "Landing header · No footer": the Pages list's column. */
export function regionsLine(r: Regions): string {
  return `${r.header ? r.header.name : "No header"} · ${r.footer ? r.footer.name : "No footer"}`;
}

/* ── words ─────────────────────────────────────────────────────────────── */

export interface Names {
  page: (id: string) => string | null;
  post: (id: string) => string | null;
}

function placeWords(r: PartRule, names: Names): string {
  if (r.place === "page" || r.place === "post") {
    const list = (r.ids ?? []).map((id) => (r.place === "page" ? names.page(id) : names.post(id)) ?? null).filter((x): x is string => !!x);
    return list.length ? list.join(", ") : r.place === "page" ? "Chosen pages (none yet)" : "Chosen posts (none yet)";
  }
  return PLACE_LABEL[r.place];
}

/** The list's "Shows on": "Entire site, except Spring Cleanup Offer"; "Nowhere yet" with no Show on rule. */
export function describeRules(rules: PartRule[], names: Names): string {
  const shown = rules.filter((r) => r.show).map((r) => placeWords(r, names));
  const not = rules.filter((r) => !r.show).map((r) => placeWords(r, names));
  if (!shown.length) return "Nowhere yet";
  return not.length ? `${shown.join(", ")}, except ${not.join(", ")}` : shown.join(", ");
}

/** A date later than any real one: a draft on the setup screen is the one changed last (it is, once it is saved). */
const DRAFT_NOW = "￿";

/**
 * The live line's facts: the pages and posts this part would land on right
 * now, the rule above applied with every other part as it is (a page's own
 * choice counts), and the parts it ties with on them (equally specific; the
 * one changed last wins). `part` may be a draft not saved yet: it stands in
 * for the saved one and counts as changed last (6 Nov 2026, found clicking:
 * a new header on the Entire site tied with Main header and the line said
 * "no page yet").
 */
export function landsOnReport(part: SitePart, site: Pick<DesignSite, "parts" | "header" | "footer" | "pages">, posts: { id: string; title: string; parts?: PartChoice }[] = []): { names: string[]; pages: number; posts: number; blog: boolean; ties: string[] } {
  const others = siteParts(site).filter((p) => p.id !== part.id && p.kind === part.kind);
  const me: SitePart = { ...part, updatedAt: DRAFT_NOW };
  const all = [...others, me];
  const names: string[] = [];
  const ties = new Set<string>();
  let pages = 0, nposts = 0, blog = false;
  const look = (t: PartTarget, choice: PartChoice | undefined, name: string) => {
    if (resolvePart(all, part.kind, t, choice)?.id !== part.id) return false;
    names.push(name);
    if (!choice?.[part.kind]) {
      const mine = partScore(me, t);
      for (const o of others) if (partScore(o, t) === mine) ties.add(o.name);
    }
    return true;
  };
  for (const d of site.pages) if (look(targetOfDoc(d), d.parts, d.title)) pages += 1;
  for (const p of posts) if (look({ type: "post", id: p.id }, p.parts, p.title)) nposts += 1;
  if (look({ type: "blog" }, undefined, "the blog lists")) blog = true;
  return { names, pages, posts: nposts, blog, ties: [...ties] };
}

/** The pages and posts this part would land on right now (landsOnReport's names). */
export function landsOn(part: SitePart, site: Pick<DesignSite, "parts" | "header" | "footer" | "pages">, posts: { id: string; title: string; parts?: PartChoice }[] = []): string[] {
  return landsOnReport(part, site, posts).names;
}

/**
 * The setup screen's live line, in plain words: "Right now this would show on:
 * every page and the blog lists. It ties with Main header there, and the one
 * changed last wins: this one, once you save it."
 */
export function liveLine(part: SitePart, site: Pick<DesignSite, "parts" | "header" | "footer" | "pages">, posts: { id: string; title: string; parts?: PartChoice }[] = []): string {
  const r = landsOnReport(part, site, posts);
  const bits: string[] = [];
  if (r.pages && r.pages === site.pages.length && site.pages.length > 1) {
    bits.push("every page");
    if (r.posts && r.posts === posts.length) bits.push("every post");
    else bits.push(...r.names.slice(r.pages, r.pages + r.posts));
    if (r.blog) bits.push("the blog lists");
  }
  const where = bits.length ? landsOnLine(bits) : landsOnLine(r.names);
  const kinds = part.kind === "header" ? "headers" : "footers";
  const tie = r.ties.length
    ? ` It ties with ${landsOnLine(r.ties)} there, and the one changed last wins: this one, once you save it.`
    : ` When two ${kinds} fit a page, the more specific one wins.`;
  return `Right now this would show on: ${where}.${tie}`;
}

/** The first page a part lands on (its index), for the Studio's Preview under; the home page when it lands on none. */
export function firstPageOf(site: Pick<DesignSite, "parts" | "header" | "footer" | "pages">, part: SitePart): number {
  // The part as given stands in for the saved one (its rules may have changed on screen).
  const all = [...siteParts(site).filter((p) => p.id !== part.id), part];
  const i = site.pages.findIndex((d) => resolvePart(all, part.kind, targetOfDoc(d), d.parts)?.id === part.id);
  return i < 0 ? 0 : i;
}

/** What the setup screen says when Next (or Save) is pressed with no name (6 Nov 2026, found clicking: it did nothing and said nothing). */
export const PART_NAME_NEEDED = "Give it a name first. Only you see it.";

/** Why this name cannot be used yet, or null when it can. */
export function partNameProblem(name: string): string | null {
  return String(name ?? "").trim() ? null : PART_NAME_NEEDED;
}

/** The title of Website Studio on one header or footer: "Website Studio · Header: Landing header". */
export function partStudioTitle(kind: PartKind, name: string): string {
  const k = kind === "header" ? "Header" : "Footer";
  return name.trim() ? `Website Studio · ${k}: ${name.trim()}` : `Website Studio · ${k}`;
}

/** "Spring Cleanup Offer", "Home, Services and 3 more", "no page yet". */
export function landsOnLine(names: string[]): string {
  if (!names.length) return "no page yet";
  if (names.length <= 3) return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
}

/* ── changes (pure: site in, NEW site out) ─────────────────────────────── */

/** An id for a new part from its name, not used by another. */
export function partIdFor(site: Pick<DesignSite, "parts" | "header" | "footer">, name: string, kind: PartKind): string {
  const base = `${kind}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "new"}`.slice(0, 48);
  const taken = new Set(siteParts(site).map((p) => p.id));
  let id = base;
  let n = 2;
  while (taken.has(id)) id = `${base}-${n++}`;
  return id;
}

/** Keep only the rule pieces that mean something (chosen lists without ids keep their place, empty). */
export function cleanRules(rules: PartRule[]): PartRule[] {
  return rules.map((r) => ({ show: r.show !== false, place: r.place, ...(r.place === "page" || r.place === "post" ? { ids: [...new Set(r.ids ?? [])] } : {}) }));
}

/** Add a header or footer (the site's old one becomes a part first). */
export function addPart(site: DesignSite, p: { kind: PartKind; name: string; rules: PartRule[]; sections: Section[]; settings?: PartSettings }, now: string): { site: DesignSite; id: string } {
  const s = ensureParts(site);
  const id = partIdFor(s, p.name, p.kind);
  const part: SitePart = { id, kind: p.kind, name: p.name.trim() || (p.kind === "header" ? "Header" : "Footer"), rules: cleanRules(p.rules), sections: p.sections, ...(p.settings ? { settings: p.settings } : {}), updatedAt: now };
  return { site: { ...s, parts: [...(s.parts ?? []), part] }, id };
}

/** Change one part (name, rules, sections, settings). An unknown id changes nothing. */
export function updatePart(site: DesignSite, id: string, patch: Partial<Omit<SitePart, "id" | "kind">>, now: string): DesignSite {
  const s = ensureParts(site);
  if (!(s.parts ?? []).some((p) => p.id === id)) return site;
  return { ...s, parts: (s.parts ?? []).map((p) => (p.id === id ? { ...p, ...patch, ...(patch.rules ? { rules: cleanRules(patch.rules) } : {}), updatedAt: now } : p)) };
}

/** Remove a part; pages that chose it go back to the rules. */
export function removePart(site: DesignSite, id: string): DesignSite {
  const s = ensureParts(site);
  const pages = s.pages.map((d) => {
    if (!d.parts || (d.parts.header !== id && d.parts.footer !== id)) return d;
    const parts: PartChoice = { ...d.parts };
    if (parts.header === id) delete parts.header;
    if (parts.footer === id) delete parts.footer;
    const { parts: _old, ...rest } = d;
    void _old;
    return parts.header || parts.footer ? { ...rest, parts } : rest;
  });
  return { ...s, parts: (s.parts ?? []).filter((p) => p.id !== id), pages };
}

/** Every section list a link can sit in: the old header and footer, each part, each page. */
export function everySectionList(site: DesignSite): Section[][] {
  return [site.header, site.footer, ...(site.parts ?? []).map((p) => p.sections), ...site.pages.map((p) => p.sections)];
}

/** The same site with `fn` applied to the old header and footer and to every part's sections. */
export function mapChrome(site: DesignSite, fn: (list: Section[]) => Section[]): DesignSite {
  return {
    ...site,
    header: fn(site.header),
    footer: fn(site.footer),
    ...(site.parts ? { parts: site.parts.map((p) => ({ ...p, sections: fn(p.sections) })) } : {}),
  };
}

/* ── Website Studio on one header or footer ────────────────────────────── */

/** The id of the one page a header or footer's working copy holds. */
export const PART_PAGE_ID = "part";

/**
 * Website Studio edits a header or footer as the one page of a working copy
 * (every edit the Studio has works on it, unchanged); `applyWorking` puts it
 * back. The settings ride on the page's ext.
 */
export function workingCopy(site: DesignSite, part: SitePart): DesignSite {
  const page: DesignDoc = {
    schema: "ia-design", version: 1, mode: "website", id: PART_PAGE_ID, title: part.name, theme: site.theme,
    sections: part.sections, ext: { part: { id: part.id, kind: part.kind, settings: part.settings ?? {} } },
  };
  // No header or footer of its own: the Studio draws the rest of a page around the band itself (greyed, from the real site).
  return { ...site, header: [], footer: [], parts: [], pages: [page] };
}

/** The working copy's sections and settings back into the real site. */
export function applyWorking(real: DesignSite, partId: string, working: DesignSite, now: string): DesignSite {
  const doc = working.pages[0];
  if (!doc) return real;
  const settings = ((doc.ext as { part?: { settings?: PartSettings } } | undefined)?.part?.settings) ?? undefined;
  return updatePart(real, partId, { sections: doc.sections, ...(settings ? { settings } : {}), ...(doc.title?.trim() ? { name: doc.title.trim() } : {}) }, now);
}

/* ── the menu in every header and footer ───────────────────────────────── */

/** Every Menu in every header and footer gets this link at the end (New page > Add it to the menu). */
export function addToEveryMenu(site: DesignSite, label: string, href: string, defaults: Record<string, unknown>[]): DesignSite {
  const fix = (w: WidgetNode): WidgetNode => {
    const kids = w.children ? { children: w.children.map(fix) } : {};
    if (w.type !== "nav-menu") return { ...w, ...kids };
    const items = (Array.isArray(w.content?.items) ? w.content.items : defaults) as Record<string, unknown>[];
    if (items.some((i) => (i.link as { href?: string } | undefined)?.href === href)) return { ...w, ...kids };
    return { ...w, ...kids, content: { ...w.content, items: [...items, { label, link: { href } }] } as WidgetNode["content"] };
  };
  return mapChrome(site, (list) => list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(fix) })) })));
}

/** The website's menu today: the first Menu in the header the home page gets (its links), else one link per page. */
export function siteMenuItems(site: DesignSite, pathOf: (d: DesignDoc, i: number) => string): Record<string, unknown>[] {
  const home = site.pages[0];
  const header = home ? regionsFor(site, home).header : siteParts(site).find((p) => p.kind === "header") ?? null;
  let found: Record<string, unknown>[] | null = null;
  const look = (ws: WidgetNode[]) => { for (const w of ws) { if (found) return; if (w.type === "nav-menu" && Array.isArray(w.content?.items)) found = w.content.items as Record<string, unknown>[]; if (w.children) look(w.children); } };
  for (const s of header?.sections ?? []) for (const c of s.columns) look(c.widgets);
  if (found) return JSON.parse(JSON.stringify(found));
  return site.pages.filter((d) => !d.meta?.noindex).slice(0, 6).map((d) => ({ label: d.title, link: { href: pathOf(d, site.pages.indexOf(d)) } }));
}
