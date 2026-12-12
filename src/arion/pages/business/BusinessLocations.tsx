import React from 'react';
import { useArionContext } from '../../useArionContext';
import { useFeatureGate } from '../../../hooks/useFeatureGate';
import { useArionData } from '../../useArionData';
import { Card, EmptyPanel, Loading, InfoCard, TierGate, ConsultingUpsell } from '../../components/Ui';
import type { BusinessLocation } from '../../../lib/arionApi';
import { brandColor } from "../../../config/brand";
import { DataTable, type Column } from '../../../components/oliver/ui/DataTable';
import { GBP_CONNECT_PATH_WORDS, GBP_OVERVIEW_ROUTE } from './GbpStatusCard';

/**
 * Business Locations — Onboarding V3 Phase 3
 *
 * Tenants with more than one Google Business Profile listing (regional
 * chains, multi-location practices, etc.) see every imported location
 * here and can pick which one is the tenant's primary. Backed by
 * arion.business_location (commit c296d6b in arion-api).
 *
 * Tier gate: the LIST is visible to every tier (so a single-location
 * tenant still sees their one location + sync button). Multi-location
 * management (set-primary, etc.) is Pro+ — single-location tenants
 * just see a read-only card.
 */

function addressLine(loc: BusinessLocation): string {
  const cityRegion = [loc.city, loc.region].filter(Boolean).join(', ');
  const tail = [cityRegion, loc.postal_code].filter(Boolean).join(' ');
  return [loc.address_line1, tail].filter(Boolean).join(' — ');
}

/**
 * The ONE primary location (D-PBP-S5-LOCATIONS-PRIMARY, 29 Nov 2026). A business has one primary (arion-api
 * setPrimaryLocation demotes the rest; sync promotes only an unambiguous match), but rows written another way can hold
 * two (the DEV Summit Lawn seed: one row per website, both is_primary), and both read Primary / Current primary at once.
 * The API's meta.primary is the one; with none sent, the first flagged row in the API's order. PURE.
 */
export function primaryLocationId(locations: Pick<BusinessLocation, 'location_id' | 'is_primary'>[], metaPrimary?: string | null): string | null {
  const flagged = locations.filter((l) => l.is_primary === true || (l.is_primary as unknown) === 1);
  if (metaPrimary && flagged.some((l) => l.location_id === metaPrimary)) return metaPrimary;
  return flagged[0]?.location_id ?? null;
}

function fmtTimestamp(ts: string | null): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
}

export function BusinessLocations() {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  // Multi-location management is this page's own catalog key
  // (arion_business_locations); arion-api refuses the same key.
  const featureGate = useFeatureGate();
  const canManageMulti = featureGate.allows('arion_business_locations', 'write');
  const multiNeeds = featureGate.needs('arion_business_locations');

  const { data, loading, error, refetch } = useArionData(
    () => arionApi.listBusinessLocations().catch((e: any) => ({ error: e.message || 'Failed to load' } as any)),
    [activeSiteId],
  );

  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  if (loading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No ARION site selected." />;

  const d = data as any;
  const loadError = d?.error || error;
  const locations: BusinessLocation[] = Array.isArray(d?.data) ? d.data : [];
  const meta = d?.meta || {};

  async function handleSetPrimary(loc: BusinessLocation) {
    if (!canManageMulti) {
      setToast(`Multi-location management needs ${multiNeeds}.`);
      return;
    }
    if (loc.location_id === primaryLocationId(locations, meta?.primary ?? null)) return;
    setPendingId(loc.location_id);
    setToast(null);
    try {
      await arionApi.setBusinessLocationPrimary(loc.location_id);
      setToast(`Set "${loc.display_name || 'Location'}" as primary.`);
      refetch();
    } catch (e: any) {
      setToast(e?.message || 'Failed to set primary location.');
    } finally {
      setPendingId(null);
    }
  }

  async function handleSync() {
    setSyncing(true);
    setToast(null);
    try {
      const r = await arionApi.syncBusinessLocations(activeSiteId);
      const stats = r?.data;
      if (stats) {
        setToast(`Sync complete: ${stats.added} added, ${stats.updated} updated, ${stats.removed} removed. Total: ${stats.total}.`);
      } else {
        setToast('Sync complete.');
      }
      refetch();
    } catch (e: any) {
      const msg = e?.message || 'Sync failed.';
      // Friendly mapping for known backend codes
      if (/NOT_CONNECTED/i.test(msg) || /No Google-connected/i.test(msg)) {
        setToast(`No Google-connected website found for this business. Connect Google on ${GBP_CONNECT_PATH_WORDS} first (press Connect Google).`);
      } else if (/AUTH_EXPIRED/i.test(msg) || /authorization expired/i.test(msg)) {
        setToast('Google needs you to sign in again. Open Account menu (top right) → Business settings → Connected Accounts and press Reconnect on the Google Business Profile card.');
      } else if (/GBP_QUOTA_EXCEEDED/i.test(msg)) {
        setToast('Google Business Profile API quota not allocated. Request quota in Google Cloud Console.');
      } else if (/GBP_API_DISABLED/i.test(msg)) {
        setToast('Google Business Profile API is not enabled on this project.');
      } else {
        setToast(msg);
      }
    } finally {
      setSyncing(false);
    }
  }

  // ── Empty state — no locations bound yet ───────────────────────────────
  if (!loadError && locations.length === 0) {
    return (
      <div>
        <InfoCard title="No Business Profile locations connected yet">
          <p style={{ margin: 0, marginBottom: 12 }}>
            Connect your Google Business Profile to import every location your account manages.
            Multi-location businesses will see one row per listing, and you can pick which is the business's primary.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              className="abtn abtn-sky"
              href={GBP_OVERVIEW_ROUTE}
              style={{ textDecoration: 'none', display: 'inline-block' }}
            >
              Connect Google Business Profile
            </a>
            <button className="abtn" onClick={handleSync} disabled={syncing}>
              {syncing ? 'Syncing...' : 'Re-sync from Google'}
            </button>
          </div>
          {toast && <div style={{ marginTop: 12, fontSize: 12, color: '#5A7A8A' }}>{toast}</div>}
        </InfoCard>
      </div>
    );
  }

  const primaryId = primaryLocationId(locations, meta?.primary ?? null);
  const isPrimaryRow = (loc: BusinessLocation) => loc.location_id === primaryId;
  const columns: Column<BusinessLocation>[] = [
    { key: 'location', header: 'Location', phone: 'title', render: (loc) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {isPrimaryRow(loc) && (
          <span title="Primary location" style={{ width: 8, height: 8, borderRadius: '50%', background: '#16A34A', display: 'inline-block', flexShrink: 0 }} />
        )}
        <div>
          <div style={{ fontWeight: 600, color: brandColor('#0C4A60') }}>{loc.display_name || '(Unnamed location)'}</div>
          {loc.primary_category && <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 2 }}>{loc.primary_category}</div>}
        </div>
      </div>
    ) },
    { key: 'status', header: 'Status', phone: 'status', render: (loc) => {
      const isVerified = loc.is_verified === true || (loc.is_verified as unknown) === 1;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {isPrimaryRow(loc)
            ? <span className="status-pill active" style={{ width: 'fit-content' }}>Primary</span>
            : <span style={{ fontSize: 11, color: '#5A7A8A' }}>Secondary</span>}
          {isVerified
            ? <span style={{ fontSize: 11, color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: 4 }}><span aria-hidden="true">✓</span> Verified</span>
            : <span style={{ fontSize: 11, color: '#B45309' }}>Unverified</span>}
        </div>
      );
    } },
    { key: 'address', header: 'Address', render: (loc) => (
      <div style={{ color: '#334155' }}>
        <div>{addressLine(loc) || '—'}</div>
        {loc.phone && <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 2 }}>{loc.phone}</div>}
        {loc.website && (
          <div style={{ fontSize: 11, marginTop: 2, wordBreak: 'break-all' }}>
            <a href={loc.website} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--arion-sky)' }}>{loc.website}</a>
          </div>
        )}
      </div>
    ) },
    { key: 'synced', header: 'Last synced', render: (loc) => <span style={{ color: '#5A7A8A', fontSize: 11 }}>{fmtTimestamp(loc.last_synced_at)}</span> },
    { key: 'actions', header: 'Actions', align: 'right', phone: 'full', render: (loc) => isPrimaryRow(loc) ? (
      <span style={{ fontSize: 11, color: '#16A34A' }}>Current primary</span>
    ) : (
      <button
        className="abtn abtn-sky"
        data-testid="location-set-primary"
        onClick={(e) => { e.stopPropagation(); handleSetPrimary(loc); }}
        disabled={pendingId === loc.location_id || !canManageMulti}
        title={canManageMulti ? 'Promote this location to primary' : `Multi-location management needs ${multiNeeds}`}
      >
        {pendingId === loc.location_id ? 'Saving...' : 'Set as primary'}
      </button>
    ) },
  ];

  return (
    <div>
      {loadError && (
        <Card title="Couldn't load locations">
          <div style={{ color: '#dc2626', fontSize: 13 }}>{loadError}</div>
        </Card>
      )}

      <Card
        title="Business locations"
        subtitle={
          meta?.count != null
            ? `${meta.count} location${meta.count === 1 ? '' : 's'} imported from Google Business Profile`
            : undefined
        }
        action={
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="abtn" onClick={handleSync} disabled={syncing} title="Re-sync from Google">
              {syncing ? 'Syncing...' : 'Re-sync from Google'}
            </button>
          </div>
        }
      >
        {/* The base structure's DataTable (D-PBP-S5-LOCATIONS-PHONE, 29 Nov 2026): at 390 the five columns ran past the
            screen and hid Actions; a phone now gets one card per location with Set as primary on it. */}
        <div data-testid="business-locations">
          <DataTable rows={locations} columns={columns} rowKey={(l) => l.location_id} emptyMessage="No locations to display." />
        </div>
        {toast && (
          <div style={{ marginTop: 12, fontSize: 12, color: '#5A7A8A' }}>{toast}</div>
        )}
        {!canManageMulti && locations.length > 1 && (
          <div
            style={{
              marginTop: 12, padding: '10px 12px', borderRadius: 8,
              background: 'rgba(254,200,44,0.10)', border: '1px solid rgba(254,200,44,0.35)',
              fontSize: 12, color: '#7C5A00',
            }}
          >
            You have multiple GBP locations. <strong>{multiNeeds}</strong> unlocks setting a different primary
            and full multi-location management. Your current plan shows all imported locations read-only.
          </div>
        )}
      </Card>

      {/* Multi-location features shown as a TierGate'd preview so the status
          of the feature is obvious to a plan without it, without hiding the
          page entirely. */}
      <TierGate
        featureKey="arion_business_locations"
        featureName="Per-location analytics, posts, and reviews routing"
      >
        <Card title="Multi-location features">
          <p style={{ margin: 0, color: '#334155', fontSize: 13 }}>
            Each location gets its own Google performance numbers, reviews and Google posts. The primary
            location is the one Business Profile's Overview, Reviews, Performance and Services pages show.
          </p>
        </Card>
      </TierGate>

      <ConsultingUpsell
        headline="Multi-location SEO is its own discipline. {agency} manages it end-to-end."
        subtext="Per-location optimization, review monitoring, posting cadence, and consolidated reporting."
        serviceType="Local SEO"
        triggerPage="business-locations"
      />
    </div>
  );
}

export default BusinessLocations;
