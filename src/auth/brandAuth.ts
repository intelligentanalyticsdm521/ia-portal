// src/auth/brandAuth.ts - which sign-in app the Portal uses on each address
// (IDA's own sign-in, Brandon 13 Nov 2026: "go ahead and get an agent started
// on that so the sign in works properly"; IDA's address is app.getida.ai).
//
// One Portal build serves portal.intelligentanalyticsdm.com (the Intelligent
// Analytics white label) and app.getida.ai (IDA). The address already picks
// the brand (src/config/brand.ts BRAND_KEY) and the sign-in return address
// (./redirectOrigins.ts). This picks the SIGN-IN APP: on an IDA address the
// VITE_AUTH_IDA_* settings, when set, replace the shared VITE_AUTH_* ones, so
// the IDA address can sign in through its own Entra app registration (and so
// show IDA's branding theme on the Microsoft sign-in page) while the IA
// address keeps exactly today's app.
//
//   VITE_AUTH_IDA_CLIENT_ID          the IDA Portal app registration's client id
//   VITE_AUTH_IDA_AUTHORITY          only if IDA signs in through another directory
//   VITE_AUTH_IDA_KNOWN_AUTHORITIES  (same)
//   VITE_AUTH_IDA_SCOPES             (same: another directory has its own API scope)
//
// Every IDA setting is optional and falls back to the shared one, field by
// field: with none set (today, the dark ship) both addresses sign in through
// the one existing app, exactly as before. The IA brand NEVER reads an IDA
// setting. The choice between "one directory, an IDA app with its own
// branding theme" and "a separate IDA directory" is Brandon's
// (knowledge-base projects/RUNBOOK_IDA_APP_DOMAIN_2026-11-13.md); both are
// settings here, neither is a code change.
//
// Pure module (no import.meta.env): safe under `node --test`.

import { addressBrandKeyForHost } from "../config/brand";

export type AuthBrandKey = "ia" | "ida";

export interface BrandAuthSettings {
  clientId: string;
  authority: string;
  knownAuthorities: string[];
  scopes: string[];
  /** true when at least one VITE_AUTH_IDA_* setting is in use on this address. */
  usesIdaApp: boolean;
}

/** shared setting -> its IDA override (both read with the VITE_ prefix). */
export const IDA_AUTH_SETTINGS = Object.freeze({
  clientId: ["VITE_AUTH_CLIENT_ID", "VITE_AUTH_IDA_CLIENT_ID"],
  authority: ["VITE_AUTH_AUTHORITY", "VITE_AUTH_IDA_AUTHORITY"],
  knownAuthorities: ["VITE_AUTH_KNOWN_AUTHORITIES", "VITE_AUTH_IDA_KNOWN_AUTHORITIES"],
  scopes: ["VITE_AUTH_SCOPES", "VITE_AUTH_IDA_SCOPES"],
} as const);

function text(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export function parseCsv(value: unknown): string[] {
  return text(value)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * The sign-in settings for the brand of this address. `env` is the Vite env
 * bag (import.meta.env). A blank IDA setting counts as unset.
 */
/**
 * The sign-in settings for a host: the ADDRESS's own brand decides (never the
 * app brand the IDA switch sets). Pure; `env` is the Vite env bag.
 */
export function authSettingsForHost(host: unknown, env: Record<string, unknown> = {}): BrandAuthSettings {
  return authSettingsFor(addressBrandKeyForHost(host, env, "VITE_"), env);
}

export function authSettingsFor(key: AuthBrandKey, env: Record<string, unknown> = {}): BrandAuthSettings {
  let usesIdaApp = false;
  const pick = ([shared, ida]: readonly [string, string]): string => {
    if (key === "ida") {
      const v = text(env?.[ida]);
      if (v) {
        usesIdaApp = true;
        return v;
      }
    }
    return text(env?.[shared]);
  };
  const clientId = pick(IDA_AUTH_SETTINGS.clientId);
  const authority = pick(IDA_AUTH_SETTINGS.authority).replace(/\/+$/, "");
  const knownAuthorities = parseCsv(pick(IDA_AUTH_SETTINGS.knownAuthorities));
  const scopes = parseCsv(pick(IDA_AUTH_SETTINGS.scopes));
  return { clientId, authority, knownAuthorities, scopes, usesIdaApp };
}
