// homeRecommendWhy.ts - "Ask IDA why" on Home's IDA recommends answers with the recommendation's own reason.
//
// UAT click 13 Dec 2026 (Fox & Finch Catering): on IDA Basic the question "Why do you recommend this: Review 10 drafts
// waiting for your OK?" matched the Home How To and answered with how the Overview tab works, never why. The Overview
// notes the recommendation here as it opens the chat; the free chat (lib/askArgusBubble.ts routeBubble) answers that
// exact question from it. PURE: no React, no fetch.

export interface NotedRecommendation { title: string; why: string; route: string; partial?: boolean }

const PREFIX = "Why do you recommend this: ";
let noted: NotedRecommendation | null = null;

/** The words the chat is opened with, for a recommendation. */
export function whyQuestion(title: string): string {
  return `${PREFIX}${title}?`;
}

/** Remember the recommendation the owner is asking about (the last one asked wins). */
export function noteRecommendation(r: NotedRecommendation): void {
  noted = { ...r };
}

/** The recommendation this question asks about, when it is the noted one's exact question; else null. */
export function recommendationAsked(text: string): NotedRecommendation | null {
  if (!noted) return null;
  return text.trim() === whyQuestion(noted.title) ? noted : null;
}

/** IDA's answer: the reason from the business's own records, and a partial read said plainly. */
export function recommendationWhyWords(r: NotedRecommendation, partialWords: string): string {
  return `From your own records this week: ${r.why}${r.partial ? `\n\n${partialWords}` : ""}`;
}
