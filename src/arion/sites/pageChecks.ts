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

export interface PageCheck { title: string; path: string; seo: SeoScore; verdict: 'light' | 'medium' | 'heavy'; totalKb: number; lcpMs: number; shiftRisks: number; advice: string[] }

/** Each page of a design, compiled and checked. Pure (exported for the tests). */
export function checkPages(siteRaw: DesignSite, origin?: string | null): PageCheck[] {
  const site = normalizeSite({ ...siteRaw, ...(origin ? { origin } : {}) });
  const out = compileSite(site, {});
  return out.pages.map((page, i) => {
    const doc = site.pages[i];
    const costs = effectCosts(doc, page, site);
    const w = weightReadout(page, costs);
    return {
      title: doc.title || page.path,
      path: page.path,
      seo: scoreSeo(factsFromHtml(page.html, page.path)),
      verdict: w.verdict,
      totalKb: w.totalKb,
      lcpMs: w.lcpMs,
      shiftRisks: w.shiftRisks,
      advice: costs.filter((c) => c.lcpMs > 0 || c.shift).map((c) => `${c.what}: ${c.advice}`),
    };
  });
}
