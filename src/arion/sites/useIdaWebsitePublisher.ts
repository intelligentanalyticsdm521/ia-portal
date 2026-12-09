/**
 * arion/sites/useIdaWebsitePublisher.ts - the publish after Approve (or Undo) on a website change in
 * Ask IDA (PLAN_IDA_WORK 7.6, mockup walks/MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html).
 *
 * ARION saves the approved change in Website Studio (a kept version). The website's files are made
 * by the Portal's own compile, so the chat that is open registers this publisher
 * (lib/idaWebsiteChanges.ts setWebsitePublisher) and the store calls it for an answer that just came
 * back. It is the Publish button's own steps (arion/sites/SitePublishBar.tsx), unchanged: the design
 * ON THE ACCOUNT (never a browser copy the owner has not saved: accountDesign refuses and says so),
 * the website's posts, the environment's address, the Brand kit and its icon, the local pictures, then
 * arion-api POST /arion/sites/:id/publish. Nothing here is a model call (memory
 * feedback_ai_writes_content_code_converts).
 */
import { useEffect } from 'react';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { loadBrandIcon } from '../../design/ui/useBrandIcon';
import { useLumenApi } from '../../hooks/useLumenApi';
import { setWebsitePublisher } from '../../lib/idaWebsiteChanges';
import { compileForPublish, originFor, postsStep, withLocalMedia } from './sitePublish';
import { accountDesign } from './siteEnv';
import { useSiteOps } from './siteOpsApi';
import { compileAndPublishChecked } from './publishChecked';
import { planFor, readLive } from './useLivePublisher';
import { useBuilderBusinessId } from './SitePublishBar';

export function useIdaWebsitePublisher(enabled = true): void {
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const lumen = useLumenApi();
  const businessId = useBuilderBusinessId();
  useEffect(() => {
    if (!enabled) return undefined;
    return setWebsitePublisher(async ({ siteId, env }) => {
      try {
        const site = await accountDesign(ops, businessId, siteId, env);
        if (!site || !site.pages?.length) return { ok: false, why: 'the website has nothing built in Website Studio.' };
        if (env === 'production') {
          // Pages draft + Publish (9 Dec 2026): the approved change goes live on every LIVE page; a draft page stays off.
          const plan = planFor(site, await readLive(ops, siteId), { kind: 'live-changes' }, new Date().toISOString());
          if (plan.problem) return { ok: false, why: plan.problem };
          const r = await compileAndPublishChecked(ops, { siteId, env, site: plan.site, kit, brandIcon: await loadBrandIcon(lumen.get, kit), label: 'Approved in Ask IDA', published: plan.published });
          return { ok: true, version: Number.isFinite(Number(r?.version)) ? Number(r.version) : null };
        }
        const addPosts = await postsStep(ops, siteId);
        const origin = await originFor(ops, siteId, env);
        const files = compileForPublish(site, { kit, brandIcon: await loadBrandIcon(lumen.get, kit), origin, extraPages: addPosts });
        const r = await ops.publish(siteId, env, await withLocalMedia(files), 'Approved in Ask IDA');
        return { ok: true, version: Number.isFinite(Number(r?.version)) ? Number(r.version) : null };
      } catch (e) {
        return { ok: false, why: String((e as Error)?.message || 'something went wrong.') };
      }
    });
  }, [enabled, ops, kit, lumen, businessId]);
}
