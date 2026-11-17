/**
 * design/postsGuide.ts — IDA's guided setup of a blog page, inside Website
 * Studio (approved mockup MOCKUP_BLOG_PAGE_GUIDED_2026-11-12; Brandon, 12 Nov
 * 2026: "it may make sense to actually do this from the website studio,
 * right? isn't that where the blog widget will live").
 *
 * When a Posts widget is selected, the right panel offers "Set up with IDA":
 * four steps (Basics, Look, Features one at a time, Review) that drive the
 * widget's OWN options, so the page changes as the owner chooses; "All
 * settings" shows the full 14 panels.
 *
 * Every word IDA says here is SCRIPTED and every suggestion is a RULE on the
 * business's own data (Brandon, 12 Nov 2026: scripted and free; AI only on
 * "Write my heading", which says it uses AI). Pure: no React, so the tests
 * read exactly what the panel says.
 *
 * On screen: no em dashes, American spelling, never "tenant" or "credits",
 * no vendor names.
 */
import { SKIN_LABELS } from "./themes";
import { POSTS_SKINS, SKINS_WITHOUT_FEATURED, type PostsSkin } from "./postsQuery";

export type GuideStep = "basics" | "look" | "features" | "review";
export const GUIDE_STEPS: { id: GuideStep; label: string }[] = [
  { id: "basics", label: "Basics" }, { id: "look", label: "Look" }, { id: "features", label: "Features" }, { id: "review", label: "Review" },
];

/**
 * The eight features, in the order they sit on the page from top to bottom,
 * except Stats strip, which comes after Subscribe bar because its main number
 * is subscribers (the approved order).
 */
export const FEATURES = ["hero", "featured", "filter", "cards", "pagination", "subscribe", "stats", "cta"] as const;
export type Feature = (typeof FEATURES)[number];

export type Opts = Record<string, string | number | boolean>;
export type Kind = "blog" | "newsletter" | "portfolio";

export interface FeatureInfo {
  name: string;
  /** What it is, in one line. */
  what: string;
  /** The option that turns it on (none: always on). */
  onKey: string | null;
}

export const FEATURE_INFO: Readonly<Record<Feature, FeatureInfo>> = {
  hero: { name: "Heading band", what: "A wide band at the top with your heading, a line under it and a button.", onKey: "show_hero" },
  featured: { name: "Featured post", what: "One post shown big above the rest.", onKey: "show_featured" },
  filter: { name: "Filter bar", what: "Tabs for your categories, so readers jump to what they want: on your website each tab opens every post in that topic, page by page.", onKey: "filter_bar" },
  cards: { name: "Post cards", what: "What each post's card shows, and how many sit in a row.", onKey: null },
  pagination: { name: "Page numbers", what: "How readers get to older posts: page numbers or a Load more button.", onKey: null },
  subscribe: { name: "Subscribe bar", what: "A sign-up box. Sign-ups go to your SPARK contacts on the list you pick.", onKey: "show_subscribe" },
  stats: { name: "Stats strip", what: "A row of numbers, like how many posts and subscribers you have.", onKey: "show_stats" },
  cta: { name: "Call to action", what: "Buttons at the bottom, like Call us or Book now.", onKey: "show_footer_cta" },
};

/** The page piece each feature outlines on the page while IDA talks about it (design/widgets/posts.ts focus). */
export const FOCUS_OF: Readonly<Record<Feature, string>> = {
  hero: "hero", featured: "featured", filter: "filter", cards: "cards", pagination: "pagination", subscribe: "subscribe", stats: "stats", cta: "cta",
};

/** The business's own data the suggestions read (never AI). */
export interface BusinessFacts {
  business: string;
  kind: Kind;
  /** Live and draft posts it has now. */
  postCount: number;
  /** How many different people wrote them. */
  authors: number;
  /** What the business offers, from its own website (the menu's pages). */
  services: string[];
  categories: string[];
  /** SPARK lists (tags) it already has. */
  sparkLists: string[];
  /** Has a phone or a booking page to send a call to action to. */
  phone?: string;
  booking?: string | null;
}

const isOn = (v: unknown) => v === true || v === "yes";

/** The kind a page lists → What it lists on the widget. */
export const POST_TYPE_OF: Readonly<Record<Kind, string>> = { blog: "post", newsletter: "newsletter", portfolio: "portfolio" };

/* ── Step 1: Basics ───────────────────────────────────────────────────────── */

export function basicsMessage(f: Pick<BusinessFacts, "business" | "postCount">): string {
  const lead = f.business ? `Let's set up the blog page for ${f.business}.` : "Let's set up your blog page.";
  return `${lead} First, what it lists and its name. The name is the page's heading and sits in your menu; the address is where it lives on your website. Every choice shows on the page as you make it.`;
}

/** The name IDA starts with for each kind. */
export const DEFAULT_NAME: Readonly<Record<Kind, string>> = { blog: "Blog", newsletter: "Newsletter", portfolio: "Our work" };

/* ── Step 2: Look ─────────────────────────────────────────────────────────── */

/** IDA's pick of look, by rule: a newsletter gets Archive or Edition, a portfolio Showcase or Horizon, a blog by how much it has. */
export function suggestLook(f: Pick<BusinessFacts, "kind" | "postCount" | "authors">): { skin: PostsSkin; why: string } {
  if (f.kind === "newsletter") {
    return f.postCount >= 6
      ? { skin: "edition", why: "With several issues out, Edition puts the latest issue up top with the rest in a grid." }
      : { skin: "archive", why: "Archive lists your issues by date with a subscribe bar, which suits a newsletter starting out." };
  }
  if (f.kind === "portfolio") {
    return f.postCount >= 6
      ? { skin: "horizon", why: "Horizon shows a bigger portfolio on a dark page with your numbers on top." }
      : { skin: "showcase", why: "Showcase puts your best project up front in a clean grid of your work." };
  }
  if (f.authors >= 3) return { skin: "editorial", why: `With ${f.authors} people writing, Editorial reads like a newspaper: a lead story and headlines beside it.` };
  if (f.postCount >= 12) return { skin: "magazine", why: `With ${f.postCount} posts, Magazine leads with one big story and keeps the rest in a tidy grid.` };
  if (f.postCount > 0 && f.postCount <= 3) return { skin: "spotlight", why: "With a few posts, Spotlight gives each one a big row of its own." };
  return { skin: "signal", why: "Signal is a clean card grid that works for any blog and grows with it." };
}

export function lookMessage(f: Pick<BusinessFacts, "kind" | "postCount" | "authors">): string {
  const s = suggestLook(f);
  return `Now the look. Each one is your real page, so click through them. My pick is ${SKIN_LABELS[s.skin]}: ${s.why} Then light or dark, and Simple, Classic or Bold.`;
}

/** The extras a look turns on (the plugin's skin defaults): Archive the subscribe bar, Horizon the stats strip, Editorial and Broadsheet the subscribe bar and call to action. */
export const LOOK_EXTRAS: Readonly<Record<string, Feature[]>> = {
  horizon: ["stats"], archive: ["subscribe"], edition: ["subscribe"], editorial: ["subscribe", "cta"], broadsheet: ["subscribe", "cta"],
};
/** A look's own light or dark, style and filter tabs (the plugin's skin defaults). */
const LOOK_BASE: Readonly<Record<string, Opts>> = Object.fromEntries(POSTS_SKINS.map((s) => [s, {
  post_theme: s === "horizon" ? "dark" : "light",
  post_preset: s === "magazine" ? "bold" : "classic",
  filter_style: ["dispatch", "showcase", "atlas", "horizon", "magazine"].includes(s) ? "pills" : "underline",
}]));

export interface LookChange {
  options: Opts;
  /** Extras this look turned on (IDA says so, with Keep it or Turn it off). */
  turnedOn: Feature[];
  /** Extras the last look turned on that went back off. */
  turnedOff: Feature[];
  /** The extras now on because of a look (and not kept). */
  fromLook: Feature[];
}

/**
 * Picking a look: its own light or dark, style and tabs, and its usual extras
 * turned on. Extras the LAST look turned on go back off unless the owner
 * pressed Keep it or turned them on in the features step (Brandon, 12 Nov
 * 2026: "Skin extras turn back off on a skin change unless the owner pressed
 * Keep it").
 */
export function pickLook(options: Opts, skin: string, fromLook: Feature[], kept: Feature[]): LookChange {
  const next: Opts = { ...options, post_skin: skin, ...(LOOK_BASE[skin] ?? {}) };
  const turnedOff: Feature[] = [];
  const stay: Feature[] = [];
  for (const f of fromLook) {
    if (kept.includes(f)) continue;
    if ((LOOK_EXTRAS[skin] ?? []).includes(f)) { stay.push(f); continue; }
    const k = FEATURE_INFO[f].onKey;
    if (k) { next[k] = false; turnedOff.push(f); }
  }
  const turnedOn: Feature[] = [];
  for (const f of LOOK_EXTRAS[skin] ?? []) {
    const k = FEATURE_INFO[f].onKey!;
    if (stay.includes(f)) continue;
    if (!isOn(next[k])) { next[k] = true; turnedOn.push(f); }
  }
  return { options: next, turnedOn, turnedOff, fromLook: [...stay, ...turnedOn] };
}

/** What IDA says after a look is picked. */
export function lookNotice(skin: string, c: Pick<LookChange, "turnedOn" | "turnedOff">): string {
  const name = SKIN_LABELS[skin] ?? skin;
  const list = (fs: Feature[]) => fs.map((f) => FEATURE_INFO[f].name.toLowerCase()).join(" and ");
  const parts: string[] = [];
  if (c.turnedOn.length) parts.push(`${name} usually comes with the ${list(c.turnedOn)}, so I turned ${c.turnedOn.length === 1 ? "it" : "them"} on.`);
  if (c.turnedOff.length) parts.push(`The ${list(c.turnedOff)} from the last look went back off.`);
  if (SKINS_WITHOUT_FEATURED.includes(skin)) parts.push(`${name} has no featured spot, so it lists every post the same way.`);
  return parts.join(" ");
}

/* ── Step 3: Features ─────────────────────────────────────────────────────── */

export interface Suggestion {
  on: boolean;
  why: string;
  /** The settings that go with it when IDA's suggestion is used. */
  set?: Opts;
}

/** IDA's suggestion for one feature, by rule on the business's own data. */
export function suggestFeature(feature: Feature, f: BusinessFacts, options: Opts): Suggestion {
  const skin = String(options.post_skin || "signal");
  switch (feature) {
    case "hero":
      return f.postCount < 3
        ? { on: true, why: "A heading band tells a visitor what this page is while you have only a few posts.", set: { hero_title: String(options.hero_title || "") || defaultHeading(f), hero_subtitle: String(options.hero_subtitle || "") || defaultLine(f) } }
        : { on: true, why: `With ${f.postCount} posts, a short heading band keeps the page clear without pushing posts down.`, set: { hero_title: String(options.hero_title || "") || defaultHeading(f), hero_min_height: 200 } };
    case "featured":
      if (SKINS_WITHOUT_FEATURED.includes(skin)) return { on: false, why: `${SKIN_LABELS[skin]} has no featured spot. Pick another look to feature a post.` };
      return f.postCount >= 2
        ? { on: true, why: "Your newest post up top gets the most readers.", set: { featured_mode: "recent" } }
        : { on: false, why: "A featured post needs at least two posts to show. Turn it on now and it appears with your second post." };
    case "filter":
      return f.categories.length >= 2
        ? { on: true, why: `You have ${f.categories.length} categories, so tabs help readers find what they want.`, set: { filter_style: String(options.filter_style || "underline") } }
        : f.services.length >= 2
          ? { on: true, why: `Make a category for each thing you do (${f.services.slice(0, 3).join(", ")}) and they become tabs. The bar shows only when you have two or more categories with posts; until then the preview uses sample categories.` }
          : { on: false, why: "The bar shows only when you have two or more categories with posts. The preview uses sample categories until then. Add categories any time and they become tabs." };
    case "cards":
      return f.postCount > 0 && f.postCount <= 4
        ? { on: true, why: "Two cards in a row give a few posts more room, with the date and read time so readers know what to expect.", set: { columns: 2, posts_per_page: 6, show_read_time: true, show_date: true } }
        : { on: true, why: "Three cards in a row, nine to a page, with the date and read time. Readers skim by date and length.", set: { columns: 3, posts_per_page: 9, show_read_time: true, show_date: true } };
    case "pagination":
      return f.postCount > 30
        ? { on: true, why: "With many posts, page numbers let readers jump back without a long scroll.", set: { pagination_type: "numbers" } }
        : { on: true, why: "A Load more button keeps readers on one page while your blog grows.", set: { pagination_type: "load_more" } };
    case "subscribe": {
      const list = f.sparkLists.find((l) => /blog|news|subscri/i.test(l)) ?? "Blog subscribers";
      return f.kind === "newsletter" || (LOOK_EXTRAS[skin] ?? []).includes("subscribe")
        ? { on: true, why: `People who like your posts can sign up. They go to your SPARK contacts on the "${list}" list.`, set: { subscribe_spark_tag: list, subscribe_title: String(options.subscribe_title || "") || "Get new posts by email" } }
        : { on: true, why: `A sign-up box turns readers into contacts. They go to SPARK on the "${list}" list, ready for a newsletter.`, set: { subscribe_spark_tag: list, subscribe_title: String(options.subscribe_title || "") || "Get new posts by email" } };
    }
    case "stats":
      return f.postCount >= 10
        ? { on: true, why: `${f.postCount} posts is worth showing. The numbers count themselves when you publish.`, set: statsSet(["post_count", "category_count", "days_publishing"]) }
        : { on: false, why: "Numbers impress once there are a few more posts. Turn it on later with Set up with IDA." };
    case "cta":
      return f.booking || f.phone
        ? { on: true, why: `End every visit with a next step: ${f.booking ? "Book now" : "Call us"}.`, set: f.booking ? { footer_cta_layout: "single", footer_cta_1_type: "book", footer_cta_1_label: "Book now", footer_cta_1_url: f.booking } : { footer_cta_layout: "single", footer_cta_1_type: "call", footer_cta_1_label: "Call us", footer_cta_1_url: f.phone ?? "" } }
        : { on: true, why: "End every visit with a next step, like a button to your contact page.", set: { footer_cta_layout: "single", footer_cta_1_type: "page", footer_cta_1_label: "Contact us", footer_cta_1_url: "/contact/" } };
  }
}

/** The Stats strip set to show these numbers. */
export function statsSet(sources: string[]): Opts {
  const labels: Record<string, string> = { post_count: "Posts", post_count_month: "Posts this month", subscriber_count: "Subscribers", category_count: "Topics", days_publishing: "Days publishing", view_count: "Views", comment_count: "Comments" };
  const o: Opts = { stats_count: Math.max(1, sources.length) };
  sources.forEach((s, i) => { o[`stat_${i + 1}_source`] = s; o[`stat_${i + 1}_label`] = labels[s] ?? ""; });
  return o;
}

export function defaultHeading(f: Pick<BusinessFacts, "business" | "kind">): string {
  if (f.kind === "newsletter") return f.business ? `The ${f.business} newsletter` : "Our newsletter";
  if (f.kind === "portfolio") return "Our work";
  return f.business ? `News and tips from ${f.business}` : "News and tips";
}
export function defaultLine(f: Pick<BusinessFacts, "services">): string {
  return f.services.length ? `Ideas and answers about ${f.services.slice(0, 2).join(" and ").toLowerCase()}.` : "Ideas and answers from our team.";
}

/** Is a feature on now? Cards and page numbers are always part of the page. */
export function featureOn(feature: Feature, options: Opts): boolean {
  const k = FEATURE_INFO[feature].onKey;
  if (!k) return feature === "pagination" ? String(options.pagination_type || "numbers") !== "none" : true;
  return isOn(options[k]);
}

/** Turn a feature on (with IDA's settings when given) or off. */
export function setFeature(options: Opts, feature: Feature, on: boolean, set?: Opts): Opts {
  const k = FEATURE_INFO[feature].onKey;
  const next: Opts = { ...options, ...(on && set ? set : {}) };
  if (k) next[k] = on;
  else if (feature === "pagination" && !on) next.pagination_type = "none";
  return next;
}

/** "Use all my suggestions": every feature set as IDA suggests, in one click. */
export function allSuggestions(options: Opts, f: BusinessFacts): { options: Opts; on: Feature[] } {
  let next = { ...options };
  const on: Feature[] = [];
  for (const feature of FEATURES) {
    const s = suggestFeature(feature, f, next);
    next = setFeature(next, feature, s.on, s.set);
    if (s.on) on.push(feature);
  }
  return { options: next, on };
}

export function featuresMessage(): string {
  return "Now the features, one at a time, in the order they sit on the page. The one I'm talking about has a purple outline, and a feature that's off shows faded so you can see what it adds. Or use all my suggestions in one click.";
}

/* ── Step 4: Review ───────────────────────────────────────────────────────── */

export interface ReviewRow { feature: Feature; name: string; on: boolean; summary: string }

export function reviewRows(options: Opts): ReviewRow[] {
  return FEATURES.map((feature) => {
    const on = featureOn(feature, options);
    let summary = on ? "On" : "Off";
    if (feature === "cards") summary = `${Number(options.columns) || 3} in a row, ${Number(options.posts_per_page) || 9} a page`;
    if (feature === "pagination") summary = { numbers: "Page numbers", load_more: "Load more button", none: "None" }[String(options.pagination_type || "numbers")] ?? "Page numbers";
    if (feature === "subscribe" && on && options.subscribe_spark_tag) summary = `On, to the "${options.subscribe_spark_tag}" list`;
    if (feature === "featured" && on) summary = { recent: "On, the newest post", top_rated: "On, the most read (30 days)", static: "On, one you chose" }[String(options.featured_mode || "recent")] ?? "On";
    return { feature, name: FEATURE_INFO[feature].name, on, summary };
  });
}

export function reviewMessage(created: boolean): string {
  return created
    ? "Here is the whole page. Change anything with its Change link, then Save. Everything else is in All settings."
    : "Here is the whole page. Change anything with its Change link. Create blog page makes it real: the page, its address and your categories. Your posts then live here.";
}

/** The words "Write my heading" sends (IDA Advanced; the button says it uses AI). */
export function headingPrompt(f: Pick<BusinessFacts, "business" | "kind" | "services">, name: string): string {
  return `Write a short heading (under 8 words) for the ${f.kind} page "${name}" of ${f.business || "a local business"}${f.services.length ? `, which offers ${f.services.slice(0, 4).join(", ")}` : ""}. Plain, friendly, no exclamation marks.`;
}

/* ── What the screen that opened Website Studio hands the guide ─────────────── */

/** The blog page's save, its categories and tags, and SPARK's lists (arion/sites/PostsHub.tsx makes it). */
export interface PostsGuideHost {
  /** The blog page (landing page) this Studio page is, or null when it is not made yet. */
  landing: { landingId: string; name: string; slug: string; kind: Kind } | null;
  /** The categories and tags the website has now. */
  terms: { categories: string[]; tags: string[] };
  /** The business's own data the suggestions read. */
  facts: Omit<BusinessFacts, "kind" | "categories">;
  /** SPARK's lists (tags), for the Subscribe bar. */
  sparkLists: () => Promise<string[]>;
  /** Make a SPARK list ("Blog subscribers"). */
  makeSparkList: (name: string) => Promise<void>;
  /** Create (landingId null) or save the blog page with its look, and make any new categories and tags. */
  save: (input: { landingId: string | null; name: string; slug: string; kind: Kind; look: { options: Opts; content?: Record<string, unknown> }; categories: string[]; tags: string[] }) => Promise<{ landingId: string; slug: string }>;
  /** Back to the post that sent the owner here (+ New post with no blog page), when there is one. */
  backToPost?: (() => void) | null;
  /** The Posts widget to open the guide on as Website Studio opens (the popup's Create your blog page). */
  openOn?: string | null;
  /** The Query picker's list: the landing pages, categories and tags, and each live post's pieces (design/postsQueryPicker.ts). */
  query?: import("./postsQueryPicker").QueryData | null;
}

/** Turn a name into the address it suggests ("Lawn Tips" -> "lawn-tips"). */
export function slugFor(name: string): string {
  return name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
}
