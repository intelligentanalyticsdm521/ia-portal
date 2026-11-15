/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM_API_BASE_URL: string;
  readonly VITE_ARION_API_BASE_URL?: string;
  readonly VITE_AUTH_CLIENT_ID: string;
  readonly VITE_AUTH_AUTHORITY: string;
  readonly VITE_AUTH_KNOWN_AUTHORITIES?: string;
  readonly VITE_AUTH_REDIRECT_URI?: string;
  readonly VITE_AUTH_POST_LOGOUT_REDIRECT_URI?: string;
  /** CSV of origins sign-in may return to (brand by host); see src/auth/redirectOrigins.ts. */
  readonly VITE_AUTH_REDIRECT_ORIGINS?: string;
  /** Brand for a host not in BRAND_HOSTS: "ia" (default) or "ida". */
  readonly VITE_BRAND_DEFAULT?: string;
  /** Extra host=brand pairs, CSV (UAT, previews). */
  readonly VITE_BRAND_HOSTS?: string;
  readonly VITE_AUTH_SCOPES: string;
  /** IDA's own sign-in app on an IDA address (app.getida.ai); each falls back to the shared one. See src/auth/brandAuth.ts. */
  readonly VITE_AUTH_IDA_CLIENT_ID?: string;
  readonly VITE_AUTH_IDA_AUTHORITY?: string;
  readonly VITE_AUTH_IDA_KNOWN_AUTHORITIES?: string;
  readonly VITE_AUTH_IDA_SCOPES?: string;
  readonly VITE_DEFAULT_TENANT_ID?: string;
  readonly VITE_DEFAULT_PORTAL_CONTEXT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
