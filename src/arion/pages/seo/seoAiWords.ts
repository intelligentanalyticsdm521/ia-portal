// seoAiWords.ts — the words and small pure helpers the AI Search Results and
// AI Prompts pages show for OUR AI answer checks (arion-api
// routes/arion/seoAi.js, lib/seoAi/*). One place, so the words are pinned by
// test/seo-ai-pages.test.mjs and every page says the same thing.
//
// Brandon, 11 Oct 2026: AI checks are weekly at most (the old copy promised
// daily); none on Starter and Essentials; Perplexity is never an engine. Our
// visibility score is ours, labelled ours, with its formula on the page.

import type { SeoAiPromptEngineCheck, SeoAiEngine } from '../../../lib/arionApi';

export const NO_CHECK_YET = 'No check yet';
export const PROMPTS_TITLE = 'AI Search Prompts';
export const PROMPTS_INTRO =
  'Type a question the way someone would ask an AI assistant. We ask it on every engine your plan includes, once a week, and record whether your business is named, where it is named, and which pages are cited.';
export const PROMPTS_TIERS =
  'AI prompts come with the SEO add-on at Growth (Google AI Overviews and Google AI Mode) and Authority (adds ChatGPT, Gemini and Claude).';
export const PROMPTS_UPSELL =
  'See which questions your business is named in across Google AI Overviews, Google AI Mode, ChatGPT, Gemini and Claude, and which competitors are named beside you.';
export const IMPORT_BUTTON = 'Copy the prompts already tracked';
export const IMPORT_INTRO = 'This site already has prompts in the earlier tracker. Copy them here so our weekly checks ask the same questions.';
export const FULL_WORDS = (cap: number) => `This site has ${cap} prompts, the most your plan includes. Remove one to add another.`;
export const ADD_BUTTON = 'Add prompt';
export const REMOVE_BUTTON = 'Remove';
export const NOT_ON_PROMPT = 'Not asked here';

export const HOW_WE_SCORE_TITLE = 'How we score it';
export const HOW_WE_SCORE_SUB = 'Our visibility score, from 0 to 100. It is our own formula, worked out from the answers we stored.';
export const SEARCH_NO_CHECK_INTRO =
  'Nothing has been checked for this site yet. Once checks run, each prompt is asked on each engine once a week and every answer shows here with its date.';
export const SEARCH_NO_ANSWER = 'The engine gave no answer for this question on that day.';

/** Our visibility score as text: "72 of 100", or "No check yet". */
export function visibilityText(v: number | null | undefined): string {
  return v == null || !Number.isFinite(Number(v)) ? NO_CHECK_YET : `${Math.round(Number(v))} of 100`;
}

/** One prompt on one engine, in words for the AI Prompts table. Pure. */
export function checkWords(c: SeoAiPromptEngineCheck | null | undefined): { main: string; sub: string | null; tone: 'ok' | 'warn' | 'info' | 'none' } {
  if (c == null) return { main: NOT_ON_PROMPT, sub: null, tone: 'none' };
  if (!c.checked) return { main: NO_CHECK_YET, sub: c.nextDue ? `Due ${c.nextDue}` : null, tone: 'info' };
  const parts: string[] = [];
  let main: string;
  let tone: 'ok' | 'warn' | 'info';
  if (c.shown === false) {
    main = 'No answer shown';
    tone = 'info';
  } else if (c.mentioned) {
    main = c.position != null ? `Named, #${c.position}` : 'Named';
    tone = 'ok';
  } else {
    main = 'Not named';
    tone = 'warn';
  }
  if (c.linked) parts.push('your page cited');
  if (c.lastCheckedFor) parts.push(`checked ${c.lastCheckedFor}`);
  if (c.nextDue) parts.push(`next ${c.nextDue}`);
  return { main, sub: parts.length ? parts.join(' · ') : null, tone };
}

/**
 * The bars of "Our Visibility Score by Engine": only the engines with a score
 * in the period. An engine never checked has no bar (never a bar of 0). Pure.
 */
export function visibilityBars(engines: SeoAiEngine[] | null | undefined): Array<{ engineId: string; baseName: string; name: string; score: number }> {
  return (engines || [])
    .filter((e) => e?.current?.visibilityScore != null && Number.isFinite(Number(e.current.visibilityScore)))
    .map((e) => ({ engineId: e.engineId, baseName: e.baseName, name: e.label || e.baseName, score: Math.round(Number(e.current.visibilityScore)) }));
}

/** The engines that were checked at all (current or prior period): the only ones the mentions chart counts. Pure. */
export function checkedEngines(engines: SeoAiEngine[] | null | undefined): SeoAiEngine[] {
  return (engines || []).filter((e) => e?.checked !== false);
}
