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
//   4. retrieve     BM25F over the How To SECTIONS (corpus.ts) with field boosts, plus
//                   entity matches: the section's heading names the action and the
//                   object asked about; a different action in the heading costs it
//   5. decide       one clear section: its steps. Two close sections about different
//                   jobs: "Do you mean X or Y?" with a button each. Nothing clear: one
//                   clarifying question (with the jobs it knows for that thing), and the
//                   question goes on the miss log (anonymized, misses.ts)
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

import { buildCorpus, POST_TERM_CONTEXT, postTermsInContext, type Corpus, type SectionDoc } from "./corpus";
import { conceptsIn, correctSpelling, normalize, tokens } from "./text";
import { ACTION_IDS, CONCEPT_BY_ID, NETWORK_OBJECTS, OBJECT_IDS, OBJECT_PRIORITY, PRODUCT_IDS, canonicalAction, familyOf } from "./vocab";
import { predict, type NBModel } from "./classifier";
import { semanticScores, semanticSpace } from "./semantic";
import { AREAS, PRODUCT_AREA } from "./areas";
import { PROFIT_DATA_SECTION } from "../profitPlan";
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
  const out = actions.map((a) => canonicalAction(a, objects) || a);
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
  if ((!objects.length || generic) && (PRONOUN.test(n) || (short && actions.length))) {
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

/** Is this a problem (the trouble words, with an edition's "issue" taken out)? "Can't find" is a where-is. */
export function isTrouble(text: string): boolean {
  const t = String(text || "").replace(EDITION_ISSUE, " ");
  return TROUBLE.test(t) && !FIND_NOT_TROUBLE.test(t);
}
export const DIDNT_WORK = /^(no+|nope|nah|still|it still|that did( not|n'?t) (work|help|fix)|did( not|n'?t) (work|help|fix)|not (fixed|working|yet)|same( thing| problem| issue| error)?|no luck|nothing (changed|happened)|that did nothing|still (not|broken|the same|failing|nothing)|tried (that|it)|done that|already did|i did that)\b/i;
export const IT_WORKED = /^(yes|yep|yeah|that (worked|fixed it|did it|helped)|it worked|it'?s working|fixed|works now|all good|perfect|great|thanks?|thank you|got it)\b/i;

export type BasicIntent = "howto" | "whereis" | "troubleshoot" | "data" | "account" | "followup" | "feedback_bad" | "feedback_good" | "insight";

/** A question about how the business is doing: its numbers (IDA Advanced, or Insights), never a How To. */
export const INSIGHT = /^\s*how (did|is|are|was|were|has|have) (my|our|the) (business|sales|revenue|month|week|year|company|numbers)\b|\bcompared (with|to)\b|\b(best|top|worst) (customers?|clients?|services?|months?|sellers?)\b|\bhow much (did|have|do) (i|we) (make|made|earn|earned|sell|sold|spend|spent)\b|\bam i (making|losing) money\b/i;

/** The intent: rules where they are certain, the classifier for the rest. */
export function intentOf(text: string, turns: readonly Turn[] = [], model: NBModel = MODEL): { intent: BasicIntent; p: number; by: "rule" | "model" } {
  const t = String(text || "").trim();
  const lastIda = [...turns].reverse().find((x) => x.from === "ida");
  if (lastIda?.basic?.trouble && DIDNT_WORK.test(t)) return { intent: "feedback_bad", p: 1, by: "rule" };
  if (lastIda?.basic?.trouble && IT_WORKED.test(t)) return { intent: "feedback_good", p: 1, by: "rule" };
  // How the business is doing ("how did my business do last month") is a question for the numbers, not a How To.
  if (INSIGHT.test(t)) return { intent: "insight", p: 1, by: "rule" };
  if (isTrouble(t)) return { intent: "troubleshoot", p: 1, by: "rule" };
  if (TODAY.test(t)) return { intent: "data", p: 1, by: "rule" };
  if (/^\s*(where|which page|which menu)\b|\b(can'?t|can not|cannot|could not|couldn'?t) (find|locate|see where)\b/i.test(t)) return { intent: "whereis", p: 1, by: "rule" };
  // An edition's "issue" ("issue 007") is not a trouble word for the classifier either.
  const ranked = model?.classes?.length ? predict(model, t.replace(EDITION_ISSUE, " ")) : [];
  const top = ranked[0];
  if (top) return { intent: top.intent as BasicIntent, p: top.p, by: "model" };
  return { intent: /^\s*how\b/i.test(t) ? "howto" : "whereis", p: 0.5, by: "rule" };
}

/** "What should I work on today", "who owes me money": the business's own records (lib/askArgusData.ts today). */
export const TODAY = /\bwhat (should|do|can|must) (i|we) (need to )?(work on|do|focus on|tackle|start with|look at)\b|\b(need to do|to do|working on) today\b|\bwhat('?s| is) (on my plate|on deck|next|my day|today)\b|\bwhere (should|do) i start\b|\bwhat needs (my attention|attention|doing)\b|\bmy (to ?do|todo) list\b|\bwho owes (me|us)\b|\bwhat am i owed\b|\bwhat('?s| is) (overdue|late)\b|\bunpaid invoices\b|\boverdue invoices\b|\bwhat('?s| is) (due|happening) today\b|\bplan my day\b/i;

// -- 4. retrieve ----------------------------------------------------------------------------

export interface Hit { doc: SectionDoc; score: number; why: string[] }

/** How much the meaning layer counts beside BM25 (0 = BM25 only). Measured on the question bank (scripts/ida-basic-eval.mjs --compare). */
export const SEMANTIC_DEFAULT = 0.5;
let semanticWeight = SEMANTIC_DEFAULT;
/** The scale a cosine is put on (a strong BM25 match scores about 10 before the entity matches). */
const SEMANTIC_SCALE = 10;
const SEMANTIC_FLOOR = 0.15;
/** For the evaluation: run with another weight (0 = BM25 only). */
export function setSemanticWeight(w: number): void { semanticWeight = Math.max(0, Number(w) || 0); }

const K1 = 1.2;
const B = 0.6;

/** Each heading word the question did not say, past two, scales a section's score by this (a narrow job fits a plain ask less). */
export const HEAD_EXTRA_FACTOR = 0.93;
let headExtraFactor = HEAD_EXTRA_FACTOR;
/** For the mutation test: run with another factor (1 = the rule is off). */
export function setHeadExtraFactor(f: number): void { headExtraFactor = Number.isFinite(f) ? f : HEAD_EXTRA_FACTOR; }
const HEAD_WORDS = new Map<string, string[]>();
/** A section's heading as content words (and concept tokens), cached. */
function headWords(d: SectionDoc): string[] {
  let w = HEAD_WORDS.get(d.id);
  if (!w) { w = [...new Set(tokens(d.label))]; HEAD_WORDS.set(d.id, w); }
  return w;
}

/** BM25F over the sections, then the entity matches. */
export function retrieve(q: Resolved, corpus: Corpus = buildCorpus(), opts: { intent?: BasicIntent; limit?: number } = {}): Hit[] {
  const N = corpus.docs.length;
  const idf = (t: string) => { const n = corpus.df.get(t) || 0; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); };
  // The resolved subject joins the words (a follow-up's "it" is LinkedIn).
  const extra = q.objects.filter((o) => !q.tokens.includes(`§${o}`)).map((o) => `§${o}`).concat(q.actions.filter((a) => !q.tokens.includes(`§${a}`)).map((a) => `§${a}`));
  const qt = [...new Set([...q.tokens, ...extra])];
  const exactLabel = normalize(q.raw).replace(/^(steps )/, "");
  const hits: Hit[] = [];
  // Hybrid retrieval: BM25F for the words, LSA (semantic.ts) for the meaning.
  const w = semanticWeight;
  const sem = w > 0 ? semanticScores(semanticSpace(corpus), qt) : null;
  for (const [di, d] of corpus.docs.entries()) {
    let s = 0;
    const why: string[] = [];
    for (const t of qt) {
      const f = d.tf.get(t);
      if (!f) continue;
      s += idf(t) * ((f * (K1 + 1)) / (f + K1 * (1 - B + B * (d.len / corpus.avgLen))));
    }
    if (sem) {
      const c = sem[di];
      if (c > SEMANTIC_FLOOR) { s += w * SEMANTIC_SCALE * c; if (c > 0.5) why.push(`meaning:${c.toFixed(2)}`); }
    }
    if (s <= 0) continue;
    // The heading names the action asked about: the strongest sign it is THE section.
    const act = q.actions.find((a) => a !== "find") || null;
    const fam = familyOf(act);
    if (act) {
      if (d.actions.includes(act)) { s *= 2.1; why.push(`action:${act}`); }
      else if (d.actions.some((a) => familyOf(a) === fam)) { s *= 1.7; why.push(`family:${fam}`); }
      else if (d.actions.length && !d.actions.some((a) => q.actions.includes(a))) { s *= 0.5; why.push("other-action"); }
    }
    if (q.objects.length) {
      const named = q.objects.filter((o) => d.objects.includes(o));
      // The most specific thing asked about (byPriority puts it first) counts most.
      if (named.length) {
        // Named in the section's own heading counts most; named only by its How To's title, less.
        const inHead = named.filter((o) => d.headObjects.includes(o));
        const lead = named.includes(q.objects[0]);
        s *= (lead ? (inHead.includes(q.objects[0]) ? 1.9 : 1.45) : 1.3) + 0.2 * (named.length - 1);
        why.push(`object:${named.join(",")}`);
      }
      // A network asked about, a section about the social channels in general: still the right place.
      else if (q.objects.some((o) => NETWORK_OBJECTS.has(o)) && d.objects.includes("social")) { s *= 1.5; why.push("object:social"); }
      // A section about something else entirely.
      else if (d.objects.length) { s *= 0.6; why.push("other-object"); }
      else s *= 0.8;
      // A section about more than was asked ("... by asking IDA" when IDA wasn't named) fits a little less.
      const more = d.objects.filter((o) => !q.objects.includes(o) && o !== "social" && !(o === "quote" && q.objects.includes("proposal"))).length;
      if (named.length && more) s *= Math.pow(0.85, Math.min(2, more));
    }
    if (q.products.length && d.products.some((p) => q.products.includes(p))) { s *= 1.15; why.push("product"); }
    // A FORGE software's How To (HESTIA) is one kind of business's own software: a question that names neither it nor
    // FORGE fits it a little less than the main products' sections (17 Nov 2026, HESTIA merged onto the 19 Nov line:
    // "where do I back up my crm settings" landed on HESTIA's People steps, whose heading says client).
    if (d.software && !q.products.includes("forge") && !/hestia/i.test(q.raw)) { s *= 0.8; why.push("other-software"); }
    // What kind of section the intent wants.
    if (opts.intent === "troubleshoot") s *= d.kind === "trouble" ? 2.2 : 0.7;
    else if (d.kind === "trouble") s *= 0.75;
    if (opts.intent === "howto" || opts.intent === "account" || opts.intent === "followup") {
      s *= d.kind === "steps" ? (/^steps\b/i.test(d.heading) ? 1.3 : 1.15) : d.kind === "notes" ? 0.75 : 0.9;
      // A How To's first steps are its main job; later ones are its side roads.
      s *= 1 + 0.12 * Math.max(0, 3 - d.order) / 3;
      // A product's overview points the way; the topic's own How To holds the steps.
      if (d.overview && d.kind !== "trouble") s *= 0.8;
      // A narrow job ("add your first contacts when the list is empty") answers a plain ask ("add a contact") a little less
      // than the section whose heading is just that ask: every heading word the question never said counts against it.
      const said = new Set(qt);
      const extraHead = headWords(d).filter((w) => !said.has(w)).length;
      if (extraHead > 2) s *= Math.pow(headExtraFactor, extraHead - 2);
    }
    // "Where is X": the topic's first sections say where it lives and what it holds.
    if (opts.intent === "whereis") s *= d.order <= 1 ? 1.4 : d.kind === "notes" ? 0.7 : 1;
    // A button IDA offered ("Disconnect a social channel"): the label says which section it is.
    const lab = normalize(d.label);
    if (lab === exactLabel) { s *= 4; why.push("label"); }
    // The question says the section's job in its words ("how do I switch business"): a strong sign.
    else if (lab.split(" ").length >= 2 && ` ${normalize(q.raw)} `.includes(` ${lab} `)) { s *= 1.8; why.push("label-in-question"); }
    hits.push({ doc: d, score: s, why });
  }
  hits.sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id));
  return hits.slice(0, opts.limit ?? 8);
}

// -- 5. decide ------------------------------------------------------------------------------

export const MIN_SCORE = 6;
export const CLOSE = 0.9;

/** Does a hit match the question's action / object (the "why" the retriever wrote)? */
const actsMatch = (h: Hit) => h.why.some((w) => w.startsWith("action:") || w.startsWith("family:"));
const objMatch = (h: Hit) => h.why.some((w) => w.startsWith("object:"));

export type BasicResult =
  | { kind: "answer"; doc: SectionDoc; text: string; meta: BasicMeta; state: "social" | "profit" | null; network: string | null; confidence: number; also?: SectionDoc | null }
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

  if (it.intent === "troubleshoot") {
    const hits = retrieve(q, corpus, { intent: "troubleshoot", limit: 5 });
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

  const hits = retrieve(q, corpus, { intent: it.intent, limit: 8 });
  const top = hits[0];
  const second = hits.slice(1).find((h) => !sameJob(h.doc, top.doc));
  const confidence = top ? (second ? 1 - second.score / top.score : 1) : 0;
  const meta: BasicMeta = { objects: remember(q, top?.doc || null), action: q.actions[0] ?? null, section: top?.doc.id || null };

  // THE GUARD: a section whose heading names a different job is never passed off as the answer
  // ("export my LinkedIn posts" is not "connect your LinkedIn company page").
  const asked = q.actions.find((a) => a !== "find") || null;
  const conflict = !!(top && asked && top.doc.actions.length && !actsMatch(top) && !top.why.includes("label"));
  if (!top || conflict || (top.score < MIN_SCORE && !top.why.includes("label-in-question"))) {
    // Nothing clear. A thing named: the jobs IDA knows for it. Nothing named: one question back.
    const known = q.objects.length ? corpus.docs.filter((d) => d.kind === "steps" && d.objects.some((x) => q.objects.includes(x))).slice(0, 4) : [];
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
  // Two good sections about different jobs: ask which.
  // Not when the top one names the asked job and the other doesn't, and not two parts of one How To.
  const genuinelyTwo = second && second.doc.topicId !== top.doc.topicId && !(actsMatch(top) && !actsMatch(second)) && !(objMatch(top) && !objMatch(second));
  if (second && genuinelyTwo && second.score >= top.score * CLOSE && second.score >= MIN_SCORE && !q.followUp && !top.why.includes("label")) {
    const options = [top.doc, second.doc];
    return { kind: "choose", options, text: `Do you mean ${lower(top.doc.label)}, or ${lower(second.doc.label)}?`, suggestions: options.map((d) => d.label), meta, confidence };
  }
  return answerOf(top.doc, q, meta, confidence, second?.doc || null);
}

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) && !/^(IDA|ARION|SPARK|OLIVER|STELLA|ARGUS|FORGE|LinkedIn|Facebook|Instagram|Stripe|Google|QuickBooks)\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

function answerOf(doc: SectionDoc, q: Resolved, meta: BasicMeta, confidence: number, also: SectionDoc | null = null): BasicResult {
  const network = networkOf(q.objects);
  return {
    kind: "answer", doc, text: sectionWords(doc), meta: { ...meta, section: doc.id },
    // "profit" (17 Nov 2026): the Profit plan's "See what each kind of job really earns" is answered with the business's
    // own numbers in front (live.ts reads GET /profit-plan; lib/profitPlan profitAnswer writes the line).
    state: network || q.objects.includes("social") ? "social" : doc.id === PROFIT_DATA_SECTION ? "profit" : null, network, confidence, also,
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
  try { semanticSpace(buildCorpus()); } catch { /* the first question builds it instead */ }
}
