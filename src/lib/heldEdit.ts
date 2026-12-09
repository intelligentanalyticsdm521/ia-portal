// lib/heldEdit.ts - editing just the held sentence of a held draft (agent output r5, 9 Dec 2026; Codex new-builds r3
// needs-you-held-edit: "The words of your post" took a typed paragraph as the whole post, and Email Studio opened on an empty
// Divider with the held sentence nowhere in view). PURE: no React, no browser, so test/agent-output-r5-1209.test.mjs imports it.
import { heldQuotes } from "./draftPreview";

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&rsquo;": "’", "&lsquo;": "‘", "&nbsp;": " " };

/** HTML read as words: tags off, entities read, blanks folded. PURE. */
export function plainOf(html: string | null | undefined): string {
  return String(html || "")
    .replace(/<\/(p|div|h[1-6]|li|tr|br)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39|rsquo|lsquo|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

const fold = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

/** The whole sentence (in the post's own words) that holds a quoted piece, or null when the post does not hold it. PURE. */
export function heldSentenceIn(html: string | null | undefined, quote: string): string | null {
  const text = plainOf(html);
  const at = fold(text).indexOf(fold(quote));
  if (!quote.trim() || at < 0) return null;
  // fold() keeps every character's length, so `at` indexes the same place in `text`.
  for (const m of text.matchAll(/[^.!?]+[.!?]+["'”’)]*\s*|[^.!?]+$/g)) {
    const from = m.index ?? 0;
    if (at >= from && at < from + m[0].length) return m[0].trim() || null;
  }
  return null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Put `replacement` where `sentence` stands in the post's HTML, tolerating tags and entities between and inside the words.
 * Null when the sentence is not found (the caller then points at the full editor). An empty replacement takes the sentence out. PURE.
 */
export function replaceSentenceInHtml(html: string, sentence: string, replacement: string): string | null {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const word = (w: string) => w.split("").map((ch) => {
    if (ch === "'" || ch === "’") return "(?:'|&#39;|&rsquo;|’)";
    if (ch === "&") return "(?:&amp;|&)";
    if (ch === '"') return '(?:"|&quot;)';
    return reEsc(ch);
  }).join("");
  const re = new RegExp(words.map(word).join("(?:\\s|&nbsp;|<[^>]*>)+"), "i");
  const m = re.exec(html);
  if (!m) return null;
  const next = esc(replacement.trim());
  let out = html.slice(0, m.index) + next + html.slice(m.index + m[0].length);
  // A sentence taken out leaves no empty paragraph or doubled space.
  if (!next) out = out.replace(/<(p|li)[^>]*>\s*<\/\1>/gi, "").replace(/ {2,}/g, " ");
  return out;
}

/** The sentences a hold names that the post holds, each with the quoted words (one box each). PURE. */
export function heldSentences(html: string, words: string | null | undefined): Array<{ quote: string; sentence: string }> {
  const out: Array<{ quote: string; sentence: string }> = [];
  for (const q of heldQuotes(words)) {
    const s = heldSentenceIn(html, q);
    if (s && !out.some((o) => o.sentence === s)) out.push({ quote: q, sentence: s });
  }
  return out;
}

/** What a save of a held draft says in place: the hold went, or it still holds and names the words. PURE. */
export function holdResult(r: { held: boolean; words: string | null } | null): { ok: boolean; words: string } | null {
  if (!r) return null;
  if (!r.held) return { ok: true, words: "Hold cleared" };
  return { ok: false, words: `Still held: ${(r.words || "Something in it still trips one of your rules.").trim()}` };
}
