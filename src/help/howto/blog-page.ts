import type { HelpTopic } from "./types";

// Words read 12 Nov 2026 from src/arion/sites/PostsHub.tsx (+ New post, the "Create your blog page first"
// popup, + New post's categories and tags from the blog page), src/design/ui/PostsGuide.tsx and
// src/design/postsGuide.ts (Set up with IDA: Basics, Look, Features, Review), src/design/ui/DesignBuilder.tsx
// (Set up with IDA | All settings on a selected Posts widget) and src/design/widgets/posts.ts (the 13 looks
// and the 14 panels). Approved mockups MOCKUP_POSTS_LANDING_FLOW_2026-11-11 and MOCKUP_BLOG_PAGE_GUIDED_2026-11-12.
export const TOPIC: HelpTopic = {
  id: "blog-page",
  group: "arion",
  title: "Set up your blog page with IDA",
  short: "Your blog page",
  answer:
    "Your blog page is where your posts live on your website. You make it from {path}: + New post with no blog page asks you to create it first, and Website Studio opens on it with IDA's guide. The page holds your posts in one of 13 looks, with the features you turn on, and every post wears the same look.",
  learn: "To learn how to set up or change your blog page:",
  path: ["Digital Presence", "Website", "Posts"],
  open: { label: "Open Posts", route: "/app/services/arion_website_posts" },
  tour: ["arion.arion_website_posts", "arion.arion_website_pages"],
  selfGuided: ["arion.arion_website_posts"],
  asks: [
    "how do I make a blog page",
    "create a blog page",
    "set up my blog",
    "new post does nothing",
    "why can't I write a post",
    "change the look of my blog",
    "blog layout",
    "add a subscribe box to my blog",
    "featured post on my blog",
    "blog categories as tabs",
    "stats on my blog page",
    "set up with ida",
  ],
  minutes: 7,
  updated: "2026-11-13",
  sections: [
    {
      heading: "What your blog page is",
      text: [
        "Every post lives on a blog page: a page of your website that lists your posts (a blog, a newsletter or a portfolio). Every ARION plan has 1 blog page; Pro has 3 and Business 5.",
        "The blog page is a normal page of your website, built in Website Studio. On it is a Posts widget that draws your posts in one of 13 looks (Signal, Spotlight, Dispatch, Stream, Sidebar, Showcase, Atlas, Horizon, Archive, Edition, Editorial, Magazine and Broadsheet), each light or dark and Simple, Classic or Bold.",
        "Each post's own page wears the blog's look: the steps back to the blog at the top, its categories, date, author and read time, the post, its tags, buttons to share it, who wrote it, more posts beside it and three more under it.",
      ],
    },
    {
      heading: "Steps: create your blog page with IDA",
      steps: [
        "Open Digital Presence → Website → Posts and press + New post. With no blog page yet, a box says Create your blog page first.",
        "Press Create your blog page. Website Studio opens on a new page called Blog with the Posts widget on it, and IDA's guide in the panel on the right. Until you have posts, the page shows Sample cards so you can see the look, with titles about the services on your website; they never go on your website.",
        "Basics: pick what it lists (Blog posts, Newsletter issues or Portfolio items), its Name (the page's heading and its name in your menu) and its Address. Press Next: the look.",
        "Look: click through the 13 looks; each one is your real page. IDA marks the one it suggests for your business and says why. Pick Light or Dark, and Simple, Classic or Bold. Use my brand colors and fonts puts your colors on it where they stay easy to read. Some looks turn on their usual extras (Archive the Subscribe bar, Horizon the Stats strip, Editorial and Broadsheet the Subscribe bar and Call to action) and IDA says so: press Keep it or Turn it off. Pick another look and extras you did not keep go back off.",
        "Features: IDA takes you through eight, one at a time, in the order they sit on the page: Heading band, Featured post, Filter bar, Post cards, Page numbers, Subscribe bar, Stats strip and Call to action. The one IDA is talking about has a purple outline on the page, and one that is off shows faded. Each has IDA's suggestion and why; press Turn it on or Skip. Its main settings show under it once it is on. Use all my suggestions sets all eight in one click.",
        "In Heading band, Write my heading gives three headings to pick from. It is the only part of the guide that uses AI, and the button says so; everything else IDA says is free.",
        "In Filter bar, add your categories (Add from your services makes one for each service on your website) and tags. Each category becomes a tab once it has posts. The bar shows only when two or more categories have posts; until then the preview shows sample categories so you can see it.",
        "In Subscribe bar, pick the SPARK list sign-ups go to, or press Make a \"Blog subscribers\" list.",
        "Review: the whole page and a list of what is on and off, each with Change. Press Create blog page. The page gets its address, joins your menu, and your categories and tags are made.",
        "Press Back to your post. + New post opens on your new blog page, and its categories and tags are offered under Category and Tags, one click each.",
        "Publish now on Digital Presence → Website → Posts (or Pages) puts the blog page on your live website.",
      ],
    },
    {
      heading: "Change it later",
      steps: [
        "Open Digital Presence → Website → Pages and press Edit on your blog page. Website Studio opens on it.",
        "Click the posts on the page. The panel on the right shows Set up with IDA and All settings.",
        "Set up with IDA runs the guide again on the choices you have now. In Review, press Save these choices to the blog page.",
        "All settings shows every setting in 14 groups: Layout, Query, Filter bar, Colors, Post fields, Portfolio fields, Featured post, Hero (heading band), Subscribe bar, Stats strip, Footer call to action, Pagination, Card and Typography. A setting that only matters with another one on shows once that one is on.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The Stats strip counts its numbers when you publish (posts, posts this month, topics, days publishing). A number that is not counted yet, like subscribers or views, is left out; it is never made up.",
        "Posts per page sets how many show on the blog page; page 2 and on are made for you at publish, in the same look. Load more shows the next ones on the same page.",
        "A Posts widget on any other page (your home page, for example) can use a look too: click it and pick one under Look (skin), or use Set up with IDA.",
      ],
    },
  ],
};
