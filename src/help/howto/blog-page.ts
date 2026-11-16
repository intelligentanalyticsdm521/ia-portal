import type { HelpTopic } from "./types";

// Words read 12 Nov 2026 from src/arion/sites/PostsHub.tsx (+ New post, the "Create your blog page first"
// popup, + New post's categories and tags from the blog page), src/design/ui/PostsGuide.tsx and
// src/design/postsGuide.ts (Set up with IDA: Basics, Look, Features, Review), src/design/ui/DesignBuilder.tsx
// (Set up with IDA | All settings on a selected Posts widget) and src/design/widgets/posts.ts (the 13 looks
// and the 14 panels). Approved mockups MOCKUP_POSTS_LANDING_FLOW_2026-11-11 and MOCKUP_BLOG_PAGE_GUIDED_2026-11-12.
// 17 Nov 2026 (D-ASK-IDA-POST-CATEGORY-MISROUTE, Gate B+): "Change a post's category or tag" and its
// troubleshooting, words read from PostsHub.tsx PostEditor (the title opens it; the right column's Publish,
// Landing page, Picture, Summary, Categories and Tags cards; NamesInput's chips with x and "Add a category,
// then Enter"; Update when the post is published) and TermsModal (Categories & tags: Rename, Delete).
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
    "change a post's category",
    "change the tag on a post",
  ],
  minutes: 7,
  updated: "2026-11-17",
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
        "Press Create your blog page. Website Studio opens on a new page called Blog with the Posts widget on it, and IDA's guide in the panel on the right. Until you have posts, the page shows Sample cards so you can see the look; they never go on your website.",
        "Basics: pick what it lists (Blog posts, Newsletter issues or Portfolio items), its Name (the page's heading and its name in your menu) and its Address. Press Next: the look.",
        "Look: click through the 13 looks; each one is your real page. IDA marks the one it suggests for your business and says why. Pick Light or Dark, and Simple, Classic or Bold. Use my brand colors and fonts puts your colors on it where they stay easy to read. Some looks turn on their usual extras (Archive the Subscribe bar, Horizon the Stats strip, Editorial and Broadsheet the Subscribe bar and Call to action) and IDA says so: press Keep it or Turn it off. Pick another look and extras you did not keep go back off.",
        "Features: IDA takes you through eight, one at a time, in the order they sit on the page: Heading band, Featured post, Filter bar, Post cards, Page numbers, Subscribe bar, Stats strip and Call to action. The one IDA is talking about has a purple outline on the page, and one that is off shows faded. Each has IDA's suggestion and why; press Turn it on or Skip. Its main settings show under it once it is on. Use all my suggestions sets all eight in one click.",
        "In Heading band, Write my heading gives three headings to pick from. It is the only part of the guide that uses AI, and the button says so; everything else IDA says is free.",
        "In Filter bar, add your categories (Add from your services makes one for each thing you do) and tags. Each category becomes a tab once it has posts. The bar shows only when two or more categories have posts; until then the preview shows sample categories so you can see it.",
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
      heading: "Steps: change, add or remove a post's category or tag",
      steps: [
        "Open Digital Presence → Website → Posts.",
        "Click the post's title in the list (Details on its row opens the same page). Edit opens only the post's words in Website Studio, so use the title.",
        "In the right column, below Summary, are Categories and Tags. Each one the post has is a chip with an x.",
        "To take one off, press the x on its chip (for example Newsletter).",
        "To add one, type its name in the box (Add a category, then Enter, or Add a tag, then Enter) and press Enter. A name you have used before is offered as you type; a new name is made for you.",
        "Scroll up and press Update in the Publish box (Publish when the post is not published yet; Save draft keeps it a draft).",
        "The change reaches your website the next time you publish: the Publish bar at the top of Posts.",
        "Landing page, in the same column, is the listing page the post belongs to (your blog or your newsletter, for example). Change it there when the post is on the wrong one.",
        "To rename a category or tag on every post at once, press Categories & tags at the top of Posts and press Rename beside it. Delete there takes it off every post and keeps the posts.",
        "IDA Advanced can make this change for you: on Ask IDA's full page, ask it (for example, move Issue 007 from Newsletter to The Intelligence Brief). It shows you the change and does nothing until you press Allow once.",
      ],
    },
    {
      heading: "Troubleshooting: post categories and tags",
      steps: [
        "Can't find where to change the category? On Digital Presence → Website → Posts, click the post's title, not Edit. Edit opens only the post's words in Website Studio; the title opens the page with Categories and Tags in the right column, below Summary.",
        "The new category or tag is not on the post? Type the name and press Enter so it becomes a chip, then press Update (or Publish) in the Publish box. Going back to All posts without Update keeps the old ones.",
        "The website still shows the old category? The change reaches your website when you publish. Press Publish now on the Publish bar at the top of Posts.",
        "Still not right? Press Open a support ticket. It is filled in with your question and your business.",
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
