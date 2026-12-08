/**
 * arion/build/buildInterview.ts — the pure half of the website interview, the
 * shop and the read-back (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06, approved
 * 6 Nov 2026; mockup tabs 3 to 5). No React, no DOM, no fetch.
 *
 *   Interview   after step A, ARGUS asks only what changes the website, one
 *               question at a time, "Question n of about 6"; done is
 *               "Here's what I learned" (the summary every page is written from)
 *   Shop        Pro and up (the prefill marks it locked below Pro); the shop
 *               form's products, a price in dollars kept as cents
 *   Read-back   "Here's the website I'll build": the pages, what it says about
 *               the business (the owner's words only), and no reviews until
 *               there are real ones
 */
import type {
  BuildBusiness, InterviewAnswer, InterviewMessage, InterviewQuestion, InterviewSummary, PageChoice, ShopProduct, StartInputs,
} from './buildApi';
import { tierMeets } from '../../lib/entitlements';
import { BRAND } from "../../config/brand";

/** At most 6 owner answers (the server's `max`; this is only the start). */
export const INTERVIEW_MAX = 6;

export interface InterviewState {
  /** The conversation so far, oldest first (ARGUS's questions and the owner's answers). */
  messages: InterviewMessage[];
  /** The question on screen, when ARGUS is asking. */
  turn: InterviewQuestion | null;
  asked: number;
  max: number;
  summary: InterviewSummary | null;
  /** idle: not opened yet; asking: a question is up; done: Here's what I learned; failed: the call did not answer. */
  status: 'idle' | 'asking' | 'done' | 'failed';
  reason: string | null;
  /** The owner pressed Change something: the next answer is a correction. */
  changing: boolean;
}

export function emptyInterview(): InterviewState {
  return { messages: [], turn: null, asked: 0, max: INTERVIEW_MAX, summary: null, status: 'idle', reason: null, changing: false };
}

const str = (x: unknown, max = 2000) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
const TOPICS = ['service', 'shop', 'audience', 'difference', 'pictures', 'other'];
const REASONS = ['enough', 'max_questions', 'cost_cap', 'owner_skipped'];

/** The summary as the screens take it, or null when it is not one. */
export function cleanSummary(raw: unknown): InterviewSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const lines = Array.isArray(s.lines) ? s.lines.map((l) => str(l, 400)).filter(Boolean).slice(0, 12) : [];
  const services = Array.isArray(s.services)
    ? s.services.map((x) => ({ name: str((x as { name?: unknown })?.name, 120), details: str((x as { details?: unknown })?.details, 600) })).filter((x) => x.name).slice(0, 12)
    : [];
  const shopRaw = s.shop as { wanted?: unknown; allowed?: unknown } | null | undefined;
  const shop = shopRaw && typeof shopRaw === 'object' ? { wanted: shopRaw.wanted === true, allowed: shopRaw.allowed === true } : null;
  // The area correction (D-FREESITE-INTERVIEW-LOCATION-STUCK, 8 Dec 2026): passed back at /start, where the server checks it again.
  return { lines, services, shop, notes: str(s.notes, 1000), ...(s.area === 'anywhere' ? { area: 'anywhere' as const } : {}) };
}

/** The server's answer checked: a question with its text, or a done with a summary. Anything else is null (said as a failure). */
export function cleanAnswer(raw: unknown): InterviewAnswer | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as { turn?: Record<string, unknown>; asked?: unknown; max?: unknown };
  const t = a.turn;
  if (!t || typeof t !== 'object') return null;
  const asked = Number.isFinite(Number(a.asked)) ? Math.max(0, Math.floor(Number(a.asked))) : 0;
  const max = Number.isFinite(Number(a.max)) && Number(a.max) > 0 ? Math.floor(Number(a.max)) : INTERVIEW_MAX;
  if (t.kind === 'question') {
    const text = str(t.text, 600);
    if (!text) return null;
    const choices = Array.isArray(t.choices) ? t.choices.map((c) => str(c, 80)).filter(Boolean).slice(0, 4) : [];
    const topic = (TOPICS.includes(String(t.topic)) ? t.topic : 'other') as InterviewQuestion['topic'];
    const up = t.upsell as { feature?: unknown; plan?: unknown; text?: unknown } | undefined;
    const q: InterviewQuestion = { kind: 'question', text, choices, topic };
    if (str(t.service, 120)) q.service = str(t.service, 120);
    if (up && typeof up === 'object' && up.feature === 'shop') q.upsell = { feature: 'shop', plan: 'pro', text: str(up.text, 300) };
    return { turn: q, asked, max };
  }
  if (t.kind === 'done') {
    const summary = cleanSummary(t.summary);
    if (!summary) return null;
    const reason = (REASONS.includes(String(t.reason)) ? t.reason : 'enough') as 'enough';
    return { turn: { kind: 'done', reason, summary }, asked, max };
  }
  return null;
}

/** The conversation after the server answered: a question goes on screen (and into the conversation), a done shows what ARGUS learned. */
export function applyAnswer(s: InterviewState, a: InterviewAnswer): InterviewState {
  if (a.turn.kind === 'question') {
    return { ...s, messages: [...s.messages, { from: 'argus', text: a.turn.text }], turn: a.turn, asked: a.asked, max: a.max, status: 'asking', changing: false };
  }
  return { ...s, turn: null, asked: a.asked, max: a.max, summary: a.turn.summary, status: 'done', reason: a.turn.reason, changing: false };
}

/** The owner's answer (a quick pick or typed words) added to the conversation. Blank adds nothing. */
export function withOwnerAnswer(s: InterviewState, text: string): InterviewState {
  const t = String(text || '').trim();
  if (!t) return s;
  return { ...s, messages: [...s.messages, { from: 'owner', text: t.slice(0, 2000) }], turn: null };
}

/** Change something: ARGUS asks what to change, the owner's next words are the correction. */
export const CHANGE_QUESTION = 'What should I change?';
export function startChange(s: InterviewState): InterviewState {
  return { ...s, messages: [...s.messages, { from: 'argus', text: CHANGE_QUESTION }], status: 'asking', changing: true, turn: { kind: 'question', text: CHANGE_QUESTION, choices: [], topic: 'other' } };
}

/** "Question 3 of about 6": the question on screen is the owner's next answer. */
export function questionMeter(s: Pick<InterviewState, 'asked' | 'max'>): string {
  const max = s.max > 0 ? s.max : INTERVIEW_MAX;
  return `Question ${Math.min(s.asked + 1, max)} of about ${max}`;
}

/** Why the interview stopped, said plainly on the summary (no reason line when it simply had enough). */
export function doneWords(reason: string | null): string | null {
  if (reason === 'max_questions') return 'That was my last question.';
  if (reason === 'cost_cap') return 'I have enough to build with, so no more questions.';
  if (reason === 'owner_skipped') return 'You skipped the rest, so I build with what you told me.';
  return null;
}

/** What the build is handed: the summary and the conversation, only once there is a summary. */
export function interviewForStart(s: InterviewState): StartInputs['interview'] {
  return s.summary ? { summary: s.summary, messages: s.messages } : undefined;
}

/** The conversation as a draft keeps it, or a fresh one when it is unreadable. */
export function readInterviewDraft(raw: unknown): InterviewState {
  if (!raw || typeof raw !== 'object') return emptyInterview();
  const d = raw as Partial<InterviewState>;
  const messages = Array.isArray(d.messages)
    ? d.messages.filter((m) => m && (m.from === 'argus' || m.from === 'owner') && typeof m.text === 'string' && m.text.trim()).map((m) => ({ from: m.from, text: m.text }))
    : [];
  const summary = cleanSummary(d.summary);
  const lastArgus = messages.length && messages[messages.length - 1].from === 'argus' ? messages[messages.length - 1].text : '';
  // The question on screen comes back with its quick picks; without them, the last question ARGUS asked (answered by typing).
  const turn = (d.turn ? cleanAnswer({ turn: d.turn, asked: d.asked, max: d.max })?.turn : null)
    || (lastArgus && d.status !== 'done' ? { kind: 'question' as const, text: lastArgus, choices: [], topic: 'other' as const } : null);
  const status: InterviewState['status'] = summary && d.status === 'done' ? 'done' : messages.length ? 'asking' : 'idle';
  return {
    messages,
    turn: status === 'asking' && turn && turn.kind === 'question' ? turn : null,
    asked: Number.isFinite(Number(d.asked)) ? Math.max(0, Number(d.asked)) : 0,
    max: Number(d.max) > 0 ? Number(d.max) : INTERVIEW_MAX,
    summary,
    status,
    reason: typeof d.reason === 'string' ? d.reason : null,
    changing: d.changing === true && status === 'asking',
  };
}

/* -- The shop (Pro and up). -- */

export const SHOP_PAGE = 'shop';
export const SHOP_PLAN_WORDS = 'Comes with ARION Pro';

export function shopChoice(choices: PageChoice[]): PageChoice | null {
  return choices.find((c) => c.id === SHOP_PAGE) || null;
}

/** Locked below Pro: what the prefill says; a prefill that does not say reads the site's plan. */
export function pageLocked(choice: PageChoice | null, tier: string | null | undefined): boolean {
  if (!choice) return true;
  if (typeof choice.locked === 'boolean') return choice.locked;
  return choice.id === SHOP_PAGE ? !tierMeets(tier, 'pro') : false;
}

/** The interview said the owner wants a shop and the plan has it: Shop is ticked. */
export function shouldTickShop(summary: InterviewSummary | null, choices: PageChoice[], tier: string | null | undefined): boolean {
  const c = shopChoice(choices);
  return !!(summary?.shop?.wanted && summary.shop.allowed && c && !pageLocked(c, tier));
}

/** One row of the "Your shop products" form, as typed. */
export interface ProductRow { name: string; price: string; description: string; imageUrl: string; assetId?: string }

export function emptyProduct(): ProductRow {
  return { name: '', price: '', description: '', imageUrl: '' };
}

/** "$1,234.50", "9.99" or "10" as cents; anything else (or nothing above zero) is null. */
export function priceToCents(text: string): number | null {
  const t = String(text || '').trim().replace(/^\$\s*/, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(Number(t) * 100);
  return cents > 0 && cents < 100_000_000 ? cents : null;
}

export function centsToPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const blankRow = (r: ProductRow) => !r.name.trim() && !r.price.trim() && !r.description.trim() && !r.imageUrl.trim();

/** What stops Next on the shop form, in plain words. Empty rows are ignored (none at all = add them later). */
export function productProblems(rows: ProductRow[]): string[] {
  const out: string[] = [];
  rows.forEach((r, i) => {
    if (blankRow(r)) return;
    const n = `Product ${i + 1}`;
    if (!r.name.trim()) out.push(`${n}: type its name.`);
    if (priceToCents(r.price) === null) out.push(`${r.name.trim() || n}: type a price like 9.99.`);
    if (r.imageUrl.trim() && !/^https:\/\/\S+\.\S+/i.test(r.imageUrl.trim())) out.push(`${r.name.trim() || n}: the photo address should start with https://.`);
  });
  return out;
}

/** The products the build is handed: only filled-in rows that pass. */
export function productsForStart(rows: ProductRow[]): ShopProduct[] {
  const out: ShopProduct[] = [];
  for (const r of rows) {
    const priceCents = priceToCents(r.price);
    if (blankRow(r) || !r.name.trim() || priceCents === null) continue;
    const p: ShopProduct = { name: r.name.trim().slice(0, 120), priceCents };
    if (r.description.trim()) p.description = r.description.trim().slice(0, 500);
    if (/^https:\/\//i.test(r.imageUrl.trim())) p.imageUrl = r.imageUrl.trim();
    if (r.assetId) p.assetId = r.assetId;
    out.push(p);
  }
  return out.slice(0, 50);
}

export function readProductsDraft(raw: unknown): ProductRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r) => r && typeof r === 'object').map((r) => ({
    name: str(r.name, 120), price: str(r.price, 20), description: str(r.description, 500), imageUrl: str(r.imageUrl, 1000),
    ...(typeof r.assetId === 'string' && r.assetId ? { assetId: r.assetId } : {}),
  })).slice(0, 50);
}

/* -- The read-back: "Here's the website I'll build" (mockup tab 5). Only what
   the owner gave; anything not known is left out, never made up. -- */

export interface ReadBack { pages: string[]; about: string[] }

const hasReviews = (b: Pick<BuildBusiness, 'reviewsUrl'>) => /^https?:\/\//i.test(String(b.reviewsUrl || '').trim());
export const NO_REVIEWS_LINE = 'No reviews until you have real ones';

export function readBack(o: {
  choices: PageChoice[];
  pages: string[];
  business: Pick<BuildBusiness, 'services' | 'reviewsUrl' | 'tagline' | 'differentiators' | 'targetAudience' | 'foundedYear'> & { areaText?: string };
  summary: InterviewSummary | null;
  products: ShopProduct[];
}): ReadBack {
  const pages: string[] = [];
  const detailsFor = (name: string) => o.summary?.services.find((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase())?.details || '';
  for (const c of o.choices) {
    if (!o.pages.includes(c.id) && !c.required) continue;
    if (c.id === 'services') {
      pages.push('Services');
      for (const s of o.business.services) {
        const d = detailsFor(s);
        pages.push(d ? `${s}: ${d}` : s);
      }
    } else if (c.id === SHOP_PAGE) {
      const n = o.products.length;
      pages.push(n ? `Shop (${n} product${n === 1 ? '' : 's'})` : 'Shop (add your products in your shop; no made-up products)');
    } else if (c.id === 'reviews') {
      // The Reviews page is built only with a real reviews page to send people to.
      if (hasReviews(o.business)) pages.push('Reviews (links to your real reviews)');
    } else if (c.id === 'contact') {
      pages.push(`Contact (with a form connected to your ${BRAND.platformName} CRM)`);
    } else {
      pages.push(c.title);
    }
  }
  const about: string[] = [];
  if (o.summary?.lines.length) about.push(...o.summary.lines);
  else {
    const b = o.business;
    if (b.tagline.trim()) about.push(`"${b.tagline.trim()}" (your words)`);
    if (b.differentiators.trim()) about.push(b.differentiators.trim());
    if (b.targetAudience.trim()) about.push(`For ${b.targetAudience.trim()}`);
    if (b.areaText?.trim()) about.push(`Where you work: ${b.areaText.trim()}`);
  }
  // Year you started (template library screens): said only when the owner gave it.
  const year = String(o.business.foundedYear || '').trim();
  if (/^\d{4}$/.test(year)) about.push(`Started in ${year}`);
  about.push(hasReviews(o.business) ? 'Reviews only from your real reviews page' : NO_REVIEWS_LINE);
  return { pages, about };
}

/** Opening the panel (or after a refresh) asks the server only when the owner is owed a turn: nothing asked yet, or the owner answered last. */
export function needsCall(s: InterviewState): boolean {
  if (s.status === 'done') return false;
  return s.messages.length === 0 || s.messages[s.messages.length - 1].from === 'owner';
}

/** The upgrade words after "Comes with ARION Pro" (the server's words may start with it; it is said once). */
export function upgradeRest(text: string | null | undefined): string {
  return String(text || '').trim().replace(/^comes with arion pro\s*[.:,;]?\s*/i, '');
}
