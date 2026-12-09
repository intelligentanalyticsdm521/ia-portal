// design/email/heldWords.ts - Email Studio opened on a HELD campaign (agent output r5, 9 Dec 2026; Codex r11 edit-clears-hold and
// new-builds r3 needs-you-held-edit): it opened with an empty Divider selected and the held sentence nowhere in view. The studio now
// opens with the block that holds the flagged words selected and scrolled into view, and the words highlighted in the canvas.
// PURE except markWordsIn, which marks the canvas page it is given (never the saved design).
import type { DesignSite, Section } from "../schema";
import { eachWidget } from "../schema";
import { plainOf } from "../../lib/heldEdit";

const fold = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

/** Every string a block carries, tags read as words. */
function stringsOf(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(fold(plainOf(v)));
  else if (Array.isArray(v)) v.forEach((x) => stringsOf(x, out));
  else if (v && typeof v === "object") Object.values(v as Record<string, unknown>).forEach((x) => stringsOf(x, out));
  return out;
}

/** The first block (in document order) whose words hold one of the quoted pieces; null when none does. PURE. */
export function widgetWithWords(sections: Section[], quotes: string[]): string | null {
  const wanted = quotes.map(fold).filter(Boolean);
  if (!wanted.length) return null;
  let found: string | null = null;
  eachWidget(sections, (w) => {
    if (found) return;
    const text = stringsOf(w.content).join(" ");
    if (wanted.some((q) => text.includes(q))) found = w.id;
  });
  return found;
}

/** Does any page of the design hold one of the quoted pieces? PURE. */
export function siteHoldsWords(site: DesignSite, quotes: string[]): boolean {
  return site.pages.some((p) => widgetWithWords(p.sections, quotes) !== null);
}

/** Folded the way fold() does, but every character keeps its place, so an index in the folded text is an index in the node. */
const keep = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/ /g, " ").toLowerCase();

/**
 * Wrap the first occurrence of each quoted piece in the canvas page's text in a <mark>, and return the first mark made (to scroll
 * to). Only the rendered page changes: the design the owner saves is not touched. Browser only.
 */
export function markWordsIn(doc: Document, quotes: string[]): HTMLElement | null {
  let first: HTMLElement | null = null;
  for (const q of quotes.map((x) => x.trim()).filter(Boolean)) {
    const want = keep(q);
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    while (node) {
      const at = keep(node.data).indexOf(want);
      if (at >= 0 && !node.parentElement?.closest("mark[data-held-words]")) {
        const range = doc.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + want.length);
        const mark = doc.createElement("mark");
        mark.setAttribute("data-held-words", "1");
        mark.style.cssText = "background:#fde68a;color:inherit;padding:0 2px;border-radius:2px;outline:2px solid #f59e0b";
        try { range.surroundContents(mark); } catch { break; }
        first = first || mark;
        break;
      }
      node = walker.nextNode() as Text | null;
    }
  }
  return first;
}
