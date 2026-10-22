/**
 * Website > Posts (SCOPE_ARION_REDESIGN step 5, piece 5). A website built in
 * the Design Builder (or published as a static site) keeps its posts on the
 * platform: PostsHub (landing pages, posts, categories and tags, the editor,
 * bringing WordPress posts over). A WordPress website not yet built in the
 * Design Builder keeps the WordPress post list it has today.
 */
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

  if (loading) return <Loading />;
  if (!site || !siteId) return <EmptyPanel message="No website selected." />;
  if (onPlatform == null) return <Loading message="Reading your posts…" />;
  return onPlatform ? <PostsHub siteId={siteId} domain={site.primaryDomain ?? null} /> : <WebsitePages kind="post" />;
}
