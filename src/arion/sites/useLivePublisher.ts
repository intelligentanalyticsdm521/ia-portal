/**
 * arion/sites/useLivePublisher.ts — the Publish of Pages draft + Publish (approved 9 Dec 2026, decision M4):
 * one page, one header or footer, the colors and fonts, or the live website again (Website > Posts). Each
 * reads the design on the ACCOUNT (never a browser copy the owner has not saved: accountDesign refuses and says
 * so) and what is live (arion-api GET /publish/live-design), makes the plan (pagePublish.ts, pure) and sends it
 * with the old bar's own steps (compileAndPublishChecked: the posts, the address, the Brand kit and its icon,
 * the local pictures, the unknown-widget warnings), keeping when each thing went live with the snapshot.
 *
 * Production only: staging keeps Website > Staging's "Publish to staging" (the whole staging website).
 */
import { useCallback, useMemo } from 'react';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { loadBrandIcon } from '../../design/ui/useBrandIcon';
import { useLumenApi } from '../../hooks/useLumenApi';
import type { DesignSite } from '../../design/schema';
import { pagePathOf } from '../../design/compile';
import { siteParts } from '../../design/siteParts';
import { compileAndPublishChecked } from './publishChecked';
import { accountDesign } from './siteEnv';
import { useSiteOps, type SiteOps } from './siteOpsApi';
import { useBuilderBusinessId } from './SitePublishBar';
import {
  planLiveChanges, planLiveRepublish, planLookPublish, planPagePublish, planPartPublish, planPartsPublish,
  publishedWords, type LiveDesign, type PublishPlan, type StudioNote,
} from './pagePublish';

export const NOTHING_TO_PUBLISH = 'There is nothing to publish yet. Build your pages in Website Studio first (Website, Pages, + New page).';

/** What is live, or an error that stops the publish (a publish that guessed could take live pages off the website). */
export async function readLive(ops: Pick<SiteOps, 'liveDesign'>, siteId: string): Promise<LiveDesign> {
  try {
    const d = await ops.liveDesign(siteId, 'production');
    return { live: d?.live ?? null, site: d?.site ?? null, published: d?.published ?? {}, paths: d?.paths ?? [] };
  } catch (e) {
    throw new Error(`What is live on your website could not be read, so nothing was published. Try again in a moment. (${(e as Error).message})`);
  }
}

export type PublishWhat =
  | { kind: 'page'; pageId: string }
  | { kind: 'part'; partId: string }
  | { kind: 'parts' }
  | { kind: 'look' }
  | { kind: 'republish' }
  | { kind: 'live-changes' };

export function planFor(account: DesignSite, live: LiveDesign, what: PublishWhat, now: string): PublishPlan & { words: { what: string; are?: boolean; path?: string | null } } {
  switch (what.kind) {
    case 'page': {
      const plan = planPagePublish(account, live, what.pageId, now);
      const doc = account.pages.find((p) => p.id === what.pageId);
      const at = plan.site.pages.findIndex((p) => p.id === what.pageId);
      const path = at >= 0 ? pagePathOf(plan.site.pages[at], at) : null;
      return { ...plan, words: { what: doc?.title || 'Your page', path } };
    }
    case 'part': {
      const plan = planPartPublish(account, live, what.partId, now);
      const part = siteParts(account).find((p) => p.id === what.partId);
      const n = plan.pages;
      return { ...plan, words: { what: `${part?.name || 'Your header or footer'} (on ${n} page${n === 1 ? '' : 's'})` } };
    }
    case 'parts': return { ...planPartsPublish(account, live, now), words: { what: 'Your headers and footers', are: true } };
    case 'look': return { ...planLookPublish(account, live, now), words: { what: 'Your colors and fonts', are: true } };
    case 'live-changes': return { ...planLiveChanges(account, live, now), words: { what: 'Your website' } };
    default: {
      const plan = planLiveRepublish(account, live);
      return { ...plan, problem: plan.problem ?? (plan.site.pages.length ? null : 'Nothing on your website is published yet. Publish your home page first (Website > Pages).'), words: { what: 'Your website' } };
    }
  }
}

export function useLivePublisher() {
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const lumen = useLumenApi();
  const business = useBuilderBusinessId();

  /** The account's design and what is live (for the statuses). */
  const read = useCallback(async (siteId: string): Promise<{ account: DesignSite | null; live: LiveDesign }> => {
    const [account, live] = await Promise.all([accountDesign(ops, business, siteId, 'production'), readLive(ops, siteId)]);
    return { account, live };
  }, [ops, business]);

  /** Publish one thing; answers what to tell the owner. Throws with the words when nothing was sent. */
  const publish = useCallback(async (siteId: string, what: PublishWhat, label?: string): Promise<StudioNote & { version: number }> => {
    const { account, live } = await read(siteId);
    if (!account || !account.pages?.length) throw new Error(NOTHING_TO_PUBLISH);
    const plan = planFor(account, live, what, new Date().toISOString());
    if (plan.problem) throw new Error(plan.problem);
    const r = await compileAndPublishChecked(ops, {
      siteId, env: 'production', site: plan.site, kit, brandIcon: await loadBrandIcon(lumen.get, kit), label, published: plan.published,
    });
    return { ...publishedWords(r, { ...plan.words, removedPages: plan.removedPages }), version: r.version };
  }, [read, ops, kit, lumen]);

  return useMemo(() => ({ read, publish }), [read, publish]);
}

export type LivePublisher = ReturnType<typeof useLivePublisher>;
