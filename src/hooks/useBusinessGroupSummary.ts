/**
 * useBusinessGroupSummary — whether the business the person is in has a group view (business groups,
 * phase 2). The SPARK contact window and SPARK > Lists ask this before calling any group endpoint, so
 * a business in no group (nearly every business) makes no extra request per contact.
 *
 * One read of oliver-api GET /business-group per business per page load (the same answer the top-bar
 * picker reads), shared by every caller; read again after a business is linked or added
 * (lib/businessGroup.ts GROUP_CHANGED_EVENT).
 */
import { useEffect, useState } from 'react';
import { useOliverApi } from './useOliverApi';
import { useAppState } from '../app/AppState';
import { GROUP_CHANGED_EVENT, type PickerAnswer } from '../lib/businessGroup';

const cache = new Map<string, Promise<PickerAnswer | null>>();
let listening = false;

export interface GroupSummary {
  /** The person runs this business and at least one other business of its group. */
  inGroupView: boolean;
  answer: PickerAnswer | null;
  /** The name of the business the person is in, as the picker reads it. */
  hereName: string | null;
}

export function useBusinessGroupSummary(): GroupSummary {
  const { get } = useOliverApi();
  const { activeTenantId } = useAppState();
  const [answer, setAnswer] = useState<PickerAnswer | null>(null);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    if (listening || typeof window === 'undefined') return;
    listening = true;
    window.addEventListener(GROUP_CHANGED_EVENT, () => cache.clear());
  }, []);

  useEffect(() => {
    const clearAndBump = () => setBump((n) => n + 1);
    window.addEventListener(GROUP_CHANGED_EVENT, clearAndBump);
    return () => window.removeEventListener(GROUP_CHANGED_EVENT, clearAndBump);
  }, []);

  useEffect(() => {
    if (!activeTenantId) return;
    const key = String(activeTenantId).toUpperCase();
    let p = cache.get(key);
    if (!p) {
      p = get<PickerAnswer>('/business-group').catch(() => null);
      cache.set(key, p);
    }
    let live = true;
    p.then((a) => { if (live) setAnswer(a); });
    return () => { live = false; };
  }, [get, activeTenantId, bump]);

  const active = String(activeTenantId || '').toUpperCase();
  const inGroupView = !!answer && !answer.staff && !!answer.group?.may_view
    && (answer.group.businesses || []).some((id) => id.toUpperCase() === active);
  const hereName = answer?.businesses?.find((b) => b.tenant_id.toUpperCase() === active)?.name || null;
  return { inGroupView, answer, hereName };
}
