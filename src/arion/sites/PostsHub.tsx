/**
 * arion/sites/PostsHub.tsx — Website > Posts for a website built in the Design
 * Builder (SCOPE_ARION_REDESIGN step 5, piece 5: "Posts (Landing pages section
 * + Posts section; a Categories & tags pop-up)"). The posts live on the
 * platform (arion-api /site-posts, migration 094), IA Posts' own model:
 *
 *   Landing pages  where posts live on the website (a blog, a newsletter, a
 *                  portfolio), each at its own address; the plan says how many.
 *   Posts          drafts and published, the trash, a search; New post opens
 *                  the editor (the words, a picture, summary, categories,
 *                  tags, the search engine fields).
 *   Categories & tags  a pop-up to add, rename and delete them.
 *
 * "Bring posts over from WordPress" copies the WordPress site's published posts
 * (with their pictures) once. Nothing reaches the website until it is
 * published (the Publish bar here, or Website > Pages).
 */
import { postCounts, isScheduledPost } from './postCounts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { openAskArgus } from '../../lib/askArgusOpen';
import { ChevronLeft } from 'lucide-react';
import { IadmModal } from '../../components/IadmModal';
import { Card, Loading, ErrorBanner } from '../components/Ui';
import { DesignMediaPicker } from '../../design/ui/DesignMediaPicker';
import { applyLandingChange, reconcileReload, type LandingChange } from './landingList';
import { goesLiveWords } from './scheduledWords';
import { useSiteOps, type PostInput, type PostLanding, type PostsState, type SitePost, type SiteTerm, type LandingKind } from './siteOpsApi';
import { PostBodyEditor } from './PostBodyEditor';
import { SitePublishBar } from './SitePublishBar';
import { useSiteEnv } from './siteEnv';
import { scoreSeo, GRADE_COLOR, type SeoScore } from './seoCheck';
import { postSeoFacts } from './postSeo';
import { useSearchParams } from 'react-router-dom';
import { useIsPhone } from '../../hooks/useBreakpoint';
import { HandoffHomeBar } from '../../components/myBrand/HandoffHomeBar';
import { DesignBuilderDoor } from '../../design/ui/DesignBuilderDoor';
import { StudioTemplatePicker } from '../../design/ui/StudioTemplatePicker';
import { webStudioTemplates } from '../../design/studioTemplates';
import { pagePathOf } from '../../design/compile';
import { copySection } from '../../design/editOps';
import { siteMenuItems, siteParts, type PartKind } from '../../design/siteParts';
import { counter, SEARCH_DESCRIPTION_MAX, SEARCH_TITLE_MAX } from '../../design/newPage';
import { useBrandKit } from '../../brand/BrandKitProvider';
import type { DesignSite, PartChoice } from '../../design/schema';
import { builderSiteKey } from './siteEnv';
import { closeStudio, openBlogGuide, openStudio, studioTarget } from './studioRoute';
import { useAccountWebTemplates, useSiteDesign, useSiteRef, startingSite } from './StudioStarts';
import { changeSiteDesign, openSiteDesign } from './siteDesignStore';
import { blogPageAddress, ensureBlogPage, oneClickBlogPage } from '../../design/blogPage';
import { blogFacts, saveBlogPage } from './blogGuide';
import { HeaderMoreMenu } from '../../components/HeaderMoreMenu';
import { postViewOf, publishLabel, POSTS_VIEWS, NEED_BLOG_WORDS, type PostView } from './postsWords';
import { useTextEntry } from '../../lib/textEntry';
import { NewsletterPostBox } from './NewsletterPostBox';
import { sectionsWithText, standardSections } from './phonePostLayout';
import { PostsSiteLine, PostsSitePicker } from './PostsSitePicker';
import { bodyToHtml, defaultLandingId, newsletterLandingOf, startingTerms, type ForPost } from './newsletterPost';
import { useNewsletterPost } from './useNewsletterPost';

const KIND_WORDS: Record<LandingKind, string> = { blog: 'Blog', newsletter: 'Newsletter', portfolio: 'Portfolio' };
const small: React.CSSProperties = { fontSize: 13, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', background: 'var(--surface, #fff)', cursor: 'pointer', minHeight: 36, color: 'var(--text-primary, #0B1C24)' };
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', fontSize: 14, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border, #CBD5E1)', minHeight: 40, background: 'var(--surface, #fff)', color: 'var(--text-primary, #0B1C24)' };
const label: React.CSSProperties = { display: 'grid', gap: 4, fontSize: 13, fontWeight: 600, color: 'var(--text-primary, #0B1C24)' };
const hint: React.CSSProperties = { fontSize: 12, fontWeight: 400, color: 'var(--text-muted, #5A7A8A)' };

/** This browser's storage, when it has any (the site design store's own fallback). */
const blogStore = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

export function slugOf(s: string): string {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
}
const longDay = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '');
const isFuture = (iso: string | null | undefined) => !!iso && new Date(iso).getTime() > Date.now();
/** "2026-10-22T14:30" in the viewer's own time, for a date-and-time box. */
const localInput = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function Note({ tone, children, onClose }: { tone: 'good' | 'bad'; children: React.ReactNode; onClose?: () => void }) {
  const good = tone === 'good';
  return (
    <div role={good ? 'status' : 'alert'} style={{ background: good ? '#DCFCE7' : '#FEE2E2', color: good ? '#166534' : '#991B1B', border: `1px solid ${good ? '#86EFAC' : '#FCA5A5'}`, borderRadius: 8, padding: '10px 12px', margin: '0 0 12px', fontSize: 13, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
      <span>{children}</span>
      {onClose && <button type="button" aria-label="Close" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 16 }}>×</button>}
    </div>
  );
}

/** The SEO score as a small badge; its worst checks on hover. */
function SeoBadge({ seo }: { seo: SeoScore }) {
  const todo = seo.checks.filter((c) => !c.ok).slice(0, 3).map((c) => c.words).join(' ');
  return (
    <span data-testid="seo-badge" title={todo || 'Everything checked is right.'} style={{ display: 'inline-block', minWidth: 34, textAlign: 'center', fontWeight: 700, fontSize: 12, color: '#fff', background: GRADE_COLOR[seo.grade], borderRadius: 999, padding: '2px 8px' }}>
      {seo.score}
    </span>
  );
}

/** A post opened to read: status, planned or publish date, landing page, address and the words. Edit and Details are separate buttons. */
function PostReader({ post, landing, domain, onBack, onEdit, onDetails }: { post: SitePost; landing: PostLanding | null; domain: string | null; onBack: () => void; onEdit: () => void; onDetails: () => void }) {
  const s = statusOf(post);
  const text = (post.excerpt || '').trim() || post.bodyHtml.replace(/<[^>]+>/g, ' ').replace(/s+/g, ' ').trim();
  const url = domain && landing && post.status === 'published' && !post.trashed && !isFuture(post.publishedAt) ? `https://${domain}/${landing.slug}/${post.slug}/` : null;
  return (
    <div className="wpp" data-testid="post-read-view">
      <button type="button" style={{ ...small, marginBottom: 12 }} onClick={onBack}>← All posts</button>
      <div className="wpp-head">
        <h1 className="wpp-title" data-testid="post-read-title">{post.title}</h1>
        <button type="button" className="abtn abtn-sky" style={{ minHeight: 44 }} data-testid="post-read-edit" title="Open this post in Website Studio" onClick={onEdit}>Edit</button>
        <button type="button" style={small} data-testid="post-read-details" onClick={onDetails}>Details</button>
      </div>
      <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 16px', fontSize: 14, margin: '0 0 16px' }}>
        <dt style={{ fontWeight: 600 }}>Status</dt><dd style={{ margin: 0, color: s.tone, fontWeight: 600 }} data-testid="post-read-status">{s.word}</dd>
        <dt style={{ fontWeight: 600 }}>{s.word === 'Scheduled' ? 'Goes live' : s.word === 'Published' ? 'Published' : 'Date'}</dt><dd style={{ margin: 0 }} data-testid="post-read-date">{longDay(post.publishedAt) || 'Not set'}</dd>
        <dt style={{ fontWeight: 600 }}>Landing page</dt><dd style={{ margin: 0 }}>{landing?.name ?? '--'}</dd>
        {url && <><dt style={{ fontWeight: 600 }}>Address</dt><dd style={{ margin: 0, overflowWrap: 'anywhere' }}><a href={url} target="_blank" rel="noreferrer">View on your website</a></dd></>}
      </dl>
      <Card title="What the post says">
        {text ? <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{text}</p> : <p style={{ margin: 0, fontSize: 14 }}>This post's words are built in Website Studio. Press Edit to open it there.</p>}
      </Card>
    </div>
  );
}

function statusOf(p: SitePost): { word: string; tone: string } {
  if (p.trashed) return { word: 'In the trash', tone: '#64748B' };
  if (p.status === 'draft') return { word: 'Draft', tone: '#B45309' };
  if (isFuture(p.publishedAt)) return { word: 'Scheduled', tone: '#0369A1' };
  return { word: 'Published', tone: '#15803D' };
}

type View = PostView;

export function PostsHub({ siteId, domain }: { siteId: string; domain: string | null }) {
  const phoneList = useIsPhone();
  const ops = useSiteOps();
  const [siteEnv] = useSiteEnv(siteId);
  const [data, setData] = useState<PostsState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [view, setView] = useState<View>('all');
  const [landingFilter, setLandingFilter] = useState('');
  const [typed, setTyped] = useState('');
  const [editing, setEditing] = useState<SitePost | 'new' | null>(null);
  // A title opens the post to read (Codex re-run, 7 Dec 2026); Edit (Website Studio) and Details (the words editor) are their own buttons.
  const [reading, setReading] = useState<SitePost | null>(null);
  /* + New post: set up the post, then Start your post, then Website Studio on
     its body (Brandon, 6 Nov 2026: "posts use the same flow"). Edit on a row
     opens the post's body in Website Studio; Details keeps the words editor,
     the date and Publish. */
  const [setup, setSetup] = useState(false);
  const [params, setParams] = useSearchParams();
  const target = studioTarget(params);
  // A page opens here too: the blog page with IDA's guide, from the "Create your blog page first" popup.
  const studioOn = target?.kind === 'post' || target?.kind === 'header' || target?.kind === 'footer' || target?.kind === 'page';
  const { ref: siteRef, name: businessName } = useSiteRef(siteId, siteEnv);
  const editBody = (postId: string) => setParams(openStudio(params, { kind: 'post', id: postId }), { replace: false });
  const [landingModal, setLandingModal] = useState<PostLanding | 'new' | null>(null);
  /* Brandon, walk 11 Nov 2026: "+New Posts with no landing page should trigger a popup that says create a
     landing page first." The button used to be disabled with only a hover tooltip, so a click did nothing. */
  const [needLanding, setNeedLanding] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // Only the newest read counts: a slow answer for the site you left must not replace (or blank) the site you are on.
  const readNo = useRef(0);
  const load = useCallback(async (keep: LandingChange | null = null) => {
    const mine = ++readNo.current;
    try { const s = await ops.postsState(siteId); if (mine === readNo.current) { setData(reconcileReload(s, keep)); setError(null); } } catch (e) { if (mine === readNo.current) setError((e as Error).message); }
  }, [ops, siteId]);
  /* A landing page saved or deleted: the card (N of M used, Bring posts over) follows the save's own answer
     at once; the reload after it only confirms (16 Nov 2026: the card kept "0 of 5 used" until a reload). */
  const landingChanged = (change: LandingChange | null) => { if (change) setData((d) => applyLandingChange(d, change)); void load(change); };
  useEffect(() => { setData(null); void load(); }, [load]);

  const landingById = useMemo(() => new Map((data?.landings ?? []).map((l) => [String(l.landingId).toLowerCase(), l])), [data]);
  const termById = useMemo(() => new Map((data?.terms ?? []).map((t) => [String(t.termId).toLowerCase(), t])), [data]);
  const counts = useMemo(() => {
    const ps = data?.posts ?? [];
    return postCounts(ps);
  }, [data]);
  const shown = useMemo(() => {
    const q = typed.trim().toLowerCase();
    return (data?.posts ?? []).filter((p) => postViewOf(p, view)
      && (!landingFilter || String(p.landingId).toLowerCase() === landingFilter)
      && (!q || p.title.toLowerCase().includes(q)));
  }, [data, view, landingFilter, typed]);

  /* Newsletter Studio's + New post (Newsletter from a post, 17 Nov 2026): ?newpost=newsletter&landing=<id>
     opens + New post on the Newsletters page; no landing page yet: the "Create your blog page first" popup. */
  const [setupLanding, setSetupLanding] = useState<string | null>(null);
  useEffect(() => {
    const np = params.get('newpost');
    if (!data || (np !== 'newsletter' && np !== 'blog')) return;
    // 17 Nov 2026 walk: the page first mounts on the site that was selected before, then on the site the link
    // names. Acting on the first mount used up the link there and the new mount showed the list, not + New post.
    const forSite = params.get('siteId');
    if (forSite && forSite.toLowerCase() !== String(siteId).toLowerCase()) return;
    const want = params.get('landing');
    const nl = data.landings.find((l) => (want ? String(l.landingId).toLowerCase() === want.toLowerCase() : l.kind === (np === 'blog' ? 'blog' : 'newsletter')));
    const next = new URLSearchParams(params); next.delete('newpost'); next.delete('landing');
    setParams(next, { replace: true });
    if (!data.landings.length) { setNeedLanding(true); return; }
    setSetupLanding(nl?.landingId ?? null);
    setSetup(true);
  }, [data, params, setParams, siteId]);
  const backToPost = params.get('back') === 'post';
  const studio = (
    <DesignBuilderDoor target={studioOn ? target : null} media={null} siteKey={builderSiteKey(siteId, siteEnv)} siteId={siteId} env={siteEnv} domain={domain}
      guideOn={target?.kind === 'page' ? params.get('guide') : null}
      // The guide's Back to your post: out of the Studio, straight into + New post on the blog page just made.
      onBackToPost={target?.kind === 'page' && backToPost ? () => { setParams(closeStudio(params), { replace: false }); void load().then(() => setSetup(true)); } : null}
      // RR-a2.3 (28 Nov 2026): Back returns to where you came from. From + New post's blog page guide that is
      // your post (+ New post on the blog page, the same place Back to your post goes) once the blog page is made,
      // or the "Your posts need a blog page" question again while it is not (clicked 29 Nov: + New post with no
      // blog page had nowhere to put the post); from anywhere else, the Posts list.
      onClose={() => {
        setParams(closeStudio(params), { replace: false });
        if (target?.kind === 'page' && backToPost) {
          void ops.postsState(siteId).then((s) => { setData(s); if (s.landings.length) setSetup(true); else setNeedLanding(true); }, () => { void load(); });
        } else void load();
      }}
      onEditPart={(k, id) => setParams(openStudio(params, { kind: k, id }, target), { replace: false })} />
  );
  /* D-PREWALK-DP-STEP-P2 (29 Nov 2026): the box promises the address the one click will really use, read from
     the website's design when the box opens (blogPageAddress: the blog page started before, else a free address). */
  const [blogSlug, setBlogSlug] = useState<string | null>(null);
  useEffect(() => {
    if (!needLanding) return;
    let live = true;
    setBlogSlug(null);
    const slugs = (data?.landings ?? []).map((l) => l.slug);
    openSiteDesign(ops, blogStore(), siteRef).then((o) => {
      if (!live) return;
      const site = o.state === 'account' || o.state === 'pending' ? o.site : null;
      setBlogSlug(blogPageAddress(site ?? startingSite(businessName), slugs));
    }, () => { if (live) setBlogSlug(null); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needLanding, siteId]);
  /**
   * RR-a2.1 (28 Nov 2026): the first post in one click. IDA makes the blog page with its own suggestions (the
   * guide's "Use all my suggestions", design/blogPage.ts oneClickBlogPage), saves it with your website, makes
   * the landing page, then opens + New post on it. The guide stays as "Let me choose the look" (startBlogPage).
   */
  const makeBlogAndPost = async () => {
    setBusy('oneclick'); setError(null);
    try {
      const slugs = (data?.landings ?? []).map((l) => l.slug);
      let made: ReturnType<typeof oneClickBlogPage> | null = null;
      await changeSiteDesign(ops, blogStore(), siteRef, (cur) => {
        const base = cur ?? startingSite(businessName);
        made = oneClickBlogPage(base, slugs, blogFacts(base, data, businessName, null));
        return made.site;
      });
      const m = made as ReturnType<typeof oneClickBlogPage> | null;
      if (!m) throw new Error('the blog page was not made');
      const saved = await saveBlogPage(ops, siteId, data, { landingId: null, name: m.name, slug: m.slug, kind: 'blog', look: m.look, categories: [], tags: [] });
      setNeedLanding(false);
      setNote(`Your blog page is ready at /${saved.slug}/, with IDA's suggestions. Change its look any time: Website > Pages, open Blog, select the posts, then Set up with IDA.`);
      await load();
      setSetupLanding(saved.landingId);
      setSetup(true);
    } catch (e) {
      setError(`Your blog page was not made: ${(e as Error).message || 'try again'}. Nothing else changed.`);
    } finally { setBusy(null); }
  };
  /**
   * The popup's Create your blog page (approved 12 Nov 2026): Website Studio on
   * a new blog page with the Posts widget placed and IDA's guide open on it. A
   * blog page started before and not made yet is opened again, never a second.
   */
  const startBlogPage = async () => {
    setBusy('blog'); setError(null);
    try {
      let made = { pageId: '', widgetId: '' };
      const slugs = (data?.landings ?? []).map((l) => l.slug);
      await changeSiteDesign(ops, blogStore(), siteRef, (cur) => {
        const r = ensureBlogPage(cur ?? startingSite(businessName), slugs);
        made = { pageId: r.pageId, widgetId: r.widgetId };
        return r.site;
      });
      setNeedLanding(false);
      setParams(openBlogGuide(params, made.pageId, made.widgetId, true), { replace: false });
    } catch (e) {
      setError(`Your blog page was not started: ${(e as Error).message || 'try again'}.`);
    } finally { setBusy(null); }
  };
  if (setup && data) {
    return (
      <PostSetup siteId={siteId} env={siteEnv} state={data} domain={domain} initialLanding={setupLanding}
        onCancel={() => { setSetup(false); setSetupLanding(null); }}
        onMade={(postId, said) => { setSetup(false); setSetupLanding(null); if (said) setNote(said); void load(); editBody(postId); }}
        onSaved={(said) => { setSetup(false); setSetupLanding(null); setNote(said); void load(); }} />
    );
  }
  if (editing) {
    return (
      <PostEditor
        siteId={siteId}
        state={data!}
        post={editing === 'new' ? null : editing}
        domain={domain}
        onClose={(msg) => { setEditing(null); if (msg) setNote(msg); void load(); }}
      />
    );
  }
  if (!data && !error) return <Loading message="Reading your posts…" onRetry={() => { void load(); }} />;
  if (reading && data) {
    return (
      <PostReader post={reading} landing={data.landings.find((l) => String(l.landingId).toLowerCase() === String(reading.landingId).toLowerCase()) ?? null} domain={domain}
        onBack={() => setReading(null)} onEdit={() => { const id = String(reading.postId); setReading(null); editBody(id); }} onDetails={() => { const p = reading; setReading(null); setEditing(p); }} />
    );
  }

  const limit = data?.landingLimit ?? null;
  const landings = data?.landings ?? [];
  const atLimit = limit != null && landings.length >= limit;
  const liveUrl = (p: SitePost) => {
    const l = landingById.get(String(p.landingId).toLowerCase());
    return domain && l && p.status === 'published' && !p.trashed && !isFuture(p.publishedAt) ? `https://${domain}/${l.slug}/${p.slug}/` : null;
  };
  const trash = async (p: SitePost, t: boolean) => {
    setBusy(p.postId); setError(null);
    try {
      await ops.trashPost(siteId, p.postId, t);
      setNote(t ? `"${p.title}" is in the trash. It comes off your website the next time you publish.` : `"${p.title}" is back.`);
      await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  };

  return (
    <div className="wpp" data-testid="posts-hub">
      {studio}
      <SitePublishBar siteId={siteId} env={siteEnv} />
      {error && <Note tone="bad" onClose={() => setError(null)}>{error}</Note>}
      {note && <Note tone="good" onClose={() => setNote(null)}>{note}</Note>}
      {/* AI hand-off batches (16 Nov 2026): ?batch=<id> from the Needs you card shows that batch's blog drafts here. */}
      <HandoffHomeBar home="blog_post" onOpen={(id) => { const p = (data?.posts ?? []).find((x) => String(x.postId).toLowerCase() === id.toLowerCase()); if (p) setEditing(p); else editBody(id); }} />

      {/* RR-a2.2 (28 Nov 2026): the base header: the primary right-most, "Bring posts over from WordPress" under More
          (on every site with a landing page, as before). */}
      <div className="wpp-head">
        <h1 className="wpp-title">Posts</h1>
        <button type="button" style={{ ...small, minHeight: 44 }} onClick={() => setTermsOpen(true)}>Categories &amp; tags</button>
        {landings.length > 0 && (
          <HeaderMoreMenu tour="posts-more" style={{ ...small, minHeight: 44 }} items={[
            { key: 'import', label: 'Bring posts over from WordPress', tour: 'posts-import', onClick: () => setImportOpen(true) },
          ]} />
        )}
        <button type="button" className="abtn abtn-sky" style={{ minHeight: 44 }} data-tour="posts-new" onClick={() => (landings.length ? setSetup(true) : setNeedLanding(true))}>+ New post</button>
      </div>
      {phoneList && <PostsSiteLine domain={domain} />}
      {phoneList && <div role="note" data-testid="posts-phone-note" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', borderRadius: 8, padding: '10px 12px', margin: '0 0 12px', fontSize: 13 }}>{PHONE_POST_WORDS}</div>}

      <Card title="Landing pages" subtitle={`Where your posts live on your website.${limit != null ? ` ${landings.length} of ${limit} used.` : ''}`} action={
        <button type="button" style={small} disabled={atLimit} title={atLimit ? (limit === 0 ? 'Landing pages come with ARION Standard and up.' : `Your plan has ${limit} landing page${limit === 1 ? '' : 's'}.`) : undefined} onClick={() => setLandingModal('new')}>New landing page</button>
      }>
        {atLimit && <p style={{ ...hint, margin: '0 0 10px' }}>{limit === 0 ? 'Landing pages come with ARION Standard and up.' : `Your plan has ${limit} landing page${limit === 1 ? '' : 's'}, and ${limit === 1 ? 'it is' : 'they are all'} in use.`}</p>}
        {landings.length === 0 ? (
          <p style={{ fontSize: 14, margin: 0 }}>No landing page yet. Make one (a blog, a newsletter or a portfolio), then write your first post on it.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }} data-testid="landing-pages">
            {landings.map((l) => (
              <div key={l.landingId} style={{ border: '1px solid var(--border, #E2E8F0)', borderRadius: 10, padding: 14, display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <strong style={{ fontSize: 15 }}>{l.name}</strong>
                  <span style={{ fontSize: 11, fontWeight: 700, background: '#EFF6FF', color: '#1D4ED8', borderRadius: 4, padding: '2px 8px' }}>{KIND_WORDS[l.kind]}</span>
                </div>
                <code style={{ fontSize: 12 }}>/{l.slug}/</code>
                <span style={hint}>{l.posts ?? 0} post{l.posts === 1 ? '' : 's'}</span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" style={small} onClick={() => setLandingModal(l)}>Edit</button>
                  <button type="button" style={small} onClick={() => { setLandingFilter(String(l.landingId).toLowerCase()); setView('all'); }}>Show its posts</button>
                  {domain && <a style={{ ...small, textDecoration: 'none' }} href={`https://${domain}/${l.slug}/`} target="_blank" rel="noreferrer">View</a>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Posts">
        <div className="wpp-bar">
          <ul className="wpp-status">
            {POSTS_VIEWS.filter(([v]) => (v !== 'trash' || counts.trash > 0 || view === 'trash')).map(([v, w], i, arr) => (
              <li key={v}>
                <button type="button" className={`wpp-statuslink${view === v ? ' is-on' : ''}`} aria-current={view === v ? 'true' : undefined} onClick={() => setView(v)}>
                  {w} <span className="wpp-n">({counts[v]})</span>
                </button>
                {i < arr.length - 1 && <span className="wpp-sep">|</span>}
              </li>
            ))}
          </ul>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label className="wpp-sr" htmlFor="posts-landing">Landing page</label>
            <select id="posts-landing" value={landingFilter} onChange={(e) => setLandingFilter(e.target.value)} style={{ ...field, width: 'auto' }}>
              <option value="">Every landing page</option>
              {landings.map((l) => <option key={l.landingId} value={String(l.landingId).toLowerCase()}>{l.name}</option>)}
            </select>
            <label className="wpp-sr" htmlFor="posts-search">Search posts</label>
            <input id="posts-search" type="search" data-tour="posts-search" placeholder="Search posts" value={typed} onChange={(e) => setTyped(e.target.value)} style={{ ...field, width: 200 }} />
          </div>
        </div>
        {shown.length === 0 ? (
          <p style={{ fontSize: 14 }}>{view === 'trash' ? 'The trash is empty.' : view === 'scheduled' && !typed.trim() && !landingFilter ? 'No posts are scheduled on this website.' : data?.posts.length ? 'No post matches.' : 'No posts yet.'}</p>
        ) : (
          phoneList ? (
          <ul data-testid="posts-cards" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
            {shown.map((p) => {
              const s = statusOf(p);
              const url = liveUrl(p);
              return (
                <li key={p.postId} data-testid="post-row" style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px', background: '#fff' }}>
                  {p.trashed ? <strong style={{ fontSize: 14 }}>{p.title}</strong> : <button type="button" data-testid="post-title" onClick={() => setReading(p)} style={{ background: 'none', border: 'none', padding: 0, color: '#0369A1', fontWeight: 600, cursor: 'pointer', textAlign: 'left', fontSize: 14 }}>{p.title}</button>}
                  {p.source === 'wordpress' && <span style={{ ...hint, marginLeft: 6 }}>(from WordPress)</span>}
                  <div style={{ fontSize: 12, margin: '4px 0 8px', color: '#475569' }}>
                    <span style={{ color: s.tone, fontWeight: 600 }}>{s.word}</span>{' · '}{longDay(p.publishedAt) || '--'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {p.trashed
                      ? <button type="button" style={small} disabled={busy === p.postId} onClick={() => void trash(p, false)}>Restore</button>
                      : (
                        <>
                          <button type="button" style={small} data-testid="post-edit" title="Open the post's body in Website Studio" onClick={() => editBody(String(p.postId))}>Edit</button>
                          <button type="button" style={small} data-testid="post-details" title="Title, address, date, picture, categories, tags and search words" onClick={() => setEditing(p)}>Details</button>
                          {url && <a style={{ ...small, textDecoration: 'none' }} href={url} target="_blank" rel="noreferrer">View</a>}
                          <button type="button" style={small} disabled={busy === p.postId} onClick={() => void trash(p, true)}>Trash</button>
                        </>
                      )}
                  </div>
                </li>
              );
            })}
          </ul>
          ) : (
          <div className="wpp-scroll">
          <table className="data-table wpp-table" data-testid="posts-table">
            <thead><tr><th>Title</th><th>Landing page</th><th>Categories</th><th>Status</th><th title="Our SEO check, out of 100">SEO</th><th>Date</th><th><span className="wpp-sr">Actions</span></th></tr></thead>
            <tbody>
              {shown.map((p) => {
                const s = statusOf(p);
                const url = liveUrl(p);
                const cats = p.termIds.map((id) => termById.get(String(id).toLowerCase())).filter((t): t is SiteTerm => !!t && t.kind === 'category');
                return (
                  <tr key={p.postId} data-testid="post-row">
                    <td>
                      {p.trashed ? <strong>{p.title}</strong> : <button type="button" data-testid="post-title" onClick={() => setReading(p)} style={{ background: 'none', border: 'none', padding: 0, color: '#0369A1', fontWeight: 600, cursor: 'pointer', textAlign: 'left', fontSize: 14 }}>{p.title}</button>}
                      {p.source === 'wordpress' && <span style={{ ...hint, marginLeft: 6 }}>(from WordPress)</span>}
                    </td>
                    <td>{landingById.get(String(p.landingId).toLowerCase())?.name ?? '--'}</td>
                    <td>{cats.map((c) => c.name).join(', ') || '--'}</td>
                    <td><span style={{ color: s.tone, fontWeight: 600 }}>{s.word}</span></td>
                    <td><SeoBadge seo={scoreSeo(postSeoFacts(p))} /></td>
                    <td>{longDay(p.publishedAt) || '--'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {p.trashed
                        ? <button type="button" style={small} disabled={busy === p.postId} onClick={() => void trash(p, false)}>Restore</button>
                        : (
                          <>
                            <button type="button" style={small} data-testid="post-edit" data-tour="posts-row-edit" title="Open the post's body in Website Studio" onClick={() => editBody(String(p.postId))}>Edit</button>{' '}
                            <button type="button" style={small} data-testid="post-details" title="Title, address, date, picture, categories, tags and search words" onClick={() => setEditing(p)}>Details</button>{' '}
                            {url && <><a style={{ ...small, textDecoration: 'none' }} href={url} target="_blank" rel="noreferrer">View</a>{' '}</>}
                            <button type="button" style={small} disabled={busy === p.postId} onClick={() => void trash(p, true)}>Trash</button>
                          </>
                        )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          )
        )}
      </Card>

      {needLanding && (
        <IadmModal open product="arion" size="confirm" title={limit === 0 ? 'Create your blog page first' : NEED_BLOG_WORDS.title} onClose={() => setNeedLanding(false)} footer={
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', width: '100%' }} data-testid="need-landing">
            <button type="button" style={small} onClick={() => setNeedLanding(false)}>Not now</button>
            {limit === 0
              ? <a className="abtn abtn-sky" href="/app/settings/plan-pricing">See plans</a>
              : (
                <>
                  {/* The 4-step guide, kept (RR-a2.1): Website Studio on the blog page with IDA's guide open. */}
                  <button type="button" style={small} data-testid="need-landing-create" data-tour="posts-choose-look" disabled={!!busy} onClick={() => { void startBlogPage(); }}>{busy === 'blog' ? 'Opening Website Studio…' : NEED_BLOG_WORDS.choose}</button>
                  <button type="button" className="abtn abtn-sky" data-testid="need-landing-oneclick" data-tour="posts-make-blog" disabled={!!busy} onClick={() => { void makeBlogAndPost(); }}>{busy === 'oneclick' ? 'Making your blog page…' : NEED_BLOG_WORDS.make}</button>
                </>
              )}
          </div>
        }>
          <p style={{ fontSize: 14, margin: 0, padding: '16px 20px', lineHeight: 1.6 }}>
            {limit === 0
              ? 'Posts live on a blog page on your website. Blog pages come with ARION Standard and up.'
              : NEED_BLOG_WORDS.body(domain, blogSlug)}
          </p>
        </IadmModal>
      )}
      {landingModal && <LandingModal siteId={siteId} landing={landingModal === 'new' ? null : landingModal} onClose={(msg, change) => { setLandingModal(null); if (msg) setNote(msg); landingChanged(change ?? null); }} />}
      {termsOpen && data && <TermsModal siteId={siteId} terms={data.terms} onChanged={load} onClose={() => setTermsOpen(false)} />}
      {importOpen && <ImportModal siteId={siteId} landings={landings} domain={domain} onClose={(msg) => { setImportOpen(false); if (msg) setNote(msg); void load(); }} />}
    </div>
  );
}

/* ── A landing page ─────────────────────────────────────────────────────── */

function LandingModal({ siteId, landing, onClose }: { siteId: string; landing: PostLanding | null; onClose: (msg?: string, change?: LandingChange) => void }) {
  const ops = useSiteOps();
  const [name, setName] = useState(landing?.name ?? '');
  const [slug, setSlug] = useState(landing?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!landing);
  const [kind, setKind] = useState<LandingKind>(landing?.kind ?? 'blog');
  const [intro, setIntro] = useState(landing?.intro ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const address = slugTouched ? slug : slugOf(name);

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const body = { name, slug: address, kind, intro: intro || null };
      const made = landing ? await ops.updateLanding(siteId, landing.landingId, body) : await ops.createLanding(siteId, body);
      const saved: PostLanding = { landingId: made?.landingId ?? landing?.landingId ?? '', name, slug: address, kind, intro: intro || null, look: landing?.look ?? null, posts: landing?.posts };
      onClose(landing ? `"${name}" is saved.` : `"${name}" is ready at /${address}/. Write its first post with New post.`, saved.landingId ? { saved } : undefined);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!landing) return;
    setBusy(true); setError(null);
    try { await ops.deleteLanding(siteId, landing.landingId); onClose(`"${landing.name}" is deleted.`, { deleted: landing.landingId }); } catch (e) { setError((e as Error).message); setConfirmDelete(false); } finally { setBusy(false); }
  };

  return (
    <IadmModal open product="arion" size="nav" title={landing ? 'Edit landing page' : 'New landing page'} onClose={() => onClose()} footer={
      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', width: '100%' }}>
        <span>
          {landing && !confirmDelete && <button type="button" style={small} onClick={() => setConfirmDelete(true)}>Delete</button>}
          {landing && confirmDelete && (
            <span style={{ fontSize: 13 }}>Delete &quot;{landing.name}&quot;? <button type="button" style={{ ...small, borderColor: '#DC2626', color: '#B91C1C' }} disabled={busy} onClick={() => void remove()}>Yes, delete</button> <button type="button" style={small} onClick={() => setConfirmDelete(false)}>No</button></span>
          )}
        </span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button type="button" style={small} onClick={() => onClose()}>Cancel</button>
          <button type="button" className="abtn abtn-sky" disabled={busy || !name.trim()} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</button>
        </span>
      </div>
    }>
      <div style={{ display: 'grid', gap: 12, padding: 4 }} data-testid="landing-modal">
        {error && <Note tone="bad">{error}</Note>}
        <label style={label}>Name<input style={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your post list name" /></label>
        <label style={label}>Address on your website
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={hint}>/</span><input style={field} value={address} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} /><span style={hint}>/</span></span>
        </label>
        <label style={label}>Kind
          <select style={field} value={kind} onChange={(e) => setKind(e.target.value as LandingKind)}>
            <option value="blog">Blog</option><option value="newsletter">Newsletter</option><option value="portfolio">Portfolio</option>
          </select>
        </label>
        <label style={label}>A line about it <span style={hint}>Shown at the top of the landing page.</span>
          <textarea style={{ ...field, minHeight: 70 }} value={intro} onChange={(e) => setIntro(e.target.value)} />
        </label>
      </div>
    </IadmModal>
  );
}

/* ── Categories & tags ──────────────────────────────────────────────────── */

function TermsModal({ siteId, terms, onChanged, onClose }: { siteId: string; terms: SiteTerm[]; onChanged: () => Promise<void>; onClose: () => void }) {
  const ops = useSiteOps();
  const [adding, setAdding] = useState<Record<'category' | 'tag', string>>({ category: '', tag: '' });
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); await onChanged(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  const column = (kind: 'category' | 'tag') => {
    const list = terms.filter((t) => t.kind === kind);
    const word = kind === 'category' ? 'Categories' : 'Tags';
    return (
      <div style={{ display: 'grid', gap: 8, alignContent: 'start' }} data-testid={`terms-${kind}`}>
        <h3 style={{ margin: 0, fontSize: 15 }}>{word}</h3>
        <form style={{ display: 'flex', gap: 6 }} onSubmit={(e) => { e.preventDefault(); const name = adding[kind].trim(); if (name) void act(async () => { await ops.createTerm(siteId, { kind, name }); setAdding((a) => ({ ...a, [kind]: '' })); }); }}>
          <label className="wpp-sr" htmlFor={`add-${kind}`}>New {kind}</label>
          <input id={`add-${kind}`} style={field} placeholder={kind === 'category' ? 'New category' : 'New tag'} value={adding[kind]} onChange={(e) => setAdding((a) => ({ ...a, [kind]: e.target.value }))} />
          <button type="submit" style={small} disabled={busy || !adding[kind].trim()}>Add</button>
        </form>
        {list.length === 0 && <p style={{ ...hint, margin: 0 }}>None yet.</p>}
        {list.map((t) => (
          <div key={t.termId} style={{ display: 'flex', gap: 6, alignItems: 'center', borderBottom: '1px solid var(--border, #E2E8F0)', padding: '6px 0' }}>
            {renaming?.id === t.termId ? (
              <form style={{ display: 'flex', gap: 6, flex: 1 }} onSubmit={(e) => { e.preventDefault(); void act(async () => { await ops.updateTerm(siteId, t.termId, { kind, name: renaming.name, description: t.description }); setRenaming(null); }); }}>
                <input aria-label={`New name for ${t.name}`} style={field} value={renaming.name} onChange={(e) => setRenaming({ id: t.termId, name: e.target.value })} autoFocus />
                <button type="submit" style={small} disabled={busy || !renaming.name.trim()}>Save</button>
                <button type="button" style={small} onClick={() => setRenaming(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <span style={{ flex: 1, fontSize: 14 }}>{t.name} <span style={hint}>({t.posts} post{t.posts === 1 ? '' : 's'})</span></span>
                {deleting === t.termId ? (
                  <span style={{ fontSize: 12 }}>Delete? <button type="button" style={{ ...small, borderColor: '#DC2626', color: '#B91C1C' }} disabled={busy} onClick={() => void act(async () => { await ops.deleteTerm(siteId, t.termId); setDeleting(null); })}>Yes</button> <button type="button" style={small} onClick={() => setDeleting(null)}>No</button></span>
                ) : (
                  <>
                    <button type="button" style={small} onClick={() => setRenaming({ id: t.termId, name: t.name })}>Rename</button>
                    <button type="button" style={small} onClick={() => setDeleting(t.termId)}>Delete</button>
                  </>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <IadmModal open product="arion" size="info" title="Categories & tags" subtitle="A post can have several of each. Deleting one keeps its posts." onClose={onClose}>
      <div data-testid="terms-modal" style={{ display: 'grid', gap: 12, padding: 4 }}>
        {error && <Note tone="bad">{error}</Note>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {column('category')}
          {column('tag')}
        </div>
      </div>
    </IadmModal>
  );
}

/* ── Bring posts over from WordPress ────────────────────────────────────── */

function ImportModal({ siteId, landings, domain, onClose }: { siteId: string; landings: PostLanding[]; domain: string | null; onClose: (msg?: string) => void }) {
  const ops = useSiteOps();
  const [landingId, setLandingId] = useState(landings[0]?.landingId ?? '');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try {
      const r = await ops.importWordPress(siteId, landingId, address.trim() || undefined);
      const l = landings.find((x) => x.landingId === landingId);
      onClose(r.found === 0
        ? `${r.from} has no published posts to bring over.`
        : `${r.imported} post${r.imported === 1 ? '' : 's'} brought over to ${l?.name ?? 'the landing page'}${r.skipped ? ` (${r.skipped} already here)` : ''}${r.pictures ? `, with ${r.pictures} picture${r.pictures === 1 ? '' : 's'}` : ''}.${r.picturesMissed ? ` ${r.picturesMissed} picture${r.picturesMissed === 1 ? '' : 's'} could not be copied and still point at the WordPress site.` : ''}${r.redirects ? ` ${r.redirects} old WordPress address${r.redirects === 1 ? ' now goes' : 'es now go'} to ${r.redirects === 1 ? 'its post' : 'their posts'} (SEO, Redirects).` : ''}${r.filesLeft ? ` ${r.filesLeft} link${r.filesLeft === 1 ? '' : 's'} in the posts still open${r.filesLeft === 1 ? 's' : ''} a file on the WordPress site.` : ''} They go on your website the next time you publish.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <IadmModal open product="arion" size="nav" title="Bring posts over from WordPress" onClose={() => onClose()} footer={
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', width: '100%' }}>
        <button type="button" style={small} onClick={() => onClose()}>Cancel</button>
        <button type="button" className="abtn abtn-sky" disabled={busy || !landingId} onClick={() => void run()}>{busy ? 'Bringing them over…' : 'Bring them over'}</button>
      </div>
    }>
      <div style={{ display: 'grid', gap: 12, padding: 4 }} data-testid="import-modal">
        <p style={{ fontSize: 14, margin: 0 }}>Every published post on your WordPress website is copied here, with its categories, tags, date and pictures. Nothing on WordPress changes. Bringing them over twice never makes a post twice.</p>
        {error && <Note tone="bad">{error}</Note>}
        <label style={label}>Put them on
          <select style={field} value={landingId} onChange={(e) => setLandingId(e.target.value)}>
            {landings.map((l) => <option key={l.landingId} value={l.landingId}>{l.name} (/{l.slug}/)</option>)}
          </select>
        </label>
        <label style={label}>WordPress website <span style={hint}>Leave empty for {domain || 'your website'}.</span>
          <input style={field} value={address} placeholder={domain ? `https://${domain}` : 'https://'} onChange={(e) => setAddress(e.target.value)} />
        </label>
      </div>
    </IadmModal>
  );
}

/* ── The editor ─────────────────────────────────────────────────────────── */

export function NamesInput({ id, names, setNames, known, placeholder }: { id: string; names: string[]; setNames: (n: string[]) => void; known: string[]; placeholder: string }) {
  const [typed, setTyped] = useState('');
  const add = (raw: string) => {
    const n = raw.trim();
    if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) setNames([...names, n]);
    setTyped('');
  };
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {names.map((n) => (
          <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F1F5F9', borderRadius: 999, padding: '2px 4px 2px 10px', fontSize: 13 }}>
            {n}<button type="button" aria-label={`Remove ${n}`} onClick={() => setNames(names.filter((x) => x !== n))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, lineHeight: 1, padding: '0 4px' }}>×</button>
          </span>
        ))}
      </div>
      <input id={id} list={`${id}-known`} style={field} value={typed} placeholder={placeholder}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(typed); } }}
        onBlur={() => { if (typed.trim()) add(typed); }} />
      <datalist id={`${id}-known`}>{known.filter((k) => !names.includes(k)).map((k) => <option key={k} value={k} />)}</datalist>
    </div>
  );
}

function PostEditor({ siteId, state, post, domain, onClose }: { siteId: string; state: PostsState; post: SitePost | null; domain: string | null; onClose: (msg?: string) => void }) {
  const ops = useSiteOps();
  const mediaBase = `${String(import.meta.env.VITE_ARION_API_BASE_URL || '').replace(/\/$/, '')}/public/site-media/${siteId}`;
  const [full, setFull] = useState<SitePost | null>(post ? null : ({} as SitePost));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const termName = useMemo(() => new Map(state.terms.map((t) => [String(t.termId).toLowerCase(), t])), [state]);
  // How the words arrived (typed or pasted), sent with the save (lib/textEntry.ts; Terms "IDA Learning").
  const textEntry = useTextEntry();

  const [f, setF] = useState<PostInput & { slugTouched: boolean }>({
    landingId: state.landings[0]?.landingId ?? '', title: '', slug: '', excerpt: '', bodyHtml: '', image: null, status: 'draft', publishedAt: null,
    authorName: '', seoTitle: '', seoDescription: '', focusKeyword: '', noindex: false, categories: [], tags: [], slugTouched: false,
  });
  useEffect(() => {
    if (!post) return;
    ops.getPost(siteId, post.postId).then((p) => {
      setFull(p);
      const names = (kind: 'category' | 'tag') => p.termIds.map((id) => termName.get(String(id).toLowerCase())).filter((t) => t && t.kind === kind).map((t) => t!.name);
      setF({
        landingId: p.landingId, title: p.title, slug: p.slug, excerpt: p.excerpt ?? '', bodyHtml: p.bodyHtml, image: p.image, status: p.status, publishedAt: p.publishedAt,
        authorName: p.authorName ?? '', seoTitle: p.seoTitle ?? '', seoDescription: p.seoDescription ?? '', focusKeyword: p.focusKeyword ?? '', noindex: p.noindex,
        categories: names('category'), tags: names('tag'), slugTouched: true,
      });
    }).catch((e) => setError((e as Error).message));
  }, [ops, siteId, post, termName]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const address = f.slugTouched ? (f.slug || '') : slugOf(f.title);
  const landing = state.landings.find((l) => l.landingId === f.landingId);
  const known = (kind: 'category' | 'tag') => state.terms.filter((t) => t.kind === kind).map((t) => t.name);
  const shownImage = f.image?.src?.startsWith('/media/') ? `${mediaBase}${f.image.src}` : f.image?.src;
  const seo = scoreSeo(postSeoFacts({ ...f, slug: address, design: full?.design ?? post?.design ?? null }));
  // A post on the Newsletters page is an issue (Newsletter from a post, 17 Nov 2026): its box, and
  // Save draft / Publish with the newsletter.
  const nl = newsletterLandingOf(state.landings, f.landingId);
  const npost = useNewsletterPost();
  const [box, setBox] = useState<ForPost | null>(null);
  const [boxError, setBoxError] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  useEffect(() => {
    if (!nl) { setBox(null); return; }
    npost.box(post ? { postId: post.postId, source: post.source, sourceRef: post.sourceRef ?? null } : null).then((b) => { setBox(b); setBoxError(null); }, (e) => setBoxError((e as Error).message));
  }, [nl?.landingId, post?.postId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (status: 'draft' | 'published') => {
    setBusy(true); setError(null);
    try {
      const { slugTouched: _t, ...rest } = f;
      const typedOrPasted = textEntry.read();
      const body: PostInput = { ...rest, slug: address, status, excerpt: f.excerpt || null, authorName: f.authorName || null, seoTitle: f.seoTitle || null, seoDescription: f.seoDescription || null, focusKeyword: f.focusKeyword || null, ...(typedOrPasted ? { textEntry: typedOrPasted } : {}) };
      const saved = post ? await ops.updatePost(siteId, post.postId, body) : await ops.createPost(siteId, body);
      if (nl) {
        // The issue follows its post: Save draft = a Draft issue; Publish with the newsletter = the website now, the issue Published.
        try {
          if (status === 'published') { onClose(await npost.publishWithNewsletter(siteId, domain, saved, nl, state.terms)); return; }
          const out = await npost.sync(siteId, domain, await ops.getPost(siteId, saved.postId), nl);
          onClose(out.skipped === 'sent'
            ? `"${saved.title}" is saved as a draft. Issue #${out.row?.issue_number} was already sent, so its email does not change.`
            : `"${saved.title}" is saved as a draft. Issue #${out.row?.issue_number} stays a Draft in Newsletter Studio.`);
        } catch (e) { onClose(`"${saved.title}" is saved. Newsletter Studio did not take its issue: ${(e as Error).message || 'try again'}.`); }
        return;
      }
      const live = saved.status === 'published' && !isFuture(saved.publishedAt);
      onClose(status === 'draft'
        ? `"${saved.title}" is saved as a draft.`
        : live
          ? `"${saved.title}" is published. ${goesLiveWords({ scheduled: state.scheduledPublish === true, live, publishedAt: saved.publishedAt, studio: state.websiteStudio !== false })}`
          : `"${saved.title}" is scheduled${state.scheduledPublish === true ? '' : ` for ${longDay(saved.publishedAt)}`}. ${goesLiveWords({ scheduled: state.scheduledPublish === true, live, publishedAt: saved.publishedAt, studio: state.websiteStudio !== false })}`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const issueId = box?.issue?.id ?? null;
  const sendTest = issueId ? () => { setTesting('…'); npost.sendTest(issueId).then((m) => setTesting(m), (e) => setTesting((e as Error).message)); } : null;

  if (!full) return <Loading message="Opening the post…" />;
  return (
    <div data-testid="post-editor" {...textEntry.capture}>
      <button type="button" onClick={() => onClose()} style={{ ...small, display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 12 }}><ChevronLeft size={14} /> All posts</button>
      {error && <Note tone="bad" onClose={() => setError(null)}>{error}</Note>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }} className="post-editor-grid">
        <div style={{ display: 'grid', gap: 12, flex: '1 1 460px', minWidth: 0 }}>
          <label className="wpp-sr" htmlFor="post-title">Title</label>
          <input id="post-title" style={{ ...field, fontSize: 22, fontWeight: 700, minHeight: 52 }} placeholder="Add a title" value={f.title} onChange={(e) => set('title', e.target.value)} />
          <div style={{ ...hint, display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <span>Address: {domain || ''}/{landing?.slug ?? '…'}/</span>
            <input aria-label="Address of this post" value={address} onChange={(e) => setF((x) => ({ ...x, slug: e.target.value, slugTouched: true }))} style={{ ...field, flex: '1 1 160px', width: 'auto', minHeight: 30, padding: '2px 8px', fontSize: 12 }} />
            <span>/</span>
          </div>
          {full.design?.sections?.length
            ? <p data-testid="post-body-in-studio" style={{ ...hint, border: '1px dashed var(--border, #CBD5E1)', borderRadius: 8, padding: 12, margin: 0 }}>This post's body is built in Website Studio. Edit (on the list of posts) opens it there.</p>
            : <PostBodyEditor key={full.postId ?? 'new'} value={f.bodyHtml} mediaBase={mediaBase} onChange={(html) => set('bodyHtml', html)} />}
          <Card title="Search engines" action={<SeoBadge seo={seo} />}>
            <div style={{ display: 'grid', gap: 10 }}>
              <details data-testid="seo-checks" open={seo.score < 80}>
                <summary style={{ cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>SEO check: {seo.score} out of 100{seo.noindex ? ' (kept out of search engines)' : ''}</summary>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, display: 'grid', gap: 4 }}>
                  {seo.checks.map((c) => <li key={c.id} style={{ color: c.ok ? '#15803D' : '#92400E' }}>{c.ok ? 'Done: ' : 'To do: '}{c.words}</li>)}
                </ul>
              </details>
              <label style={label}>Title in search results <span style={hint}>Empty: the post&apos;s title.</span><input style={field} value={f.seoTitle ?? ''} onChange={(e) => set('seoTitle', e.target.value)} /></label>
              <label style={label}>Description in search results <span style={hint}>Empty: the summary. About 155 characters ({(f.seoDescription ?? '').length} now).</span><textarea style={{ ...field, minHeight: 60 }} value={f.seoDescription ?? ''} onChange={(e) => set('seoDescription', e.target.value)} /></label>
              <label style={label}>The search it should be found for<input style={field} value={f.focusKeyword ?? ''} onChange={(e) => set('focusKeyword', e.target.value)} placeholder="lawn care tips" /></label>
              <label style={{ ...label, display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400 }}><input type="checkbox" checked={!!f.noindex} onChange={(e) => set('noindex', e.target.checked)} /> Keep this post out of search engines</label>
            </div>
          </Card>
        </div>
        <div style={{ display: 'grid', gap: 12, flex: '1 1 280px', maxWidth: 380, minWidth: 0 }}>
          <Card title="Publish">
            <div style={{ display: 'grid', gap: 10 }}>
              <span style={hint}>Now: {post ? statusOf(full).word : 'New, not saved'}</span>
              <label style={label}>Date <span style={hint}>A later date waits until then.</span>
                <input type="datetime-local" style={field} value={localInput(f.publishedAt)} onChange={(e) => set('publishedAt', e.target.value ? new Date(e.target.value).toISOString() : null)} />
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" style={small} disabled={busy || !f.title.trim()} onClick={() => void save('draft')}>Save draft</button>
                <button type="button" className="abtn abtn-sky" data-testid="post-publish" data-tour={nl ? 'posts-publish-newsletter' : undefined} disabled={busy || !f.title.trim() || !f.landingId} onClick={() => void save('published')}>{busy ? 'Saving…' : publishLabel({ newsletter: !!nl, editingPublished: f.status === 'published' && !!post, publishedAt: f.publishedAt })}</button>
              </div>
              {nl && <span style={hint}>Save draft: the issue stays a Draft. Publish with the newsletter: the issue is Published (in the queue) and your website is published now, so the post is live; the email goes at its time.</span>}
            </div>
          </Card>
          {nl && <NewsletterPostBox box={box} error={boxError} onSendTest={sendTest} landing={nl} testing={testing === '…'} testNote={testing && testing !== '…' ? testing : null} />}
          <Card title="Landing page">
            <label className="wpp-sr" htmlFor="post-landing">Landing page</label>
            <select id="post-landing" style={field} value={f.landingId} onChange={(e) => set('landingId', e.target.value)}>
              {state.landings.map((l) => <option key={l.landingId} value={l.landingId}>{l.name} (/{l.slug}/)</option>)}
            </select>
          </Card>
          <Card title="Picture">
            {f.image?.src ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <img src={shownImage} alt={f.image.alt} style={{ width: '100%', borderRadius: 8, aspectRatio: '16/10', objectFit: 'cover' }} />
                <div style={{ display: 'flex', gap: 6 }}><button type="button" style={small} onClick={() => setPicking(true)}>Change</button><button type="button" style={small} onClick={() => set('image', null)}>Remove</button></div>
              </div>
            ) : <button type="button" style={small} onClick={() => setPicking(true)}>Choose a picture</button>}
          </Card>
          <Card title="Summary">
            <label className="wpp-sr" htmlFor="post-excerpt">Summary</label>
            <textarea id="post-excerpt" style={{ ...field, minHeight: 80 }} value={f.excerpt ?? ''} placeholder="Empty: the first words of the post." onChange={(e) => set('excerpt', e.target.value)} />
          </Card>
          <Card title="Categories">
            <NamesInput id="post-categories" names={f.categories} setNames={(n) => set('categories', n)} known={known('category')} placeholder="Add a category, then Enter" />
          </Card>
          <Card title="Tags">
            <NamesInput id="post-tags" names={f.tags} setNames={(n) => set('tags', n)} known={known('tag')} placeholder="Add a tag, then Enter" />
          </Card>
          <Card title="Written by">
            <label className="wpp-sr" htmlFor="post-author">Written by</label>
            <input id="post-author" style={field} value={f.authorName ?? ''} onChange={(e) => set('authorName', e.target.value)} />
          </Card>
        </div>
      </div>
      {picking && (
        <DesignMediaPicker current={f.image ? { src: f.image.src, alt: f.image.alt } : null} logoUrl={null} onDesign={[]} site={null}
          onClose={() => setPicking(false)}
          onPick={(img) => { set('image', { src: img.src, alt: img.alt || '', ...(img.width ? { width: img.width } : {}), ...(img.height ? { height: img.height } : {}), ...(img.assetId ? { assetId: img.assetId } : {}) }); setPicking(false); }} />
      )}
    </div>
  );
}

/**
 * The categories and tags the blog page was set up with (IDA's guide makes
 * them), offered as one click each on + New post (approved flow 11 Nov 2026:
 * "+ New post offers categories and tags from the blog page").
 */
function Offered({ kind, names, onAdd }: { kind: 'category' | 'tag'; names: string[]; onAdd: (n: string) => void }) {
  if (!names.length) return null;
  return (
    <div data-testid={`post-setup-offered-${kind}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: -6 }}>
      <span style={hint}>From your blog page:</span>
      {names.slice(0, 12).map((n) => <button key={n} type="button" style={{ ...small, minHeight: 28, padding: '2px 10px', borderRadius: 999 }} onClick={() => onAdd(n)}>+ {n}</button>)}
    </div>
  );
}

/** On a phone, said before a draft is made: writing the post by hand needs a bigger screen (Codex, 8 Dec 2026). */
export const PHONE_POST_WORDS = "On a phone: write the title and text and save a draft with the standard post layout. Finishing the layout on a computer is optional, or ask IDA.";

/**
 * + New post, step 1: set up the post (approved mockup, 6 Nov 2026: "Website >
 * Posts + New post -> setup (title, address, category, tags, excerpt, share
 * picture, search title/description, header/footer override) -> post
 * templates -> Studio"). Next: Start your post (post templates only). The post
 * is made as a draft with its body from the template, then Website Studio
 * opens on it; Details on the list holds the date and Publish.
 */
export function PostSetup({ siteId, env, state, domain, initialLanding = null, onCancel, onMade, onSaved }: { siteId: string; env: import('./siteOpsApi').PublishEnv; state: PostsState; domain: string | null; initialLanding?: string | null; onCancel: () => void; onMade: (postId: string, said?: string | null) => void; onSaved?: (said: string) => void }) {
  const phone = useIsPhone();
  const ops = useSiteOps();
  const { kit } = useBrandKit();
  const { site } = useSiteDesign(siteId, env);
  const rows = useAccountWebTemplates();
  const first = defaultLandingId(state.landings, initialLanding);
  const [f, setF] = useState({ landingId: first, body: '', title: '', slug: '', slugTouched: false, categories: [] as string[], tags: [] as string[], excerpt: '', image: null as SitePost['image'], seoTitle: '', seoDescription: '', parts: {} as PartChoice });
  /* The Newsletters page (Newsletter from a post, 17 Nov 2026): the post is the next issue; its Category and
     Tags start with Newsletter settings' (question 5: then the post's own win). */
  const nl = newsletterLandingOf(state.landings, f.landingId);
  const npost = useNewsletterPost();
  const [box, setBox] = useState<ForPost | null>(null);
  const [boxError, setBoxError] = useState<string | null>(null);
  useEffect(() => {
    if (!nl) { setBox(null); return; }
    let live = true;
    npost.box(null).then((b) => {
      if (!live) return;
      setBox(b); setBoxError(null);
      setF((x) => ({ ...x, ...startingTerms(b, x) }));
    }, (e) => { if (live) setBoxError((e as Error).message); });
    return () => { live = false; };
  }, [nl?.landingId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<'setup' | 'template'>('setup');
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  // Phone: the standard post layout (the first post start, "Article") is on unless the person turns it off.
  const [standardLayout, setStandardLayout] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const address = f.slugTouched ? f.slug : slugOf(f.title);
  const landing = state.landings.find((l) => l.landingId === f.landingId);
  const known = (kind: 'category' | 'tag') => state.terms.filter((t) => t.kind === kind).map((t) => t.name);
  const t = counter(f.seoTitle || f.title, SEARCH_TITLE_MAX);
  const d = counter(f.seoDescription, SEARCH_DESCRIPTION_MAX);
  const parts = site ? siteParts(site) : [];
  const templates = useMemo(() => (step === 'template' ? webStudioTemplates('post', { name: site?.name ?? '', menu: site ? siteMenuItems(site, pagePathOf) : [] }, site ?? null, rows) : []), [step, site, rows]);

  const make = async (from: DesignSite | null, phoneBody?: string) => {
    const useStandard = phoneBody != null && standardLayout;
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const saved = await ops.createPost(siteId, {
        landingId: f.landingId, title: f.title.trim(), slug: address, excerpt: f.excerpt || null, bodyHtml: phoneBody != null ? bodyToHtml(phoneBody) : '', image: f.image, status: 'draft',
        seoTitle: f.seoTitle || null, seoDescription: f.seoDescription || null, categories: f.categories, tags: f.tags,
      });
      if (useStandard) {
        const base: DesignSite = site ?? startingSite('');
        const std = webStudioTemplates('post', { name: site?.name ?? '', menu: site ? siteMenuItems(site, pagePathOf) : [] }, site ?? null, [])[0];
        const taken = new Set<string>();
        const sections = sectionsWithText(standardSections(std?.site()), phoneBody!).map((sec) => copySection(base, sec, taken));
        await ops.savePostDesign(siteId, String(saved.postId), { sections });
      }
      if (phoneBody == null) {
        const base: DesignSite = site ?? startingSite('');
        const taken = new Set<string>();
        const sections = (from?.pages[0]?.sections ?? []).map((s) => copySection(base, s, taken));
        await ops.savePostDesign(siteId, String(saved.postId), { sections, ...(f.parts.header || f.parts.footer ? { parts: f.parts } : {}) });
      }
      // On the Newsletters page the post is the next issue from its first save (a Draft until Publish with the newsletter).
      let said: string | null = null;
      if (nl) {
        try {
          const out = await npost.sync(siteId, domain, await ops.getPost(siteId, String(saved.postId)), nl);
          said = `"${saved.title}" is Issue #${out.row?.issue_number} of your newsletter, a Draft in Newsletter Studio. Write it here, then press Publish with the newsletter.`;
        } catch (e) { said = `"${saved.title}" is made. Newsletter Studio did not take its issue yet (${(e as Error).message || 'try again'}); it does at the post's next save.`; }
      }
      if (phoneBody != null && onSaved) onSaved(said ?? (useStandard ? `"${saved.title}" is saved as a draft with the standard post layout. Open Details to set its date, then publish your website. You can finish the layout on a computer if you want to.` : `"${saved.title}" is saved as a draft. Finish the layout on a tablet or computer, or ask IDA to change it.`));
      else onMade(String(saved.postId), said);
    } catch (e) {
      setError(`The post was not made: ${(e as Error).message || 'try again'}.`);
      setBusy(false);
    }
  };

  if (step === 'template') {
    return (
      <StudioTemplatePicker kind="post" templates={templates} kit={kit} notice={error ?? (busy ? 'Making your post…' : phone ? PHONE_POST_WORDS : null)}
        onClose={() => setStep('setup')} onUse={(tpl) => { void make(tpl.site()); }} onBlank={() => { void make(null); }} />
    );
  }
  return (
    <div data-testid="post-setup">
      <button type="button" onClick={onCancel} style={{ ...small, display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 12 }}><ChevronLeft size={14} /> All posts</button>
      <Card title="New post" subtitle={phone ? 'Start with the title; the address fills from it.' : 'The housekeeping first. Typing the title fills the address; change anything.'}>
        {error && <Note tone="bad" onClose={() => setError(null)}>{error}</Note>}
        {phone && <div role="note" data-testid="post-phone-note" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D', borderRadius: 8, padding: '10px 12px', margin: '0 0 12px', fontSize: 13 }}>{PHONE_POST_WORDS}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12, maxWidth: 640 }}>
          {state.landings.length > 1 && (
            <label style={label}>Landing page <span style={hint}>Where the post lives on your website.</span>
              <select data-testid="post-setup-landing" style={field} value={f.landingId} onChange={(e) => set('landingId', e.target.value)}>
                {state.landings.map((l) => <option key={l.landingId} value={l.landingId}>{l.name} (/{l.slug}/)</option>)}
              </select>
            </label>
          )}
          {phone && <div data-testid="post-setup-site" style={{ fontSize: 13, color: '#475569', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, gap: 6 }}>
            <PostsSitePicker testId="post-setup-site-picker" />
            <div>Website: <strong>{domain || 'this website'}</strong>. A post is started for the site picked above.</div>
          </div>}
          <label style={label}>Title<input autoFocus data-testid="post-setup-title" style={field} value={f.title} placeholder="5 signs your lawn needs aerating" onChange={(e) => set('title', e.target.value)} /></label>
          {phone && <label style={{ ...label, display: 'flex', alignItems: 'center', gap: 8 }} data-testid="post-standard-layout"><input type="checkbox" checked={standardLayout} onChange={(e) => setStandardLayout(e.target.checked)} style={{ width: 20, height: 20 }} /><span>Use the standard post layout <span style={hint}>The Article layout, with your text in it. Finishing the layout on a computer is optional.</span></span></label>}
          {phone && <label style={label}>Text <span style={hint}>A few lines are enough.</span>
            <textarea data-testid="post-setup-body" style={{ ...field, minHeight: 96 }} value={f.body} onChange={(e) => set('body', e.target.value)} />
          </label>}
          {/* On a phone only the draft-setup fields show (title, website, Ask IDA to draft): the rest is for a tablet or computer (Codex phone regrade, 9 Dec 2026). */}
          {!phone && (
            <>
              <label style={label}>Address <span style={hint}>{domain || ''}/{landing?.slug ?? '…'}/{address || '…'}/ Filled from the title.</span>
                <input data-testid="post-setup-address" style={field} value={address} onChange={(e) => setF((x) => ({ ...x, slug: e.target.value, slugTouched: true }))} />
              </label>
              <label style={label}><span>Category{nl && box && <span style={hint}> Filled from Newsletter settings</span>}</span><NamesInput id="post-setup-categories" names={f.categories} setNames={(n) => set('categories', n)} known={known('category')} placeholder="Add a category, then Enter" /></label>
              <Offered kind="category" names={known('category').filter((n) => !f.categories.includes(n))} onAdd={(n) => set('categories', [...f.categories, n])} />
              <label style={label}><span>Tags{nl && box && <span style={hint}> Filled from Newsletter settings</span>}</span><NamesInput id="post-setup-tags" names={f.tags} setNames={(n) => set('tags', n)} known={known('tag')} placeholder="Add a tag, then Enter" /></label>
              <Offered kind="tag" names={known('tag').filter((n) => !f.tags.includes(n))} onAdd={(n) => set('tags', [...f.tags, n])} />
              <label style={label}>Summary (excerpt) <span style={hint}>Shows on the post's card in your lists. Empty: the first words of the post.</span>
                <textarea data-testid="post-setup-excerpt" style={{ ...field, minHeight: 64 }} value={f.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
              </label>
              <div style={label}>Share picture
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {f.image?.src && <img src={f.image.src} alt="" style={{ width: 72, height: 40, objectFit: 'cover', borderRadius: 4 }} />}
                  <button type="button" style={small} data-testid="post-setup-image" onClick={() => setPicking(true)}>{f.image?.src ? 'Change picture' : 'Pick from Media Library'}</button>
                  {f.image?.src && <button type="button" style={small} onClick={() => set('image', null)}>Remove</button>}
                </div>
                <span style={hint}>The post's picture, and what shows when it is shared on Facebook or in a text.</span>
              </div>
              <label style={label}><span>Search title <span data-testid="post-setup-title-count" style={{ ...hint, color: t.over ? '#B26A00' : undefined }}>{t.text}</span></span>
                <input data-testid="post-setup-seo-title" style={field} value={f.seoTitle} placeholder={f.title || 'Empty: the title'} onChange={(e) => set('seoTitle', e.target.value)} />
              </label>
              <label style={label}><span>Search description <span data-testid="post-setup-description-count" style={{ ...hint, color: d.over ? '#B26A00' : undefined }}>{d.text}</span></span>
                <textarea data-testid="post-setup-seo-description" style={{ ...field, minHeight: 60 }} value={f.seoDescription} onChange={(e) => set('seoDescription', e.target.value)} />
              </label>
              {(['header', 'footer'] as PartKind[]).map((kind) => (
                <label key={kind} style={label}>{kind === 'header' ? 'Header' : 'Footer'}
                  <select data-testid={`post-setup-${kind}`} style={field} value={f.parts[kind] ?? ''} onChange={(e) => { const v = e.target.value; setF((x) => { const pc = { ...x.parts }; if (v) pc[kind] = v; else delete pc[kind]; return { ...x, parts: pc }; }); }}>
                    <option value="">Whatever fits this post (the rules in Brand &amp; Layout)</option>
                    {parts.filter((x) => x.kind === kind).map((x) => <option key={x.id} value={x.id}>{x.name} (this post only)</option>)}
                    <option value="none">No {kind}</option>
                  </select>
                </label>
              ))}
            </>
          )}
          {nl && state.landings.some((l) => l.kind === 'blog') && <div data-testid="post-setup-blog-hint" style={{ fontSize: 13, color: '#475569' }}>This post is on your Newsletters page. To make it a blog post instead, pick your Blog page under Landing page above.</div>}
          {nl && <NewsletterPostBox box={box} error={boxError} onSendTest={null} landing={nl} />}
          {/* Phone (Codex phone r5, 9 Dec 2026): Cancel, Ask IDA and Save draft stay in view at the bottom while the form scrolls. */}
          <div data-post-setup-footer={phone ? 'sticky' : undefined} style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', ...(phone ? { position: 'sticky', bottom: 0, zIndex: 5, background: '#fff', borderTop: '1px solid #E2E8F0', padding: '10px 0', margin: '0 -4px' } : {}) }}>
            <button type="button" style={small} onClick={onCancel}>Cancel</button>
            {phone && <button type="button" style={small} data-testid="post-setup-ask-ida" onClick={() => openAskArgus({ newChat: true, ...(f.title.trim() ? { message: `Write a blog post called "${f.title.trim()}"` } : {}) })}>Or ask IDA to draft it</button>}
            {phone
              ? <button type="button" className="abtn abtn-sky" data-testid="post-setup-save-draft" disabled={!f.title.trim() || !f.landingId || busy} onClick={() => { void make(null, f.body); }}>{busy ? 'Saving…' : 'Save draft'}</button>
              : <button type="button" className="abtn abtn-sky" data-testid="post-setup-next" disabled={!f.title.trim() || !f.landingId} onClick={() => setStep('template')}>Next: choose a template</button>}
          </div>
        </div>
      </Card>
      {picking && (
        <DesignMediaPicker current={f.image ? { src: f.image.src, alt: f.image.alt } : null} logoUrl={null} onDesign={[]} site={null}
          onClose={() => setPicking(false)}
          onPick={(img) => { set('image', { src: img.src, alt: img.alt || '', ...(img.width ? { width: img.width } : {}), ...(img.height ? { height: img.height } : {}), ...(img.assetId ? { assetId: img.assetId } : {}) }); setPicking(false); }} />
      )}
    </div>
  );
}
