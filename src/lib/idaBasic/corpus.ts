// idaBasic/corpus.ts - the How To SECTIONS as IDA Basic's documents (16 Nov 2026).
//
// Until 16 Nov the free answer searched the help index (pages and topic summaries), so
// "how do I disconnect it" had nothing to land on: the steps live in the How To sections
// (help/howto/*.ts), never in the index. Each section is now one document with fields:
//
//   heading   "Steps: disconnect a social channel" (boost 4: it names the job)
//   title     the topic's title and short name (1.5)
//   path      the menu path, "Digital Presence → Creative Studio → Social Hub" (1)
//   body      the steps and paragraphs (1; "Good to know" sections 0.6)
//   asks      the topic's ways people ask (0.6), and the section's own ways (HowToSection.asks, 3)
// plus the concepts its heading and title name (actions, objects), which the engine
// matches against the question's entities (idaBasic/engine.ts).
//
// PURE: no React, no fetch.

import { HELP_TOPICS, pathWords, type HelpTopic, type HowToSection } from "../../help/topics";
import { analyze, conceptsIn, normalize, tokens, wordsOf } from "./text";
import { ACTION_IDS, CONCEPTS, OBJECT_IDS, PRODUCT_IDS } from "./vocab";

/** What a category or a tag is on, when it is a website post's: posts, the blog, the website, a landing page. */
export const POST_TERM_CONTEXT: ReadonlySet<string> = new Set(["social", "blog", "website", "landing"]);
/** The same, said in words ("a post's category", "the blog's tags", "issue 7 of the newsletter"). */
const POST_TERM_WORDS = /\b(posts?|blog|blogs|article|articles|website|site|landing page|issue)\b/;
/** Things with categories or tags of their own (a contact's tags, a bank line's category, a hashtag on a network). */
const OWN_TERMS: ReadonlySet<string> = new Set(["contact", "company", "bank", "expense", "tax1099", "lead", "invoice", "quote", "proposal", "job", "worker", "report", "workflow", "linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet"]);

/**
 * "Category" and "tag" are a website post's only when the question is about posts or the website and
 * names nothing else that has its own (D-ASK-IDA-POST-CATEGORY-MISROUTE, 17 Nov 2026). Otherwise the
 * words stay plain words and the question is read as before. A section's heading is read the same way,
 * so "Add a question or a category to a booking page" is about a booking page only.
 */
export function postTermsInContext(objects: readonly string[], text = ""): string[] {
  if (!objects.includes("postterm")) return [...objects];
  // "a post's category" is one phrase (the post is in it), so the words count as well as the objects.
  const about = objects.some((o) => POST_TERM_CONTEXT.has(o)) || POST_TERM_WORDS.test(normalize(text));
  const keep = about && !objects.some((o) => OWN_TERMS.has(o));
  return keep ? [...objects] : objects.filter((o) => o !== "postterm");
}

export type SectionKind = "steps" | "trouble" | "about" | "notes";

/**
 * The product lines a business may or may not have, as IDA Basic ranks them (D-IDA-BASIC-MERGE-CONTACTS-HESTIA,
 * 20 Nov 2026). ARGUS is not one: its pages stay open when ARGUS is off (lib/productAccess.ts ARGUS_PAGES_OPEN_WHEN_OFF).
 */
export const OWNED_LINES = ["spark", "oliver", "stella", "arion", "hestia"] as const;
export type OwnedLine = (typeof OWNED_LINES)[number];
/** What the business has, line by line: true has it, false decided it does not, null / missing not known. */
export type Owns = Readonly<Partial<Record<OwnedLine, boolean | null>>>;

/** The line a How To's screens belong to (null: every business has them). */
export function lineOf(t: Pick<HelpTopic, "group" | "title">): OwnedLine | null {
  if (t.group === "forge" || /\bhestia\b/i.test(t.title)) return "hestia";
  if (t.group === "spark" || t.group === "oliver" || t.group === "stella" || t.group === "arion") return t.group;
  return null;
}

export interface SectionDoc {
  /** "creative-studio-posts#steps-disconnect-a-social-channel". */
  id: string;
  topicId: string;
  topicTitle: string;
  heading: string;
  /** The heading as an owner would say it: "Disconnect a social channel". */
  label: string;
  kind: SectionKind;
  path: string;
  steps: string[];
  text: string[];
  /** How an owner asks for exactly this job (HowToSection.asks). */
  asks: string[];
  /**
   * The job said each way the section knows it: its label and each of its asks, as content words (17 Nov 2026, round 2).
   * The search adds how closely the question matches the BEST one of them (engine.ts retrieve, TUNE_DEFAULT.ask): pooled
   * into one bag, twelve asks about twelve facts blur; one ask that is the question, word for word, should not.
   */
  askWords: string[][];
  /** The page its steps start on, when it is not its topic's Open page (HowToSection.open). */
  open: { label: string; route: string } | null;
  /**
   * The topic's own Open page (HelpTopic.open.route), or null. With `open` it says which page a section is about, so
   * IDA Basic can lean to the page the owner is on (engine.ts retrieve `here`, D-PBP-S5-INSIGHTS-ANSWER, 29 Nov 2026).
   */
  topicRoute: string | null;
  /** Actions, objects and products its heading (and for objects, its title) names. */
  actions: string[];
  objects: string[];
  /** The objects its own heading names (a match on these counts more than on the title's). */
  headObjects: string[];
  /** A product's overview How To ("SPARK basics"): its sections point the way, the topic How Tos hold the steps. */
  overview: boolean;
  /** A FORGE software's own How To (help group "forge": HESTIA), not one of the main products'. */
  software: boolean;
  products: string[];
  /**
   * The product line a business must have for this section's screens (OWNED_LINES), or null when every business has
   * them (Getting started, Ask IDA, ARGUS, Insights). From the How To's help group; a HESTIA How To anywhere is "hestia".
   * D-IDA-BASIC-MERGE-CONTACTS-HESTIA (20 Nov 2026): the engine ranks a line the business does not have below the
   * lines it has (engine.ts retrieve, TUNE_DEFAULT.notOwned).
   */
  line: OwnedLine | null;
  /** The troubleshooting area, for a "Troubleshooting: ..." section. */
  area: string | null;
  /** Its place in the How To (0 = first). */
  order: number;
  /** Who may see it quoted: every How To is customer-facing; internal knowledge (later) is reasoning only, never quoted. */
  audience: "customer" | "internal";
  /** Where it came from: "howto" today; articles, videos and docs join with their own source. */
  source: "howto" | "article" | "video" | "doc" | "internal";
  /** Field token counts, weighted. */
  tf: Map<string, number>;
  len: number;
}

export interface Corpus {
  docs: SectionDoc[];
  byId: Map<string, SectionDoc>;
  df: Map<string, number>;
  avgLen: number;
  /** Every word the corpus and the vocabulary know (for spelling). */
  known: Set<string>;
}

/** What a pair of neighboring words counts beside a word, in a section and in a question (text.ts pairs). */
export const PAIR_WEIGHT = 0.5;

let CACHE: Corpus | null = null;

export const FIELD_BOOST_DEFAULT = Object.freeze({ heading: 4, title: 1.5, path: 1, body: 1, notesBody: 0.6, asks: 0.6, sectionAsks: 3 });
export type FieldBoost = { -readonly [K in keyof typeof FIELD_BOOST_DEFAULT]: number };
export let FIELD_BOOST: Readonly<FieldBoost> = FIELD_BOOST_DEFAULT;
/** For the fitting script and the mutation tests: read the sections with other field weights (null = the fitted ones). The documents are read again. */
export function setFieldBoost(p: Partial<FieldBoost> | null): void { FIELD_BOOST = Object.freeze({ ...FIELD_BOOST_DEFAULT, ...(p || {}) }); CACHE = null; }

/** "Steps: disconnect a social channel" -> "steps-disconnect-a-social-channel". */
export function slug(s: string): string {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

/** The heading an owner would say: "Steps: disconnect a social channel" -> "Disconnect a social channel". */
export function labelOf(heading: string): string {
  const t = String(heading || "").replace(/^(steps|how to)\s*:\s*/i, "").replace(/\s*\(\d+ \w+ \d{4}\)\s*$/, "").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function kindOf(heading: string): SectionKind {
  if (/^troubleshoot/i.test(heading)) return "trouble";
  if (/^good to know|^who can do this|^what .* (is|are)\b|^what it is|^how .* works?$|^which is which/i.test(heading)) return /^good to know|^who can/i.test(heading) ? "notes" : "about";
  return "steps";
}

/** "Troubleshooting: social posts (social)" names its area in the AREA table; read by idaBasic/areas.ts. */
export const TROUBLE_AREA_OF_HEADING: ReadonlyArray<[RegExp, string]> = [
  // A client's Consulting (17 Nov 2026): first, so "my consulting project" is not read as a website page.
  [/consulting/i, "consulting"],
  // 7 Dec 2026 (STELLA Payroll plans): "I'm having problems with STELLA Payroll", before the bank and plan areas.
  [/stella payroll/i, "stellapayroll"],
  // 7 Dec 2026 (STELLA Payroll paid time off): answering requests first, then the rules, holidays and balances.
  [/time off requests/i, "timeoffrequests"],
  [/time off/i, "timeoff"],
  // 16 Nov 2026: the more specific areas come first, so "bills, receipts" is not the bank area and "booking and the customer portal" is not jobs.
  // 17 Nov 2026: IDA Ultra's Profit Analyst (Ledger & Reporting > Insights > Profit plan), before jobs and plan.
  // 18 Nov 2026: the Strategic Business Plan (Ask IDA), before the Profit Analyst's and plan.
  // 17 Nov 2026 ("Your IDA, working in a client's business"): the two sides' own troubleshooting sections.
  [/in a client's business/i, "inclient"],
  // 19 Nov 2026: IDA does the work by the business's IDA level.
  [/the work is ida advanced/i, "idalevel"],
  [/your consultant's request/i, "consultantwork"],
  [/strategic business plan/i, "businessplan"],
  // 19 Nov 2026: FORGE Plan & Pricing on HESTIA, before the Profit Analyst's and plan.
  [/hestia plan/i, "hestiaplan"],
  [/profit plan|too few to judge|a job type|drive time says|hours are missing on some jobs/i, "profitplan"],
  [/ida learning/i, "learning"],
  [/turning on automatic|\bautomatic\b/i, "automatic"],
  [/sign-up form|subscribe/i, "signup"],
  [/\bforms?\b|qr code|survey/i, "forms"],
  [/product|price|coupon|shipping/i, "catalog"],
  [/portal|booking/i, "portal"],
  [/\bbills\b|receipt|reconcil/i, "books"],
  [/google listing|search results/i, "listings"],
  [/design|picture/i, "studio"],
  [/webhook|integration key/i, "api"],
  // 19 Nov 2026: the Integrations hub ("Troubleshooting: when a connection or a request does not work").
  [/a connection or a request|integrations hub/i, "connections"],
  [/categor|\btags?\b/i, "posts"],
  [/other business|your businesses|switch/i, "businesses"],
  [/social|linkedin|facebook|instagram/i, "social"],
  [/newsletter/i, "newsletter"],
  [/email|campaign/i, "email"],
  [/text|sms|phone/i, "texting"],
  [/website|site|domain|page/i, "website"],
  [/invoice|payment|stripe|getting paid/i, "payments"],
  [/job|schedule|crew|worker|booking/i, "jobs"],
  [/bank|ledger|books|stella/i, "bank"],
  [/report|insight/i, "reports"],
  [/workflow|automation|argus/i, "workflows"],
  [/lead/i, "leads"],
  [/contact|crm|import/i, "crm"],
  [/sign|log in|password/i, "signin"],
  [/team member|team and access/i, "team"],
  [/plan|billing|account/i, "account"],
  [/ask ida|ida/i, "ida"],
];

/** A heading that says nothing of its own ("Steps"): the topic's title names the job. */
export function headingText(t: HelpTopic, s: HowToSection): string {
  if (/^(steps|how to)$/i.test(s.heading.trim())) return t.title;
  // "Make one", "Publish it": the topic's short name says what "one" is.
  if (!conceptsIn(s.heading).some((c) => OBJECT_IDS.has(c)) && s.heading.split(/\s+/).length <= 4 && kindOf(s.heading) === "steps") return `${s.heading} (${t.short})`;
  return s.heading;
}

function sectionDoc(t: HelpTopic, s: HowToSection, order: number): Omit<SectionDoc, "tf" | "len"> {
  const heading = headingText(t, s);
  const kind = kindOf(heading);
  const headConcepts = postTermsInContext(conceptsIn(heading), heading);
  const titleConcepts = postTermsInContext(conceptsIn(`${t.title} ${t.short}`), `${t.title} ${t.short}`);
  const area = kind === "trouble" ? (TROUBLE_AREA_OF_HEADING.find(([re]) => re.test(heading))?.[1] ?? null) : null;
  return {
    id: `${t.id}#${slug(s.heading)}`,
    topicId: t.id,
    topicTitle: t.title,
    heading: s.heading,
    label: labelOf(heading),
    kind,
    path: pathWords(t.path),
    steps: s.steps || [],
    text: s.text || [],
    asks: s.asks || [],
    askWords: [labelOf(heading), ...(s.asks || [])].map((a) => [...new Set(tokens(a).filter((w) => !w.startsWith("§")))]).filter((a) => a.length > 0),
    open: s.open || null,
    topicRoute: t.open?.route || null,
    actions: headConcepts.filter((c) => ACTION_IDS.has(c)),
    headObjects: headConcepts.filter((c) => OBJECT_IDS.has(c)),
    overview: /-basics$|^find-your-way-around$/.test(t.id),
    // A FORGE software's How To is one about HESTIA wherever its help group puts it (19 Nov 2026, round 3: "Buy HESTIA for
    // your nonprofit" sits in the start group for the sign-up, so the other-software rule skipped it; tuned split +2 right).
    software: t.group === "forge" || /\bhestia\b/i.test(t.title),
    // A section names its object in its heading; the topic's title only when the heading names none. Its own asks are
    // its heading said other ways (17 Nov 2026: "Steps: change your address, phone or logo" is asked "update my business
    // profile"; read from the heading alone it was a section about a logo), so the things they name count too.
    objects: (() => {
      const h = headConcepts.filter((c) => OBJECT_IDS.has(c));
      const own = h.length ? h : titleConcepts.filter((c) => OBJECT_IDS.has(c));
      const asked = (s.asks || []).flatMap((a) => postTermsInContext(conceptsIn(a), a)).filter((c) => OBJECT_IDS.has(c));
      return [...new Set([...own, ...asked])];
    })(),
    products: [...new Set([...headConcepts, ...titleConcepts, ...conceptsIn(t.path.join(" "))].filter((c) => PRODUCT_IDS.has(c)))],
    line: lineOf(t),
    area,
    order,
    audience: "customer",
    source: "howto",
  };
}


/** The How To sections as documents (built once). `topics` is for tests. */
export function buildCorpus(topics: readonly HelpTopic[] = HELP_TOPICS): Corpus {
  if (CACHE && topics === HELP_TOPICS) return CACHE;
  const docs: SectionDoc[] = [];
  const df = new Map<string, number>();
  const known = new Set<string>();
  for (const c of CONCEPTS) for (const w of c.words) for (const x of wordsOf(w)) known.add(x);
  const read = new Map<string, { tokens: string[]; pairs: string[] }>();
  for (const t of topics) {
    for (const [order, s] of t.sections.entries()) {
      const base = sectionDoc(t, s, order);
      const tf = new Map<string, number>();
      const add = (text: string, w: number) => {
        // A topic's title, path and asks are the same text for each of its sections: read once.
        let a = read.get(text);
        if (!a) { for (const x of wordsOf(text)) known.add(x); a = analyze(text); read.set(text, a); }
        for (const tok of a.tokens) tf.set(tok, (tf.get(tok) || 0) + w);
        // Neighboring words as pairs, at half a word's weight (text.ts pairs).
        for (const p of a.pairs) tf.set(p, (tf.get(p) || 0) + w * PAIR_WEIGHT);
      };
      add(headingText(t, s), FIELD_BOOST.heading);
      if (s.asks?.length) add(s.asks.join(" . "), FIELD_BOOST.sectionAsks);
      add(`${t.title} ${t.short}`, FIELD_BOOST.title);
      add(t.path.join(" "), FIELD_BOOST.path);
      const bodyW = base.kind === "notes" ? FIELD_BOOST.notesBody : FIELD_BOOST.body;
      for (const x of [...(s.text || []), ...(s.steps || [])]) add(x, bodyW);
      for (const a of t.asks) add(a, FIELD_BOOST.asks / Math.max(1, Math.sqrt(t.asks.length / 4)));
      let len = 0;
      for (const v of tf.values()) len += v;
      const doc: SectionDoc = { ...base, tf, len };
      docs.push(doc);
      for (const k of tf.keys()) df.set(k, (df.get(k) || 0) + 1);
    }
  }
  const corpus: Corpus = { docs, byId: new Map(docs.map((d) => [d.id, d])), df, avgLen: docs.reduce((n, d) => n + d.len, 0) / Math.max(1, docs.length), known };
  if (topics === HELP_TOPICS) CACHE = corpus;
  return corpus;
}
