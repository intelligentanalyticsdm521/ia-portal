/**
 * Website Analytics > Site speed: how big the home page is, beside the speed results (Codex re-run, 7 Dec 2026:
 * "the app does not show home page size"). A website built in Website Studio shows the number its Pages list
 * shows (the page compiled with the builder's own compiler, in KB, before pictures; arion/sites/pageChecks.ts).
 * Any other website shows Google's total-size line from the latest speed test when it kept one, else says plainly
 * that this website's size is not measured.
 */
import { useEffect, useMemo, useState } from 'react';
import { normalizeSite, type DesignSite } from '../../../design/schema';
import { useSiteOps } from '../../sites/siteOpsApi';
import { readDraft } from '../../sites/siteEnv';
import { useBuilderBusinessId } from '../../sites/SitePublishBar';
import { checkPages } from '../../sites/pageChecks';

/** The home page's size line. PURE (exported for the tests). */
export function homePageSizeLine(design: DesignSite | null | undefined, domain: string | null, snapshot?: { mobile?: { opportunities?: Array<{ id?: string; display_value?: string | null }> } } | null): string {
  if (design && design.pages.length) {
    const rows = checkPages(design, domain ? `https://${domain}` : null);
    const home = rows.find((r) => r.path === '/' || r.path === '/index.html') ?? rows[0];
    if (home) return `${home.totalKb} KB (before pictures), the same size the Pages list shows`;
  }
  const bytes = snapshot?.mobile?.opportunities?.find((o) => o.id === 'total-byte-weight')?.display_value;
  if (bytes) return String(bytes).replace(/^Total size was\s*/i, '');
  return 'not measured yet: it shows here once this website is built in Website Studio';
}

export function HomePageSize({ siteId, domain, snapshot }: { siteId: string | null | undefined; domain: string | null; snapshot?: unknown }) {
  const ops = useSiteOps();
  const business = useBuilderBusinessId();
  const [design, setDesign] = useState<DesignSite | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setDesign(undefined);
    if (!siteId) { setDesign(null); return () => { live = false; }; }
    ops.getDesign(siteId, 'production')
      .then((d) => { if (live) setDesign(d?.design ? normalizeSite(d.design) : readDraft(business, siteId, 'production')); })
      .catch(() => { if (live) setDesign(readDraft(business, siteId, 'production')); });
    return () => { live = false; };
  }, [ops, business, siteId]);
  const line = useMemo(() => (design === undefined ? null : homePageSizeLine(design, domain, snapshot as never)), [design, domain, snapshot]);
  if (line == null) return null;
  return (
    <div data-testid="home-page-size" style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E5EEF2', fontSize: 13, color: '#0B1C24' }}>
      <strong>Home page size:</strong> {line}
      {line.startsWith('not measured yet') && <> <a href={`/app/services/arion_website_pages${siteId ? `?siteId=${encodeURIComponent(siteId)}` : ''}`} data-testid="home-page-size-build">Open Website → Pages</a> and build the home page there: this website has none built in Website Studio yet, and the last speed test did not record a size. The size then shows here. The speed results above are not affected.</>}
    </div>
  );
}
