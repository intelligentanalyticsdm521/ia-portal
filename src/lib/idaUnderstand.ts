// idaUnderstand.ts - the Portal's copy of LUMEN services/argus/doer/understand.js work() (D-IDA-ROUTERS-BEFORE-MODEL, 20 Nov 2026).
// Brandon: "what I need is for IDA to understand what the fuck I'm asking for and then determine which model is the right
// model". A WORK / CONVERSATION message (content, several asks, "where would you like to start", a reply about the rows
// on screen) goes to IDA's server, never to IDA Basic's canned How To. test/ida-understand-parity.test.mjs keeps the two equal.
// PURE.
const sentencesOf = (t: string) => String(t || "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
const wordsOf = (t: string) => String(t || "").trim().split(/\s+/).filter(Boolean);

const CONTENT = /\b(blog|posts?|social|newsletters?|articles?|reels?|carousels?|stories|co-?authored|brandon'?s take|take series|the take|drafts?|captions?|how-?\s?(to|two) videos?|content|infographics?|slides?|campaigns?|business plan|strategy|strategies)\b/i;
const WORK_VERB = /\b(work through|go through|start|write|rewrite|plan|do|make|create|build|review|approve|change|edit|fix|shorten|shorter|longer|move|drop|remove|skip|show me|let'?s|we need|i need|can we|could we|help me|draft|post|schedule|publish|finish|redo|tweak|add|cut)\b/i;
const CONVERSATION = /\bwhere (would|should|do) (you|we|i) (like to )?start\b|\bwhat('?s| is| should be) (next|first)\b|\bwhat do you (think|suggest|recommend)\b|\blet'?s (go|start|begin|work|do)\b/i;
// A reply about the rows on screen: an action word with a row named by number, order or group.
const ROW_REPLY = /\b(approve|ok|okay|yes to|go with|drop|remove|skip|delete|move|push|change|rewrite|redo|make|shorten|tighten|show|open|keep)\b.*\b(\d{1,2}|one|two|three|four|five|first|second|third|fourth|fifth|last|all|them|those|these|it|that|the social|the blog|the reel|the carousel|the take|dec(ember)? \d{1,2}|nov(ember)? \d{1,2})\b/i;
// In a chat already working on content, a short edit or yes about what is on screen ("make the intro warmer", "yes, publish it").
const EDIT_REPLY = /\b(make|change|rewrite|redo|tweak|shorten|shorter|longer|warmer|friendlier|punchier|casual|formal|add|remove|cut|drop|swap|replace|fix|move|approve|publish|schedule|yes|looks good|go ahead)\b/i;
// "Show me December", "let's look at January": a month of content (only read so when the business has ARION's state).
const MONTH_LOOK = /\b(show|open|pull up|see|look at|review|go over|walk me through)\b.{0,30}\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const HOW_TO = /^\s*(how (do|can|would) i|where (is|do i|can i find)|what does .{1,40} mean)\b/i;

/** Several asks in one message (never routed by one keyword). PURE. */
export function multiPart(text: string): boolean {
  const t = String(text || "").trim();
  const words = wordsOf(t).length;
  return words >= 40 || (sentencesOf(t).length >= 2 && words >= 20);
}

/** WORK / CONVERSATION (see the head). PURE. */
export function isWorkMessage(text: string, { inContent = false }: { inContent?: boolean } = {}): boolean {
  const t = String(text || "").trim();
  if (!t) return false;
  const words = wordsOf(t).length;
  if (CONVERSATION.test(t)) return true;
  // Several asks in one message are never routed by one keyword (his 20 Nov message: 6 sentences, 90 words).
  if (multiPart(t)) return true;
  if (HOW_TO.test(t) && words <= 14) return false;
  if (CONTENT.test(t) && WORK_VERB.test(t)) return true;
  if (inContent && (ROW_REPLY.test(t) || EDIT_REPLY.test(t))) return true;
  if (MONTH_LOOK.test(t) && !/\b(invoices?|sales|revenue|bills?|expenses?|forecast)\b/i.test(t)) return true;
  return false;
}
