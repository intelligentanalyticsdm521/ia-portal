/**
 * Website > Posts (SCOPE_ARION_REDESIGN step 5, piece 5). A website built in
 * the Design Builder (or published as a static site) keeps its posts on the
 * platform: PostsHub (landing pages, posts, categories and tags, the editor,
 * bringing WordPress posts over). A WordPress website not yet built in the
 * Design Builder keeps the WordPress post list it has today.
 */
import { useEffect, useState } from 'react';
import { useArionContext } from '../../useArionContext';
import { Loading, EmptyPanel } from '../../components/Ui';
import { isWordPressSite } from '../../arionNavMap';
import { useSiteOps } from '../../sites/siteOpsApi';
import { PostsHub } from '../../sites/PostsHub';
import { WebsitePages } from './WebsitePages';

export function WebsitePosts() {
  const { selectedSite, loading } = useArionContext();
  const ops = useSiteOps();
  const site = selectedSite as unknown as { siteId?: string; id?: string; platform?: string | null; wpUrl?: string | null; primaryDomain?: string | null } | null;
  const siteId = String(site?.siteId ?? site?.id ?? '');
  const [onPlatform, setOnPlatform] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    setOnPlatform(null);
    if (!siteId) return () => { live = false; };
    if (!isWordPressSite(site)) { setOnPlatform(true); return () => { live = false; }; }
    // A WordPress website moves its posts onto the platform once it is built in the Design Builder.
    ops.getDesign(siteId, 'production').then((d) => { if (live) setOnPlatform(!!d); }).catch(() => { if (live) setOnPlatform(false); });
    return () => { live = false; };
  }, [ops, siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Loading />;
  if (!site || !siteId) return <EmptyPanel message="No website selected." />;
  if (onPlatform == null) return <Loading message="Reading your posts…" />;
  return onPlatform ? <PostsHub siteId={siteId} domain={site.primaryDomain ?? null} /> : <WebsitePages kind="post" />;
}
