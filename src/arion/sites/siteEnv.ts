/**
 * arion/sites/siteEnv.ts — which environment the owner is building in
 * (production or staging) and keeping the Design Builder's browser copy in
 * step with the platform's (SCOPE_ARION_REDESIGN step 5, piece 3).
 *
 * THE SEAM WITH THE BUILDER. Since 2 Nov 2026 the builder saves straight to
 * the platform (arion.site_design, per website and environment) as the owner
 * works, and the platform's copy is what everything reads
 * (arion/sites/siteDesignStore.ts). This browser keeps a copy under
 * ia.design.site.v1:<business>:<siteKey> only when a save did not reach the
 * account; production uses the site id as the siteKey and staging uses
 * "<site id>~staging", so the two never share one. Publish, Sync and Push read
 * the account's copy and refuse while this browser holds changes the account
 * does not have (accountDesignForPublish), so nothing is sent that the owner
 * did not see saved.
 */
import { useCallback, useEffect, useState } from 'react';
import { normalizeSite, type DesignSite } from '../../design/schema';
import { builderStorageKey } from './sitePublish';
import { accountDesignForPublish } from './siteDesignStore';
import type { PublishEnv, SiteOps } from './siteOpsApi';

const ENV_EVENT = 'arion-site-env';
const envKey = (siteId: string) => `arion.siteEnv.${siteId.toLowerCase()}`;

export function builderSiteKey(siteId: string, env: PublishEnv): string {
  return env === 'staging' ? `${siteId}~staging` : siteId;
}

export function readEnv(siteId: string | null | undefined): PublishEnv {
  if (!siteId) return 'production';
  try { return localStorage.getItem(envKey(siteId)) === 'staging' ? 'staging' : 'production'; } catch { return 'production'; }
}

export function writeEnv(siteId: string, env: PublishEnv) {
  try { localStorage.setItem(envKey(siteId), env); } catch { /* private window: the switch lasts this page only */ }
  window.dispatchEvent(new CustomEvent(ENV_EVENT, { detail: { siteId, env } }));
}

/** The environment for a site, shared by every component on the page. */
export function useSiteEnv(siteId: string | null | undefined): [PublishEnv, (env: PublishEnv) => void] {
  const [env, setEnvState] = useState<PublishEnv>(() => readEnv(siteId));
  useEffect(() => {
    setEnvState(readEnv(siteId));
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (siteId && d?.siteId?.toLowerCase() === siteId.toLowerCase()) setEnvState(d.env);
    };
    window.addEventListener(ENV_EVENT, on);
    return () => window.removeEventListener(ENV_EVENT, on);
  }, [siteId]);
  const setEnv = useCallback((next: PublishEnv) => { if (siteId) writeEnv(siteId, next); }, [siteId]);
  return [env, setEnv];
}

/* ── The draft and the record ──────────────────────────────────────────── */

const pulledKey = (business: string, siteId: string, env: PublishEnv) => `arion.designPulled.${business}:${builderSiteKey(siteId, env)}`;

async function sha(text: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function readDraft(business: string, siteId: string, env: PublishEnv): DesignSite | null {
  try {
    const raw = localStorage.getItem(builderStorageKey(business, builderSiteKey(siteId, env)));
    return raw ? normalizeSite(JSON.parse(raw)) : null;
  } catch { return null; }
}

/** Write the platform's copy into the builder's draft, and remember what we wrote. */
export async function writeDraft(business: string, siteId: string, env: PublishEnv, design: unknown) {
  const text = JSON.stringify(design);
  try {
    localStorage.setItem(builderStorageKey(business, builderSiteKey(siteId, env)), text);
    localStorage.setItem(pulledKey(business, siteId, env), await sha(text));
  } catch { /* storage full or private window */ }
}

/** Has the owner changed the draft since we last wrote it? (A draft we never wrote counts as changed.) */
export async function draftChanged(business: string, siteId: string, env: PublishEnv): Promise<boolean> {
  try {
    const raw = localStorage.getItem(builderStorageKey(business, builderSiteKey(siteId, env)));
    if (!raw) return false;
    const pulled = localStorage.getItem(pulledKey(business, siteId, env));
    return !pulled || pulled !== (await sha(raw));
  } catch { return false; }
}

/**
 * The design the platform holds for this environment (the account's copy; or
 * null when there is none), for Publish, Sync and Push. Refuses, with what to
 * do, while this browser holds changes the account does not have.
 */
export async function accountDesign(ops: Pick<SiteOps, 'getDesign'>, business: string, siteId: string, env: PublishEnv): Promise<DesignSite | null> {
  const store = (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })();
  return accountDesignForPublish(ops, store, { business, siteId, env });
}
