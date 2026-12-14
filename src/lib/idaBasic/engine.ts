// idaBasic/engine.ts - IDA Basic: the in-house answer engine, no outside AI
// (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING, Brandon 16 Nov 2026).
//
// Brandon: "Everything we have from set up to how tos to disconnect, to close the
// account, plus troubleshooting and anything else that someone may need to ask about
// needs to be in our documentation so that IDA basic can answer"; "Analyze the prompt
// and come back with the best answer, if there are multiple then say that. Do you
// mean x or y, then after a 1-2 that didn't work then it's a support ticket"; "I
// don't want my AI to run off other AI. I want it to become the AI."
//
// The pipeline, one question at a time:
//   1. understand   normalize, spell, lemmatize, map phrases to concepts (text.ts,
//                   vocab.ts); pull out the entities: action, object, product
//   2. dialog       a follow-up ("how do I disconnect it") takes its object from the
//                   conversation's subject (the last thing named), "what about Facebook"
//                   takes its action from the last question
//   3. intent       the certain rules first (trouble words, "that didn't work", a data
//                   question), then the trained naive Bayes classifier (classifier.ts)
//   4. retrieve     BM25F over the How To SECTIONS (corpus.ts) with field boosts: the
//                   question's words, the concepts they name and its pairs of neighboring
//                   words. The entity matches (the heading names the action and the object
//                   asked about) only break ties: their weights are FITTED on the tuned
//                   split of the question bank (TUNE_DEFAULT, scripts/ida-basic-tune.mjs)
//   5. decide       one clear section: its steps. A runner-up within 6% of it: "Do you
//                   mean X or Y?" with a button each (DECIDE_DEFAULT, measured). Nothing
//                   clear: one clarifying question (with the jobs it knows for that
//                   thing), and the question goes on the miss log (anonymized, misses.ts)
//
// 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): how good is it? scripts/ida-basic-eval.mjs
// grades it on a bank written from the code (test/fixtures/ida-basic-bank, 4,092 questions, a
// third held out by hash and never tuned against). The numbers are in the checker's header;
// they are the truth about this engine, and they are not yet good enough.
//   6. trouble      the area's "Troubleshooting" steps, ONE at a time; "that didn't
//                   work" gives the next; after two tries (or the last step) it offers
//                   Open a support ticket, filled in with the question, the business,
//                   the area, what was tried and the live state
//
// Answers are composed from the How To's own words (the section's steps) and the
// business's live state (live.ts). Nothing is invented: no section, no steps.
//
// PURE: no React, no fetch, no import.meta. test/ida-basic-engine.test.mjs and the
// question bank checker (test/ida-basic-checker.test.mjs).

import { buildCorpus, POST_TERM_CONTEXT, postTermsInContext, type Corpus, type OwnedLine, type Owns, type SectionDoc } from "./corpus";
import { conceptsIn, correctSpelling, normalize, pairs, tokens } from "./text";
import { ACTION_IDS, CONCEPT_BY_ID, NETWORK_OBJECTS, OBJECT_IDS, OBJECT_PRIORITY, PRODUCT_IDS, canonicalAction, familyOf } from "./vocab";
import { predict, type NBModel } from "./classifier";
import { semanticScores, semanticSpace } from "./semantic";
import { AREAS, PRODUCT_AREA } from "./areas";
import { PROFIT_DATA_SECTION } from "../profitPlan";
import { TIME_OFF_BALANCES_SECTION, asksTimeOffBalance } from "../timeOffAnswer";
import { owedAskOf } from "../owedAsk";
import MODEL_JSON from "./intentModel.json";

const MODEL = MODEL_JSON as unknown as NBModel;

// -- the conversation ---------------------------------------------------------------------

/** What IDA Basic remembers on an answer, so the next question can lean on it. */
export interface BasicMeta {
  /** The objects the answer was about (concept ids). */
  objects?: string[];
  action?: string | null;
  section?: string | null;
  /** A troubleshooting answer: its area and the step it gave (1-based) of how many. */
  trouble?: { area: string; step: number; of: number } | null;
  /** A plan limit answer (lib/planStatus.ts): the limit it was about, so "what about posts?" stays on limits. */
  limit?: string | null;
  /** A "Do you mean": the How To sections it offered (their labels). A pick of one is that section's steps, never a
   *  request for work (N-IDA-BASIC-HOWTO-PICK-GIVES-LEVEL-LINE, 19 Nov 2026). */
  offered?: string[] | null;
}

/** One earlier message, newest last. */
export interface Turn {
  from: "you" | "ida";
  text: string;
  basic?: BasicMeta | null;
}

// -- 1. understand ----------------------------------------------------------------------------

export interface Parsed {
  raw: string;
  /** The question with its spelling read (what the engine searched). */
  read: string;
  tokens: string[];
  actions: string[];
  objects: string[];
  products: string[];
}

/** The plain-language entities: action, object, product. */
export function understand(text: string, corpus: Corpus = buildCorpus()): Parsed {
  const read = correctSpelling(text, corpus.known);
  const toks = tokens(read);
  const cs = conceptsIn(read);
  const objects = postTermsInContext(byPriority(cs.filter((c) => OBJECT_IDS.has(c))), read);
  return {
    raw: text,
    read,
    tokens: toks,
    actions: canonicalActions(cs.filter((c) => ACTION_IDS.has(c)), objects),
    objects,
    products: cs.filter((c) => PRODUCT_IDS.has(c)),
  };
}

// The post-term rule lives in corpus.ts (the sections' headings read it too); kept exported from here.
export { POST_TERM_CONTEXT, postTermsInContext };

/** The most specific object first (a "customer's invoice" is about the invoice). */
export function byPriority(objects: readonly string[]): string[] {
  const rank = (o: string) => { const i = OBJECT_PRIORITY.indexOf(o); return i < 0 ? 999 : i; };
  return [...new Set(objects)].sort((a, b) => rank(a) - rank(b));
}

/** The actions as the How To names them, for these objects ("delete my account" is closing it). "find" goes last: it is how, not what. */
function canonicalActions(actions: readonly string[], objects: readonly string[]): string[] {
  let out = actions.map((a) => canonicalAction(a, objects) || a);
  // "make a worker inactive" (16 Nov 2026): "make" is how, the removal is what.
  if (out.includes("delete") && out.includes("add")) out = out.filter((a) => a !== "add");
  return [...new Set([...out.filter((a) => a !== "find"), ...out.filter((a) => a === "find")])];
}

// -- 2. dialog state ------------------------------------------------------------------------

const PRONOUN = /\b(it|that|this|them|those|these|one|there)\b/;

/** The conversation's subject: the objects the last turn that named one was about. */
export function subjectOf(turns: readonly Turn[], corpus: Corpus = buildCorpus()): { objects: string[]; action: string | null } {
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (t.basic?.objects?.length) return { objects: t.basic.objects, action: t.basic.action ?? null };
    if (t.from === "you") {
      const p = understand(t.text, corpus);
      if (p.objects.length) return { objects: p.objects, action: p.actions[0] ?? null };
    }
  }
  return { objects: [], action: null };
}

/** The last action asked about (for "what about Facebook?"). */
function lastAction(turns: readonly Turn[], corpus: Corpus): string | null {
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (t.basic?.action) return t.basic.action;
    if (t.from === "you") { const a = understand(t.text, corpus).actions[0]; if (a) return a; }
  }
  return null;
}

export interface Resolved extends Parsed {
  /** True when the subject or the action came from the conversation. */
  followUp: boolean;
  /** The question as IDA read it, with the subject named ("how do I disconnect LinkedIn"). */
  asked: string;
}

/** Fill in what a follow-up leaves out, from the conversation. */
export function resolve(text: string, turns: readonly Turn[], corpus: Corpus = buildCorpus()): Resolved {
  const p = understand(text, corpus);
  const n = normalize(text);
  const short = n.split(" ").length <= 8;
  let followUp = false;
  let objects = p.objects;
  let actions = p.actions;
  let asked = text;
  // "how do I disconnect it", "disconnect?", "can I remove that": the object is the subject.
  // A generic object ("social", "account") in a follow-up yields to a specific one from before ("LinkedIn").
  const generic = objects.length === 1 && (objects[0] === "social" || objects[0] === "account" || objects[0] === "data") && PRONOUN.test(n);
  // A question that names a product ("how do I find my way around ARION") has its own subject: it is not a follow-up
  // unless it points back with a pronoun (N-IDA-BASIC-FIND-YOUR-WAY-LABELS click, 19 Nov 2026: it borrowed the last answer's
  // objects and got the platform's section again).
  if ((!objects.length || generic) && (PRONOUN.test(n) || (short && actions.length && !p.products.length))) {
    const s = subjectOf(turns, corpus);
    if (s.objects.length && (!generic || s.objects.some((o) => o !== objects[0]))) {
      objects = [...new Set([...s.objects, ...objects.filter((o) => o !== "social" || !s.objects.some((x) => NETWORK_OBJECTS.has(x)))])];
      followUp = true;
      const name = CONCEPT_BY_ID.get(s.objects[0])?.label || s.objects[0];
      asked = PRONOUN.test(n) ? text.replace(/\b(it|that|this|them|those|these|one)\b/i, name) : `${text.replace(/[?.!\s]+$/, "")} ${name}`;
    }
  }
  // "what about Facebook?", "and Instagram?": the object is new, the action is the last one.
  if (!actions.length && objects.length && (/^(and|also|what about|how about|same for|same with|now|ok|okay|then)\b/.test(n) || (short && n.split(" ").length <= 4))) {
    const a = lastAction(turns, corpus);
    if (a) { actions = [a]; followUp = true; asked = `${a} ${text}`; }
  }
  objects = byPriority(objects);
  return { ...p, objects, actions: canonicalActions(actions, objects), followUp, asked };
}

// -- 3. intent ------------------------------------------------------------------------------

/** Trouble words. "Can't find" is a where-is, never a trouble. "Is missing" / "are missing" is a problem (17 Nov 2026: "a job is missing
 * from the schedule" read as a How To once the Profit plan's questions joined the bank; the rule no longer leaves it to the model). */
export const TROUBLE = /\b(not working|n'?t working|not work|doesn'?t work|does not work|don'?t work|do not work|won'?t|will not|can'?t|can not|cannot|unable|error|errors|fail|failed|fails|failing|broken|broke|problem|problems|issue|issues|trouble|stuck|wrong|not showing|not going out|not posting|not sending|not loading|not coming|not getting|declined|bounced|bouncing|rejected|denied|spam|did(n'?t| not) help|never (got|came|arrived|went|posted|sent)|keeps? (failing|saying|showing|asking|logging)|bug|glitch|weird|stopped|forgot|forgotten|is down|went down|(is|are) (empty|blank|missing)|(looks?|look) wrong|goes? to the wrong|(isn'?t|is not|not) (arriving|collecting|available)|never went out|didn'?t go out|(is|went|was|goes|keeps going) (down|offline))\b/i;
const FIND_NOT_TROUBLE = /\b(can'?t|can not|cannot|could not|couldn'?t) (find|locate|see where)\b/i;

/**
 * "Issue" as an edition of a newsletter or a post, never a problem (D-ASK-IDA-POST-CATEGORY-MISROUTE,
 * Brandon 17 Nov 2026: "how can I update the October issue 007 so it has the tag The Intelligence Brief
 * instead of newsletter?" got the email Campaigns troubleshooting): "issue 007", "issue #7", "the October
 * issue", "this month's issue", "the latest issue", "newsletter issues". Taken out before the trouble
 * words are read; "I have an issue with my newsletter" is still a problem.
 */
export const EDITION_ISSUE = new RegExp(
  "\\bissues? ?(#|no\\.?|number)? ?\\d+\\b" +
  "|\\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|spring|summer|fall|autumn|winter|holiday" +
  "|(this|last|next) (month|week|quarter)['’]?s?|latest|newest|upcoming|weekly|monthly|quarterly|back|special|\\d+(st|nd|rd|th)|newsletter|magazine|bulletin) issues?\\b" +
  "|\\bissues? of (the|my|our|this) (newsletter|magazine|bulletin|brief|blog)\\b",
  "gi",
);

/**
 * Something is not happening, typed the way owners type it (no apostrophes): "my campaign didnt send", "cold emails
 * arent going out", "the bank isnt syncing", "texts never arrive". A negation next to a verb of work is a problem.
 */
export const SLOPPY_TROUBLE = /\b(isn'?t|aren'?t|wasn'?t|weren'?t|didn'?t|doesn'?t|don'?t|won'?t|can'?t|couldn'?t|never|not|no longer|stopped) (work|working|send|sending|sent|show|showing|shown|go|going|sync|syncing|synced|load|loading|post|posting|posted|come|coming|came|get|getting|got|arrive|arriving|arrived|receive|receiving|received|match|matching|open|opening|save|saving|saved|upload|uploading|connect|connecting|appear|appearing|fire|firing|fired|run|running|update|updating|deliver|delivering|delivered|collect|collecting|pull|pulling|import|importing|publish|publishing|print|printing|count|counting|charge|charging|let|do|doing|respond|responding|turn|start|starting|finish|finishing)\b/i;
/** Words that can make the intent model's "troubleshoot" guess believable. */
export const NOT_HAPPENING = /\b(not|never|no|nothing|nobody|none|\w+n'?t|cant|wont|dont|didnt|doesnt|isnt|arent|wasnt|werent|couldnt|still|zero|forever|missing|stuck|expired?|blank|empty|failed|failing|wrong|error|errors|weird|broken)\b/i;

/** The question asks how or where to do something ("how do I ...", "... how do I change it", "can I ..."). */
export const HOW_ASK = /^\s*(how (do|can|should|would) (i|we)|how to|where (do|can|should) (i|we)|can (i|we)|is there a way|what (does|is|are|do)|which)\b|\bhow (do|can) i\b|\bwhere do i\b/i;
/** Words that say something is not working, whatever else the question says. */
export const HARD_TROUBLE = /\b(not working|n'?t working|not work|doesn'?t work|does not work|don'?t work|do not work|won'?t|will not|can'?t|can not|cannot|unable|problem|problems|trouble|stuck|bug|glitch|not showing|not going out|not posting|not sending|not loading|not coming|not getting|never (got|came|arrived|went|posted|sent)|keeps? (failing|saying|showing|asking|logging)|did(n'?t| not) help|never went out|didn'?t go out|(is|are) (empty|blank|missing)|(isn'?t|is not|not) (arriving|collecting|available)|(is|went|was|goes|keeps going) (down|offline))\b/i;

/**
 * Is this a problem (the trouble words, with an edition's "issue" taken out)? "Can't find" is a where-is.
 *
 * 17 Nov 2026: a how-do-I that only NAMES something wrong ("I picked the wrong plan, how do I change it", "how do I
 * stop spam comments", "where do I see 404 errors", "can I email someone who bounced") is a how-to, not a problem:
 * the word says what the thing is, not that the platform is failing. The hard words (not working, can't, won't,
 * problem, stuck ...) still make it a problem however it is asked.
 */
export function isTrouble(text: string): boolean {
  const t = String(text || "").replace(EDITION_ISSUE, " ");
  if (FIND_NOT_TROUBLE.test(t)) return false;
  const sloppy = SLOPPY_TROUBLE.test(t);
  if (!TROUBLE.test(t) && !sloppy) return false;
  return !(HOW_ASK.test(t) && !HARD_TROUBLE.test(t) && !sloppy);
}
/**
 * "X is not working", "X stopped working", "I have a problem with X", "X is broken": the thing as a whole is failing and
 * nothing says how. That is always the area's troubleshooting (what to try, in order, then the ticket), never one how-to
 * section, however well the thing's name matches it ("my QR code form is not working" is not "make a QR code").
 * "My posts are not posting" is the same failure said with the posts' own verb (19 Nov 2026: with feat/ida-in-client-r1's
 * documents in the corpus "my facebook posts are not posting" scored 30.02 for Get your Facebook post numbers, over the
 * 30 bar, and got that how-to instead of the social posts troubleshooting).
 */
export const GENERIC_MALFUNCTION = /\bposts? (are |is |were |was )?(not|n'?t|isnt|arent|wasnt|werent|wont|stopped|never) (post|publish)(ing|ed)?\b|\b(not|n'?t|isnt|arent|doesnt|dont|wont|stopped|quit|never) work(ing|s|ed)?\b|\b(is|are|its|it'?s) (broken|down)\b|\bha(s|ve|ving) (an? |some )?(issue|problem|trouble)s?\b|\b(problem|issue|trouble)s? with\b|\bacting (up|weird)\b|\bsomething is (wrong|broken)\b/i;
export const DIDNT_WORK = /^(no+|nope|nah|still|it still|that did( not|n'?t) (work|help|fix)|did( not|n'?t) (work|help|fix)|not (fixed|working|yet)|same( thing| problem| issue| error)?|no luck|nothing (changed|happened)|that did nothing|still (not|broken|the same|failing|nothing)|tried (that|it)|done that|already did|i did that)\b/i;
export const IT_WORKED = /^(yes|yep|yeah|that (worked|fixed it|did it|helped)|it worked|it'?s working|fixed|works now|all good|perfect|great|thanks?|thank you|got it)\b/i;

export type BasicIntent = "howto" | "whereis" | "troubleshoot" | "data" | "account" | "followup" | "feedback_bad" | "feedback_good" | "insight";

/** A question about how the business is doing: its numbers (IDA Advanced, or Insights), never a How To. */
export const INSIGHT = /^\s*how (did|is|are|was|were|has|have) (my|our|the) (business|sales|revenue|month|week|year|company|numbers)\b|\bcompared (with|to)\b|\b(best|top|worst) (customers?|clients?|services?|months?|sellers?)\b|\bhow much (did|have|do) (i|we) (make|made|earn|earned|sell|sold|spend|spent)\b|\bam i (making|losing) money\b/i;

/**
 * A question about getting more engagement (likes, comments, shares, reach, followers) or a strategy for it
 * (N-ASK-IDA-ENGAGEMENT, Brandon's walk 19 Nov 2026: "how can I increase engagement on my social media posts" got
 * "Do you mean what it is, or switch on Social Media", and "no I mean I need a strategy to increase engagement for
 * them" got the connect-your-networks troubleshooting). It asks how to do better, so it is never a problem, unless
 * a hard trouble word says something is failing ("my posts are not posting").
 */
export const ENGAGEMENT_ASK = /\b(increas\w*|grow\w*|improv\w*|boost\w*|rais\w*|get(ting)? more|need more|want more|driv\w*|build\w*|better|higher|strateg(y|ies)|ideas?|tips?|advice|suggestions?)\b[^.?!]*\b(engagement|engaging|interactions?|followers?|likes|comments|shares|reach|impressions)\b|\b(engagement|followers?|likes|reach)\b[^.?!]*\b(strateg(y|ies)|ideas?|tips?|advice|suggestions?)\b/i;
/** Words that put an engagement question on social media (a network, posts, reels, followers). */
const SOCIAL_CONTEXT = /\b(social|socials|posts?|posting|reels?|instagram|insta|ig|facebook|fb|linkedin|tiktok|youtube|followers?|likes)\b/i;
/** The How To section that answers it (help/howto/plan-your-social-media.ts). */
export const ENGAGEMENT_SECTION = "plan-your-social-media#steps-get-more-engagement-on-your-social-posts";
export function asksEngagement(text: string): boolean {
  const t = String(text || "");
  return ENGAGEMENT_ASK.test(t) && !HARD_TROUBLE.test(t);
}
/** For the mutation test: with the rule off, his two questions go back to the 19 Nov answers. */
let engagementRule = true;
export function setEngagementRule(on: boolean): void { engagementRule = on; }
/** An engagement question about social media: its words, or the conversation's subject ("for them" after social posts). */
export function asksSocialEngagement(text: string, objects: readonly string[]): boolean {
  if (!engagementRule || !asksEngagement(text)) return false;
  return SOCIAL_CONTEXT.test(text) || objects.some((o) => o === "social" || NETWORK_OBJECTS.has(o));
}

/** The intent: rules where they are certain, the classifier for the rest. */
export function intentOf(text: string, turns: readonly Turn[] = [], model: NBModel = MODEL): { intent: BasicIntent; p: number; by: "rule" | "model" } {
  const t = String(text || "").trim();
  const lastIda = [...turns].reverse().find((x) => x.from === "ida");
  if (lastIda?.basic?.trouble && DIDNT_WORK.test(t)) return { intent: "feedback_bad", p: 1, by: "rule" };
  if (lastIda?.basic?.trouble && IT_WORKED.test(t)) return { intent: "feedback_good", p: 1, by: "rule" };
  // How the business is doing ("how did my business do last month") is a question for the numbers, not a How To.
  if (INSIGHT.test(t)) return { intent: "insight", p: 1, by: "rule" };
  // Asking how to get more engagement is a how-to, never a problem (N-ASK-IDA-ENGAGEMENT, 19 Nov 2026).
  if (engagementRule && asksEngagement(t)) return { intent: "howto", p: 1, by: "rule" };
  // How much time off is left is the Balances How To with the numbers in front, never a problem (8 Dec 2026).
  if (asksTimeOffBalance(t)) return { intent: "howto", p: 1, by: "rule" };
  if (isTrouble(t)) return { intent: "troubleshoot", p: 1, by: "rule" };
  if (TODAY.test(t)) return { intent: "data", p: 1, by: "rule" };
  // Money owed to the business ("which customers owe me the most money"): the Who to chase list, a data question (lib/owedAsk.ts).
  if (owedAskOf(t)) return { intent: "data", p: 1, by: "rule" };
  if (/^\s*(where|which page|which menu)\b|\b(can'?t|can not|cannot|could not|couldn'?t) (find|locate|see where)\b/i.test(t)) return { intent: "whereis", p: 1, by: "rule" };
  // An edition's "issue" ("issue 007") is not a trouble word for the classifier either.
  const ranked = model?.classes?.length ? predict(model, t.replace(EDITION_ISSUE, " ")) : [];
  // The model may call it a problem only when the question says something is NOT happening (17 Nov 2026: trained on
  // the bigger bank it read "connect my instagram" and "what about facebook?" as problems, because the networks turn up
  // in so many problem questions). No "not", "never", "still", "stuck" ...: its next guess.
  const top = ranked[0]?.intent === "troubleshoot" && !NOT_HAPPENING.test(t) ? ranked[1] || ranked[0] : ranked[0];
  if (top) return { intent: top.intent as BasicIntent, p: top.p, by: "model" };
  return { intent: /^\s*how\b/i.test(t) ? "howto" : "whereis", p: 0.5, by: "rule" };
}

/**
 * "What should I work on today": the business's own records (lib/askArgusData.ts today).
 *
 * 14 Dec 2026 (D-ASK-IDA-OWED-ANSWERS-HOWTO): money owed is no longer here. "Who owes me money", "what am I owed", "what's
 * overdue" and "unpaid invoices" were read as today's list ("11 invoices are past due ($2,385)", no names); they are the
 * owed reader's now (lib/owedAsk.ts owedAskOf: named customers and amounts, with the next step).
 *
 * 17 Nov 2026: the question has to BE that ask, start to end. The words used to match anywhere, so "it says no GA4
 * property selected, what do I do", "where do I start with SEO", "what should I do next for my SEO" and "show only
 * customers with overdue invoices" were answered with today's work list instead of their own How To.
 */
const TODAY_END = "( (today|first|next|now|right now|this (morning|week)))?[?.! ]*$";
const TODAY_START = "^\\s*(so |ok |okay |and |hey |hi |ida,? )*";
export const TODAY = new RegExp(
  `${TODAY_START}what (should|do|can|must) (i|we) (need to )?(work on|do|focus on|tackle|start with|look at)${TODAY_END}` +
  `|\\b(need to do|to do|working on) today\\b` +
  `|${TODAY_START}what('?s| is) (on my plate|on deck|next|my day|today)[?.! ]*$` +
  `|${TODAY_START}where (should|do) i start${TODAY_END}` +
  `|${TODAY_START}what needs (my attention|attention|doing)\\b` +
  `|\\bmy (to ?do|todo) list\\b` +
  `|${TODAY_START}what('?s| is) (due|happening) today\\b` +
  `|${TODAY_START}plan my day\\b`,
  "i",
);

// -- 4. retrieve ----------------------------------------------------------------------------

export interface Hit { doc: SectionDoc; score: number; why: string[]; /** How closely the question matches the section's best single ask (0..1). */ ask: number }

/**
 * The weights of the search, in one place (17 Nov 2026, D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER). They used to be numbers
 * written into the scoring by hand against a small bank; "where do I set up my cold sending domain for leads" then
 * landed on "clear out cold leads" because an action match (x2.1) and an object match (x1.9) on the wrong words
 * outweighed every word of the question. Now: the word search (BM25F over words, concepts and word pairs) leads, and
 * each weight below is FITTED on the tuned split of the bank written from the code (scripts/ida-basic-tune.mjs: one
 * weight at a time, a change kept only when more of the tuned split's questions land on their own section). The
 * held-out third is never read while fitting; scripts/ida-basic-eval.mjs reports it apart.
 *
 *   semantic        the meaning layer's cosine, beside the word search
 *   pair            a pair of neighboring words in the question that the section also has
 *   act*            the section's heading names the action asked (exact / same family / a different one)
 *   obj*            the section names the thing asked about (in its heading / by its topic / another thing / none)
 *   product, software, trouble*, steps*, notes, about, order, overview, headExtra, where*, label*   as before
 *   whatAbout       "what is X", "what does X do": a section that says what the thing is ("What it is")
 *   compareWhich    "X vs Y", "is X the same as Y", "difference between": a "Which is which" section
 */
export const TUNE_DEFAULT = Object.freeze({
  // The fit's result, rounded (17 Nov 2026; the hand-set value it replaced is in the comment). Rank 1 on the tuned split's
  // section questions: hand-set weights 53.4%, every rule off 65.9%, these 67.9% (the half the fit never saw: 66.4%).
  // Most rules fitted to "off" (1): the words carry the answer, the rules only break ties.
  semantic: 0 /* 0.5: the meaning layer added nothing on 2,747 questions (67.5% with it, 67.9% without) and took 3.4 s to build at 800 sections */,
  pair: 0.5,
  actExact: 1.1 /* 2.1 */, actFamily: 1 /* 1.7 */, actOther: 1 /* 0.5 */,
  objLeadHead: 1 /* 1.9 */, objLead: 1 /* 1.45 */, objNamed: 1 /* 1.3 */, objEach: 0 /* 0.2 */, objNetSocial: 1.15 /* 1.5 */, objOther: 0.85 /* 0.6 */, objNone: 1 /* 0.8 */, objMore: 1 /* 0.85 */,
  product: 1 /* 1.15 */, software: 0.8,
  troubleWant: 2.2, troubleNotWant: 0.7, troubleElse: 0.7 /* 0.75 */,
  stepsHeading: 1 /* 1.3 */, steps: 1 /* 1.15 */, notes: 0.5 /* 0.75 */, about: 1 /* 0.9 */, order: 0 /* 0.12 */, overview: 1 /* 0.8 */, headExtra: 0.97 /* 0.93 */,
  whereFirst: 1.15 /* 1.4 */, whereNotes: 0.5 /* 0.7 */, label: 4, labelInQuestion: 1.8,
  whatAbout: 1, compareWhich: 1.3,
  // Round 2 (17 Nov 2026): how closely the question matches the section's best single ask (0..1, shared words by
  // their rarity over all the words of both), added to the word score. Fitted on the half of the tuned split the
  // document writers never saw: rank 1 79.5% -> 80.8%.
  ask: 5,
  // 29 Nov 2026 (D-ASKIDA-RECONCILE-IMPORT-GOT-INBOX-IMPORT): a section's label inside the question (labelInQuestion) counts less when the
  // question carries a word of its own that the section never says ("import a bank statement" inside "... to reconcile": the Inbox import
  // never says reconcile). 1.8 -> this. Set equal to labelInQuestion to turn it off.
  labelPartial: 1.2,
  // The meaning model on LUMEN (MEANING below): its nearness, 0..1 on the question's own scale, times SEMANTIC_SCALE.
  meaning: 1,
  // A section of a product line the business does not have yields to one of a line it has that does the same job and
  // scores at least this share of it (yieldToOwned, D-IDA-BASIC-MERGE-CONTACTS-HESTIA, 20 Nov 2026). 0 = the rule is off. Only when the business's lines
  // are known (DecideOptions.owns); the question banks know none, so they grade as before.
  notOwned: 0.7,
});
export type Tune = { -readonly [K in keyof typeof TUNE_DEFAULT]: number };
let T: Tune = { ...TUNE_DEFAULT };
/** For the fitting script and the mutation tests: run with other weights (null = the fitted ones). */
export function setTune(p: Partial<Tune> | null): void { T = { ...TUNE_DEFAULT, ...(p || {}) }; }
export function getTune(): Tune { return { ...T }; }

/** How much the meaning layer counts beside BM25 (0 = BM25 only). Measured on the question bank (scripts/ida-basic-eval.mjs --compare). */
export const SEMANTIC_DEFAULT = TUNE_DEFAULT.semantic;
/** The scale a cosine is put on (a strong BM25 match scores about 10 before the entity matches). */
const SEMANTIC_SCALE = 10;
const SEMANTIC_FLOOR = 0.15;
/** For the evaluation: run with another weight (0 = BM25 only). */
export function setSemanticWeight(w: number): void { T.semantic = Math.max(0, Number(w) || 0); }

const K1 = 1.2;
const B = 0.6;

/** Each heading word the question did not say, past two, scales a section's score by this (a narrow job fits a plain ask less). */
export const HEAD_EXTRA_FACTOR = TUNE_DEFAULT.headExtra;
/** For the mutation test: run with another factor (1 = the rule is off). */
export function setHeadExtraFactor(f: number): void { T.headExtra = Number.isFinite(f) ? f : HEAD_EXTRA_FACTOR; }
const HEAD_WORDS = new Map<string, { words: string[]; concepts: string[] }>();
/** A section's heading as content words and as the concepts it names, cached. */
function headWords(d: SectionDoc): { words: string[]; concepts: string[] } {
  let w = HEAD_WORDS.get(d.id);
  if (!w) {
    const all = [...new Set(tokens(d.label))];
    w = { words: all.filter((x) => !x.startsWith("§")), concepts: all.filter((x) => x.startsWith("§")) };
    HEAD_WORDS.set(d.id, w);
  }
  return w;
}

const LABELS = new Map<string, string>();
/** A section's label as the question is read (normalized), cached: it is compared with every question. */
function labelOf(d: SectionDoc): string {
  let l = LABELS.get(d.id);
  if (l === undefined) { l = normalize(d.label); LABELS.set(d.id, l); }
  return l;
}

/** "What is the Strategic Business Plan", "what does Sync now do": asks what a thing is, not how to do a job. */
export const WHAT_IS = /^\s*(what('?s| is| are| does| do)|whats)\b/i;
/** "Pay estimate vs payroll runs", "is my profile the same as the business profile": asks to tell two things apart. */
export const COMPARE = /\b(vs\.?|versus|difference between|differences? (between|of)|the same (thing )?as|same as|which is which|or is (it|that)|which one (do|should) i)\b/i;

/** Does the question name a product line ("SPARK", "the CRM", "HESTIA", "FORGE")? Then that line's sections are what it asks about. */
export function namesLine(q: Pick<Resolved, "products" | "raw">, line: OwnedLine): boolean {
  if (line === "hestia") return q.products.includes("forge") || /\bhestia\b/i.test(q.raw);
  return q.products.includes(line);
}

/**
 * A section of a product line the business does not have yields to a section of a line it HAS that does the same job
 * (D-IDA-BASIC-MERGE-CONTACTS-HESTIA, 20 Nov 2026: Bluebird Dental, no HESTIA, asked "how do I merge two duplicate
 * contacts" and got HESTIA's People merge over OLIVER's). Both must hold:
 *   - the same job: the question names a thing and the owned section's heading names it too, with the job asked (send,
 *     schedule ...) when the question says one, else no other job ("Set how long things take you" is no answer to
 *     "schedule a job", "make, rename, merge or delete a tag" none to "merge customers", "follow each proposal" none to
 *     "send a proposal");
 *   - it scores at least TUNE_DEFAULT.notOwned (0.7) of the other's score.
 * The other then drops to half the owned section's score, below it and out of its "Do you mean". It never yields to a
 * section every business has, and never when the question names its line ("what is HESTIA"), so "how do I send an
 * invoice" without OLIVER is still OLIVER's steps with the plan that has them, and "how do I add a donor" without HESTIA
 * is still HESTIA's. 0.7: at 0.75, with the meaning model on, Redbird (HESTIA, no OLIVER) asking "how do I merge two
 * duplicate contacts" (one of OLIVER's asks word for word) kept OLIVER, HESTIA's merge scoring 0.73 of it (found
 * clicking :5173). Measured on the tuned split and the first bank as the dev businesses (labels assume every product):
 * of about 3,650 questions, answers that moved off the bank's label: Bluebird 6 (1 onto it), Redbird 21 (4 onto it),
 * most onto the owned product's own page for the same thing (SPARK's import for OLIVER's, STELLA's Stripe fees and sales
 * tax for OLIVER's); Summit, which has every line, none. A third test (yield only when the owned section is then the
 * answer or close to it) was tried and dropped: it cost Redbird 2 right answers and saved none. Only when the business's
 * lines are known (DecideOptions.owns): the banks know none and grade as before. Changes `hits` in place.
 */
function yieldToOwned(hits: Hit[], q: Resolved, owns: Owns): void {
  // A question that names no thing ("how do I offer it to a worker") has no job to match: nothing yields.
  if (!q.objects.length || !(T.notOwned > 0)) return;
  const asked = q.actions.some((a) => a !== "find");
  const sameJob = (h: Hit) => h.doc.headObjects.includes(q.objects[0]) && (asked ? h.why.some((w) => w.startsWith("action:") || w.startsWith("family:")) : !h.why.includes("other-action"));
  const notOwned = (h: Hit) => !!h.doc.line && owns[h.doc.line] === false && !namesLine(q, h.doc.line);
  let bestOwned = 0;
  for (const h of hits) if (h.doc.line && owns[h.doc.line] === true && sameJob(h) && h.score > bestOwned) bestOwned = h.score;
  if (!(bestOwned > 0)) return;
  for (const h of hits) {
    if (!notOwned(h) || bestOwned < h.score * T.notOwned) continue;
    h.score = Math.min(h.score, bestOwned) * 0.5;
    h.why.push(`not-owned:${h.doc.line}`);
  }
}

/** BM25F over the sections (words, concepts and word pairs), the meaning layer, then the entity matches. */
/**
 * The page the owner is on (D-PBP-S5-INSIGHTS-ANSWER, 29 Nov 2026). Asked on Digital Presence > Insights > Overview,
 * "why is my insights page blank" got STELLA's reports troubleshooting (Cash or Accrual basis, the Ledger Inbox) and
 * Open STELLA Insights: nothing in IDA Basic knew which page the chat was open on. A section about the page on screen
 * (its own Open page, else its How To's) scores HERE_BOOST times more. Only when the chat says where it is: the question
 * banks name no page and grade exactly as before. 1.5: enough for a word-for-word ask of the page's own section to lead
 * the ask a second How To shares (insights-basics' blank-page steps 20.2 against its Business Pulse steps 20.8), well
 * under the 2x and more a section that names the job asked gets, so a question about another page still goes there.
 */
export const HERE_BOOST = 1.5;
let hereBoost = HERE_BOOST;
/** For the mutation test: the page boost at another factor (1 = off). */
export function setHereBoost(f: number | null): void { hereBoost = f ?? HERE_BOOST; }
const routeOnly = (r: string | null | undefined) => String(r || "").split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
/** Is this section about the page at `here` (a pathname)? PURE. */
export function isHere(d: Pick<SectionDoc, "open" | "topicRoute">, here: string | null | undefined): boolean {
  const h = routeOnly(here);
  if (!h) return false;
  const own = routeOnly(d.open?.route || d.topicRoute);
  return !!own && own === h;
}

export function retrieve(q: Resolved, corpus: Corpus = buildCorpus(), opts: { intent?: BasicIntent; limit?: number; meaning?: ReadonlyMap<string, number> | null; owns?: Owns | null; here?: string | null } = {}): Hit[] {
  const N = corpus.docs.length;
  const idf = (t: string) => { const n = corpus.df.get(t) || 0; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); };
  // The resolved subject joins the words (a follow-up's "it" is LinkedIn).
  const extra = q.objects.filter((o) => !q.tokens.includes(`§${o}`)).map((o) => `§${o}`).concat(q.actions.filter((a) => !q.tokens.includes(`§${a}`)).map((a) => `§${a}`));
  const qt = [...new Set([...q.tokens, ...extra])];
  const qp = T.pair > 0 ? [...new Set(pairs(q.read))] : [];
  const exactLabel = normalize(q.raw).replace(/^(steps )/, "");
  const rawLine = ` ${normalize(q.raw)} `;
  const hits: Hit[] = [];
  // Hybrid retrieval: BM25F for the words, LSA (semantic.ts) for the meaning.
  const w = T.semantic;
  const sem = w > 0 ? semanticScores(semanticSpace(corpus), qt) : null;
  // The meaning model on LUMEN (semanticClient.ts, 20 Nov 2026): each near section 0..1 on this question's own scale.
  const meaning = T.meaning > 0 && opts.meaning && opts.meaning.size ? opts.meaning : null;
  const said = new Set(qt);
  const qWords = new Set(tokens(q.read).filter((x) => !x.startsWith("§")));
  let qWordWeight = 0;
  for (const t of qWords) qWordWeight += idf(t);
  const whatIs = WHAT_IS.test(q.raw);
  const compare = COMPARE.test(q.raw);
  for (const [di, d] of corpus.docs.entries()) {
    let s = 0;
    const why: string[] = [];
    const norm = K1 * (1 - B + B * (d.len / corpus.avgLen));
    for (const t of qt) {
      const f = d.tf.get(t);
      if (!f) continue;
      s += idf(t) * ((f * (K1 + 1)) / (f + norm));
    }
    for (const p of qp) {
      const f = d.tf.get(p);
      if (!f) continue;
      s += T.pair * idf(p) * ((f * (K1 + 1)) / (f + norm));
    }
    // The section's best single ask (or its label) against the question: the share of their words they have in common,
    // each word counted by how rare it is. An ask that IS the question scores 1.
    let askBest = 0;
    if (T.ask > 0 && s > 0 && qWordWeight > 0) {
      for (const a of d.askWords) {
        let inter = 0, aw = 0;
        for (const t of a) { const wgt = idf(t); aw += wgt; if (qWords.has(t)) inter += wgt; }
        if (!inter) continue;
        const j = inter / (qWordWeight + aw - inter);
        if (j > askBest) askBest = j;
      }
      if (askBest > 0) { s += T.ask * askBest; if (askBest > 0.999) why.push("ask"); }
    }
    if (sem) {
      const c = sem[di];
      if (c > SEMANTIC_FLOOR) { s += w * SEMANTIC_SCALE * c; if (c > 0.5) why.push(`meaning:${c.toFixed(2)}`); }
    }
    if (meaning) {
      const c = meaning.get(d.id) || 0;
      if (c > 0) { s += T.meaning * SEMANTIC_SCALE * c; if (c > 0.5) why.push(`model:${c.toFixed(2)}`); }
    }
    if (s <= 0) continue;
    // The heading names the action asked about: a sign it is THE section.
    const act = q.actions.find((a) => a !== "find") || null;
    const fam = familyOf(act);
    if (act) {
      if (d.actions.includes(act)) { s *= T.actExact; why.push(`action:${act}`); }
      else if (d.actions.some((a) => familyOf(a) === fam)) { s *= T.actFamily; why.push(`family:${fam}`); }
      else if (d.actions.length && !d.actions.some((a) => q.actions.includes(a))) { s *= T.actOther; why.push("other-action"); }
    }
    if (q.objects.length) {
      const named = q.objects.filter((o) => d.objects.includes(o));
      // The most specific thing asked about (byPriority puts it first) counts most.
      if (named.length) {
        // Named in the section's own heading counts most; named only by its How To's title, less.
        const inHead = named.filter((o) => d.headObjects.includes(o));
        const lead = named.includes(q.objects[0]);
        s *= (lead ? (inHead.includes(q.objects[0]) ? T.objLeadHead : T.objLead) : T.objNamed) + T.objEach * (named.length - 1);
        why.push(`object:${named.join(",")}`);
      }
      // A network asked about, a section about the social channels in general: still the right place.
      else if (q.objects.some((o) => NETWORK_OBJECTS.has(o)) && d.objects.includes("social")) { s *= T.objNetSocial; why.push("object:social"); }
      // A section about something else entirely.
      else if (d.objects.length) { s *= T.objOther; why.push("other-object"); }
      else s *= T.objNone;
      // A section about more than was asked ("... by asking IDA" when IDA wasn't named) fits a little less.
      const more = d.objects.filter((o) => !q.objects.includes(o) && o !== "social" && !(o === "quote" && q.objects.includes("proposal"))).length;
      if (named.length && more) s *= Math.pow(T.objMore, Math.min(2, more));
    }
    if (q.products.length && d.products.some((p) => q.products.includes(p))) { s *= T.product; why.push("product"); }
    // A FORGE software's How To (HESTIA) is one kind of business's own software: a question that names neither it nor
    // FORGE fits it a little less than the main products' sections (17 Nov 2026, HESTIA merged onto the 19 Nov line:
    // "where do I back up my crm settings" landed on HESTIA's People steps, whose heading says client).
    if (d.software && !q.products.includes("forge") && !/hestia/i.test(q.raw)) { s *= T.software; why.push("other-software"); }
    // A product line the business does not have (TUNE_DEFAULT.notOwned): below the lines it has, unless the question names it.
    // What kind of section the intent wants.
    if (opts.intent === "troubleshoot") s *= d.kind === "trouble" ? T.troubleWant : T.troubleNotWant;
    else if (d.kind === "trouble") s *= T.troubleElse;
    if (opts.intent === "howto" || opts.intent === "account" || opts.intent === "followup") {
      s *= d.kind === "steps" ? (/^steps\b/i.test(d.heading) ? T.stepsHeading : T.steps) : d.kind === "notes" ? T.notes : T.about;
      // A How To's first steps are its main job; later ones are its side roads.
      s *= 1 + T.order * Math.max(0, 3 - d.order) / 3;
      // A product's overview points the way; the topic's own How To holds the steps.
      if (d.overview && d.kind !== "trouble") s *= T.overview;
      // A narrow job ("add your first contacts when the list is empty") answers a plain ask ("add a contact") a little less
      // than the section whose heading is just that ask: every heading word the question never said counts against it
      // (a heading word said another way, "worker" for "crew member", is a shared concept and does not count).
      const h = headWords(d);
      const extraHead = h.words.filter((x) => !said.has(x)).length - h.concepts.filter((x) => said.has(x)).length;
      if (extraHead > 2) s *= Math.pow(T.headExtra, extraHead - 2);
    }
    if (whatIs && d.kind === "about") { s *= T.whatAbout; }
    if (compare && /^which\b/i.test(d.heading)) { s *= T.compareWhich; why.push("which-is-which"); }
    // "Where is X": the topic's first sections say where it lives and what it holds.
    if (opts.intent === "whereis") s *= d.order <= 1 ? T.whereFirst : d.kind === "notes" ? T.whereNotes : 1;
    // A button IDA offered ("Disconnect a social channel"): the label says which section it is.
    const lab = labelOf(d);
    if (lab === exactLabel) { s *= T.label; why.push("label"); }
    // The question says the section's job in its words ("how do I switch business"): a strong sign.
    else if (lab.includes(" ") && rawLine.includes(` ${lab} `)) {
      const inLabel = new Set(tokens(lab));
      const unsaid = [...qWords].filter((t) => !inLabel.has(t) && !d.tf.get(t)).length;
      s *= unsaid ? T.labelPartial : T.labelInQuestion; why.push(unsaid ? "label-in-question:partial" : "label-in-question");
    }
    // The page the owner is on (HERE_BOOST).
    if (opts.here && hereBoost !== 1 && isHere(d, opts.here)) { s *= hereBoost; why.push("here"); }
    hits.push({ doc: d, score: s, why, ask: askBest });
  }
  if (opts.owns) yieldToOwned(hits, q, opts.owns);
  hits.sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id));
  return hits.slice(0, opts.limit ?? 8);
}

// -- 5. decide ------------------------------------------------------------------------------

/**
 * The decision's numbers (17 Nov 2026), read off the tuned split of the code-written bank (never the held-out third):
 * how often the top section is the right one, by how close the runner-up scores (labels checked by a blind judge).
 *   runner-up at 97%+ of the top: top right 47%, runner-up right 24%      94%: 49% / 25%      90%: 61% / 22%
 *   85%: 74% / 14%      80%: 71% / 16%      70%: 86% / 8%      50%: 93% / 4%      under 50%: 99%
 * So a runner-up at 94% or more of the top is "genuinely close": the top section is then right less than half the time,
 * and IDA asks "Do you mean X or Y?" (two sections of one How To included: "connect a bank" or "reconnect a bank that
 * stopped syncing" is a real question). Below that she answers. On the tuned split: 0.94 gives 63% answered right, 11%
 * asked with the right one offered, 11% answered wrong; never asking gives 71% right and 18% wrong; asking from 0.90
 * gives 58% right, 18% asked, 8% wrong. A top score under MIN_SCORE (nothing in the How Tos shares the question's
 * words: "how do I fly to mars") was right a quarter of the time: one question back, never steps.
 *
 * Round 2 (17 Nov 2026), read off the half of the tuned split the document writers never saw (1,336 questions):
 *   troubleSection / troubleMargin / troubleAsk   a question worded as a problem is answered with ONE how-to section, not
 *     the area's troubleshooting, when that section scores 30 or more, the runner-up is at most 90% of it, and the question
 *     shares at least 0.4 of its words (by rarity) with one of the section's own asks, and it does not just say the thing
 *     "is not working" (GENERIC_MALFUNCTION). Of 134 problem-worded questions 49 wanted one section: the rule answers 19
 *     of them, 18 right, and takes 3 of the 85 that wanted troubleshooting. The
 *     score alone (34) answered 38 (27 right) and took 20; without the ask test "my newsletter campaign has issues" got a
 *     how-to. Sent to troubleshooting when a section was wanted: 5.4% -> about 4%.
 *   askAnswers   a question that is one of the top section's asks word for word is never "nothing clear".
 *   close        still 0.94. With the round 2 documents: 0.98 gives 75% right / 16% wrong; 0.94 72% / 12%; 0.90 69% / 10%;
 *     0.85 65% / 7% (and one question in four becomes a "Do you mean"). A fitted confidence model (12 features, 5-fold)
 *     moved that curve by about two points and was not kept: the simple rule can be read.
 *
 * Round 3 (19 Nov 2026, D-IDA-CHECKER-CEILING-AT-EDGE), read off the tuned split and the first bank only:
 *   weakScore / weakClose   a WEAK match is not a confident answer. When the top section scores under 18 (about the
 *     weakest tenth of the answers IDA gives) and the runner-up is at 90% of it or more, IDA asks "Do you mean" with the
 *     top two (and a third that is just as close) instead of answering with the top one. On the tuned split 28 answers were
 *     weak and close: the top section was right in 7 and another section in 21; the offer holds a right one in 13 (8 of
 *     them three-way). Tuned split: answered with another section 9.7% -> 9.0%, top-1 79.1% -> 79.0%, right or offered
 *     84.4% -> 84.7%; first bank 90.1% -> 89.5%. Under 20 saved 0.2 points more wrong answers for 0.2 points of right ones
 *     (one for one; it also turned "I need to set up an email campaign" into a question), under 24 or from 85% the same, so
 *     18 / 90% is where it stops. A strong match with a close runner-up keeps the 94% line (`close`).
 *   The third option is offered in every "Do you mean" (a section inside the same band as the runner-up), which alone took
 *     the tuned "Do you mean" offering a right one 63.5% -> 67.2%.
 */
/*
 * MEANING (20 Nov 2026): the meaning model on LUMEN (all-MiniLM-L6-v2, Apache 2.0, in LUMEN's own process, free;
 * serverCorpus.ts, semanticClient.ts). Its nearness for the sections nearest the question (0..1 on the question's own
 * scale, squared) is added to every section's score (TUNE_DEFAULT.meaning 1, times SEMANTIC_SCALE). Measured on the
 * tuned split of the code-written bank and the first bank only (test/ida-basic-meaning.test.mjs grades the whole bank
 * from LUMEN's real answers in test/fixtures/ida-basic-meaning-near.json):
 *   added with the decision numbers as they were: right 78.6% -> 80.8%, but answered with another section 9.1% -> 10.2%
 *     (the model makes IDA surer, and some of the "Do you mean"s became wrong answers);
 *   so, with the model only: weak under modelWeakScore 26 (was 18), and when the model doubts the top section (its
 *     nearness under modelDoubt 0.5) a runner-up from doubtClose 0.75 of it is close too. Right 80.5%, another section
 *     9.0%, first bank 88.9% -> 90.7%. Without the model (LUMEN off, slow or failing) nothing here changes.
 *   20 Nov 2026 (D-IDA-MEANING-VECTORS-SHIFT): LUMEN's vectors are now built one text per model run (stable: an unchanged
 *     section keeps its bytes), which moves every section's numbers once. Re-measured on the tuned split and the first
 *     bank only: with 26 / 0.75 the tuned "another section" rose 288 -> 292 of 3,174 (the bar allows 291); with
 *     modelWeakScore 28 and doubtClose 0.7 it is 287 (9.04%, words alone 9.07%), right 2,556 (80.5%), first bank 435 of 485.
 */
export const DECIDE_DEFAULT = Object.freeze({ minScore: 7, close: 0.94, sameTopic: 1, entityExclusions: 0, strictAlt: 0.6, troubleSection: 30, troubleMargin: 0.9, troubleAsk: 0.4, askAnswers: 1, otherJobExclusion: 0, weakScore: 18, weakClose: 0.9, modelWeakScore: 28, modelDoubt: 0.5, doubtClose: 0.7, clearJob: 1 });
export type Decide = { -readonly [K in keyof typeof DECIDE_DEFAULT]: number };
let D: Decide = { ...DECIDE_DEFAULT };
/** For the measurements and the mutation tests: decide with other numbers (null = the measured ones). */
export function setDecide(p: Partial<Decide> | null): void { D = { ...DECIDE_DEFAULT, ...(p || {}) }; }
export const MIN_SCORE = DECIDE_DEFAULT.minScore;
export const CLOSE = DECIDE_DEFAULT.close;

/**
 * The jobs a different heading can never stand in for: asked to DISCONNECT, CLOSE, BUY, SCHEDULE or REFUND, a section
 * whose heading names another job is not the answer. Measured on the tuned split: for these, when the top section's
 * heading named a different job it was wrong 58% to 100% of the time; for the other verbs ("add", "change", "send",
 * "set up" ...) the top section was right more often than not (owners say "add" for connect, "set" for change), and
 * the old guard, which fired for every verb, threw away 238 right answers out of 393.
 */
export const STRICT_ACTIONS: ReadonlySet<string> = new Set(["disconnect", "close", "buy", "schedule", "refund"]);
/** The connection jobs: a heading that names only these is about a connection and nothing else. */
export const CONNECTION_ACTIONS: ReadonlySet<string> = new Set(["connect", "disconnect", "reconnect"]);
let strictGuard = true;
/** For the mutation test: the guard switched off. */
export function setStrictGuard(on: boolean): void { strictGuard = on; }

/** Does a hit match the question's action / object (the "why" the retriever wrote)? */
const actsMatch = (h: Hit) => h.why.some((w) => w.startsWith("action:") || w.startsWith("family:"));
const objMatch = (h: Hit) => h.why.some((w) => w.startsWith("object:"));

export type BasicResult =
  | { kind: "answer"; doc: SectionDoc; text: string; meta: BasicMeta; state: "social" | "profit" | "engagement" | "timeoff" | null; network: string | null; confidence: number; also?: SectionDoc | null }
  | { kind: "choose"; options: SectionDoc[]; text: string; suggestions: string[]; meta: BasicMeta; confidence: number }
  | { kind: "clarify"; text: string; suggestions: string[]; meta: BasicMeta; confidence: number }
  | { kind: "trouble"; area: string; doc: SectionDoc | null; step: number; of: number; text: string; ticket: boolean; meta: BasicMeta; state: "social" | null; network: string | null; tried: string[] }
  | { kind: "data"; intent: "today" }
  | { kind: "thanks"; text: string; meta: BasicMeta }
  | { kind: "pass"; reason: string };

/** Two sections are "the same answer" when one is the other or they share topic and heading job. */
function sameJob(a: SectionDoc, b: SectionDoc): boolean {
  return a.id === b.id || (a.topicId === b.topicId && a.actions.join() === b.actions.join() && a.objects.join() === b.objects.join());
}

/** Numbered steps, as the How To writes them. */
export function stepLines(steps: readonly string[]): string {
  return steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
}

/** The section's words: its job, its steps (or paragraphs), never anything else. */
export function sectionWords(d: SectionDoc): string {
  const body = d.steps.length ? stepLines(d.steps) : d.text.join("\n\n");
  return `${d.label}\n${body}`;
}

function areaOf(q: Resolved, doc: SectionDoc | null): string {
  for (const o of q.objects) { const a = CONCEPT_BY_ID.get(o)?.area; if (a && AREAS[a]) return a; }
  for (const p of q.products) { const a = PRODUCT_AREA[p]; if (a) return a; }
  if (doc?.area && AREAS[doc.area]) return doc.area;
  return "general";
}

/** The objects to remember: the ones asked about, else the section's. */
function remember(q: Resolved, doc: SectionDoc | null): string[] {
  return q.objects.length ? q.objects : doc ? doc.objects : [];
}

const networkOf = (objects: readonly string[]) => objects.find((o) => NETWORK_OBJECTS.has(o)) || null;

/** What the trouble answer says for the step it is on. */
function troubleText(area: string, doc: SectionDoc | null, step: number, of: number, network: string | null): string {
  const what = network ? `${CONCEPT_BY_ID.get(network)?.label || network} ${area === "social" ? "posts" : ""}`.trim() : AREAS[area]?.label || "this";
  if (!doc || !doc.steps.length) return `Let's get ${what} working. I don't have steps written for this yet, so the fastest fix is the team: press Open a support ticket below. It's filled in with your question and your business.`;
  const s = doc.steps[step - 1];
  const last = step >= of;
  if (step === 1) return `Let's get ${what} working. Try this first:\n${s}\n\nIf that doesn't fix it, press That didn't work and I'll give you the next step.`;
  if (last) return `Next, try this:\n${s}`;
  return `Next, try this (step ${step} of ${of}):\n${s}\n\nStill not working? Press That didn't work.`;
}

export interface DecideOptions {
  corpus?: Corpus;
  model?: NBModel;
  /** The meaning model's near sections for this question (LUMEN, semanticClient.ts); null = the words alone. */
  meaning?: ReadonlyMap<string, number> | null;
  /** The product lines the business has (lib/ownedLines.ts); null = not known, every section ranks as before. */
  owns?: Owns | null;
  /**
   * The page the chat is open on (a pathname); null = not known, every section ranks as before (HERE_BOOST).
   * D-PBP-S1-DISPATCH-IDA and six more (29 Nov 2026): asked on Dispatch, "how do i offer a job to a worker" is Dispatch's
   * section, not "Do you mean offer, or assign?": of a "Do you mean"'s options, the ONE about this page is the answer
   * (pagePick), and when every option is about this page the best one answers.
   */
  here?: string | null;
}

const pagePath = (r: string | null | undefined) => String(r || "").split(/[?#]/)[0].replace(/\/+$/, "").toLowerCase();
/** Is this section about the page the question was asked on (isHere), never the Ask IDA page itself or Home? */
export function onPage(doc: Pick<SectionDoc, "open" | "topicRoute">, here: string | null | undefined): boolean {
  const h = pagePath(here);
  if (!h || h === "/app" || /\/argus_chat$/.test(h)) return false;
  return isHere(doc, here);
}
/** Of the options, the one about this page (its own open page first, then its topic's); null when none or several. */
export function pagePick(options: readonly SectionDoc[], here: string | null | undefined): SectionDoc | null {
  const mine = options.filter((d) => onPage(d, here));
  if (mine.length === 1) return mine[0];
  const own = mine.filter((d) => d.open && pagePath(d.open.route) === pagePath(here));
  return own.length === 1 ? own[0] : null;
}

/**
 * IDA Basic's answer to one question, in the conversation so far. `pass`: not IDA
 * Basic's to answer here (a data question the old readers answer, smalltalk, a page
 * the help index names); the caller's own routing goes on.
 */
export function idaBasic(text: string, turns: readonly Turn[] = [], o: DecideOptions = {}): BasicResult {
  const corpus = o.corpus || buildCorpus();
  const t = String(text || "").trim();
  if (!t) return { kind: "pass", reason: "empty" };
  const it = intentOf(t, turns, o.model || MODEL);
  if (it.intent === "insight") return { kind: "pass", reason: "insight" };
  const lastIda = [...turns].reverse().find((x) => x.from === "ida");

  // 6. trouble: "that didn't work" -> the next step; after two tries, the ticket.
  if (it.intent === "feedback_bad" && lastIda?.basic?.trouble) {
    const tr = lastIda.basic.trouble;
    const doc = corpus.byId.get(AREAS[tr.area]?.section || "") || null;
    const of = doc?.steps.length || 0;
    const tried = triedSteps(turns, tr.area, corpus);
    const step = tr.step + 1;
    // The second failed try, or the last step: the ticket (Brandon: "after a 1-2 that didn't work then it's a support ticket").
    const ticket = step >= of || tried.length >= 2;
    const network = networkOf(lastIda.basic.objects || []);
    const text2 = ticket
      ? `That didn't fix it, so let's get our team on it. Press Open a support ticket below: it's already filled in with your question, your business, what we tried and what I can see, so you don't have to type it again.`
      : troubleText(tr.area, doc, step, of, network);
    return {
      kind: "trouble", area: tr.area, doc, step: Math.min(step, of || 1), of, text: text2, ticket, tried,
      meta: { objects: lastIda.basic.objects || [], action: null, section: doc?.id || null, trouble: { area: tr.area, step: Math.min(step, of || 1), of } },
      state: AREAS[tr.area]?.state || null, network,
    };
  }
  if (it.intent === "feedback_good" && lastIda?.basic?.trouble) {
    return { kind: "thanks", text: "Good, it's working again. If it stops, ask me here and we'll start from where we left off.", meta: { objects: lastIda.basic.objects || [] } };
  }
  if (it.intent === "data" && TODAY.test(t)) return { kind: "data", intent: "today" };

  const q = resolve(t, turns, corpus);

  // A strategy for more engagement on social posts: the engagement How To, with the business's own numbers in front
  // (N-ASK-IDA-ENGAGEMENT, 19 Nov 2026). Never "what it is or switch it on", never the connect troubleshooting.
  const engagement = corpus.byId.get(ENGAGEMENT_SECTION);
  if (engagement && asksSocialEngagement(t, [...q.objects, ...subjectOf(turns, corpus).objects])) {
    return answerOf(engagement, q, { objects: remember(q, engagement), action: null, section: engagement.id }, 1);
  }
  // How much vacation or sick time is left: the Balances How To, with the business's own balances in front (8 Dec 2026).
  const balances = corpus.byId.get(TIME_OFF_BALANCES_SECTION);
  if (balances && asksTimeOffBalance(t)) {
    return answerOf(balances, q, { objects: remember(q, balances), action: null, section: balances.id }, 1);
  }

  if (it.intent === "troubleshoot") {
    // A problem whose fix is ONE section ("it wont let me deactivate the default location", "an invoice didnt make it to
    // QuickBooks"): that section's steps, not the area's general "what to try" (DECIDE_DEFAULT.troubleSection).
    if (D.troubleSection > 0 && !GENERIC_MALFUNCTION.test(t)) {
      const how = retrieve(q, corpus, { intent: "howto", limit: 4, meaning: o.meaning, owns: o.owns ?? null, here: o.here ?? null }).filter((h) => h.doc.kind !== "trouble");
      const one = how[0];
      // On the page the section is about, a question that IS one of its asks word for word needs no score bar
      // (D-PBP-S5-INSIGHTS-ANSWER: "why is my insights page blank" on Insights > Overview scored 30.3 there, the bar 30).
      const pageAsk = !!one && one.why.includes("here") && one.why.includes("ask");
      if (one && (one.score >= D.troubleSection || pageAsk) && one.ask >= D.troubleAsk && (!how[1] || how[1].score <= one.score * D.troubleMargin)) {
        const meta0: BasicMeta = { objects: remember(q, one.doc), action: q.actions[0] ?? null, section: one.doc.id };
        return answerOf(one.doc, q, meta0, how[1] ? 1 - how[1].score / one.score : 1, how[1]?.doc || null);
      }
    }
    const hits = retrieve(q, corpus, { intent: "troubleshoot", limit: 5, meaning: o.meaning, owns: o.owns ?? null, here: o.here ?? null });
    const area = areaOf(q, hits[0]?.doc.kind === "trouble" ? hits[0].doc : null);
    const doc = corpus.byId.get(AREAS[area]?.section || "") || null;
    const of = doc?.steps.length || 0;
    const network = networkOf(q.objects);
    return {
      kind: "trouble", area, doc, step: 1, of, text: troubleText(area, doc, 1, of, network), ticket: !doc || of <= 1, tried: [],
      meta: { objects: remember(q, doc), action: q.actions[0] ?? null, section: doc?.id || null, trouble: { area, step: 1, of } },
      state: AREAS[area]?.state || null, network,
    };
  }

  const hits = retrieve(q, corpus, { intent: it.intent, limit: 8, meaning: o.meaning, owns: o.owns ?? null, here: o.here ?? null });
  const top = hits[0];
  // The runner-up: another job, and never a troubleshooting section (those are reached by saying something is wrong;
  // "Do you mean change a post's category, or troubleshooting post categories?" is not a question to ask a how-to).
  // Nor, for a how-do-I whose top section is steps, a section that only says what a thing is or which is which
  // ("how do I update my business profile" is the steps, not "Which is which: Business Profile, Your business ...").
  const explains = WHAT_IS.test(t) || COMPARE.test(t) || it.intent === "whereis";
  const second = hits.slice(1).find((h) => !sameJob(h.doc, top.doc) && h.doc.kind !== "trouble"
    && (explains || top.doc.kind !== "steps" || (h.doc.kind === "steps" && !/^which\b/i.test(h.doc.heading))));
  const confidence = top ? (second ? 1 - second.score / top.score : 1) : 0;
  const meta: BasicMeta = { objects: remember(q, top?.doc || null), action: q.actions[0] ?? null, section: top?.doc.id || null };

  // THE GUARD: asked for one of the strict jobs (STRICT_ACTIONS), a section whose heading names a different job is
  // never passed off as the answer ("disconnect my bank" is not "connect a bank or card"). And a section whose heading
  // is only about a CONNECTION (connect, disconnect, reconnect) never answers another job ("export my LinkedIn posts"
  // and "pick which LinkedIn page it posts to" are not "connect your LinkedIn company page").
  const asked = q.actions.find((a) => a !== "find") || null;
  const connectionOnly = !!top && top.doc.actions.length > 0 && top.doc.actions.every((a) => CONNECTION_ACTIONS.has(a));
  const conflict = !!(strictGuard && top && asked && top.doc.actions.length && !actsMatch(top) && !top.why.includes("label") && !(D.askAnswers && top.why.includes("ask"))
    && (STRICT_ACTIONS.has(asked) || (connectionOnly && !CONNECTION_ACTIONS.has(asked))));
  if (conflict) {
    // The best section that DOES name the job, when it is in reach of the top one: that is the answer.
    const alt = hits.find((h) => actsMatch(h));
    if (alt && alt.score >= top.score * D.strictAlt && alt.score >= D.minScore) return answerOf(alt.doc, q, { ...meta, section: alt.doc.id }, 1 - alt.score / top.score, top.doc);
  }
  // The question IS one of the top section's asks, word for word ("delete a secret", "where is all settings"): however
  // few and common its words, that is not "nothing clear" (a low score no longer sends it to the one-question-back).
  const askedOutright = !!(D.askAnswers && top && top.why.includes("ask"));
  if (!top || conflict || (top.score < D.minScore && !top.why.includes("label-in-question") && !top.why.includes("label") && !askedOutright)) {
    // Nothing clear. A thing named: the jobs IDA knows for it. Nothing named: one question back.
    // The jobs offered are the best matches that are about the thing named (17 Nov 2026: they used to be the first four
    // sections in the How To files that named it, so "contacts" offered the agency pages), then any others.
    const about = (d: SectionDoc) => d.kind === "steps" && d.objects.some((x) => q.objects.includes(x));
    const known = q.objects.length ? [...new Set([...hits.map((h) => h.doc).filter(about), ...corpus.docs.filter(about)])].slice(0, 4) : [];
    const pickedHere = known.length >= 2 ? pagePick(known, o.here) : null;
    if (pickedHere) return answerOf(pickedHere, q, { ...meta, section: pickedHere.id }, 0.3);
    if (known.length >= 2) {
      const name = CONCEPT_BY_ID.get(q.objects[0])?.label || q.objects[0];
      return { kind: "choose", options: known, text: `What would you like to do with ${name}?`, suggestions: known.map((d) => d.label), meta, confidence: 0 };
    }
    if (known.length === 1) return answerOf(known[0], q, meta, 0.3);
    return {
      kind: "clarify",
      text: "I want to get this right. What are you trying to do, and in which part (for example: connect LinkedIn, send an invoice, add a worker, close my account)?",
      suggestions: [],
      meta, confidence: 0,
    };
  }
  // The question IS one of the top section's asks, word for word, and is not one of the runner-up's ("who changed that
  // transaction" is the audit log's ask; "change a transaction" only shares its words): the writer of the documents
  // already said whose question this is, so it is not a "Do you mean". (18 Nov 2026: sixteen new bank rows moved the
  // word weights a hair and this very question tipped from 93.9% to 94.0%, into a "Do you mean" between the two.)
  // ...unless the runner-up is the page the owner is on and the top is not (D-PBP-S5-LOCATIONS-IDA, 29 Nov 2026: on Business
  // Profile > Locations, "how do I add a second location" is OLIVER's branches word for word AND this page's Google
  // locations): then it is a real "Do you mean", which names both.
  const pageRunnerUp = !!(second && second.why.includes("here") && !top.why.includes("here"));
  const askedOnlyOfTop = !!(D.askAnswers && top.why.includes("ask") && second && !second.why.includes("ask") && !pageRunnerUp);
  // A CLEAR WORD MATCH is not a "Do you mean" (D-ASK-IDA-OWED-ANSWERS-HOWTO, 14 Dec 2026, UAT, Prairie Edge: "How do I add a
  // new customer?" asked "Do you mean add or fix a customer, and their service addresses, or read your Growth scorecard?").
  // The question names a job, the top section's heading names that job AND the thing asked about, and the runner-up's
  // names no job at all (the Growth scorecard only shares "new customers"): the top one is the answer, whatever the
  // meaning model's nearness. Two sections that each name a job ("add a customer" / "add a business customer") still ask.
  // Only with the meaning model's nearness in the scores (that is what lifts a no-job section into a "Do you mean"; the
  // words alone are as before). Measured on both banks with the meaning fixture (5,741 questions): right 4,551 -> 4,557,
  // "Do you mean" 361 -> 351, another section 504 -> 511 (held-out ceiling still met, test/ida-basic-meaning.test.mjs).
  // Also tried and NOT kept: on the words alone too (held-out another section 10.6%, over the 10.5% ceiling); any runner-up
  // that does not name the asked job (right +14, another section +17); letting the clear match replace a no-job TOP section
  // (right -4, another section +4).
  const clearJob = !!(D.clearJob && T.meaning > 0 && o.meaning && o.meaning.size && asked && second && actsMatch(top) && objMatch(top) && !second.doc.actions.length && !pageRunnerUp);
  // Two sections that score within CLOSE of each other: ask which (DECIDE_DEFAULT says why 0.94, and why two
  // sections of one How To count). Never on a follow-up, and never when the question said a section's own label.
  const genuinelyTwo = second && (D.sameTopic || second.doc.topicId !== top.doc.topicId)
    && !(D.entityExclusions && ((actsMatch(top) && !actsMatch(second)) || (objMatch(top) && !objMatch(second))))
    // Round 2: the top section's heading names the job asked and the runner-up's names a DIFFERENT job ("how do I post to
    // LinkedIn": write and schedule a post, never "or disconnect a social channel?"). Those two are not close, whatever
    // their scores. Measured and left OFF (0): on the unseen half of the tuned split it gave 0.6 points fewer "Do you mean" and
    // right 70.9% -> 71.1%, but on the held-out third it turned more of them into wrong answers (10.1% -> 11.0%).
    && !(D.otherJobExclusion && actsMatch(top) && second.why.includes("other-action"));
  // Round 3: a weak match (the top section scores under weakScore) is "close" from weakClose, not only from CLOSE.
  // With the meaning model (20 Nov 2026, measured on the tuned split; see MEANING below): its nearness is in every
  // score, so a top section is weak under modelWeakScore, and when the model doubts the top section (not near the
  // question in meaning) a runner-up from doubtClose of it is "close" too. Without the model: as before.
  const withModel = !!(T.meaning > 0 && o.meaning && o.meaning.size);
  const doubt = !!(withModel && D.modelDoubt > 0 && second && (o.meaning!.get(top.doc.id) || 0) < D.modelDoubt);
  const weakLine = withModel ? D.modelWeakScore : D.weakScore;
  // The page the owner is on is a real choice from doubtClose of the top too (D-PBP-S5-LOCATIONS-IDA: with the meaning model,
  // OLIVER's word-for-word "add a second location" scored well above the Google locations of the page the chat was open on).
  const weak = !!second && ((top.score < weakLine && second.score >= top.score * D.weakClose) || ((doubt || pageRunnerUp) && second.score >= top.score * D.doubtClose));
  if (second && genuinelyTwo && (second.score >= top.score * D.close || weak) && second.score >= D.minScore && !q.followUp && !top.why.includes("label") && !top.why.includes("label-in-question") && !askedOnlyOfTop && !clearJob) {
    // A third section, when it is another job again and just as close as the runner-up has to be: "Do you mean X, Y or Z?".
    const band = weak ? (doubt ? Math.min(D.weakClose, D.doubtClose) : D.weakClose) : D.close;
    const third = hits.slice(1).find((h) => h !== second && h.doc.kind !== "trouble" && !sameJob(h.doc, top.doc) && !sameJob(h.doc, second.doc)
      && h.score >= top.score * band && h.score >= D.minScore && (explains || top.doc.kind !== "steps" || (h.doc.kind === "steps" && !/^which\b/i.test(h.doc.heading))));
    const options = third ? [top.doc, second.doc, third.doc] : [top.doc, second.doc];
    // Asked on the page one of them is about: that one is the answer (o.here, 29 Nov 2026).
    // ...except S5's deliberate "both" (pageRunnerUp: the top is another page's job asked word for word, the runner-up is
    // this page's): that "Do you mean" names both on purpose (D-PBP-S5-LOCATIONS-IDA).
    const here = pageRunnerUp ? null : pagePick(options, o.here);
    if (here) return answerOf(here, q, meta, confidence, options.find((d) => d !== here) || null);
    // Every option is about this page (one How To, one page: Connect your AI's connect, choose who may connect, disconnect):
    // asked on that page, the best of them is the answer and the next one rides along as "also" (D-PBP-S2-AGENTS-IDA,
    // 29 Nov 2026: "how do i connect my claude app to ida" on Connect your AI asked back).
    if (o.here && !pageRunnerUp && options.every((d) => onPage(d, o.here))) {
      return answerOf(top.doc, q, meta, confidence, second.doc);
    }
    const text = third
      // Semicolons: a label can hold a comma ("see your AI and agent usage, and get more ...").
      ? `Do you mean one of these: ${lower(top.doc.label)}; ${lower(second.doc.label)}; or ${lower(third.doc.label)}?`
      : `Do you mean ${lower(top.doc.label)}, or ${lower(second.doc.label)}?`;
    return { kind: "choose", options, text, suggestions: options.map((d) => d.label), meta, confidence };
  }
  // (29 Nov 2026) No "answer with a section about this page instead of the top one" step: S5's HERE_BOOST already leans
  // to the page, and a stronger lean took questions about another page ("which cities visit my website" on the
  // Dashboard) away from their page (ask-ida-misses-1129).
  return answerOf(top.doc, q, meta, confidence, second?.doc || null);
}

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^(IDA|ARION|SPARK|OLIVER|STELLA|ARGUS|FORGE|LinkedIn|Facebook|Instagram|Stripe|Google|QuickBooks)\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function answerOf(doc: SectionDoc, q: Resolved, meta: BasicMeta, confidence: number, also: SectionDoc | null = null): BasicResult {
  const network = networkOf(q.objects);
  return {
    kind: "answer", doc, text: sectionWords(doc), meta: { ...meta, section: doc.id },
    // "profit" (17 Nov 2026): the Profit plan's "See what each kind of job really earns" is answered with the business's
    // own numbers in front (live.ts reads GET /profit-plan; lib/profitPlan profitAnswer writes the line).
    // "engagement" (19 Nov 2026): the engagement How To with the business's own last 30 days of social numbers in front.
    state: doc.id === ENGAGEMENT_SECTION ? "engagement" : network || q.objects.includes("social") ? "social" : doc.id === PROFIT_DATA_SECTION ? "profit" : doc.id === TIME_OFF_BALANCES_SECTION ? "timeoff" : null, network, confidence, also,
  };
}

/** The steps already given in this conversation for an area (for the ticket's "what we tried"). */
export function triedSteps(turns: readonly Turn[], area: string, corpus: Corpus = buildCorpus()): string[] {
  const doc = corpus.byId.get(AREAS[area]?.section || "");
  const out: string[] = [];
  for (const t of turns) {
    const tr = t.basic?.trouble;
    if (t.from === "ida" && tr && tr.area === area && doc?.steps[tr.step - 1]) out.push(doc.steps[tr.step - 1]);
  }
  return [...new Set(out)];
}

/**
 * Build the How To documents and the meaning space ahead of the first question (about a
 * second in all, once per page load), so the first answer is as quick as the rest. The chat
 * calls it when it opens, at an idle moment.
 */
export function warmIdaBasic(): void {
  try { const corpus = buildCorpus(); if (T.semantic > 0) semanticSpace(corpus); } catch { /* the first question builds it instead */ }
}
