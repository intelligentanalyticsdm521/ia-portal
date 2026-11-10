// src/config/brand.ts — THE PLATFORM BRAND, in one place (RB1, Brandon 10 Nov 2026).
//
// The software platform becomes its own brand, sold to agencies. "Intelligent
// Analytics" becomes only Brandon's consulting agency on it (agency #1). The
// platform's new name is not chosen yet, so every PLATFORM-brand string
// (product chrome, sign-in, system email wording, legal text, app names, the
// platform's own domains, logos) reads from here, and the switch is a settings
// change. Today's values are the defaults: with no VITE_BRAND_* setting,
// nothing on screen changes.
//
// NOT HERE: Intelligent Analytics THE AGENCY (consulting, Consultant Mode,
// "Book an Intelligent Analytics consultation", IA's own website sample).
// Those stay as IA and are listed in test/fixtures/brand-allowlist.json.
//
// SAME SHAPE IN EVERY REPO (LUMEN src/lib/brand.js, OLIVER/ARION/platform
// lib/brand.js, functions src/shared/brand.js). The settings are the same
// names with a VITE_ prefix here (Vite only exposes VITE_* to the browser).
// test/brand.test.mjs pins the field list and the defaults;
// test/brand-strings-guard.test.mjs fails on a new hard-coded platform-brand
// string outside this file.
//
// Pure module: safe to import under `node --test` (no import.meta.env there).

export const BRAND_DEFAULTS = Object.freeze({
  platformName: "Intelligent Analytics",
  platformShortName: "IA",
  legalEntityName: "Intelligent Analytics",
  supportEmail: "support@intelligentanalyticsdm.com",
  contactEmail: "info@intelligentanalyticsdm.com",
  senderName: "Intelligent Analytics",
  senderDomain: "ia-dm.com",
  noReplyAddress: "noreply@ia-dm.com",
  unsubscribeAddress: "unsubscribe@ia-dm.com",
  appDomain: "ia-dm.com",
  customerAppHost: "customer.ia-dm.com",
  crewAppHost: "crew.ia-dm.com",
  bookingHost: "book.ia-dm.com",
  portalUrl: "https://portal.intelligentanalyticsdm.com",
  marketingSiteUrl: "https://intelligentanalyticsdm.com",
  logoHorizontal: "/ia-lockup-horiz-blue.svg",
  logoHorizontalOnDark: "/ia-lockup-horiz-white.svg",
  logoLockup: "/ia-lockup.png",
  logoIcon: "/icon-ia.svg",
});

export type BrandField = keyof typeof BRAND_DEFAULTS;
export type Brand = Readonly<Record<BrandField, string>>;

/** field → setting name (read here as VITE_ + the name). */
export const BRAND_SETTINGS: Readonly<Record<BrandField, string>> = Object.freeze({
  platformName: "BRAND_PLATFORM_NAME",
  platformShortName: "BRAND_PLATFORM_SHORT_NAME",
  legalEntityName: "BRAND_LEGAL_ENTITY_NAME",
  supportEmail: "BRAND_SUPPORT_EMAIL",
  contactEmail: "BRAND_CONTACT_EMAIL",
  senderName: "BRAND_SENDER_NAME",
  senderDomain: "BRAND_SENDER_DOMAIN",
  noReplyAddress: "BRAND_NO_REPLY_ADDRESS",
  unsubscribeAddress: "BRAND_UNSUBSCRIBE_ADDRESS",
  appDomain: "BRAND_APP_DOMAIN",
  customerAppHost: "BRAND_CUSTOMER_APP_HOST",
  crewAppHost: "BRAND_CREW_APP_HOST",
  bookingHost: "BRAND_BOOKING_HOST",
  portalUrl: "BRAND_PORTAL_URL",
  marketingSiteUrl: "BRAND_MARKETING_SITE_URL",
  logoHorizontal: "BRAND_LOGO_HORIZONTAL",
  logoHorizontalOnDark: "BRAND_LOGO_HORIZONTAL_ON_DARK",
  logoLockup: "BRAND_LOGO_LOCKUP",
  logoIcon: "BRAND_LOGO_ICON",
});

/** Build the brand from a settings bag. `prefix` is "VITE_" in the browser. */
export function brandFrom(env: Record<string, unknown> = {}, prefix = ""): Brand {
  const out = {} as Record<BrandField, string>;
  for (const field of Object.keys(BRAND_DEFAULTS) as BrandField[]) {
    const v = env?.[prefix + BRAND_SETTINGS[field]];
    out[field] = typeof v === "string" && v.trim() ? v.trim() : BRAND_DEFAULTS[field];
  }
  return Object.freeze(out);
}

const viteEnv: Record<string, unknown> =
  ((import.meta as unknown as { env?: Record<string, unknown> }).env) ?? {};

export const BRAND: Brand = brandFrom(viteEnv, "VITE_");

/** A brand host or domain, escaped for use inside a RegExp. */
export function escapeRegExp(value: string): string {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
