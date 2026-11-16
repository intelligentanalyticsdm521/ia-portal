/**
 * arion/sites/StagingControls.tsx — Switch to staging / Switch to production
 * and Push to production, with the out-of-sync pop-up (SCOPE_ARION_REDESIGN
 * step 5, piece 3). Used by the banner on every Website page and by
 * Website > Staging, so the two always behave the same.
 *
 *   Switch to staging: when production changed after staging was copied from
 *   it, the pop-up says "Staging is out of sync with production. Production
 *   last updated ..., staging last updated ..." with Proceed / Sync and
 *   proceed. The builder opens the copy on the account for the environment
 *   (2 Nov 2026: it saves there as the owner works).
 *   Push to production: staging's copy on the account is copied over
 *   production and production is published; refused while this browser holds
 *   staging changes the account does not have.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { loadBrandIcon } from '../../design/ui/useBrandIcon';
import { useLumenApi } from '../../hooks/useLumenApi';
import { useFeatureGate } from '../../hooks/useFeatureGate';
import { IadmModal } from '../../components/IadmModal';
import { useSiteOps, type StagingStatus, type PublishResult } from './siteOpsApi';
import { accountDesign, useSiteEnv } from './siteEnv';
import { useBuilderBusinessId } from './SitePublishBar';
import { compileForPublish, originFor, postsStep, withLocalMedia } from './sitePublish';
import { normalizeSite } from '../../design/schema';

function when(iso: string | null | undefined): string {
  if (!iso) return 'never';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'never' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const STAGING_EVENT = 'arion-staging-changed';
/** Tell every staging view on the page that staging changed. */
export function stagingChanged() { window.dispatchEvent(new Event(STAGING_EVENT)); }

export function useStaging(siteId: string | null | undefined) {
  const ops = useSiteOps();
  const gate = useFeatureGate();
  const [status, setStatus] = useState<StagingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const planHasStaging = !gate.locked('arion_website_staging');
  const refresh = useCallback(async () => {
    if (!siteId || !planHasStaging) { setStatus(null); return; }
    try { setStatus(await ops.staging(siteId)); setError(null); } catch (e) { setError((e as Error).message); }
  }, [ops, siteId, planHasStaging]);
  useEffect(() => { refresh(); }, [refresh]);
  // Every copy of the controls on the page (the banner and the Staging page) follows one change.
  useEffect(() => {
    const on = () => { refresh(); };
    window.addEventListener(STAGING_EVENT, on);
    return () => window.removeEventListener(STAGING_EVENT, on);
  }, [refresh]);
  return { status, error, refresh, planHasStaging, needs: gate.needs('arion_website_staging') };
}

export function StagingControls({ siteId, compact = false, onChanged }: { siteId: string; compact?: boolean; onChanged?: (r?: PublishResult) => void }) {
  const ops = useSiteOps();
  const navigate = useNavigate();
  const { kit } = useBrandKit();
  const lumen = useLumenApi();
  const business = useBuilderBusinessId();
  const [env, setEnv] = useSiteEnv(siteId);
  const { status, error: statusError, refresh, planHasStaging } = useStaging(siteId);
  const [modal, setModal] = useState<null | 'switch' | 'push'>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setError(null); setMessage(null);
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  const goStaging = async (sync: boolean) => {
    if (sync) await ops.stagingSync(siteId);
    setEnv('staging');
    setModal(null);
    stagingChanged();
    setMessage(sync ? 'Staging now matches production. You are building in staging.' : 'You are building in staging.');
    onChanged?.();
  };

  const switchToStaging = () => run('switch', async () => {
    if (!status?.exists) { navigate(`/app/services/arion_website_staging?siteId=${encodeURIComponent(siteId)}`); return; }
    // Production's dates are the account's (the builder saves there as the owner works).
    const fresh = await ops.staging(siteId);
    if (fresh.outOfSync) { await refresh(); setModal('switch'); return; }
    await goStaging(false);
  });

  const switchToProduction = () => run('switch', async () => {
    setEnv('production');
    setMessage('You are building in production.');
    onChanged?.();
  });

  const doPush = () => run('push', async () => {
    // Production gets the website's posts too (piece 5), the same as the Publish button;
    // read first, so a failure leaves production as it was.
    const addPosts = await postsStep(ops, siteId);
    const pushed = await ops.stagingPush(siteId);
    if (!pushed.design) throw new Error('Staging had nothing to push.');
    const files = compileForPublish(normalizeSite(pushed.design), { kit, brandIcon: await loadBrandIcon(lumen.get, kit), extraPages: addPosts, origin: await originFor(ops, siteId, 'production') });
    const r = await ops.publish(siteId, 'production', await withLocalMedia(files), 'Pushed from staging');
    setModal(null);
    stagingChanged();
    setMessage(`Staging is live: version ${r.version} published to production (${r.uploaded} file${r.uploaded === 1 ? '' : 's'} sent).${r.cdn?.note ? ` ${r.cdn.note}` : ''}${r.search?.line ? ` ${r.search.line}` : ''}`);
    onChanged?.(r);
  });

  const push = () => run('push', async () => {
    // Staging's copy on the account is what goes; never one with changes this browser has not saved there.
    await accountDesign(ops, business, siteId, 'staging');
    const fresh = await ops.staging(siteId);
    if (fresh.outOfSync) { await refresh(); setModal('push'); return; }
    setBusy(null);
    await doPush();
  });

  if (!planHasStaging) {
    return compact ? null : <div style={{ fontSize: 13 }}>Staging is not in your plan.</div>;
  }
  const btn = (bg: string): React.CSSProperties => ({ background: bg, color: '#fff', border: 'none', borderRadius: 6, padding: compact ? '5px 10px' : '8px 14px', fontWeight: 700, fontSize: compact ? 12 : 13, cursor: busy ? 'wait' : 'pointer' });
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      {env === 'staging'
        ? <button type="button" data-testid="switch-to-production" style={btn('#0F6CBD')} disabled={!!busy} onClick={switchToProduction}>{busy === 'switch' ? 'Switching…' : 'Switch to production'}</button>
        : status == null && statusError == null ? null // not known yet: never offer 'Set up staging' to a site that has it
        : <button type="button" data-testid="switch-to-staging" style={btn('#EA7A1A')} disabled={!!busy} onClick={switchToStaging}>{busy === 'switch' ? 'Switching…' : status?.exists ? 'Switch to staging' : 'Set up staging'}</button>}
      {env === 'staging' && status?.exists && (
        <button type="button" data-testid="push-to-production" style={btn('#15803D')} disabled={!!busy} onClick={push}>{busy === 'push' ? 'Pushing…' : 'Push to production'}</button>
      )}
      {message && <span data-testid="staging-message" style={{ fontSize: 12.5 }}>{message}</span>}
      {error && <span role="alert" style={{ fontSize: 12.5, color: compact ? '#FFE4E6' : '#B91C1C' }}>{error}</span>}
      {modal && status && (
        <IadmModal open product="arion" size="confirm" title="Staging is out of sync with production" onClose={() => setModal(null)}>
          <div data-testid="out-of-sync-popup" style={{ fontSize: 14, lineHeight: 1.6, color: '#0B1C24', fontWeight: 400, textAlign: 'left', padding: '16px 20px' }}>
            <p style={{ marginTop: 0 }}>
              Staging is out of sync with production. Production last updated {when(status.production?.updatedAt)}, staging last updated {when(status.staging?.updatedAt)}.
            </p>
            {modal === 'push' && <p>Pushing replaces what changed on production since staging was copied.</p>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
              {modal === 'switch' ? (
                <>
                  <button type="button" className="abtn" data-testid="oos-proceed" disabled={!!busy} onClick={() => run('switch', () => goStaging(false))}>Proceed</button>
                  <button type="button" className="abtn abtn-sky" data-testid="oos-sync-proceed" disabled={!!busy} onClick={() => run('switch', () => goStaging(true))}>Sync and proceed</button>
                </>
              ) : (
                <>
                  <button type="button" className="abtn" onClick={() => setModal(null)}>Cancel</button>
                  <button type="button" className="abtn abtn-sky" data-testid="oos-push-anyway" disabled={!!busy} onClick={doPush}>Push anyway</button>
                </>
              )}
            </div>
          </div>
        </IadmModal>
      )}
    </span>
  );
}

/** The banner on every Website page: orange "Building in Staging", ARION blue "Building in Production". */
export function SiteEnvBanner({ siteId }: { siteId: string }) {
  const [env] = useSiteEnv(siteId);
  const staging = env === 'staging';
  return (
    <div data-testid={`env-banner-${env}`} role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', background: staging ? '#EA7A1A' : '#0F6CBD', color: '#fff', borderRadius: 8, padding: '8px 14px', margin: '0 0 12px' }}>
      <strong style={{ fontSize: 14 }}>{staging ? 'Building in Staging' : 'Building in Production'}</strong>
      <span style={{ fontSize: 12.5, opacity: 0.95, flex: 1, minWidth: 160 }}>{staging ? 'Changes here stay off your live website until you push them.' : 'Changes here go to your live website when you publish.'}</span>
      <StagingControls siteId={siteId} compact />
    </div>
  );
}
