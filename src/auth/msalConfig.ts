/**
 * Auth configuration exports.
 *
 * IMPORTANT: The actual MSAL Configuration object is built inside pca.ts —
 * that is the single source of truth. A duplicate Configuration export used
 * to live here and caused a dual-PCA-instance bug in production that threw
 * hash_empty_error intermittently. DO NOT reintroduce a Configuration export.
 * Only helpers and scope lists live here.
 */

import { ADDRESS_BRAND_KEY } from '../config/brand';
import { authSettingsFor } from './brandAuth';

// The API scopes for the sign-in app of this address (./brandAuth.ts): the
// shared VITE_AUTH_SCOPES, or VITE_AUTH_IDA_SCOPES on an IDA address when set.
// The ADDRESS's brand, never the switched app brand (same rule as pca.ts).
export const authScopes = authSettingsFor(
  ADDRESS_BRAND_KEY,
  import.meta.env as unknown as Record<string, unknown>,
).scopes;
