/**
 * arion/sitesCache.ts: the recent site-list answer a page piece may reuse when it mounts (useArionContext, 8 s), and the one
 * way to throw it away. Anything that adds, removes, renames or switches a site calls forgetSitesCache() (the three request
 * layers do it for every write under /arion/sites), so a page that opens right after never shows the old list.
 */
export const SITES_REUSE_MS = 8000;
const recent = new Map<string, { at: number; res: unknown }>();
export const recentSites = <T,>(key: string): T | undefined => {
  const hit = recent.get(key);
  return hit && Date.now() - hit.at < SITES_REUSE_MS ? (hit.res as T) : undefined;
};
export const rememberSites = (key: string, res: unknown) => { recent.set(key, { at: Date.now(), res }); };
export function forgetSitesCache() { recent.clear(); }
/** True for a write that can change the site list (add-website, provision, a staging switch, a rename or delete). */
export function writesSiteList(method: string | undefined, path: string): boolean {
  return !!method && method.toUpperCase() !== 'GET' && /(^|\/)arion\/sites(\/|\?|$)/.test(path.replace(/^https?:\/\/[^/]+/, ''));
}
