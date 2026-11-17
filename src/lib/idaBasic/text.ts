// idaBasic/text.ts - IDA Basic's text analytics, the first layer: normalization.
//
// D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING (Brandon, 16 Nov 2026): "I don't want
// my AI to run off other AI. I want it to become the AI. Text analytics is something
// that's been around for 40 years ... these look ups and whatnot don't need an LLM to be
// used. They need the model done right."
//
//   normalize   lowercase, curly quotes, contractions ("can't" -> "can not"), "&" -> and
//   phrases     the domain vocabulary's phrases become one concept token ("linked in" ->
//               §linkedin, "close my account" stays words but "account" -> §account)
//   lemmas      irregular forms ("paid" -> pay, "sent" -> send), then a light stemmer
//   stop words  the words that carry no meaning here (never "not": it matters)
//   spelling    a word the vocabulary does not know is read as the nearest word it does
//               know (edit distance 1, or 2 on long words), only when one word is nearest
//
// PURE: no React, no fetch, no import.meta.

import { editDistance, stem as lightStem } from "../helpAnswer";
import { CONCEPTS, type Concept } from "./vocab";

/** Words that carry no meaning for finding a How To. "not", "no" and "can" stay: trouble lives in them. */
export const STOP = new Set(("a an the and or of to in on for at by with from into about is are was were be been being am do does did done doing " +
  "i me my mine we our us you your it its this that these those there here how what where when which who whom why could should would will shall may might must " +
  "please show tell need want let know im i'm thing things some any all just so then than too very also really able way get got go going " +
  "like trying try tried use using used one ones lot bit thanks thank ok okay hi hello hey ida").split(/\s+/));

/** Irregular word forms and owner words, read as the word the How To uses. */
export const LEMMAS: Readonly<Record<string, string>> = Object.freeze({
  paid: "pay", pays: "pay", paying: "pay", sent: "send", sending: "send", sends: "send", sold: "sell", made: "make", making: "make",
  ran: "run", running: "run", went: "go", gone: "go", built: "build", bought: "buy", people: "person", children: "child",
  took: "take", taken: "take", gave: "give", given: "give", wrote: "write", written: "write", writing: "write",
  shown: "show", showed: "show", shows: "show", showing: "show", posted: "post", posting: "post", posts: "post",
  emails: "email", emailed: "email", emailing: "email", texts: "text", texted: "text", texting: "text",
  logged: "log", logging: "log", stopped: "stop", stopping: "stop", hooked: "hook", unhooked: "unhook",
  canceled: "cancel", cancelled: "cancel", canceling: "cancel", cancelling: "cancel", cancels: "cancel",
  deleted: "delete", deleting: "delete", deletes: "delete", removed: "remove", removing: "remove", removes: "remove",
  connected: "connect", connecting: "connect", connects: "connect", connection: "connect", connections: "connect",
  disconnected: "disconnect", disconnecting: "disconnect", disconnects: "disconnect",
  invited: "invite", inviting: "invite", invites: "invite", invitation: "invite", invitations: "invite",
  exported: "export", exporting: "export", imported: "import", importing: "import", uploaded: "upload", uploading: "upload",
  downloaded: "download", downloading: "download", scheduled: "schedule", scheduling: "schedule",
  published: "publish", publishing: "publish", changed: "change", changing: "change", changes: "change",
  added: "add", adding: "add", adds: "add", created: "create", creating: "create", creates: "create",
  closed: "close", closing: "close", closes: "close", ended: "end", ending: "end",
  worked: "work", working: "work", works: "work", broke: "break", broken: "break", failing: "fail", failed: "fail", fails: "fail", failure: "fail",
  errors: "error", problems: "problem", issues: "issue", invoices: "invoice", invoiced: "invoice", invoicing: "invoice",
  quotes: "quote", quoted: "quote", estimates: "estimate", workers: "worker", employees: "employee", customers: "customer",
  contacts: "contact", accounts: "account", pages: "page", reports: "report", websites: "website", sites: "site",
  campaigns: "campaign", payments: "payment", payouts: "payout", jobs: "job", leads: "lead", reviews: "review",
  bookings: "booking", workflows: "workflow", plans: "plan", subscriptions: "subscription", members: "member",
  teammates: "teammate", vendors: "vendor", contractors: "contractor", banks: "bank", cards: "card", channels: "channel",
  passwords: "password", notifications: "notification", forms: "form", lists: "list", tags: "tag",
});

/** "can't" -> "can not": negation is a word the trouble rules read. */
function expandContractions(t: string): string {
  return t
    .replace(/\bcan'?t\b/g, "can not").replace(/\bcannot\b/g, "can not").replace(/\bwon'?t\b/g, "will not")
    .replace(/\b(is|are|was|were|do|does|did|has|have|had|should|would|could)n'?t\b/g, "$1 not")
    .replace(/\b(i|you|we|they)'(m|re|ve|ll|d)\b/g, "$1").replace(/\b(it|that|what|there|here|who)'s\b/g, "$1 is")
    .replace(/'s\b/g, "");
}

/** Lowercase, quotes, contractions, "&", the punctuation gone (a "1099" and "w-9" survive). */
export function normalize(text: string): string {
  let t = ` ${String(text || "").toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/&/g, " and ")} `;
  t = expandContractions(t);
  t = t.replace(/\bw-?9s?\b/g, " w9 ").replace(/\b1099-?(nec|misc)?s?\b/g, " 1099 ").replace(/\be-?mail/g, "email");
  return t.replace(/[^a-z0-9§\s]/g, " ").replace(/\s+/g, " ").trim();
}

/** One word as the index reads it: its lemma, else the light stem. */
export function lemma(w: string): string {
  if (!w || w.startsWith("§")) return w;
  if (LEMMAS[w]) return LEMMAS[w];
  return lightStem(w);
}

interface PhraseRule { re: RegExp; token: string; first: string }
let PHRASES: PhraseRule[] | null = null;

/** The concept phrases, longest first (so "close my account" wins over "account"). */
function phraseRules(): PhraseRule[] {
  if (PHRASES) return PHRASES;
  const out: Array<{ phrase: string; token: string }> = [];
  for (const c of CONCEPTS as readonly Concept[]) for (const p of c.words) out.push({ phrase: lemmaLine(p), token: `§${c.id}` });
  out.sort((a, b) => b.phrase.length - a.phrase.length);
  PHRASES = out.filter((x) => x.phrase).map(({ phrase, token }) => ({
    re: new RegExp(`(^| )${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?= |$)`, "g"),
    token,
    first: phrase.split(" ")[0],
  }));
  return PHRASES;
}

/** A text normalized, each word as its lemma ("disconnected linked in" -> "disconnect link in"). */
export function lemmaLine(text: string): string {
  return normalize(text).split(" ").map(lemma).join(" ");
}

/** The lemma line with every concept phrase replaced by its token (the words stay readable around them). */
export function withConcepts(line: string): string {
  let t = ` ${line} `;
  // Only the phrases whose first word is in the line are tried (17 Nov 2026: 1,100 phrases against every heading,
  // step and question took 6 s to build the 800 sections). The order, longest phrase first, is unchanged.
  const have = new Set(line.split(" "));
  for (const p of phraseRules()) { if (!have.has(p.first)) continue; t = t.replace(p.re, `$1${p.token} `); }
  return t.replace(/\s+/g, " ").trim();
}

/**
 * Every token of a text: the concepts it names AND its content words' lemmas (stop words out).
 *
 * 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): a concept used to REPLACE its words, so "cold sending domain"
 * was read as §send §website and "cold leads" as §lead: the words that told them apart were gone before the search
 * began. The words now stay beside the concept ("domain" and §website), so a concept widens a match and never
 * narrows one. Measured on the tuned split of the code-written bank: top-1 of the plain search 54.8% -> 62.6%.
 */
export function tokens(text: string, opts: { keepStop?: boolean } = {}): string[] {
  const line = lemmaLine(text);
  const keep = (w: string) => !!w && (opts.keepStop || !STOP.has(w)) && (w.length > 1 || /\d/.test(w));
  const concepts = withConcepts(line).split(" ").filter((w) => w.startsWith("§"));
  return [...concepts, ...line.split(" ").filter(keep)];
}

/** A pair's mark: never a word, never a concept. */
export const PAIR = "~";

/**
 * The pairs of neighboring content words ("~cold_send", "~send_domain", "~business_profile"): two words side by
 * side say more than the two apart ("cold sender" is not "cold leads"; "business profile" is not "my profile").
 * Counted at half a word's weight on both sides (corpus.ts PAIR_WEIGHT, engine.ts retrieve). Top-1 62.6% -> 65.2%.
 */
export function pairs(text: string): string[] {
  return pairsOfLine(lemmaLine(text));
}

/** A text's tokens and pairs in one reading (the How To sections are read once each, 800 of them). */
export function analyze(text: string): { tokens: string[]; pairs: string[] } {
  const line = lemmaLine(text);
  const keep = (w: string) => !!w && !STOP.has(w) && (w.length > 1 || /\d/.test(w));
  const concepts = withConcepts(line).split(" ").filter((w) => w.startsWith("§"));
  return { tokens: [...concepts, ...line.split(" ").filter(keep)], pairs: pairsOfLine(line) };
}

function pairsOfLine(line: string): string[] {
  const w = line.split(" ").filter((x) => x && !STOP.has(x) && (x.length > 1 || /\d/.test(x)));
  const out: string[] = [];
  for (let i = 0; i + 1 < w.length; i++) out.push(`${PAIR}${w[i]}_${w[i + 1]}`);
  return out;
}

/** The concept tokens in a text ("§linkedin", "§disconnect"). */
export function conceptsIn(text: string): string[] {
  return [...new Set(tokens(text).filter((w) => w.startsWith("§")).map((w) => w.slice(1)))];
}

/**
 * The question with misspelled words read as the nearest known word: the vocabulary
 * is the How To corpus's words and the concept phrases' words. A word one letter off
 * two known words stays as it is (never a guess between two).
 */
export function correctSpelling(text: string, known: ReadonlySet<string>): string {
  return normalize(text).split(" ").map((w) => {
    if (!w || w.length < 4 || /\d/.test(w) || known.has(w) || STOP.has(w) || LEMMAS[w] || known.has(lightStem(w))) return w;
    const cap = w.length < 7 ? 1 : 2;
    const nearest = (pool: Iterable<string>) => {
      let best: string | null = null, bestD = cap + 1, tie = false;
      for (const k of pool) {
        if (Math.abs(k.length - w.length) > cap || k.length < 3) continue;
        const d = editDistance(w, k, cap);
        if (d < bestD) { best = k; bestD = d; tie = false; } else if (d === bestD && k !== best) tie = true;
      }
      return best && bestD <= cap && !tie ? best : null;
    };
    // The domain's own words first ("acount" is "account", not "amount"), then every word the How Tos use.
    return nearest(conceptWords()) || nearest(known) || w;
  }).join(" ");
}

let CONCEPT_WORDS: Set<string> | null = null;
/** Every single word the vocabulary's phrases use. */
export function conceptWords(): Set<string> {
  if (CONCEPT_WORDS) return CONCEPT_WORDS;
  const out = new Set<string>();
  for (const c of CONCEPTS as readonly Concept[]) for (const p of c.words) for (const x of normalize(p).split(" ")) if (x.length >= 3 && !STOP.has(x)) out.add(x);
  CONCEPT_WORDS = out;
  return out;
}

/** Every plain word in a text (for the spelling vocabulary). */
export function wordsOf(text: string): string[] {
  return normalize(text).split(" ").filter((w) => w.length >= 3 && !/^\d+$/.test(w));
}
