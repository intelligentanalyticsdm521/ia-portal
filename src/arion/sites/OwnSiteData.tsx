/**
 * arion/sites/OwnSiteData.tsx: what IDA itself knows about a website, on Website > Overview (Codex phone r10, 9 Dec 2026: a
 * site whose WordPress was not running sat on Loading, then showed "IA Plugin not reachable" and no totals). Read from our
 * own data (arion-api site-posts), not the plugin, so it answers at once.
 *
 *   phone  one line, "Posts: N · Blog: <landing name or none yet>", and Write a post, which opens New post for this site;
 *   any    when the plugin is not answering (or has taken over 3 s): one plain line, then the blog landing pages (name, /slug/,
 *          posts) from IDA's own data.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsPhone } from '../../hooks/useBreakpoint';
import { newestOnly } from '../../lib/newestRead';
import { useSiteOps, type PostsState } from './siteOpsApi';

export const PLUGIN_SILENT_WORDS = "Your website's plugin isn't answering, so live page counts are missing; these are from IDA.";
export const PLUGIN_SLOW_MS = 3000;

/** The one line a phone reads first. PURE. */
export function ownSummary(state: Pick<PostsState, 'landings' | 'posts'> | null): { posts: number; blog: string } {
  const posts = (state?.posts ?? []).filter((p) => !p.trashed).length;
  const blog = (state?.landings ?? []).find((l) => l.kind === 'blog') ?? state?.landings?.[0];
  return { posts, blog: blog?.name || 'none yet' };
}

/** Where Write a post goes: Posts for this site, opening New post on its blog landing page. */
export function writePostPath(siteId: string): string {
  return `/app/services/arion_website_posts?siteId=${encodeURIComponent(siteId)}&newpost=blog`;
}

/** Rendered by the Overview while it waits or while the plugin is silent: tells the parent after PLUGIN_SLOW_MS. */
export function PluginSlowReporter({ on, delayMs = PLUGIN_SLOW_MS }: { on: (trouble: boolean) => void; delayMs?: number }) {
  useEffect(() => {
    const t = setTimeout(() => on(true), delayMs);
    return () => { clearTimeout(t); on(false); };
  }, [on, delayMs]);
  return null;
}

export function OwnSiteData({ siteId, trouble }: { siteId: string; trouble: boolean }) {
  const ops = useSiteOps();
  const phone = useIsPhone();
  const navigate = useNavigate();
  const [state, setState] = useState<PostsState | null>(null);
  const guard = useRef(newestOnly());
  useEffect(() => {
    const n = guard.current.start();
    setState(null);
    ops.postsState(siteId).then((s) => { if (guard.current.isNewest(n)) setState(s); }, () => { /* the line stands without numbers */ });
  }, [ops, siteId]);
  const sum = ownSummary(state);
  const landings = (state?.landings ?? []).filter((l) => l.kind === 'blog' || l.kind === 'newsletter' || l.kind === 'portfolio');
  return (
    <div data-testid="own-site-data" style={{ marginBottom: 12 }}>
      {phone && (
        <div data-testid="own-site-summary" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#fff', border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px' }}>
          <span style={{ fontSize: 14, color: '#0B1C24', flex: '1 1 160px' }}>Posts: <strong>{state ? sum.posts : '...'}</strong> · Blog: <strong>{state ? sum.blog : '...'}</strong></span>
          <button type="button" data-testid="own-write-post" className="abtn abtn-sky" style={{ minHeight: 44 }} onClick={() => navigate(writePostPath(siteId))}>Write a post</button>
        </div>
      )}
      {trouble && (
        <div data-testid="own-site-silent" style={{ marginTop: 10, fontSize: 13, color: '#0B1C24' }}>
          <p style={{ margin: '0 0 8px' }}>{PLUGIN_SILENT_WORDS}</p>
          {state && landings.length === 0 && <p style={{ margin: 0, color: '#475569' }}>No blog landing page yet.</p>}
          {landings.length > 0 && (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }} data-testid="own-site-landings">
              {landings.map((l) => (
                <li key={l.landingId} style={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: 8, padding: '8px 12px' }}>
                  <strong>{l.name}</strong> <code>/{l.slug}/</code> <span style={{ color: '#475569' }}>{l.posts ?? 0} post{l.posts === 1 ? '' : 's'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
