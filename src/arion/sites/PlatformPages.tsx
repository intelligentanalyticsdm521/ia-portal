/**
 * arion/sites/PlatformPages.tsx — Website > Pages for a website built in the
 * Design Builder (SCOPE_ARION_REDESIGN step 5, piece 6: "scores in the Pages
 * list ... the effects speed-cost warning"). The pages are the design's (the
 * builder's draft for this environment, else the one saved on the platform),
 * each compiled with the builder's own compiler to read:
 *
 *   SEO     our check (seoCheck.ts), 0-100 with what to fix
 *   Speed   the page's weight and its effects' cost (the builder's own
 *           effectCosts and weightReadout): an entrance effect on the first
 *           screen that holds the main content back, a layout shift risk
 *
 * Each row's Edit opens that page in Website Studio (6 Nov 2026 mockup
 * screen 1); the Header / footer column names what each page gets
 * (design/siteParts.ts, the more specific rule wins).
 */
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Card, Loading } from '../components/Ui';
import { normalizeSite, type DesignSite } from '../../design/schema';
import { useSiteOps, type PublishEnv } from './siteOpsApi';
import { readDraft } from './siteEnv';
import { useBuilderBusinessId } from './SitePublishBar';
import { GRADE_COLOR } from './seoCheck';
import { checkPages } from './pageChecks';

const SPEED_WORDS = { light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const;
const SPEED_COLOR = { light: '#15803D', medium: '#B45309', heavy: '#B91C1C' } as const;

export function PlatformPages({ siteId, env, domain, onEdit, reload = 0 }: { siteId: string; env: PublishEnv; domain: string | null; onEdit: (pageId: string) => void; reload?: number }) {
  const ops = useSiteOps();
  const business = useBuilderBusinessId();
  const [site, setSite] = useState<DesignSite | null | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setSite(undefined);
    // The account's copy (what Publish sends); a copy only in this browser when the account has none.
    ops.getDesign(siteId, env).then((d) => { if (live) setSite(d?.design ? normalizeSite(d.design) : readDraft(business, siteId, env)); }).catch(() => { if (live) setSite(readDraft(business, siteId, env)); });
    return () => { live = false; };
  }, [ops, business, siteId, env, reload]);

  const rows = useMemo(() => (site ? checkPages(site, domain ? `https://${domain}` : null) : []), [site, domain]);

  if (site === undefined) return <Loading message="Reading your pages…" />;
  if (!site || !site.pages.length) {
    return <Card title="Pages"><p style={{ fontSize: 14, margin: 0 }}>No pages yet. Press + New page to build your first page.</p></Card>;
  }
  return (
    <Card title="Pages" subtitle="Every page on your website. Edit one to open it in Website Studio. Each page is checked the way search engines and browsers will see it once it is published.">
      <div className="wpp-scroll">
      <table className="data-table" data-testid="platform-pages">
        <thead><tr><th>Page</th><th>Address</th><th>Header / footer</th><th title="Our SEO check, out of 100">SEO</th><th>Speed</th><th><span className="wpp-sr">What to fix</span></th><th><span className="wpp-sr">Edit</span></th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const todo = r.seo.checks.filter((c) => !c.ok);
            const isOpen = open === r.path;
            return (
              <Fragment key={r.path}>
                {/* The first page carries the Tour's mark for "Every page the AI built is listed here" (Your new website, step 1). */}
                <tr data-testid="platform-page-row" data-tour={r.path === rows[0].path ? 'pages-first-page' : undefined}>
                  <td><strong>{r.title}</strong></td>
                  <td><code>{r.path}</code></td>
                  <td data-testid="page-header-footer" style={{ fontSize: 13 }}>{r.headerFooter}</td>
                  <td><span data-testid="seo-badge" style={{ display: 'inline-block', minWidth: 34, textAlign: 'center', fontWeight: 700, fontSize: 12, color: '#fff', background: GRADE_COLOR[r.seo.grade], borderRadius: 999, padding: '2px 8px' }}>{r.seo.score}</span></td>
                  <td>
                    <span style={{ color: SPEED_COLOR[r.verdict], fontWeight: 600 }}>{SPEED_WORDS[r.verdict]}</span> <span style={{ fontSize: 12, opacity: 0.75 }}>({r.totalKb} KB)</span>
                    {r.lcpMs > 0 && <div data-testid="effects-warning" style={{ fontSize: 12, color: '#B45309' }}>Effects can hold the first screen back {r.lcpMs} ms</div>}
                    {r.shiftRisks > 0 && <div style={{ fontSize: 12, color: '#B45309' }}>{r.shiftRisks} thing{r.shiftRisks === 1 ? '' : 's'} can move after the page appears</div>}
                  </td>
                  <td>{(todo.length > 0 || r.advice.length > 0) && <button type="button" onClick={() => setOpen(isOpen ? null : r.path)} style={{ fontSize: 13, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer' }}>{isOpen ? 'Hide' : `What to fix (${todo.length + r.advice.length})`}</button>}</td>
                  <td><button type="button" data-testid="platform-page-edit" data-tour="pages-row-edit" onClick={() => onEdit(r.id)} style={{ fontSize: 13, padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', fontWeight: 600 }}>Edit</button></td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={7}>
                      <ul data-testid="page-fixes" style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'grid', gap: 4 }}>
                        {todo.map((c) => <li key={c.id}>{c.words}</li>)}
                        {r.advice.map((a) => <li key={a}>{a}</li>)}
                      </ul>
                      <p style={{ fontSize: 12, margin: '8px 0 0', opacity: 0.8 }}>Fix these in Website Studio (the page's settings hold its search title and description).</p>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      </div>
    </Card>
  );
}
