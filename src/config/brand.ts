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
// 10 Nov 2026 (brand by host): the web address now picks the brand at runtime
// (see "THE WEB ADDRESS DECIDES THE BRAND" below). BRAND_DEFAULTS stays the
// Intelligent Analytics white label exactly; BRAND is the brand for the
// address the page is on, so every reader of BRAND follows the host.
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
  // The locked I6 IA logo (Brandon 13 Nov 2026), the small-size cut the new IA website uses
  // (rv-arion scripts/dev/ia-site/images.mjs; knowledge-base sales-and-marketing/ia-brand/logo-2026-11).
  // Brandon 15 Nov 2026: "my logo needs updated in the portal.intelligentanalyticsdm.com".
  //   logoHorizontal        the top bar (Core Blue): the white cut, "Analytics." and the dot in orange
  //   logoHorizontalOnDark  (named for IDA's pair) the light-page cut: Core Blue with the orange dot
  //   logoLockup            the light-page cut (the old node lockup is IDA's mark now)
  //   logoIcon              icon-ia.svg, the IA app icon (redrawn in place from ia-app-icon.svg)
  logoHorizontal: "/ia-logo-i6-horizontal-white.svg",
  logoHorizontalOnDark: "/ia-logo-i6-horizontal.svg",
  logoLockup: "/ia-logo-i6-horizontal.svg",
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

/**
 * Build the brand from a settings bag. `prefix` is "VITE_" in the browser.
 * `base` is the brand a missing or blank setting falls back to.
 */
export function brandFrom(
  env: Record<string, unknown> = {},
  prefix = "",
  base: Brand = BRAND_DEFAULTS,
): Brand {
  const out = {} as Record<BrandField, string>;
  for (const field of Object.keys(BRAND_DEFAULTS) as BrandField[]) {
    const v = env?.[prefix + BRAND_SETTINGS[field]];
    out[field] = typeof v === "string" && v.trim() ? v.trim() : base[field];
  }
  return Object.freeze(out);
}

// ── THE WEB ADDRESS DECIDES THE BRAND (Brandon 10 Nov 2026) ─────────────────
// "portal.getida.ai and portal.intelligentanalyticsdm.com are the same app;
// the address decides the brand." One Portal build serves two brands:
//   ia  = Intelligent Analytics' white label: exactly today's look and wording
//         (BRAND_DEFAULTS, byte for byte, and no theme change at all). Current
//         clients sign in at portal.intelligentanalyticsdm.com and see no change.
//   ida = the IDA platform brand (portal.getida.ai). Approved look:
//         knowledge-base/walks/MOCKUP_IDA_BRAND_2026-11-10.html.
// A host not listed takes VITE_BRAND_DEFAULT ("ia" when unset, so dev and any
// build without the setting are unchanged). Extra hosts (UAT, previews) come
// from VITE_BRAND_HOSTS, a CSV of host=key pairs. ida.localhost is listed so
// the IDA brand can be clicked locally the way a user reaches it: by address.
// 11 Nov 2026 (T18): VITE_BRAND_DEFAULT is also THE IDA BRAND SWITCH; with it
// ON the app is IDA on every address and only the sign-in page keeps the
// address's white label (see "THE IDA BRAND SWITCH" below).

export type BrandKey = "ia" | "ida";
export const BRAND_KEYS: readonly BrandKey[] = Object.freeze(["ia", "ida"] as BrandKey[]);

/** The white-label brand: today's values, never overridden by a setting. */
export const IA_BRAND: Brand = BRAND_DEFAULTS;

/**
 * The IDA platform brand. Fields marked TODO(Brandon) keep Intelligent
 * Analytics' WORKING value until he decides (no invented addresses, and mail
 * keeps going out through the sender that works today). Each can be set
 * without a code change through its VITE_BRAND_* setting, which fills the IDA
 * brand only (IDA_PENDING_FIELDS lists them).
 */
export const IDA_BRAND: Brand = Object.freeze({
  platformName: "IDA",
  platformShortName: "IDA",
  legalEntityName: BRAND_DEFAULTS.legalEntityName, // TODO(Brandon): IDA's legal entity name
  // IDA AI's own mailboxes (shared mailboxes in the IA Microsoft 365, made 11 Nov 2026; Brandon 16 Nov: "get some easy mailboxes set up for IDA").
  supportEmail: "support@getida.ai",
  contactEmail: "info@getida.ai",
  senderName: BRAND_DEFAULTS.senderName, // TODO(Brandon): IDA sender name (mail still sends as IA)
  senderDomain: BRAND_DEFAULTS.senderDomain, // TODO(Brandon): IDA sending domain
  noReplyAddress: BRAND_DEFAULTS.noReplyAddress, // TODO(Brandon)
  unsubscribeAddress: BRAND_DEFAULTS.unsubscribeAddress, // TODO(Brandon)
  appDomain: BRAND_DEFAULTS.appDomain, // TODO(Brandon): IDA app domain (booking, customer, crew apps)
  customerAppHost: BRAND_DEFAULTS.customerAppHost, // TODO(Brandon)
  crewAppHost: BRAND_DEFAULTS.crewAppHost, // TODO(Brandon)
  bookingHost: BRAND_DEFAULTS.bookingHost, // TODO(Brandon)
  // IDA's own address (Brandon 13 Nov 2026: "app.getida.ai is also acceptable and probably more
  // business friendly"; decided app.getida.ai). portal.getida.ai stays listed below as an IDA alias.
  portalUrl: "https://app.getida.ai",
  marketingSiteUrl: "https://getida.ai",
  logoHorizontal: "/ida-lockup-horiz-on-dark.svg",
  logoHorizontalOnDark: "/ida-lockup-horiz-on-light.svg",
  logoLockup: "/ida-lockup-horiz-on-light.svg",
  logoIcon: "/ida-icon.svg",
});

/** IDA fields still carrying Intelligent Analytics' value, waiting on Brandon. */
export const IDA_PENDING_FIELDS: readonly BrandField[] = Object.freeze(
  (Object.keys(IDA_BRAND) as BrandField[]).filter((f) => IDA_BRAND[f] === BRAND_DEFAULTS[f]),
);

// ── THE IDA BRAND SWITCH (Brandon, 11 Nov 2026; T18) ─────────────────────────
// "I'll still use my Intelligent Analytics white label agency for my portal
// but I won't white label the products and platforms. Only things that I'll
// white label will be the colors of the portal login."
//
// ONE setting, VITE_BRAND_DEFAULT, is the switch (.env.production; the go-live
// runbook RUNBOOK_GETIDA_GO_LIVE_2026-11-10 has the steps):
//   ia (or unset)  OFF, held: exactly the 10 Nov rule. Each address wears its
//                  own brand everywhere (IA address = IA, getida.ai = IDA); a
//                  host not listed is IA.
//   ida            ON: the APP is IDA on every address (products, platforms,
//                  IDA, the rail, the top bar, tab title and icon). The ONLY
//                  white-labeled piece is the SIGN-IN page: its colors, its
//                  name and its logo come from the address's white label
//                  (SIGN_IN_WHITE_LABELS below; IA on the IA address). A host
//                  not listed is IDA, sign-in included.
// Product colors (ARION, SPARK, OLIVER, STELLA, FORGE, ARGUS) are never
// remapped under either.
//
// The address's white label is data, not code: BRAND_HOSTS (or the
// VITE_BRAND_HOSTS setting) points a host at a key, and SIGN_IN_WHITE_LABELS
// holds that key's sign-in name, logo and colors. A future agency
// white-labels its own sign-in the same way: one record and one host line,
// nothing in the pages changes.

/** Host -> the address's white label key. Lower-case host names, no port. */
export const BRAND_HOSTS: Readonly<Record<string, string>> = Object.freeze({
  "portal.intelligentanalyticsdm.com": "ia",
  "app.getida.ai": "ida",
  "portal.getida.ai": "ida",
  "ida.localhost": "ida",
});

function asBrandKey(v: unknown): BrandKey | null {
  const k = typeof v === "string" ? v.trim().toLowerCase() : "";
  return (BRAND_KEYS as readonly string[]).includes(k) ? (k as BrandKey) : null;
}

/** A registered white label key (ia, ida, a future agency), or null. */
function asWhiteLabelKey(v: unknown): string | null {
  const k = typeof v === "string" ? v.trim().toLowerCase() : "";
  return k && Object.prototype.hasOwnProperty.call(SIGN_IN_WHITE_LABELS, k) ? k : null;
}

/** "Portal.GetIDA.ai:443." -> "portal.getida.ai" */
export function normalizeHost(host: unknown): string {
  return String(host ?? "")
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

/** "a.test=ida, b.test=ia" -> { "a.test": "ida", "b.test": "ia" } (pairs naming no white label dropped). */
export function parseBrandHosts(csv: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pair of String(csv ?? "").split(",")) {
    const [h, k] = pair.split("=");
    const host = normalizeHost(h);
    const key = asWhiteLabelKey(k);
    if (host && key) out[host] = key;
  }
  return out;
}

/** THE SWITCH: true when VITE_BRAND_DEFAULT is "ida" (the app is IDA on every address). */
export function idaSwitchOn(env: Record<string, unknown> = {}, prefix = ""): boolean {
  return asBrandKey(env?.[prefix + "BRAND_DEFAULT"]) === "ida";
}

/**
 * The address's white label (what its sign-in page wears). Listed hosts win
 * (VITE_BRAND_HOSTS adds to the list and can re-point a host); any other
 * host, localhost included, is "ida" with the switch ON and "ia" with it OFF.
 */
export function whiteLabelKeyForHost(host: unknown, env: Record<string, unknown> = {}, prefix = ""): string {
  const h = normalizeHost(host);
  const extra = parseBrandHosts(env?.[prefix + "BRAND_HOSTS"]);
  return extra[h] ?? asWhiteLabelKey(BRAND_HOSTS[h]) ?? (idaSwitchOn(env, prefix) ? "ida" : "ia");
}

/**
 * The address's own brand: what sign-up stamps on a new business
 * (core.tenants.signup_brand, which oliver-api checks against the address).
 * An agency white label that is not a platform brand counts as the brand the
 * switch gives the app.
 */
export function addressBrandKeyForHost(host: unknown, env: Record<string, unknown> = {}, prefix = ""): BrandKey {
  return asBrandKey(whiteLabelKeyForHost(host, env, prefix)) ?? (idaSwitchOn(env, prefix) ? "ida" : "ia");
}

/**
 * The APP's brand for a host (chrome, wording, logos, brandColor). Switch ON:
 * "ida" on every address. Switch OFF: the address's own brand, exactly the
 * 10 Nov rule (listed hosts as listed, everything else "ia").
 */
export function brandKeyForHost(host: unknown, env: Record<string, unknown> = {}, prefix = ""): BrandKey {
  return idaSwitchOn(env, prefix) ? "ida" : addressBrandKeyForHost(host, env, prefix);
}

/**
 * Intelligent Analytics' consulting booking page. IA consulting is IA's own service (not IDA's), so
 * the link names IA's page, but it sits on IDA's booking domain so the IDA address never shows an
 * intelligentanalyticsdm.com link (Brandon 16 Nov 2026).
 */
export const IA_CONSULTING_BOOKING_URL = "https://book.getida.ai/intelligent-analytics/";

/** True for a listed Portal address (the same app under either brand). */
export function isPortalHost(host: unknown): boolean {
  return Object.prototype.hasOwnProperty.call(BRAND_HOSTS, normalizeHost(host));
}

/** The brand for a key. IA is fixed; the BRAND_* settings fill IDA's fields. */
export function brandForKey(key: BrandKey, env: Record<string, unknown> = {}, prefix = ""): Brand {
  return key === "ida" ? brandFrom(env, prefix, IDA_BRAND) : IA_BRAND;
}

// ── THEME: tab title, tab icon, install manifest and colors per brand ───────
// The IA theme is what index.html and the stylesheet already are, so the IA
// brand changes nothing at runtime (applyBrandChrome returns early for it).
// The IDA theme follows the mockup: "Midnight replaces today's blue,
// Ultraviolet replaces today's orange", Aqua is the accent (focus, glow), the
// rail is Midnight, Ink #0B1020 replaces IA's ink. Product colors (ARION,
// SPARK, OLIVER, STELLA, FORGE, ARGUS) are never remapped.

export interface BrandTheme {
  documentTitle: string;
  appTitle: string;
  themeColor: string;
  /** index.html <link href> (tab icons, home-screen icon, manifest) -> this brand's file. */
  links: Readonly<Record<string, string>>;
  /** CSS variables set on <html> (space-separated RGB channels, as index.css declares them). */
  cssVars: Readonly<Record<string, string>>;
  /** IA color (upper-case #RRGGBB) -> this brand's color, for the stylesheet recolor. */
  colorMap: Readonly<Record<string, string>>;
  // The installed app (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, built 11 Nov 2026): the words and
  // icon of "Add ... to your home screen" on the phone's install card.
  /** What is installed, in a sentence: "Add the Portal to your home screen". */
  installName: string;
  /** The home-screen icon the install card shows (the manifest's 192 icon). */
  appIcon: string;
}

export const IA_THEME: BrandTheme = Object.freeze({
  documentTitle: "IADM Portal",
  appTitle: "IA Portal",
  themeColor: "#0F172A",
  links: Object.freeze({}),
  cssVars: Object.freeze({}),
  colorMap: Object.freeze({}),
  // Today's words and icon, unchanged (HomeScreenCard said "Add the Portal to your home screen").
  installName: "the Portal",
  appIcon: "/icon-192.png",
});

/** IDA palette (approved 10 Nov 2026). Hover and tint shades are derived from it. */
export const IDA_COLORS = Object.freeze({
  midnight: "#0F1630",
  ultraviolet: "#8B3DFF",
  aqua: "#22C3D6",
  ink: "#0B1020",
  slate: "#5A6478",
  mist: "#EEF1F8",
  /** Ultraviolet 12% darker: the pressed / hover shade of an Ultraviolet button. */
  ultravioletHover: "#7A36E0",
  /** Midnight at 80% on white: what IA's Core Blue 80 hover becomes. */
  midnight80: "#3F4559",
  /** The mockup's light border (secondary button): what IA's Core Blue Mid becomes. */
  line: "#D6DCEB",
});

export const IDA_THEME: BrandTheme = Object.freeze({
  documentTitle: "IDA AI",
  appTitle: "IDA AI",
  themeColor: IDA_COLORS.midnight,
  links: Object.freeze({
    // The approved IDA icon set (knowledge-base sales-and-marketing/IDA_brand/icons, 11 Nov 2026):
    // the HD art at 180 and up, the same art drawn for 16 and 32 in the favicons.
    "/favicon.svg": "/ida-favicon.svg",
    "/favicon.ico": "/ida-favicon.ico",
    "/favicon-32.png": "/ida-favicon-32.png",
    "/icon-192.png": "/ida-icon-192.png",
    "/apple-touch-icon.png": "/ida-apple-touch-icon.png",
    "/manifest.webmanifest": "/ida-manifest.webmanifest",
  }),
  cssVars: Object.freeze({
    "--iadm-orange": "139 61 255",
    "--iadm-dark-blue": "15 22 48",
    "--iadm-light-blue": "34 195 214",
    "--iadm-rail": "15 22 48",
    // The mockup's active rail item: Ultraviolet at 22%.
    "--iadm-rail-active": "139 61 255 / 0.22",
  }),
  colorMap: Object.freeze({
    // IA Action Orange and its hover shades -> Ultraviolet
    "#EF6C33": IDA_COLORS.ultraviolet,
    "#D75A25": IDA_COLORS.ultravioletHover,
    "#D85F2A": IDA_COLORS.ultravioletHover,
    "#D85A25": IDA_COLORS.ultravioletHover,
    "#D95E2B": IDA_COLORS.ultravioletHover,
    "#D95D27": IDA_COLORS.ultravioletHover,
    // IA Core Blue, its hover, 80% and Mid -> Midnight family
    "#0C4A60": IDA_COLORS.midnight,
    "#0A3D50": IDA_COLORS.ink,
    "#083747": IDA_COLORS.ink,
    "#3D6E80": IDA_COLORS.midnight80,
    "#A8CDD8": IDA_COLORS.line,
    // IA light blue (focus rings) -> Aqua; IA ink -> IDA ink
    "#ABDFF1": IDA_COLORS.aqua,
    "#0B1C24": IDA_COLORS.ink,
  }),
  // The phone app (MOCKUP_IDA_MOBILE_APP_2026-11-10): "Add IDA to your home screen", the HD icon.
  installName: "IDA",
  appIcon: "/ida-icon-192.png",
});

// ── THE SIGN-IN WHITE LABEL (Brandon, 11 Nov 2026; T18) ─────────────────────
// What the sign-in page wears on an address: the public welcome page
// (pages/LandingPage.tsx) and the sign-in prompt (app/AppGate.tsx). Those two
// screens read ONLY from here (SIGN_IN below), never a brand literal, and they
// paint with inline CSS variables, which the stylesheet recolor never touches,
// so with the switch ON the IA address signs in wearing IA while the app
// behind it is IDA. A white label is data: add a record here and point a host
// at it (BRAND_HOSTS, or VITE_BRAND_HOSTS="portal.agency.test=agency").
//   name, logo, logoSmall  optional: "" means the app brand's own (an agency
//                          without a logo signs in under the platform's).
//   colors                 the sign-in button and start-up spinner.
// "ida" is the platform's own sign-in (no white label): the app brand's name
// and logos with IDA's colors.

export interface SignInWhiteLabel {
  /** "Welcome to ..." and the logo's alt text; "" = the app brand's name. */
  name: string;
  /** The welcome page's lockup; "" = the app brand's (logoLockup). */
  logo: string;
  /** The sign-in prompt's small logo; "" = the app brand's (logoHorizontalOnDark). */
  logoSmall: string;
  colors: Readonly<{
    /** The sign-in button and the spinner's moving edge. */
    primary: string;
    /** The sign-in button under the pointer. */
    primaryHover: string;
  }>;
  /**
   * The page around the logo (Brandon 15 Nov 2026: the IDA sign-in "needs work. It's not branded to actual
   * IDA AI and doesn't use the HD logo"). "light" = white page (IA's, unchanged); "midnight" = IDA AI's
   * approved Midnight look (getida.ai v4 mockup, page 6: app.getida.ai "in the same Midnight look").
   */
  look: Readonly<{
    theme: "light" | "midnight";
    /** The line under "Welcome to ...". */
    tagline: string;
    /** Page background (a CSS background value), words, quieter words, links. */
    background: string;
    text: string;
    muted: string;
    link: string;
    /** The heading font (welcome heading and button) and the stylesheet that loads it. */
    headingFont: string;
    headingFontHref: string;
  }>;
  /**
   * How a person reaches this brand from the sign-in, error and start-up screens (Brandon 15 Nov 2026: the
   * IDA address must never show IA's email). Optional: an agency without one shows the app brand's.
   */
  contact?: SignInContact;
}

/** "If this continues, {lead} {link} or {link}." and the welcome page's "Need a new service? Contact us". */
export interface SignInContact {
  lead: string;
  links: readonly Readonly<{ label: string; href: string }>[];
  /** Where "Contact us" (Need a new service?) goes. */
  newService: string;
}

const IA_SIGN_IN_CONTACT: SignInContact = Object.freeze({
  lead: "contact",
  links: Object.freeze([Object.freeze({ label: IA_BRAND.contactEmail, href: `mailto:${IA_BRAND.contactEmail}` })]),
  newService: `mailto:${IA_BRAND.contactEmail}?subject=New%20service%20request`,
});

// IDA AI's own ways in (getida.ai: the Ask IDA bubble and the About page's Contact section). No IA address.
const IDA_SIGN_IN_CONTACT: SignInContact = Object.freeze({
  lead: "contact us through",
  links: Object.freeze([
    Object.freeze({ label: "Ask IDA", href: `${IDA_BRAND.marketingSiteUrl}/#ask-ida` }),
    Object.freeze({ label: "the Contact page", href: `${IDA_BRAND.marketingSiteUrl}/about/#contact` }),
  ]),
  newService: `${IDA_BRAND.marketingSiteUrl}/about/#contact`,
});

export const SIGN_IN_WHITE_LABELS: Readonly<Record<string, SignInWhiteLabel>> = Object.freeze({
  // Intelligent Analytics, the agency. The locked I6 logo (Brandon 13 Nov 2026, "Go with 6. Lock it in"),
  // the small-size cut the new IA website uses, vector, on the white sign-in page.
  // The IA look (brands approved 15 Nov 2026: quiet confidence, straight talk; "Core Blue and Ink, one orange
  // for the action, sand and white, Manrope"): the IA website's Ink words, its muted gray, Core Blue links,
  // Manrope headings. Tagline: the old "Smarter software that grows with you" sold IA as software (the
  // software is IDA AI now); the line is the approved brand's own words, "One team, start to finish."
  ia: Object.freeze({
    name: IA_BRAND.platformName,
    logo: "/ia-logo-i6-horizontal.svg",
    logoSmall: "/ia-logo-i6-horizontal.svg",
    colors: Object.freeze({ primary: "#EF6C33", primaryHover: "#D95D27" }),
    look: Object.freeze({
      theme: "light" as const, tagline: "One team, start to finish.", background: "#FFFFFF", text: "#0B1C24", muted: "#4F5D63", link: "#0C4A60",
      headingFont: "Manrope, Inter, system-ui, sans-serif",
      headingFontHref: "https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&display=swap",
    }),
    contact: IA_SIGN_IN_CONTACT,
  }),
  // The platform itself: no white label.
  // Brand name "IDA AI" (decided 10 Nov 2026) and the HD hologram logo (the primary logo for large uses,
  // sign-in included; the flat mark is only for 16-64 px). Exported from IDA_logo_HD_900_clear.webp.
  ida: Object.freeze({
    name: "IDA AI",
    logo: "/ida-logo-hd-400.webp",
    logoSmall: "/ida-logo-hd-400.webp",
    colors: Object.freeze({ primary: IDA_COLORS.ultraviolet, primaryHover: IDA_COLORS.ultravioletHover }),
    look: Object.freeze({
      theme: "midnight" as const, tagline: "Your business, run with AI. All in one place.", background: "radial-gradient(ellipse at 50% 30%, #1B1F5A 0%, #0F1630 55%, #0B1020 100%)", text: "#FFFFFF", muted: "#B4BDD8", link: "#C9A4FF",
      headingFont: "Sora, Inter, system-ui, sans-serif",
      headingFontHref: "https://fonts.googleapis.com/css2?family=Sora:wght@600;700&display=swap",
    }),
    contact: IDA_SIGN_IN_CONTACT,
  }),
});

/** The sign-in page as drawn: the white label's values, the app brand's where it has none. */
export interface SignInLook {
  whiteLabelKey: string;
  name: string;
  logo: string;
  logoSmall: string;
  primary: string;
  primaryHover: string;
  look: SignInWhiteLabel["look"];
  contact: SignInContact;
}

export function signInLookFor(whiteLabelKey: string, appBrand: Brand): SignInLook {
  const key = asWhiteLabelKey(whiteLabelKey) ?? "ida";
  const wl = SIGN_IN_WHITE_LABELS[key];
  return Object.freeze({
    whiteLabelKey: key,
    name: wl.name || appBrand.platformName,
    logo: wl.logo || appBrand.logoLockup,
    logoSmall: wl.logoSmall || appBrand.logoHorizontalOnDark,
    primary: wl.colors.primary,
    primaryHover: wl.colors.primaryHover,
    look: wl.look,
    // No contact of its own: the app brand's (IA's only when the app brand IS IA, never on IDA).
    contact: wl.contact ?? (appBrand === IA_BRAND ? IA_SIGN_IN_CONTACT : IDA_SIGN_IN_CONTACT),
  });
}

// ── WARNING: "needs attention", one amber on both brands ───────────────────
// Brandon, 10 Nov 2026 23:55Z (PLAN_IDA_WORK_2026-11-10 T4): "go with your
// recommendation ... keep it brand focused". IA's Action Orange used to double
// as the warning color (SEO warnings and health scores, Insights "Focus on" /
// "Major focus", notices); on the IDA address it turned Ultraviolet, the
// button color, so a warning looked like a button. Warnings now have their own
// amber, separate from either brand's colors and the SAME on both addresses:
// it is not in any colorMap, so brandColor() and the stylesheet recolor leave
// it exactly as written. Tuned to sit beside Midnight #0F1630, Ultraviolet
// #8B3DFF and Aqua #22C3D6 (a warm counterpoint to Ultraviolet), and chosen by
// contrast for each use (WCAG 2.1; test/brand-warning-color.test.mjs checks):
//   fill    #F2A93B  amber: a badge or bar with Ink / Midnight text ON it
//                    (Midnight on it 8.93:1, Ink 9.48:1) and amber on the dark
//                    rail (8.93:1 on Midnight). Never text on white (2.00:1).
//   mark    #C47A00  dots, bars, chart slices, borders and icons on white
//                    (3.43:1, the 3:1 non-text minimum)
//   text    #9A5B00  warning words and numbers on white (5.43:1, AA) and on
//                    the tint (4.97:1); white words on it (5.43:1)
//   strong  #7A4500  the strongest warning, "Major focus" (7.84:1 on white, AAA)
//   tint    #FEF4E2  a warning notice's background
// index.css carries the same values as --iadm-warning* and tailwind.config.js
// as iadm-warning*; IA's orange stays everywhere it is the brand (buttons,
// headers, accents, chart series).
export const WARNING_COLORS = Object.freeze({
  fill: "#F2A93B",
  mark: "#C47A00",
  text: "#9A5B00",
  strong: "#7A4500",
  tint: "#FEF4E2",
});

/** The CSS variables index.css declares for the warning colors (space-separated RGB channels). */
export const WARNING_CSS_VARS: Readonly<Record<string, string>> = Object.freeze({
  "--iadm-warning": "242 169 59",
  "--iadm-warning-mark": "196 122 0",
  "--iadm-warning-text": "154 91 0",
  "--iadm-warning-strong": "122 69 0",
  "--iadm-warning-tint": "254 244 226",
});

export function themeForKey(key: BrandKey): BrandTheme {
  return key === "ida" ? IDA_THEME : IA_THEME;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * A recolor function for one color map: it rewrites every mapped color inside
 * a CSS value, in the #RRGGBB / #RRGGBBAA, rgb(r g b / a) and rgba(r, g, b, a)
 * forms, keeping the alpha and the separators. Colors not in the map are left
 * exactly as they were.
 */
export function makeRecolor(colorMap: Readonly<Record<string, string>>): (value: string) => string {
  const byRgb = new Map<string, [number, number, number]>();
  const byHex = new Map<string, string>();
  for (const [from, to] of Object.entries(colorMap || {})) {
    const f = hexToRgb(from);
    const t = hexToRgb(to);
    if (!f || !t) continue;
    byRgb.set(f.join(","), t);
    byHex.set(from.replace("#", "").toUpperCase(), to.replace("#", "").toUpperCase());
  }
  if (!byHex.size) return (value) => value;
  return (value) => (value ? recolorWith(value, byHex, byRgb) : value);
}

/** One-off form of makeRecolor (tests and single values). */
export function recolorCssValue(value: string, colorMap: Readonly<Record<string, string>>): string {
  return makeRecolor(colorMap)(value);
}

function recolorWith(
  value: string,
  byHex: Map<string, string>,
  byRgb: Map<string, [number, number, number]>,
): string {
  let out = value.replace(/#([0-9a-f]{6})([0-9a-f]{2})?\b/gi, (whole, hex: string, alpha: string | undefined) => {
    const to = byHex.get(hex.toUpperCase());
    return to ? `#${to}${alpha ?? ""}` : whole;
  });
  out = out.replace(
    /(rgba?\(\s*)(\d{1,3})(\s*,\s*|\s+)(\d{1,3})(\s*,\s*|\s+)(\d{1,3})/gi,
    (whole, open: string, r: string, s1: string, g: string, s2: string, b: string) => {
      const to = byRgb.get(`${Number(r)},${Number(g)},${Number(b)}`);
      return to ? `${open}${to[0]}${s1}${to[1]}${s2}${to[2]}` : whole;
    },
  );
  return out;
}

const viteEnv: Record<string, unknown> =
  ((import.meta as unknown as { env?: Record<string, unknown> }).env) ?? {};

const currentHost: string =
  typeof window !== "undefined" && window.location ? window.location.hostname : "";

/** THE IDA BRAND SWITCH as this build has it (VITE_BRAND_DEFAULT=ida). */
export const IDA_SWITCH_ON: boolean = idaSwitchOn(viteEnv, "VITE_");

/** The white label of the address this page is on: what its sign-in page wears. */
export const WHITE_LABEL_KEY: string = whiteLabelKeyForHost(currentHost, viteEnv, "VITE_");

/** The address's own brand: what sign-up stamps on a new business (signup_brand). */
export const ADDRESS_BRAND_KEY: BrandKey = addressBrandKeyForHost(currentHost, viteEnv, "VITE_");

/** The APP's brand on this page (decided once, at load): IDA everywhere with the switch ON. */
export const BRAND_KEY: BrandKey = brandKeyForHost(currentHost, viteEnv, "VITE_");

export const BRAND: Brand = brandForKey(BRAND_KEY, viteEnv, "VITE_");

/** The ADDRESS's own brand (not the switched app brand): what the sign-in app and the Terms follow. */
export const ADDRESS_BRAND: Brand = brandForKey(ADDRESS_BRAND_KEY, viteEnv, "VITE_");

export const BRAND_THEME: BrandTheme = themeForKey(BRAND_KEY);

/** The sign-in page on this address: its white label's colors, name and logo. */
export const SIGN_IN: SignInLook = signInLookFor(WHITE_LABEL_KEY, BRAND);

/**
 * A PLATFORM-CHROME color written in page code (inline styles, chart series,
 * SVG fills, <style> text) for the brand of this page's address (brand by
 * host, part 2, 10 Nov 2026). The stylesheet recolor (lib/brandChrome.ts)
 * cannot reach these, so page code wraps them: brandColor("#EF6C33").
 *   ia  = the value exactly as written: the IA theme's colorMap is empty, so
 *         this is the identity function and IA pages are byte for byte today's.
 *   ida = IA's colors replaced through IDA_THEME.colorMap, the same table the
 *         stylesheet recolor uses (any form: #RRGGBB, #RRGGBBAA, rgb(), rgba(),
 *         inside a longer value such as "1px solid #0C4A60").
 * Product colors are not in the map and pass through. NOT for a business's own
 * content (its brand kit, website, email or document designs): those keep the
 * colors the business has. test/brand-colors-guard.test.mjs fails on a new
 * hard-coded IA platform color outside this file and its allowlist.
 */
export const brandColor: (value: string) => string = makeRecolor(BRAND_THEME.colorMap);

/** brandColor for a given brand (tests, and the IA-unchanged proof). */
export function brandColorFor(key: BrandKey): (value: string) => string {
  return makeRecolor(themeForKey(key).colorMap);
}

/** A brand host or domain, escaped for use inside a RegExp. */
export function escapeRegExp(value: string): string {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
