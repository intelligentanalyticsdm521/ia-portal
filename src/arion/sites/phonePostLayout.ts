/**
 * arion/sites/phonePostLayout.ts: the phone's "Use the standard post layout" (Codex phone r7, 9 Dec 2026).
 *
 * The standard post layout is the first of our post starts (design/samples/siteStarts.ts POST_STARTS, "Article": one
 * narrow text section), the same layout New post offers first on a computer. Nothing new is invented: the phone's own
 * typed text goes into that layout's text widget, so the post is complete and can be published without a bigger screen.
 */
import type { DesignSite, Section, WidgetNode } from "../../design/schema";
import { bodyToHtml } from "./newsletterPost";

/** True when the widget holds words (the Article layout's text widget). */
const isText = (w: WidgetNode) => w.type === "text";

/** The sections of a post start with its first text widget holding the typed text (as HTML). PURE; the start is not changed. */
export function sectionsWithText(start: Section[], text: string): Section[] {
  const html = bodyToHtml(text);
  let done = false;
  const copy: Section[] = JSON.parse(JSON.stringify(start));
  for (const s of copy) for (const c of s.columns) for (const w of c.widgets) {
    if (!done && isText(w)) { (w.content as Record<string, unknown>).body = html; done = true; }
  }
  return copy;
}

/** The standard layout's sections from a template's site (its first page). */
export function standardSections(tpl: DesignSite | null | undefined): Section[] {
  return tpl?.pages[0]?.sections ?? [];
}
