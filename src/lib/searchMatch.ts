// Why a Search result is in the list (Codex rest r3, 9 Dec 2026, search-for-grants-help: "unrelated walkthroughs
// alongside Grants without explaining why they match"). Each result shows the words that matched, highlighted, and the
// place they matched; a result that matched only on part of what was typed, or only in a How To's text, goes under
// "Other matches" instead of among the real ones. PURE.

/** The words of a query, lower case. */
export function queryWords(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export interface TextPart { text: string; hit: boolean }

/** `text` cut into pieces, the ones holding a query word marked. Longest words first so "analytics" wins over "an". */
export function highlightParts(text: string, words: string[]): TextPart[] {
  const ws = [...new Set(words.filter((w) => w.length > 0))].sort((a, b) => b.length - a.length);
  if (!text || !ws.length) return text ? [{ text, hit: false }] : [];
  const lower = text.toLowerCase();
  const marks: boolean[] = new Array(text.length).fill(false);
  for (const w of ws) {
    let from = 0;
    for (;;) {
      const at = lower.indexOf(w, from);
      if (at < 0) break;
      for (let i = at; i < at + w.length; i += 1) marks[i] = true;
      from = at + w.length;
    }
  }
  const parts: TextPart[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const last = parts[parts.length - 1];
    if (last && last.hit === marks[i]) last.text += text[i];
    else parts.push({ text: text[i], hit: marks[i] });
  }
  return parts;
}

/** A short piece of `text` around the first word that matches (so a long description shows the words, not its start). */
export function snippetAround(text: string, words: string[], width = 70): string {
  const lower = text.toLowerCase();
  const at = words.map((w) => lower.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (at === undefined || text.length <= width) return text;
  const start = Math.max(0, at - Math.floor(width / 3));
  const end = Math.min(text.length, start + width);
  return `${start > 0 ? "..." : ""}${text.slice(start, end).trim()}${end < text.length ? "..." : ""}`;
}

export interface MatchWhy {
  /** "name", "description", "menu", "one word of what you typed"... */
  where: string;
  /** The text the words matched in (cut short). */
  text: string;
  /** Only part of what was typed: listed under "Partial matches (only ...)", apart from "Matches all your words". */
  weak: boolean;
  /** The typed words this result holds, when it holds only some of them. */
  only?: string[];
}

/** Why a page is in the list. `row.keywords` is "name section description", lower case. */
export function pageMatch(row: { label: string; description: string; product: string; keywords: string }, query: string): MatchWhy | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const words = queryWords(query);
  const label = row.label.toLowerCase();
  const desc = row.description.toLowerCase();
  if (label.includes(q)) return { where: "name", text: row.label, weak: false };
  if (desc.includes(q)) return { where: "description", text: snippetAround(row.description, words), weak: false };
  if (row.keywords.includes(q)) return { where: "product", text: row.product, weak: false };
  const esc = (w: string) => w.split("").map((c) => (/[a-z0-9]/.test(c) ? c : `\\${c}`)).join("");
  const whole = (w: string) => new RegExp(`(^|[^a-z0-9])${esc(w)}([^a-z0-9]|$)`).test(row.keywords);
  if (words.length > 1 && words.every(whole)) {
    return words.every((w) => label.includes(w)) ? { where: "name", text: row.label, weak: false } : { where: "name and description", text: snippetAround(row.description, words), weak: false };
  }
  // Only one of several words, found in the name: shown, but as an other match.
  const inName = words.filter((w) => w.length >= 4 && label.includes(w));
  if (inName.length) return { where: `name, only "${inName.join(" ")}" of what you typed`, text: row.label, weak: true, only: inName };
  return null;
}
