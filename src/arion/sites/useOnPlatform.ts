/**
 * arion/sites/useOnPlatform.ts — does this website's content live on the
 * platform (pieces 5 and 6)? Yes for a static website, and for a WordPress
 * website once it is built in the Design Builder (it has a design saved on the
 * platform). Website > Pages and Website > Posts then show the platform's
 * lists; otherwise they keep the WordPress lists. null while it is asked.
 *
 * In Staging (12 Nov 2026, Bring your current site over): a WordPress website
 * whose current site was brought over has a STAGING design before it has a
 * production one, so while the owner builds in Staging that design counts.
 */
import { useEffect, useState } from 'react';
import { isWordPressSite } from '../arionNavMap';
import { useSiteOps } from './siteOpsApi';

export function useOnPlatform(site: { platform?: string | null; wpUrl?: string | null } | null | undefined, siteId: string, enabled = true, env: 'production' | 'staging' = 'production'): boolean | null {
  const ops = useSiteOps();
  const [on, setOn] = useState<boolean | null>(null);
  const wp = isWordPressSite(site);
  useEffect(() => {
    let live = true;
    setOn(null);
    if (!enabled || !siteId) { setOn(false); return () => { live = false; }; }
    if (!wp) { setOn(true); return () => { live = false; }; }
    const ask = async () => !!(await ops.getDesign(siteId, 'production')) || (env === 'staging' && !!(await ops.getDesign(siteId, 'staging')));
    ask().then((d) => { if (live) setOn(d); }).catch(() => { if (live) setOn(false); });
    return () => { live = false; };
  }, [ops, siteId, wp, enabled, env]);
  return on;
}
