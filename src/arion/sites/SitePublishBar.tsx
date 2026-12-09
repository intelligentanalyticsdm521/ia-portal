/**
 * arion/sites/SitePublishBar.tsx — "Publish" for an ARION website
 * (SCOPE_ARION_REDESIGN step 5, piece 2). Compiles the site the Design
 * Builder saved (the same compiler as the builder's preview), sends the files
 * to arion-api, and says what happened in plain words: which version is live,
 * how many files changed, where it is. Used on Website > Posts and Staging.
 *
 * Since Pages draft + Publish (approved 9 Dec 2026, decision M4) it is no longer on Website > Pages (each page
 * publishes on its own there and in Website Studio). On Website > Posts a live publish sends the posts with the
 * pages AS THEY ARE LIVE (arion/sites/pagePublish.ts planLiveRepublish): a draft page, or a page's unpublished
 * changes, never go out with a post.
 */
import { useEffect, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { loadBrandIcon } from '../../design/ui/useBrandIcon';
import { useLumenApi } from '../../hooks/useLumenApi';
import { compileAndPublishChecked, publishWarningLines } from './publishChecked';
import { accountDesign } from './siteEnv';
import { useSiteOps, type PublishEnv, type PublishResult } from './siteOpsApi';
import type { DesignSite } from '../../design/schema';
import { planFor, readLive } from './useLivePublisher';

export interface SitePublishBarProps {
  siteId: string;
  env?: PublishEnv;
  /** Where the site comes from (piece 3 hands the platform's saved design); default the builder's autosave. */
  loadSite?: () => Promise<DesignSite | null>;
  /** The public address of this environment, for the sitemap and canonical links. */
  origin?: string | null;
  /** Called after a publish went live. */
  onPublished?: (r: PublishResult) => void;
  /** Extra steps before compiling (posts, forms), from later pieces. */
  prepare?: (site: DesignSite) => Promise<{ site: DesignSite; formAction?: string; extraPages?: (s: DesignSite) => DesignSite }>;
  label?: string;
}

/** The business id the builder keys its autosave on (DesignBuilderDoor: active.tenant.tenantId). */
export function useBuilderBusinessId(): string {
  const { active } = useAppState();
  return (active as { tenant?: { tenantId?: string } } | null)?.tenant?.tenantId ?? 'business';
}

export function SitePublishBar({ siteId, env = 'production', loadSite, origin, onPublished, prepare, label }: SitePublishBarProps) {
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const lumen = useLumenApi();
  const businessId = useBuilderBusinessId();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PublishResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Another environment or site: the last answer was about something else.
  useEffect(() => { setResult(null); setError(null); }, [env, siteId]);

  const publish = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      // The design on the ACCOUNT for this environment (the builder saves there as the owner works; 2 Nov 2026).
      const site = loadSite ? await loadSite() : await accountDesign(ops, businessId, siteId, env);
      if (!site || !site.pages?.length) {
        setError('There is nothing to publish yet. Build your pages in Website Studio first (Website, Pages, Open Website Studio).');
        return;
      }
      // Production: the pages as they are live, never a draft (Pages draft + Publish, 9 Dec 2026).
      let toSend = site;
      let published: Record<string, string> | undefined;
      if (env === 'production' && !loadSite) {
        const plan = planFor(site, await readLive(ops, siteId), { kind: 'republish' }, new Date().toISOString());
        if (plan.problem) { setError(plan.problem); return; }
        toSend = plan.site;
        published = plan.published;
      }
      const prep = prepare ? await prepare(toSend) : { site: toSend };
      // The posts, the public address and the files: one publish (publishChecked.compileAndPublishChecked).
      const r = await compileAndPublishChecked(ops, { siteId, env, site: prep.site, kit, brandIcon: await loadBrandIcon(lumen.get, kit), origin, formAction: prep.formAction, extraPages: prep.extraPages, label, published });
      setResult(r);
      onPublished?.(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const warningLines = publishWarningLines(result?.warnings);
  const where = env === 'staging' ? 'staging' : 'your live website';
  return (
    <div data-testid={`site-publish-${env}`} data-tour="site-publish-bar" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid var(--border-color, #E2E8F0)', borderRadius: 10, padding: '10px 14px', margin: '0 0 14px' }}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <strong>{env === 'staging' ? 'Publish to staging' : 'Publish'}</strong>
        <div style={{ fontSize: 13, opacity: 0.8 }}>
          {result
            ? <span data-testid="publish-result">{warningLines.length ? 'Published with a problem. ' : ''}Version {result.version} is live on {where}: {result.uploaded} file{result.uploaded === 1 ? '' : 's'} sent, {result.unchanged} unchanged{result.removed ? `, ${result.removed} removed` : ''}.{result.url ? <> <a href={result.url} target="_blank" rel="noreferrer">Open it</a></> : null}</span>
            : env === 'staging'
              ? `Sends your website (the pages built in Website Studio and your posts) to ${where}. Only the files that changed are sent.`
              : `Sends your posts to ${where}, with your pages as they are live (a draft page stays off). Only the files that changed are sent.`}
        </div>
        {warningLines.map((line) => <div key={line} role="alert" data-testid="publish-warning" style={{ fontSize: 13, color: '#B45309', marginTop: 4 }}>{line}</div>)}
        {result?.cdn?.note && <div role="status" data-testid="publish-cdn-note" style={{ fontSize: 13, color: '#B45309', marginTop: 4 }}>{result.cdn.note}</div>}
        {result?.search?.line && <div role="status" data-testid="publish-search-note" style={{ fontSize: 13, marginTop: 4, color: /not sent/i.test(result.search.line) ? '#B45309' : '#475569' }}>{result.search.line}</div>}
        {error && <div role="alert" style={{ fontSize: 13, color: '#B91C1C', marginTop: 4 }}>{error}</div>}
      </div>
      <button type="button" disabled={busy} onClick={publish} style={{ background: env === 'staging' ? '#EA7A1A' : '#0F6CBD', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 14px', fontWeight: 700, cursor: busy ? 'wait' : 'pointer' }}>
        {busy ? 'Publishing…' : env === 'staging' ? 'Publish to staging' : 'Publish now'}
      </button>
    </div>
  );
}
