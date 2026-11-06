/**
 * arion/sites/pageChecks.ts — each page of a website built in the Design
 * Builder, compiled with the builder's own compiler and checked (piece 6):
 * our SEO score (seoCheck.ts) and the builder's own speed readout (its
 * effectCosts and weightReadout). Pure; Website > Pages shows it (PlatformPages.tsx).
 */
import { compileSite } from '../../design/compile';
import { effectCosts, weightReadout } from '../../design/effects';
import { normalizeSite, type DesignSite } from '../../design/schema';
import { factsFromHtml, scoreSeo, type SeoScore } from './seoCheck';
import { regionsFor, regionsLine } from '../../design/siteParts';

export interface PageCheck { id: string; title: string; path: string; headerFooter: string; seo: SeoScore; verdict: 'light' | 'medium' | 'heavy'; totalKb: number; lcpMs: number; shiftRisks: number; advice: string[] }

/** Each page of a design, compiled and checked. Pure (exported for the tests). */
export function checkPages(siteRaw: DesignSite, origin?: string | null): PageCheck[] {
  const site = normalizeSite({ ...siteRaw, ...(origin ? { origin } : {}) });
  const out = compileSite(site, {});
  return out.pages.map((page, i) => {
    const doc = site.pages[i];
    const costs = effectCosts(doc, page, site);
    const w = weightReadout(page, costs);
    return {
      id: doc.id,
      title: doc.title || page.path,
      path: page.path,
      // The header and footer this page gets (design/siteParts.ts: the more specific rule wins; its own choice first).
      headerFooter: regionsLine(regionsFor(site, doc)),
      seo: scoreSeo(factsFromHtml(page.html, page.path)),
      verdict: w.verdict,
      totalKb: w.totalKb,
      lcpMs: w.lcpMs,
      shiftRisks: w.shiftRisks,
      advice: costs.filter((c) => c.lcpMs > 0 || c.shift).map((c) => `${c.what}: ${c.advice}`),
    };
  });
}
