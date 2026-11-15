// src/config/legalLinks.ts: where this brand's Terms and Privacy Policy live (LAUNCH_LIST_IDA_2026-11-13 item B).
//
// The terms are on each brand's marketing site, never inside the Portal: IDA's at getida.ai/terms/ and
// getida.ai/privacy/ (the getida.ai Website Studio site, arion-api scripts/dev/getida-site/legal.mjs),
// Intelligent Analytics' at intelligentanalyticsdm.com/terms-and-conditions/ and /privacy-policy/ (its
// WordPress pages today; the same addresses after the site migration). The brand is the ADDRESS's
// own brand (src/config/brand.ts ADDRESS_BRAND, the one sign-up stamps as signup_brand), never the
// app brand the IDA switch sets, so portal.intelligentanalyticsdm.com links IA's terms even with
// VITE_BRAND_DEFAULT=ida (Brandon 14 Nov 2026: IA's clients are IA clients), and the sign-in and
// sign-up screens link the terms the person is signing up under.
import { ADDRESS_BRAND, IA_BRAND, addressBrandKeyForHost, brandForKey, type Brand } from "./brand";

export type LegalLinks = { terms: string; privacy: string };

/** The Terms and Privacy addresses for a brand. Pure. */
export function legalLinksFor(brand: Pick<Brand, "marketingSiteUrl">): LegalLinks {
  const site = String(brand.marketingSiteUrl || IA_BRAND.marketingSiteUrl).replace(/\/+$/, "");
  if (site === IA_BRAND.marketingSiteUrl.replace(/\/+$/, "")) {
    return { terms: `${site}/terms-and-conditions/`, privacy: `${site}/privacy-policy/` };
  }
  return { terms: `${site}/terms/`, privacy: `${site}/privacy/` };
}

/** The Terms and Privacy for a host (the address's own brand; `env` is the Vite env bag). Pure. */
export function legalLinksForHost(host: unknown, env: Record<string, unknown> = {}): LegalLinks {
  return legalLinksFor(brandForKey(addressBrandKeyForHost(host, env, "VITE_"), env, "VITE_"));
}

/** This address's brand's Terms and Privacy addresses. */
export const LEGAL_LINKS: LegalLinks = legalLinksFor(ADDRESS_BRAND);
