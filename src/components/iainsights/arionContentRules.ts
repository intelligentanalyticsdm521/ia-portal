// arionContentRules — v7.9 ARION "Content Intelligence" insight library.
//
// 23 conditional rules covering:
//   - Page-level distribution (homepage dominance, content-to-conversion path)
//   - Content depth (thin content via plugin word count)
//   - Content freshness (age buckets: fresh / current / aging / stale)
//   - SEO health per post (Rank Math + plugin SEO detail)
//   - Content velocity (publishing cadence via plugin pace data)
//   - Content decay (SE Ranking decay detection)
//   - Top entry pages + 404s
//   - Content gaps (orphaned pages, low-engagement high-traffic)
//   - Engagement per content type
//
// Heavy use of pluginData (Shield + content age + word count + SEO
// detail) and SE Ranking decay data.

import { type InsightRule, fmt, pct } from "./insightRules";

export const CONTENT_RULES: InsightRule[] = [
  // ─── Page-Level Distribution ───────────────────────────────────────
  {
    id: "content.dist.homepage_dominance",
    category: "distribution",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 8,
    appliesWhen: (c) => Array.isArray(c.ga4?.topPages) && c.ga4.topPages.length > 0,
    observation: (c) => {
      const pages = c.ga4?.topPages || [];
      const total = pages.reduce((s: number, p: any) => s + Number(p.views || p.pageviews || 0), 0);
      const home = pages.find((p: any) => p.path === "/" || /^\/?$/.test(p.path || ""));
      const homeViews = Number(home?.views || home?.pageviews || 0);
      const share = total > 0 ? Math.round((homeViews / total) * 100) : 0;
      if (share > 60) return `The homepage receives ${share}% of all pageviews (${fmt(homeViews)} of ${fmt(total)}). Most visitors see only this one page. The homepage is functioning as a brochure, not a funnel: visitors aren't being routed to deeper content that would extend session depth and engagement.`;
      if (share > 40) return `Homepage is ${share}% of pageviews: concentrated traffic but a meaningful tail is reaching deeper pages. Add links from the homepage to the specific service and blog pages you want people to reach next.`;
      return `Homepage is ${share}% of pageviews: your content is well-distributed across the site. Visitors are entering on many different pages.`;
    },
  },
  {
    id: "content.dist.power_law",
    category: "distribution",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 5,
    appliesWhen: (c) => Array.isArray(c.ga4?.topPages) && c.ga4.topPages.length >= 10,
    observation: (c) => {
      const pages = c.ga4?.topPages || [];
      const total = pages.reduce((s: number, p: any) => s + Number(p.views || p.pageviews || 0), 0);
      const top5 = pages.slice(0, 5).reduce((s: number, p: any) => s + Number(p.views || p.pageviews || 0), 0);
      const top5Pct = total > 0 ? Math.round((top5 / total) * 100) : 0;
      if (top5Pct > 80) return `Your top 5 pages account for ${top5Pct}% of all pageviews: most visits go to a handful of pages. The other ${pages.length - 5} pages share the remaining ${100 - top5Pct}%. Either fold the weakest of them into your strongest pages, or pick a few of the others to improve so more visitors have somewhere to go next.`;
      return `Top 5 pages = ${top5Pct}% of pageviews: well-distributed across the site.`;
    },
  },

  // ─── Top Entry Pages ───────────────────────────────────────────────
  {
    id: "content.entry.top_page",
    category: "entry-pages",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 5,
    appliesWhen: (c) => Array.isArray(c.ga4?.topPages) && c.ga4.topPages.length > 0,
    observation: (c) => {
      const pages = (c.ga4?.topPages || []).slice().sort((a: any, b: any) =>
        Number(b.views || b.pageviews || 0) - Number(a.views || a.pageviews || 0)
      );
      const top = pages[0];
      if (!top) return "";
      return `Your top page is ${top.path || top.url || "(unknown)"} with ${fmt(Number(top.views || top.pageviews || 0))} pageviews. It is worth keeping accurate: review it whenever your prices, services or contact details change, and watch its bounce rate, because so many of your visits depend on it.`;
    },
  },
  {
    id: "content.entry.contact_starvation",
    category: "entry-pages",
    kind: ["observation", "action"],
    dataSources: ["ga4"],
    priority: 8,
    appliesWhen: (c) => {
      const pages = c.ga4?.topPages || [];
      const total = Number(c.ga4?.summary?.totalSessions || 0);
      const contact = pages.find((p: any) => /contact/i.test(p.path || ""));
      const cv = Number(contact?.views || contact?.pageviews || 0);
      return total > 0 && contact && (cv / total) < 0.1;
    },
    observation: (c) => {
      const pages = c.ga4?.topPages || [];
      const contact = pages.find((p: any) => /contact/i.test(p.path || ""));
      const cv = Number(contact?.views || contact?.pageviews || 0);
      const total = Number(c.ga4?.summary?.totalSessions || 0);
      const share = total > 0 ? ((cv / total) * 100).toFixed(1) : "0";
      return `The /contact page receives only ${cv} views from ${fmt(total)} sessions (${share}%): so most visitors never reach your main contact page. IDA's guideline is that a page people read should point them to the next step.`;
    },
    action: () => `Add plain-language "Get a quote" links inside the text of your main service pages, in the sentence where a reader is ready to act, not only in buttons or the menu. Use clear link text that says where it goes.`,
  },

  // ─── 404 Detection ────────────────────────────────────────────────
  {
    id: "content.404.detected",
    category: "404",
    kind: ["observation", "action"],
    dataSources: ["ga4"],
    priority: 9,
    appliesWhen: (c) => {
      const pages = c.ga4?.topPages || [];
      return pages.some((p: any) => /not found|404|page.not.found/i.test(p.title || ""));
    },
    observation: (c) => {
      const pages = c.ga4?.topPages || [];
      const notFound = pages.filter((p: any) => /not found|404|page.not.found/i.test(p.title || ""));
      const sum = notFound.reduce((s: number, p: any) => s + Number(p.views || p.pageviews || 0), 0);
      return `${sum} pageviews landed on 404 / "Page not found" pages this period. Each one is a visitor who followed a link and found nothing.`;
    },
    action: () => `Identify the 404 URL paths in GA4 and either (1) restore the page, (2) 301-redirect to the closest current page, or (3) fix the broken inbound link.`,
  },

  // ─── Content Depth (Plugin Word Count) ────────────────────────────
  {
    id: "content.depth.avg_words",
    category: "depth",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 6,
    appliesWhen: (c) => Number(c.plugin?.wordCount?.avg_words) > 0,
    observation: (c) => {
      const wc = c.plugin?.wordCount;
      const avg = Number(wc?.avg_words || 0);
      const posts = Number(wc?.posts_counted || 0);
      if (avg < 300) return `Avg post depth is ${avg} words across ${posts} posts. Google has no preferred word count and says length alone does not affect ranking, but posts this short often do not answer the question fully. IDA's short-post line is 300 words, as a prompt to check that each one gives the reader a complete answer.`;
      if (avg < 600) return `Avg post depth is ${avg} words: on the short side. Google has no preferred word count, so length is not the goal: check that each post fully answers the question it is about. If a post leaves questions open, add what is missing (a short FAQ, an example, a before and after).`;
      if (avg < 1500) return `Avg post depth is ${avg} words: a reasonable length. Google does not set a word count, so keep each post as long as it takes to answer the question well and no longer.`;
      return `Avg post depth is ${avg} words: long-form. That suits complex topics, but length alone does not help a post in search. Check that visitors actually read to the end (scroll depth, time on page); if they do not, consider splitting it into a short series.`;
    },
  },
  {
    id: "content.depth.thin_ratio",
    category: "depth",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 7,
    appliesWhen: (c) => {
      const wc = c.plugin?.wordCount;
      const thin = Number(wc?.buckets?.thin?.count || 0);
      const total = Number(wc?.posts_counted || 0);
      return total > 0 && thin / total > 0.3;
    },
    observation: (c) => {
      const wc = c.plugin?.wordCount;
      const thin = Number(wc?.buckets?.thin?.count || 0);
      const total = Number(wc?.posts_counted || 1);
      const ratio = Math.round((thin / total) * 100);
      return `${ratio}% of posts are under 500 words, which is IDA's short-post line (${thin} of ${total}). Google has no minimum word count; what it warns about is pages with little original value for the reader. Review these posts, and for each one either add what is missing (FAQs, real examples from your work, links to your service pages) or, if it has no reason to exist, remove it or point it to a better page.`;
    },
    action: () => `List the short posts, busiest first. For each one, ask whether it fully answers the reader's question; if not, add the missing parts, such as an FAQ, a before and after, or an example from a real job. Remove or redirect the ones that no longer help anyone.`,
  },

  // ─── Content Freshness ────────────────────────────────────────────
  {
    id: "content.freshness.stale_ratio",
    category: "freshness",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 8,
    appliesWhen: (c) => {
      const age = c.plugin?.age;
      if (!age) return false;
      const total = (age.fresh?.count || 0) + (age.current?.count || 0) + (age.aging?.count || 0) + (age.stale?.count || 0);
      return total > 0 && (age.stale?.count || 0) / total > 0.5;
    },
    observation: (c) => {
      const age = c.plugin?.age;
      const stale = Number(age?.stale?.count || 0);
      const total = (age.fresh?.count || 0) + (age.current?.count || 0) + (age.aging?.count || 0) + stale;
      const ratio = Math.round((stale / total) * 100);
      return `${ratio}% of your content library (${stale} of ${total} pieces) is over 1 year old. Older posts are not penalized for their age, but facts in them (prices, codes, products, contact details) go out of date, and Google says to keep content accurate and useful. Review the busiest old posts first.`;
    },
    action: () => `List your older posts, busiest first. For each one, fix anything that is no longer true, add what has changed, and link it to your current service pages. Show an "Updated" date only when you really changed the post, and keep its web address the same (changing it needs a redirect). Check its clicks and position again after a few weeks.`,
  },
  {
    id: "content.freshness.healthy",
    category: "freshness",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 4,
    appliesWhen: (c) => {
      const age = c.plugin?.age;
      if (!age) return false;
      const total = (age.fresh?.count || 0) + (age.current?.count || 0) + (age.aging?.count || 0) + (age.stale?.count || 0);
      const fresh = (age.fresh?.count || 0) + (age.current?.count || 0);
      return total > 0 && fresh / total > 0.6;
    },
    observation: (c) => {
      const age = c.plugin?.age;
      const total = (age.fresh?.count || 0) + (age.current?.count || 0) + (age.aging?.count || 0) + (age.stale?.count || 0);
      const fresh = (age.fresh?.count || 0) + (age.current?.count || 0);
      const ratio = Math.round((fresh / total) * 100);
      return `${ratio}% of your library is under 90 days old: most of your content has been published or updated recently. Google does not score freshness on its own, so what matters is that what you publish stays accurate and helpful. Keep reviewing posts when your facts change.`;
    },
  },
  {
    id: "content.freshness.no_recent",
    category: "freshness",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 7,
    appliesWhen: (c) => {
      const age = c.plugin?.age;
      return age && Number(age.fresh?.count || 0) === 0;
    },
    observation: () => `No posts were published in the last 30 days. Google gives no publishing schedule and does not reward posting for its own sake, but a site that has gone quiet can look neglected to the people who visit it.`,
    action: () => `Post at a pace you can keep up with real quality. IDA's guideline is about one useful post a month, such as an answer to a question customers ask you or a short job story.`,
  },

  // ─── SEO Health (Plugin) ──────────────────────────────────────────
  {
    id: "content.seo.avg_score",
    category: "seo-quality",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 6,
    appliesWhen: (c) => Number(c.plugin?.seoAgg?.seo?.avg_seo_score) > 0,
    observation: (c) => {
      const score = Math.round(Number(c.plugin?.seoAgg?.seo?.avg_seo_score || 0));
      if (score >= 80) return `Average Rank Math SEO score across the library is ${score}/100: strong on-page SEO discipline. Posts are well-optimized for title, meta, headings, and internal linking.`;
      if (score >= 60) return `Average Rank Math SEO score is ${score}/100: passable but with room to improve. Most of the gain comes from (1) giving every post a focus keyword, (2) using it in the first paragraph, and (3) linking each post to your related service pages.`;
      if (score >= 40) return `Average Rank Math SEO score is ${score}/100: significant on-page issues. Most posts are missing focus keywords, meta descriptions, or both. Fixing these gives search engines clearer information about each page.`;
      return `Average Rank Math SEO score is ${score}/100: critical on-page SEO gaps. Posts are going out without proper titles, descriptions or a focus keyword, which makes it harder for search engines and readers to tell what each post is about.`;
    },
  },
  {
    id: "content.seo.low_score_posts",
    category: "seo-quality",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 7,
    appliesWhen: (c) => {
      const detail = c.plugin?.seoDetail?.posts;
      return Array.isArray(detail) && detail.some((p: any) => Number(p.seo_score) > 0 && Number(p.seo_score) < 50);
    },
    observation: (c) => {
      const detail = c.plugin?.seoDetail?.posts || [];
      const low = detail.filter((p: any) => Number(p.seo_score) > 0 && Number(p.seo_score) < 50);
      return `${low.length} post${low.length === 1 ? " has" : "s have"} Rank Math SEO scores below 50. These are going out without the basics: the quickest fixes are usually a focus keyword, a description and a clear heading order.`;
    },
    action: () => `Sort posts by current search traffic, busiest first, and fix the low-scoring ones with the most visitors first, since they affect the most people.`,
  },

  // ─── Content Velocity (Pace) ──────────────────────────────────────
  {
    id: "content.velocity.pace_below_monthly",
    category: "velocity",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 5,
    appliesWhen: (c) => {
      const pace = c.plugin?.pace;
      return pace && Number(pace.posts_per_month || 0) < 1;
    },
    observation: (c) => {
      const pace = Number(c.plugin?.pace?.posts_per_month || 0);
      return `Publishing pace is ${pace.toFixed(1)} posts per month. Google gives no publishing schedule and says not to publish a lot of content just hoping some of it ranks. Post at the pace you can keep up with real quality; IDA's guideline is about one useful post a month.`;
    },
    action: () => `Set a recurring calendar block (for example the first Friday of every month) for writing one useful post, such as an answer to a question customers ask you or a short job story. A regular slot makes it easier to keep going.`,
  },
  {
    id: "content.velocity.pace_healthy",
    category: "velocity",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 3,
    appliesWhen: (c) => {
      const pace = c.plugin?.pace;
      return pace && Number(pace.posts_per_month || 0) >= 2;
    },
    observation: (c) => {
      const pace = Number(c.plugin?.pace?.posts_per_month || 0);
      return `Publishing ${pace.toFixed(1)} posts per month: a steady pace. Keep each post useful and accurate; the pace itself is not a ranking factor Google has confirmed.`;
    },
  },

  // ─── Content Decay (SE Ranking) ───────────────────────────────────
  {
    id: "content.decay.detected",
    category: "decay",
    kind: ["observation", "action"],
    dataSources: ["seo"],
    priority: 8,
    appliesWhen: (c) => Array.isArray(c.seoDecay?.decaying) && c.seoDecay.decaying.length > 0,
    observation: (c) => {
      const decay = c.seoDecay?.decaying || [];
      const biggest = decay[0];
      return `${decay.length} page${decay.length === 1 ? "" : "s"} dropped in rankings this period. ${biggest.url || `"${biggest.keyword}"`} fell from position ${biggest.priorPosition} to ${biggest.currentPosition}: a drop of ${biggest.change} places. Common reasons are that the information is out of date, that other sites now answer the question better, or that searches for the topic have changed.`;
    },
    action: () => `Review each page that dropped. Fix anything that is out of date, add what a reader would now expect, and link it to your current service pages. Show an "Updated" date only when you really changed the page. Check its position again after a few weeks.`,
  },
  {
    id: "content.decay.none",
    category: "decay",
    kind: "observation",
    dataSources: ["seo"],
    priority: 3,
    appliesWhen: (c) => c.seo?.connected === true && Array.isArray(c.seoDecay?.decaying) && c.seoDecay.decaying.length === 0,
    observation: () => `No content decay detected this period: your tracked pages are holding or improving positions. Continue the current content refresh cadence.`,
  },

  // ─── Engagement per Content Type ──────────────────────────────────
  {
    id: "content.engagement.high_traffic_low_engagement",
    category: "engagement",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 6,
    appliesWhen: (c) => {
      const pages = c.ga4?.topPages || [];
      return pages.some((p: any) => Number(p.views || p.pageviews || 0) > 100 && Number(p.bounceRate || 0) > 0.85);
    },
    observation: (c) => {
      const pages = (c.ga4?.topPages || []).filter((p: any) => Number(p.views || p.pageviews || 0) > 100 && Number(p.bounceRate || 0) > 0.85);
      const top = pages.sort((a: any, b: any) => Number(b.views || b.pageviews || 0) - Number(a.views || a.pageviews || 0))[0];
      return `${pages.length} page${pages.length === 1 ? "" : "s"} have 100+ views but >85% bounce rate. ${top.path || "(unknown)"} is the biggest: visitors arrive but leave immediately. Either the content doesn't match the search intent that brought them, or the above-fold experience is breaking the visit.`;
    },
  },
  {
    id: "content.engagement.services_low_traffic",
    category: "engagement",
    kind: ["observation", "action"],
    dataSources: ["ga4"],
    priority: 7,
    appliesWhen: (c) => {
      const pages = c.ga4?.topPages || [];
      const services = pages.find((p: any) => /services|service-areas?/i.test(p.path || ""));
      const home = pages.find((p: any) => p.path === "/" || /^\/?$/.test(p.path || ""));
      if (!services || !home) return false;
      const ratio = Number(home.views || home.pageviews || 0) > 0 ? Number(services.views || services.pageviews || 0) / Number(home.views || home.pageviews || 1) : 0;
      return ratio < 0.2 && Number(home.views || home.pageviews || 0) > 50;
    },
    observation: (c) => {
      const pages = c.ga4?.topPages || [];
      const services = pages.find((p: any) => /services|service-areas?/i.test(p.path || ""));
      const home = pages.find((p: any) => p.path === "/" || /^\/?$/.test(p.path || ""));
      const hv = Number(home?.views || home?.pageviews || 0);
      const sv = Number(services?.views || services?.pageviews || 0);
      const ratio = hv > 0 ? Math.round((sv / hv) * 100) : 0;
      return `Your /services page receives ${ratio}% of homepage traffic (${sv} of ${hv}). The services page is the natural next step from the homepage but it's not getting that handoff. Visitors are leaving without learning what you actually offer.`;
    },
    action: () => `Add visual service cards or a "What we do" section above the fold on the homepage that links directly to /services. Make the path obvious: visitors shouldn't have to find the services link in the nav.`,
  },

  // ─── Featured Pages ──────────────────────────────────────────────
  {
    id: "content.types.blog_vs_pages",
    category: "content-mix",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 4,
    appliesWhen: (c) => {
      const posts = Number(c.plugin?.seoAgg?.seo?.posts || 0);
      const pages = Number(c.plugin?.seoAgg?.seo?.pages || 0);
      return posts > 0 || pages > 0;
    },
    observation: (c) => {
      const posts = Number(c.plugin?.seoAgg?.seo?.posts || 0);
      const pages = Number(c.plugin?.seoAgg?.seo?.pages || 0);
      const total = posts + pages;
      if (total === 0) return "";
      if (posts === 0) return `Zero blog posts on the site (${pages} static pages). A site with only fixed pages has fewer ways to answer the questions customers search for. Consider a small blog with answers to common questions and short job stories.`;
      if (posts > pages * 5) return `Blog-heavy content profile (${posts} posts vs ${pages} pages). Strong for organic growth as long as posts are converting; verify the blog→contact path exists.`;
      return `${posts} blog posts + ${pages} static pages. Balanced content mix.`;
    },
  },

  // ─── Internal Linking ─────────────────────────────────────────────
  {
    id: "content.linking.homepage_orphans",
    category: "internal-linking",
    kind: "observation",
    dataSources: ["plugin"],
    priority: 5,
    appliesWhen: (c) => {
      const orphans = c.plugin?.risk?.orphan_pages;
      return Array.isArray(orphans) && orphans.length > 0;
    },
    observation: (c) => {
      const orphans = c.plugin?.risk?.orphan_pages || [];
      return `${orphans.length} page${orphans.length === 1 ? " is" : "s are"} orphaned: no internal links point to ${orphans.length === 1 ? "it" : "them"}. Google finds most pages by following links, so a page with no links to it is hard to find. Either link to it from related pages or, if it is not needed, remove it.`;
    },
  },

  // ─── Data Gaps ────────────────────────────────────────────────────
  {
    id: "content.gap.plugin_not_connected",
    category: "data-gaps",
    kind: ["observation", "action"],
    dataSources: ["plugin"],
    priority: 8,
    appliesWhen: (c) => c.plugin == null || (!c.plugin.wordCount && !c.plugin.age),
    observation: () => `IA Plugin is not connected or not yet reporting content telemetry. Without plugin data there's no visibility into content depth (word counts), freshness (age buckets), SEO scores, or publishing pace.`,
    action: () => `Install + activate the IA Plugin on the WordPress site. Once connected it auto-syncs content telemetry within 6 hours, lighting up the depth + freshness + SEO Content Intelligence rules.`,
  },
  {
    id: "content.gap.ga4_no_pages",
    category: "data-gaps",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 6,
    appliesWhen: (c) => Number(c.ga4?.summary?.totalSessions || 0) > 50 && !Array.isArray(c.ga4?.topPages),
    observation: () => `GA4 is reporting sessions but no page-level breakdown. Without per-page data there's no visibility into top entry pages, conversion paths, or page-specific bounce. Check that the page_view event is firing on every page.`,
  },

  // ─── Scale Warning ────────────────────────────────────────────────
  {
    id: "content.scale.low_volume",
    category: "scale",
    kind: "observation",
    dataSources: ["ga4"],
    priority: 3,
    appliesWhen: (c) => Number(c.ga4?.summary?.totalSessions || 0) < 100,
    observation: (c) => {
      const ses = Number(c.ga4?.summary?.totalSessions || 0);
      return `${ses} sessions this period: too thin for page-level engagement analysis. Treat the patterns here as hints, and look again once your site has more visits.`;
    },
  },
];
