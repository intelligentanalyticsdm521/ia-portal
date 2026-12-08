/**
 * arion/build/BrandNotPicked.tsx — Brand kit's "Not picked yet" mark (the Brand step, decision 8, approved 8 Dec 2026):
 * a business that pressed Skip for now on the website sign-up's Brand step (or went on with IDA's first option without
 * picking) has a website in IDA's first pick. Brand kit says so, once, at the top, until the owner keeps it or picks
 * their own; "Keep this as my brand" clears it (arion-api POST /arion/website-build/brand-status).
 *
 * The one reminder after launch is a follow-up (it needs a scheduled job); this is the mark.
 */
import { useEffect, useMemo, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { getViewAsTenantId } from '../../lib/viewAsTenant';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { buildApi, tenantTransport } from './buildApi';

export const NOT_PICKED_WORDS = Object.freeze({
  tag: 'Not picked yet',
  text: "Your website uses IDA's first pick of colors and fonts. Change them below, or keep them as your brand.",
  keep: 'Keep this as my brand',
  kept: 'Kept. It is your brand now.',
});

export function BrandNotPicked() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const tenantId = (getViewAsTenantId() || activeTenantId || '').toLowerCase();
  const api = useMemo(() => buildApi(tenantTransport({ getToken: async () => (await getToken()).accessToken, tenantId, extraHeaders: emergencyActAsHeaders })), [getToken, tenantId]);
  const [state, setState] = useState<'unknown' | 'not_picked' | 'kept' | 'picked'>('unknown');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    let cancelled = false;
    // No website, no build, or arion-api not reachable: nothing is shown (the mark is never a guess).
    api.brandStatus().then((r) => { if (!cancelled) setState(r.notPickedYet ? 'not_picked' : 'picked'); }).catch(() => {});
    return () => { cancelled = true; };
  }, [api, tenantId]);

  if (state === 'unknown' || state === 'picked') return null;
  if (state === 'kept') return <p role="status" className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800" data-testid="brand-not-picked-kept">{NOT_PICKED_WORDS.kept}</p>;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950" data-testid="brand-not-picked">
      <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-bold uppercase text-amber-800">{NOT_PICKED_WORDS.tag}</span>
      <span className="flex-1">{NOT_PICKED_WORDS.text}</span>
      <button type="button" disabled={busy} className="rounded-md border border-amber-400 bg-white px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50" data-testid="brand-not-picked-keep"
        onClick={async () => { setBusy(true); try { await api.brandPicked(); setState('kept'); } catch { /* stays: they can press it again */ } finally { setBusy(false); } }}>
        {NOT_PICKED_WORDS.keep}
      </button>
    </div>
  );
}

export default BrandNotPicked;
