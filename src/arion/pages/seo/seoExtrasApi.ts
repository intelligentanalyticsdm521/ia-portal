/**
 * arion/pages/seo/seoExtrasApi.ts — the Portal's client for the SEO pages in
 * the new shape (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22,
 * work step 3; arion-api routes/arion/seoExtras.js): What to do next, the Map
 * grid, the mention finder, the competitor content gap, the audit's Fix it /
 * Approve / How to, Search Performance's leads by search and old pages, and
 * Bing crawl issues.
 *
 * Its own small request (the same headers as lib/arionApi.ts requestJson: the
 * bearer token, x-tenant-key with the view-as override, the emergency act-as
 * header), so this work never edits the shared client while other work is in it.
 */
import { useCallback, useMemo } from 'react';
import { useAppState } from '../../../app/AppState';
import { useAccessToken } from '../../../auth/useAccessToken';
import { emergencyActAsHeaders } from '../../../lib/emergencyActAs';
import { getCurrentTenantOverride } from '../../../lib/tenantContext';
import { planRefusalFromBody, planRefusalSentence } from '../../../lib/planRefusal';

export class SeoExtrasError extends Error {
  status: number;
  code: string | null;
  constructor(message: string, status: number, code: string | null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** A page below its rung answers this instead of its data. */
export interface Locked { locked: true; needs: string }
export const isLocked = (x: unknown): x is Locked => !!x && typeof x === 'object' && (x as any).locked === true;

export interface NextStep { id: string; impact: number; title: string; why: string; evidence: string[]; link: string; button: string }
export interface NextSteps { steps: NextStep[]; wordedBy: 'rules' | 'model'; note?: string }

export interface GridPoint { index: number; size: number; row: number; col: number; lat: number; lng: number; state: string; position: number | null; first: { name: string | null; rating: number | null; reviews: number | null; isOwn: boolean } | null; error: string | null }
export interface GridBusiness {
  key: string; name: string | null; domain: string | null; isOwn: boolean; isTracked: boolean;
  rating: number | null; reviews: number | null; photos: number | null; claimed: boolean | null; category: string | null;
  pointsSeen: number; pointsTop3: number; bestRank: number | null; avgRank: number | null;
  change: null | { since: string | null; reviewsAdded: number | null; reviewsPer30Days: number | null; photosAdded: number | null; words: string[] };
}
export interface SiteGrid {
  plan: { rung: string; size: number; points: number; keywords: number; cadence: 'weekly' | 'monthly' } | null;
  planWords: string | null;
  switchedOn: boolean; feedReady: boolean; hasLocation: boolean; nextGridDay: string | null;
  keywords: { id: number; keyword: string; lastGridDay: string | null }[];
  keyword: { id: number; keyword: string; lastGridDay: string | null } | null;
  grid: { day: string; size: number | null; spacingKm: number | null; points: GridPoint[] } | null;
  summary: { points: number; read: number; waiting: number; failed: number; foundAt: number; top3At: number; averagePlace: number | null } | null;
  businesses: GridBusiness[];
  ownReviewPace: { month: string | null; reviewsPerMonth: number; rating: number | null; replyRatePct: number | null } | null;
}

export type MentionKind = 'ai_source_skip' | 'named_not_linked' | 'wrong_place' | 'wrong_details' | 'mention_gap';
export interface Mention {
  id: number; kind: MentionKind; url: string; domain: string; title: string | null; snippet: string | null; detail: string;
  linkTarget: string | null; contactEmail: string | null; contactUrl: string | null; names: any;
  status: 'open' | 'asked' | 'fixed' | 'dismissed'; statusWords: string; firstSeen: string | null; lastSeen: string | null; askedOn: string | null; changedBy: string | null;
}
export interface MentionRun { cadence: 'weekly' | 'monthly' | null; lastRun: string | null; nextRun: string | null }
export interface SiteMentions {
  rung: string; switchedOn: boolean; feedReady: boolean;
  runs: { own: MentionRun; gap: MentionRun; ai: MentionRun };
  lists: { kind: MentionKind; title: string; why: string; open: number; items: Mention[] }[];
}
export interface LinkAsk { to: string | null; contactUrl: string | null; subject: string; body: string; mailto: string; wordedBy: 'rules' | 'model' }

export interface ContentGap {
  included: boolean;
  lastRun: { day: string; state: string; competitorsRead: number | null; competitorPages: number | null; ownPages: number | null; gapsFound: number | null; note: string | null } | null;
  canCheckFrom: string;
  gaps: { id: number; topic: string; service: string; competitors: { domain: string; url: string }[]; status: 'open' | 'planned' | 'covered' | 'dismissed'; firstSeen: string | null; lastSeen: string | null; changedBy: string | null }[];
}

export interface AuditFinding { issueKey: string; name: string; severity: string; url: string; cls: 'A' | 'B'; field: 'title' | 'description'; fix: string | null; appliedFixId: number | null }
export interface AuditHowTo { issueKey: string; name: string; severity: string; fix: string | null; pages: number; examples: string[] }
export interface AuditFixRow { id: number; issueKey: string; url: string; field: string; before: string | null; after: string; cls: 'A' | 'B'; state: string; readBack: boolean; error: string | null; decidedAt: string | null; decidedBy: string | null; undoneAt: string | null }
export interface AuditFixes { auditDay: string | null; canWrite: boolean; fixable: AuditFinding[]; howTo: AuditHowTo[]; fixes: AuditFixRow[] }
export interface FixPreview { cls: 'A' | 'B' | 'C'; field: 'title' | 'description' | null; pageId?: number; before?: string; after?: string; wordedBy?: 'rules' | 'model' | null; message?: string | null }

export interface SearchLeads {
  days: number; totals: { visits: number; leads: number; bookings: number }; searchConsoleConnected: boolean;
  pages: { path: string; visits: number; leads: number; bookings: number; google: number; bing: number }[];
  searches: { query: string | null; landingPage: string; visits: number; leads: number; bookings: number; searchClicks: number }[];
  note: string;
}
export interface OldPages {
  monthsOfHistory: number; searchConsoleConnected: boolean; moreNotChecked: number; rule: string;
  pages: { page: string; clicksThen: number; clicksLast3Months: number; bestMonth: string | null; todayStatus: number | null; todayUrl: string | null; state: string; whatToDo: string }[];
}
export interface BingCrawlIssues { connected: boolean; error?: string; issues: { url: string; httpCode: number | null; linksIn: number | null; reasons: string[]; whatToDo: string }[] }

export function useSeoExtras() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const baseUrl = String(import.meta.env.VITE_ARION_API_BASE_URL || '').replace(/\/$/, '');

  const request = useCallback(async <T,>(path: string, init: { method?: string; body?: unknown; timeoutMs?: number } = {}): Promise<T> => {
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
      if ((e as Error)?.name === 'AbortError') throw new SeoExtrasError('ARION took too long to answer. Try again.', 0, 'timeout');
      throw new SeoExtrasError('ARION could not be reached. Try again.', 0, 'network');
    } finally {
      clearTimeout(timer);
    }
    const text = await res.text();
    let body: any = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
    if (!res.ok) {
      const refusal = res.status === 403 ? planRefusalFromBody(body) : null;
      const e = body?.error;
      const msg = refusal ? planRefusalSentence(refusal) : (typeof e === 'string' ? (body?.message || e) : e?.message) || `Request failed (${res.status})`;
      throw new SeoExtrasError(msg, res.status, typeof e === 'object' && e ? e.code || null : typeof e === 'string' ? e : null);
    }
    return body as T;
  }, [activeTenantId, baseUrl, getToken]);

  return useMemo(() => {
    const q = (siteId: string) => `siteId=${encodeURIComponent(siteId)}`;
    return {
      nextSteps: (siteId: string) => request<NextSteps>(`/arion/seo/next-steps?${q(siteId)}`, { timeoutMs: 45_000 }),
      grid: (siteId: string, keywordId?: number | null) => request<SiteGrid | Locked>(`/arion/seo/grid?${q(siteId)}${keywordId ? `&keywordId=${keywordId}` : ''}`),
      mentions: (siteId: string) => request<SiteMentions | Locked>(`/arion/seo/mentions?${q(siteId)}`),
      askForLink: (siteId: string, id: number) => request<LinkAsk>(`/arion/seo/mentions/${id}/ask?${q(siteId)}`, { method: 'POST', body: {}, timeoutMs: 45_000 }),
      setMentionStatus: (siteId: string, id: number, status: Mention['status']) => request<{ ok: true }>(`/arion/seo/mentions/${id}/status?${q(siteId)}`, { method: 'PUT', body: { status } }),
      contentGap: (siteId: string) => request<ContentGap | Locked>(`/arion/seo/content-gap?${q(siteId)}`),
      checkContentGap: (siteId: string) => request<{ ok: true; message: string; gapsFound: number }>(`/arion/seo/content-gap/check?${q(siteId)}`, { method: 'POST', body: {}, timeoutMs: 120_000 }),
      setGapStatus: (siteId: string, id: number, status: 'open' | 'planned' | 'dismissed') => request<{ ok: true }>(`/arion/seo/content-gap/${id}/status?${q(siteId)}`, { method: 'PUT', body: { status } }),
      auditFixes: (siteId: string) => request<AuditFixes>(`/arion/seo/audit-fixes?${q(siteId)}`),
      previewFix: (siteId: string, issueKey: string, url: string) => request<FixPreview>(`/arion/seo/audit-fixes/preview?${q(siteId)}`, { method: 'POST', body: { issueKey, url }, timeoutMs: 45_000 }),
      applyFix: (siteId: string, issueKey: string, url: string, field: string, value: string) => request<{ ok: true; fixId: number; message: string }>(`/arion/seo/audit-fixes/apply?${q(siteId)}`, { method: 'POST', body: { issueKey, url, field, value }, timeoutMs: 45_000 }),
      undoFix: (siteId: string, fixId: number) => request<{ ok: true; message: string }>(`/arion/seo/audit-fixes/${fixId}/undo?${q(siteId)}`, { method: 'POST', body: {}, timeoutMs: 45_000 }),
      searchLeads: (siteId: string, days = 30) => request<SearchLeads | Locked>(`/arion/search/leads?${q(siteId)}&days=${days}`),
      oldPages: (siteId: string) => request<OldPages | Locked>(`/arion/search/old-pages?${q(siteId)}`, { timeoutMs: 90_000 }),
      /** Links & Mentions' Links tab: Market Monitor's backlink half, open on Growth (arion-api /seo/links-watch). */
      linksWatch: (siteId: string, windowDays = 30) => request<any>(`/arion/seo/links-watch?${q(siteId)}&windowDays=${windowDays}`),
      bingCrawlIssues: (siteId: string) => request<BingCrawlIssues>(`/arion/search/bing/crawl-issues?${q(siteId)}`),
    };
  }, [request]);
}

/** "2026-10-22" -> "Oct 22, 2026". */
export function shortDay(day: string | null | undefined): string {
  if (!day) return '--';
  const d = new Date(`${String(day).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? String(day) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
