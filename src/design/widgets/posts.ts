/**
 * design/widgets/posts.ts — the Website Studio Posts widget: the 13 IA Posts
 * looks with every control of the old IA Posts widget (approved mockups
 * MOCKUP_POSTS_LANDING_FLOW 11 Nov 2026 and MOCKUP_BLOG_PAGE_GUIDED 12 Nov
 * 2026; Brandon: "as long as those [widget options: hero, subscriber stats,
 * estimated read time, ...] are still available under the new design flow").
 *
 * GATE D (knowledge-base WORK_PROCESS section 9): the old widget's panel is
 * the plugin's ia_posts (14 panels, 207 controls), read from its code into
 * test/fixtures/ia-posts-plugin-panel.json; test/posts-widget-parity.test.mjs
 * fails while any of them is missing here. Every option below keeps the
 * plugin's own key, so the list and this file are compared key for key
 * (the plugin's "_tablet" / "_mobile" twins are this engine's `responsive`).
 * The table Brandon reads: knowledge-base/projects/PARITY_IA_POSTS_WIDGET_2026-11-12.md.
 *
 * TWO DRAWINGS, AND OLDER PAGES KEEP THEIR BYTES. A Posts widget saved before
 * this has no `post_skin`: it draws exactly the card grid it always drew (the
 * site's own cards, Columns and How many), and its panel shows only those.
 * Picking a look (Skin) turns on the IA Posts drawing with all 14 panels. A
 * new widget starts on Signal, the plugin's default. The new CSS and scripts
 * are written only on a page whose Posts widget uses them (extraCss/extraJs).
 *
 * The page's order is the plugin's: Hero, Stats strip, then the look's own
 * part (featured post, filter bar, the posts, page numbers), then Subscribe
 * bar and Footer call to action.
 *
 * SAMPLES: with no posts yet, the Studio's preview draws Sample cards (each
 * marked Sample) so the look can be seen; a published page never carries
 * them (ctx.preview), and publish fills the widget from the real posts
 * (arion/sites/postPages.ts).
 */
import { esc, safeHref } from "../html";
import { FORM_JS } from "./formScript";
import { asImage, pictureHtml } from "../images";
import { cssColor } from "../tokens";
import { FONT_CHOICES } from "../fonts";
import { SKIN_PALETTES, SKIN_LABELS, type Palette } from "../themes";
import { linkAttrs, linkOf } from "./basic";
import { list, opt, optAt, slot, str, type OptionSpec, type RenderCtx, type WidgetDef } from "./types";
import type { SlotValue, WidgetNode } from "../schema";

/* ══════════════════════════════════════════════════════════════════════════
   THE PLUGIN'S OWN LISTS
   ══════════════════════════════════════════════════════════════════════════ */

import { POSTS_SKINS, SKINS_WITHOUT_FEATURED, cardsFrom, featuredOf, filterTabs, hashN, queryPosts, samplePosts, scopeOf, servicesOf, slugish, type PostCard, type PostsSkin } from "../postsQuery";
export { POSTS_SKINS, SKINS_WITHOUT_FEATURED, featuredOf, filterTabs, queryPosts, samplePosts, planBlogPages, type PostCard, type PostsSkin } from "../postsQuery";

/** What each look is, in a few words (the plugin's own descriptions). */
export const SKIN_KINDS: Readonly<Record<PostsSkin, string>> = {
  signal: "card grid", spotlight: "alternating rows", dispatch: "vertical list", stream: "timeline",
  sidebar: "feed with a side column", showcase: "portfolio grid", atlas: "horizontal list", horizon: "dark portfolio",
  archive: "newsletter list", edition: "newsletter grid", editorial: "newspaper", magazine: "large lead story", broadsheet: "newspaper",
};

/**
 * The extras a look turns on (the plugin's skin_defaults): its filter style,
 * and which of hero, subscribe bar, stats strip and footer call to action it
 * shows. Horizon is dark and Magazine is Bold by default.
 */
export const SKIN_EXTRAS: Readonly<Record<PostsSkin, { theme: "light" | "dark"; preset: "simple" | "classic" | "bold"; filter: "underline" | "pills"; hero: boolean; subscribe: boolean; stats: boolean; footer_cta: boolean }>> = {
  signal: { theme: "light", preset: "classic", filter: "underline", hero: true, subscribe: false, stats: false, footer_cta: false },
  spotlight: { theme: "light", preset: "classic", filter: "underline", hero: true, subscribe: false, stats: false, footer_cta: false },
  dispatch: { theme: "light", preset: "classic", filter: "pills", hero: false, subscribe: false, stats: false, footer_cta: false },
  stream: { theme: "light", preset: "classic", filter: "underline", hero: false, subscribe: false, stats: false, footer_cta: false },
  sidebar: { theme: "light", preset: "classic", filter: "underline", hero: true, subscribe: false, stats: false, footer_cta: false },
  showcase: { theme: "light", preset: "classic", filter: "pills", hero: true, subscribe: false, stats: false, footer_cta: false },
  atlas: { theme: "light", preset: "classic", filter: "pills", hero: true, subscribe: false, stats: false, footer_cta: false },
  horizon: { theme: "dark", preset: "classic", filter: "pills", hero: false, subscribe: false, stats: true, footer_cta: false },
  archive: { theme: "light", preset: "classic", filter: "underline", hero: false, subscribe: true, stats: false, footer_cta: false },
  edition: { theme: "light", preset: "classic", filter: "underline", hero: false, subscribe: true, stats: false, footer_cta: false },
  editorial: { theme: "light", preset: "classic", filter: "underline", hero: false, subscribe: true, stats: false, footer_cta: true },
  magazine: { theme: "light", preset: "bold", filter: "pills", hero: true, subscribe: false, stats: false, footer_cta: false },
  broadsheet: { theme: "light", preset: "classic", filter: "underline", hero: false, subscribe: true, stats: false, footer_cta: true },
};


/**
 * Gate D rows marked LATER (PARITY_IA_POSTS_WIDGET_2026-11-12.md): on the
 * panel, saved and published with the page, but what they drive is not on the
 * platform yet. Every other control of the old widget is ported and works.
 */
export const POSTS_LATER: Readonly<Record<string, string>> = {
  subscribe_notify_email: "Kept and shown; the website form route (arion-api /public/forms) does not send a second notice email yet.",
};

/** The 14 panels, in the plugin's order (the old widget's sections). */
export const POSTS_PANELS = ["Layout", "Query", "Filter bar", "Colors", "Post fields", "Portfolio fields", "Featured post", "Hero (heading band)", "Subscribe bar", "Stats strip", "Footer call to action", "Pagination", "Card", "Typography"] as const;

const STAT_SOURCES: [string, string][] = [
  ["custom", "A number I type"], ["post_count", "How many posts"], ["post_count_month", "Posts this month"], ["view_count", "Total views"],
  ["subscriber_count", "Subscribers"], ["comment_count", "Comments"], ["category_count", "How many categories"], ["days_publishing", "Days publishing"],
];
const CTA_TYPES: [string, string][] = [["page", "A page"], ["call", "Call"], ["email", "Email"], ["book", "Book"], ["consult", "Free consult"], ["custom", "Any address"]];
const CTA_STYLES: [string, string][] = [["filled", "Filled"], ["outline", "Outline"], ["text", "Words only"]];
const WEIGHTS: [string, string][] = [["", "Default"], ["100", "100 Thin"], ["200", "200"], ["300", "300 Light"], ["400", "400 Normal"], ["500", "500 Medium"], ["600", "600 Semi-bold"], ["700", "700 Bold"], ["800", "800"], ["900", "900 Black"], ["normal", "Normal"], ["bold", "Bold"]];
const TRANSFORMS: [string, string][] = [["", "Default"], ["uppercase", "UPPERCASE"], ["lowercase", "lowercase"], ["capitalize", "Capitalize"], ["none", "None"]];
const STYLES: [string, string][] = [["", "Default"], ["normal", "Normal"], ["italic", "Italic"], ["oblique", "Oblique"]];
const DECORATIONS: [string, string][] = [["", "Default"], ["underline", "Underline"], ["overline", "Overline"], ["line-through", "Line through"], ["none", "None"]];
const FONTS: [string, string][] = [["", "Theme font"], ...FONT_CHOICES.map((f) => [f.value, f.label] as [string, string])];

const ch = (rows: [string, string][]) => rows.map(([value, label]) => ({ value, label }));

/* ══════════════════════════════════════════════════════════════════════════
   THE PANEL: every control of the old widget, under its own key
   ══════════════════════════════════════════════════════════════════════════ */

type Get = (key: string) => string | number | boolean;
const on = (v: unknown) => v === true || v === "yes" || v === "true";
/** Every control but Skin, Columns and Posts per page shows only once a look is picked (an older widget's panel stays as it was). */
const looked = (g: Get) => !!g("post_skin");
const when = (...tests: ((g: Get) => boolean)[]) => (g: Get) => looked(g) && tests.every((t) => t(g));
const isOn = (k: string) => (g: Get) => on(g(k));
const is = (k: string, v: string) => (g: Get) => String(g(k)) === v;
const isNot = (k: string, v: string) => (g: Get) => String(g(k)) !== v;

function stats(): Record<string, OptionSpec> {
  const out: Record<string, OptionSpec> = {};
  for (let i = 1; i <= 8; i++) {
    const shown = when(isOn("show_stats"), (g) => i <= Number(g("stats_count") || 4));
    out[`stat_${i}_source`] = { label: "Number from", type: "select", choices: ch(STAT_SOURCES), default: "custom", section: "Stats strip", heading: `Stat ${i}`, showIf: shown };
    out[`stat_${i}_value`] = { label: "The number", type: "text", default: "", section: "Stats strip", showIf: (g) => shown(g) && String(g(`stat_${i}_source`)) === "custom" };
    out[`stat_${i}_label`] = { label: "Label", type: "text", default: "", section: "Stats strip", showIf: shown };
    out[`stat_${i}_prefix`] = { label: "Before the number", type: "text", default: "", section: "Stats strip", showIf: shown };
    out[`stat_${i}_suffix`] = { label: "After the number", type: "text", default: "", section: "Stats strip", showIf: shown };
    out[`stat_${i}_label_pos`] = { label: "Label sits", type: "select", choices: ch([["above", "Above"], ["below", "Below"], ["left", "Left"], ["right", "Right"]]), default: "below", section: "Stats strip", showIf: shown };
  }
  return out;
}

function typography(part: "title" | "excerpt" | "meta", name: string, size: number): Record<string, OptionSpec> {
  const k = `${part}_typography`;
  const shown = when(isOn(`${k}_typography`));
  return {
    [`${k}_typography`]: { label: `${name}: my own type`, type: "bool", default: false, section: "Typography", heading: name, showIf: when() },
    [`${k}_font_family`]: { label: "Font", type: "select", choices: ch(FONTS), default: "", section: "Typography", showIf: shown },
    [`${k}_font_size`]: { label: "Size (px)", type: "number", default: size, min: 8, max: 120, section: "Typography", responsive: true, showIf: shown },
    [`${k}_font_weight`]: { label: "Weight", type: "select", choices: ch(WEIGHTS), default: "", section: "Typography", showIf: shown },
    [`${k}_text_transform`]: { label: "Capitals", type: "select", choices: ch(TRANSFORMS), default: "", section: "Typography", showIf: shown },
    [`${k}_font_style`]: { label: "Style", type: "select", choices: ch(STYLES), default: "", section: "Typography", showIf: shown },
    [`${k}_text_decoration`]: { label: "Line", type: "select", choices: ch(DECORATIONS), default: "", section: "Typography", showIf: shown },
    [`${k}_line_height`]: { label: "Line height (px, 0 = default)", type: "number", default: 0, min: 0, max: 200, section: "Typography", responsive: true, showIf: shown },
    [`${k}_letter_spacing`]: { label: "Letter spacing (px)", type: "number", default: 0, min: -5, max: 20, section: "Typography", responsive: true, showIf: shown },
    [`${k}_word_spacing`]: { label: "Word spacing (px)", type: "number", default: 0, min: -10, max: 50, section: "Typography", responsive: true, showIf: shown },
  };
}

export const POSTS_OPTIONS: Record<string, OptionSpec> = {
  /* Layout */
  post_skin: {
    label: "Look (skin)", type: "select", section: "Layout", default: "", initial: "signal",
    choices: [{ value: "", label: "Your site's cards (as before)" }, ...POSTS_SKINS.map((s) => ({ value: s, label: `${SKIN_LABELS[s]} (${SKIN_KINDS[s]})` }))],
    help: "Each look in light or dark, Simple, Classic or Bold.",
  },
  image_mode: { label: "Card header", type: "select", choices: ch([["color_block", "Color block"], ["featured_image", "The post's own picture"], ["none", "No header"]]), default: "color_block", section: "Layout", showIf: when() },
  post_theme: { label: "Light or dark", type: "select", choices: ch([["light", "Light"], ["dark", "Dark"]]), default: "light", section: "Layout", showIf: when() },
  post_preset: { label: "Style", type: "select", choices: ch([["simple", "Simple"], ["classic", "Classic"], ["bold", "Bold"]]), default: "classic", section: "Layout", showIf: when() },
  columns: { label: "Columns", type: "select", choices: ch([["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]]), default: 3, section: "Layout" },
  card_gap: { label: "Space between cards (px)", type: "number", default: 24, min: 0, max: 120, section: "Layout", responsive: true, showIf: when() },
  posts_per_page: { label: "Posts per page", type: "number", default: 9, min: 1, max: 48, section: "Layout" },
  /* Query */
  post_type: { label: "What it lists", type: "select", choices: ch([["any", "Everything"], ["post", "Blog posts"], ["portfolio", "Portfolio items"], ["newsletter", "Newsletter issues"], ["magazine", "Magazine stories"], ["editorial", "Editorial stories"]]), default: "any", section: "Query", showIf: when() },
  category_ids: { label: "Only these categories (names, separated by commas; empty = all)", type: "text", default: "", section: "Query", showIf: when() },
  /* The Query picker (design/ui/PostsQueryPicker.tsx draws these three; approved mockup 17 Nov 2026). */
  query_include: { label: "Include", type: "text", default: "", section: "Query", showIf: when(), help: "Categories and tags, as category:<address> or tag:<address>, separated by commas. Empty means every post on the landing page." },
  query_exclude: { label: "Leave out", type: "text", default: "", section: "Query", showIf: when() },
  query_match: { label: "A post shows when it has", type: "select", choices: ch([["any", "Any of the included pieces"], ["all", "All of the included pieces"]]), default: "any", section: "Query", showIf: when() },
  query_offset: { label: "Skip the first (posts)", type: "number", default: 0, min: 0, max: 500, section: "Query", showIf: when(), help: "Leaves out this many posts from the start of the list, after it is put in order." },
  nothing_found_text: { label: "Words when there are no posts", type: "text", default: "", section: "Query", showIf: when(), help: "Shown on your website when the list is empty. Empty = No posts yet." },
  orderby: { label: "Order by", type: "select", choices: ch([["date", "Date"], ["modified", "Last changed"], ["title", "Title"], ["comment_count", "Most comments"], ["rand", "Mixed up"]]), default: "date", section: "Query", showIf: when() },
  order: { label: "Order", type: "select", choices: ch([["DESC", "Newest first"], ["ASC", "Oldest first"]]), default: "DESC", section: "Query", showIf: when() },
  /* Filter bar */
  filter_bar: { label: "Show the filter bar", type: "bool", default: true, section: "Filter bar", showIf: when(), help: "Category tabs over the posts. On your website each tab opens every post in its topic, page by page, and every page of the list keeps the bar. It shows only when two or more categories have posts; the preview uses sample categories until then." },
  filter_style: { label: "Tabs look", type: "select", choices: ch([["underline", "Underline"], ["pills", "Pills"]]), default: "underline", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_all_label: { label: "Words on the first tab (shows everything)", type: "text", default: "All", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_align: { label: "Tabs sit", type: "select", choices: ch([["start", "Left"], ["center", "Center"], ["end", "Right"], ["stretch", "Spread across"]]), default: "start", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_direction: { label: "Tabs run", type: "select", choices: ch([["across", "Across"], ["down", "Down"]]), default: "across", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_gap: { label: "Space between tabs (px)", type: "number", default: 0, min: 0, max: 80, section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_text_color: { label: "Tab words color (empty = the look's)", type: "color", default: "", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_max_tabs: { label: "Most tabs shown", type: "number", default: 6, min: 1, max: 20, section: "Filter bar", showIf: when(isOn("filter_bar")) },
  filter_more_label: { label: "Words on the button for the rest", type: "text", default: "More topics", section: "Filter bar", showIf: when(isOn("filter_bar")) },
  /* Colors */
  color_mode: { label: "Category colors", type: "select", choices: ch([["auto", "One color per category"], ["random", "Mixed"], ["single", "One color for all"]]), default: "auto", section: "Colors", showIf: when() },
  single_color: { label: "The one color", type: "color", default: "", section: "Colors", showIf: when(is("color_mode", "single")) },
  use_site_colors: { label: "Use my site's colors", type: "bool", default: false, section: "Colors", showIf: when(), help: "Your brand colors, only where they stay easy to read." },
  title_color: { label: "Title words color (empty = the look's)", type: "color", default: "", section: "Colors", showIf: when() },
  excerpt_color: { label: "Summary words color (empty = the look's)", type: "color", default: "", section: "Colors", showIf: when() },
  meta_color: { label: "Author, date and read time color (empty = the look's)", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_1: { label: "Category color 1 (instead of the look's)", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_2: { label: "Category color 2", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_3: { label: "Category color 3", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_4: { label: "Category color 4", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_5: { label: "Category color 5", type: "color", default: "", section: "Colors", showIf: when() },
  cat_color_6: { label: "Category color 6", type: "color", default: "", section: "Colors", showIf: when() },
  /* Post fields */
  show_category: { label: "Category badge", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_title: { label: "Title", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_excerpt: { label: "Summary", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_author: { label: "Author", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_date: { label: "Date", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_read_time: { label: "Read time", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_view_count: { label: "Views", type: "bool", default: true, section: "Post fields", showIf: when(), help: "Shows once a post has views counted." },
  show_tags: { label: "Tags", type: "bool", default: true, section: "Post fields", showIf: when() },
  show_read_more: { label: "Read link", type: "bool", default: true, section: "Post fields", showIf: when() },
  excerpt_length: { label: "Summary length (words)", type: "number", default: 20, min: 1, max: 200, section: "Post fields", showIf: when(isOn("show_excerpt")) },
  read_more_text: { label: "Read link words", type: "text", default: "Read", section: "Post fields", showIf: when(isOn("show_read_more")) },
  title_tag: { label: "Title is a", type: "select", choices: ch([["h2", "Heading 2"], ["h3", "Heading 3"], ["h4", "Heading 4"], ["p", "Paragraph"]]), default: "h3", section: "Post fields", showIf: when() },
  image_position: { label: "Part of the picture kept in view", type: "select", choices: ch(["top left", "top center", "top right", "center left", "center center", "center right", "bottom left", "bottom center", "bottom right"].map((v) => [v, v.replace(/^./, (c) => c.toUpperCase())] as [string, string])), default: "center center", section: "Post fields", showIf: when() },
  /* Portfolio fields */
  show_price: { label: "Price", type: "bool", default: true, section: "Portfolio fields", showIf: when(is("post_type", "portfolio")) },
  show_status: { label: "Status pill", type: "bool", default: true, section: "Portfolio fields", showIf: when(is("post_type", "portfolio")) },
  show_specs: { label: "Details", type: "bool", default: true, section: "Portfolio fields", showIf: when(is("post_type", "portfolio")) },
  show_days: { label: "Days listed", type: "bool", default: true, section: "Portfolio fields", showIf: when(is("post_type", "portfolio")) },
  days_mode: { label: "Days counted from", type: "select", choices: ch([["auto", "The day it went up"], ["manual", "The listing date on the item"]]), default: "auto", section: "Portfolio fields", showIf: when(is("post_type", "portfolio")) },
  /* Featured post */
  show_featured: { label: "Show a featured post", type: "bool", default: true, section: "Featured post", showIf: when(), help: "Dispatch, Stream and Archive have no featured spot." },
  featured_mode: { label: "Which post", type: "select", choices: ch([["recent", "The newest"], ["top_rated", "The most read (30 days)"], ["static", "One I choose"]]), default: "recent", section: "Featured post", showIf: when(isOn("show_featured")) },
  featured_post_id: { label: "The post (its title or address)", type: "text", default: "", section: "Featured post", showIf: when(isOn("show_featured"), is("featured_mode", "static")) },
  /* Hero (heading band) */
  show_hero: { label: "Show the heading band", type: "bool", default: false, section: "Hero (heading band)", showIf: when() },
  hero_full_width: { label: "Full width", type: "bool", default: false, section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_eyebrow: { label: "Small line above", type: "text", default: "", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_title: { label: "Heading (empty = your business name)", type: "text", default: "", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_subtitle: { label: "The line under it", type: "text", default: "", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_bg_color: { label: "Background color", type: "color", default: "#0C4A60", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_text_color: { label: "Words color", type: "color", default: "#ffffff", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_cta_text: { label: "Button words", type: "text", default: "", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_cta_url: { label: "Button goes to", type: "text", default: "", section: "Hero (heading band)", showIf: when(isOn("show_hero")) },
  hero_min_height: { label: "Height at least (px)", type: "number", default: 280, min: 80, max: 1200, section: "Hero (heading band)", responsive: true, showIf: when(isOn("show_hero")) },
  /* Subscribe bar */
  show_subscribe: { label: "Show the subscribe bar", type: "bool", default: false, section: "Subscribe bar", showIf: when(), help: "Sign-ups go to your SPARK contacts with the list below." },
  subscribe_title: { label: "Heading", type: "text", default: "Subscribe", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_description: { label: "The line under it", type: "text", default: "", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_show_name: { label: "Ask for a name too", type: "bool", default: false, section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_name_label: { label: "Words in the name box", type: "text", default: "Your name", section: "Subscribe bar", showIf: when(isOn("show_subscribe"), isOn("subscribe_show_name")) },
  subscribe_email_label: { label: "Words in the email box", type: "text", default: "Your email address", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_button_text: { label: "Button words", type: "text", default: "Subscribe free", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_button_color: { label: "Button color", type: "color", default: "", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_success_msg: { label: "Thank-you words", type: "text", default: "You're subscribed! Check your inbox.", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_redirect_url: { label: "After signing up, go to (optional)", type: "text", default: "", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_spark_tag: { label: "SPARK list (the tag sign-ups get)", type: "text", default: "", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  subscribe_notify_email: { label: "Also tell this email address", type: "text", default: "", section: "Subscribe bar", showIf: when(isOn("show_subscribe")) },
  /* Stats strip */
  show_stats: { label: "Show the stats strip", type: "bool", default: false, section: "Stats strip", showIf: when(), help: "Never made-up numbers: a stat with no number is left out." },
  stats_count: { label: "How many stats", type: "number", default: 4, min: 1, max: 8, section: "Stats strip", showIf: when(isOn("show_stats")) },
  ...stats(),
  /* Footer call to action */
  show_footer_cta: { label: "Show the call to action", type: "bool", default: false, section: "Footer call to action", showIf: when() },
  footer_cta_layout: { label: "Layout", type: "select", choices: ch([["single", "One button"], ["double", "Two buttons"], ["banner", "A banner with a heading"]]), default: "single", section: "Footer call to action", showIf: when(isOn("show_footer_cta")) },
  footer_cta_headline: { label: "Heading", type: "text", default: "", section: "Footer call to action", showIf: when(isOn("show_footer_cta"), is("footer_cta_layout", "banner")) },
  footer_cta_1_type: { label: "Button 1 does", type: "select", choices: ch(CTA_TYPES), default: "page", section: "Footer call to action", showIf: when(isOn("show_footer_cta")) },
  footer_cta_1_label: { label: "Button 1 words", type: "text", default: "", section: "Footer call to action", showIf: when(isOn("show_footer_cta")) },
  footer_cta_1_url: { label: "Button 1 address, phone or email", type: "text", default: "", section: "Footer call to action", showIf: when(isOn("show_footer_cta")) },
  footer_cta_1_style: { label: "Button 1 look", type: "select", choices: ch(CTA_STYLES), default: "filled", section: "Footer call to action", showIf: when(isOn("show_footer_cta")) },
  footer_cta_2_type: { label: "Button 2 does", type: "select", choices: ch(CTA_TYPES), default: "page", section: "Footer call to action", showIf: when(isOn("show_footer_cta"), isNot("footer_cta_layout", "single")) },
  footer_cta_2_label: { label: "Button 2 words", type: "text", default: "", section: "Footer call to action", showIf: when(isOn("show_footer_cta"), isNot("footer_cta_layout", "single")) },
  footer_cta_2_url: { label: "Button 2 address, phone or email", type: "text", default: "", section: "Footer call to action", showIf: when(isOn("show_footer_cta"), isNot("footer_cta_layout", "single")) },
  footer_cta_2_style: { label: "Button 2 look", type: "select", choices: ch(CTA_STYLES), default: "outline", section: "Footer call to action", showIf: when(isOn("show_footer_cta"), isNot("footer_cta_layout", "single")) },
  /* Pagination */
  pagination_type: { label: "More posts", type: "select", choices: ch([["none", "None"], ["numbers", "Page numbers"], ["load_more", "A Load more button"]]), default: "numbers", section: "Pagination", showIf: when() },
  pagination_align: { label: "Page numbers sit", type: "select", choices: ch([["start", "Left"], ["center", "Center"], ["end", "Right"]]), default: "center", section: "Pagination", showIf: when() },
  pagination_prev_label: { label: "Words on the newer-page link (empty = an arrow)", type: "text", default: "", section: "Pagination", showIf: when() },
  pagination_next_label: { label: "Words on the older-page link (empty = an arrow)", type: "text", default: "", section: "Pagination", showIf: when() },
  archive_link: { label: "Link to all posts (address)", type: "text", default: "", section: "Pagination", showIf: when() },
  archive_label: { label: "Words on that link", type: "text", default: "View all articles", section: "Pagination", showIf: when() },
  /* Card */
  card_border_radius: { label: "Corners (px, empty = the look's)", type: "number", default: 12, min: 0, max: 60, section: "Card", responsive: true, showIf: when() },
  card_shadow_box_shadow_type: { label: "My own shadow", type: "bool", default: false, section: "Card", showIf: when() },
  card_shadow_box_shadow: { label: "Shadow (across down blur spread color)", type: "text", default: "0 0 10 0 rgba(0,0,0,0.5)", section: "Card", showIf: when(isOn("card_shadow_box_shadow_type")) },
  card_shadow_box_shadow_position: { label: "Shadow sits", type: "select", choices: ch([[" ", "Outside"], ["inset", "Inside"]]), default: " ", section: "Card", showIf: when(isOn("card_shadow_box_shadow_type")) },
  card_text_align: { label: "Words line up", type: "select", choices: ch([["", "The look's own"], ["left", "Left"], ["center", "Center"], ["right", "Right"]]), default: "", section: "Card", showIf: when() },
  card_padding: { label: "Space inside a card (px: one number, or top right bottom left)", type: "text", default: "", section: "Card", responsive: true, showIf: when() },
  /* Typography */
  ...typography("title", "Title", 14),
  ...typography("excerpt", "Summary", 13),
  ...typography("meta", "Author, date and read time", 12),
};

/* ══════════════════════════════════════════════════════════════════════════
   READING A WIDGET
   ══════════════════════════════════════════════════════════════════════════ */

function cardsOf(w: WidgetNode): PostCard[] {
  return cardsFrom(list(slot(w, POSTS, "posts")));
}

/** A color the owner set, only when it is a real color (never CSS). */
const color = (v: unknown) => cssColor(typeof v === "string" ? v : "");
const FONT_VALUES = new Set(FONT_CHOICES.map((f) => f.value));

/** The palette as the widget's own --ia-* variables: the look's, or the site's colors by role. */
export function paletteVars(skin: string, theme: string, preset: string, siteColors: boolean): string[] {
  const s = SKIN_PALETTES[skin] ?? SKIN_PALETTES.signal;
  const p: Palette = (s[theme === "dark" ? "dark" : "light"] as Record<string, Palette>)[preset] ?? s.light.classic;
  const site: Partial<Record<keyof Palette, string>> = siteColors ? {
    bg: "var(--ds-bg)", card: "var(--ds-surface)", "text-primary": "var(--ds-text)", "text-secondary": "var(--ds-muted)", border: "var(--ds-border)",
    accent: "var(--ds-action)", "filter-active": "var(--ds-action)", "cat-1": "var(--ds-cat-1)", "cat-2": "var(--ds-cat-2)", "cat-3": "var(--ds-cat-3)",
    "cat-4": "var(--ds-cat-4)", "cat-5": "var(--ds-cat-5)", "cat-6": "var(--ds-cat-6)",
  } : {};
  return (Object.keys(p) as (keyof Palette)[]).map((k) => `--ia-${k}:${site[k] ?? p[k]}`);
}

/* ══════════════════════════════════════════════════════════════════════════
   THE CSS (written only on a page whose Posts widget has a look)
   ══════════════════════════════════════════════════════════════════════════ */

const P = ".ia-posts";
const BASE_CSS = `${P}{position:relative;color:var(--ia-text-primary);background:var(--ia-bg);font-family:inherit}${P} *,${P} *::before,${P} *::after{box-sizing:border-box}${P} a{text-decoration:none;color:inherit}${P} h2,${P} h3,${P} h4,${P} p{margin:0;padding:0}`
  + `${P} .ia-grid{display:grid;gap:var(--ia-gap,24px)}${P} .ia-cols-1{grid-template-columns:1fr}${P} .ia-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}${P} .ia-cols-3{grid-template-columns:repeat(3,minmax(0,1fr))}${P} .ia-cols-4{grid-template-columns:repeat(4,minmax(0,1fr))}`
  + `${P} .ia-card{position:relative;background:var(--ia-card);border:1px solid var(--ia-border);border-radius:var(--ia-radius,12px);overflow:hidden;display:flex;flex-direction:column;box-shadow:var(--ia-shadow,none)}`
  + `${P}.ia-preset-simple .ia-card{border-color:transparent}${P}.ia-preset-bold .ia-card{border-radius:var(--ia-radius,0)}`
  + `${P} .ia-card-hdr{position:relative;height:112px;overflow:hidden;flex-shrink:0}${P} .ia-card-hdr img,${P} .ia-card-hdr picture{width:100%;height:100%;object-fit:cover;object-position:var(--ia-objpos,center center);display:block}`
  + `${P} .ia-cat-badge{display:inline-block;width:auto;max-width:fit-content;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:3px 10px;border-radius:4px;line-height:1.4;color:#fff;background:rgba(255,255,255,.18)}`
  + `${P} .ia-card-hdr .ia-cat-badge,${P} .ia-feat-block-img .ia-cat-badge{position:absolute;bottom:10px;left:12px;z-index:2}${P} .has-image .ia-cat-badge{background:rgba(0,0,0,.45)}`
  + `${P} .ia-card-body{padding:var(--ia-pad,20px);flex:1;display:flex;flex-direction:column;gap:8px}`
  + `${P} .ia-card-title,${P} .ia-feat-title{margin:0;color:var(--ia-tt-color,var(--ia-text-primary));font-family:var(--ia-tt-family,inherit);font-size:var(--ia-tt-size,14px);font-weight:var(--ia-tt-weight,700);line-height:var(--ia-tt-lh,1.35);text-transform:var(--ia-tt-transform,none);font-style:var(--ia-tt-style,normal);text-decoration:var(--ia-tt-decoration,none);letter-spacing:var(--ia-tt-letter,normal);word-spacing:var(--ia-tt-word,normal)}`
  + `${P} .ia-card-excerpt{margin:0;color:var(--ia-te-color,var(--ia-text-secondary));font-family:var(--ia-te-family,inherit);font-size:var(--ia-te-size,13px);font-weight:var(--ia-te-weight,400);line-height:var(--ia-te-lh,1.6);text-transform:var(--ia-te-transform,none);font-style:var(--ia-te-style,normal);text-decoration:var(--ia-te-decoration,none);letter-spacing:var(--ia-te-letter,normal);word-spacing:var(--ia-te-word,normal)}`
  + `${P} .ia-card-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:auto;color:var(--ia-tm-color,var(--ia-text-secondary));font-family:var(--ia-tm-family,inherit);font-size:var(--ia-tm-size,12px);font-weight:var(--ia-tm-weight,400);line-height:var(--ia-tm-lh,1.4);text-transform:var(--ia-tm-transform,none);font-style:var(--ia-tm-style,normal);text-decoration:var(--ia-tm-decoration,none);letter-spacing:var(--ia-tm-letter,normal);word-spacing:var(--ia-tm-word,normal)}`
  + `${P} .ia-card-tags{display:flex;flex-wrap:wrap;gap:6px}${P} .ia-card-tags span{font-size:11px;padding:2px 8px;border:1px solid var(--ia-border);border-radius:999px;color:var(--ia-text-secondary)}`
  + `${P} .ia-read-more{display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:600;color:var(--ia-accent);align-self:flex-start}`
  + `${P} .ia-sample{position:absolute;top:8px;right:8px;z-index:3;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:2px 8px;border-radius:999px;background:#FEF3C7;color:#92400E;border:1px dashed #D97706}`
  + `${P} .ia-section-divider{height:2px;background:var(--ia-accent);margin:0 0 24px;opacity:.3}${P} .ia-no-posts{color:var(--ia-text-secondary);padding:24px 0}`
  + `${P} .ia-pagination{display:flex;justify-content:var(--ia-pg-justify,center);align-items:center;flex-wrap:wrap;gap:4px;margin-top:32px}${P} .ia-pagination a,${P} .ia-pagination span{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:36px;padding:0 8px;font-size:13px;font-weight:500;border-radius:6px;border:1px solid var(--ia-border);color:var(--ia-text-primary)}${P} .ia-pagination .current{background:var(--ia-accent);color:#fff;border-color:transparent}`
  + `${P} .ia-load-more{display:block;margin:32px auto 0;padding:10px 32px;font:inherit;font-size:14px;font-weight:600;color:var(--ia-accent);background:transparent;border:2px solid var(--ia-accent);border-radius:6px;cursor:pointer}`
  + `${P} .ia-archive-link{text-align:center;margin-top:16px}${P} .ia-archive-link a{color:var(--ia-accent);font-weight:600;font-size:14px}`
  + `${P} .ia-feat-block{position:relative;display:grid;grid-template-columns:1.4fr 1fr;border-radius:12px;overflow:hidden;margin-bottom:28px;background:var(--ia-card)}${P} .ia-feat-block-img{position:relative;min-height:200px;overflow:hidden}${P} .ia-feat-block-img img{width:100%;height:100%;object-fit:cover;display:block}${P} .ia-feat-block-body{padding:24px;display:flex;flex-direction:column;gap:8px}`
  + `${P} .ia-featured-label{display:inline-block;align-self:flex-start;font-size:10px;font-weight:700;padding:3px 9px;border-radius:4px;background:var(--ia-accent);color:#fff;text-transform:uppercase;letter-spacing:.06em}`
  + `@media (max-width:1024px){${P} .ia-cols-3,${P} .ia-cols-4{grid-template-columns:repeat(2,minmax(0,1fr))}${P} .ia-feat-block{grid-template-columns:1fr}}@media (max-width:767px){${P} .ia-cols-2,${P} .ia-cols-3,${P} .ia-cols-4{grid-template-columns:1fr}}`;

/** Each piece's and each look's own CSS, written only when used. */
const PIECE_CSS: Record<string, string> = {
  filter: `${P} .ia-filter-bar{display:flex;flex-wrap:wrap;margin-bottom:24px;position:relative;justify-content:var(--ia-fb-justify,flex-start);flex-direction:var(--ia-fb-dir,row);gap:var(--ia-fb-gap,0)}${P} .ia-filter-bar a,${P} .ia-filter-bar button{display:inline-block;font:inherit;font-size:13px;font-weight:500;padding:10px 16px;color:var(--ia-fb-color,var(--ia-text-secondary));background:none;border:0;cursor:pointer}${P} .ia-filter-bar .active{color:var(--ia-filter-active)}`
    + `${P} .ia-filter-bar.underline{border-bottom:1px solid var(--ia-border)}${P} .ia-filter-bar.underline a{border-bottom:2px solid transparent;margin-bottom:-1px}${P} .ia-filter-bar.underline a.active{border-bottom-color:var(--ia-filter-active)}`
    + `${P} .ia-filter-bar.pills{gap:8px}${P} .ia-filter-bar.pills a{border:1px solid var(--ia-border);border-radius:9999px;padding:6px 18px}${P} .ia-filter-bar.pills a.active{background:var(--ia-filter-active);border-color:var(--ia-filter-active);color:#fff}`
    + `${P} .ia-filter-more{position:relative}${P} .ia-filter-more>button{border:1px solid var(--ia-border);border-radius:9999px}${P} .ia-filter-dropdown{display:none;position:absolute;top:100%;right:0;z-index:10;background:var(--ia-card);border:1px solid var(--ia-border);border-radius:8px;padding:8px;min-width:200px;box-shadow:0 4px 12px rgba(0,0,0,.1)}${P} .ia-filter-more.open .ia-filter-dropdown{display:block}${P} .ia-filter-dropdown a{display:block;padding:6px 10px}`
    + `@media (max-width:767px){${P} .ia-filter-bar{overflow-x:auto;flex-wrap:nowrap}${P} .ia-filter-bar a{white-space:nowrap}}`,
  hero: `${P} .ia-hero{position:relative;margin-bottom:32px;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:40px;min-height:var(--ia-hero-h,280px);background-size:cover;background-position:center}${P} .ia-hero.full{border-radius:0;margin-left:calc(-50vw + 50%);margin-right:calc(-50vw + 50%);padding-left:24px;padding-right:24px}`
    + `${P} .ia-hero-eyebrow{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;margin-bottom:8px;opacity:.75}${P} .ia-hero-title{margin:0 0 12px;font-size:clamp(24px,3vw,42px);font-weight:700;line-height:1.2;color:inherit}${P} .ia-hero-subtitle{font-size:16px;margin:0 0 16px;opacity:.85;max-width:640px;line-height:1.5}${P} .ia-hero-cta{display:inline-block;align-self:flex-start;padding:10px 28px;border-radius:6px;font-size:14px;font-weight:600;border:2px solid currentColor;margin-top:8px}`,
  subscribe: `${P} .ia-subscribe{padding:32px;text-align:center;background:var(--ia-card);border:1px solid var(--ia-border);border-radius:12px;margin:24px 0}${P} .ia-subscribe-title{font-size:22px;font-weight:700;margin:0 0 6px;color:var(--ia-text-primary)}${P} .ia-subscribe-desc{font-size:14px;color:var(--ia-text-secondary);margin:0 0 16px}`
    + `${P} .ia-subscribe-form{display:flex;gap:8px;justify-content:center;max-width:520px;margin:0 auto;flex-wrap:wrap}${P} .ia-subscribe-form input:not([type=hidden]){flex:1;min-width:180px;padding:10px 16px;border:1px solid var(--ia-border);border-radius:6px;font:inherit;font-size:14px;background:var(--ia-bg);color:var(--ia-text-primary)}${P} .ia-subscribe-form button{padding:10px 24px;background:var(--ia-accent);color:#fff;border:none;border-radius:6px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}${P} .ia-subscribe .ds-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}${P} .ia-subscribe-msg{margin-top:12px;color:var(--ia-accent);font-weight:600;font-size:14px}`,
  stats: `${P} .ia-stats-strip{display:grid;gap:16px;margin-bottom:24px}${P} .ia-stat-card{background:var(--ia-card);border:1px solid var(--ia-border);border-radius:8px;padding:20px;display:flex;align-items:center;justify-content:center}${P} .ia-stat-card.pos-above,${P} .ia-stat-card.pos-below{flex-direction:column;text-align:center}${P} .ia-stat-card.pos-above .ia-stat-l{order:-1}${P} .ia-stat-card.pos-left{gap:12px}${P} .ia-stat-card.pos-right{flex-direction:row-reverse;gap:12px}`
    + `${P} .ia-stat-n{font-size:28px;font-weight:700;color:var(--ia-accent);line-height:1}${P} .ia-stat-l{font-size:12px;color:var(--ia-text-secondary);margin-top:4px}@media (max-width:1024px){${P} .ia-stats-strip{grid-template-columns:repeat(2,1fr)!important}}`,
  cta: `${P} .ia-footer-cta{text-align:center;padding:24px 0;margin-top:16px}${P} .ia-footer-cta.banner{display:flex;align-items:center;justify-content:space-between;gap:16px;background:var(--ia-card);border:1px solid var(--ia-border);border-radius:12px;padding:24px 32px;text-align:left}${P} .ia-cta-btns{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}`
    + `${P} .ia-cta-btn{display:inline-block;padding:10px 28px;border-radius:6px;font-size:14px;font-weight:600;white-space:nowrap}${P} .ia-cta-btn.filled{background:var(--ia-accent);color:#fff;border:2px solid var(--ia-accent)}${P} .ia-cta-btn.outline{color:var(--ia-accent);border:2px solid var(--ia-accent)}${P} .ia-cta-btn.text{color:var(--ia-accent);padding:10px 12px}@media (max-width:1024px){${P} .ia-footer-cta.banner{flex-direction:column;text-align:center}}`,
  portfolio: `${P} .ia-status-pill{display:inline-block;font-size:11px;font-weight:700;padding:2px 9px;border-radius:999px;position:absolute;top:10px;left:10px;z-index:2;background:#dcfce7;color:#166534}${P} .ia-days-badge{position:absolute;top:10px;right:10px;font-size:10px;font-weight:600;padding:2px 8px;border-radius:4px;background:rgba(0,0,0,.6);color:#fff;z-index:2}${P} .ia-price{font-weight:700;color:var(--ia-accent)}${P} .ia-specs{font-size:12px;color:var(--ia-text-secondary)}`,
  spotlight: `${P} .ia-spotlight-item{display:grid;grid-template-columns:1.2fr 1fr;gap:24px;align-items:center;margin-bottom:24px}${P} .ia-spotlight-item.even{direction:rtl}${P} .ia-spotlight-item.even>*{direction:ltr}${P} .ia-spotlight-img{position:relative;border-radius:8px;overflow:hidden;min-height:200px;height:100%}${P} .ia-spotlight-img img{width:100%;height:100%;object-fit:cover}${P} .ia-spotlight-body{display:flex;flex-direction:column;gap:8px}@media (max-width:1024px){${P} .ia-spotlight-item{grid-template-columns:1fr}${P} .ia-spotlight-item.even{direction:ltr}}`,
  dispatch: `${P} .ia-dispatch-item{position:relative;display:flex;gap:16px;align-items:flex-start;padding:20px 0 20px 16px;border-bottom:1px solid var(--ia-border);border-left:4px solid transparent}${P} .ia-dispatch-item:last-child{border-bottom:none}${P} .ia-dispatch-body{flex:1;display:flex;flex-direction:column;gap:6px}`,
  stream: `${P} .ia-timeline{position:relative;padding-left:60px}${P} .ia-timeline::before{content:"";position:absolute;left:17px;top:0;bottom:0;width:1px;background:var(--ia-border)}${P} .ia-timeline-entry{position:relative;padding:16px 0}${P} .ia-timeline-date{position:absolute;left:-60px;width:34px;height:34px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:700;line-height:1}${P} .ia-timeline-date .m{font-size:8px;text-transform:uppercase}${P} .ia-timeline-date .d{font-size:14px}${P} .ia-timeline-body{display:flex;flex-direction:column;gap:6px}`,
  sidebar: `${P} .ia-sidebar-layout{display:grid;grid-template-columns:1.8fr 1fr;gap:24px}${P} .ia-sidebar-feed{display:flex;flex-direction:column;gap:12px}${P} .ia-sidebar-item{position:relative;display:grid;grid-template-columns:80px 1fr;gap:12px;align-items:center}${P} .ia-sidebar-item-img{width:80px;height:60px;border-radius:6px;overflow:hidden}${P} .ia-sidebar-item-img img{width:100%;height:100%;object-fit:cover}${P} .ia-sidebar-item-title{font-size:13px;font-weight:600;color:var(--ia-text-primary)}${P} .ia-sidebar-item-meta{font-size:11px;color:var(--ia-text-secondary)}@media (max-width:1024px){${P} .ia-sidebar-layout{grid-template-columns:1fr}}`,
  atlas: `${P} .ia-list-row{position:relative;display:grid;grid-template-columns:200px 1fr auto;border:1px solid var(--ia-border);border-radius:8px;overflow:hidden;margin-bottom:12px;background:var(--ia-card)}${P} .ia-list-row-img{position:relative;min-height:120px;overflow:hidden}${P} .ia-list-row-img img{width:100%;height:100%;object-fit:cover}${P} .ia-list-row-body{padding:16px;display:flex;flex-direction:column;gap:6px;border-left:3px solid var(--ia-accent)}${P} .ia-list-row-action{padding:16px;display:flex;align-items:center}@media (max-width:1024px){${P} .ia-list-row{grid-template-columns:150px 1fr}}`,
  feature: `${P} .ia-feat-card{display:grid;grid-template-columns:1.4fr 1fr;border:3px solid var(--ia-accent);border-radius:12px;overflow:hidden;margin-bottom:24px;background:var(--ia-card)}${P} .ia-feat-card-img{position:relative;min-height:220px;overflow:hidden}${P} .ia-feat-card-img img{width:100%;height:100%;object-fit:cover}${P} .ia-feat-card-details{padding:24px;display:flex;flex-direction:column;gap:8px}${P} .ia-feat-cta{display:inline-block;padding:10px 24px;background:var(--ia-accent);color:#fff;border-radius:6px;font-size:13px;font-weight:600;margin-top:auto;align-self:flex-start}@media (max-width:1024px){${P} .ia-feat-card{grid-template-columns:1fr}}`,
  archive: `${P} .ia-issue-item{position:relative;display:grid;grid-template-columns:60px 1fr;gap:16px;padding:20px 0;border-bottom:1px solid var(--ia-border)}${P} .ia-issue-date{text-align:center;border-right:1px solid var(--ia-border);padding-right:16px}${P} .ia-issue-date .d{display:block;font-size:28px;font-weight:700;color:var(--ia-accent);line-height:1}${P} .ia-issue-date .m{display:block;font-size:10px;text-transform:uppercase;color:var(--ia-text-secondary)}${P} .ia-issue-body{display:flex;flex-direction:column;gap:6px}${P} .ia-issue-num{font-size:11px;font-weight:600;color:var(--ia-accent)}`,
  edition: `${P} .ia-latest-issue{position:relative;background:var(--ia-card);border:1px solid var(--ia-border);border-radius:12px;padding:32px;margin-bottom:24px}${P} .ia-latest-issue-title{font-size:18px;font-weight:700;margin:0 0 8px}${P} .ia-also-in{list-style:disc;padding-left:20px;margin:12px 0 0;color:var(--ia-text-secondary);font-size:13px}`,
  editorial: `${P} .ia-editorial-layout{display:grid;grid-template-columns:2fr 1fr;gap:24px;margin-bottom:24px}${P} .ia-editorial-lead,${P} .ia-editorial-sidebar{position:relative;display:flex;flex-direction:column;gap:12px}${P} .ia-editorial-lead-img{border-radius:8px;overflow:hidden;height:180px}${P} .ia-editorial-lead-img img{width:100%;height:100%;object-fit:cover;object-position:top center}${P} .ia-editorial-label{font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ia-accent);font-weight:700}${P} .ia-editorial-lead-title{font-size:24px;font-weight:700}${P} .ia-editorial-headline{font-size:15px;font-weight:700}${P} .ia-editorial-byline{font-size:11px;color:var(--ia-text-secondary)}${P} .ia-editorial-cell{position:relative;display:flex;flex-direction:column;gap:4px}@media (max-width:1024px){${P} .ia-editorial-layout{grid-template-columns:1fr}}`,
  magazine: `${P} .ia-magazine-hero{position:relative;height:480px;border-radius:12px;overflow:hidden;margin-bottom:24px;background:var(--ia-accent)}${P} .ia-magazine-hero img{width:100%;height:100%;object-fit:cover}${P} .ia-magazine-hero-overlay{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.85) 0%,transparent 100%);display:flex;flex-direction:column;justify-content:flex-end;padding:40px;color:#fff}${P} .ia-magazine-hero-title{margin:0 0 8px;color:#fff;font-size:36px;font-weight:700}${P} .ia-magazine-hero-overlay p{color:rgba(255,255,255,.75);margin:0 0 12px}${P} .ia-magazine-hero .ia-read-more{color:#fff;border:1px solid rgba(255,255,255,.3);padding:8px 20px;border-radius:6px}`
    + `${P} .ia-magazine-secondary{display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:24px}${P} .ia-magazine-secondary .ia-card{border-radius:0}${P} .ia-magazine-secondary .ia-card-hdr{height:200px}@media (max-width:1024px){${P} .ia-magazine-secondary{grid-template-columns:1fr}}`,
  /* The guide's outline on the piece IDA is talking about, and a piece that is off drawn faded (preview only). */
  guide: `${P} [data-ida-focus]{outline:3px solid #8B3DFF;outline-offset:4px;border-radius:12px;scroll-margin:80px}${P} .ia-off,${P} [data-ida-off]{opacity:.38;outline:2px dashed #8B3DFF;outline-offset:4px;border-radius:12px}`,
};

const FILTER_JS = `document.querySelectorAll(".ia-posts .ia-filter-bar").forEach(function(n){
var w=n.closest(".ia-posts");if(!w)return;
n.addEventListener("click",function(e){var a=e.target.closest?e.target.closest("[data-filter]"):null;if(!a)return;e.preventDefault();
n.querySelectorAll("[data-filter]").forEach(function(x){x.classList.toggle("active",x===a);});var f=a.getAttribute("data-filter");
w.querySelectorAll("[data-cats]").forEach(function(c){c.style.display=f==="all"||(" "+c.getAttribute("data-cats")+" ").indexOf(" "+f+" ")>=0?"":"none";});});
var m=n.querySelector(".ia-filter-more>button");if(m)m.addEventListener("click",function(){m.parentNode.classList.toggle("open");});
});`;

const MORE_JS = `document.querySelectorAll(".ia-posts .ia-load-more").forEach(function(b){
b.addEventListener("click",function(){var u=b.getAttribute("data-next");if(!u||!window.fetch)return;b.disabled=true;
fetch(u).then(function(r){return r.text();}).then(function(t){var d=new DOMParser().parseFromString(t,"text/html");var g=b.closest(".ia-posts").querySelector(".ia-more-into");var src=d.querySelector(".ia-posts .ia-more-into");
if(g&&src)Array.prototype.slice.call(src.children).forEach(function(c){g.appendChild(c);});var nb=d.querySelector(".ia-posts .ia-load-more");if(nb&&nb.getAttribute("data-next"))b.setAttribute("data-next",nb.getAttribute("data-next"));else b.remove();b.disabled=false;}).catch(function(){b.disabled=false;});});
});`;

/* ══════════════════════════════════════════════════════════════════════════
   DRAWING
   ══════════════════════════════════════════════════════════════════════════ */

/** The legacy drawing, byte for byte what the Posts widget drew before the looks. */
function renderLegacy(w: WidgetNode, ctx: RenderCtx): string {
  const cols = Math.max(1, Math.min(4, Number(opt(w, POSTS, "columns")) || 3));
  const count = Math.max(1, Math.min(24, Number(w.options?.posts_per_page ?? w.options?.count) || 6));
  if (cols !== 3) ctx.rule(`--ds-posts-cols:${cols}`);
  const rows = list(slot(w, POSTS, "posts")).slice(0, count);
  if (!rows.length) ctx.note("posts-empty", `${w.id}: no posts yet; the published site fills this from your posts`);
  const cards = rows.map((r) => {
    const img = asImage(r.image);
    const link = linkOf(r.link) ?? { href: "#" };
    const cat = str(r.category);
    const date = str(r.date);
    return `<article class="ds-post">${img ? pictureHtml(img, { ...ctx, aboveFold: false, colShare: ctx.colShare / cols }) : ""}<div>${cat ? `<span class="ds-cat">${esc(cat)}</span>` : ""}<h3><a${linkAttrs(link)}>${esc(str(r.title))}</a></h3>${str(r.excerpt) ? `<p>${esc(str(r.excerpt))}</p>` : ""}${date ? `<time>${esc(date)}</time>` : ""}</div></article>`;
  }).join("");
  return `<div${ctx.root("ds-posts")}>${cards}</div>`;
}

/** What the drawing reads, once. */
interface Look {
  w: WidgetNode; ctx: RenderCtx; o: (k: string) => string | number | boolean; b: (k: string) => boolean; s: (k: string) => string;
  skin: string; cats: string[]; postType: string; colorMode: string; single: string; titleTag: string;
  /** The guide is showing the featured post while it is off (drawn faded). */
  featOff?: boolean;
  /** The filter bar's topic pages, when publish made them (filterLinksOf). */
  links?: FilterLinks | null;
}

function catColor(L: Look, p: PostCard, index: number): string {
  if (L.colorMode === "single") return L.single || "var(--ia-accent)";
  const n = L.colorMode === "random" ? (hashN(p.title + p.category) % 6) + 1
    : p.category && L.cats.includes(p.category) ? (L.cats.indexOf(p.category) % 6) + 1 : ((index - 1) % 6) + 1;
  return `var(--ia-cat-${n})`;
}

const words = (text: string, n: number) => { const parts = text.trim().split(/\s+/).filter(Boolean); return parts.length <= n ? text.trim() : `${parts.slice(0, Math.max(1, n)).join(" ")}…`; };

function picture(L: Look, p: PostCard, share: number): string {
  if (!p.image) return "";
  return pictureHtml({ ...p.image, alt: "" }, { ...L.ctx, aboveFold: false, colShare: L.ctx.colShare * share });
}

function sampleTag(p: PostCard): string {
  return p.sample ? `<span class="ia-sample">Sample</span>` : "";
}

const dataCats = (p: PostCard) => ` data-cats="${esc(p.categories.map(slugish).join(" "))}"`;

function meta(L: Look, p: PostCard): string {
  const bits: string[] = [];
  if (L.b("show_author") && p.author) bits.push(`<span>${esc(p.author)}</span>`);
  if (L.b("show_date") && p.date) bits.push(`<time${p.iso ? ` datetime="${esc(p.iso)}"` : ""}>${esc(p.date)}</time>`);
  if (L.b("show_read_time") && p.readTime) bits.push(`<span>${esc(p.readTime)}</span>`);
  if (L.b("show_view_count") && p.views > 0) bits.push(`<span>${p.views} views</span>`);
  return bits.length ? `<div class="ia-card-meta">${bits.join(` <span aria-hidden="true" style="opacity:.4">&middot;</span> `)}</div>` : "";
}

function tags(L: Look, p: PostCard, n = 4): string {
  return L.b("show_tags") && p.tags.length ? `<div class="ia-card-tags">${p.tags.slice(0, n).map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : "";
}

function title(L: Look, p: PostCard, cls = "ia-card-title"): string {
  return L.b("show_title") ? `<${L.titleTag} class="${cls}"><a href="${esc(safeHref(p.href))}">${esc(p.title)}</a></${L.titleTag}>` : "";
}

function excerpt(L: Look, p: PostCard, n?: number): string {
  return L.b("show_excerpt") && p.excerpt ? `<p class="ia-card-excerpt">${esc(words(p.excerpt, n ?? (Number(L.o("excerpt_length")) || 20)))}</p>` : "";
}

function readMore(L: Look, p: PostCard, w?: string): string {
  return L.b("show_read_more") ? `<a href="${esc(safeHref(p.href))}" class="ia-read-more">${esc(w ?? (L.s("read_more_text") || "Read"))} &rarr;</a>` : "";
}

function portfolioBits(L: Look, p: PostCard): { head: string; body: string } {
  if (L.postType !== "portfolio") return { head: "", body: "" };
  L.ctx.use?.("portfolio");
  const head = (L.b("show_status") && p.status ? `<span class="ia-status-pill">${esc(p.status)}</span>` : "")
    + (L.b("show_days") && daysListed(p.iso, str(L.w.content?.today), L.s("days_mode")) ? `<span class="ia-days-badge">${esc(daysListed(p.iso, str(L.w.content?.today), L.s("days_mode")))}</span>` : "");
  const body = (L.b("show_price") && p.price ? `<div class="ia-price">${esc(p.price)}</div>` : "") + (L.b("show_specs") && p.specs ? `<div class="ia-specs">${esc(p.specs)}</div>` : "");
  return { head, body };
}

/**
 * "12 days listed", counted to `today` (the publish date postPages.ts hands the
 * widget; the compile itself reads no clock, so the same input is the same
 * page). "manual" counts from the item's own listing date, which platform
 * posts do not carry yet, so it shows nothing until they do.
 */
export function daysListed(iso: string, today: string, mode = "auto"): string {
  if (mode === "manual") return "";
  const d = new Date(iso);
  const t = new Date(today);
  if (!iso || !today || Number.isNaN(d.getTime()) || Number.isNaN(t.getTime())) return "";
  return `${Math.max(0, Math.floor((t.getTime() - d.getTime()) / 86400000))} days listed`;
}

function card(L: Look, p: PostCard, index: number, share: number): string {
  const c = catColor(L, p, index);
  const mode = L.s("image_mode") || "color_block";
  const pic = mode === "featured_image" ? picture(L, p, share) : "";
  const pf = portfolioBits(L, p);
  const badge = L.b("show_category") && p.category ? `<span class="ia-cat-badge"${mode === "none" ? ` style="background:${c}"` : ""}>${esc(p.category)}</span>` : "";
  const head = mode === "none" ? "" : `<div class="ia-card-hdr${pic ? " has-image" : ""}" style="background:${c}">${pic}${pf.head}${badge}</div>`;
  return `<article class="ia-card"${dataCats(p)}>${sampleTag(p)}${head}<div class="ia-card-body">${mode === "none" ? badge : ""}${title(L, p)}${excerpt(L, p)}${pf.body}${tags(L, p)}${meta(L, p)}${readMore(L, p)}</div></article>`;
}

function grid(L: Look, posts: PostCard[], cols: number, start = 1, into = true): string {
  return `<div class="ia-grid ia-cols-${cols}${into ? " ia-more-into" : ""}">${posts.map((p, i) => card(L, p, start + i, 1 / cols)).join("")}</div>`;
}

function featuredBlock(L: Look, f: PostCard | null, focus: string): string {
  if (!f) return "";
  const c = catColor(L, f, 1);
  const pic = L.s("image_mode") === "featured_image" ? picture(L, f, 0.6) : "";
  return `<div class="ia-feat-block"${focusAttr(focus, "featured", !!L.featOff)}>${sampleTag(f)}<div class="ia-feat-block-img${pic ? " has-image" : ""}" style="background:${c}">${pic}${L.b("show_category") && f.category ? `<span class="ia-cat-badge">${esc(f.category)}</span>` : ""}</div>`
    + `<div class="ia-feat-block-body"><span class="ia-featured-label">Featured</span>${title(L, f, "ia-feat-title")}${excerpt(L, f)}${tags(L, f)}${meta(L, f)}${readMore(L, f)}</div></div>`;
}

function portfolioFeatured(L: Look, f: PostCard | null, focus: string): string {
  if (!f) return "";
  L.ctx.use?.("feature");
  const pf = portfolioBits(L, f);
  return `<div class="ia-feat-card"${focusAttr(focus, "featured", !!L.featOff)}>${sampleTag(f)}<div class="ia-feat-card-img">${picture(L, f, 0.6)}${pf.head}</div><div class="ia-feat-card-details">${title(L, f, "ia-feat-title")}${pf.body}${tags(L, f)}<a href="${esc(safeHref(f.href))}" class="ia-feat-cta">${esc(L.s("read_more_text") || "Read")}</a></div></div>`;
}

/**
 * The topic pages publish made for this list (arion/sites/postPages.ts content.filterLinks): every tab is a
 * link to its own pages of just that topic (page 1, 2, ...), All to the list's first page, and the tab of the
 * page you are on is lit. Without them (the Studio preview, a list publish made no topic pages for) the tabs
 * show and hide the posts already on the page.
 */
export interface FilterLinks { all: string; active: string; tabs: { name: string; href: string }[] }

export function filterLinksOf(w: Pick<WidgetNode, "content">): FilterLinks | null {
  const v = (w.content?.filterLinks ?? null) as unknown as FilterLinks | null;
  if (!v || typeof v !== "object" || !Array.isArray(v.tabs)) return null;
  const tabs = v.tabs.filter((t) => t && typeof t.name === "string" && t.name && typeof t.href === "string" && t.href);
  return tabs.length >= 2 ? { all: typeof v.all === "string" && v.all ? v.all : "/", active: typeof v.active === "string" ? v.active : "", tabs } : null;
}

function filterBar(L: Look, posts: PostCard[], focus: string): string {
  const off = !L.b("filter_bar");
  if (off && !(focus === "filter" && L.ctx.preview)) return "";
  const links = L.links;
  const tabs = links ? links.tabs.map((t) => t.name) : filterTabs(posts, L.cats.length ? L.cats : []);
  if (!tabs.length) return "";
  L.ctx.use?.("filter");
  L.ctx.use?.("filterjs");
  const style = L.s("filter_style") === "pills" ? "pills" : "underline";
  const max = Math.max(1, Number(L.o("filter_max_tabs")) || 6);
  const hrefOf = (t: string) => links?.tabs.find((x) => x.name === t)?.href ?? "#";
  const a = links
    ? (t: string) => `<a href="${esc(safeHref(hrefOf(t)))}"${links.active === t ? ` class="active" aria-current="page"` : ""}>${esc(t)}</a>`
    : (t: string) => `<a href="#" data-filter="${esc(slugish(t))}">${esc(t)}</a>`;
  const all = links
    ? `<a href="${esc(safeHref(links.all))}"${links.active ? "" : ` class="active" aria-current="page"`}>${esc(L.s("filter_all_label") || "All")}</a>`
    : `<a href="#" class="active" data-filter="all">${esc(L.s("filter_all_label") || "All")}</a>`;
  const more = tabs.slice(max);
  return `<nav class="ia-filter-bar ${style}" aria-label="Show posts by category"${focusAttr(focus, "filter", off)}>${all}${tabs.slice(0, max).map(a).join("")}`
    + (more.length ? `<div class="ia-filter-more"><button type="button">${esc(L.s("filter_more_label") || "More topics")} &#9662;</button><div class="ia-filter-dropdown">${more.map(a).join("")}</div></div>` : "")
    + `</nav>`;
}

/** Page numbers or Load more: `page` is this page's number, `pages` how many, `base` the blog's address. */
function pager(L: Look, pages: number, page: number, base: string, focus: string): string {
  const type = L.s("pagination_type") || "numbers";
  const at = (n: number) => (n <= 1 ? base : `${base}page/${n}/`);
  let html = "";
  if (type !== "none" && pages > 1) {
    if (type === "load_more") {
      L.ctx.use?.("morejs");
      html = page < pages ? `<button type="button" class="ia-load-more" data-next="${esc(at(page + 1))}">Load more</button>` : "";
    } else {
      const nums = Array.from({ length: pages }, (_, i) => i + 1).map((n) => (n === page ? `<span class="current" aria-current="page">${n}</span>` : `<a href="${esc(at(n))}">${n}</a>`)).join("");
      html = `<nav class="ia-pagination" aria-label="Pages of posts">${page > 1 ? `<a href="${esc(at(page - 1))}" aria-label="Newer">${esc(L.s("pagination_prev_label")) || "&larr;"}</a>` : ""}${nums}${page < pages ? `<a href="${esc(at(page + 1))}" aria-label="Older">${esc(L.s("pagination_next_label")) || "&rarr;"}</a>` : ""}</nav>`;
    }
  }
  const link = L.s("archive_link");
  const archive = link ? `<div class="ia-archive-link"><a href="${esc(safeHref(link))}">${esc(L.s("archive_label") || "View all articles")}</a></div>` : "";
  const wrapped = html + archive;
  return wrapped ? `<div${focusAttr(focus, "pagination")}>${wrapped}</div>` : focus === "pagination" && L.ctx.preview ? `<div class="ia-pagination"${focusAttr(focus, "pagination")}><span class="current">1</span><a href="#">2</a><a href="#">&rarr;</a></div>` : "";
}

function hero(L: Look, focus: string): string {
  const shown = L.b("show_hero");
  if (!shown && !(focus === "hero" && L.ctx.preview)) return "";
  L.ctx.use?.("hero");
  const img = asImage(L.w.content?.hero_bg_image);
  const bg = color(L.o("hero_bg_color")) || "#0C4A60";
  const fg = color(L.o("hero_text_color")) || "#ffffff";
  const useSite = L.b("use_site_colors") && (!L.s("hero_bg_color") || L.s("hero_bg_color").toUpperCase() === "#0C4A60") && !img;
  const style = `color:${fg};${img ? `background-image:url(&quot;${esc(safeHref(img.src))}&quot;)` : `background-color:${useSite ? "var(--ds-primary)" : bg}`}`;
  const t = L.s("hero_title") || L.ctx.site?.name || L.ctx.doc.title;
  const cta = L.s("hero_cta_text") && L.s("hero_cta_url") ? `<a class="ia-hero-cta" href="${esc(safeHref(L.s("hero_cta_url")))}">${esc(L.s("hero_cta_text"))}</a>` : "";
  return `<div class="ia-hero${L.b("hero_full_width") ? " full" : ""}${shown ? "" : " ia-off"}" style="${style}"${focusAttr(focus, "hero")}>${L.s("hero_eyebrow") ? `<div class="ia-hero-eyebrow">${esc(L.s("hero_eyebrow"))}</div>` : ""}<h2 class="ia-hero-title">${esc(t)}</h2>${L.s("hero_subtitle") ? `<p class="ia-hero-subtitle">${esc(L.s("hero_subtitle"))}</p>` : ""}${cta}</div>`;
}

/** The numbers a stat may read, from the posts at publish (postPages.ts content.stats); a number the platform does not count stays unknown. */
function statValue(L: Look, source: string, i: number): string {
  if (source === "custom") return L.s(`stat_${i}_value`);
  const known = (L.w.content?.stats ?? null) as Record<string, unknown> | null;
  const v = known && typeof known === "object" ? known[source] : undefined;
  return v === undefined || v === null || v === "" ? "" : String(v);
}

function statsStrip(L: Look, focus: string): string {
  const shown = L.b("show_stats");
  if (!shown && !(focus === "stats" && L.ctx.preview)) return "";
  L.ctx.use?.("stats");
  const n = Math.max(1, Math.min(8, Number(L.o("stats_count")) || 4));
  const cards: string[] = [];
  for (let i = 1; i <= n; i++) {
    const src = L.s(`stat_${i}_source`) || "custom";
    let val = statValue(L, src, i);
    const label = L.s(`stat_${i}_label`) || (src !== "custom" ? STAT_SOURCES.find(([k]) => k === src)?.[1] ?? "" : "");
    // Never made-up numbers on a live page; the Studio shows where a number will go.
    if (!val && L.ctx.preview && src !== "custom") val = "#";
    if (!val && !label) continue;
    if (!val && !L.ctx.preview) continue;
    const pos = ["above", "below", "left", "right"].includes(L.s(`stat_${i}_label_pos`)) ? L.s(`stat_${i}_label_pos`) : "below";
    cards.push(`<div class="ia-stat-card pos-${pos}"><div class="ia-stat-n">${esc(L.s(`stat_${i}_prefix`) + val + L.s(`stat_${i}_suffix`))}</div><div class="ia-stat-l">${esc(label)}</div></div>`);
  }
  if (!cards.length) {
    return focus === "stats" && L.ctx.preview
      ? `<div class="ia-stats-strip ia-off" style="grid-template-columns:repeat(3,1fr)"${focusAttr(focus, "stats")}>${["Posts", "Subscribers", "Days publishing"].map((x) => `<div class="ia-stat-card pos-below"><div class="ia-stat-n">#</div><div class="ia-stat-l">${x}</div></div>`).join("")}</div>` : "";
  }
  return `<div class="ia-stats-strip${shown ? "" : " ia-off"}" style="grid-template-columns:repeat(${Math.min(cards.length, 4)},1fr)"${focusAttr(focus, "stats")}>${cards.join("")}</div>`;
}

function subscribeBar(L: Look, focus: string): string {
  const shown = L.b("show_subscribe");
  if (!shown && !(focus === "subscribe" && L.ctx.preview)) return "";
  L.ctx.use?.("subscribe");
  // The form script (fetch + the thank-you words): without it the browser posts plainly and leaves the website.
  L.ctx.use?.("formjs");
  const id = L.w.id;
  const btnColor = color(L.o("subscribe_button_color"));
  const redirect = L.s("subscribe_redirect_url");
  const hidden = `<input type="hidden" name="_form" value="${esc(id)}-subscribe"><input type="hidden" name="_page" value="${esc(L.ctx.pagePath)}"><input type="hidden" name="_purpose" value="newsletter"><input type="hidden" name="_t" value="">`
    + (L.s("subscribe_spark_tag") ? `<input type="hidden" name="Tag" value="${esc(L.s("subscribe_spark_tag"))}">` : "")
    + `<div class="ds-hp" aria-hidden="true"><label>Leave this empty<input type="text" name="_hp" tabindex="-1" autocomplete="off"></label></div>`;
  return `<div class="ia-subscribe${shown ? "" : " ia-off"}"${focusAttr(focus, "subscribe")}><h3 class="ia-subscribe-title">${esc(L.s("subscribe_title") || "Stay updated")}</h3>`
    + `<p class="ia-subscribe-desc">${esc(L.s("subscribe_description") || "Get the latest posts in your inbox.")}</p>`
    + `<form class="ia-subscribe-form ds-form" method="post" action="${esc(L.ctx.formAction || "/__forms")}" data-thanks="${esc(L.s("subscribe_success_msg") || "You're subscribed! Check your inbox.")}"${redirect ? ` data-redirect="${esc(safeHref(redirect))}"` : ""}>`
    + (L.b("subscribe_show_name") ? `<input type="text" name="name" autocomplete="name" aria-label="${esc(L.s("subscribe_name_label") || "Your name")}" placeholder="${esc(L.s("subscribe_name_label") || "Your name")}">` : "")
    + `<input type="email" name="email" autocomplete="email" required aria-label="${esc(L.s("subscribe_email_label") || "Your email address")}" placeholder="${esc(L.s("subscribe_email_label") || "Your email address")}">`
    + `<button type="submit"${btnColor ? ` style="background:${btnColor}"` : ""}>${esc(L.s("subscribe_button_text") || "Subscribe free")}</button>${hidden}<p class="ia-subscribe-msg ds-msg" role="status" hidden></p></form></div>`;
}

function ctaHref(type: string, raw: string): string {
  if (type === "call") return `tel:${raw.replace(/[^0-9+]/g, "")}`;
  if (type === "email") return `mailto:${raw.trim()}`;
  return safeHref(raw || "#");
}

function footerCta(L: Look, focus: string): string {
  const shown = L.b("show_footer_cta");
  if (!shown && !(focus === "cta" && L.ctx.preview)) return "";
  L.ctx.use?.("cta");
  const layout = L.s("footer_cta_layout") || "single";
  const btn = (n: 1 | 2) => {
    const label = L.s(`footer_cta_${n}_label`).trim();
    if (!label) return "";
    const type = L.s(`footer_cta_${n}_type`) || "page";
    const style = ["filled", "outline", "text"].includes(L.s(`footer_cta_${n}_style`)) ? L.s(`footer_cta_${n}_style`) : n === 1 ? "filled" : "outline";
    return `<a href="${esc(ctaHref(type, L.s(`footer_cta_${n}_url`)))}" class="ia-cta-btn ${style}">${type === "book" || type === "consult" ? `<span aria-hidden="true" style="margin-right:4px">&#10022;</span>` : ""}${esc(label)}</a>`;
  };
  const b1 = btn(1);
  const b2 = layout !== "single" ? btn(2) : "";
  const head = layout === "banner" ? L.s("footer_cta_headline").trim() : "";
  // Only what the owner set: no made-up button on a page nobody filled in (the Studio shows where it goes).
  if (!b1 && !b2 && !head) {
    return L.ctx.preview && (focus === "cta" || shown) ? `<div class="ia-footer-cta ia-off"${focusAttr(focus, "cta")}><div class="ia-cta-btns"><span class="ia-cta-btn filled">Your button</span></div></div>` : "";
  }
  return `<div class="ia-footer-cta${layout === "banner" ? " banner" : ""}${shown ? "" : " ia-off"}"${focusAttr(focus, "cta")}>${head ? `<div style="font-size:18px;font-weight:700;color:var(--ia-text-primary)">${esc(head)}</div>` : ""}${b1 || b2 ? `<div class="ia-cta-btns">${b1}${b2}</div>` : ""}</div>`;
}

/** The guide's outline: the piece IDA is talking about (preview only); `off` draws it faded with a dashed outline. */
function focusAttr(focus: string, piece: string, off = false): string {
  return focus && focus === piece ? ` data-ida-focus="${esc(piece)}"${off ? " data-ida-off" : ""}` : "";
}

/* The 13 looks' own part: featured, filter, the posts, page numbers (the plugin's render_skin_*). */
function skinBody(L: Look, featured: PostCard | null, posts: PostCard[], allForTabs: PostCard[], cols: number, pages: string, focus: string): string {
  const fb = filterBar(L, allForTabs, focus);
  const feat = featuredBlock(L, featured, focus);
  const divider = feat ? `<div class="ia-section-divider"></div>` : "";
  const items = (cls: string, inner: string) => `<div class="${cls} ia-more-into">${inner}</div>`;
  switch (L.skin) {
    case "spotlight": {
      L.ctx.use?.("spotlight");
      const rows = posts.slice(0, 4).map((p, i) => {
        const c = catColor(L, p, i + 1);
        return `<div class="ia-spotlight-item ${i % 2 ? "even" : "odd"}"${dataCats(p)}><div class="ia-spotlight-img" style="background:${c}">${sampleTag(p)}${L.s("image_mode") === "featured_image" ? picture(L, p, 0.55) : ""}</div><div class="ia-spotlight-body">${L.b("show_category") && p.category ? `<span class="ia-cat-badge" style="background:${c}">${esc(p.category)}</span>` : ""}${title(L, p)}${excerpt(L, p)}${meta(L, p)}</div></div>`;
      }).join("");
      return feat + divider + fb + items("ia-spot", rows) + (posts.length > 4 ? grid(L, posts.slice(4), 4, 5, false) : "") + pages;
    }
    case "dispatch": {
      L.ctx.use?.("dispatch");
      const rows = posts.map((p, i) => {
        const c = catColor(L, p, i + 1);
        return `<div class="ia-dispatch-item" style="border-left-color:${c}"${dataCats(p)}>${sampleTag(p)}<div class="ia-dispatch-body">${L.b("show_category") && p.category ? `<span class="ia-cat-badge" style="background:${c}">${esc(p.category)}</span>` : ""}${title(L, p)}${excerpt(L, p)}${tags(L, p, 3)}${meta(L, p)}${readMore(L, p)}</div></div>`;
      }).join("");
      return fb + items("ia-dispatch-list", rows) + pages;
    }
    case "stream": {
      L.ctx.use?.("stream");
      const rows = posts.map((p, i) => {
        const c = catColor(L, p, i + 1);
        const d = p.iso ? new Date(p.iso) : null;
        const ok = d && !Number.isNaN(d.getTime());
        return `<div class="ia-timeline-entry"${dataCats(p)}>${sampleTag(p)}<div class="ia-timeline-date" style="background-color:${c}"><span class="m">${ok ? esc(d!.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })) : ""}</span><span class="d">${ok ? d!.getUTCDate() : ""}</span></div><div class="ia-timeline-body">${L.b("show_category") && p.category ? `<span class="ia-cat-badge" style="background:${c}">${esc(p.category)}</span>` : ""}${title(L, p)}${excerpt(L, p)}${meta(L, p)}</div></div>`;
      }).join("");
      return fb + items("ia-timeline", rows) + pages;
    }
    case "sidebar": {
      L.ctx.use?.("sidebar");
      const main = posts.slice(0, 4);
      const side = posts.slice(4).map((p) => `<div class="ia-sidebar-item"${dataCats(p)}>${sampleTag(p)}<div class="ia-sidebar-item-img" style="background:${catColor(L, p, 1)}">${picture(L, p, 0.1)}</div><div>${p.category ? `<span style="font-size:10px;font-weight:700;text-transform:uppercase;color:var(--ia-accent)">${esc(p.category)}</span>` : ""}<h4 class="ia-sidebar-item-title"><a href="${esc(safeHref(p.href))}">${esc(p.title)}</a></h4><div class="ia-sidebar-item-meta">${esc(p.date)}</div></div></div>`).join("");
      return feat + divider + fb + `<div class="ia-sidebar-layout"><div>${grid(L, main, 1)}</div><div class="ia-sidebar-feed">${side}</div></div>` + pages;
    }
    case "showcase":
      return fb + portfolioFeatured(L, featured, focus) + grid(L, posts, cols) + pages;
    case "atlas": {
      L.ctx.use?.("atlas");
      const rows = posts.map((p, i) => {
        const pf = portfolioBits(L, p);
        return `<div class="ia-list-row"${dataCats(p)}>${sampleTag(p)}<div class="ia-list-row-img" style="background:${catColor(L, p, i + 1)}">${picture(L, p, 0.25)}${pf.head}</div><div class="ia-list-row-body" style="border-left-color:${catColor(L, p, i + 1)}">${title(L, p)}${pf.body}${excerpt(L, p)}</div><div class="ia-list-row-action">${readMore(L, p)}</div></div>`;
      }).join("");
      return fb + portfolioFeatured(L, featured, focus) + items("ia-atlas", rows) + pages;
    }
    case "horizon":
      return fb + (featured ? `<div style="margin-bottom:24px">${portfolioFeatured(L, featured, focus)}</div>` : "") + grid(L, posts, cols) + pages;
    case "archive": {
      L.ctx.use?.("archive");
      const rows = posts.map((p) => {
        const d = p.iso ? new Date(p.iso) : null;
        const ok = d && !Number.isNaN(d.getTime());
        return `<div class="ia-issue-item"${dataCats(p)}>${sampleTag(p)}<div class="ia-issue-date"><span class="d">${ok ? d!.getUTCDate() : ""}</span><span class="m">${ok ? esc(d!.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })) : ""}</span></div><div class="ia-issue-body">${p.issue ? `<span class="ia-issue-num">Issue #${esc(p.issue)}</span>` : ""}${L.b("show_category") && p.category ? `<span class="ia-cat-badge" style="background:var(--ia-accent)">${esc(p.category)}</span>` : ""}${title(L, p)}${excerpt(L, p)}${readMore(L, p, "Read issue")}</div></div>`;
      }).join("");
      return fb + items("ia-issue-list", rows) + pages;
    }
    case "edition": {
      L.ctx.use?.("edition");
      const lead = featured ? `<div class="ia-latest-issue"${focusAttr(focus, "featured", !!L.featOff)}>${sampleTag(featured)}${featured.issue ? `<span class="ia-issue-num">Issue #${esc(featured.issue)}</span>` : ""}<h2 class="ia-latest-issue-title"><a href="${esc(safeHref(featured.href))}">${esc(featured.title)}</a></h2>${excerpt(L, featured)}${posts.length ? `<ul class="ia-also-in">${posts.slice(0, 3).map((p) => `<li>${esc(p.title)}</li>`).join("")}</ul>` : ""}<a href="${esc(safeHref(featured.href))}" class="ia-read-more" style="margin-top:12px">Read full issue &rarr;</a></div>` : "";
      return fb + lead + grid(L, posts, 2) + pages;
    }
    case "editorial":
    case "broadsheet": {
      L.ctx.use?.("editorial");
      const leadP = featured ?? posts[0] ?? null;
      const side = featured ? posts.slice(0, 3) : posts.slice(1, 4);
      const rest = featured ? posts.slice(3) : posts.slice(4);
      const lead = leadP ? `<div class="ia-editorial-lead"${focusAttr(focus, "featured", !!L.featOff)}${dataCats(leadP)}>${sampleTag(leadP)}${L.s("image_mode") === "featured_image" && leadP.image ? `<div class="ia-editorial-lead-img">${picture(L, leadP, 0.66)}</div>` : ""}${leadP.category ? `<span class="ia-editorial-label">${esc(leadP.category)}</span>` : ""}<h2 class="ia-editorial-lead-title"><a href="${esc(safeHref(leadP.href))}">${esc(leadP.title)}</a></h2>${excerpt(L, leadP, 30)}<div class="ia-editorial-byline">${esc([leadP.author, leadP.date].filter(Boolean).join(" · "))}</div></div>` : "";
      const sideHtml = side.map((p) => `<div class="ia-editorial-cell"${dataCats(p)}>${sampleTag(p)}${p.category ? `<span class="ia-editorial-label">${esc(p.category)}</span>` : ""}<h3 class="ia-editorial-headline"><a href="${esc(safeHref(p.href))}">${esc(p.title)}</a></h3><div class="ia-editorial-byline">${esc(p.author)}</div></div>`).join("");
      const restHtml = rest.length ? `<div class="ia-grid ia-cols-4 ia-more-into">${rest.map((p) => `<div class="ia-editorial-cell"${dataCats(p)}>${sampleTag(p)}${p.category ? `<span class="ia-editorial-label">${esc(p.category)}</span>` : ""}<h4 style="margin:0;font-size:14px;font-weight:700"><a href="${esc(safeHref(p.href))}">${esc(p.title)}</a></h4><div class="ia-editorial-byline">${esc(p.author)}</div></div>`).join("")}</div>` : "";
      return fb + `<div class="ia-editorial-layout">${lead}<div class="ia-editorial-sidebar">${sideHtml}</div></div>` + restHtml + pages;
    }
    case "magazine": {
      L.ctx.use?.("magazine");
      const lead = featured ? `<div class="ia-magazine-hero"${focusAttr(focus, "featured", !!L.featOff)}>${sampleTag(featured)}${picture(L, featured, 1)}<div class="ia-magazine-hero-overlay">${featured.category ? `<span class="ia-cat-badge" style="background:var(--ia-accent);margin-bottom:12px">${esc(featured.category)}</span>` : ""}<h2 class="ia-magazine-hero-title">${esc(featured.title)}</h2>${featured.excerpt ? `<p>${esc(words(featured.excerpt, Number(L.o("excerpt_length")) || 20))}</p>` : ""}<div style="font-size:12px;color:rgba(255,255,255,.6)">${esc([featured.author, featured.date, featured.readTime].filter(Boolean).join(" · "))}</div><a href="${esc(safeHref(featured.href))}" class="ia-read-more" style="margin-top:12px">Read story &rarr;</a></div></div>` : "";
      const second = posts.slice(0, 3);
      return lead + fb + (second.length ? `<div class="ia-magazine-secondary">${second.map((p, i) => card(L, p, i + 1, 1 / 3)).join("")}</div>` : "") + (posts.length > 3 ? grid(L, posts.slice(3), 4, 4) : "") + pages;
    }
    default: // signal
      return feat + divider + fb + grid(L, posts, cols) + pages;
  }
}

function renderLooked(w: WidgetNode, ctx: RenderCtx): string {
  const o = (k: string) => opt(w, POSTS, k);
  const b = (k: string) => on(o(k));
  const s = (k: string) => str(o(k));
  const skin = (POSTS_SKINS as readonly string[]).includes(s("post_skin")) ? s("post_skin") : "signal";
  const theme = s("post_theme") === "dark" ? "dark" : "light";
  const preset = ["simple", "classic", "bold"].includes(s("post_preset")) ? s("post_preset") : "classic";
  const guide = (ctx.extras?.postsGuide ?? null) as { widgetId?: string; focus?: string; categories?: string[] } | null;
  const focus = ctx.preview && guide?.widgetId === w.id ? String(guide.focus ?? "") : "";
  if (focus) ctx.use?.("guide");

  // The palette and the owner's own numbers, as this widget's variables.
  const vars = paletteVars(skin, theme, preset, b("use_site_colors"));
  for (let i = 1; i <= 6; i++) { const c = color(o(`cat_color_${i}`)); if (c) vars.push(`--ia-cat-${i}:${c}`); }
  const px = (k: string, cssVar: string, min: number, max: number, dflt?: number) => {
    const at = (v: unknown) => { const n = Number(v); return v !== "" && v !== undefined && v !== null && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null; };
    const base = at(o(k));
    if (base !== null && base !== dflt) vars.push(`${cssVar}:${base}px`);
    for (const d of ["tablet", "phone"] as const) { const v = at(optAt(w, k, d)); if (v !== null) ctx.ruleAt?.(d, `${cssVar}:${v}px`); }
  };
  px("card_gap", "--ia-gap", 0, 120, 24);
  px("card_border_radius", "--ia-radius", 0, 60, 12);
  px("hero_min_height", "--ia-hero-h", 80, 1200, 280);
  px("filter_gap", "--ia-fb-gap", 0, 80, 0);
  for (const [k, v] of [["title_color", "--ia-tt-color"], ["excerpt_color", "--ia-te-color"], ["meta_color", "--ia-tm-color"], ["filter_text_color", "--ia-fb-color"]] as const) { const c = color(o(k)); if (c) vars.push(`${v}:${c}`); }
  const FLEX = { start: "flex-start", center: "center", end: "flex-end", stretch: "space-between" } as const;
  const fa = FLEX[s("filter_align") as keyof typeof FLEX]; if (fa && fa !== "flex-start") vars.push(`--ia-fb-justify:${fa}`);
  if (s("filter_direction") === "down") vars.push("--ia-fb-dir:column");
  const pg = FLEX[s("pagination_align") as keyof typeof FLEX]; if (pg && s("pagination_align") !== "center" && s("pagination_align") !== "stretch") vars.push(`--ia-pg-justify:${pg}`);
  const ta = s("card_text_align"); if (["left", "center", "right"].includes(ta)) vars.push(`text-align:${ta}`);
  const pad = (v: unknown) => { const nums = String(v ?? "").trim().split(/[\s,]+/).filter(Boolean).map(Number); return nums.length && nums.every((n) => Number.isFinite(n) && n >= 0 && n <= 200) ? nums.slice(0, 4).map((n) => `${n}px`).join(" ") : ""; };
  const pos = s("image_position");
  if (pos && pos !== "center center" && /^(top|center|bottom) (left|center|right)$/.test(pos)) vars.push(`--ia-objpos:${pos}`);
  if (pad(o("card_padding"))) vars.push(`--ia-pad:${pad(o("card_padding"))}`);
  for (const d of ["tablet", "phone"] as const) { const v = pad(optAt(w, "card_padding", d)); if (v) ctx.ruleAt?.(d, `--ia-pad:${v}`); }
  if (b("card_shadow_box_shadow_type")) {
    const m = /^\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(.+?)\s*$/.exec(s("card_shadow_box_shadow"));
    const c = m ? color(m[5]) : "";
    if (m && c) vars.push(`--ia-shadow:${s("card_shadow_box_shadow_position").trim() === "inset" ? "inset " : ""}${m[1]}px ${m[2]}px ${m[3]}px ${m[4]}px ${c}`);
  }
  for (const [part, short] of [["title", "tt"], ["excerpt", "te"], ["meta", "tm"]] as const) {
    const k = `${part}_typography`;
    if (!b(`${k}_typography`)) continue;
    const fam = s(`${k}_font_family`);
    if (fam && FONT_VALUES.has(fam)) vars.push(`--ia-${short}-family:${fam}`);
    const pick = (key: string, allowed: string[], v: string) => { const x = s(`${k}_${key}`); if (x && allowed.includes(x)) vars.push(`--ia-${short}-${v}:${x}`); };
    pick("font_weight", WEIGHTS.map((x) => x[0]).filter(Boolean), "weight");
    pick("text_transform", TRANSFORMS.map((x) => x[0]).filter(Boolean), "transform");
    pick("font_style", STYLES.map((x) => x[0]).filter(Boolean), "style");
    pick("text_decoration", DECORATIONS.map((x) => x[0]).filter(Boolean), "decoration");
    px(`${k}_font_size`, `--ia-${short}-size`, 8, 120);
    for (const [key, v, min, max] of [["line_height", "lh", 1, 200], ["letter_spacing", "letter", -5, 20], ["word_spacing", "word", -10, 50]] as const) {
      const n = Number(o(`${k}_${key}`));
      if (Number.isFinite(n) && n !== 0) vars.push(`--ia-${short}-${v}:${Math.max(min, Math.min(max, n))}px`);
      for (const d of ["tablet", "phone"] as const) { const t = Number(optAt(w, `${k}_${key}`, d)); if (optAt(w, `${k}_${key}`, d) !== undefined && Number.isFinite(t) && t !== 0) ctx.ruleAt?.(d, `--ia-${short}-${v}:${Math.max(min, Math.min(max, t))}px`); }
    }
  }
  ctx.rule(vars.join(";"));

  // The posts: the real ones (filled at publish), else Samples in the Studio only.
  const real = cardsOf(w);
  const perPage = Math.max(1, Math.min(48, Number(o("posts_per_page")) || 9));
  const cats = (s("category_ids") || "").split(",").map((x) => x.trim()).filter(Boolean);
  const sample = !real.length && !!ctx.preview;
  const all = queryPosts(real.length ? real : sample ? samplePosts(Math.max(perPage, 6), guide?.categories?.length ? guide.categories : cats, servicesOf(ctx.site)) : [], { categories: cats, orderby: s("orderby"), order: s("order"), postType: s("post_type") || "any", offset: Number(o("query_offset")) || 0, scope: real.length ? scopeOf({ query_include: o("query_include"), query_exclude: o("query_exclude"), query_match: o("query_match") }) : undefined });
  const knownCats: string[] = [];
  for (const p of all) for (const c of p.categories) if (c && !knownCats.includes(c)) knownCats.push(c);
  const L: Look = { w, ctx, o, b, s, skin, cats: knownCats, postType: s("post_type") || "any", colorMode: s("color_mode") || "auto", single: color(o("single_color")), titleTag: ["h2", "h3", "h4", "p"].includes(s("title_tag")) ? s("title_tag") : "h3" };
  // With topic pages, every page of the list knows all of its categories (the tabs), so tabs and colors match page 1.
  L.links = ctx.preview ? null : filterLinksOf(w);
  L.cats = cats.length ? cats : L.links ? L.links.tabs.map((t) => t.name) : knownCats;

  // This page's share of the posts: page 1 of the blog page, or page N of the pages publish makes (content.page).
  const pageInfo = (w.content?.page ?? null) as { n?: number; of?: number; base?: string } | null;
  let featured = pageInfo && Number(pageInfo.n) > 1 ? null : featuredOf(all, skin, b("show_featured"), s("featured_mode") || "recent", s("featured_post_id"));
  // The guide talking about a featured post that is off: show what it would add, faded (Studio only).
  if (!featured && focus === "featured" && !b("show_featured")) { featured = featuredOf(all, skin, true, s("featured_mode") || "recent", s("featured_post_id")); L.featOff = !!featured; }
  const rest = all.filter((p) => p !== featured);
  const pageNo = Math.max(1, Number(pageInfo?.n) || 1);
  const pages = pageInfo ? Math.max(1, Number(pageInfo.of) || 1) : Math.max(1, Math.ceil(rest.length / perPage));
  // Page 2 on holds exactly its own share (planBlogPages); page 1 shows the first Posts per page.
  const shown = pageNo > 1 ? rest : rest.slice(0, perPage);
  const base = str(pageInfo?.base) || ctx.pagePath || "/";
  const cols = Math.max(1, Math.min(4, Number(o("columns")) || 3));

  const pieces = hero(L, focus) + statsStrip(L, focus)
    + (all.length || featured ? (focus === "cards" ? (body: string) => `<div data-ida-focus="cards">${body}</div>` : (body: string) => body)(skinBody(L, featured, shown, all, cols, pager(L, sample ? Math.max(2, pages) : pages, pageNo, base, focus), focus)) : `<p class="ia-no-posts">${esc(s("nothing_found_text") || "No posts yet.")}</p>`)
    + subscribeBar(L, focus) + footerCta(L, focus);
  ctx.use?.("base");
  if (sample) ctx.note("posts-sample", `${w.id}: Sample posts show in the Studio only; your real posts fill this when the site is published`);
  return `<div${ctx.root(`ia-posts ia-skin-${skin} ia-theme-${theme} ia-preset-${preset}`)} data-skin="${esc(skin)}">${pieces}</div>`;
}

export const POSTS: WidgetDef = {
  type: "posts", label: "Posts", group: "Posts", modes: ["website"], elementor: ["posts", "ia_posts", "loop-grid", "archive-posts", "portfolio", "taxonomy-filter"],
  hint: "Your posts in one of 13 looks, with a heading band, featured post, filter bar, subscribe bar, stats, call to action and page numbers. Set it up with IDA.",
  slots: {
    posts: {
      type: "list", label: "Posts",
      item: {
        title: { type: "text", label: "Title" }, excerpt: { type: "text", label: "Summary" }, image: { type: "image", label: "Picture" },
        link: { type: "link", label: "Address" }, category: { type: "text", label: "Category" }, date: { type: "text", label: "Date" },
      },
      default: [],
    },
    source: { type: "data", label: "Fill from", default: "latest" },
    hero_bg_image: { type: "image", label: "Heading band picture (optional)" },
  },
  options: POSTS_OPTIONS,
  css: ".ds-posts{display:grid;grid-template-columns:repeat(var(--ds-posts-cols,3),minmax(0,1fr));gap:1.5em}@media (max-width:1024px){.ds-posts{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:767px){.ds-posts{grid-template-columns:1fr}}"
    + ".ds-post{display:flex;flex-direction:column;background:var(--ds-surface);border:1px solid var(--ds-border);border-radius:var(--ds-radius-lg);overflow:hidden}.ds-post img{width:100%;height:auto;aspect-ratio:16/10;object-fit:cover;display:block}.ds-post>div{padding:1.1em 1.2em 1.3em;display:grid;gap:.5em}"
    + ".ds-post .ds-cat{justify-self:start;font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:var(--ds-cat-1);padding:.2em .6em;border-radius:999px}.ds-post:nth-child(6n+2) .ds-cat{background:var(--ds-cat-2)}.ds-post:nth-child(6n+3) .ds-cat{background:var(--ds-cat-3)}.ds-post:nth-child(6n+4) .ds-cat{background:var(--ds-cat-4)}"
    + ".ds-post h3{margin:0;font-family:var(--ds-font-heading);font-size:1.15rem;line-height:1.3}.ds-post h3 a{color:inherit;text-decoration:none}.ds-post p{margin:0;color:var(--ds-muted)}.ds-post time{font-size:.8rem;color:var(--ds-muted)}",
  extraCss: { base: BASE_CSS, ...PIECE_CSS },
  extraJs: { filterjs: { id: "posts-filter", code: FILTER_JS }, morejs: { id: "posts-more", code: MORE_JS }, formjs: FORM_JS },
  render(w, ctx) {
    return w.options?.post_skin ? renderLooked(w, ctx) : renderLegacy(w, ctx);
  },
};

/** A Posts widget's look as the blog page keeps it (arion-api look_json): its options and the heading band picture. */
export function lookOfWidget(w: Pick<WidgetNode, "options" | "content">): { options: Record<string, string | number | boolean>; content?: Record<string, SlotValue> } {
  const options: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(w.options ?? {})) if (k in POSTS_OPTIONS || /@(tablet|phone)$/.test(k)) options[k] = v;
  const img = w.content?.hero_bg_image;
  return img ? { options, content: { hero_bg_image: img } } : { options };
}

/** The options a NEW Posts widget starts with: the plugin's defaults on Signal. */
export function newPostsOptions(): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, spec] of Object.entries(POSTS_OPTIONS)) out[k] = spec.initial ?? spec.default;
  return out;
}
