/**
 * arion/sites/siteMigrationView.ts — the words and rows of Website > Pages >
 * Bring your current site over (12 Nov 2026; arion-api routes/arion/siteMigration.js,
 * lib/siteMigration/runner.js buildReport). Pure: the run the server gives in,
 * what the screen shows out, so every sentence is a node test.
 *
 * Words: plain, American spelling, no em dashes, no vendor names except
 * WordPress and HTML.
 */

export type MigrationKind = 'plugin' | 'wordpress' | 'html';
export type PageResult = 'imported' | 'imported_html' | 'kept' | 'not_imported';

export interface HtmlPart { name: string; why: string; kind?: string }
export interface MigrationPageRow {
  key: string;
  title: string;
  oldPath: string;
  newPath: string | null;
  pageId?: string;
  status: PageResult;
  change?: string | null;
  why?: string | null;
  canReplace?: boolean;
  htmlParts?: HtmlPart[];
  lost?: { name: string; why: string }[];
  forms?: { name: string; fields: number; purpose: string }[];
}
export interface MigrationPart { pageId?: string; status: PageResult | 'none'; change?: string | null; why?: string | null; canReplace?: boolean; htmlParts?: HtmlPart[] }
export interface MigrationReport {
  address: string;
  kind: MigrationKind;
  summary: { pages: number; imported: number; importedHtml: number; kept: number; notImported: number; morePages: number };
  pages: MigrationPageRow[];
  header: MigrationPart;
  footer: MigrationPart;
  menus: { name: string; items: number }[];
  forms: { name: string; fields: number; purpose: string; page: string; wasSentTo?: string }[];
  popups: { id: string; words: string; pages: string[]; html?: string }[];
  media: { copied: number; reused: number; failed: number; elsewhere: number; failedList?: string[] };
  redirects: { from: string; to: string }[];
  posts: { found: number } | null;
  stagingCreated: boolean;
  designBytes: number;
}
export interface MigrationProgress { phase: string; done?: number; total?: number; words?: string }
export interface MigrationRun {
  migrationId: string;
  address: string;
  kind: MigrationKind | null;
  status: 'running' | 'done' | 'failed';
  startedAt: string;
  finishedAt: string | null;
  startedBy: string | null;
  progress: MigrationProgress | null;
  report: MigrationReport | null;
  error: string | null;
}

export const KIND_WORDS: Record<MigrationKind, string> = {
  plugin: 'WordPress, through your connected website (every page as it was built)',
  wordpress: 'WordPress, from its published pages',
  html: 'HTML pages, from your sitemap and links',
};

export const RESULT_WORDS: Record<PageResult, string> = {
  imported: 'Imported',
  imported_html: 'Imported, with parts kept as HTML',
  kept: 'Kept as you have it',
  not_imported: 'Not imported',
};

export const RESULT_COLOR: Record<PageResult, string> = {
  imported: '#15803D',
  imported_html: '#B45309',
  kept: '#1D4ED8',
  not_imported: '#B91C1C',
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "64 pages: 3 imported, 61 imported with parts kept as HTML." */
export function summaryWords(s: MigrationReport['summary']): string {
  const parts = [`${s.imported} imported`];
  if (s.importedHtml) parts.push(`${s.importedHtml} imported with parts kept as HTML`);
  if (s.kept) parts.push(`${s.kept} kept as you have them`);
  if (s.notImported) parts.push(`${s.notImported} not imported`);
  let out = `${plural(s.pages, 'page')}: ${parts.join(', ')}.`;
  if (s.morePages) out += ` ${plural(s.morePages, 'more page')} were not read (the limit is 150 at a time).`;
  return out;
}

/** "Custom HTML, Flip box (2)": the parts of a page kept as HTML, counted by name. */
export function partsWords(parts: HtmlPart[] | undefined): string {
  if (!parts?.length) return '';
  const counts = new Map<string, number>();
  for (const p of parts) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  return [...counts].map(([name, n]) => (n > 1 ? `${name} (${n})` : name)).join(', ');
}

/** Why each named part is HTML, once per reason. */
export function partsWhy(parts: HtmlPart[] | undefined): string[] {
  const out = new Map<string, string>();
  for (const p of parts ?? []) if (!out.has(p.name)) out.set(p.name, `${p.name}: ${p.why}.`);
  return [...out.values()];
}

/** "Header: Imported, with parts kept as HTML (Custom HTML (3))", or "Header: none found". */
export function partLine(label: 'Header' | 'Footer', part: MigrationPart): string {
  if (!part || part.status === 'none') return `${label}: none found`;
  // One the old site has that came over empty (0 widgets) is Not imported, and says why (D-IMPORTER-ATOMIC-EMPTY).
  if (part.status === 'not_imported') return `${label}: ${RESULT_WORDS.not_imported}${part.why ? `. ${part.why.replace(/\.$/, '')}` : ''}`;
  const parts = partsWords(part.htmlParts);
  return `${label}: ${RESULT_WORDS[part.status]}${parts && part.status === 'imported_html' ? ` (${parts})` : ''}${part.status === 'kept' && part.why ? `. ${part.why}` : ''}`;
}

/** The line under Pictures. */
export function mediaWords(m: MigrationReport['media']): string {
  const bits = [`${plural(m.copied + m.reused, 'picture')} in your Media Library`];
  if (m.failed) bits.push(`${m.failed} could not be copied and keep their old address`);
  if (m.elsewhere) bits.push(`${m.elsewhere} on other websites were left where they are`);
  return `${bits.join('; ')}.`;
}

/** The progress line and how far along (0 to 100), or null when it is not counting yet. */
export function progressOf(run: MigrationRun | null): { words: string; percent: number | null } {
  if (!run || run.status !== 'running') return { words: '', percent: null };
  const p = run.progress;
  if (!p) return { words: 'Starting', percent: null };
  const phaseShare: Record<string, [number, number]> = { reading: [0, 5], pages: [5, 75], pictures: [75, 95], saving: [95, 100] };
  const [lo, hi] = phaseShare[p.phase] ?? [0, 0];
  const frac = p.total ? Math.min(1, (p.done ?? 0) / p.total) : 0;
  const percent = p.phase in phaseShare ? Math.round(lo + (hi - lo) * frac) : null;
  const count = p.total && p.phase === 'pages' ? ` (${Math.min(p.total, (p.done ?? 0) + 1)} of ${p.total})` : '';
  return { words: `${p.words || 'Working'}${count}`, percent };
}

/** The rows a person can tick to replace with the import (kept pages, header and footer). */
export function replaceable(report: MigrationReport | null): { id: string; label: string; why: string }[] {
  if (!report) return [];
  const out: { id: string; label: string; why: string }[] = [];
  for (const r of report.pages) if (r.canReplace && r.pageId) out.push({ id: r.pageId, label: `${r.title} (${r.newPath ?? r.oldPath})`, why: r.why || '' });
  if (report.header.canReplace && report.header.pageId) out.push({ id: report.header.pageId, label: 'Header', why: report.header.why || '' });
  if (report.footer.canReplace && report.footer.pageId) out.push({ id: report.footer.pageId, label: 'Footer', why: report.footer.why || '' });
  return out;
}

/** What the page id of the home page is in the import (for Open in Website Studio). */
export function firstPageId(report: MigrationReport | null): string {
  const home = report?.pages.find((r) => r.key === '/' && r.pageId && r.status !== 'not_imported');
  return home?.pageId || report?.pages.find((r) => r.pageId && r.status !== 'not_imported')?.pageId || '';
}

/** The start button's words. */
export function startWords(run: MigrationRun | null): string {
  if (run?.status === 'running') return 'Bringing it over...';
  return run?.report ? 'Bring it over again' : 'Bring it over';
}

export default { partLine, summaryWords, partsWords, partsWhy, mediaWords, progressOf, replaceable, firstPageId, startWords, RESULT_WORDS, KIND_WORDS };
