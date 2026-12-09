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
 *
 * PAGES DRAFT + PUBLISH (approved 9 Dec 2026, decision M4; mockup
 * MOCKUP_PAGE_DRAFT_PUBLISH_2026-12-08 screen 1). Each page has a status (Live,
 * Draft, Unpublished changes; arion/sites/pagePublish.ts) and a Last change, and
 * EXACTLY TWO actions, the same size, in one column down the list at every width
 * (Brandon: "It should always just have edit | view/publish and the buttons
 * should be properly spaced"): Edit, and View (a live page) or Publish (a draft
 * or unpublished changes). The old "Publish now" bar for the whole website is
 * gone; What to fix moved into the SEO cell so the actions stay two.
 */
import { Fragment, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Card, Loading } from '../components/Ui';
import { normalizeSite, type DesignSite } from '../../design/schema';
import { useSiteOps, type PublishEnv } from './siteOpsApi';
import { readDraft } from './siteEnv';
import { useBuilderBusinessId } from './SitePublishBar';
import { GRADE_COLOR } from './seoCheck';
import { checkPages } from './pageChecks';
import { DataTable, type Column } from '../../components/oliver/ui/DataTable';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { isNoHostWords, lastChangeWords, noHostYet, pageStates, rowActionsFor, STATE_WORDS, type LiveDesign, type PageRow, type StudioNote } from './pagePublish';
import { readLive, useLivePublisher } from './useLivePublisher';
import { ConsultingUpsell } from '../components/Ui';

/** One size for both actions, so they line up in a column down the list (measured in the browser, 9 Dec 2026). */
export const ACTION_WIDTH = 84;
export const ACTION_HEIGHT = 36;
export const ACTION_GAP = 8;
const actionStyle = (primary: boolean): CSSProperties => ({
  boxSizing: 'border-box', width: '100%', height: ACTION_HEIGHT, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 13, fontWeight: 600, borderRadius: 6, cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap', padding: 0,
  border: primary ? '1px solid #0F6CBD' : '1px solid var(--border, #CBD5E1)',
  background: primary ? '#0F6CBD' : 'var(--surface, #fff)', color: primary ? '#fff' : 'inherit',
});
const PILL = { live: { bg: '#E5F5EC', fg: '#0E7A4F' }, draft: { bg: '#FEF3E2', fg: '#B45309' }, changes: { bg: '#FEF3E2', fg: '#B45309' } } as const;

const SPEED_WORDS = { light: 'Light', medium: 'Medium', heavy: 'Heavy' } as const;
const SPEED_COLOR = { light: '#15803D', medium: '#B45309', heavy: '#B91C1C' } as const;

export function PlatformPages({ siteId, env, domain, onEdit, reload = 0 }: { siteId: string; env: PublishEnv; domain: string | null; onEdit: (pageId: string) => void; reload?: number }) {
  const ops = useSiteOps();
  const business = useBuilderBusinessId();
  const publisher = useLivePublisher();
  const [site, setSite] = useState<DesignSite | null | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);
  // What is live (production): the statuses. Null while unknown (or on staging, which publishes from Website > Staging).
  const [live, setLive] = useState<LiveDesign | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<string | null>(null);
  // Whether the website has a host to publish to (Codex 9 Dec 2026: the owner found out by pressing Publish). Null while unknown.
  const [noHost, setNoHost] = useState(false);
  const [publishing, setPublishing] = useState<string | null>(null);
  const [said, setSaid] = useState<(StudioNote & { error?: boolean }) | null>(null);
  const [liveAt, setLiveAt] = useState(0);
  const refreshLive = useCallback(() => setLiveAt((n) => n + 1), []);

  useEffect(() => {
    let on = true;
    setLive(null); setLiveError(null);
    if (env !== 'production') return () => { on = false; };
    readLive(ops, siteId).then((l) => { if (on) setLive(l); }, (e) => { if (on) setLiveError((e as Error).message); });
    return () => { on = false; };
  }, [ops, siteId, env, reload, liveAt]);
  // The address a page is seen at (the host's address for this environment, else the website's domain).
  useEffect(() => {
    let on = true;
    ops.publishing(siteId).then((st) => { if (on) setNoHost(noHostYet(st, env)); if (on) setOrigin(st.targets.find((t) => t.env === env)?.publicUrl?.replace(/\/+$/, '') || (env === 'production' && domain ? `https://${domain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : null)); },
      () => { if (on) setOrigin(env === 'production' && domain ? `https://${domain.replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : null); });
    return () => { on = false; };
  }, [ops, siteId, env, domain]);

  useEffect(() => {
    let live = true;
    setSite(undefined);
    // The account's copy (what Publish sends); a copy only in this browser when the account has none.
    ops.getDesign(siteId, env).then((d) => { if (live) setSite(d?.design ? normalizeSite(d.design) : readDraft(business, siteId, env)); }).catch(() => { if (live) setSite(readDraft(business, siteId, env)); });
    return () => { live = false; };
  }, [ops, business, siteId, env, reload]);

  const rows = useMemo(() => (site ? checkPages(site, domain ? `https://${domain}` : null) : []), [site, domain]);
  // Each page's status, by its id (the checks' rows carry the page id).
  const states = useMemo(() => new Map<string, PageRow>(site && live ? pageStates(site, live).map((r) => [r.id, r]) : []), [site, live]);

  const publishPage = async (id: string, title: string) => {
    setPublishing(id); setSaid(null);
    try {
      const note = await publisher.publish(siteId, { kind: 'page', pageId: id }, `Publish ${title}`);
      setSaid(note);
      refreshLive();
    } catch (e) {
      setSaid({ text: (e as Error).message || 'That did not publish. Try again.', error: true });
    } finally { setPublishing(null); }
  };
  // D-PBP-S5-PAGES-PHONE (29 Nov 2026): at 390 the seven columns ran to 483 px and What to fix and Edit were cut
  // off. A phone gets the base structure's DataTable cards (one card per page, every control on it); a tablet
  // or a computer keeps this table exactly as it was.
  const { isPhone } = useBreakpoint();

  if (site === undefined) return <Loading message="Reading your pages…" />;
  if (!site || !site.pages.length) {
    return <Card title="Pages"><p style={{ fontSize: 14, margin: 0 }}>No pages yet. Press + New page to build your first page.</p></Card>;
  }
  type Row = (typeof rows)[number];
  const fixesOf = (r: Row) => [...r.seo.checks.filter((c) => !c.ok).map((c) => ({ id: c.id, words: c.words })), ...r.advice.map((a) => ({ id: a, words: a }))];
  const seoBadge = (r: Row) => <span data-testid="seo-badge" style={{ display: 'inline-block', minWidth: 34, textAlign: 'center', fontWeight: 700, fontSize: 12, color: '#fff', background: GRADE_COLOR[r.seo.grade], borderRadius: 999, padding: '2px 8px' }}>{r.seo.score}</span>;
  const speedCell = (r: Row) => (
    <>
      <span style={{ whiteSpace: 'nowrap' }}><span style={{ color: SPEED_COLOR[r.verdict], fontWeight: 600 }}>{SPEED_WORDS[r.verdict]}</span> <span style={{ fontSize: 12, opacity: 0.75 }}>({r.totalKb} KB)</span></span>
      {r.lcpMs > 0 && <div data-testid="effects-warning" style={{ fontSize: 12, color: '#B45309' }}>Effects can hold the first screen back {r.lcpMs} ms</div>}
      {r.shiftRisks > 0 && <div style={{ fontSize: 12, color: '#B45309' }}>{r.shiftRisks} thing{r.shiftRisks === 1 ? '' : 's'} can move after the page appears</div>}
    </>
  );
  const fixButton = (r: Row) => {
    const n = fixesOf(r).length;
    if (!n) return null;
    const isOpen = open === r.path;
    // A link in the SEO cell (9 Dec 2026), so a row's actions stay exactly Edit and View or Publish.
    return <button type="button" data-testid="page-fix-toggle" aria-expanded={isOpen} onClick={(e) => { e.stopPropagation(); setOpen(isOpen ? null : r.path); }} style={{ fontSize: 12, padding: 0, border: 0, background: 'none', color: '#0F6CBD', textDecoration: 'underline', cursor: 'pointer', marginTop: 4, textAlign: 'left' }}>{isOpen ? 'Hide' : `What to fix (${n})`}</button>;
  };
  const fixList = (r: Row) => (
    <>
      <ul data-testid="page-fixes" style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'grid', gap: 4 }}>
        {fixesOf(r).map((f) => <li key={f.id}>{f.words}</li>)}
      </ul>
      <p style={{ fontSize: 12, margin: '8px 0 0', opacity: 0.8 }}>Fix these in Website Studio (the page's settings hold its search title and description).</p>
    </>
  );
  const first = rows[0]?.path;
  const stateOf = (r: Row): PageRow | null => states.get(r.id) ?? null;
  const firstPublish = env === 'production' ? rows.find((x) => { const st = states.get(x.id); return !!st && st.state !== 'live'; })?.path : undefined;
  const statusCell = (r: Row) => {
    const st = stateOf(r);
    if (env !== 'production') return <span style={{ fontSize: 13, opacity: 0.8 }}>Staging</span>;
    if (!st) return <span style={{ fontSize: 13, opacity: 0.7 }}>{liveError ? 'Not known' : '…'}</span>;
    const pill = (k: 'live' | 'draft' | 'changes', words: string) => <span key={k} data-testid="page-status" data-state={k} style={{ display: 'inline-block', borderRadius: 999, padding: '2px 9px', fontSize: 12, fontWeight: 600, background: PILL[k].bg, color: PILL[k].fg, whiteSpace: 'nowrap' }}>{words}</span>;
    return st.state === 'changes'
      ? <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>{pill('live', STATE_WORDS.live)}{pill('changes', STATE_WORDS.changes)}</span>
      : pill(st.state, STATE_WORDS[st.state]);
  };
  const lastChangeCell = (r: Row) => {
    const st = stateOf(r);
    return <span data-testid="page-last-change" style={{ fontSize: 12, opacity: 0.8 }}>{st ? lastChangeWords(st) : '-'}</span>;
  };
  // EXACTLY two actions, one size, in a column (Brandon 9 Dec 2026: "edit | view/publish ... properly spaced").
  const actions = (r: Row) => {
    const st = stateOf(r);
    const second = env !== 'production' ? 'view' : st ? rowActionsFor(st.state)[1] : 'view';
    const href = origin ? `${origin}${r.path}` : null;
    return (
      <div data-testid="page-actions" style={{ display: 'grid', gridTemplateColumns: `repeat(2, ${isPhone ? '1fr' : `${ACTION_WIDTH}px`})`, gap: ACTION_GAP, justifyContent: isPhone ? 'stretch' : 'end' }}>
        <button type="button" data-testid="platform-page-edit" data-tour={r.path === first ? 'pages-row-edit' : undefined} onClick={(e) => { e.stopPropagation(); onEdit(r.id); }} style={actionStyle(false)}>Edit</button>
        {second === 'publish'
          ? <button type="button" data-testid="platform-page-publish" data-tour={r.path === firstPublish ? 'pages-row-publish' : undefined} disabled={!!publishing || noHost} title={noHost ? 'This website has no host yet. See the note above the list.' : undefined} onClick={(e) => { e.stopPropagation(); void publishPage(r.id, r.title); }} style={{ ...actionStyle(true), cursor: publishing ? 'wait' : noHost ? 'not-allowed' : 'pointer', opacity: (publishing && publishing !== r.id) || noHost ? 0.6 : 1 }}>{publishing === r.id ? 'Publishing…' : 'Publish'}</button>
          : href && st?.state !== 'draft'
            ? <a data-testid="platform-page-view" data-tour={r.path === first ? 'pages-row-view' : undefined} href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={actionStyle(false)}>View</a>
            : <button type="button" data-testid="platform-page-view" disabled title="This website has no address yet" style={{ ...actionStyle(false), cursor: 'not-allowed', opacity: 0.55 }}>View</button>}
        {/* The reason beside the held button, in words (Codex 9 Dec 2026 r2: only a tooltip and a note elsewhere said why). */}
        {second === 'publish' && noHost && <span data-testid="platform-page-publish-reason" style={{ gridColumn: '1 / -1', fontSize: 12, fontWeight: 600, color: '#92400E', textAlign: isPhone ? 'left' : 'right' }}>No host yet</span>}
      </div>
    );
  };
  const banner = said && (
    <div role={said.error ? 'alert' : 'status'} data-testid="pages-publish-note" data-tone={said.error ? 'error' : said.tone} style={{ margin: '0 0 12px', borderRadius: 8, padding: '10px 12px', fontSize: 14, whiteSpace: 'pre-line', border: `1px solid ${said.error ? '#FCA5A5' : said.tone === 'live' ? '#0E7A4F' : '#B45309'}`, background: said.error ? '#FEE2E2' : said.tone === 'live' ? '#E5F5EC' : '#FEF3E2', display: 'flex', gap: 12, alignItems: 'flex-start', justifyContent: 'space-between' }}>
      <span>{said.text}{said.url && <> <a href={said.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>{said.urlLabel ?? 'Open it'}</a></>}</span>
      <button type="button" aria-label="Dismiss" onClick={() => setSaid(null)} style={{ background: 'none', border: 0, cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
    </div>
  );
  // No host: said before the press (and again if a Publish still comes back with it), with the way to ask for one.
  const noHostBox = (noHost || (!!said?.error && isNoHostWords(said.text))) && (
    <div data-testid="pages-no-host" style={{ margin: '0 0 12px' }}>
      <p role="status" style={{ margin: '0 0 8px', fontSize: 14, borderRadius: 8, padding: '10px 12px', border: '1px solid #B45309', background: '#FEF3E2' }}>
        <strong>No host yet.</strong> This website has no host to publish to, so Publish cannot put a page on the internet yet. Your drafts are safe: Save draft works as usual.
      </p>
      <ConsultingUpsell
        headline="Ask {agency} to set up your website's host so Publish can put your pages live"
        subtext="They set up the host and the address with you. Your drafts stay as they are until then."
        serviceType="IT & Hosting Management"
        triggerPage="website-pages-no-host"
      />
    </div>
  );
  const subtitle = env === 'production'
    ? 'Every page on your website, with its status. Edit opens it in Website Studio (Save draft or Publish there); Publish on a row puts a draft or its changes live. A draft is not on your website, in its menu or in its sitemap until it is published.'
    : 'Every page on your staging website. Edit opens it in Website Studio; Website > Staging sends staging with Publish to staging.';

  if (isPhone) {
    const columns: Column<Row>[] = [
      // The first page carries the Tour's mark for "Every page the AI built is listed here" (Your new website, step 1).
      { key: 'page', header: 'Page', phone: 'title', render: (r) => <strong data-testid="platform-page-row" data-tour={r.path === rows[0].path ? 'pages-first-page' : undefined}>{r.title}</strong> },
      { key: 'status', header: 'Status', phone: 'status', render: statusCell },
      { key: 'address', header: 'Address', render: (r) => <code style={{ overflowWrap: 'anywhere' }}>{r.path}</code> },
      { key: 'last', header: 'Last change', render: lastChangeCell },
      { key: 'parts', header: 'Header / footer', render: (r) => <span data-testid="page-header-footer">{r.headerFooter}</span> },
      { key: 'seo', header: 'SEO', render: (r) => (
        <div>
          <span>{seoBadge(r)}{fixButton(r)}</span>
          {open === r.path && <div style={{ marginTop: 8 }}>{fixList(r)}</div>}
        </div>
      ) },
      { key: 'speed', header: 'Speed', render: speedCell },
      { key: 'actions', header: 'Actions', phone: 'full', render: actions },
    ];
    return (
      <Card title="Pages" subtitle={subtitle}>
        {noHostBox}
        {banner}
        <div data-testid="platform-pages-cards">
          <DataTable rows={rows} columns={columns} rowKey={(r) => r.path} />
        </div>
      </Card>
    );
  }

  return (
    <Card title="Pages" subtitle={subtitle}>
      {noHostBox}
      {banner}
      <div className="wpp-scroll">
      <table className="data-table" data-testid="platform-pages">
        <thead><tr><th>Page</th><th>Status · last change</th><th title="Our SEO check, out of 100">SEO</th><th>Speed</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const isOpen = open === r.path;
            return (
              <Fragment key={r.path}>
                {/* The first page carries the Tour's mark for "Every page the AI built is listed here" (Your new website, step 1). */}
                <tr data-testid="platform-page-row" data-tour={r.path === rows[0].path ? 'pages-first-page' : undefined}>
                  {/* The address and the header / footer it gets sit under the name (9 Dec 2026), so the row fits at 1280 with its two actions. */}
                  <td style={{ minWidth: 170 }}><strong>{r.title}</strong><div><code style={{ fontSize: 12, opacity: 0.75, overflowWrap: 'anywhere' }}>{r.path}</code></div><div data-testid="page-header-footer" style={{ fontSize: 12, opacity: 0.75 }}>{r.headerFooter}</div></td>
                  {/* The Last change sits under the status (9 Dec 2026): the list fits the 735 px content column at 1280. */}
                  <td><div>{statusCell(r)}</div><div style={{ marginTop: 4 }}>{lastChangeCell(r)}</div></td>
                  <td><div>{seoBadge(r)}</div>{fixButton(r)}</td>
                  <td>{speedCell(r)}</td>
                  <td style={{ width: ACTION_WIDTH * 2 + ACTION_GAP }}>{actions(r)}</td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={5}>{fixList(r)}</td>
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
