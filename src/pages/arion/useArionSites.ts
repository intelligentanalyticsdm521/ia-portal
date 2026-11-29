import { useArionContext } from '../../arion/useArionContext';

/**
 * The ARION site list and the picked site for the older ARION pages (Dashboard, My Business,
 * Website Analytics, plugin setup). It is the same selection as every other ARION page
 * (useArionContext): the siteId in the address, kept per business in this browser so a menu
 * link without it opens the same site.
 *
 * DEFECT 11 Nov 2026: this hook kept the pick in the address only. Picking getida.ai on the
 * Dashboard and then clicking Website in the ARION menu (a link without ?siteId) reopened the
 * first site, because the Website pages read the kept pick, which the Dashboard never wrote.
 */
export function useArionSites() {
  const { sites, selectedSite, setSelectedSiteId, loading, sitesAnswered, error, refresh } = useArionContext();
  return { sites, selectedSite, selectedSiteId: selectedSite?.siteId || null, setSelectedSiteId, loading, sitesAnswered, error, refresh };
}
