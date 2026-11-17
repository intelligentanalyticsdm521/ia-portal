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
// The filter bar's topic pages (D-POSTS-FILTER-TABS-PAGE-ONLY, 17 Nov 2026) read from src/arion/sites/postPages.ts
// (Listing) and the Filter bar and Pagination panels in src/design/widgets/posts.ts. The Query picker (approved mockup
// MOCKUP_POSTS_QUERY_PICKER_2026-11-17) read from src/design/ui/PostsQueryPicker.tsx and src/design/postsQueryPicker.ts.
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
      asks: ["change the category on a post", "where do I change the category on my post", "add a tag to a blog post"],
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
      heading: "Where your newsletter sign-ups go",
      asks: ["where do my newsletter sign-ups go", "who signed up on my website", "where do subscribers from my blog go"],
      text: [
        "A contact you deleted is not used again: they come back as a new contact.",
        "Your visitor stays on your page and sees your Thank-you words. When After signing up, go to has an address, they go there.",
      ],
      steps: [
        "Everyone who signs up in the Subscribe bar goes to your SPARK contacts (CRM & Marketing → CRM → Contacts): a new contact, or the one you already have with that email. A sign-up says yes to your marketing email, so they can get your newsletter.",
        "They join the SPARK list named in the Subscribe bar's setting SPARK list (the tag sign-ups get). When none of your lists has that name, they get a tag with that name instead, so you can still find them.",
        "To see who signed up, open CRM & Marketing → CRM → Lists and click that list (for example Newsletter), or open CRM & Marketing → CRM → Contacts and look for the tag.",
        "To change the list, open Digital Presence → Website → Pages, press Edit on the page, click the posts on the page, and in All settings → Subscribe bar type the list's name in SPARK list (the tag sign-ups get). Publish the page again.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with my website sign-up form",
      asks: ["I'm having problems with my website sign-up form", "my subscribe box sends people to an error page"],
      steps: [
        "The visitor left your website after signing up: publish the page again from Digital Presence → Website → Pages, so it gets the newest sign-up script. Then sign up once yourself to check: you stay on the page and see your Thank-you words.",
        "The sign-up is not on your list: check the list's name in the Subscribe bar's SPARK list setting matches a list on CRM & Marketing → CRM → Lists. A name with no list gives a tag of that name instead.",
        "A sign-up shows as spam: a robot check stops very fast or repeated sends. Wait a moment and send it once.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer. Say which page the form is on and when you signed up.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The Stats strip counts its numbers when you publish (posts, posts this month, topics, days publishing). A number that is not counted yet, like subscribers or views, is left out; it is never made up.",
        "Posts per page sets how many show on the blog page; page 2 and on are made for you at publish, in the same look, on any page whose posts show page numbers or Load more. Load more shows the next ones on the same page.",
        "A Posts widget on any other page (your home page, for example) can use a look too: click it and pick one under Look (skin), or use Set up with IDA.",
      ],
    },
    {
      heading: "Choose which posts a page shows",
      steps: [
        "Open the page in Website Studio (Digital Presence → Website → Pages, then Edit) and click the posts on the page. In All settings, open Query.",
        "Show posts from: pick the landing page whose posts this page shows (each is listed with its address), or Every landing page.",
        "Include: press + Add. In the pop-up, pick Both, Categories or Tags, type to find one, tick as many as you like (Select all shown ticks every one in the list; each shows how many posts it has), then press Add selected. Empty means every post on the landing page.",
        "Leave out: press + Add and tick the categories and tags this page should never show, then Add selected. Press × on a chip to take it off.",
        "A post shows when it has: Any of the included pieces (the usual choice), or All of the included pieces (only posts that have every one).",
        "Read the line under it: This page will show about so many posts, in their order, so many per page. Press Save, then Publish now.",
      ],
      text: [
        "A category you make later is not added to any page by itself: a page with an Include shows only what it names, so add the new one here when you want it on the page. A page with Include empty shows every post on its landing page, new categories too.",
        "The filter bar's tabs and their topic pages hold only the posts the Query lets through.",
      ],
    },
    {
      heading: "Troubleshooting: the wrong posts on a page",
      steps: [
        "A post is missing: open the page in Website Studio, click the posts, and in All settings, Query, check Show posts from is the landing page the post is on (or Every landing page), that Include names one of its categories or tags (or is empty), and that Leave out names none of them.",
        "Too few posts: A post shows when it has All of the included pieces shows only posts with every one; set it to Any of the included pieces.",
        "A new category's posts do not show: a page with an Include shows only what it names. Press + Add under Include and tick the new category.",
        "Posts from another landing page show: set Show posts from to this page's landing page instead of Every landing page, then press Publish now.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Filter bar: your posts by topic",
      text: [
        "The filter bar is the row of category tabs over your posts: All, then one tab for each category that has posts. Turn it on in Website Studio: click the posts on the page, open All settings, and in the Filter bar group turn on Show the filter bar. Most tabs shown sets how many sit in the row; the rest go under the More topics button (Words on the button for the rest sets its words).",
        "On your published website each tab opens that topic's own pages: every post in that category, Posts per page at a time, with page 1, 2 and on (for example /news/category/tips/). The tab you are on is lit, and All takes you back to the first page. Page 2 and on, and every topic page, keep the same look and the same filter bar, with the page numbers (back to page 1, each page, and on to the next) even when More posts is None.",
        "A tab only holds the posts the block's Query lets through (Show posts from, Include and Leave out): a block on one landing page shows that landing page's posts, never another one's.",
        "A Link to all posts (in the Pagination group of All settings) that points at a blog page, like Older articles going to /blog/page/2/, takes you to the next page of the list you are on, so you stay on the same look and topic. It is left off the last page.",
        "In Website Studio the tabs show and hide the posts on the page, so you can try them; the topic pages are made when you publish. They are kept out of search; your site's own category pages (/category/...) are the ones search shows.",
      ],
    },
    {
      heading: "Troubleshooting: the filter bar",
      steps: [
        "A tab shows only a few posts: the topic pages are made when you publish. Press Publish now (Digital Presence → Website → Pages), then reload the page and click the tab again.",
        "No filter bar on the page: it shows only when two or more categories have posts. Give your posts their categories (Digital Presence → Website → Posts, open the post, Category), then press Publish now.",
        "A post is missing from its tab: check that the post is published and has that category, and that the Posts block's Query lets it through (Show posts from is the landing page the post is on, or Every landing page; Include names it or is empty; Leave out does not name it).",
        "The filter bar is gone on another page: each Posts block has its own settings. Click the posts on that page in Website Studio, open All settings, turn on Show the filter bar in the Filter bar group, then press Publish now.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): words read from src/arion/sites/PostsHub.tsx.
    {
      heading: "Steps: make, change or delete a landing page for your posts",
      asks: ["how do I add a second blog to my website", "how do I rename my blog page", "how do I delete a posts landing page"],
      steps: [
        "Open Digital Presence → Website → Posts. Landing pages, near the top, lists the pages your posts live on (a blog, a newsletter or a portfolio), each with Edit, Show its posts and View.",
        "To make one, press New landing page. Type its Name (for example Lawn Tips), check its Address on your website, pick the Kind (Blog, Newsletter or Portfolio), add A line about it if you like (it shows at the top of the landing page), and press Save. It says the page is ready at its address: write its first post with New post.",
        "If New landing page is grey, your plan's landing pages are all in use: every ARION plan has 1, Pro has 3 and Business has 5.",
        "To rename one or change its address, press Edit on its row (Edit landing page opens), change it and press Save.",
        "To delete one, press Edit on its row, press Delete, then Yes, delete.",
        "This is a landing page for posts on your website. A landing page for an offer or an ad, with its own form, is made in CRM & Marketing → Capture → Landing Pages. An ordinary page of your website is made in Digital Presence → Website → Pages.",
      ],
    },
    {
      heading: "Steps: move a post to the trash, bring it back, or find a draft",
      asks: ["how do I delete a blog post", "how do I restore a deleted post", "where are my draft posts"],
      steps: [
        "Open Digital Presence → Website → Posts.",
        "To remove a post, press Trash on its row. It says the post is in the trash: it comes off your website the next time you publish (the Publish bar at the top of Posts).",
        "To bring it back, press the Trash filter above the list (beside Published and Drafts), then Restore on the post.",
        "Drafts shows the posts that are not published yet. To take a published post off your website without deleting it, click its title, press Save draft in the Publish box, and publish your website again.",
        "Landing page (Every landing page, or one of them) and Search posts, above the list, narrow it down.",
      ],
    },
    {
      heading: "Steps: add, rename or delete a category or tag for every post (Categories & tags)",
      asks: ["how do I rename a blog category", "how do I delete a tag from all my posts", "where do I manage post categories"],
      steps: [
        "Open Digital Presence → Website → Posts and press Categories & tags at the top.",
        "Categories and Tags each have their own list. To add one, type its name in New category (or New tag) and press Add.",
        "To rename one on every post at once, press Rename beside it, type the new name and press Save.",
        "To delete one, press Delete beside it, then confirm on Delete?. It comes off every post; the posts themselves are kept.",
        "The change reaches your website the next time you publish.",
        "These are the categories and tags of your website's posts. The categories of the services you sell are Invoicing & Administration → Products & Services → Categories, the categories of your bank lines are in Ledger & Reporting → Ledger → Inbox, and tags on contacts are in CRM & Marketing → CRM → Contacts.",
      ],
    },
  ],
};
