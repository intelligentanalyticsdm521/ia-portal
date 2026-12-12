import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, Loading, EmptyPanel, ErrorBanner } from '../../components/Ui';
import { useArionContext } from '../../useArionContext';
import { useArionData } from '../../useArionData';
import { smallButton } from '../../components/SectionFieldInputs';
import type { ArionSitePage } from '../../../lib/arionApi';
import type { FieldContext } from '../../components/SectionFieldInputs';
import {
  statusLinks, filterPages, paginate, stateSuffix, dateCell, statusWord, statusDate, rowActions,
  ROW_ACTION_LABEL, bulkActions, wpDate, type PagesView, type RowAction,
} from '../../utils/pagesTable';
import { WebsitePageStudio, type WebsiteBuilderApi } from '../../sites/WebsitePageStudio';
import { DesignBuilderDoor } from '../../../design/ui/DesignBuilderDoor';
import { closeStudio, openStudio, studioTarget } from '../../sites/studioRoute';
import { NewPageFlow } from '../../sites/StudioStarts';
import { builderSiteKey, useSiteEnv } from '../../sites/siteEnv';
import { PlatformPages } from '../../sites/PlatformPages';
import { SiteMigration } from '../../sites/SiteMigration';
import { useOnPlatform } from '../../sites/useOnPlatform';
import { SITE_PAGE_TEMPLATES, siteLibrary } from '../../../builder/adapters/website/siteTemplates';
import { TemplateLibrary } from '../../../builder/TemplateLibrary';
import { brandColor } from "../../../config/brand";

/**
 * ARION → Website → Pages
 * ---------------------------------------------------------------------------
 * "When something on my website is wrong or out of date, I open the Portal,
 *  click the page, change the words or the picture, see what it will look
 *  like, and hit Publish. I never open WordPress."
 *
 * Two views behind one route, switched by ?pageId=<n>:
 *   the list of pages, and the builder for one page.
 *
 * THE LIST IS WORDPRESS'S PAGES SCREEN (2026-09-22). Brandon: *"for the
 * website pages, can we make this look like what wordpress pages looks like."*
 * The "Drafts" / "Live pages" cards are DELETED, and with them the sentences
 * that counted how much of a page we could edit. What a client sees is the
 * screen they already know: Pages + Add New Page, All | Published | Drafts |
 * Trash with counts, a search box, Title / Author / Date, the row actions
 * under the title, bulk actions and pagination. Read off the real screen on
 * the dev fixture site, not from memory. The pure half is `utils/pagesTable`.
 *
 * Shape (REBUILT 2026-09-16): the ONE builder. A page opens on a canvas that
 * draws every section the way the website will, the widget pane adds sections
 * and content, and the inspector holds only what has no place on the page.
 * W-1's section-list editor and the AI Builder wizard are both DELETED — same
 * route, same list, same buttons, a different editor behind them.
 *
 * Safety: preview before save, a snapshot on every write, one-tap Undo, and
 * new pages born as drafts (decision W-3). No per-page staging.
 *
 * ARION pack 1 (2026-09-08) adds the jobs that had no home here at all and sent
 * a client to wp-admin for them: the page's address and layout, which page is
 * the home page, deleting and restoring a page, its three search-engine fields,
 * and changing a section's look without retyping it. Preview is now WORDPRESS
 * rendering the page (D-ARION-B) rather than our own approximation of it, and
 * the editor asks the website whether it actually has Elementor before it lets
 * anybody save (D-ARION-E) — that save used to answer 200 and leave the page
 * blank.
 *
 * Phase 1B adds the third way in — "Ask ARGUS to change it", per section and
 * per page. It always PROPOSES: what comes back is shown as a before/after,
 * and approving it only fills the editor. The website still changes on Save
 * and nowhere else, so Undo covers an AI edit exactly as it covers a typed
 * one. Every ARION tier can use the editor (W-4); the AI actions need a paid
 * plan and cost credits, and the price is read from the server, never guessed
 * here (feedback_no_fabricated_catalog).
 */

/* ── small shared bits ─────────────────────────────────────────────────── */

/** One line the client can act on, never a stack trace. */
function messageFrom(err: any, fallback: string): string {
  const m = err?.message;
  return typeof m === 'string' && m.trim() ? m : fallback;
}

function Banner({ tone, children, onClose }: {
  tone: 'good' | 'bad'; children: React.ReactNode; onClose?: () => void;
}) {
  const good = tone === 'good';
  return (
    <div role="status" style={{
      background: good ? '#DCFCE7' : '#FEE2E2',
      color: good ? '#166534' : '#991B1B',
      border: `1px solid ${good ? '#86EFAC' : '#FCA5A5'}`,
      borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 13,
      display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start',
    }}>
      <span>{children}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss"
                style={{ background: 'none', border: 0, color: 'inherit', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>
          ×
        </button>
      )}
    </div>
  );
}

/* ── the list of pages: WordPress's Pages screen, in our colours ────────── */

/**
 * Brandon, 2026-09-22: *"for the website pages, can we make this look like
 * what wordpress pages looks like, then I can't actually edit anything."*
 *
 * The card list this replaces stacked "Drafts" and "Live pages" cards, each
 * row a title, a chip and a sentence about how much of the page we could
 * edit. Nobody who has run a WordPress site recognises that screen. This one
 * is the screen they already know — heading, Add New Page, the status links,
 * a search box, a table of Title / Author / Date with the row actions under
 * the title on hover, bulk actions and pagination — read off the real one on
 * the dev fixture site rather than from memory.
 *
 * Everything about it that is not JSX lives in `utils/pagesTable.ts`, so the
 * counts, the search, the page of twenty, the row actions and WordPress's two
 * row strings are `node --test` rows rather than a browser check.
 */

/** A post opened to read: its status and dates, its address, and the words on it. Edit is a separate button (Website Studio). */
function PostReadView({ post, siteId, onBack, onEdit }: { post: ArionSitePage; siteId: string; onBack: () => void; onEdit: () => void }) {
  const { arionApi } = useArionContext();
  const [body, setBody] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    setBody(null);
    Promise.resolve(siteId ? arionApi.getSitePageSections(siteId, post.pageId) : null)
      .then((r: any) => {
        if (!live) return;
        const out: string[] = [];
        for (const sec of (r?.data?.sections || []) as Array<{ fields?: Record<string, unknown> | null }>) {
          for (const v of Object.values(sec.fields || {})) {
            if (typeof v === 'string' && v.trim() && !/^(https?:|\/|#|data:)/i.test(v.trim())) out.push(v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
          }
        }
        setBody(out);
      })
      .catch(() => { if (live) setBody([]); });
    return () => { live = false; };
  }, [arionApi, siteId, post.pageId]);
  const when = statusDate(post);
  return (
    <div className="wpp" data-testid="post-read-view">
      <button type="button" style={{ ...smallButton, marginBottom: 12 }} onClick={onBack}>← All posts</button>
      <div className="wpp-head">
        <h1 className="wpp-title" data-testid="post-read-title">{post.title || '(no title)'}</h1>
        <button type="button" className="abtn abtn-sky" style={{ minHeight: 44 }} data-testid="post-read-edit" title="Open this post in Website Studio" onClick={onEdit}>Edit</button>
      </div>
      <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 16px', fontSize: 14, margin: '0 0 16px' }}>
        <dt style={{ fontWeight: 600 }}>Status</dt><dd style={{ margin: 0 }} data-testid="post-read-status">{statusWord(post)}</dd>
        <dt style={{ fontWeight: 600 }}>{when.label}</dt><dd style={{ margin: 0 }} data-testid="post-read-date">{when.when}</dd>
        {post.status !== 'future' && when.label !== 'Last Modified' && <><dt style={{ fontWeight: 600 }}>Last modified</dt><dd style={{ margin: 0 }}>{wpDate(post.modified)}</dd></>}
        <dt style={{ fontWeight: 600 }}>Address</dt>
        <dd style={{ margin: 0, overflowWrap: 'anywhere' }}>{post.permalink
          ? <a href={post.permalink} target="_blank" rel="noopener noreferrer">{post.status === 'publish' ? 'View on your website' : 'Preview'}</a>
          : (post.slug ? `/${post.slug}/` : '--')}</dd>
      </dl>
      <Card title="What the post says">
        {body === null ? <Loading message="Reading the post…" />
          : body.length === 0 ? <p style={{ margin: 0, fontSize: 14 }}>The words of this post are built in Website Studio. Press Edit to open it there.</p>
          : body.map((t, i) => <p key={i} style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.55 }}>{t}</p>)}
      </Card>
    </div>
  );
}

/** Which of WordPress's two lists this screen is: Pages, or Posts. */
export type PageKind = 'page' | 'post';
const KIND_WORDS: Record<PageKind, { one: string; many: string; add: string; untitled: string }> = {
  page: { one: 'page', many: 'Pages', add: 'Add New Page', untitled: 'Untitled page' },
  post: { one: 'post', many: 'Posts', add: 'Add New Post', untitled: 'Untitled post' },
};

function PagesList({ onOpen, kind }: { onOpen: (pageId: number) => void; kind: PageKind }) {
  const { selectedSite, activeSiteId, arionApi } = useArionContext();
  const words = KIND_WORDS[kind];
  /* HOW A PAGE STARTS (Brandon, 2 Oct 2026: "it should just bring this up and
     then I should name the page and whatnot just like in WordPress and
     Elementor"). Add New Page opens the library at once - every template,
     and "Start from an empty page" - the pick creates the draft and the
     builder opens on it, where the name is typed in the bar. There is no form
     in between. A post starts the way WordPress starts one: straight into
     the editor on a headline and a paragraph. */
  const [browsing, setBrowsing] = useState(false);
  const pageLibrary = useMemo(() => siteLibrary(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [askFor, setAskFor] = useState<ArionSitePage | null>(null);
  const [askText, setAskText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  /* The screen's own state: which status link, what is typed in the search
     box, which page of twenty, and which rows are ticked. */
  const [view, setView] = useState<PagesView>('all');
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  const [pageNo, setPageNo] = useState(1);
  const [ticked, setTicked] = useState<number[]>([]);
  const [bulk, setBulk] = useState('');
  // A post's title opens it to read (Codex re-run, 7 Dec 2026); Edit is its own button and opens Website Studio.
  const [reading, setReading] = useState<ArionSitePage | null>(null);

  const { data, loading, error: loadError, refetch } = useArionData(
    () => (activeSiteId ? arionApi.listSitePages(activeSiteId) : Promise.resolve(null)),
    [activeSiteId],
  );
  // Pages and posts are two lists, as they are in WordPress (Brandon, 2 Oct
  // 2026: "all my posts are coming through as pages"). The plugin sends both
  // in one answer; this screen shows its own kind.
  const pages: ArionSitePage[] = ((data as any)?.data?.pages || []).filter(
    (p: ArionSitePage) => (String(p.type || 'page') === 'post' ? 'post' : 'page') === kind,
  );

  const links = useMemo(() => statusLinks(pages, { alwaysScheduled: kind === 'post' }), [pages, kind]);
  const filtered = useMemo(() => filterPages(pages, view, search), [pages, view, search]);
  const screen = useMemo(() => paginate(filtered, pageNo), [filtered, pageNo]);
  const shown = screen.rows;
  const allTicked = shown.length > 0 && shown.every((p) => ticked.includes(p.pageId));

  /* A link, a search or a new page of rows starts from the top with nothing
     ticked — a tick a client cannot see is a page they are about to bin by
     accident. */
  const go = (next: PagesView) => { setView(next); setPageNo(1); setTicked([]); };
  useEffect(() => { setTicked([]); }, [pageNo, search, view]);
  // The bin link disappears the moment the bin empties, so a view pinned to it
  // would show a table with no way back to the pages.
  useEffect(() => {
    if (view === 'trash' && !links.some((l) => l.view === 'trash')) setView('all');
  }, [links, view]);

  const restore = async (p: ArionSitePage) => {
    if (!activeSiteId) return;
    setBusy(true); setError(null);
    try {
      await arionApi.restoreSitePage(activeSiteId, p.pageId);
      setNote(`“${p.title || 'That page'}” is back, as a draft. Publish it when you are ready.`);
      refetch();
    } catch (e: any) {
      setError(messageFrom(e, 'We could not bring that page back.'));
    } finally {
      setBusy(false);
    }
  };

  const trash = async (p: ArionSitePage) => {
    if (!activeSiteId) return;
    setBusy(true); setError(null);
    try {
      await arionApi.trashSitePage(activeSiteId, p.pageId);
      setNote(`“${p.title || 'That page'}” is in the bin. Your website keeps it for 30 days.`);
      refetch();
    } catch (e: any) {
      setError(messageFrom(e, 'We could not delete that page.'));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Bulk actions, one page at a time.
   *
   * The website has no bulk door, so this is the row action run over the
   * ticked rows — and it STOPS on the first refusal rather than carrying on
   * and reporting a success it did not have. A client is told how many moved
   * and which one would not.
   */
  const applyBulk = async () => {
    if (!activeSiteId || !bulk || ticked.length === 0) return;
    const rows = filtered.filter((p) => ticked.includes(p.pageId));
    setBusy(true); setError(null);
    let done = 0;
    try {
      for (const p of rows) {
        if (bulk === 'trash') await arionApi.trashSitePage(activeSiteId, p.pageId);
        else if (bulk === 'restore') await arionApi.restoreSitePage(activeSiteId, p.pageId);
        done += 1;
      }
      setNote(bulk === 'trash'
        ? `${done} page${done === 1 ? '' : 's'} moved to the bin. Your website keeps ${done === 1 ? 'it' : 'them'} for 30 days.`
        : `${done} page${done === 1 ? '' : 's'} put back, as drafts.`);
    } catch (e: any) {
      setError(messageFrom(e, done > 0
        ? `${done} of ${rows.length} were done, then your website refused the next one.`
        : 'Your website refused that.'));
    } finally {
      setTicked([]); setBulk('');
      setBusy(false);
      refetch();
    }
  };

  /** Make the draft and open the builder on it. `templateKey` is a page
   *  template's key, "blank" for the empty page, or null for a post. */
  const createFrom = async (templateKey: string | null) => {
    if (!activeSiteId) return;
    setBusy(true); setError(null);
    try {
      const chosen = templateKey ? SITE_PAGE_TEMPLATES.find((t) => t.key === templateKey) : null;
      const res: any = await arionApi.createSitePage(activeSiteId, {
        // Named in the builder, like WordPress's "Add title": the draft is
        // born untitled and the bar's name box is where it gets one.
        title: words.untitled,
        // A post opens on a headline and a paragraph; a page opens on the
        // template the client chose, filled from their own details; the
        // empty page opens on nothing.
        sections: (kind === 'post' ? ['about', 'content'] : (chosen?.kinds || [])).map((k) => ({ kind: k })),
        type: kind,
      });
      setBrowsing(false);
      refetch();
      if (res?.data?.pageId) onOpen(res.data.pageId);
    } catch (e: any) {
      setError(messageFrom(e, `We could not create that ${words.one}.`));
    } finally {
      setBusy(false);
    }
  };

  const askUs = async () => {
    if (!activeSiteId || !askFor || !askText.trim()) return;
    setBusy(true); setError(null);
    try {
      await arionApi.submitRequest(
        activeSiteId,
        'content_update',
        `Page: ${askFor.title}${askFor.permalink ? ` (${askFor.permalink})` : ''}\n\n${askText.trim()}`,
      );
      setAsked(askFor.title);
      setAskFor(null); setAskText('');
    } catch (e: any) {
      setError(messageFrom(e, 'We could not send that request.'));
    } finally {
      setBusy(false);
    }
  };

  /** One row action, drawn the way WordPress draws them — a row of links. */
  const action = (p: ArionSitePage, kind: RowAction) => {
    const label = ROW_ACTION_LABEL[kind];
    if (kind === 'view' || kind === 'preview') {
      return (
        <a key={kind} className="wpp-action" href={p.permalink || '#'} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    const onClick = kind === 'edit' ? () => onOpen(p.pageId)
      : kind === 'trash' ? () => trash(p)
      : kind === 'restore' ? () => restore(p)
      : () => { setAskFor(p); setAskText(''); };
    return (
      <button
        key={kind}
        type="button"
        className={`wpp-action${kind === 'trash' ? ' wpp-action-bad' : ''}`}
        disabled={busy}
        onClick={onClick}
      >
        {label}
      </button>
    );
  };

  /** The bulk bar and the pagination, which WordPress prints above AND below. */
  const tablenav = (where: 'top' | 'bottom') => (
    <div className="wpp-tablenav">
      <div className="wpp-bulk">
        <label className="wpp-sr" htmlFor={`wpp-bulk-${where}`}>What to do with the {words.many.toLowerCase()} you ticked</label>
        <select
          id={`wpp-bulk-${where}`}
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          style={{ ...smallButton, padding: '8px 10px' }}
        >
          {bulkActions(view).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button
          type="button"
          style={{ ...smallButton }}
          disabled={busy || !bulk || ticked.length === 0}
          onClick={applyBulk}
        >
          Apply
        </button>
      </div>
      <div className="wpp-pagination">
        <span className="wpp-count">{screen.total} item{screen.total === 1 ? '' : 's'}</span>
        {screen.pages > 1 && (
          <>
            <button type="button" style={smallButton} disabled={screen.page === 1} aria-label="First page"
                    onClick={() => setPageNo(1)}>«</button>
            <button type="button" style={smallButton} disabled={screen.page === 1} aria-label="Previous page"
                    onClick={() => setPageNo(screen.page - 1)}>‹</button>
            <span className="wpp-count">{screen.page} of {screen.pages}</span>
            <button type="button" style={smallButton} disabled={screen.page === screen.pages} aria-label="Next page"
                    onClick={() => setPageNo(screen.page + 1)}>›</button>
            <button type="button" style={smallButton} disabled={screen.page === screen.pages} aria-label="Last page"
                    onClick={() => setPageNo(screen.pages)}>»</button>
          </>
        )}
      </div>
    </div>
  );

  // D-CODEX-POSTS-PANEL-SAYS-PAGES (7 Dec 2026): Website > Posts showed its load error and its loading line
  // under "Pages"; each screen names its own kind.
  if (loading && pages.length === 0) return <Loading message={`Reading the ${words.many.toLowerCase()} on your website…`} />;
  if (loadError) {
    return (
      <Card title={words.many}>
        <ErrorBanner message={loadError} />
        <button type="button" style={smallButton} onClick={refetch}>Try again</button>
      </Card>
    );
  }

  if (reading && kind === 'post') {
    return <PostReadView post={reading} siteId={String(activeSiteId || '')} onBack={() => setReading(null)} onEdit={() => onOpen(reading.pageId)} />;
  }

  return (
    <div className="wpp">
      {error && <Banner tone="bad" onClose={() => setError(null)}>{error}</Banner>}
      {asked && (
        <Banner tone="good" onClose={() => setAsked(null)}>
          Request sent about “{asked}”. You can follow it under Website → Support.
        </Banner>
      )}
      {note && <Banner tone="good" onClose={() => setNote(null)}>{note}</Banner>}

      <div className="wpp-head">
        <h1 className="wpp-title">{words.many}</h1>
        <button
          type="button" className="abtn abtn-sky" style={{ minHeight: 44 }}
          disabled={busy}
          data-tour={kind === "post" ? "posts-new" : "pages-add-new"}
          onClick={() => { if (kind === 'post') void createFrom(null); else setBrowsing(true); }}
        >
          {busy ? 'Creating…' : words.add}
        </button>
        <span className="wpp-where">{selectedSite?.primaryDomain || 'your website'}</span>
      </div>
      {browsing && (
        <TemplateLibrary
          open
          onClose={() => setBrowsing(false)}
          product="arion"
          eyebrow="ARION · Website"
          title="Start your page"
          subtitle="Every one of these opens as a draft, filled in from your own business details, or start from an empty page. You name the page in the builder. Nothing shows on your website until you publish it."
          entries={pageLibrary}
          onPick={(id) => { void createFrom(id); }}
        />
      )}

      <div className="wpp-bar">
        <ul className="wpp-status">
          {links.map((l, i) => (
            <li key={l.view}>
              <button
                type="button"
                className={`wpp-statuslink${view === l.view ? ' is-on' : ''}`}
                aria-current={view === l.view ? 'true' : undefined}
                onClick={() => go(l.view)}
              >
                {l.label} <span className="wpp-n">({l.count})</span>
              </button>
              {i < links.length - 1 && <span className="wpp-sep">|</span>}
            </li>
          ))}
        </ul>
        <form
          className="wpp-search"
          onSubmit={(e) => { e.preventDefault(); setSearch(typed); setPageNo(1); }}
        >
          <label className="wpp-sr" htmlFor="wpp-search">Search {words.many.toLowerCase()}</label>
          <input
            id="wpp-search"
            type="search"
            data-tour={kind === "post" ? "posts-search" : "pages-search"}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              // An emptied box puts the whole list back without a second click,
              // which is what a person expects of a search box they cleared.
              if (e.target.value === '') { setSearch(''); setPageNo(1); }
            }}
            style={{
              fontSize: 14, padding: '8px 10px', borderRadius: 8,
              border: '1px solid var(--border)', minHeight: 44, minWidth: 180,
            }}
          />
          <button type="submit" style={{ ...smallButton, minHeight: 44 }}>Search {words.many.toLowerCase()}</button>
        </form>
      </div>

      {tablenav('top')}

      <table className="data-table wpp-table">
        <thead>
          <tr>
            <th className="wpp-cb">
              <label className="wpp-sr" htmlFor="wpp-all">Tick every {words.one} on this screen</label>
              <input
                id="wpp-all"
                type="checkbox"
                checked={allTicked}
                onChange={(e) => setTicked(e.target.checked ? shown.map((p) => p.pageId) : [])}
              />
            </th>
            <th>Title</th>
            {kind === 'post' && <th>Status</th>}
            <th>Author</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {shown.length === 0 ? (
            <tr>
              <td colSpan={kind === 'post' ? 5 : 4} style={{ color: 'var(--text-muted)', padding: '18px 8px' }}>
                {search
                  ? `Nothing on your website matches “${search}”.`
                  : view === 'trash'
                    ? 'The bin is empty.'
                    : view === 'future'
                      ? `No ${words.many.toLowerCase()} are scheduled on this website.`
                      : `We could not find any ${words.many.toLowerCase()} on this website yet.`}
              </td>
            </tr>
          ) : shown.map((p) => {
            const suffix = stateSuffix(p, { ownList: true, statusColumn: kind === 'post' });
            const when = kind === 'post' ? statusDate(p) : dateCell(p);
            return (
              <tr key={p.pageId} className="wpp-row">
                <td className="wpp-cb">
                  <label className="wpp-sr" htmlFor={`wpp-cb-${p.pageId}`}>Tick “{p.title || '(no title)'}”</label>
                  <input
                    id={`wpp-cb-${p.pageId}`}
                    type="checkbox"
                    checked={ticked.includes(p.pageId)}
                    onChange={(e) => setTicked((t) => (e.target.checked
                      ? [...t, p.pageId]
                      : t.filter((id) => id !== p.pageId)))}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="wpp-rowtitle"
                    // The Tour's "Edit a page" stop (the same anchor as Website Studio's own list).
                    data-tour={p.status !== 'trash' && p.pageId === shown.find((x) => x.status !== 'trash')?.pageId ? 'pages-row-edit' : undefined}
                    onClick={() => (p.status === 'trash' ? restore(p) : kind === 'post' ? setReading(p) : onOpen(p.pageId))}
                  >
                    {p.title || '(no title)'}
                  </button>
                  {suffix && <span className="wpp-state"> — {suffix}</span>}
                  <div className="wpp-actions">
                    {rowActions(p, view).map((k) => action(p, k))}
                  </div>
                </td>
                {kind === 'post' && <td data-testid="post-status"><strong>{statusWord(p)}</strong></td>}
                {/* The website's pages door does not say who wrote a page, so
                    this reads the way WordPress's own column reads when it does
                    not know either — a dash, never a name we invented. */}
                <td className="wpp-author">—</td>
                <td className="wpp-date">
                  <div className="wpp-datelabel">{when.label}</div>
                  <div>{when.when}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {tablenav('bottom')}

      {askFor && (
        <Card title={`Ask us to change “${askFor.title}”`} style={{ marginTop: 12 }}>
          <textarea
            rows={3}
            value={askText}
            onChange={(e) => setAskText(e.target.value)}
            placeholder='Describe the change: e.g. "Swap the phone number in the banner for 01000 960 118."'
            style={{
              width: '100%', fontSize: 16, padding: 10, borderRadius: 8,
              border: '1px solid var(--border)', resize: 'vertical', boxSizing: 'border-box',
            }}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" className="abtn abtn-sky" style={{ minHeight: 44 }} disabled={busy || !askText.trim()} onClick={askUs}>
              {busy ? 'Sending…' : 'Send it to us'}
            </button>
            <button type="button" style={smallButton} onClick={() => setAskFor(null)}>Cancel</button>
          </div>
        </Card>
      )}
    </div>
  );
}


/* ── the builder, hosted ───────────────────────────────────────────────── */

/**
 * Everything the WEBSITE adapter needs from arion-api, in one object.
 *
 * Built HERE rather than inside the builder so the builder never imports
 * `useArionContext` and can be driven by a fixture in a test. The media half
 * is the Portal's existing picker contract (`FieldContext`), unchanged — the
 * same library, the same upload, the same alt text and the same "where is
 * this picture used" the sheet this replaces had.
 */
function useWebsiteBuilderApi(): (WebsiteBuilderApi & { bookingHref: string }) | null {
  const { activeSiteId, arionApi } = useArionContext();
  const [bookingHref, setBookingHref] = useState('');

  useEffect(() => {
    if (!activeSiteId) return;
    arionApi.getSectionLibrary(activeSiteId)
      .then((r: any) => setBookingHref(String(r?.data?.bookingHref || '')))
      .catch(() => setBookingHref(''));
  }, [activeSiteId, arionApi]);

  return useMemo(() => {
    if (!activeSiteId) return null;
    const siteId = activeSiteId;

    const readFile = (file: File) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('That file could not be read.'));
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.readAsDataURL(file);
    });

    const field: FieldContext = {
      bookingHref,
      media: {
        list: async (params) => {
          const res: any = await arionApi.listSiteMedia(siteId, params);
          return res?.data || { items: [], page: 1, totalPages: 1, total: 0 };
        },
        upload: async (file: File) => {
          const res: any = await arionApi.uploadSiteMedia(siteId, {
            filename: file.name, contentType: file.type, dataBase64: await readFile(file),
          });
          return { url: res?.data?.url || '', attachmentId: res?.data?.attachmentId ?? null };
        },
        describe: async (attachmentId: number, alt: string) => {
          await arionApi.setSiteMediaAlt(siteId, attachmentId, alt);
        },
        usage: async (attachmentId: number) => {
          const res: any = await arionApi.getSiteMediaUsage(siteId, attachmentId);
          return res?.data || { usedOn: 0, pages: [] };
        },
        remove: async (attachmentId: number) => {
          await arionApi.deleteSiteMedia(siteId, attachmentId);
        },
        replace: async (attachmentId: number, file: File) => {
          const res: any = await arionApi.replaceSiteMedia(siteId, attachmentId, {
            dataBase64: await readFile(file),
          });
          return { url: res?.data?.url || '', usedOn: Number(res?.data?.usedOn || 0) };
        },
      },
    };

    const api: WebsiteBuilderApi = {
      getPage: (pageId: number) => arionApi.getSitePageSections(siteId, pageId),
      getCatalog: () => arionApi.getSectionLibrary(siteId),
      getPricing: () => arionApi.getSiteAiPricing(siteId),
      // D-23: THE price list. One call, already built for the pricing section's
      // "Use my current prices" — the services grid reads the same one.
      getPriceList: () => arionApi.getSitePricingCatalogue(siteId),
      buildSection: (kind: string, blueprintId?: string) => arionApi.buildSiteSection(siteId, kind, blueprintId),
      save: (pageId: number, body: any) => arionApi.saveSitePageSections(siteId, pageId, body),
      // D-05: "save without publishing" writes HERE, not to the website.
      saveDraft: (pageId: number, body: any) => arionApi.saveSitePageDraft(siteId, pageId, body),
      discardDraft: (pageId: number) => arionApi.discardSitePageDraft(siteId, pageId),
      preview: (pageId: number, body: any) => arionApi.previewSitePage(siteId, pageId, body),
      askSection: (pageId: number, body: any) => arionApi.aiEditSection(siteId, pageId, body),
      askPage: (pageId: number, body: any) => arionApi.aiEditPage(siteId, pageId, body),
      discardProposal: (id: string) => arionApi.discardSiteProposal(siteId, id),
      getSettings: (pageId: number) => arionApi.getSitePageSettings(siteId, pageId),
      saveSettings: (pageId: number, params: any) => arionApi.saveSitePageSettings(siteId, pageId, params),
      getSeo: (pageId: number) => arionApi.getSitePageSeo(siteId, pageId),
      saveSeo: (pageId: number, params: any) => arionApi.saveSitePageSeo(siteId, pageId, params),
      trash: (pageId: number) => arionApi.trashSitePage(siteId, pageId),
      swapLook: (body: any) => arionApi.swapSectionLook(siteId, body),
      swapRoles: (body: any) => arionApi.swapSectionRoles(siteId, body),
      undoPage: (pageId: number) => arionApi.undoSitePage(siteId, pageId),
      field,
    };
    return { ...api, bookingHref };
  }, [activeSiteId, arionApi, bookingHref]);
}

/* ── the route ─────────────────────────────────────────────────────────── */

export function WebsitePages({ kind = 'page' }: { kind?: PageKind } = {}) {
  const { selectedSite, loading } = useArionContext();
  const [params, setParams] = useSearchParams();
  const raw = params.get('pageId');
  const pageId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const api = useWebsiteBuilderApi();
  const [saved, setSaved] = useState<string | null>(null);
  const [siteEnv] = useSiteEnv(selectedSite?.siteId ?? null);
  // A website built in the Design Builder (or static) lists the design's pages
  // with their SEO and speed checks (piece 6); otherwise the list it has today.
  const sid = String((selectedSite as any)?.siteId ?? (selectedSite as any)?.id ?? '');
  const onPlatform = useOnPlatform(selectedSite as any, sid, kind === 'page', siteEnv);
  // Bring your current site over (12 Nov 2026): ?move=site shows it in place of the list.
  const moving = kind === 'page' && params.get('move') === 'site';
  /* Website Studio opens on what the address names (6 Nov 2026 mockup screens
     1 to 4; D-STUDIO-REOPENS-LAST-CACHED): a row's Edit, + New page, Edit
     header inside the Studio. Back returns to this list. */
  const target = kind === 'page' ? studioTarget(params) : null;
  const [newPage, setNewPage] = useState(false);
  const [listAt, setListAt] = useState(0);
  const booking = api?.bookingHref ? { label: 'Book now', href: api.bookingHref } : null;
  // The website's own picture library: the IA plugin's on a WordPress site (GET /media proxies it). A Website Studio
  // site had none, so the chooser was not handed it (20 Nov 2026, D-STUDIO-MEDIA-WP-ON-STATIC: "Website media: We
  // could not reach your website just now."). Since 8 Dec 2026 arion-api answers the same GET/POST /media for a
  // Website Studio site from the pictures the website keeps (its design's library pictures copied in, and uploads;
  // arion-api lib/sitePublish/studioMedia.js), so every website hands the chooser its own library: Website > Media
  // shows the same pictures, and an upload works on a plan without the Creative Studio library (ARION Free).
  const studioMedia = api?.field.media ?? null;

  const open = (id: number) => {
    const next = new URLSearchParams(params);
    next.set('pageId', String(id));
    setParams(next, { replace: false });
  };
  const back = () => {
    const next = new URLSearchParams(params);
    next.delete('pageId');
    setParams(next, { replace: false });
  };
  const editPage = (id: string) => setParams(openStudio(params, { kind: 'page', id }), { replace: false });
  const setMoving = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set('move', 'site'); else next.delete('move');
    setParams(next, { replace: false });
  };

  if (loading) return <Loading />;
  if (!selectedSite) return <EmptyPanel message="No website selected." />;

  const moveButton = (
    <button type="button" className="abtn" data-testid="pages-move-site" data-tour="pages-move-site" style={{ minHeight: 44, border: '1px solid var(--border, #CBD5E1)', borderRadius: 8, padding: '0 14px', fontWeight: 600, cursor: 'pointer', background: 'var(--surface, #fff)' }} onClick={() => setMoving(true)}>
      Bring your current site over
    </button>
  );
  const newButton = (
    <button type="button" className="abtn abtn-orange" data-testid="pages-new" data-tour="pages-new" style={{ minHeight: 44, background: brandColor('#EF6C33'), color: '#fff', border: 'none', borderRadius: 8, padding: '0 16px', fontWeight: 700, cursor: 'pointer' }} onClick={() => setNewPage(true)}>
      + New page
    </button>
  );

  return (
    <>
      {saved && <Banner tone="good" onClose={() => setSaved(null)}>{saved}</Banner>}
      {/* PAGES DRAFT + PUBLISH (approved 9 Dec 2026, decision M4): the "Publish now" bar for the whole website is
          retired from this page. Each page publishes on its own: Publish on its row (PlatformPages) or in Website
          Studio's bar (Save draft | Publish). Everything the bar said is in the Published message (Gate D:
          test/pages-draft-publish-parity-1209.test.mjs). Website > Staging keeps Publish to staging. */}
      {moving && sid && <SiteMigration siteId={sid} onBack={() => { setListAt((n) => n + 1); setMoving(false); }} onOpenStudio={(id) => { const next = openStudio(params, { kind: 'page', id }); next.delete('move'); setParams(next, { replace: false }); }} />}
      {!moving && kind === 'page' && onPlatform && (
        <div className="wpp-head" data-testid="pages-head" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', margin: '0 0 6px' }}>
          <h1 className="wpp-title" style={{ flex: 1 }}>Pages</h1>
          {moveButton}
          {newButton}
        </div>
      )}
      {/* A WordPress website not built in Website Studio yet keeps its WordPress list; + New page starts its first Studio page. */}
      {!moving && kind === 'page' && onPlatform === false && (
        <div data-testid="pages-studio-line" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid var(--border-color, #E2E8F0)', borderRadius: 10, padding: '10px 14px', margin: '0 0 14px' }}>
          <span style={{ flex: 1, minWidth: 220, fontSize: 13 }}>Build a new page in Website Studio, in your brand, or bring your current site over and turn every page into Website Studio pages. The pages listed below stay as they are until your website is built there.</span>
          {moveButton}
          {newButton}
        </div>
      )}
      {moving ? null : onPlatform == null ? <Loading /> : onPlatform
        ? <PlatformPages siteId={sid} env={siteEnv} domain={(selectedSite as any)?.primaryDomain ?? null} onEdit={editPage} reload={listAt} />
        : <PagesList onOpen={open} kind={kind} />}
      {/* A page of the website opens in Website Studio: the one Design Studio (11 Nov 2026). */}
      {pageId != null && api && (
        <WebsitePageStudio
          key={pageId}
          pageId={pageId}
          api={api}
          onClose={back}
          onSaved={(m) => setSaved(m)}
        />
      )}
      {kind === 'page' && newPage && sid && (
        <NewPageFlow siteId={sid} env={siteEnv} domain={(selectedSite as any)?.primaryDomain ?? null} media={studioMedia} booking={booking}
          onCancel={() => setNewPage(false)}
          onMade={(id) => { setNewPage(false); setListAt((n) => n + 1); editPage(id); }} />
      )}
      {kind === 'page' && (
        <DesignBuilderDoor target={target} media={studioMedia} siteKey={selectedSite && sid ? builderSiteKey(sid, siteEnv) : null} siteId={selectedSite && sid ? sid : null} env={siteEnv} booking={booking}
          onClose={() => { setListAt((n) => n + 1); setParams(closeStudio(params), { replace: false }); }}
          onEditPart={(k, id) => setParams(openStudio(params, { kind: k, id }, target), { replace: false })} />
      )}
    </>
  );
}
