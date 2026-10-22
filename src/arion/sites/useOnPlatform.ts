/**
 * arion/sites/useOnPlatform.ts — does this website's content live on the
 * platform (pieces 5 and 6)? Yes for a static website, and for a WordPress
 * website once it is built in the Design Builder (it has a design saved on the
 * platform). Website > Pages and Website > Posts then show the platform's
 * lists; otherwise they keep the WordPress lists. null while it is asked.
 */
import { useEffect, useState } from 'react';
import { isWordPressSite } from '../arionNavMap';
import { useSiteOps } from './siteOpsApi';

export function useOnPlatform(site: { platform?: string | null; wpUrl?: string | null } | null | undefined, siteId: string, enabled = true): boolean | null {
  const ops = useSiteOps();
  const [on, setOn] = useState<boolean | null>(null);
  const wp = isWordPressSite(site);
  useEffect(() => {
    let live = true;
    setOn(null);
    if (!enabled || !siteId) { setOn(false); return () => { live = false; }; }
    if (!wp) { setOn(true); return () => { live = false; }; }
    ops.getDesign(siteId, 'production').then((d) => { if (live) setOn(!!d); }).catch(() => { if (live) setOn(false); });
    return () => { live = false; };
  }, [ops, siteId, wp, enabled]);
  return on;
}
