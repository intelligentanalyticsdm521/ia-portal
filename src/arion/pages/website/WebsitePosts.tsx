/**
 * Website > Posts (SCOPE_ARION_REDESIGN step 5, piece 5). A website built in
 * the Design Builder (or published as a static site) keeps its posts on the
 * platform: PostsHub (landing pages, posts, categories and tags, the editor,
 * bringing WordPress posts over). A WordPress website not yet built in the
 * Design Builder keeps the WordPress post list it has today.
 *
 * D-NEWSLETTER-NEWPOST-LANDS-ON-LIST (17 Nov 2026): useArionContext reads the
 * sites again every time the address's query changes, and its `loading` used to
 * swap PostsHub for <Loading/>. PostsHub taking newpost/landing out of the
 * address (Newsletter Studio > + New post) started that read, so the PostsHub
 * that had just opened Set up the post was thrown away and a new one showed the
 * list. Once PostsHub is showing a site, it stays mounted while the sites are
 * read again for that same site; only the first read shows Loading.
 */
import { useRef } from 'react';
import { useArionContext } from '../../useArionContext';
import { Loading, EmptyPanel } from '../../components/Ui';
import { useOnPlatform } from '../../sites/useOnPlatform';
import { PostsHub } from '../../sites/PostsHub';
import { WebsitePages } from './WebsitePages';

export function WebsitePosts() {
  const { selectedSite, activeSiteId, loading } = useArionContext();
  const site = selectedSite as unknown as { siteId?: string; id?: string; platform?: string | null; wpUrl?: string | null; primaryDomain?: string | null } | null;
  const siteId = String(activeSiteId || site?.siteId || site?.id || '');
  const onPlatform = useOnPlatform(site, siteId);
  const shownSite = useRef<string | null>(null);
  const keepShowing = !!siteId && shownSite.current === siteId.toLowerCase();

  if (loading && !keepShowing) return <Loading />;
  if (!site || !siteId) return <EmptyPanel message="No website selected." />;
  if (onPlatform == null) return <Loading message="Reading your posts…" />;
  shownSite.current = onPlatform ? siteId.toLowerCase() : null;
  return onPlatform ? <PostsHub siteId={siteId} domain={site.primaryDomain ?? null} /> : <WebsitePages kind="post" />;
}
