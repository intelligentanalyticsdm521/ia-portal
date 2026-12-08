/**
 * auth/signIns.ts - several sign-ins (different emails) in one browser (approved mockup
 * MOCKUP_MULTI_SIGNIN_2026-12-08, Brandon 8 Dec 2026: "yeah the mockup is approved it's fine").
 *
 * MSAL keeps every sign-in it has seen in this browser (localStorage, decision 1A); one of them is
 * the ACTIVE one the Portal shows. This file remembers, per sign-in (MSAL homeAccountId), when it
 * was last used and the name of the business it last opened, so that:
 *   - the account menu lists the other sign-ins with their business names (screen 1),
 *   - signing out of one makes the most recently used of the others active,
 *   - at most 5 sign-ins are kept: the one unused the longest drops off (decision 2A).
 * The helpers are pure; the two storage helpers never throw (private mode, blocked storage).
 */

export const SIGNINS_KEY = 'iadm.signins.lastUsed.v1';
export const MAX_SIGNINS = 5;

export interface SignInUse { at: number; business?: string }
export type SignInUses = Record<string, SignInUse>;

/** The remembered uses, or {} when there are none or storage is blocked. */
export function readUses(store?: Pick<Storage, 'getItem'> | null): SignInUses {
  try {
    const s = store === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : store;
    if (!s) return {};
    const raw = s.getItem(SIGNINS_KEY);
    if (!raw) return {};
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const out: SignInUses = {};
    for (const [id, u] of Object.entries(v as Record<string, unknown>)) {
      const at = Number((u as SignInUse)?.at);
      if (!id || !Number.isFinite(at)) continue;
      const business = typeof (u as SignInUse)?.business === 'string' ? (u as SignInUse).business : undefined;
      out[id] = business ? { at, business } : { at };
    }
    return out;
  } catch {
    return {};
  }
}

/** Saves the uses; a blocked store is ignored. */
export function writeUses(uses: SignInUses, store?: Pick<Storage, 'setItem' | 'removeItem'> | null): void {
  try {
    const s = store === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : store;
    if (!s) return;
    if (Object.keys(uses).length === 0) s.removeItem(SIGNINS_KEY);
    else s.setItem(SIGNINS_KEY, JSON.stringify(uses));
  } catch { /* private mode or blocked storage */ }
}

/** This sign-in was used now (and opened this business, when given). Pure. */
export function markUsed(uses: SignInUses, id: string, now: number, business?: string | null): SignInUses {
  if (!id) return uses;
  const prev = uses[id];
  const name = String(business || '').trim() || prev?.business;
  return { ...uses, [id]: name ? { at: now, business: name } : { at: now } };
}

/** Only the business name changes (the last use stays). Pure. */
export function withBusiness(uses: SignInUses, id: string, business: string | null | undefined, now: number): SignInUses {
  const name = String(business || '').trim();
  if (!id || !name) return uses;
  const prev = uses[id];
  if (prev?.business === name) return uses;
  return { ...uses, [id]: { at: prev?.at ?? now, business: name } };
}

/** The sign-in is gone from this browser. Pure. */
export function forget(uses: SignInUses, id: string): SignInUses {
  if (!id || !(id in uses)) return uses;
  const next = { ...uses };
  delete next[id];
  return next;
}

/** The ids sorted most recently used first; a sign-in never used here counts as the oldest. Pure. */
export function byRecentUse(ids: string[], uses: SignInUses): string[] {
  return [...ids].sort((a, b) => (uses[b]?.at ?? 0) - (uses[a]?.at ?? 0));
}

/** The sign-in to make active when none is: the most recently used of these, else the first, else null. Pure. */
export function nextSignIn(ids: string[], uses: SignInUses, excludeId?: string | null): string | null {
  const left = ids.filter((id) => id && id !== excludeId);
  return byRecentUse(left, uses)[0] ?? null;
}

/**
 * The sign-ins to drop so at most `max` stay: the ones unused the longest. The active sign-in is
 * never dropped. Pure.
 */
export function signInsToDrop(ids: string[], uses: SignInUses, activeId: string | null | undefined, max: number = MAX_SIGNINS): string[] {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length <= max) return [];
  const others = byRecentUse(unique.filter((id) => id !== activeId), uses);
  const keepOthers = activeId && unique.includes(activeId) ? max - 1 : max;
  return others.slice(Math.max(0, keepOthers));
}

export interface OtherSignIn { id: string; email: string; business?: string }

/** The account menu's Switch sign-in rows: every sign-in but the active one, most recent first. Pure. */
export function otherSignIns(
  accounts: Array<{ id: string; email: string }>,
  activeId: string | null | undefined,
  uses: SignInUses,
): OtherSignIn[] {
  const others = accounts.filter((a) => a.id && a.id !== activeId);
  const order = byRecentUse(others.map((a) => a.id), uses);
  return order.map((id) => {
    const a = others.find((x) => x.id === id)!;
    const business = uses[id]?.business;
    return business ? { id, email: a.email, business } : { id, email: a.email };
  });
}

/**
 * The ACTIVE sign-in among the ones this browser knows: MSAL's active account when it is still in the cache,
 * else the first. Until 8 Dec 2026 every hook (useAccessToken, useActiveAccount) took accounts[0], so after a
 * switch the Portal still fetched as the first sign-in. Pure (the instance is only asked for its active account).
 */
export function pickActiveAccount<A extends { homeAccountId: string }>(
  instance: { getActiveAccount: () => A | null },
  accounts: A[],
): A | undefined {
  let active: A | null = null;
  try { active = instance.getActiveAccount(); } catch { active = null; }
  if (active) {
    const id = active.homeAccountId;
    const match = accounts.find((a) => a.homeAccountId === id);
    if (match) return match;
  }
  return accounts[0];
}
