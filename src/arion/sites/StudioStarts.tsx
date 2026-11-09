/**
 * arion/sites/StudioStarts.tsx — the screens BEFORE Website Studio opens
 * (Brandon's approved mockup, 6 Nov 2026, "Website: new pages, and headers
 * and footers you build"):
 *
 *   NewPageFlow   Website > Pages > + New page: set up the page (name,
 *                 address, search words, share picture, parent page, its
 *                 header and footer), then Start your page (page templates
 *                 only), then the Studio opens on the new page.
 *
 * Plus the pieces every one of these flows shares: the website's design read
 * from the account (the copy the Studio would open), the business's own
 * templates from the account (LUMEN /api/v1/design-templates, kind
 * design-website), and a share picture from the Media Library.
 *
 * Each flow makes its change on the ACCOUNT's copy (siteDesignStore
 * changeSiteDesign: read, change, save from the copy it read) and then opens
 * the Studio by address on exactly what it made.
 */
import { useEffect, useMemo, useState } from 'react';
import type { DesignMediaApi } from '../../design/ui/DesignBuilder';
import { DesignMediaPicker } from '../../design/ui/DesignMediaPicker';
import { NewPageDialog } from '../../design/ui/NewPageDialog';
import { useBrandKit } from '../../brand/BrandKitProvider';
import { useAppState } from '../../app/AppState';
import { useLumenApi } from '../../hooks/useLumenApi';
import { listTemplates, type AccountTemplate } from '../../design/accountStore';
import { webStudioTemplates } from '../../design/studioTemplates';
import { createPage } from '../../design/newPage';
import { pagePathOf } from '../../design/compile';
import { siteMenuItems } from '../../design/siteParts';
import { blankSite } from '../../design/samples/blank';
import { businessNameOf } from '../../design/businessName';
import type { DesignSite, ImageValue } from '../../design/schema';
import { useSiteOps, type PublishEnv } from './siteOpsApi';
import { changeSiteDesign, openSiteDesign, type BrowserStore, type SiteRef } from './siteDesignStore';

const store = (): BrowserStore | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

/** The site reference every flow saves through. */
export function useSiteRef(siteId: string, env: PublishEnv): { ref: SiteRef; name: string } {
  const { active } = useAppState();
  const business = active?.tenant?.tenantId ?? 'business';
  const name = businessNameOf(active?.tenant, 'My website');
  return { ref: useMemo(() => ({ business, siteId, env }), [business, siteId, env]), name };
}

/** A website with no design yet: the business's header and footer, no pages (the first page made is the home page). */
export function startingSite(name: string): DesignSite {
  return { ...blankSite(name), pages: [] };
}

/** The website's design as the Studio would open it (the account's copy, or a pending browser copy), read once. */
export function useSiteDesign(siteId: string, env: PublishEnv, reload = 0): { site: DesignSite | null | undefined; error: string | null } {
  const ops = useSiteOps();
  const { ref, name } = useSiteRef(siteId, env);
  const [site, setSite] = useState<DesignSite | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setSite(undefined); setError(null);
    openSiteDesign(ops, store(), ref).then((r) => {
      if (!live) return;
      if (r.state === 'account' || r.state === 'pending') setSite(r.site ?? startingSite(name));
      else if (r.state === 'offline') { setSite(null); setError(`Your account did not answer (${r.reason}). Try again in a moment.`); }
      else { setSite(null); setError('This browser has changes to your website that are not on your account yet. Open any page with Edit: Website Studio asks which copy to keep. Then try again.'); }
    });
    return () => { live = false; };
  }, [ops, ref, name, reload]);
  return { site, error };
}

/** The business's own website templates on the account (every kind; the picker shows each under its own). */
export function useAccountWebTemplates(): AccountTemplate[] {
  const lumen = useLumenApi();
  const [rows, setRows] = useState<AccountTemplate[]>([]);
  useEffect(() => {
    if (!lumen.ready) return;
    let live = true;
    listTemplates(lumen, 'website').then((r) => { if (live) setRows(r); }, () => { /* the account did not answer: our templates still show */ });
    return () => { live = false; };
  }, [lumen]);
  return rows;
}

/** A share picture from the Media Library (the one picker every builder uses). */
export function useImagePicker(media: DesignMediaApi | null): { pickImage: (cur: ImageValue | null) => Promise<ImageValue | null>; picker: React.ReactNode } {
  const { kit } = useBrandKit();
  const [picking, setPicking] = useState<{ current: ImageValue | null; resolve: (v: ImageValue | null) => void } | null>(null);
  const pickImage = (current: ImageValue | null) => new Promise<ImageValue | null>((resolve) => setPicking({ current, resolve }));
  const picker = picking ? (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1500 }}>
      <DesignMediaPicker current={picking.current} logoUrl={kit.logo_url} site={media} onDesign={[]}
        onPick={(img) => { picking.resolve(img); setPicking(null); }}
        onClose={() => { picking.resolve(null); setPicking(null); }} />
    </div>
  ) : null;
  return { pickImage, picker };
}

export interface NewPageFlowProps {
  siteId: string;
  env: PublishEnv;
  domain?: string | null;
  media: DesignMediaApi | null;
  booking?: { label: string; href: string } | null;
  onCancel: () => void;
  /** The page is on the account: open the Studio on it. */
  onMade: (pageId: string) => void;
}

/** + New page: set up the page, choose a template, then the Studio opens on it. */
export function NewPageFlow(p: NewPageFlowProps) {
  const { kit } = useBrandKit();
  const ops = useSiteOps();
  const { ref, name } = useSiteRef(p.siteId, p.env);
  const { site, error: readError } = useSiteDesign(p.siteId, p.env);
  const rows = useAccountWebTemplates();
  const { pickImage, picker } = useImagePicker(p.media);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const templates = useMemo(() => (site ? webStudioTemplates('page', { name: site.name || name, menu: siteMenuItems(site, pagePathOf), booking: p.booking ?? null }, site, rows) : []), [site, name, rows, p.booking]);

  if (site === undefined) return <div role="status" data-testid="new-page-reading" style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(15,31,42,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>Reading your website…</div>;
  if (!site) {
    return (
      <div role="dialog" aria-modal="true" aria-label="New page" style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(15,31,42,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#fff', borderRadius: 10, padding: 20, maxWidth: 480 }}>
          <p style={{ marginTop: 0, fontSize: 14 }}>{readError}</p>
          <button type="button" onClick={p.onCancel} style={{ padding: '8px 14px', borderRadius: 6, border: '1px solid #CBD5E1', background: '#fff', cursor: 'pointer' }}>Back</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <NewPageDialog fixed site={site} kit={kit} domain={p.domain ?? undefined} templates={templates} pickImage={pickImage} busy={busy} error={error}
        onClose={p.onCancel}
        onCreate={(_r, asked) => {
          setBusy(true); setError(null);
          let madeId = '';
          // Made again on the account's copy as it is now (never over a change made meanwhile).
          changeSiteDesign(ops, store(), ref, (cur) => {
            const r = createPage(cur ?? startingSite(name), asked.fields, asked.from);
            madeId = r.site.pages[r.index].id;
            return r.site;
          }).then(() => { setBusy(false); p.onMade(madeId); }, (e) => { setBusy(false); setError(`The page was not made: ${(e as Error).message || 'try again'}.`); });
        }} />
      {picker}
    </>
  );
}
