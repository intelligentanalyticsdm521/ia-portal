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
