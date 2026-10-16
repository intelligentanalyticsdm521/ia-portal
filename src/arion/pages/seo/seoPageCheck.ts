/**
 * The pure half of the "Check this page" panel on SEO -> Keywords (scope
 * SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md section 3, the on-page
 * checker). The panel asks GET /arion/seo/keywords/page-check for one page of
 * the site against one keyword; everything it decides before drawing (what the
 * person typed, the order of the checks, the words for each source and each
 * number) lives here so test/seo-page-check-panel.test.mjs can pin it.
 *
 * No React, no network, no import.meta.env.
 */

export type PageCheckStatus = 'pass' | 'warn' | 'fail' | 'unknown';

export interface PageCheckItem {
  key: string;
  label: string;
  status: PageCheckStatus;
  detail: string;
}

export interface PageCheckSource {
  state: string;
  line: string;
}

export interface PageCheckSearchRow {
  query: string;
  clicks: number;
  impressions: number;
  ctrPct: number | null;
  position: number | null;
}

export interface PageCheckIssue {
  key: string;
  category: string;
  severity: 'error' | 'warning' | 'notice' | string;
  httpStatus: number | null;
  detail: string | null;
}

export interface PageCheckReport {
  url: string;
  keyword: string;
  checkedAt: string;
  ourScore: { label: string; value: number | null };
  counts: Record<PageCheckStatus, number>;
  checks: PageCheckItem[];
  page: {
    postId: number | null;
    permalink: string;
    postTitle: string | null;
    title: string | null;
    titleFrom: 'seo_settings' | 'page_title';
    description: string | null;
    descriptionLength: number | null;
    focusKeywords: string[];
    h1: number | null;
    h2: number | null;
    h3: number | null;
    words: number | null;
    noindex: boolean;
    lastModified: string | null;
  } | null;
  intent: { value: string | null; words: string | null; line: string | null; tracked: boolean | null };
  searches: PageCheckSearchRow[] | null;
  crawl: {
    run: { id: number; finishedAt: string; ourScore: number | null } | null;
    reached: boolean | null;
    /** Our crawl did not read the page because the site's robots.txt keeps search engines out. */
    blocked?: boolean;
    /** The page as our crawler was served it, when the crawl read it. */
    served?: { httpStatus: number | null; finalUrl: string | null; title: string | null; description: string | null; h1: number | null; words: number | null; canonicalUrl: string | null; noindex: boolean } | null;
    issues: PageCheckIssue[];
  };
  speed: { performance: number | null; lcpMs: number | null; cls: number | null; tbtMs: number | null; realVisitors: string | null; testedAt: string | null } | null;
  sources: { website: PageCheckSource; crawl: PageCheckSource; speed: PageCheckSource; searchConsole: PageCheckSource };
}

export const PANEL_TITLE = 'Check this page';
export const PANEL_INTRO =
  'Pick a page on your site and the keyword you want it found for. We read the page from your website, our latest crawl of the site, Google\'s speed test and Search Console, and say what helps and what holds it back.';
export const CHECKING_WORDS = 'Checking… the speed test can take up to a minute.';
export const BUTTON_WORDS = 'Check this page';

export const KEYWORD_MIN = 2;
export const KEYWORD_MAX = 120;

/** The page box starts on the home page (plain http only for the dev stack's own loopback site). */
export function defaultPageUrl(domain: string | null | undefined): string {
  const d = String(domain || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  if (!d) return '';
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(d);
  return `${loopback ? 'http' : 'https'}://${d}/`;
}

/**
 * The last check on each site, kept for as long as the Portal is open. The
 * Keywords page redraws itself whenever its keyword list reloads (adding a
 * keyword, the site list refreshing), which would otherwise throw away what
 * the person typed and the report they were reading.
 */
export interface RememberedCheck { url: string; keyword: string; report: PageCheckReport | null }
const remembered = new Map<string, RememberedCheck>();
export function rememberCheck(siteId: string | null | undefined, value: RememberedCheck): void {
  if (siteId) remembered.set(siteId, value);
}
export function recallCheck(siteId: string | null | undefined, domain: string | null | undefined): RememberedCheck {
  const hit = siteId ? remembered.get(siteId) : undefined;
  return hit || { url: defaultPageUrl(domain), keyword: '', report: null };
}
export function _forgetChecks(): void { remembered.clear(); }

/** A check answer is drawn only when the site it was asked for is still the one shown. */
export function answerIsForShownSite(askedFor: string | null | undefined, shown: string | null | undefined): boolean {
  return Boolean(askedFor) && askedFor === shown;
}

/** Why the button cannot be pressed yet, or null. The server checks again. */
export function pageCheckInputError(url: string, keyword: string): string | null {
  if (!String(url || '').trim()) return 'Type the address of a page on this site.';
  const k = String(keyword || '').replace(/\s+/g, ' ').trim();
  if (k.length < KEYWORD_MIN) return 'Type the keyword you want this page found for.';
  if (k.length > KEYWORD_MAX) return `Keep the keyword under ${KEYWORD_MAX} characters.`;
  return null;
}

/** What each status looks like, in the page's own colors. */
export const STATUS_LOOK: Record<PageCheckStatus, { word: string; color: string; background: string }> = {
  fail: { word: 'Fix', color: '#b91c1c', background: '#fee2e2' },
  warn: { word: 'Improve', color: '#92400e', background: '#fef3c7' },
  pass: { word: 'Good', color: '#166534', background: '#dcfce7' },
  unknown: { word: 'Not checked', color: '#4b5563', background: '#f3f4f6' },
};

const ORDER: Record<PageCheckStatus, number> = { fail: 0, warn: 1, pass: 2, unknown: 3 };

/** Fix first, then Improve, then Good, then Not checked; the server's order inside each. */
export function orderChecks(checks: PageCheckItem[] | null | undefined): PageCheckItem[] {
  return (checks || [])
    .map((c, i) => ({ c, i }))
    .sort((a, b) => (ORDER[a.c.status] ?? 9) - (ORDER[b.c.status] ?? 9) || a.i - b.i)
    .map((x) => x.c);
}

/** "2 to fix · 3 to improve · 8 good · 1 not checked" (parts with 0 left out). */
export function countsLine(counts: Partial<Record<PageCheckStatus, number>> | null | undefined): string {
  const c = counts || {};
  const parts: string[] = [];
  if (c.fail) parts.push(`${c.fail} to fix`);
  if (c.warn) parts.push(`${c.warn} to improve`);
  if (c.pass) parts.push(`${c.pass} good`);
  if (c.unknown) parts.push(`${c.unknown} not checked`);
  return parts.join(' · ') || 'No checks ran.';
}

/** Our score, labelled ours, or the reason there is none. */
export function scoreWords(score: { label: string; value: number | null } | null | undefined): string {
  if (!score || score.value === null || score.value === undefined) return 'Our score for this page: not enough could be checked to give one.';
  return `${score.label}: ${score.value} of 100`;
}

export const SOURCE_LABELS: Array<[keyof PageCheckReport['sources'], string]> = [
  ['website', 'Your website'],
  ['crawl', 'Our crawl'],
  ['speed', 'Speed test'],
  ['searchConsole', 'Search Console'],
];

/** One row per source: its name, whether it was read, and its own sentence. */
export function sourceRows(sources: PageCheckReport['sources'] | null | undefined): Array<{ key: string; label: string; read: boolean; line: string }> {
  return SOURCE_LABELS.map(([key, label]) => {
    const s = sources?.[key];
    const read = Boolean(s && (s.state === 'ok' || s.state === 'partial'));
    return { key, label, read, line: s?.line || 'Not read.' };
  });
}

export function secondsWords(ms: number | null | undefined): string {
  return ms === null || ms === undefined || !Number.isFinite(ms) ? '—' : `${(ms / 1000).toFixed(1)} s`;
}

const REAL_VISITOR_WORDS: Record<string, string> = { FAST: 'Fast', AVERAGE: 'Average', SLOW: 'Slow' };
export function realVisitorWords(category: string | null | undefined): string {
  return category && REAL_VISITOR_WORDS[category] ? REAL_VISITOR_WORDS[category] : 'Not enough visitors to tell';
}

export function positionWords(p: number | null | undefined): string {
  return p === null || p === undefined ? '—' : String(p);
}

const SEVERITY_LOOK: Record<string, PageCheckStatus> = { error: 'fail', warning: 'warn', notice: 'unknown' };
/** A crawl problem drawn with the check colors: error = Fix, warning = Improve, notice = grey. */
export function issueLook(severity: string): { word: string; color: string; background: string } {
  const s = SEVERITY_LOOK[severity] || 'unknown';
  return s === 'unknown' ? { ...STATUS_LOOK.unknown, word: 'Note' } : STATUS_LOOK[s];
}

/**
 * The page facts table: label and value, only the facts we were given. The
 * title Google is served is added when it differs from the website's.
 */
export function pageFacts(page: PageCheckReport['page'], served?: PageCheckReport['crawl']['served']): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  if (!page) {
    if (served?.title) out.push(['Title as served', served.title]);
    return out;
  }
  out.push(['Title', page.title || '(none)']);
  if (served?.title && served.title !== page.title) out.push(['Title as served', served.title]);
  if (page.description !== null) out.push(['Description', page.description || '(none)']);
  out.push(['Focus keyword', page.focusKeywords.length ? page.focusKeywords.join(', ') : '(none set)']);
  if (page.h1 !== null) out.push(['Headings', `${page.h1} main · ${page.h2 ?? 0} sub · ${page.h3 ?? 0} minor`]);
  if (page.words !== null) out.push(['Words', page.words.toLocaleString('en-US')]);
  return out;
}
