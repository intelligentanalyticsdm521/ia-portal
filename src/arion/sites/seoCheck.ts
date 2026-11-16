/**
 * arion/sites/seoCheck.ts — the in-house SEO checker (SCOPE_ARION_REDESIGN step 5,
 * piece 6: "page and post scores in the lists ... Plain code, no AI"), in place
 * of Rank Math's score. Pure and DOM-free: the same facts give the same score
 * in the Pages list, the Posts list and the post editor.
 *
 *   factsFromHtml(html, path)   a compiled page (the Design Builder's output)
 *   factsFromPost(post, slug)   a post's own fields (what its page will say)
 *   scoreSeo(facts)             0-100, good / okay / poor, and each check in
 *                               plain words, worst first
 */

export interface SeoFacts {
  /** What search results show as the title. */
  title: string;
  description: string;
  h1: number;
  subheadings: number;
  words: number;
  images: number;
  imagesWithoutAlt: number;
  internalLinks: number;
  /** The page's address part (its last segment). */
  slug: string;
  /** The search it should be found for (posts), lower case; '' when not chosen. */
  keyword: string;
  /** The first 120 words, lower case (does the page say what it is about early?). */
  lead: string;
  noindex: boolean;
  /** Posts need more words than a contact page. */
  kind: 'page' | 'post';
}

export interface SeoCheckRow { id: string; ok: boolean; weight: number; words: string }
export interface SeoScore { score: number; grade: 'good' | 'okay' | 'poor'; checks: SeoCheckRow[]; noindex: boolean }

const decode = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&#8217;/g, "'");
const textOf = (html: string) => decode(html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const wordsOf = (t: string) => (t ? t.split(' ').filter((w) => /[A-Za-z0-9]/.test(w)).length : 0);

function bodyFacts(html: string) {
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const text = textOf(html);
  return {
    subheadings: (html.match(/<h[2-3]\b/gi) || []).length,
    words: wordsOf(text),
    images: imgs.length,
    // Only a MISSING alt attribute counts. An empty alt (alt="") is the correct markup for a decorative picture (W3C WCAG H67), so it passes.
    imagesWithoutAlt: imgs.filter((t) => !/[\s"'/]alt(?=[\s=/>])/i.test(t)).length,
    internalLinks: [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*"([^"]*)"/gi)].filter((m) => /^(\/(?!\/)|\.\.?\/|#)/.test(m[1]) && m[1] !== '#').length,
    lead: text.split(' ').slice(0, 120).join(' ').toLowerCase(),
  };
}

/** A compiled page: what its <head> and its main content say. */
export function factsFromHtml(html: string, path: string): SeoFacts {
  const title = decode(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').trim();
  const description = decode(/<meta name="description" content="([^"]*)"/i.exec(html)?.[1] ?? '').trim();
  const body = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? (/<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html);
  const b = bodyFacts(body);
  return {
    title, description, h1: (body.match(/<h1\b/gi) || []).length, ...b,
    slug: path.replace(/\/+$/, '').split('/').pop() || '',
    keyword: '', noindex: /<meta name="robots" content="[^"]*noindex/i.test(html), kind: 'page',
  };
}

/** A post's own fields (title, search title and description, body, address, focus search). */
export function factsFromPost(p: { title: string; seoTitle?: string | null; seoDescription?: string | null; excerpt?: string | null; bodyHtml: string; slug?: string; focusKeyword?: string | null; noindex?: boolean }, slug = p.slug ?? ''): SeoFacts {
  const b = bodyFacts(p.bodyHtml || '');
  return {
    title: String(p.seoTitle || p.title || '').trim(),
    description: String(p.seoDescription || p.excerpt || '').trim(),
    h1: p.title ? 1 : 0,
    ...b,
    slug,
    keyword: String(p.focusKeyword || '').trim().toLowerCase(),
    noindex: !!p.noindex,
    kind: 'post',
  };
}

/** 0-100 with each check in plain words, worst first. */
export function scoreSeo(f: SeoFacts): SeoScore {
  const rows: SeoCheckRow[] = [];
  const add = (id: string, ok: boolean, weight: number, good: string, bad: string) => rows.push({ id, ok, weight, words: ok ? good : bad });
  const tl = f.title.length;
  const dl = f.description.length;
  const minWords = f.kind === 'post' ? 300 : 150;
  add('title', tl > 0, 10, 'It has a title for search results.', 'Give it a title for search results.');
  add('title-length', tl >= 30 && tl <= 60, 10, `The title is a good length (${tl} characters).`, tl === 0 ? 'Search results show 30 to 60 characters of a title.' : tl < 30 ? `The title is short (${tl} characters): 30 to 60 says more in search results.` : `The title is long (${tl} characters): search results cut it after about 60.`);
  add('description', dl > 0, 10, 'It has a description for search results.', 'Write a description for search results (one or two sentences).');
  add('description-length', dl >= 70 && dl <= 160, 10, `The description is a good length (${dl} characters).`, dl === 0 ? 'A description of 70 to 160 characters shows in full in search results.' : dl < 70 ? `The description is short (${dl} characters): aim for 70 to 160.` : `The description is long (${dl} characters): search results cut it after about 160.`);
  add('h1', f.h1 === 1, 10, 'It has one main heading.', f.h1 === 0 ? 'Give the page one main heading (Heading, level H1).' : `It has ${f.h1} main headings: keep one, make the others smaller.`);
  add('words', f.words >= minWords, 10, `It has enough words (${f.words}).`, `It has ${f.words} words; IDA's guideline is ${minWords} or more so the page can answer the question (Google has no preferred word count).`);
  if (f.words >= 300) add('subheadings', f.subheadings > 0, 5, 'Subheadings break it up.', 'Break a long page up with subheadings.');
  add('alt', f.imagesWithoutAlt === 0, 10, f.images ? 'Every picture is described.' : 'No pictures to describe.', `${f.imagesWithoutAlt} of ${f.images} pictures have no alt text at all (people who cannot see them, and search engines, read it). Describe each one; for a picture that is only decoration, leave the alt text empty on purpose.`);
  add('links', f.internalLinks > 0, 5, 'It links to another page of the website.', 'Link to another page of your website (services, contact).');
  const home = f.kind === 'page' && f.slug === '';
  add('address', home || (f.slug.length > 0 && f.slug.length <= 60 && !/\d{4,}/.test(f.slug)), 5, home ? 'It is the home page.' : 'The address is short and readable.', 'Make the address short and readable (a few words, no long numbers).');
  if (f.kind === 'post') {
    if (!f.keyword) {
      add('keyword', false, 10, '', 'Choose the search this post should be found for.');
    } else {
      const k = f.keyword;
      const slugWords = k.replace(/[^a-z0-9]+/g, '-');
      add('keyword-title', f.title.toLowerCase().includes(k), 5, `"${k}" is in the title.`, `Put "${k}" in the title.`);
      add('keyword-description', f.description.toLowerCase().includes(k), 5, `"${k}" is in the description.`, `Put "${k}" in the description.`);
      add('keyword-lead', f.lead.includes(k), 5, `"${k}" is near the start.`, `Use "${k}" in the first paragraph.`);
      add('keyword-address', f.slug.includes(slugWords), 5, `"${k}" is in the address.`, `Put "${k}" in the address.`);
    }
  }
  const total = rows.reduce((a, r) => a + r.weight, 0);
  const got = rows.reduce((a, r) => a + (r.ok ? r.weight : 0), 0);
  const score = total ? Math.round((got / total) * 100) : 0;
  return {
    score,
    grade: score >= 80 ? 'good' : score >= 50 ? 'okay' : 'poor',
    checks: [...rows].sort((a, b) => Number(a.ok) - Number(b.ok) || b.weight - a.weight),
    noindex: f.noindex,
  };
}

export const GRADE_COLOR: Record<SeoScore['grade'], string> = { good: '#15803D', okay: '#B45309', poor: '#B91C1C' };
