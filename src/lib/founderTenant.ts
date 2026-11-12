// lib/founderTenant.ts — the ONE place in the Portal that knows the house
// agency's and the platform owner's ids.
//
// SEAMS AUDIT §4 / §0 item 9. The literal `8c9527b9-…` was pasted into runtime
// source in six repos. Its damage line is one sentence: **nobody can change
// the founder tenant, ever** — and migration 138's `tenant_kind` model exists
// precisely so a SECOND agency can run this platform.
//
// In the Portal it was in two files: `src/lib/currentPlan.ts` (which tenant
// gets founder plan defaults) and `src/lib/devAuth.ts` (which tenant the dev
// seam refuses). Both import from here now, and
// `test/founder-tenant-one-module.test.mjs` fails on any other hit in `src/`.
//
// ── WHY A BUILD-TIME ENV VAR AND NOT AN API READ ──────────────────────────
// The backends read their settings from App Service at runtime. A browser
// bundle has no runtime environment, so the equivalent is Vite's build-time
// `VITE_` namespace. Adding a NEW optional one changes nothing until somebody
// sets it; none of these is set anywhere today, so the defaults are what run.
//
// ── OWNER SPLIT (Brandon, 10 Nov 2026) ─────────────────────────────────────
// The one id meant two things; it is now two, and every caller names the one
// it means (test/owner-split-buckets.test.mjs lists each use):
//   house agency    Intelligent Analytics (8c9527b9-…): keeps its id, its
//                   clients, CRM and books; its plan page shows the top of
//                   every product and it is never charged (it stays exempt
//                   after it becomes an agency). VITE_HOUSE_AGENCY_TENANT_ID,
//                   old name VITE_FOUNDER_TENANT_ID.
//   platform owner  IDA (4715c5da-…), the platform: no customers, no users.
//                   VITE_PLATFORM_OWNER_TENANT_ID.
// Founder screens follow the PERSON's founder role (session/verify isFounder),
// never either id.

/** Intelligent Analytics, the house agency. */
export const HOUSE_AGENCY_TENANT_ID_DEFAULT = '8c9527b9-8999-4b31-a306-f3d4ccc39fbd';
/** IDA, the platform owner (oliver-api migration 281). */
export const PLATFORM_OWNER_TENANT_ID_DEFAULT = '4715c5da-1588-4a7a-8751-a55537951ab4';
/** devAuth / DevBusinessPicker: a real business (IA) is never a dev business. */
export const FOUNDER_TENANT_ID_DEFAULT = HOUSE_AGENCY_TENANT_ID_DEFAULT;

/** The house agency, lower-cased for comparison. */
export function houseAgencyTenantId(): string {
  const configured = String(
    import.meta.env.VITE_HOUSE_AGENCY_TENANT_ID || import.meta.env.VITE_FOUNDER_TENANT_ID || ''
  ).trim();
  return (configured || HOUSE_AGENCY_TENANT_ID_DEFAULT).toLowerCase();
}

/** Case-insensitive "is this Intelligent Analytics?". Empty and null are never. */
export function isHouseAgencyTenantId(tenantId: string | null | undefined): boolean {
  if (!tenantId) return false;
  return String(tenantId).trim().toLowerCase() === houseAgencyTenantId();
}

/** The platform owner (IDA), lower-cased. Never the house agency. */
export function platformOwnerTenantId(): string {
  const configured = String(import.meta.env.VITE_PLATFORM_OWNER_TENANT_ID || '').trim().toLowerCase();
  return configured && configured !== houseAgencyTenantId() ? configured : PLATFORM_OWNER_TENANT_ID_DEFAULT;
}

/**
 * OWNER SPLIT: the business a Portal API call is for, or a refusal.
 *
 * Every user's token carries the same `tid` (the sign-in directory, which is
 * Intelligent Analytics' id), so "fall back to the token's tid" put anyone
 * whose business was not known yet into IA. A call whose business cannot be
 * determined now throws instead of being sent. The words are the ones the
 * backends already answer with (business_not_resolved).
 */
export function requireResolvedBusiness(tenantId: string | null | undefined): string {
  const id = String(tenantId || '').trim();
  if (!id) {
    const err = new Error(
      "We couldn't tell which business you're working in. Reload the page, or sign out and sign in again."
    ) as Error & { code?: string };
    err.code = 'business_not_resolved';
    throw err;
  }
  return id;
}

// Under VITE_DEV_AUTH=1 the token is a placeholder with no tid, so the founder
// bypass found no business and every founder call was refused before it was sent
// (Consulting > Work showed "0 items" on the review host, 12 Nov 2026). On dev the
// dev business stands in; in a real build DEV_AUTH is the literal false, so the
// token's tid is the only answer, exactly as before.
/** The business a founder-endpoint call is sent for. PURE. */
export function founderBypassTenant(tokenTid: string, devAuth: boolean, active: string): string {
  return tokenTid || (devAuth ? active : "");
}
