/**
 * arion/sites/siteDesignStore.ts — the Website Design Builder's site on the
 * business's ACCOUNT (2 Nov 2026, D-WEBSITE-DESIGN-BROWSER-ONLY).
 *
 * WHERE IT LIVES. arion-api arion.site_design, one row per website and
 * environment (production, staging): the record Publish, Staging and Website >
 * Pages already read (migration 091). Until now the builder kept its working
 * copy in this browser and wrote the row only at Publish, Sync or Push. Now
 * the builder autosaves the row itself, every save is kept as a version
 * (arion-api migration 109, the last 30), and this browser keeps a copy only
 * when the account does not answer ("Saved in this browser only").
 *
 * THE RULES, all in this file so every one is tested without a browser:
 *   - A save names the copy it was made from (baseHash): the account takes it
 *     only when its copy is still that one, so a tab that missed a change, or
 *     a browser copy from last week, never writes over the account.
 *   - A browser copy left by a failed save carries the account copy it was
 *     based on (`<key>:account`); it goes up on the next save when the
 *     account has not changed since, otherwise the owner chooses.
 *   - A browser copy from before this change (no marker) is never moved by
 *     itself: "Move it to your account" when the account has none, and a
 *     choice of copies when both differ. The copy not chosen is kept as a
 *     version on the account, so nothing is dropped.
 */
import { normalizeSite, type DesignSite } from '../../design/schema';
import { builderStorageKey } from './sitePublish';
import { builderSiteKey } from './siteEnv';
import { stampSavedPages } from './pagePublish';
import type { PublishEnv, SiteDesignRow, SiteVersion, SiteVersions } from './siteOpsApi';

export type { SiteVersion, SiteVersions };

/** The arion-api calls this store makes (siteOpsApi). */
export interface SiteDesignApi {
  getDesign: (siteId: string, env: PublishEnv) => Promise<SiteDesignRow | null>;
  putDesign: (siteId: string, env: PublishEnv, design: unknown, o?: { kind?: 'autosave' | 'save'; baseHash?: string | null }) => Promise<SiteDesignRow>;
  designVersions: (siteId: string, env: PublishEnv) => Promise<SiteVersions>;
  designVersion: (siteId: string, env: PublishEnv, versionId: string) => Promise<SiteVersion & { design: unknown }>;
  restoreDesignVersion: (siteId: string, env: PublishEnv, versionId: string) => Promise<SiteDesignRow>;
  keepDesignVersion: (siteId: string, env: PublishEnv, design: unknown) => Promise<{ id: string | null }>;
}

export interface BrowserStore {
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
}

export interface SiteRef { business: string; siteId: string; env: PublishEnv }

/** The key the builder keeps this site's browser copy under (DesignBuilderDoor). */
export const browserKeyOf = (r: SiteRef) => builderStorageKey(r.business, builderSiteKey(r.siteId, r.env));
/** The account copy a browser copy was based on (a hash, or "none"), written when a save to the account failed. */
export const baseMarkerOf = (r: SiteRef) => `${browserKeyOf(r)}:account`;
/** What siteEnv.writeDraft wrote last (the copy pulled from the platform), as a sha256. */
const pulledMarkerOf = (r: SiteRef) => `arion.designPulled.${r.business}:${builderSiteKey(r.siteId, r.env)}`;

function read(store: BrowserStore | null, k: string): string | null {
  try { return store?.getItem(k) ?? null; } catch { return null; }
}

export function readBrowserCopy(store: BrowserStore | null, r: SiteRef): { site: DesignSite; raw: string; base: string | null | undefined } | null {
  const raw = read(store, browserKeyOf(r));
  if (!raw) return null;
  try {
    const site = normalizeSite(JSON.parse(raw));
    const m = read(store, baseMarkerOf(r));
    // undefined: a copy from before the account save (no marker); null: based on no account copy.
    const base = m == null ? undefined : m === 'none' ? null : m;
    return { site, raw, base };
  } catch {
    return null;
  }
}

/** Forget this browser's copy (it is on the account, or the owner chose the account's). */
export function dropBrowserCopy(store: BrowserStore | null, r: SiteRef) {
  try {
    store?.removeItem(browserKeyOf(r));
    store?.removeItem(`${browserKeyOf(r)}:id`);
    store?.removeItem(baseMarkerOf(r));
    store?.removeItem(pulledMarkerOf(r));
  } catch { /* private window */ }
}

/** Keep the design in this browser, saying which account copy it was made from. */
export function keepBrowserCopy(store: BrowserStore | null, r: SiteRef, site: DesignSite, base: string | null): boolean {
  try {
    if (!store) return false;
    store.setItem(browserKeyOf(r), JSON.stringify(site));
    store.setItem(baseMarkerOf(r), base ?? 'none');
    return true;
  } catch {
    return false;
  }
}

async function sha256(text: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** The same design? (Key order as JSON.stringify writes it, which is how both copies were written.) */
export function sameDesign(a: unknown, b: unknown): boolean {
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
}

export type OpenResult =
  /** The account's copy (or nothing yet: `site` null and `hash` null). */
  | { state: 'account'; site: DesignSite | null; hash: string | null }
  /** A browser copy from a save that did not reach the account, made from the account's current copy: open it, it goes up on the next save. */
  | { state: 'pending'; site: DesignSite; hash: string | null }
  /** A browser copy and no account copy: offer "Move it to your account". */
  | { state: 'move'; browser: DesignSite }
  /** A browser copy and a different account copy: the owner chooses. */
  | { state: 'choose'; browser: DesignSite; account: SiteDesignRow }
  /** The account did not answer: work in this browser; the first save asks the account again. */
  | { state: 'offline'; site: DesignSite | null; reason: string };

function reasonOf(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e ?? '');
  return m.trim() || 'your account did not answer';
}

/**
 * A browser copy that is only a starting point opened and never changed (the
 * sample home page or the blank site, 2 Nov 2026 walk step 1: "Open Website
 * Studio went straight into a sample page this browser kept"). It is not the
 * owner's work, so it is never offered or opened: the website opens on its
 * account copy, or on Start your website when it has none.
 */
export function isUntouchedStart(site: DesignSite, starts: DesignSite[]): boolean {
  return starts.some((s) => sameDesign(site, normalizeSite(s)));
}

/** What opening the builder for this site finds, and what it should do. `starts`: the untouched starting points to drop. */
export async function openSiteDesign(api: Pick<SiteDesignApi, 'getDesign'>, store: BrowserStore | null, r: SiteRef, starts: DesignSite[] = []): Promise<OpenResult> {
  let browser = readBrowserCopy(store, r);
  if (browser && starts.length && isUntouchedStart(browser.site, starts)) { dropBrowserCopy(store, r); browser = null; }
  let row: SiteDesignRow | null;
  try {
    row = await api.getDesign(r.siteId, r.env);
  } catch (e) {
    return { state: 'offline', site: browser?.site ?? null, reason: reasonOf(e) };
  }
  const account = row?.design ? normalizeSite(row.design) : null;
  if (!browser) return { state: 'account', site: account, hash: row?.design ? row.hash : null };
  // The browser copy is the account's copy, or what we last pulled from it: nothing to keep.
  const pulled = read(store, pulledMarkerOf(r));
  const unchangedPull = browser.base === undefined && !!pulled && pulled === (await sha256(browser.raw));
  if (row?.design && (sameDesign(JSON.parse(browser.raw), row.design) || unchangedPull)) {
    dropBrowserCopy(store, r);
    return { state: 'account', site: account, hash: row.hash };
  }
  // A failed save's copy, and the account has not changed since: it goes up.
  const accountHash = row?.design ? row.hash : null;
  if (browser.base !== undefined && browser.base === accountHash) return { state: 'pending', site: browser.site, hash: accountHash };
  if (!row?.design) return { state: 'move', browser: browser.site };
  return { state: 'choose', browser: browser.site, account: row };
}

/** A save the account refused because its copy changed. */
export class DesignChangedError extends Error {
  current: SiteDesignRow | null;
  constructor(current: SiteDesignRow | null) {
    super(current
      ? 'Your website on the account changed after you opened it (another tab, another person, or Staging), so this copy was not saved over it.'
      : 'Your website on the account is not the one this copy was made from.');
    this.current = current;
  }
}

function conflictOf(e: unknown): SiteDesignRow | null | undefined {
  const x = e as { status?: number; code?: string | null; body?: { data?: SiteDesignRow | null } };
  if (x && x.status === 409 && (x.code === 'DESIGN_CHANGED' || x.body?.data !== undefined)) return x.body?.data ?? null;
  return undefined;
}

/**
 * Save the builder's site to the account, from the copy it was opened with.
 * `base`: the hash of that copy (null: the account had none; undefined: not
 * known, the account did not answer when the builder opened, so it is read
 * first and a save over a copy we never saw is refused). Answers the new hash.
 * On a refusal throws DesignChangedError; on any failure the design is kept in
 * this browser with its base, and the error is thrown on (the builder then
 * says "Saved in this browser only").
 */
export async function saveSiteDesign(api: Pick<SiteDesignApi, 'getDesign' | 'putDesign'>, store: BrowserStore | null, r: SiteRef, site: DesignSite, base: string | null | undefined, kind: 'autosave' | 'save'): Promise<string> {
  let from = base;
  try {
    if (from === undefined) {
      const row = await api.getDesign(r.siteId, r.env);
      if (row?.design && !sameDesign(row.design, site)) throw new DesignChangedError(row);
      from = row?.design ? row.hash : null;
    }
    const saved = await api.putDesign(r.siteId, r.env, site, { kind, baseHash: from });
    dropBrowserCopy(store, r);
    return saved.hash;
  } catch (e) {
    keepBrowserCopy(store, r, site, from ?? null);
    const current = conflictOf(e);
    if (current !== undefined) throw new DesignChangedError(current);
    throw e;
  }
}

/** "Move it to your account": the browser copy becomes the account's (only when the account still has none). */
export async function moveToAccount(api: Pick<SiteDesignApi, 'putDesign'>, store: BrowserStore | null, r: SiteRef, browser: DesignSite): Promise<{ site: DesignSite; hash: string }> {
  try {
    const row = await api.putDesign(r.siteId, r.env, browser, { kind: 'save', baseHash: null });
    dropBrowserCopy(store, r);
    return { site: browser, hash: row.hash };
  } catch (e) {
    const current = conflictOf(e);
    if (current !== undefined) throw new DesignChangedError(current);
    throw e;
  }
}

/**
 * The owner chose between this browser's copy and the account's. The one not
 * chosen is kept as a version on the account first, so either can come back.
 */
export async function chooseCopy(api: Pick<SiteDesignApi, 'putDesign' | 'keepDesignVersion'>, store: BrowserStore | null, r: SiteRef, which: 'browser' | 'account', browser: DesignSite, account: SiteDesignRow): Promise<{ site: DesignSite; hash: string }> {
  if (which === 'account') {
    await api.keepDesignVersion(r.siteId, r.env, browser);
    dropBrowserCopy(store, r);
    return { site: normalizeSite(account.design), hash: account.hash };
  }
  // The account's copy is already a kept version (every save keeps one).
  try {
    const row = await api.putDesign(r.siteId, r.env, browser, { kind: 'save', baseHash: account.hash });
    dropBrowserCopy(store, r);
    return { site: browser, hash: row.hash };
  } catch (e) {
    const current = conflictOf(e);
    if (current !== undefined) throw new DesignChangedError(current);
    throw e;
  }
}

/**
 * The design to publish (or push, or copy to staging): the ACCOUNT's copy.
 * When this browser holds changes the account does not have, nothing is
 * published and the owner is told where to move them; a browser copy that is
 * the account's own is forgotten. Null when the account has no design.
 */
export async function accountDesignForPublish(api: Pick<SiteDesignApi, 'getDesign'>, store: BrowserStore | null, r: SiteRef): Promise<DesignSite | null> {
  const row = await api.getDesign(r.siteId, r.env);
  const browser = readBrowserCopy(store, r);
  if (browser) {
    const pulled = read(store, pulledMarkerOf(r));
    const unchangedPull = browser.base === undefined && !!pulled && pulled === (await sha256(browser.raw));
    if (row?.design && (sameDesign(JSON.parse(browser.raw), row.design) || unchangedPull)) {
      dropBrowserCopy(store, r);
    } else {
      throw new Error(r.env === 'staging'
        ? 'This browser has changes to your staging website that are not on your account yet, so nothing was sent. Open Website Studio (Website, Pages, Open Website Studio) while building in Staging, keep the copy you want, then try again.'
        : 'This browser has changes to your website that are not on your account yet, so nothing was published. Open Website Studio (Website, Pages, Open Website Studio): it saves them to your account, or offers Move it to your account, or asks which copy to keep. Then publish.');
    }
  }
  return row?.design ? normalizeSite(row.design) : null;
}

/** The words for a version in the Versions list ("Autosave", "Restored", ...). */
export function versionKindLabel(kind: string): string {
  return ({ autosave: 'Autosave', save: 'Saved', restore: 'Restored', browser: 'Copy from a browser', sync: 'Copied from production', push: 'Pushed from staging', create: 'Staging created' } as Record<string, string>)[kind] ?? 'Saved';
}

/**
 * A change made OUTSIDE Website Studio (+ New page, + New header or footer,
 * Where it shows; 6 Nov 2026): the copy the Studio would open is read, changed
 * by `fn` and saved from the copy it was read from (so it never writes over a
 * change made meanwhile). A browser copy the owner has not chosen about, or an
 * account that does not answer, changes nothing and says what to do.
 */
export async function changeSiteDesign(api: Pick<SiteDesignApi, 'getDesign' | 'putDesign'>, store: BrowserStore | null, r: SiteRef, fn: (site: DesignSite | null) => DesignSite, starts: DesignSite[] = []): Promise<{ site: DesignSite; hash: string }> {
  const o = await openSiteDesign(api, store, r, starts);
  if (o.state === 'move' || o.state === 'choose') {
    throw new Error('This browser has changes to your website that are not on your account yet, so nothing was changed. Open any page with Edit: Website Studio asks which copy to keep. Then try again.');
  }
  if (o.state === 'offline') throw new Error(`Your account did not answer (${o.reason}), so nothing was changed. Try again in a moment.`);
  // A page this change touched (a new page, an address) carries when (Pages draft + Publish, 9 Dec 2026).
  const next = stampSavedPages(o.site, fn(o.site), new Date().toISOString());
  const hash = await saveSiteDesign(api, store, r, next, o.hash, 'save');
  return { site: next, hash };
}
