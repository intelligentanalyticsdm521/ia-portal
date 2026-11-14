// src/config/legalLinks.ts: where this brand's Terms and Privacy Policy live (LAUNCH_LIST_IDA_2026-11-13 item B).
//
// The terms are on each brand's marketing site, never inside the Portal: IDA's at getida.ai/terms/ and
// getida.ai/privacy/ (the getida.ai Website Studio site, arion-api scripts/dev/getida-site/legal.mjs),
// Intelligent Analytics' at intelligentanalyticsdm.com/terms-and-conditions/ and /privacy-policy/ (its
// WordPress pages today; the same addresses after the site migration). The brand is the one the
// address decides (src/config/brand.ts BRAND), so the sign-in and sign-up screens link the terms the
// person is signing up under.
import { BRAND, IA_BRAND, type Brand } from "./brand";

export type LegalLinks = { terms: string; privacy: string };

/** The Terms and Privacy addresses for a brand. Pure. */
export function legalLinksFor(brand: Pick<Brand, "marketingSiteUrl">): LegalLinks {
  const site = String(brand.marketingSiteUrl || IA_BRAND.marketingSiteUrl).replace(/\/+$/, "");
  if (site === IA_BRAND.marketingSiteUrl.replace(/\/+$/, "")) {
    return { terms: `${site}/terms-and-conditions/`, privacy: `${site}/privacy-policy/` };
  }
  return { terms: `${site}/terms/`, privacy: `${site}/privacy/` };
}

/** This address's brand's Terms and Privacy addresses. */
export const LEGAL_LINKS: LegalLinks = legalLinksFor(BRAND);
