// lib/tourWords.ts - a step's words name the button the card really has.
//
// Help engine rule, 28 Nov 2026 (PBP-20 and PBP-42): "the last step's words say Finish". A step is
// written once but runs in three lengths (the whole walkthrough, one section, one page), so the same
// step is the last one in one run and a middle one in another. Its words said "Press Next" beside a
// Finish button (the last Self Guided step of Your Call list, Sending limits, Business Profile, Bring
// your current site over and four more), or "Click Finish when you have" beside a Next button (Billing
// step 8 run from Help > Billing). The engine now fits the words to the button, in both runners.
//
// Only the walkthrough's own button is rewritten: "Press Next" and "Click Next", in either case. A
// button of the page itself is left alone: "Click Next: what and when" (the New job window's own
// button, named with its colon), "Save & Finish", "Finish setup", "Back and Next step through".
//
// PURE.

const VERB = "(Press|Click|press|click)";
const NEXT_TO_FINISH = new RegExp(`\\b${VERB} Next to finish(?=[.;,:]|$)`, "g");
const NEXT = new RegExp(`\\b${VERB} Next\\b(?!:)`, "g");
const FINISH = new RegExp(`\\b${VERB} Finish\\b`, "g");
// "press Cancel, then Next.": the walkthrough's button named second, after a button of the page.
const THEN_NEXT = new RegExp(`\\b((?:Press|Click|press|click) [A-Z][\\w &]*,? then) Next\\b(?!:)`, "g");
const THEN_FINISH = new RegExp(`\\b((?:Press|Click|press|click) [A-Z][\\w &]*,? then) Finish\\b`, "g");

/** The words of a step for the button its card shows: Finish on the last step, Next on every other. */
export function buttonWords(text: string, isLast: boolean): string;
export function buttonWords(text: string | undefined, isLast: boolean): string | undefined;
export function buttonWords(text: string | undefined, isLast: boolean): string | undefined {
  if (!text) return text;
  if (isLast) return text.replace(NEXT_TO_FINISH, "$1 Finish").replace(NEXT, "$1 Finish").replace(THEN_NEXT, "$1 Finish");
  return text.replace(NEXT_TO_FINISH, "$1 Next").replace(FINISH, "$1 Next").replace(THEN_FINISH, "$1 Next");
}

/** The runner's own button label. */
export function stepButtonLabel(isLast: boolean): "Finish" | "Next" {
  return isLast ? "Finish" : "Next";
}

// ── A Tour card is a few sentences (D-TOUR-DP-WALL-OF-TEXT, click pass 29 Nov 2026) ──────────────────────────
// PBP-5 (28 Nov 2026) said a Tour card is two or three sentences and the rest lives in the How To (`more`), but
// the rule lived only in the copy: Digital Presence stops 11, 16, 68, 71, 73, 79 and 86 still carried 150-280
// words, filled the card to the bottom of the screen and covered the left rail. The engine now holds it: a Tour
// card shows whole sentences up to TOUR_CARD_WORDS words (always at least the first sentence); the How To, which
// reads the journey's own words (help/helpDocs fullWords), keeps every word.
export const TOUR_CARD_WORDS = 60;

/** Splits words into sentences: a full stop, ! or ? (with a closing quote or bracket) before a space and a capital, a digit, a quote, "(" or "+". */
export function sentencesOf(text: string): string[] {
  return text.trim().split(/(?<=[.!?]["')\u201d]?)\s+(?=[A-Z0-9"'(+\u201c])/).filter(Boolean);
}

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** What a Tour card shows of a stop's words: whole sentences up to `max` words (the first sentence always). */
export function tourCardWords(body: string, max: number = TOUR_CARD_WORDS): string {
  if (wordCount(body) <= max) return body;
  const out: string[] = [];
  let n = 0;
  for (const s of sentencesOf(body)) {
    const w = wordCount(s);
    if (out.length && n + w > max) break;
    out.push(s);
    n += w;
  }
  return out.join(" ");
}
