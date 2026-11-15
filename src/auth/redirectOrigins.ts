// src/auth/redirectOrigins.ts — the sign-in return address follows the web
// address the Portal is on (brand by host, Brandon 10 Nov 2026).
//
// One Portal build serves portal.intelligentanalyticsdm.com (the Intelligent
// Analytics white label) and app.getida.ai (IDA; portal.getida.ai is an alias). Sign-in must come back to
// the address the person started on, or an IDA user would land on the IA
// address after signing in. So the redirect and post-sign-out addresses use
// window.location.origin, but ONLY when that origin is on the allowlist
// (VITE_AUTH_REDIRECT_ORIGINS, a CSV); every other origin gets the configured
// VITE_AUTH_REDIRECT_URI / VITE_AUTH_POST_LOGOUT_REDIRECT_URI unchanged. The
// configured redirect's own origin is always allowed, so localhost keeps
// working with no new setting. Every allowlisted origin must ALSO be a
// redirect URI on the Entra app registration (origin + /auth/callback and
// origin + /), or Entra refuses the sign-in.
//
// Pure module (no import.meta.env): safe under `node --test`.

/** "https://Portal.GetIDA.ai/" -> "https://portal.getida.ai"; not an http(s) origin -> "". */
export function normalizeOrigin(value: unknown): string {
  const s = String(value ?? "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    return u.origin.toLowerCase();
  } catch {
    return "";
  }
}

/** The allowlist: the CSV's origins plus the configured redirect's own origin. */
export function allowedRedirectOrigins(csv: unknown, configuredRedirectUri?: unknown): string[] {
  const out = new Set<string>();
  for (const part of String(csv ?? "").split(",")) {
    const o = normalizeOrigin(part);
    if (o) out.add(o);
  }
  const own = normalizeOrigin(configuredRedirectUri);
  if (own) out.add(own);
  return [...out];
}

function pathOf(uri: unknown, fallback: string): string {
  try {
    const u = new URL(String(uri ?? ""));
    return `${u.pathname}${u.search}` || fallback;
  } catch {
    // A relative setting ("/") is a path already.
    const s = String(uri ?? "").trim();
    return s.startsWith("/") ? s : fallback;
  }
}

export interface AuthRedirects {
  redirectUri: string;
  postLogoutRedirectUri: string;
  /** true when the addresses follow the page's origin, false when they are the configured ones. */
  followsOrigin: boolean;
}

/**
 * The sign-in return and post-sign-out addresses for a page on `origin`.
 * An allowlisted origin keeps the configured paths (/auth/callback and /) on
 * its own origin; anything else gets the configured values as they are.
 */
export function resolveAuthRedirects(opts: {
  origin: unknown;
  configuredRedirectUri: string;
  configuredPostLogoutRedirectUri?: string;
  allowedOriginsCsv?: unknown;
}): AuthRedirects {
  const configuredPostLogout = opts.configuredPostLogoutRedirectUri || "/";
  const origin = normalizeOrigin(opts.origin);
  const allowed = allowedRedirectOrigins(opts.allowedOriginsCsv, opts.configuredRedirectUri);
  if (!origin || !allowed.includes(origin)) {
    return {
      redirectUri: opts.configuredRedirectUri,
      postLogoutRedirectUri: configuredPostLogout,
      followsOrigin: false,
    };
  }
  return {
    redirectUri: origin + pathOf(opts.configuredRedirectUri, "/auth/callback"),
    postLogoutRedirectUri: origin + pathOf(configuredPostLogout, "/"),
    followsOrigin: true,
  };
}
