/**
 * design/coverage.ts — which Elementor widgets our live sites actually use,
 * and which of them the Design Builder's Website mode covers.
 *
 * Counts are the read-only sweep of the five sites' stored _elementor_data
 * (RESEARCH_ELEMENTOR_USAGE_FIVE_SITES_2026-10-09.txt) plus the IA home page
 * as served on 21 Oct 2026 (data-widget_type on the live HTML: heading 6,
 * text-editor 5, button 9, html 7, image 2, nav-menu 2, theme-site-logo 2,
 * icon-list 1, spacer 1, form 1).
 */
import { elementorMap } from "./widgets";

export const LIVE_USAGE: Readonly<Record<string, number>> = {
  heading: 631, "text-editor": 460, button: 197, image: 153, html: 143, spacer: 90, "icon-box": 52, "nav-menu": 46,
  form: 49, icon: 35, "post-info": 39, posts: 25, ia_posts: 29, "theme-post-title": 29, "theme-post-content": 30,
  "theme-post-featured-image": 27, "social-icons": 15, "icon-list": 11, "theme-post-custom-field": 10, template: 10,
  "mega-menu": 7, "theme-site-logo": 7, shortcode: 6, accordion: 5, "flip-box": 3, slides: 2, popup: 2,
  "animated-headline": 2, global: 1, "nested-accordion": 1, "menu-anchor": 1, "nested-carousel": 1, "author-box": 1,
  "post-comments": 1, "loop-grid": 1, "post-title": 1, "post-excerpt": 1, "taxonomy-filter": 1,
  "hostinger-reach": 1, "hostinger-contact-form": 1,
};

/** Kinds that are not page widgets we draw, with what replaces them. */
export const HANDLED_ELSEWHERE: Readonly<Record<string, string>> = {
  template: "a saved section from the Library, inlined at publish (phase 2 of sites: Library)",
  global: "a saved widget from the Library, inlined at publish",
  popup: "Pages → Popups & bars (phase 5)",
  "post-comments": "not offered on static sites (comments off); a WordPress target follows Settings > ARION > Publishing > Allow comments (off unless the business turns it on, 11 Nov 2026)",
  "author-box": "post template (posts on the platform, phase 5)",
  "theme-post-custom-field": "post template field (posts on the platform, phase 5)",
  "post-title": "post card template (posts on the platform, phase 5)",
  "hostinger-reach": "Hostinger's own newsletter form: replaced by our Form (purpose newsletter)",
};

export interface CoverageRow {
  slug: string;
  uses: number;
  ours: string | null;
  note: string;
}

export function coverage(): { covered: CoverageRow[]; later: CoverageRow[] } {
  const map = elementorMap();
  const rows = Object.entries(LIVE_USAGE).map(([slug, uses]) => ({
    slug, uses, ours: map[slug] ?? null, note: map[slug] ? "" : HANDLED_ELSEWHERE[slug] ?? "not built yet",
  }));
  rows.sort((a, b) => b.uses - a.uses || a.slug.localeCompare(b.slug));
  return { covered: rows.filter((r) => r.ours), later: rows.filter((r) => !r.ours) };
}
