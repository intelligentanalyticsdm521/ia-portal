/**
 * arion/sites/pagePublish.ts — Pages draft + Publish (approved by Brandon 9 Dec 2026, decision M4;
 * mockup reviews/MOCKUP_PAGE_DRAFT_PUBLISH_2026-12-08.html).
 *
 * Every page of a Website Studio website has a status:
 *   Live      on the website exactly as it is in Website Studio
 *   Draft     never published: not on the website, not in a menu, not in the sitemap
 *   Unpublished changes   live, and changed in Website Studio since; the live page stays as it was
 *
 * WHERE THE STATUS COMES FROM. Nothing new is stored. arion-api keeps, with every live publish, the design
 * the files were compiled from (its snapshot) and when each page went live (GET /publish/live-design). A page
 * that is not in the live design is a Draft; one that differs is Live + Unpublished changes.
 *
 * WHAT A PUBLISH SENDS. The live design with ONE thing taken from the account: a page (and its link in the
 * menus, and the sitemap that the compiler makes from the pages), a header or footer (every page with it), or
 * the colors and fonts (Brand & Layout). Everything else goes out exactly as it is live. A page that is still
 * a draft is never sent, and a menu link to it is left out. Save draft never sends anything.
 *
 * Pure: every rule here is a node --test row (test/pages-draft-publish-1209.test.mjs).
 */
import { pagePathOf } from '../../design/compile';
import { normalizeSite, type DesignDoc, type DesignSite, type WidgetNode, type Section } from '../../design/schema';
import { addToEveryMenu, ensureParts, landsOnReport, mapChrome, siteParts } from '../../design/siteParts';
import { relink } from '../../design/pagesOps';
import { NAV_MENU } from '../../design/widgets/site';
import type { PublishResult, PublishEnv, PublishingState } from './siteOpsApi';
import { publishWarningLines } from './unknownWidgets';

export type PageState = 'live' | 'draft' | 'changes';

/** arion-api GET /arion/sites/:id/publish/live-design. */
export interface LiveDesign {
  live: { releaseId: string; version: number; at: string } | null;
  /** The design the live files were compiled from (null: never published, or published before snapshots were kept). */
  site: DesignSite | null;
  /** When each page (its id), header or footer ("part:<id>") and the look ("look") last went live. */
  published: Record<string, string>;
  /** The page addresses the live files hold ("/", "/services/"). */
  paths: string[];
}

export const NOTHING_LIVE: LiveDesign = { live: null, site: null, published: {}, paths: [] };

export interface PageRow {
  id: string;
  title: string;
  path: string;
  state: PageState;
  /** When it last went live (null: never). */
  publishedAt: string | null;
  /** When Website Studio last saved a change to it (null: not known). */
  savedAt: string | null;
}

/**
 * True when a Website Studio website has no host to publish to (arion-api's publishing state: static mode and no
 * production target; a WordPress website publishes to its own address). Codex 9 Dec 2026: Publish answered "no host"
 * only after the press. Staging has its own setup (Website > Staging).
 */
export function noHostYet(st: Pick<PublishingState, 'mode' | 'targets'> | null | undefined, env: PublishEnv): boolean {
  if (!st || env !== 'production' || st.mode !== 'static') return false;
  return !st.targets.some((t) => t.env === 'production');
}

/** Whether an error from Publish is arion-api's "no host" answer (lib/sitePublish/publisher.js resolveTarget). */
export function isNoHostWords(text: string | null | undefined): boolean {
  return /no host to publish to yet/i.test(String(text ?? ''));
}

/** The words of each status (the Pages list pill and the Studio bar). */
export const STATE_WORDS: Record<PageState, string> = { live: 'Live', draft: 'Draft', changes: 'Unpublished changes' };

/** The two actions every row has: Edit, and View (live) or Publish (a draft or unpublished changes). Brandon 9 Dec: "edit | view/publish". */
export function rowActionsFor(state: PageState): ['edit', 'view' | 'publish'] {
  return ['edit', state === 'live' ? 'view' : 'publish'];
}

/* ── the saved-at stamp ──────────────────────────────────────────────────── */

type Ext = Record<string, unknown>;
const extOf = (d: DesignDoc): Ext => (d.ext && typeof d.ext === 'object' ? (d.ext as Ext) : {});

export function savedAtOf(d: DesignDoc): string | null {
  const v = extOf(d).savedAt;
  return typeof v === 'string' ? v : null;
}

/**
 * What a page IS for publishing: everything but the stamp, the theme it is drawn in (the site's) and an
 * address it gets from its place in the list (written out instead, so moving a page in the list or pinning its
 * address does not count as a change).
 */
export function pageKey(d: DesignDoc, index: number): string {
  const { savedAt: _s, ...ext } = extOf(d);
  const { theme: _t, ext: _e, ...rest } = d as DesignDoc & { theme?: unknown };
  return JSON.stringify({ ...rest, meta: { ...(d.meta ?? {}), slug: pagePathOf(d, index) }, ext: Object.keys(ext).length ? ext : undefined });
}

/**
 * The pages Website Studio changed get today's stamp (ext.savedAt); an unchanged page keeps the stamp it had.
 * Run on every save, so the Pages list can say "Draft saved today 2:14 PM" for each page.
 */
export function stampSavedPages(prev: DesignSite | null | undefined, next: DesignSite, now: string): DesignSite {
  const before = new Map((prev?.pages ?? []).map((p, i) => [p.id, { p, i }]));
  let changed = false;
  const pages = next.pages.map((p, i) => {
    const was = before.get(p.id);
    const keep = was ? savedAtOf(was.p) : null;
    const same = !!was && pageKey(was.p, was.i) === pageKey(p, i);
    const want = same ? keep : now;
    if (savedAtOf(p) === want) return p;
    changed = true;
    const { savedAt: _s, ...ext } = extOf(p);
    return { ...p, ext: want ? { ...ext, savedAt: want } : (Object.keys(ext).length ? ext : undefined) } as DesignDoc;
  });
  return changed ? { ...next, pages } : next;
}

/* ── the status of each page ─────────────────────────────────────────────── */

/** Every page of the account's design with its status. */
export function pageStates(accountRaw: DesignSite, live: LiveDesign): PageRow[] {
  // Both sides as the builder reads them (normalizeSite), so a default filled in on one side is not a change.
  const account = normalizeSite(accountRaw);
  const liveSite = live.site ? normalizeSite(live.site) : null;
  const liveAt = new Map((liveSite?.pages ?? []).map((p, i) => [p.id, { p, i }]));
  return account.pages.map((doc, i) => {
    const path = pagePathOf(doc, i);
    let state: PageState;
    if (!live.live) state = 'draft';
    else if (liveSite) {
      const was = liveAt.get(doc.id);
      state = !was ? 'draft' : pageKey(was.p, was.i) === pageKey(doc, i) ? 'live' : 'changes';
    } else {
      // Published before the live design was kept: the address is on the website, changes cannot be told apart.
      state = live.paths.includes(path) ? 'live' : 'draft';
    }
    return {
      id: doc.id, title: doc.title || 'Untitled page', path, state,
      publishedAt: state === 'draft' ? null : live.published[doc.id] ?? live.live?.at ?? null,
      savedAt: savedAtOf(doc),
    };
  });
}

/** One page's status (Website Studio's bar), or null when the page is not on the account's design. */
export function pageStateOf(account: DesignSite, live: LiveDesign, pageId: string): PageState | null {
  return pageStates(account, live).find((r) => r.id === pageId)?.state ?? null;
}

/** "Published 3 Dec" / "Draft saved today 2:14 PM" (the Pages list's Last change). */
export function lastChangeWords(r: PageRow, now = new Date()): string {
  const day = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const same = d.toDateString() === now.toDateString();
    const y = new Date(now); y.setDate(now.getDate() - 1);
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (same) return `today ${time}`;
    if (d.toDateString() === y.toDateString()) return `yesterday ${time}`;
    // "3 Dec" as the approved mockup writes it ("3 Dec 2025" in another year).
    const mon = d.toLocaleDateString('en-US', { month: 'short' });
    return `${d.getDate()} ${mon}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
  };
  if (r.state === 'live') return r.publishedAt ? `Published ${day(r.publishedAt)}` : 'Published';
  if (r.savedAt) return `Draft saved ${day(r.savedAt)}`;
  return r.state === 'draft' ? 'Draft, not published' : 'Changed since it was published';
}

/* ── what a publish sends ────────────────────────────────────────────────── */

/**
 * What is live as a design: the live snapshot; for a website published before snapshots were kept, the
 * account's pages at the live addresses; for a website never published, the account's look with no pages.
 */
export function liveBase(account: DesignSite, live: LiveDesign): DesignSite {
  if (live.site) return normalizeSite(live.site);
  if (live.live) return { ...account, pages: account.pages.filter((d, i) => live.paths.includes(pagePathOf(d, i))) };
  return { ...account, pages: [] };
}

const MENU_DEFAULTS = (NAV_MENU.slots.items as { default: Record<string, unknown>[] }).default;

function menuItems(site: DesignSite): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const look = (ws: WidgetNode[]) => { for (const w of ws) { if (w.type === 'nav-menu' && Array.isArray(w.content?.items)) out.push(...(w.content.items as Record<string, unknown>[])); if (w.children) look(w.children); } };
  const lists: Section[][] = [site.header, site.footer, ...(site.parts ?? []).map((p) => p.sections)];
  for (const l of lists) for (const s of l ?? []) for (const c of s.columns) look(c.widgets);
  return out;
}
const hrefOf = (i: Record<string, unknown>) => String((i.link as { href?: string } | undefined)?.href ?? '');

/** The site with every menu link to one of `paths` taken out (a draft page is never in a live menu). */
export function withoutMenuLinks(site: DesignSite, paths: string[]): DesignSite {
  if (!paths.length) return site;
  const drop = new Set(paths);
  const fix = (w: WidgetNode): WidgetNode => {
    const kids = w.children ? { children: w.children.map(fix) } : {};
    if (w.type !== 'nav-menu' || !Array.isArray(w.content?.items)) return { ...w, ...kids };
    const items = (w.content.items as Record<string, unknown>[]).filter((i) => !drop.has(hrefOf(i)));
    return { ...w, ...kids, content: { ...w.content, items } as WidgetNode['content'] };
  };
  return mapChrome(site, (list) => list.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map(fix) })) })));
}

/** Pages keep the address they have on the account wherever they sit in the list that is sent. */
function pinAddresses(pages: { doc: DesignDoc; path: string }[]): DesignDoc[] {
  return pages.map(({ doc, path }, k) => {
    if (pagePathOf(doc, k) === path) return doc;
    return { ...doc, meta: { ...(doc.meta ?? {}), slug: path.replace(/^\/+|\/+$/g, '') } };
  });
}

export interface PublishPlan {
  /** The design to compile and send. */
  site: DesignSite;
  /** What the snapshot keeps as when each thing went live. */
  published: Record<string, string>;
  /** Live pages deleted in Website Studio that come off the website with this publish. */
  removedPages: string[];
  /** Why nothing can be sent (said to the owner instead), or null. */
  problem: string | null;
}

/** The draft pages (and pages deleted on the account) that a sent design must not link to in its menus. */
function finish(account: DesignSite, base: DesignSite, site: DesignSite, published: Record<string, string>, liveAt: string | null = null): PublishPlan {
  const sentIds = new Set(site.pages.map((p) => p.id));
  const draftPaths = account.pages.map((d, i) => ({ d, path: pagePathOf(d, i) })).filter((x) => !sentIds.has(x.d.id)).map((x) => x.path)
    .filter((p) => !site.pages.some((d, k) => pagePathOf(d, k) === p));
  const out = withoutMenuLinks(site, draftPaths);
  const accountIds = new Set(account.pages.map((p) => p.id));
  const removedPages = base.pages.filter((p) => !accountIds.has(p.id)).map((p) => p.title || p.id);
  const kept: Record<string, string> = {};
  // A live page with no date of its own yet (live before the dates were kept) keeps the last publish's: it went live then or earlier.
  if (liveAt) for (const p of base.pages) if (sentIds.has(p.id) && !published[p.id]) kept[p.id] = liveAt;
  for (const [k, v] of Object.entries(published)) if (k.startsWith('part:') || k === 'look' || sentIds.has(k)) kept[k] = v;
  const hasHome = out.pages.some((d, k) => pagePathOf(d, k) === '/');
  const home = account.pages[0];
  const problem = out.pages.length && !hasHome
    ? `Publish your home page${home ? ` (${home.title || 'Home'})` : ''} first: a website needs its home page before its other pages go live.`
    : null;
  return { site: out, published: kept, removedPages, problem };
}

/** The live pages, in the account's order, each from `pick` (the live copy, or the account's). Deleted pages are left out. */
function orderedPages(account: DesignSite, base: DesignSite, pick: (id: string) => 'live' | 'account' | null): DesignDoc[] {
  const baseAt = new Map(base.pages.map((p, i) => [p.id, { p, i }]));
  const chosen: { doc: DesignDoc; path: string }[] = [];
  account.pages.forEach((d, i) => {
    const how = pick(d.id);
    if (how === 'account') chosen.push({ doc: d, path: pagePathOf(d, i) });
    else if (how === 'live') { const b = baseAt.get(d.id); if (b) chosen.push({ doc: b.p, path: pagePathOf(b.p, b.i) }); }
  });
  return pinAddresses(chosen);
}

/** Publish ONE page: the live website with this page as it is in Website Studio (and its link in the menus). */
export function planPagePublish(account: DesignSite, live: LiveDesign, pageId: string, now: string): PublishPlan {
  const base = liveBase(account, live);
  const ai = account.pages.findIndex((p) => p.id === pageId);
  if (ai < 0) return { site: base, published: live.published, removedPages: [], problem: 'That page is not on your website any more.' };
  const doc = account.pages[ai];
  const baseIds = new Set(base.pages.map((p) => p.id));
  let site: DesignSite = { ...base, pages: orderedPages(account, base, (id) => (id === pageId ? 'account' : baseIds.has(id) ? 'live' : null)) };
  const newPath = pagePathOf(doc, ai);
  const bi = base.pages.findIndex((p) => p.id === pageId);
  if (bi >= 0) {
    // A live page with a new address: every live link to the old one follows.
    const oldPath = pagePathOf(base.pages[bi], bi);
    if (oldPath !== newPath) site = relink(site, oldPath, newPath);
  } else {
    // A draft going live joins the menus when its link is in a menu on the account (New page > Add it to the menu).
    const item = menuItems(account).find((i) => hrefOf(i) === newPath);
    if (item && !menuItems(site).some((i) => hrefOf(i) === newPath)) site = addToEveryMenu(site, String(item.label ?? doc.title), newPath, MENU_DEFAULTS);
  }
  return finish(account, base, site, { ...live.published, [pageId]: now }, live.live?.at ?? null);
}

/** Publish ONE header or footer: the live website with it as it is in Website Studio (every page it shows on). */
export function planPartPublish(account: DesignSite, live: LiveDesign, partId: string, now: string): PublishPlan & { landsOn: string[]; pages: number } {
  const base = liveBase(account, live);
  const part = siteParts(account).find((p) => p.id === partId);
  const live2 = ensureParts(base);
  if (!part) return { site: base, published: live.published, removedPages: [], problem: 'That header or footer is not on your website any more.', landsOn: [], pages: 0 };
  const others = (live2.parts ?? []).filter((p) => p.id !== partId);
  const at = (live2.parts ?? []).findIndex((p) => p.id === partId);
  const parts = at >= 0 ? (live2.parts ?? []).map((p) => (p.id === partId ? part : p)) : [...others, part];
  const site: DesignSite = { ...live2, parts, pages: orderedPages(account, base, (id) => (base.pages.some((p) => p.id === id) ? 'live' : null)) };
  const plan = finish(account, base, site, { ...live.published, [`part:${partId}`]: now }, live.live?.at ?? null);
  const report = landsOnReport(part, plan.site);
  return { ...plan, landsOn: report.names, pages: report.pages };
}

/** Publish every header and footer (Brand & Layout > Headers & footers: new ones, where each shows, deleted ones). */
export function planPartsPublish(account: DesignSite, live: LiveDesign, now: string): PublishPlan {
  const base = liveBase(account, live);
  const acc = ensureParts(account);
  const site: DesignSite = { ...base, header: [], footer: [], parts: acc.parts, pages: orderedPages(account, base, (id) => (base.pages.some((p) => p.id === id) ? 'live' : null)) };
  const published = { ...live.published };
  for (const p of acc.parts ?? []) published[`part:${p.id}`] = now;
  return finish(account, base, site, published, live.live?.at ?? null);
}

/** Publish the colors and fonts (Brand & Layout > Your colors / Your text styles): the site's theme and settings. */
export function planLookPublish(account: DesignSite, live: LiveDesign, now: string): PublishPlan {
  const base = liveBase(account, live);
  const site: DesignSite = { ...base, theme: account.theme, settings: account.settings, pages: orderedPages(account, base, (id) => (base.pages.some((p) => p.id === id) ? 'live' : null)) };
  return finish(account, base, site, { ...live.published, look: now }, live.live?.at ?? null);
}

/** The live website again, unchanged but for pages deleted in Website Studio (Website > Posts' Publish, a newsletter's post). */
export function planLiveRepublish(account: DesignSite, live: LiveDesign): PublishPlan {
  const base = liveBase(account, live);
  const site: DesignSite = { ...base, pages: orderedPages(account, base, (id) => (base.pages.some((p) => p.id === id) ? 'live' : null)) };
  return finish(account, base, site, live.published, live.live?.at ?? null);
}

/**
 * Every LIVE page as it is in Website Studio, with the account's headers, footers and look (an approved change in
 * Ask IDA goes live as before). Draft pages still stay off the website.
 */
export function planLiveChanges(account: DesignSite, live: LiveDesign, now: string): PublishPlan {
  const base = liveBase(account, live);
  const states = new Map(pageStates(account, live).map((r) => [r.id, r.state]));
  const site: DesignSite = { ...account, pages: orderedPages(account, base, (id) => (states.get(id) === 'draft' ? null : 'account')) };
  const published = { ...live.published };
  for (const [id, st] of states) if (st === 'changes') published[id] = now;
  return finish(account, base, site, published, live.live?.at ?? null);
}

/* ── what the owner is told ──────────────────────────────────────────────── */

/** A message for Website Studio's note (and the Pages list's banner). */
export interface StudioNote { text: string; url?: string | null; urlLabel?: string; tone?: 'live' | 'draft' | 'problem' }

/**
 * Everything the old Publish now bar said, in the Published message (Gate D, nothing dropped): the version,
 * files sent / unchanged / removed, Open it, unknown-widget warnings, the CDN note and the search engines line.
 */
export function publishedWords(r: PublishResult & { warnings?: Parameters<typeof publishWarningLines>[0] }, o: { what: string; are?: boolean; path?: string | null; removedPages?: string[] }): StudioNote {
  const warnings = publishWarningLines(r.warnings);
  const searchNotSent = !!r.search?.line && /not sent|not told/i.test(r.search.line);
  const problem = warnings.length > 0 || !!r.cdn?.note || searchNotSent;
  const base = r.url ? r.url.replace(/\/+$/, '') : null;
  const url = base ? `${base}${o.path && o.path !== '/' ? o.path : '/'}` : null;
  const where = url ? url.replace(/^https?:\/\//, '') : 'your website';
  const lines = [
    `${problem ? 'Published with a problem.' : 'Published.'} ${o.what} ${o.are ? 'are' : 'is'} live at ${where}.`,
    `Version ${r.version}: ${r.uploaded} file${r.uploaded === 1 ? '' : 's'} sent, ${r.unchanged} unchanged${r.removed ? `, ${r.removed} removed` : ''}.`,
    ...(o.removedPages?.length ? [`Pages you deleted came off your website: ${o.removedPages.join(', ')}.`] : []),
    ...warnings,
    ...(r.cdn?.note ? [r.cdn.note] : []),
    ...(r.search?.line ? [r.search.line] : []),
  ];
  return { text: lines.join('\n'), url, urlLabel: 'Open it', tone: problem ? 'problem' : 'live' };
}

/** Save draft's words: nothing went to the website. */
export function draftSavedWords(state: PageState | null): StudioNote {
  return state === 'draft' || state == null
    ? { text: 'Draft saved. Not on your website yet. Publish it here or from Website > Pages.', tone: 'draft' }
    : { text: 'Draft saved. Your live page stays exactly as it was until you press Publish.', tone: 'draft' };
}

/** One page's status from the site on screen (Website Studio's bar; only that page is compared). */
export function pageStateAt(site: DesignSite, index: number, live: LiveDesign): PageState | null {
  const raw = site.pages[index];
  if (!raw) return null;
  const doc = normalizeSite({ ...site, pages: [raw] }).pages[0] ?? raw;
  if (!live.live) return 'draft';
  if (!live.site) return live.paths.includes(pagePathOf(doc, index)) ? 'live' : 'draft';
  const liveSite = normalizeSite(live.site);
  const j = liveSite.pages.findIndex((p) => p.id === doc.id);
  if (j < 0) return 'draft';
  return pageKey(liveSite.pages[j], j) === pageKey(doc, index) ? 'live' : 'changes';
}

/** The pill's words for a page: a draft whose link is already in the menu on screen says the menu shows it once it is published (Codex 9 Dec 2026 r2: the preview menu listed a draft the Pages list said was out of the menu). */
export function stateWordsFor(site: DesignSite, index: number, state: PageState): string {
  if (state !== 'draft') return STATE_WORDS[state];
  const doc = site.pages[index];
  if (!doc) return STATE_WORDS.draft;
  const path = pagePathOf(doc, index);
  return menuItems(site).some((i) => hrefOf(i) === path) ? `${STATE_WORDS.draft}: shows in the menu once published` : STATE_WORDS.draft;
}

/** A header's or footer's status: live as it is, changed since, or not on the website yet. */
export function partStateOf(live: LiveDesign, part: { id: string; sections: Section[]; settings?: unknown }, draftPaths: string[] = []): PageState {
  if (!live.live) return 'draft';
  if (!live.site) return 'live';
  const was = siteParts(normalizeSite(live.site)).find((p) => p.id === part.id);
  if (!was) return 'draft';
  // A menu link to a draft page is never sent (withoutMenuLinks), so it is not a change of the header either.
  const sent = withoutMenuLinks({ ...normalizeSite(live.site), header: part.sections, footer: [], parts: undefined }, draftPaths).header;
  return JSON.stringify({ s: was.sections, t: was.settings ?? {} }) === JSON.stringify({ s: sent, t: part.settings ?? {} }) ? 'live' : 'changes';
}

/** The addresses of the account's draft pages (their menu links stay off the live website). */
export function draftPathsOf(account: DesignSite, live: LiveDesign): string[] {
  return pageStates(account, live).filter((r) => r.state === 'draft').map((r) => r.path);
}
