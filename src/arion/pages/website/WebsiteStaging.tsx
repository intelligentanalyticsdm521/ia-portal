/**
 * Website > Staging, rebuilt on our own data (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22,
 * work step 5): staging is a second copy of the website's design on the
 * platform, not a copy of a host's WordPress.
 *
 *   Create staging (the plan that has staging, arion_website_staging) copies
 *   production. Switch to staging / Switch to production changes what every
 *   Website page and the Design Builder work on (the banner says which).
 *   Sync production -> staging copies production over staging. Push to
 *   production copies staging over production and publishes it. The
 *   out-of-sync pop-up shows when production changed after staging was copied.
 *   Publish history lists every publish of either environment with one-click
 *   restore of an earlier one.
 *
 * Until 22 Oct 2026 this page showed the host's WordPress staging and two
 * IA-staff doors into the host's panel; both are gone with that model.
 *
 * 12 Nov 2026: for any website built in Website Studio (Fast or WordPress),
 * Create staging does it all in one click
 * (src/arion/sites/stagingSetup.ts): the copy, staging.<domain> on the
 * website's hosting, its connection, HTTPS, the first staging publish, then the
 * address with Preview and Copy link for the client. Each step shows its
 * progress; Retry carries on from a step that did not work. A static website
 * whose staging was made before this has Set up staging address (the same
 * steps). Staging is always a fast static preview; Push to production still
 * publishes to the website's own host (WordPress for a WordPress website). A
 * website built inside WordPress (no design on the account) gets no staging.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, EmptyPanel, Loading } from '../../components/Ui';
import { IadmModal } from '../../../components/IadmModal';
import { useArionContext } from '../../useArionContext';
import { useSiteOps, type PublishEnv, type ReleaseRow } from '../../sites/siteOpsApi';
import { StagingControls, stagingChanged, useStaging } from '../../sites/StagingControls';
import { SitePublishBar, useBuilderBusinessId } from '../../sites/SitePublishBar';
import { accountDesign, useSiteEnv } from '../../sites/siteEnv';
import { useBrandKit } from '../../../brand/BrandKitProvider';
import { loadBrandIcon } from '../../../design/ui/useBrandIcon';
import { useLumenApi } from '../../../hooks/useLumenApi';
import { compileForPublish, originFor, postsStep, withLocalMedia } from '../../sites/sitePublish';
import { publishStep, runStagingSetup, type SetupOutcome, type SetupStep } from '../../sites/stagingSetup';
import { StagingAddress, StagingSteps } from '../../sites/StagingSetupView';

function when(iso: string | null | undefined): string {
  if (!iso) return '--';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '--' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const STATUS_WORDS: Record<ReleaseRow['status'], string> = { live: 'Live now', replaced: 'Earlier', failed: 'Did not publish', publishing: 'Publishing' };

function History({ siteId, refreshKey, onRestored }: { siteId: string; refreshKey: number; onRestored: () => void }) {
  const ops = useSiteOps();
  const [env, setEnv] = useState<PublishEnv>('production');
  const [rows, setRows] = useState<ReleaseRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try { setRows(await ops.history(siteId, env)); } catch (e) { setRows([]); setError((e as Error).message); }
  }, [ops, siteId, env]);
  useEffect(() => { load(); }, [load, refreshKey]);

  const restore = async (r: ReleaseRow) => {
    setBusy(r.releaseId); setError(null); setNote(null);
    try {
      const out = await ops.restore(siteId, r.releaseId);
      setNote(`Version ${r.version} is back: published again as version ${out.version}.`);
      await load();
      onRestored();
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  const tab = (e: PublishEnv, label: string) => (
    <button type="button" data-testid={`history-tab-${e}`} onClick={() => setEnv(e)} style={{ background: 'none', border: 'none', borderBottom: env === e ? '2px solid #0F6CBD' : '2px solid transparent', padding: '6px 10px', fontWeight: env === e ? 700 : 500, cursor: 'pointer' }}>{label}</button>
  );
  return (
    <Card title="Publish history" subtitle="Every publish is kept. Restore puts an earlier one back on the website.">
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>{tab('production', 'Production')}{tab('staging', 'Staging')}</div>
      {note && <div data-testid="restore-note" style={{ fontSize: 13, color: '#065F46', marginBottom: 6 }}>{note}</div>}
      {error && <div role="alert" style={{ fontSize: 13, color: '#B91C1C', marginBottom: 6 }}>{error}</div>}
      {!rows ? <Loading /> : rows.length === 0 ? (
        <div style={{ fontSize: 13, color: 'var(--text-muted, #5A7A8A)' }}>Nothing has been published to {env} yet.</div>
      ) : (
        <table className="tbl" data-testid="publish-history">
          <thead><tr><th>Version</th><th>When</th><th>What happened</th><th>Changes</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.releaseId}>
                <td>{r.version}</td>
                <td>{when(r.finishedAt || r.startedAt)}</td>
                <td>{STATUS_WORDS[r.status]}{r.note ? ` · ${r.note}` : ''}{r.error ? <div style={{ fontSize: 12, color: '#B91C1C' }}>{r.error}</div> : null}</td>
                <td>{r.status === 'failed' ? '--' : `${r.uploaded ?? 0} sent${r.removed ? `, ${r.removed} removed` : ''} of ${r.files}`}</td>
                <td>{r.status === 'replaced' && (
                  <button type="button" className="text-btn primary" data-testid={`restore-${r.version}`} disabled={!!busy} onClick={() => restore(r)}>{busy === r.releaseId ? 'Restoring…' : 'Restore'}</button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

export function WebsiteStaging() {
  const { selectedSite, activeSiteId, loading } = useArionContext();
  const ops = useSiteOps();
  const navigate = useNavigate();
  const business = useBuilderBusinessId();
  const { status, error, refresh, planHasStaging, needs } = useStaging(activeSiteId);
  const [env] = useSiteEnv(activeSiteId);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [historyKey, setHistoryKey] = useState(0);
  const [confirmSync, setConfirmSync] = useState(false);
  const { kit } = useBrandKit();
  const lumen = useLumenApi();
  const [setupSteps, setSetupSteps] = useState<SetupStep[] | null>(null);
  const [outcome, setOutcome] = useState<SetupOutcome | null>(null);

  if (loading) return <Loading />;
  if (!selectedSite || !activeSiteId) return <EmptyPanel message="No site selected." />;

  if (!planHasStaging) {
    return (
      <Card title="Staging">
        <p style={{ fontSize: 14, marginTop: 0 }}>Staging is a private copy of your website where you can make and check changes before anyone sees them. It needs {needs}.</p>
        <button type="button" className="abtn abtn-sky" onClick={() => navigate('/app/services/arion_usage')}>See plans</button>
      </Card>
    );
  }

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setActionError(null); setNote(null);
    try { await fn(); } catch (e) { setActionError((e as Error).message); } finally { setBusy(null); }
  };

  // The first staging version: staging's design on the account, compiled with its posts for its own address.
  const publishStaging = async () => {
    const site = await accountDesign(ops, business, activeSiteId, 'staging');
    if (!site || !site.pages?.length) throw new Error('Staging has no pages to publish yet. Build your pages in Website Studio first (Website, Pages).');
    const addPosts = await postsStep(ops, activeSiteId);
    const files = compileForPublish(site, { kit, brandIcon: await loadBrandIcon(lumen.get, kit), extraPages: addPosts, origin: await originFor(ops, activeSiteId, 'staging') });
    return ops.publish(activeSiteId, 'staging', await withLocalMedia(files), 'First staging version');
  };

  // Create staging (and Retry, and Set up staging address): one click does every step; arion-api reuses what is made.
  const create = () => run('create', async () => {
    // Staging starts as a copy of production on the account (never with changes this browser has not saved there).
    await accountDesign(ops, business, activeSiteId, 'production');
    setOutcome(null);
    const out = await runStagingSetup({ create: () => ops.stagingCreate(activeSiteId), publish: publishStaging, onSteps: setSetupSteps });
    setOutcome(out);
    stagingChanged();
    setHistoryKey((k) => k + 1);
  });

  // Retry after only the publish did not work: publish again, nothing else is asked.
  const retryPublish = () => run('create', async () => {
    if (!outcome?.created || !setupSteps) return;
    const out = await publishStep(setupSteps, outcome.created, { create: () => ops.stagingCreate(activeSiteId), publish: publishStaging, onSteps: setSetupSteps });
    setOutcome(out);
    setHistoryKey((k) => k + 1);
  });

  const sync = () => run('sync', async () => {
    setConfirmSync(false);
    await accountDesign(ops, business, activeSiteId, 'production');
    await ops.stagingSync(activeSiteId);
    stagingChanged();
    setNote('Staging now matches production.');
  });

  return (
    <div data-testid="website-staging">
      {(error || actionError) && <div className="warn-notice" role="alert" style={{ marginBottom: 12 }}>{actionError || error}</div>}
      {note && <div data-testid="staging-note" style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', borderRadius: 8, padding: '8px 12px', fontSize: 13, marginBottom: 12 }}>{note}</div>}

      {setupSteps && (busy === 'create' || outcome) && (
        <Card title="Setting up staging" subtitle="Each step shows here as it runs">
          <StagingSteps steps={setupSteps} />
          {outcome?.error && <div role="alert" data-testid="staging-setup-error" style={{ fontSize: 13, color: '#B91C1C', marginBottom: 8 }}>{outcome.error}</div>}
          {outcome?.ok && outcome.httpsPending && <div role="status" style={{ fontSize: 13, color: '#B45309', marginBottom: 8 }}>Staging works, but HTTPS is not on yet. Retry asks for it again.</div>}
          {outcome?.retry && (
            <button type="button" className="abtn abtn-sky" data-testid="staging-retry" disabled={!!busy} onClick={outcome.retry === 'publish' ? retryPublish : create}>{busy === 'create' ? 'Working…' : 'Retry'}</button>
          )}
        </Card>
      )}

      {!status ? <Loading /> : !status.exists && !status.production ? (
        <Card title="Staging" subtitle="A private copy of your website">
          <p data-testid="staging-studio-only" style={{ fontSize: 14, marginTop: 0 }}>Staging is for websites built in Website Studio. This website is not built there yet, so it has no staging. Build or save it in Website Studio first (Website, Pages); staging starts as a copy of it.</p>
        </Card>
      ) : !status.exists ? (
        <Card title="Staging" subtitle="A private copy of your website">
          <p style={{ fontSize: 14, marginTop: 0 }}>Make and check changes in a copy of your website before anyone sees them, then push them live in one step.</p>
          <p style={{ fontSize: 13, marginTop: 0, color: 'var(--text-muted, #5A7A8A)' }}>Create staging also gives staging its own address (staging. in front of your domain), publishes it as a fast preview, and gives you a link to preview and share with your client. Your live website is not touched until you push.</p>
          <button type="button" className="abtn abtn-sky" data-testid="create-staging" data-tour="staging-create" disabled={!!busy} onClick={create}>{busy === 'create' ? 'Creating…' : 'Create staging'}</button>
        </Card>
      ) : (
        <Card title="Staging" subtitle={`Created ${when(status.createdAt)}`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, fontSize: 13, marginBottom: 12 }}>
            <div><div style={{ color: 'var(--text-muted, #5A7A8A)' }}>Production last updated</div><strong data-testid="prod-updated">{when(status.production?.updatedAt)}</strong></div>
            <div><div style={{ color: 'var(--text-muted, #5A7A8A)' }}>Staging last updated</div><strong data-testid="staging-updated">{when(status.staging?.updatedAt)}</strong></div>
            <div><div style={{ color: 'var(--text-muted, #5A7A8A)' }}>Compared with production</div><strong data-testid="staging-sync-state" style={{ color: status.outOfSync ? '#B45309' : '#15803D' }}>{status.same ? 'The same' : status.outOfSync ? 'Out of sync: production changed since the copy' : 'Has its own changes'}</strong></div>
            <div><div style={{ color: 'var(--text-muted, #5A7A8A)' }}>You are building in</div><strong>{env === 'staging' ? 'Staging' : 'Production'}</strong></div>
          </div>
          {status.host?.ready && status.host.url
            ? <StagingAddress address={status.host.address} url={status.host.url} httpsPending={!!outcome?.httpsPending} />
            : status.host && !status.host.ready ? (
              <div data-testid="staging-no-address" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: 13.5, margin: '0 0 12px' }}>
                <span style={{ flex: 1, minWidth: 200 }}>Staging has no address yet, so it cannot be published or previewed.</span>
                <button type="button" className="abtn abtn-sky" data-testid="setup-staging-address" disabled={!!busy} onClick={create}>{busy === 'create' ? 'Setting up…' : 'Set up staging address'}</button>
              </div>
            ) : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <StagingControls siteId={activeSiteId} onChanged={() => { refresh(); setHistoryKey((k) => k + 1); }} />
            <button type="button" className="abtn" data-testid="sync-staging" disabled={!!busy} onClick={() => setConfirmSync(true)}>{busy === 'sync' ? 'Copying…' : 'Sync production → staging'}</button>
          </div>
        </Card>
      )}

      {confirmSync && (
        <IadmModal open product="arion" size="confirm" title="Copy production over staging?" onClose={() => setConfirmSync(false)}>
          <div style={{ fontSize: 14, lineHeight: 1.6, color: '#0B1C24', padding: '16px 20px' }}>
            <p style={{ marginTop: 0 }}>Staging becomes a copy of production. Changes made only in staging are replaced.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="abtn" onClick={() => setConfirmSync(false)}>Cancel</button>
              <button type="button" className="abtn abtn-sky" data-testid="sync-confirm" onClick={sync}>Copy production</button>
            </div>
          </div>
        </IadmModal>
      )}
      {status?.exists && <SitePublishBar siteId={activeSiteId} env="staging" onPublished={() => setHistoryKey((k) => k + 1)} />}
      <History siteId={activeSiteId} refreshKey={historyKey} onRestored={refresh} />
    </div>
  );
}
