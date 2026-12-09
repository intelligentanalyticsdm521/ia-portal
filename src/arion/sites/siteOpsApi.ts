/**
 * arion/sites/siteOpsApi.ts — the Portal's client for the ARION sites work
 * (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, work step 5):
 * hosting health, publishing, staging, posts, the SEO tools and the exports.
 *
 * Its own small request (same headers as lib/arionApi.ts requestJson: the
 * bearer token, x-tenant-key with the view-as override, the emergency act-as
 * header), so this work never edits the shared client while other work is in it.
 */
import { useCallback, useMemo } from 'react';
import { shareInFlight } from '../../lib/newestRead';
import { forgetSitesCache, writesSiteList } from '../sitesCache';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { getCurrentTenantOverride } from '../../lib/tenantContext';
import { planRefusalFromBody, planRefusalSentence } from '../../lib/planRefusal';

export class SiteOpsError extends Error {
  status: number;
  code: string | null;
  body: unknown;
  constructor(message: string, status: number, code: string | null, body: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

/* ── Hosting (piece 1) ─────────────────────────────────────────────────── */

export interface DnsVerdictRow {
  id: string;
  record: string;
  state: 'ok' | 'warn' | 'fail' | 'unknown';
  found: string[];
  want?: string[];
  text: string;
}

export interface HostingHealth {
  site: { siteId: string; domain: string | null; platform: 'wordpress' | 'static' };
  status: 'up' | 'down' | 'checking' | 'unknown';
  lastCheck: { at: string; ms: number | null; statusCode: number | null; error: string | null } | null;
  uptimeMonth: { percent: number | null; checks: number };
  certificate: { validUntil: string | null; daysLeft: number | null; issuer: string | null; checkedAt: string | null };
  cdn: { on: boolean | null };
  storage: { usedMb: number | null; limitMb: number | null };
  domain: {
    name: string | null; onHostAddress?: boolean; localAddress?: boolean; expiresAt: string | null; daysLeft: number | null;
    autoRenew: boolean | null; autoRenewBy: 'owner' | 'registrar' | null;
    registrar: string | null; source: string | null; checkedAt: string | null; warningSteps: string[];
  };
  dns: { website: DnsVerdictRow[]; email: DnsVerdictRow[]; problems: number; checkedAt: string | null } | null;
  problems: { kind: string; text: string }[];
}

/** The plain-English date the hosting pages show ("November 21, 2026"). */
export function longDate(iso: string | null | undefined): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}


/* ── Publishing (piece 2) ──────────────────────────────────────────────── */

export type PublishEnv = 'production' | 'staging';

export interface Tracking { ga4: string | null; metaPixel: string | null; headHtml: string; bodyHtml: string }

export interface PublishingState {
  mode: 'static' | 'wordpress';
  modeChosen: 'static' | 'wordpress' | null;
  tracking: Tracking;
  targets: { env: PublishEnv; kind: 'sftp' | 'wordpress' | 'folder'; host: string | null; publicUrl: string | null; switchMode: string; credential: string }[];
  live: Record<PublishEnv, { releaseId: string; version: number; at: string; files: number } | null>;
  /** Scheduled posts go live on their own (arion.site.scheduled_publish; on by default for a Website Studio website). */
  scheduledPublish?: boolean;
}

/**
 * Allow comments (11 Nov 2026, arion-api routes/arion/comments.js). Off by
 * default; the platform keeps it off on the website every day.
 */
export interface CommentsLogRow { source: 'setting' | 'daily_check' | 'provision' | string; outcome: string; allowComments: boolean; closed: number; settingsFixed: string[]; detail: string | null; by: string | null; at: string | null }
export interface CommentsState {
  siteId: string;
  allowComments: boolean;
  switchedAt: string | null;
  switchedBy: string | null;
  staticSite: boolean;
  /** What the website holds now; null on a static website. */
  website: { reached: boolean; allowComments?: boolean; openItems?: number; pluginVersion?: string; lastEnforced?: { at: string | null; source: string; closed: number; settingsFixed: string[] } | null; problem: string | null } | null;
  history: CommentsLogRow[];
  /** Only on a save. */
  changed?: boolean;
  applied?: boolean;
  message?: string;
}

export interface PublishResult {
  releaseId: string; version: number; env: PublishEnv; kind: string; status: string;
  files: number; bytes: number; uploaded: number; removed: number; unchanged: number; url: string | null;
  /** The Hostinger CDN purge after a live publish (arion-api lib/sitePublish/cdnPurge.js); absent from an older arion-api. `note` is set only when it failed. */
  /** Widgets the Studio's compiler left out of the files it sent (added by compileAndPublish, never by arion-api). */
  warnings?: Array<{ kind: 'unknown-widget'; type: string; widgetId: string; page: string }>;
  cdn?: { status: 'purged' | 'no_cdn' | 'skipped' | 'failed'; note: string | null } | null;
  /**
   * What the search engines were told after a live publish (studio build B5, arion-api lib/sitePublish/searchNotice.js):
   * the sitemap to Google and Bing, the changed pages to IndexNow. `line` is the plain sentence the Publish bar shows.
   * Null on staging, a WordPress host or a free website; absent from an older arion-api.
   */
  search?: { line: string; google: { status: string; note?: string }; bing: { status: string; note?: string }; indexNow: { status: string; count: number; note?: string } } | null;
}

export interface ReleaseRow {
  releaseId: string; env: PublishEnv; kind: string; version: number; status: 'publishing' | 'live' | 'failed' | 'replaced';
  files: number; bytes: number; uploaded: number | null; removed: number | null; note: string | null; error: string | null;
  restoredFrom: string | null; by: string | null; startedAt: string; finishedAt: string | null;
}


/* ── Staging on our own data (piece 3) ─────────────────────────────────── */

export interface SiteDesignRow { design: unknown; updatedAt: string; updatedBy: string | null; hash: string; syncedFromAt: string | null }
/** A kept save of a website's design (arion-api migration 109). */
export interface SiteVersion { id: string; kind: string; savedAt: string; savedBy: string | null; hash: string; pages: number | null; bytes: number | null }
export interface SiteVersions { versions: SiteVersion[]; currentHash: string | null; keep: number }

export interface StagingStatus {
  exists: boolean;
  createdAt: string | null;
  production: { updatedAt: string; hash: string } | null;
  staging: { updatedAt: string; syncedFromAt: string | null; hash: string } | null;
  outOfSync: boolean;
  same: boolean;
  design?: unknown;
  /** Staging's own address (arion-api lib/sitePublish/stagingHost.js, 12 Nov 2026). */
  host?: StagingHost;
}

/** Where staging is seen: a static website's staging.<domain>, made by Create staging. */
export interface StagingHost { kind: 'static' | 'wordpress'; ready: boolean; address: string | null; url: string | null; note: string | null }

/** One step of Create staging, as arion-api reports it (copy, address, host, https). */
export interface StagingServerStep { key: string; label: string; status: 'done' | 'failed' | 'not_started'; text: string }

/** What Create staging answers: the status plus each step, and the note for a WordPress website. */
export interface StagingCreateResult extends StagingStatus { steps?: StagingServerStep[]; retry?: boolean; note?: string; https?: string }


/* ── Is the robot check enough? (piece 4) ──────────────────────────────── */

export interface SpamCounts {
  received: number; stopped: number; passed: number; leaked: number; leakRate: number | null;
  byReason: { robot: number; trap: number; tooFast: number; rate: number; content: number };
}
export interface SpamSummary { week: SpamCounts; month: SpamCounts; flagged: boolean; thresholds: { maxLeaksPerMonth: number; maxLeakRate: number; minPassedForRate?: number } }
export interface SpamMonitorSite { siteId: string; tenantId: string; domain: string | null; businessName: string | null; week: SpamCounts; month: SpamCounts; flagged: boolean }
export interface SpamMonitorReport { overall: { week: SpamCounts; month: SpamCounts }; sites: SpamMonitorSite[]; thresholds: { maxLeaksPerMonth: number; maxLeakRate: number; minPassedForRate?: number }; flagWords: string }

/** Founder > Free websites (arion-api GET /admin/free-sites/review; MOCKUP_FREE_SITES screen 4). */
export type FreeReviewAction = 'report' | 'flagged' | 'held' | 'resting' | 'taken_down';
export interface FreeReviewRow {
  siteId: string; tenantId: string; label: string | null; state: 'active' | 'sleeping' | 'taken_down' | 'not_published';
  stateSince: string | null; openReports: number; reportId: string | null; kind: string; action: FreeReviewAction; at: string | null; why: string;
}
export interface FreeReviewList { domain: string; rows: FreeReviewRow[] }
export interface FreeSiteEvent { id: string; kind: string; reason: string | null; by: string | null; at: string }
export interface FreeSiteDetail { site: { siteId: string; label: string | null; state: string; stateSince: string | null; lastVisitAt: string | null; ownerSeenAt: string | null }; events: FreeSiteEvent[] }
export interface FreeBadHost { host: string; reason: string | null; added_by: string | null; added_at: string }

/* ── Posts on the platform (piece 5) ───────────────────────────────────── */

export type LandingKind = 'blog' | 'newsletter' | 'portfolio';
/**
 * A blog page's look (arion-api look_json, migration 140): the Website Studio
 * Posts widget's own settings, so the blog's page 2, its category pages and
 * each post's page wear the same skin. Null: none chosen yet.
 */
export interface PostLook { options: Record<string, string | number | boolean>; content?: Record<string, unknown> }
export interface PostLanding { landingId: string; name: string; slug: string; kind: LandingKind; intro: string | null; look?: PostLook | null; posts?: number }
export interface PostImage { src: string; alt: string; width?: number; height?: number; assetId?: string }
export interface SitePost {
  postId: string; landingId: string; title: string; slug: string; excerpt: string | null; bodyHtml: string; image: PostImage | null;
  status: 'draft' | 'published'; publishedAt: string | null; authorName: string | null; seoTitle: string | null; seoDescription: string | null;
  focusKeyword: string | null; noindex: boolean; source: 'platform' | 'wordpress'; trashed: boolean; updatedAt: string; updatedBy?: string | null; termIds: string[];
  /** The WordPress post an import brought it over from (arion-api 17 Nov 2026): a newsletter issue's wp_post_id. */
  sourceRef?: string | null;
  /** Built in Website Studio (6 Nov 2026): the post's body as Studio sections and its own header and footer; null = the words editor's body. */
  design?: PostDesign | null;
}
export interface SiteTerm { termId: string; kind: 'category' | 'tag'; name: string; slug: string; description: string | null; posts: number }
export interface PostsState { landings: PostLanding[]; posts: SitePost[]; terms: SiteTerm[]; landingLimit: number | null; /** Scheduled posts publish the website by themselves at their date (arion.site.scheduled_publish). */ scheduledPublish?: boolean; /** A Website Studio website: the only kind with the Scheduled posts switch. */ websiteStudio?: boolean }
export interface PostInput {
  landingId: string; title: string; slug?: string; excerpt?: string | null; bodyHtml: string; image?: PostImage | null;
  status: 'draft' | 'published'; publishedAt?: string | null; authorName?: string | null; seoTitle?: string | null; seoDescription?: string | null;
  focusKeyword?: string | null; noindex?: boolean; categories: string[]; tags: string[];
  /** How the words arrived, typed or pasted (lib/textEntry.ts): the origin ledger's paste signal, never shown. */
  textEntry?: import('../../lib/textEntry').TextEntry;
}
/** A post's body built in Website Studio (arion-api arion.site_post.design_json, migration 111). */
export interface PostDesign { sections: import('../../design/schema').Section[]; parts?: import('../../design/schema').PartChoice }
export interface PublishedPost extends Omit<SitePost, 'termIds' | 'trashed' | 'updatedBy'> { categories: { name: string; slug: string }[]; tags: { name: string; slug: string }[] }
export interface PostsForPublish { landings: PostLanding[]; posts: PublishedPost[]; terms: { kind: 'category' | 'tag'; name: string; slug: string; description: string | null }[] }
/** redirects: old WordPress addresses that now go to the posts (SEO > Redirects); filesLeft: links in the posts to files still on WordPress. Absent from an older arion-api. */
export interface ImportResult { found: number; imported: number; skipped: number; renamed: number; pictures: number; picturesMissed: number; redirects?: number; filesLeft?: number; from: string }

const siteGetsInFlight = new Map<string, Promise<unknown>>();
export function useSiteOps() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const baseUrl = String(import.meta.env.VITE_ARION_API_BASE_URL || '').replace(/\/$/, '');

  const requestOnce = useCallback(async <T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> => {
    const token = await getToken();
    const viewAs = getCurrentTenantOverride();
    const tenant = viewAs && viewAs.trim() ? viewAs.trim() : (activeTenantId || '');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 30_000);
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        method: init.method || 'GET',
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json',
          'x-tenant-key': tenant,
          ...emergencyActAsHeaders(),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: ctrl.signal,
      });
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw new SiteOpsError('ARION took too long to answer. Try again.', 0, 'timeout', null);
      throw new SiteOpsError('ARION could not be reached. Try again.', 0, 'network', null);
    } finally {
      clearTimeout(timer);
    }
    const text = await res.text();
    let body: any = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
    if (!res.ok) {
      const refusal = res.status === 403 ? planRefusalFromBody(body) : null;
      const e = body?.error;
      const msg = refusal ? planRefusalSentence(refusal) : (typeof e === 'string' ? e : e?.message) || `Request failed (${res.status})`;
      throw new SiteOpsError(msg, res.status, typeof e === 'object' && e ? e.code || null : null, body);
    }
    return body as T;
  }, [activeTenantId, baseUrl, getToken]);
  /* The same read asked twice at once is one request (Codex phone r8, 9 Dec 2026). */
  const request = useCallback(<T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> => {
    if ((init.method && init.method !== 'GET') || init.body !== undefined) {
      const done = requestOnce<T>(path, init);
      if (writesSiteList(init.method, path)) void done.then(forgetSitesCache, forgetSitesCache);
      return done;
    }
    return shareInFlight(siteGetsInFlight, `${activeTenantId || ''}|${baseUrl}${path}`, () => requestOnce<T>(path, init)) as Promise<T>;
  }, [requestOnce, activeTenantId, baseUrl]);

  /** A file from arion-api (piece 7: Download your site, Export to WordPress), saved under the name it gives. */
  const download = useCallback(async (path: string): Promise<string> => {
    const token = await getToken();
    const viewAs = getCurrentTenantOverride();
    const tenant = viewAs && viewAs.trim() ? viewAs.trim() : (activeTenantId || '');
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, { headers: { Authorization: `Bearer ${token.accessToken}`, 'x-tenant-key': tenant, ...emergencyActAsHeaders() } });
    } catch {
      throw new SiteOpsError('ARION could not be reached. Try again.', 0, 'network', null);
    }
    if (!res.ok) {
      let body: any = null;
      try { body = await res.json(); } catch { body = null; }
      throw new SiteOpsError(body?.error?.message || `The download did not work (${res.status}).`, res.status, body?.error?.code || null, body);
    }
    const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || 'download';
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return name;
  }, [activeTenantId, baseUrl, getToken]);

  return useMemo(() => {
    const site = (siteId: string) => `/arion/sites/${encodeURIComponent(siteId)}`;
    const posts = (siteId: string) => `${site(siteId)}/site-posts`;
    return {
      request,
      hostingHealth: async (siteId: string) => (await request<{ data: HostingHealth }>(`${site(siteId)}/hosting/health`)).data,
      hostingCheckNow: async (siteId: string) => (await request<{ data: HostingHealth }>(`${site(siteId)}/hosting/check`, { method: 'POST', timeoutMs: 90_000 })).data,
      setDomainAutoRenew: async (siteId: string, autoRenew: boolean) => (await request<{ data: HostingHealth }>(`${site(siteId)}/hosting/domain-renewal`, { method: 'PUT', body: { autoRenew } })).data,
      publishing: async (siteId: string) => (await request<{ data: PublishingState }>(`${site(siteId)}/publishing`)).data,
      setPublishMode: async (siteId: string, mode: 'static' | 'wordpress') => (await request<{ data: { mode: string } }>(`${site(siteId)}/publishing/mode`, { method: 'PUT', body: { mode } })).data,
      setScheduledPublish: async (siteId: string, on: boolean) => (await request<{ data: { scheduledPublish: boolean } }>(`${site(siteId)}/publishing/scheduled`, { method: 'PUT', body: { on } })).data,
      setTracking: async (siteId: string, tracking: Tracking) => (await request<{ data: { tracking: Tracking; note: string } }>(`${site(siteId)}/publishing/tracking`, { method: 'PUT', body: tracking })).data,
      comments: async (siteId: string) => (await request<{ data: CommentsState }>(`${site(siteId)}/comments`, { timeoutMs: 45_000 })).data,
      setComments: async (siteId: string, allowComments: boolean) => (await request<{ data: CommentsState }>(`${site(siteId)}/comments`, { method: 'PUT', body: { allowComments }, timeoutMs: 90_000 })).data,
      publish: async (siteId: string, env: PublishEnv, files: Record<string, string | { base64: string }>, note?: string, snapshot?: import('./sitePublish').PublishSnapshot) =>
        (await request<{ data: PublishResult }>(`${site(siteId)}/publish`, { method: 'POST', body: { env, files, note, ...(snapshot ? { snapshot } : {}) }, timeoutMs: 180_000 })).data,
      history: async (siteId: string, env: PublishEnv) => (await request<{ data: ReleaseRow[] }>(`${site(siteId)}/publish/history?env=${env}`)).data,
      /** What is live: the design the live files were made from and when each page went live (Pages draft + Publish, 9 Dec 2026). */
      liveDesign: async (siteId: string, env: PublishEnv = 'production') => (await request<{ data: import('./pagePublish').LiveDesign }>(`${site(siteId)}/publish/live-design?env=${env}`)).data,
      getDesign: async (siteId: string, env: PublishEnv) => (await request<{ data: SiteDesignRow | null }>(`${site(siteId)}/design?env=${env}`)).data,
      /** Bring your current site over (12 Nov 2026): the latest import and the site's own address. */
      migration: async (siteId: string) => (await request<{ data: { run: import('./siteMigrationView').MigrationRun | null; address: string | null } }>(`${site(siteId)}/migration`)).data,
      /** Start an import into Staging. `overwrite`: page ids (and the header and footer) the owner said may be replaced. */
      startMigration: async (siteId: string, body: { address?: string; overwrite?: string[] }) =>
        (await request<{ data: import('./siteMigrationView').MigrationRun }>(`${site(siteId)}/migration`, { method: 'POST', body })).data,
      /** Save the design. `o.baseHash` makes it conditional (the builder's autosave): 409 DESIGN_CHANGED when the account's copy is another one. */
      putDesign: async (siteId: string, env: PublishEnv, design: unknown, o: { kind?: 'autosave' | 'save'; baseHash?: string | null } = {}) =>
        (await request<{ data: SiteDesignRow }>(`${site(siteId)}/design?env=${env}`, { method: 'PUT', body: { design, ...(o.kind ? { kind: o.kind } : {}), ...('baseHash' in o ? { baseHash: o.baseHash ?? null } : {}) } })).data,
      designVersions: async (siteId: string, env: PublishEnv) => (await request<{ data: SiteVersions }>(`${site(siteId)}/design/versions?env=${env}`)).data,
      designVersion: async (siteId: string, env: PublishEnv, versionId: string) => (await request<{ data: SiteVersion & { design: unknown } }>(`${site(siteId)}/design/versions/${encodeURIComponent(versionId)}?env=${env}`)).data,
      restoreDesignVersion: async (siteId: string, env: PublishEnv, versionId: string) => (await request<{ data: SiteDesignRow }>(`${site(siteId)}/design/versions/${encodeURIComponent(versionId)}/restore?env=${env}`, { method: 'POST' })).data,
      keepDesignVersion: async (siteId: string, env: PublishEnv, design: unknown) => (await request<{ data: { id: string | null } }>(`${site(siteId)}/design/versions?env=${env}`, { method: 'POST', body: { design } })).data,
      staging: async (siteId: string) => (await request<{ data: StagingStatus }>(`${site(siteId)}/staging`)).data,
      stagingCreate: async (siteId: string) => (await request<{ data: StagingCreateResult }>(`${site(siteId)}/staging/create`, { method: 'POST', timeoutMs: 120_000 })).data,
      stagingSync: async (siteId: string) => (await request<{ data: StagingStatus }>(`${site(siteId)}/staging/sync`, { method: 'POST' })).data,
      stagingPush: async (siteId: string) => (await request<{ data: StagingStatus }>(`${site(siteId)}/staging/push`, { method: 'POST' })).data,
      spamSummary: async (siteId: string) => (await request<{ data: SpamSummary }>(`${site(siteId)}/spam-summary`)).data,
      spamMonitor: async () => (await request<{ data: SpamMonitorReport }>('/admin/spam-monitor')).data,
      freeReview: async () => (await request<{ data: FreeReviewList }>('/admin/free-sites/review')).data,
      freeSite: async (key: string) => (await request<{ data: FreeSiteDetail }>(`/admin/free-sites/sites/${encodeURIComponent(key)}`)).data,
      freeTakeDown: async (siteId: string, reason: string) => (await request<{ data: { ownerEmailed?: boolean } }>(`/admin/free-sites/sites/${encodeURIComponent(siteId)}/take-down`, { method: 'POST', body: { reason }, timeoutMs: 120_000 })).data,
      freePutBack: async (siteId: string, note: string) => (await request<{ data: unknown }>(`/admin/free-sites/sites/${encodeURIComponent(siteId)}/put-back`, { method: 'POST', body: { note }, timeoutMs: 120_000 })).data,
      freeLooksFine: async (siteId: string, note?: string) => (await request<{ data: unknown }>(`/admin/free-sites/sites/${encodeURIComponent(siteId)}/looks-fine`, { method: 'POST', body: { note: note || '' } })).data,
      freeDismiss: async (reportId: string, note?: string) => (await request<{ data: { closed: number } }>(`/admin/free-sites/reports/${encodeURIComponent(reportId)}/dismiss`, { method: 'POST', body: { note: note || '' } })).data,
      freeBadHosts: async () => (await request<{ data: FreeBadHost[] }>('/admin/free-sites/bad-hosts')).data,
      freeAddBadHost: async (host: string, reason?: string) => (await request<{ data: { host: string } }>('/admin/free-sites/bad-hosts', { method: 'POST', body: { host, reason: reason || '' } })).data,
      postsState: async (siteId: string) => (await request<{ data: PostsState }>(`${posts(siteId)}`)).data,
      getPost: async (siteId: string, postId: string) => (await request<{ data: SitePost }>(`${posts(siteId)}/posts/${encodeURIComponent(postId)}`)).data,
      createPost: async (siteId: string, p: PostInput) => (await request<{ data: SitePost }>(`${posts(siteId)}/posts`, { method: 'POST', body: p })).data,
      updatePost: async (siteId: string, postId: string, p: PostInput) => (await request<{ data: SitePost }>(`${posts(siteId)}/posts/${encodeURIComponent(postId)}`, { method: 'PUT', body: p })).data,
      /** The post's body as Website Studio sections and its own header and footer (PUT /posts/:id/design). */
      savePostDesign: async (siteId: string, postId: string, design: PostDesign) => (await request<{ data: { postId: string; updatedAt: string } }>(`${posts(siteId)}/posts/${encodeURIComponent(postId)}/design`, { method: 'PUT', body: { design } })).data,
      trashPost: async (siteId: string, postId: string, trash: boolean) => (await request<{ data: unknown }>(`${posts(siteId)}/posts/${encodeURIComponent(postId)}/${trash ? 'trash' : 'restore'}`, { method: 'POST' })).data,
      createLanding: async (siteId: string, l: Omit<PostLanding, 'landingId' | 'posts'>) => (await request<{ data: PostLanding }>(`${posts(siteId)}/landings`, { method: 'POST', body: l })).data,
      updateLanding: async (siteId: string, landingId: string, l: Omit<PostLanding, 'landingId' | 'posts'>) => (await request<{ data: PostLanding }>(`${posts(siteId)}/landings/${encodeURIComponent(landingId)}`, { method: 'PUT', body: l })).data,
      deleteLanding: async (siteId: string, landingId: string) => (await request<{ data: unknown }>(`${posts(siteId)}/landings/${encodeURIComponent(landingId)}`, { method: 'DELETE' })).data,
      createTerm: async (siteId: string, t: { kind: 'category' | 'tag'; name: string; description?: string | null }) => (await request<{ data: SiteTerm }>(`${posts(siteId)}/terms`, { method: 'POST', body: t })).data,
      updateTerm: async (siteId: string, termId: string, t: { kind: 'category' | 'tag'; name: string; description?: string | null }) => (await request<{ data: SiteTerm }>(`${posts(siteId)}/terms/${encodeURIComponent(termId)}`, { method: 'PUT', body: t })).data,
      deleteTerm: async (siteId: string, termId: string) => (await request<{ data: unknown }>(`${posts(siteId)}/terms/${encodeURIComponent(termId)}`, { method: 'DELETE' })).data,
      importWordPress: async (siteId: string, landingId: string, address?: string) => (await request<{ data: ImportResult }>(`${posts(siteId)}/import-wordpress`, { method: 'POST', body: { landingId, address: address || undefined }, timeoutMs: 180_000 })).data,
      downloadSite: (siteId: string, env: PublishEnv = 'production') => download(`${site(siteId)}/export/site.zip?env=${env}`),
      exportWordPress: (siteId: string) => download(`${site(siteId)}/export/wordpress.xml`),
      /** Where the newsletter is written (Newsletter from a post): the Website Studio site with a Newsletter page, and that page. */
      newsletterHome: async () => (await request<{ data: { siteId: string; domain: string | null; landing: { landingId: string; name: string; slug: string } } | null }>('/arion/newsletter/site-posts')).data,
      postsForPublish: async (siteId: string) => (await request<{ data: PostsForPublish }>(`${posts(siteId)}/publish`)).data,
      restore: async (siteId: string, releaseId: string) => (await request<{ data: PublishResult }>(`${site(siteId)}/publish/${encodeURIComponent(releaseId)}/restore`, { method: 'POST', timeoutMs: 180_000 })).data,
    };
  }, [request, download]);
}

export type SiteOps = ReturnType<typeof useSiteOps>;
