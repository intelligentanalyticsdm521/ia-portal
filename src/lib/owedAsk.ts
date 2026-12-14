// lib/owedAsk.ts - is a question about money owed TO the business, and how does the owner want the list?
//
// D-ASK-IDA-OWED-ANSWERS-HOWTO (14 Dec 2026, UAT, Prairie Edge, IDA Ultra): "Which customers owe me the most money and
// what should I do about it this week?" got the Who to chase How To, "Who owes me money?" got the generic today list
// ("11 invoices are past due ($2,385)") with no names, because IDA Basic's TODAY words were read before the owed reader.
// Brandon's design: every phrasing of who owes / most owed / late or unpaid invoices / who to chase is a data question.
// IDA Basic answers it from the business's own Who to chase list (named customers, amounts, the part past due) with the
// next step; IDA Advanced and Ultra send it to IDA's do path (LUMEN), whose reader is the same rule
// (LUMEN src/services/argus/doer/understand.js owedAsk, origin/release 44727ff1). This is that rule, kept word for word
// where it can be, so both levels agree on what is an owed question.
//
// A how-do-I or where-is question stays the How To's ("how do I see who owes me" is the page); work on it ("send reminders
// to everyone who owes me", "chase my late invoices") is work, never a look-up; money the business owes (bills, vendors,
// taxes) is never this.
//
// PURE: no React, no fetch.

export interface OwedView {
  /** "amount": biggest first; "days": the longest late first; null: as Who to chase ranks them (most owed first). */
  sort: "amount" | "days" | null;
  /** "top 3", "my biggest unpaid customer": how many to show; null = the usual three. */
  limit: number | null;
  /** The owner asked what to do (or who to chase): the answer ends with the action. */
  action: boolean;
  /** Only the late ones were asked for ("who is behind", "who should I chase", "what's overdue"). */
  pastDueOnly: boolean;
  /** One row per invoice ("show me my unpaid invoices") or per customer (everything else). */
  kind: "invoice" | "customer";
  /** "How much does Avery Rasmussen owe me?": that customer. null = everyone. */
  name: string | null;
}

const sentencesOf = (t: string) => String(t || "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const wordsOf = (t: string) => String(t || "").trim().split(/\s+/).filter(Boolean);

const CONTENT = /\b(blog|posts?|social|newsletters?|articles?|reels?|carousels?|stories|co-?authored|brandon'?s take|take series|the take|drafts?|captions?|how-?\s?(to|two) videos?|content|infographics?|slides?|campaigns?|business plan|strategy|strategies)\b/i;
const NOT_A_NAME = /^(january|february|march|april|may|june|july|august|september|october|november|december|invoices?|jobs?|leads?|the|my|our|this|next|last|overdue|everything|all|it|that|insights|settings|help|ida)\b/i;

const OWED_TOPIC = new RegExp([
  String.raw`\bowes?\s+(me|us)\b`, String.raw`\bowed\s+(to\s+)?(me|us)\b`, String.raw`\bowing\s+(me|us)\b`,
  String.raw`\b(am i|are we|i'm|we're|i am|we are)\s+(still\s+)?owed\b`, String.raw`\bwhat('s| is)\s+(still\s+)?owed\b`,
  String.raw`\bwho\s+(still\s+)?owes\b`, String.raw`\b(money|cash|balances?|amounts?)\s+((is|are)\s+)?(still\s+)?(owed|owing|outstanding|due to (me|us))\b`,
  String.raw`\bmost\s+(money\s+)?owed\b`, String.raw`\bowed\s+money\b`,
  String.raw`\b(hasn't|haven't|hasnt|havent|has not|have not|didn't|didnt|did not)\s+(yet\s+)?paid\b`, String.raw`\bnot\s+paid\s+(me|us|yet)\b`,
  String.raw`\b(accounts? receivable|receivables?|a\/r)\b`,
  String.raw`\b(unpaid|outstanding|overdue|past[- ]due|late|open)\s+(invoices?|payments?|balances?|accounts?|amounts?|money)\b`,
  String.raw`\binvoices?\b[^.?!]{0,25}\b(outstanding|overdue|unpaid|past[- ]due|late|still open|not (been )?paid)\b`,
  String.raw`\b(late|slow|bad|worst)\s+(payers?|paying (customers|clients))\b`, String.raw`\blate\s+(paying|to pay)\b`,
  String.raw`\b(behind|late)\s+(on|with)\s+(their\s+|the\s+|my\s+|our\s+)?(payments?|invoices?|paying)\b`,
  String.raw`\b(in arrears|arrears|delinquent|debtors?|deadbeats?)\b`,
  String.raw`\b(customers?|clients?|who|accounts?)\b[^.?!]{0,20}\b(overdue|past[- ]due)\b`,
  // The Portal's own short asks (IDA Basic's old TODAY words, 17 Nov 2026): "what's overdue", "what's late" are the late invoices.
  String.raw`^\s*(?:(?:so|ok|okay|and|hey|hi|ida)[,\s]+)*what('?s| is| are) (overdue|late|past[- ]due)\s*(today|now|right now|this week)?[?.! ]*$`,
].join("|"), "i");
const CHASE_Q = /\b(who|whom|which|what)\b[^.?!]{0,40}\b(chase|chasing|go after|follow up (on|with)|collect (on|from)|nudge|remind)\b|\bwho to (chase|remind|nudge|collect from)\b|\bwhat to chase\b|\b(chase|collections?) list\b|\bneeds? chasing\b/i;
const ACTION_Q = /\bwhat (should|do|can|could|would|must) (i|we) (do|try)\b|\bwhat (should|can|could) be done\b|\bwhat to do\b|\bhow (should|do|can|could|would) (i|we) (handle|deal with|approach|tackle|collect|get (paid|them to pay|it back|the money))\b|\b(next steps?|best move|game plan|action plan)\b|\bwhat do you (suggest|recommend|advise)\b|\bany (advice|suggestions?|ideas|tips)\b|\bwhat('s| is) (your|the) (advice|recommendation|suggestion)\b/i;
const PAYABLE = /\b(i|we)\s+(still\s+)?owe\b|\bdo (i|we) owe\b|\b(vendors?|suppliers?|irs|tax(es)?|payables?|a\/p|accounts payable|credit cards?|loans?|payroll|crew|workers?|employees?|staff)\b|\b(my|our|the) bills\b|\bbills? (i|we) (have to |need to )?pay\b/i;
// Another subject in the same message (or a page, a report, a word's meaning): not a look-up of the list.
const OWED_OTHER = /\b(posts?|blogs?|campaigns?|newsletters?|social|leads?|timesheets?|hours|expenses?|spending|forecast|reviews?|website|quotes?|estimates?|reports?|pledges?|subscriptions?|mean|means|meaning|button|filter|tab|column|card|setting|settings)\b/i;
const OWED_DO_FIRST = /^\s*(?:(?:please|ok|okay|ida|now|then|so|go ahead and|can you|could you|would you|will you|i want you to|i need you to)[,\s]+)*(ask|send|remind|email|e-mail|text|sms|chase|collect|charge|void|refund|write|draft|call|phone|follow up|nudge|bill|invoice|create|make|add|delete|cancel|mark|post|schedule|move|show only|filter|sort)\b/i;
const OWED_DO_LATER = /(?:\band\b|\bthen\b|,)\s*(?:please\s+)?(?:can you\s+|could you\s+|go ahead and\s+)?(send|remind|email|e-mail|text|chase|charge|call|nudge|bill)\b/i;
const QUESTIONISH = /\?\s*$|^\s*(?:(?:so|ok|okay|and|hey|hi|ida)[,\s]+)*(who|whom|which|what|how (much|many)|show|list|tell me|give me|any|is|are|am|do|does|did|can you (show|tell|list|give)|could you (show|tell|list|give)|i (want|need|'d like|would like) to (know|see)|pull up|get me)\b/i;
const HOW_TO_START = /^\s*(how (do|can|should) i|how to|where (is|do i|can i|are|would i|should i)|show me how|teach me|walk me through)\b/i;

const NUMBER_WORDS: Readonly<Record<string, number>> = Object.freeze({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 });

/** How the owner wants the list (LUMEN understand.js viewOf, the parts an owed list uses). PURE. */
function viewOf(text: string): { sort: OwedView["sort"]; limit: number | null } {
  const t = String(text || "").toLowerCase();
  const n = (/\btop\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/.exec(t)
    || /\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\s+(biggest|largest|oldest|highest|most)\b/.exec(t)
    || /\b(biggest|largest|oldest|highest)\s+(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\b/.exec(t));
  const raw = n ? (NUMBER_WORDS[n[1]] ?? NUMBER_WORDS[n[2]] ?? Number(/^\d/.test(n[1]) ? n[1] : n[2])) : null;
  const oldest = /\b(oldest|longest|most (days )?(late|overdue)|how old)\b/.test(t);
  const biggest = /\b(biggest|largest|highest|most|top|big ones)\b/.test(t);
  const sort = oldest ? "days" : biggest ? "amount" : null;
  const single = !raw && !!sort && !/\bfirst\b/.test(t) && /\b(biggest|largest|oldest|highest)\s+(unpaid |open |overdue |late |outstanding )?(invoice|one|customer|client|debtor|payer)\b(?!s)/.test(t);
  return { sort, limit: raw && Number.isFinite(raw) && raw > 0 ? raw : single ? 1 : null };
}

/**
 * A question about money owed TO the business: how the owner wants the list; null otherwise. PURE.
 * "Which customers owe me the most money and what should I do about it this week?" -> { sort: "amount", action: true, ... }.
 */
export function owedAskOf(text: string): OwedView | null {
  const t = String(text || "").replace(/[‘’]/g, "'").trim();
  if (!t || t.length > 200) return null;
  const sentences = sentencesOf(t);
  // Two sentences only when the second asks what to do ("Who owes me? What should I do?").
  if (sentences.length > 2 || (sentences.length === 2 && !ACTION_Q.test(sentences[1]) && !CHASE_Q.test(sentences[1]))) return null;
  if (OWED_DO_FIRST.test(t) || OWED_DO_LATER.test(t) || PAYABLE.test(t) || OWED_OTHER.test(t) || CONTENT.test(t)) return null;
  if (HOW_TO_START.test(t)) return null;
  const chase = CHASE_Q.test(t);
  if (!chase && !OWED_TOPIC.test(t)) return null;
  if (!QUESTIONISH.test(t) && wordsOf(t).length > 6) return null;
  const named = /\b(?:[Dd]oes|[Dd]id|[Dd]o|[Ii]s|[Aa]re|[Hh]as|[Hh]ave)\s+((?:[A-Z][\w'.&-]*)(?:\s+[A-Z][\w'.&-]*){0,3})\s+(?:still\s+)?(?:owe|owes|behind|late|overdue|past due|paid)\b/.exec(t);
  const name = named && !NOT_A_NAME.test(named[1]) && !/^(I|We|They|He|She|It|You|Anyone|Anybody|Everyone|Somebody|Someone|Nobody)$/.test(named[1]) ? named[1] : null;
  const view = viewOf(t);
  const action = chase || ACTION_Q.test(t);
  const late = chase || /\b(overdue|past[- ]due|late|behind|arrears|delinquent|slow|bad|worst)\b/i.test(t);
  const invoices = /\binvoices?\b/i.test(t) && !/\b(who|whom|customers?|clients?|people|payers?|debtors?|accounts?)\b/i.test(t);
  return { ...view, action, pastDueOnly: late, kind: invoices ? "invoice" : "customer", name };
}
