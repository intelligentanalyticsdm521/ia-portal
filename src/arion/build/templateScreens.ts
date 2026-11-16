/**
 * arion/build/templateScreens.ts — the pure half of the template library's
 * screens in the website build (walks/MOCKUP_TEMPLATE_LIBRARY_SCREENS_2026-11-16.html,
 * PLAN_IDA_WORK 7.10; built with each Recommended answer behind arion-api's
 * ARION_TEMPLATE_CONTENT, which is off by default):
 *
 *   A  "Year you started"            foundedYearProblem, YEAR_WORDS
 *   B  "Use my own job photos"       photoSlots: the top of Home, About and up
 *                                    to 4 service pages (the places the AI
 *                                    picture plan fills today, by the same keys)
 *   G  "Try another style"           isTemplateBuild
 *      "Your website can say more"   leftOutLines (the owner)
 *      IDA Basic check               staffCheck (IA only, when IA builds)
 *
 * The screens show only when the prefill says templatePath.on (the server
 * decides; the Portal never guesses). No React, no DOM.
 */
import type { BuildView } from './buildApi';

/** The words of step A's new field (the mockup's, word for word). */
export const YEAR_WORDS = Object.freeze({
  label: 'Year you started',
  hint: 'Optional. Your website says how long you have been in business only when you fill this in.',
  placeholder: '2016',
  problem: 'Year you started: use a year like 2016.',
});

/** The first year the field takes; the last is this year (the same rule as arion-api and the Business Profile). */
export const FIRST_YEAR = 1800;

/** null when the year is fine or empty (it is optional); else the sentence that stops Next. */
export function foundedYearProblem(v: string | null | undefined, now: Date = new Date()): string | null {
  const t = String(v ?? '').trim();
  if (!t) return null;
  if (!/^\d{4}$/.test(t)) return YEAR_WORDS.problem;
  const n = Number(t);
  return n >= FIRST_YEAR && n <= now.getUTCFullYear() ? null : YEAR_WORDS.problem;
}

/** Step B's photo words (the mockup's). */
export const PHOTO_WORDS = Object.freeze({
  hint: 'Add up to 6. Each one goes where it says. Any place you leave empty gets a drawn stand-in in your brand colors, marked until you add a photo in Website Studio.',
  upload: 'Upload a photo',
  change: 'Change the photo',
  remove: 'Remove',
  uploading: 'Uploading...',
  paste: 'or paste its address (https://...)',
  failed: 'The photo could not be uploaded:',
});

export interface PhotoSlot { key: string; label: string; alt: string }

/** A service page's title, as arion-api's studioAdapter serviceTitle makes it. */
export function serviceTitle(name: string): string {
  return String(name || '').trim().replace(/\s+/g, ' ').split(' ').map((w) => (/[A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

/**
 * The places a photo can go, in order: the top of Home, About, then the first
 * 4 services' pages (6 at most). The keys are arion-api's picture keys
 * (buildPictures.js picturePlan / ownPictures: hero, about, service:<title in lower case>).
 */
export function photoSlots(services: string[], businessName = ''): PhotoSlot[] {
  const who = businessName.trim() || 'our team';
  const out: PhotoSlot[] = [
    { key: 'hero', label: 'Top of your Home page', alt: `${who} at work` },
    { key: 'about', label: 'Your About page', alt: `${who} at work` },
  ];
  const seen = new Set<string>();
  for (const s of services) {
    const title = serviceTitle(s);
    const key = `service:${title.toLowerCase()}`;
    if (!title || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, label: `${title} page`, alt: `${title} by ${who}` });
    if (out.length >= 6) break;
  }
  return out;
}

/** A picture the owner gave, by its key (an https address only). */
export function photoAt(pictures: Record<string, { src: string } | null | undefined> | undefined, key: string): string {
  const src = pictures?.[key]?.src || '';
  return /^https:\/\//.test(src) ? src : '';
}

/* ── G. Ready ─────────────────────────────────────────────────────────── */

export interface LeftOut { page: string; pageTitle?: string; kind: string; section?: string; needs?: string[] }
export interface CheckRow { id: string; pass: boolean; note: string }
export interface TemplateContent {
  source: 'template' | 'ai';
  library?: string; industry?: string; theme?: string | null; seed?: number;
  left?: LeftOut[];
  grade?: { score: number; readingGrade: number | null; checks: CheckRow[] };
}

/** Was this build written from the template library (so it has other styles)? */
export function isTemplateBuild(build: Pick<BuildView, 'result'> | null | undefined): boolean {
  return (build?.result as { content?: TemplateContent } | null | undefined)?.content?.source === 'template';
}

function contentOf(build: Pick<BuildView, 'result'> | null | undefined): TemplateContent | null {
  return ((build?.result as { content?: TemplateContent } | null | undefined)?.content) || null;
}

/** The words under Try another style (the mockup's). */
export const RESTYLE_WORDS = Object.freeze({
  button: 'Try another style',
  busy: 'Starting...',
  hint: 'Try another style: the same facts in other words and another layout. The style you have now is kept in Versions in Website Studio.',
  fullerTitle: 'Your website can say more',
  fullerLead: 'We only write what you told us, so these were left out:',
  addThem: 'Add them and build again',
});

/** "Services page, Questions and answers: add your opening hours or the towns you work in." One per section, no repeats. */
export function leftOutLines(build: Pick<BuildView, 'result'> | null | undefined): string[] {
  const c = contentOf(build);
  if (!c || c.source !== 'template') return [];
  const out: string[] = [];
  for (const l of c.left || []) {
    const page = String(l.pageTitle || l.page || '').trim();
    const section = String(l.section || l.kind || '').trim();
    if (!page || !section) continue;
    const needs = (l.needs || []).filter(Boolean);
    const line = needs.length ? `${page} page, ${section}: add ${needs.join(' or ')}.` : `${page} page, ${section}.`;
    if (!out.includes(line)) out.push(line);
  }
  return out;
}

/** IA only: "IDA Basic check: 9 of 10 passed" and the checks that did not pass. null when there is no grade. */
export function staffCheck(build: Pick<BuildView, 'result'> | null | undefined): { title: string; failed: string[]; detail: string } | null {
  const c = contentOf(build);
  if (!c || c.source !== 'template' || !c.grade || !Array.isArray(c.grade.checks)) return null;
  const total = c.grade.checks.length;
  const passed = c.grade.checks.filter((x) => x.pass).length;
  const bits = [c.grade.readingGrade != null ? `Reading grade ${c.grade.readingGrade}.` : '', c.library ? `Built from the library ${c.library}${c.industry ? `, ${c.industry}` : ''}${c.theme ? `, theme ${c.theme}` : ''}.` : ''];
  return {
    title: `IDA Basic check: ${passed} of ${total} passed`,
    failed: c.grade.checks.filter((x) => !x.pass).map((x) => `Not passed: "${x.note}"`),
    detail: bits.filter(Boolean).join(' '),
  };
}

/** A file as a data: address (the photo upload sends it to arion-api as base64, like the logo). */
export function fileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('The file could not be read.'));
    r.readAsDataURL(file);
  });
}
