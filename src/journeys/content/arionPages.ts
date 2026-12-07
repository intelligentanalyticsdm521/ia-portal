// arionPages.ts — teaching copy for every page in the ARION nav, in nav order.
//
// One entry per nav key. Voice: a consultant walking you down the menu —
// what this page is FOR, and the one thing that matters on it. Tight on
// purpose: 46 pages at 1-2 sentences each is a ~7 minute walk, which is the
// target. A page that needs more gets `onPage` stops instead of a longer
// paragraph.
//
// Keys must match SubNav item keys exactly; pageGuide.ts reports any nav page
// missing an entry rather than shipping filler.
import type { PageContentMap } from "../pageGuide";
import { BRAND } from "../../config/brand";
import { MANAGER_NAMES } from "../../lib/managerNames";

export const ARION_PAGES: PageContentMap = {
  // ── Dashboard ───────────────────────────────────────────────────────────
  arion_dashboard: {
    title: "Your website at a glance",
    body:
      // D-PREWALK-DP-STEP-T1 (29 Nov 2026): the Tour card shows whole sentences up to 60 words (lib/tourWords.ts),
      // so the four tabs are named in the first sentences, not after the 60th word where the card cut them off.
      "Start here: how your website and listings are doing, in four tabs: Overview, Search, Hosting and Connections. Pick the website in the bar at the top. Overview has your Trend Score and Visits, Users, Search clicks and Avg position; Search the Console and SEO cards; Hosting the Hosting card and how many sites you have; Connections what is left to connect, counted in the tab's name, and the six connections. Everything below in the menu is the detail behind one of these numbers.",
    onPage: [
      {
        title: "The site you're working on",
        body: "The domain, when it was created, and when it last changed. Run more than one site and you switch between them here: everything on screen then refers to that site.",
        targetSelector: '[data-tour="site-domain"]',
        placement: "bottom",
      },
      {
        // ARION pack 2 (D-ARION-G) replaced this step. It used to point at a
        // WP Admin button and say "if you remember one button here, make it
        // this one" — and that button is IA staff only now, so the step was
        // about to point a client at something they cannot see.
        title: "Where you actually change your website",
        body: "Everything you edit lives under Website. Pages is where you write and publish a page, Posts is your blog, Menus is what people click to get around, and Brand & Layout holds your colors, text styles, header and footer. You never sign in anywhere else: this is the whole of it.",
        // The Website row of the menu (what the words name). It pointed at the Pages row, which is folded
        // away inside Website on the Dashboard, so nothing was lit (fifth pre-walk pass, 27 Nov 2026).
        targetSelector: '[data-subnav-header="website"]',
        placement: "right",
      },
      {
        // RR-a4.2 (28 Nov 2026): four tabs switch the pane.
        title: "Four tabs",
        body: "Overview, Search, Hosting and Connections. Connections shows in its name how many connections are still to do, and reads just Connections once there are none.",
        targetSelector: '[data-tour="arion-dashboard-tabs"]',
        placement: "bottom",
      },
      {
        title: "Your scores, one click away",
        body: "On Overview: ARION " + BRAND.platformShortName + " Insights at a glance, your ARION Trend Score and what it is made of. Open Insights goes to your scores and every report; ARGUS opens the Business Pulse across all your products.",
        targetSelector: '[data-tour="arion-insights-glance"]',
        placement: "bottom",
      },
      {
        title: "Workflows for your website",
        body: "Steps that run on their own when something happens on your website: a form is sent, a review comes in, a page is published. They are built in the one Workflow Builder, and this opens it showing ARION's. A step your plan does not include shows the plan it needs.",
        targetSelector: '[data-tour="arion-dashboard-workflows"]',
        placement: "top",
      },
    ],
    // Self Guided for "ARION basics" (Help, 31 Oct 2026): look, then walk to Pages. Nothing is changed.
    doIt: [
      {
        targetSelector: '[data-tour="site-domain"]',
        advance: "next",
        waitForMs: 6000,
        title: "This is the website you are working on",
        body: "Its address, when it was made and when it last changed. If you have more than one website, switch here first: every page in Digital Presence then shows that one.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="arion-insights-glance"]',
        advance: "next",
        waitForMs: 6000,
        title: "How your website is doing",
        body: "Your ARION Trend Score, then Visits, Users, Search clicks and Avg position. Search holds the Console and SEO cards, Hosting the Hosting card, Connections what is left to connect. Website Analytics in the menu has the detail on your traffic.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="arion-dashboard-tab-connections"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Connections",
        body: "Press Connections. It shows what is left to connect (each with its button) and the six connections.",
        placement: "bottom",
      },
      {
        targetSelector: "a[href='/app/services/arion_website_pages']",
        advance: "click",
        waitForMs: 4000,
        title: "Now open Pages",
        body: "Click Pages under Website in the menu. That is where your website's pages are built and changed.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="pages-new"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where pages are built",
        body: "+ New page sets up a new page and opens it in Website Studio; Edit on a page opens that page there. Nothing reaches your website until you press Publish now. Help's How To has this section written out step by step (Read it). You can stop here.",
        placement: "bottom",
      },
    ],
  },

  // ── Website ─────────────────────────────────────────────────────────────
  arion_website_overview: {
    body:
      "The health of the site itself: is it up, is it fast, is the certificate valid, is the plugin talking to us. When someone says \"my website is broken\", this is the first page to open. Update my whole site with AI, at the top, makes a new version of every page.",
    // Update my whole site with AI and the website interview (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06,
    // approved 6 Nov 2026). Words read from src/arion/build/WebsiteAiUpdate.tsx, WebsiteBuildWizard.tsx
    // and ArgusInterviewPanel.tsx.
    onPage: [
      {
        title: "Update my whole site with AI",
        body: "Opens the same steps a new website is built with, filled in from your Business Profile: check your business details, answer a few questions from IDA on the side, pick your pages (the Shop comes with ARION Pro), then Check and build reads back the website it will build. Build the new version replaces your website's pages; the version you have now is kept, and Versions in Website Studio puts it back.",
        targetSelector: '[data-tour="website-ai-update"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Build or update your website with AI" (Help). Opens the steps and ARGUS,
    // then goes Back to Overview: it never presses Build the new version.
    doIt: [
      {
        targetSelector: '[data-tour="website-ai-update"]',
        advance: "click",
        waitForMs: 8000,
        title: "Update my whole site with AI",
        body: "Press Update my whole site with AI. The steps open here, filled in from your Business Profile. Nothing changes on your website until you press Build the new version at the end, and this practice stops before that.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-testid="build-step-business"]',
        advance: "next",
        waitForMs: 8000,
        title: "Check your business details",
        body: "Your business name, what you do, your services (one per line), where you work, phone, email and the rest come from your Business Profile. Fix anything that is wrong; what you change is saved back to it. Press Next on this tip when you have looked.",
        placement: "top",
      },
      {
        targetSelector: '[data-testid="build-next"]',
        advance: "click",
        waitForMs: 6000,
        title: "Next opens IDA",
        body: "Press Next at the bottom of the form. IDA opens on the side (the whole screen on a phone) and asks only what changes your website and is not already answered.",
        placement: "top",
      },
      {
        targetSelector: '[data-testid="build-argus"]',
        advance: "next",
        waitForMs: 20000,
        title: "One question at a time",
        body: "Pick a quick answer or type your own and press Send. The top line says Question 1 of about 6, and Skip the rest and build with what you have stops the questions. When IDA is done it shows Here's what I learned: Change something, or Looks right to go on. If ARGUS cannot be reached it says so, and Continue without questions goes on. Press Next on this tip.",
        placement: "left",
      },
      {
        targetSelector: '[data-testid="website-ai-update-back"]',
        advance: "click",
        waitForMs: 6000,
        title: "Back to Overview",
        body: "The rest is Brand, Look, Pages (with the Shop and Your shop products on ARION Pro) and Check and build, where Here's the website I'll build reads back every page and what it says about you. This practice builds nothing: close ARGUS if it is open, then press Back to Overview. Your answers so far are kept in this browser.",
        placement: "bottom",
      },
    ],
  },
  arion_website_pages: {
    body:
      "Every page on your website, and the one place to change what they say. + New page sets up a new page (its name, address, search words, share picture, parent page, and its own header and footer if it should not have the usual ones), then Start your page shows the page templates: pick one or Start from an empty page, and Website Studio opens on it. Each row's Edit opens that page in Website Studio; the Header / footer column says which ones each page gets (they are made in Brand & Layout). Publish now sends your website live; only the files that changed are sent.",
    onPage: [
      {
        title: "+ New page",
        body: "Sets up a new page first: its name, address, search words, share picture, parent page, header and footer. Next: choose a template, or Start from an empty page. Website Studio then opens on the new page.",
        more: "The fields: Page name (the Address, Search title and Search description fill in from it; the counters go to 60 and 160), Share picture, Parent page, Header and Footer (Whatever fits this page, or one for this page only), Show this page in search engines and Add it to the menu, with how it can look on Google. Next: choose a template shows only page templates (Home, About, Services, Contact, Landing / offer, Gallery, Blog list and Your templates).",
        targetSelector: '[data-tour="pages-new"]',
        placement: "bottom",
      },
      {
        title: "Edit a page",
        body: "Edit opens that page in Website Studio, and only that page. Its header and footer show greyed at the top and bottom because they are shared: Edit header and Edit footer open them in their own Studio. Ask IDA, in its top bar, writes words or makes a picture for the page. Back returns to this list. Pages, next to the Page box, lists every page: Rename, Duplicate, Move up, Move down, Set as home and Delete, which asks first and says how many menu links go with the page (for example, Its 2 menu links will be removed too). On a WordPress website not built in Website Studio yet, a page's name opens it in the same Website Studio: Sections at the top of the widgets, This page on the right (Preview on your website, Page settings, Ask IDA to change this page), Save draft and Publish. In the Studio: Tabs hold widgets (click a tab's title on the page, then drop widgets into it); a Heading can Highlight some of its words in a gradient or a color; a background can be a Radial gradient with Glows over it; Advanced, Motion effects has an Ambient effect (Shimmer, Glow pulse, Float, Gradient drift or Border shine, Subtle or Bold) that keeps playing; Site settings has Brand kit for this site, for a website that is a second brand; and a header stays in one row on a phone with the section's On a phone set to Keep them in one row, while a button's Also show it in the phone menu keeps a hidden Log in reachable.",
        targetSelector: '[data-tour="pages-row-edit"]',
        placement: "left",
      },
      {
        title: "Publish",
        body: "Sends your website, the pages built in Website Studio and your posts, to your live website, each page with its own header and footer, with its sitemap, robots.txt and llms.txt (a plain summary for AI tools). Nothing goes live until you press Publish now, and it says which version went out. A line under it says whether your sitemap went to Google and Bing and how many changed pages went to IndexNow, or what was not sent and why. If a page holds a widget this version of Website Studio cannot publish, the publish still goes ahead and says Published with a problem, naming the page and the widget, because that spot is empty on your live website.",
        targetSelector: '[data-tour="site-publish-bar"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Build a web page" (Help; updated 6 Nov 2026 for + New page and Edit).
    // Opens a page, adds a heading and takes it back out; never makes a page and never presses Publish now.
    doIt: [
      {
        targetSelector: '[data-tour="pages-new"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where a new page starts",
        body: "+ New page sets up the page first (name, address, search words, share picture, parent page, its header and footer), then Next: choose a template, then Website Studio opens on it. This practice does not make a page: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="pages-row-edit"]',
        advance: "click",
        waitForMs: 8000,
        title: "Open a page in Website Studio",
        body: "Press Edit on any page. Website Studio opens on exactly that page, from your account, in your brand colors and fonts. If it asks Move it to your account, press Move it to your account.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ds-region-header"]',
        advance: "next",
        waitForMs: 6000,
        title: "Its header, shared",
        body: "The page's header shows greyed at the top (and its footer at the bottom) because every page that uses it shares it. Edit header opens it in its own Studio; this practice does not press it. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-widget-search"]',
        advance: "input",
        waitForMs: 6000,
        title: "Search widgets",
        body: "Type heading here. The list on the left shows only the widgets with that name; a widget with a plan badge is not on your plan, and clicking it says which plan has it.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="ds-widgets"]',
        advance: "click",
        waitForMs: 6000,
        title: "Add a widget",
        body: "The left side is the list of widgets. Type heading in Search widgets, then click Heading: it goes onto the page. New sections are added on the page itself, with + Add section under the last section.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="ds-panel-delete"]',
        advance: "next",
        waitForMs: 6000,
        title: "Its settings, and Delete",
        body: "The new heading is selected: its settings are on the right in Content, Style and Advanced. This trash deletes it (so do the trash on its bar on the page, right-click Delete, and the Delete key). This practice does not press it: press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ds-undo"]',
        advance: "click",
        waitForMs: 4000,
        title: "Take it back out",
        body: "Press Undo. The heading goes away. Undo and Redo (or Ctrl+Z) work for every change you make here; the trash on a selected widget, or the Delete key, deletes it.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-page-structured"]',
        advance: "next",
        waitForMs: 6000,
        title: "What this page is, for search engines",
        body: "With nothing selected, This page holds the page's search fields. Structured data, What this page is: Service, Software product, About, Contact, Articles or Nothing extra (a Service has its name, the area it serves and who it's for), and Show when this page was last updated. Your phone, hours and profiles for search engines are in Site settings, Business details for search. This practice changes nothing here: press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ds-account-state"]',
        advance: "next",
        waitForMs: 6000,
        title: "Saved to your account",
        body: "Every change saves to your account by itself a moment later: this box says Saving…, then Saved to your account (your page is back as it was, and that is saved too). Saved in this browser only means your account did not answer; it goes up on the next save that works. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-ask-argus"]',
        advance: "next",
        waitForMs: 6000,
        title: "Ask IDA",
        body: "Ask IDA, in the top bar, writes words or makes a picture for you: say what you want, then Write words (pick one of the options; it replaces the words in the selected heading or text, or adds a new Heading) or Make a picture (it goes into the selected Image, or a new Image, and is kept in your library). It uses your AI and agent usage, and it waits until your plan is checked. This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-pages-open"]',
        advance: "next",
        waitForMs: 4000,
        title: "Pages, and deleting one",
        body: "Pages lists every page of your website with Rename, Duplicate, Move up, Move down, Set as home and Delete. Delete asks first and says how many menu links go with the page (for example, Its 2 menu links will be removed too): every link to it in your menus, headers and footers is taken out, so your website has no dead links. This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-versions"]',
        advance: "next",
        waitForMs: 4000,
        title: "Versions",
        body: "Versions lists your last saves, newest first, and Restore puts your website back to one of them (the one you had stays in the list). This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-back"]',
        advance: "click",
        waitForMs: 4000,
        title: "Back to your pages",
        body: "Press Back. You are back on Pages. Nothing went to your website: your website only changes when you press Publish now.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="site-publish-bar"]',
        advance: "next",
        waitForMs: 6000,
        title: "Publish is your step",
        body: "When your pages are ready, Publish now sends them live and tells Google, Bing and IndexNow; the line under it says what was sent. This practice stops here and does not press it.",
        placement: "bottom",
      },
    ],
  },
  // 12 Nov 2026: Create staging does it all in one click for a Website Studio website (static or
  // WordPress): the copy, staging.<domain>, HTTPS, the first publish, then Preview and Copy link.
  arion_website_staging: {
    title: "Staging: a copy of your website to try changes on and share",
    body:
      "A copy of your website with its own address (staging. in front of your domain). Try the redesign, break it, try again, send the link to your client, then push it live when you are happy. Your live website is not touched until you push. Staging is for websites built in Website Studio.",
    onPage: [
      {
        title: "One click sets it all up",
        body: "Create staging copies your website, makes its address on your hosting, turns on HTTPS, publishes the first version and gives you the link. Each step shows here as it runs. If one does not work it says why, and Retry carries on from there.",
        targetSelector: '[data-tour="staging-create"]',
        placement: "bottom",
        whenMissing: "This website already has staging, so Create staging is not shown. Press Next.",
      },
      {
        title: "Your staging address",
        body: "Preview opens staging in a new tab. Copy link copies its address so you can send it to your client. Anyone with the link can see it; search engines are told not to list it.",
        targetSelector: '[data-tour="staging-address"]',
        placement: "bottom",
        whenMissing: "The staging address shows here once staging is set up. On a staging made before this, press Set up staging address.",
      },
      {
        title: "Publish to staging",
        body: "After you change staging in Website Studio, Publish to staging sends the changes to the staging address. Push to production (at the top) then puts staging on your live website.",
        targetSelector: '[data-tour="site-publish-bar"]',
        placement: "top",
        whenMissing: "Publish to staging shows once staging is set up.",
      },
    ],
  },

  // ── Hosting ─────────────────────────────────────────────────────────────
  arion_hosting_overview: {
    body:
      "Whether your website is up: Status, Uptime this month, the Security certificate, CDN, Storage and your Domain. Mostly you'll never touch this; it's here for when you need to prove something to a developer.",
  },
  arion_hosting_domain_dns: {
    body:
      "Your domain name and its DNS records. Two things matter here: the registration does not run out (Domain renewal) and the records are right (DNS health). The security certificate is on Hosting, Overview. An expired certificate shows every visitor a security warning, which costs you more than a slow month of SEO.",
  },
  arion_hosting_backups: {
    title: "Backups: the page that makes everything else safe",
    body:
      "Your website is backed up for you. A website built in Website Studio keeps every publish, and Restore on Website, Staging puts an earlier one back. For a WordPress website, a backup is put back for you. Look at this once so you believe it: the reason most owners never touch their own website is fear of breaking it permanently. You can't.",
  },

  // 16 Nov 2026: Hosting > Mailboxes (item 7.7, knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html;
  // words read from src/arion/pages/hosting/HostingMailboxes.tsx and src/lib/mailboxesApi.ts). The practice
  // opens Add mailbox and stops before Make mailbox, which makes a real mailbox on the business's domain.
  arion_mailboxes: {
    title: "Mailboxes: email on your own domain",
    body:
      "Business email on your own domain, like info@ or sales@. Your plan includes some (Standard 1, Pro 3, Business 10; on Free your own domain brings one), and more can be added on Plan & Pricing > Add-ons. Each mailbox shows its size and how many emails it sends a day.",
    onPage: [
      {
        title: "Your mailboxes and how many you have",
        body: "The top line says how many of your plan's mailboxes are used. Add mailbox makes a new one. When every mailbox is in use, it says so with a link to add another on Plan & Pricing > Add-ons.",
        targetSelector: '[data-tour="mailboxes-header"]',
        placement: "bottom",
      },
      {
        title: "Ready, or IDA is setting this up",
        body: "Ready means you can use it now: New password sets a new one (shown once), Remove deletes it. IDA is setting this up means a step on our side is not done yet; you do not need to do anything, and it turns Ready by itself.",
        targetSelector: '[data-tour="mailboxes-table"]',
        placement: "top",
        whenMissing: "The list shows once you have a mailbox.",
      },
      {
        title: "Your domain's email records",
        body: "The records your domain needs so mail reaches these mailboxes and is trusted. Where IDA looks after your domain, IDA adds them for you. If your mail goes somewhere else today, nothing moves until you press Switch my mail here.",
        targetSelector: '[data-tour="mailboxes-records"]',
        placement: "top",
        whenMissing: "Email records show once your domain is connected.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="mailboxes-add"]',
        advance: "click",
        waitForMs: 8000,
        title: "Add mailbox",
        body: "Press Add mailbox. If every mailbox in your plan is in use, it says so here with a link to add another.",
        placement: "bottom",
        whenMissing: "Add mailbox shows once your own domain is connected to your website.",
      },
      {
        targetSelector: '[data-tour="mailbox-form"]',
        advance: "next",
        waitForMs: 6000,
        title: "Name the mailbox",
        body: "Type the part before the @ (for example info or sales) and, if you like, the name people see when you write to them. Make mailbox makes it for real and shows its password once, so this practice stops here: press Cancel, then Next.",
        placement: "bottom",
        whenMissing: "The form shows after Add mailbox when your plan has a mailbox left.",
      },
    ],
  },

  // ── Moved by the 22 Oct 2026 navigation: Security (Hosting), Site speed (Website Analytics), Media (Website) ──
  arion_website_security_overview: {
    title: "Security: scans, sign-in protection, and the WordPress tabs",
    body:
      "Scans and sign-in protection. Most hacked small-business sites weren't targeted; they had an unpatched door open. On a WordPress site, Vulnerabilities (known weak spots, treat the criticals as real) and Plugins (updates waiting) are tabs here.",
  },
  arion_website_performance_cache: {
    title: "Site speed: how fast your website feels",
    body:
      "Core Web Vitals: Google's measure of how fast your site feels to a real person. Load time is a ranking factor and a bounce factor: a slow page loses the visitor before your words get a chance.",
  },
  arion_website_performance_images: {
    title: "Media: the pictures on your website",
    body:
      "Images are the usual reason a site is slow: a photo straight off a phone can be twenty times bigger than it needs to be. This page counts your website's pictures (Total images, Optimized, Coverage, Pending), and Run bulk optimization makes the waiting ones lighter without a difference you can see.",
  },

  // ── Website Analytics ───────────────────────────────────────────────────
  arion_analytics_overview: {
    body:
      "Who visited, how many, and the trend. If Google Analytics isn't connected yet, this and the next four pages stay dark: connecting it is the highest-value five minutes in ARION.",
  },
  arion_analytics_traffic: {
    body:
      "Where visitors came from: search, direct, social, referral, paid. The mix matters more than the total: all-search is fragile, all-direct means nothing new is finding you.",
  },
  arion_analytics_audience: {
    body:
      "Who they are: devices, cities, new versus returning. The city breakdown is the one to check: if most of your traffic is outside your service area, your content is attracting the wrong people.",
  },
  arion_analytics_content: {
    body:
      "Which pages actually get read. Usually a surprise: a page you forgot about is doing the work while the one you labored over sits idle. Put your effort where the traffic already is.",
  },
  arion_analytics_conversions: {
    body:
      "Visits that turned into something: a form, a call, a booking. This is the number that connects the website to money. Everything else on the analytics pages is a means to this.",
  },

  // ── SEO ─────────────────────────────────────────────────────────────────
  arion_seo_overview: {
    body:
      "What to do next comes first: three to five actions chosen from your own data, each with the button that does it. Then your search health in one score, with what's moving it. Search moves slowly: check this monthly, not daily, or you'll be reacting to noise.",
  },
  arion_seo_rankings: {
    title: "Keywords & Rankings: what customers type, and where you show up",
    body:
      "Where you sit for each keyword, month over month. Positions 1-3 take most of the clicks; the cheapest wins are terms at 11-20, one nudge from page one. Your competitors' places sit beside yours by default. Research keywords, Add keyword and Competitors open as pop-ups at the top; the Map grid (where you show on the map across your area, and who is above you) and Competitor moves are tabs.",
    doIt: [
      // The add panel is the "Add keyword" pop-up now (22 Oct 2026). It needs
      // the SEO add-on with tracking set up; the copy says so up front.
      {
        targetSelector: 'button[data-tour="popup-add"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Add keyword",
        body: "This one needs the SEO add-on with tracking set up. If you don't have it yet, skip ahead. Otherwise press Add keyword at the top of the page.",
        placement: "bottom",
      },
      {
        targetSelector: 'textarea[data-tour="keyword-paste"]',
        advance: "input",
        waitForMs: 6000,
        title: "Type a few real searches",
        body: "One search per line, the way a customer types it. Include your town: \"dentist ankeny\" tells you far more than \"dentist\" ever will.",
        placement: "top",
      },
      {
        targetSelector: 'button[data-tour="add-keyword"]',
        advance: "click",
        waitForMs: 2000,
        title: "Now add them",
        body: "The Add button wakes up once there's something to add. Duplicates and terms you already track are filtered out automatically, so you can paste freely.",
        placement: "top",
      },
    ],
  },
  arion_seo_site_audit: {
    body:
      "A crawl of your site looking for the technical things that quietly hold rankings back: broken links, missing titles, redirect chains. Health scores show green from 80, amber from 50 to 79 and red below 50, and warnings are amber too. Work the errors first and ignore most warnings: Fix it changes what is safe to change (and Undo puts it back), Approve shows new words for you to accept, How to says what to do. The Indexing tab shows your sitemaps, lets you check one page at a time with URL Inspection, and lists the pages Bing could not read; a page that isn't indexed cannot rank at all. Competitor content gap lists services you sell that competitors have a page for and you do not.",
    // Self Guided for "SEO basics" (Help, 31 Oct 2026): the tabs only; never presses Fix it.
    doIt: [
      {
        targetSelector: '[data-tour="tab-indexing"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Indexing",
        body: "Press the Indexing tab. It shows your sitemaps, lets you check one page at a time with URL Inspection, and lists the pages Bing could not read. A page that is not indexed cannot be found in search.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="tab-issues"]',
        advance: "click",
        waitForMs: 6000,
        title: "Back to Issues",
        body: "Press Issues. Each finding has a button: Fix it changes what is safe to change (Undo puts it back), Approve shows new words for you to accept, How to says what to do yourself.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="tab-content-gap"]',
        advance: "next",
        waitForMs: 6000,
        title: "Competitor content gap",
        body: "Services you sell that your competitors have a page for and you do not: each one is a page worth writing. This practice changes nothing; Fix it and Approve are yours to press.",
        placement: "bottom",
      },
    ],
  },
  arion_seo_redirects: {
    title: "Redirects & 404s: keep old addresses working",
    body:
      "Add a redirect is at the top. Under it, Pages people could not find lists addresses someone asked for that your website does not have, most asked first (your website's own 404 page tells us). Redirect it sends one to the right page. Redirects lists them all: yours, and the ones made by themselves when a post's, landing page's, category's or tag's address changed. Good means moved for good (what search engines want); For now is for a sale or a short closure. A change reaches your website the next time you publish.",
  },
  arion_seo_links_mentions: {
    title: "Links & Mentions: who links to you",
    body:
      "Two tabs. Links: the websites that link to yours, checked every three months on Growth and every month on Authority (Bing's every week when connected); a lost link from a good site is worth asking about, a new one is worth thanking. Mentions (Authority): pages that name you without linking, link to the wrong place, print the wrong phone, list your competitors but not you, and pages AI answers cite that skip you; each has an email asking for the link that you send yourself.",
  },
  arion_seo_ai_search: {
    body:
      "Whether AI assistants mention your business when someone asks for what you do, Bing Copilot included (its own tab). The prompts we ask on your behalf are in a pop-up: phrase them the way a customer would.",
  },

  // ── Search Performance (SEO, since 22 Oct 2026) ─────────────────────────
  arion_search_performance: {
    body:
      "The actual searches that showed your site on Google and Bing, together (All) or one at a time, how often people clicked, and your average position. High impressions with low clicks means people see you and choose someone else, usually a title problem, not a ranking problem. Below: the searches that brought form fills and bookings (estimated from Search Console), and old pages that used to earn clicks and what to do about each.",
  },

  // ── Business Profile ────────────────────────────────────────────────────
  arion_business_overview: {
    title: "Google Business Profile: for a local business this outranks your website",
    body:
      "When someone searches for what you do near where they are, Google shows map listings first. That listing (hours, photos, services, reviews) does more work than your homepage. If you fix one thing this month, make it this. Google posts now live in Social Hub.",
    // 16 Nov 2026 (Google Business Profile self-connect): a business connects its own
    // listing here, or creates one; an agency's client is told its agency connects it.
    onPage: [
      {
        title: "Connect your listing",
        body: "Until your listing is connected, this page has two cards. I already have a Google Business Profile: press Connect Google, choose the Google account that manages your listing in Google's list (it can be a different email than your sign-in; if so, you are asked to confirm it before anything is connected), then press Allow. If that account manages more than one listing, pick yours under Choose your business listing and press Use this listing.",
        targetSelector: '[data-tour="gbp-connect-have"]',
        whenMissing: "Your listing is already connected, so the page shows it instead of the two cards.",
        placement: "bottom",
      },
      {
        title: "No listing yet",
        body: "I need one created: press Get started, fill in your business (name, category, phone, and your address or the areas you serve), then Connect Google & Create. The listing belongs to your Google account. Google then verifies it (a call, text, email or postcard) right on this page.",
        targetSelector: '[data-tour="gbp-connect-create"]',
        whenMissing: "Your listing is already connected, so the page shows it instead of the two cards.",
        placement: "bottom",
      },
      {
        // PBP-51 (28 Nov 2026): it lit nothing and said nothing about when the card is there.
        title: "If an agency looks after you",
        body: "If an agency manages your business, a card at the top says it connects your Google Business Profile for you: press its button and they set it up with you. You can still connect it yourself below.",
        targetSelector: '[data-tour="gbp-agency-card"]',
        whenMissing: "This card shows once an agency manages your business, while your listing is not connected yet.",
        placement: "bottom",
      },
    ],
    // Self Guided for "Connect your Google Business Profile" (16 Nov 2026): points at
    // both cards and never opens Google.
    doIt: [
      {
        targetSelector: '[data-tour="gbp-connect-have"]',
        advance: "next",
        waitForMs: 6000,
        title: "Connect the listing you have",
        body: "Connect Google here opens Google's list of accounts: you choose the one that manages your listing and press Allow. This practice doesn't open Google: press Next.",
        whenMissing: "Your listing is already connected. Press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="gbp-connect-create"]',
        advance: "next",
        waitForMs: 4000,
        title: "Or create one you own",
        body: "Get started asks for your business details, then Connect Google & Create makes the listing under your Google account. This practice changes nothing: press Next.",
        whenMissing: "Your listing is already connected. Press Next.",
        placement: "bottom",
      },
    ],
  },
  arion_business_locations: {
    body:
      "Each Google location with its address, phone, website, whether it is verified and which one is primary, and when it was last synced. Hours are not on this list, so check them on the listing in Google: wrong hours is the most expensive small error in local search, because someone drives to you and you're shut.",
  },
  arion_business_reviews: {
    title: "Reviews: the cheapest advantage available to you",
    body:
      // PBP-48 (28 Nov 2026): "About 89% of customers expect a reply and only around 5% of businesses give one" had no source; removed.
      "Answer every review within a couple of days, especially the negatives: a calm reply to a bad review persuades more future customers than the five-star ones do.",
  },
  arion_business_listings: {
    title: "Listings: Google, Bing and Apple in one place",
    body:
      "Your business on Google, Bing Places and Apple Maps. Every iPhone reads Apple's listing, not Google's, and Bing feeds Copilot, so a listing you haven't claimed is a customer who can't find you. All shows the three one under another; each has its own tab.",
  },
  arion_business_insights: {
    body:
      "How people found the listing and what they did: calls, direction requests, website clicks. These are people trying to reach you, so it's closer to revenue than most website metrics.",
  },
  arion_business_services: {
    body:
      "The services listed on your profile. Fill these in properly: they're matched against what people search for, and a thin list means you simply don't appear for half of what you actually do.",
  },

  // ── Creative Studio ─────────────────────────────────────────────────
  my_brand_voice: {
    title: "Brand kit (Settings): your brand, in one place",
    body:
      "Brand kit is a setting, under Settings → ARION → Brand kit. Your logo, colors, text styles and voice. Every builder, every page and every email reads them from here, so change your brand once and everything follows. Two tabs: Logo, colors & text (the same settings as Brand Identity in the account menu), and Voice & brand checks, which checks your words against how you said you sound.",
    onPage: [
      {
        title: "Logo, colors & text",
        body: "Your logo, your Primary, Secondary and Accent colors, your fonts, your voice and your tagline. Each part has its own Save button.",
        targetSelector: '[data-tour="tab-identity"]',
        placement: "bottom",
      },
      {
        title: "Voice & brand checks",
        body: "How you sound, and the checks that hold every draft to it. A lock means it is not in your plan yet.",
        targetSelector: '[data-tour="tab-voice"]',
        placement: "bottom",
      },
      {
        // PBP-41 (28 Nov 2026): moved here from the Digital Presence Tour (Drafts from your AI apps, its last
        // stop), which left its group for Settings to show it. Same words (journeys/content/handoffBatches.ts).
        title: "Edit voice profile: the rules the brand check reads",
        body: "IDA's brand check reads your Brand kit: the Avoid List and Brand Keywords, and three fields for social posts: Hashtags per post (a number), Emoji (None, A few or Any) and Default link (the link your posts end with).",
        more: "The quick fixes use them; a field left empty means that fix is not offered. An Avoid List entry written as word -> word names the word to use instead. The check also compares a draft with your own approved posts and Voice Examples, in IDA's own code, with no outside service.",
        targetSelector: '[data-tour="brand-kit-edit-voice"]',
        route: "/app/services/my_brand_voice?tab=voice",
        placement: "bottom",
        whenMissing: "Edit voice profile shows on Brand kit, on the Voice & brand checks tab.",
      },
    ],
    // Self Guided for "Business profile and brand kit" (Help, 31 Oct 2026): types a
    // color and stops before Save colors.
    doIt: [
      {
        targetSelector: '[data-tour="tab-identity"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Logo, colors & text",
        body: "Press Logo, colors & text. These are the logo, colors and fonts every builder, page and email uses.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="brand-color-primary"]',
        advance: "input",
        waitForMs: 6000,
        title: "Type your main color",
        body: "Under Colors, type your Primary color's code, like #1F6FB2, or click the swatch beside it to pick one. Nothing changes anywhere until you save.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="brand-colors-save"]',
        advance: "next",
        waitForMs: 4000,
        title: "Save colors is your step",
        body: "Save colors puts the new color on every builder, page and email. To keep your colors as they were, don't press it: leave the page and nothing changes.",
        placement: "top",
      },
    ],
  },
  my_brand_templates: {
    title: "Canvas Studio: designs already in your brand",
    body:
      "Canvas Studio is the free canvas for social posts, flyers and graphics, already in your brand colors and fonts (logos and icons are made in Media Studio). The page lists Your designs, each with a picture of it; hover one for Rename, Duplicate and Delete.",
    more:
      "The header shows Networks and Posts this month, as on Social Hub, with View plan. A design marked Old editor was made in the editor this one replaced: it opens here and saves back to itself. + New Canvas starts a NEW design: Blank Canvas at the size you pick (social sizes, print sizes with bleed, Presentation or Custom) with a name, or Start from a Template. Templates shows every template with a picture of it: click one to look, then Load it; it opens as a new design and the template never changes. Every design saves to your account as you go. Canvas Studio is on every ARION plan, Free included. Inside a design, the left side lists the widgets (words, pictures, shapes, Line, Graphic, Table, Text combination, Review card, Product card, Countdown, Mockup, Drawing, Template, Your designs); click anything on the design to change it on the right; with nothing selected the right side is the page: background photo or pattern, Copy into other sizes, Layouts, Styles, Guides, Page notes, Page move, Download settings and Present. To make a short silent video, each widget's Advanced tab has Animation (When it arrives, When it leaves, Speed), each page has a Page move and a Page length, and MP4 and GIF in the top bar save every page with its moves; Templates has six 10 second reels under Stories.",
    onPage: [
      {
        title: "+ New Canvas",
        body: "Blank Canvas: pick a size (you can change it any time inside the canvas, under This design > Size) and a name, then Create canvas. Or Start from a Template. It opens in your colors, fonts and logo and saves to your account as you go. Inside, Ask IDA in the top bar writes words or makes a picture for the design.",
        targetSelector: '[data-tour="design-studio-new"]',
        placement: "bottom",
      },
      {
        title: "Templates",
        body: "Our templates and yours, each drawn as it really looks. Search, or pick a category (Posts, Stories, Flyers, Holidays, Promotions, Print, TLDR); TLDR holds the infographic posts and short reels (a stat that counts up, a swipeable carousel, before and after, a step by step how-to, a quote, a comparison or checklist, and your Take card), each as a reel and as a post; hover a card for what it is for. Click one, then press Load and its name: it opens as a new design. Your templates (saved with Save as template inside the canvas) have Rename and Delete.",
        targetSelector: '[data-tour="canvas-templates"]',
        placement: "bottom",
      },
    ],
    // Self Guided for Canvas Studio (2 Nov 2026, + New Canvas): opens a blank
    // square post and looks at where it is kept; changes nothing, so nothing
    // is saved.
    doIt: [
      {
        targetSelector: '[data-tour="design-studio-new"]',
        advance: "click",
        waitForMs: 6000,
        title: "Start a design",
        body: "Press + New Canvas.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="new-canvas-template"]',
        advance: "next",
        waitForMs: 6000,
        title: "Blank or a template",
        body: "Blank Canvas is chosen: the sizes below it, then a Name (Untitled canvas). Start from a Template opens the templates with a picture of each (the TLDR chip holds the infographic posts and reels). This time, stay on Blank Canvas and press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-testid="new-design-create"]',
        advance: "click",
        waitForMs: 6000,
        title: "Create it",
        body: "Square post is picked. Press Create canvas. A blank square opens in your brand.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="ds-account-state"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where it is kept",
        body: "Not saved yet means nothing has changed. Change anything and it says Saving… and then Saved to your account: open it again from Your designs, on any computer. Saved in this browser only means your account did not answer; it goes to your account on the next save that works.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-widgets"]',
        advance: "next",
        waitForMs: 6000,
        title: "The widgets",
        body: "The left side lists what you can add: Heading, Text, Image, Button, Icon and the rest, Review card, Product card and Countdown, then Template, Text combination, Shape, Line, Graphic (illustrations and stickers), Frame, Grid, Chart, Table, QR code, Drawing, Mockup and Your designs. Click one and it goes on the design; its settings open on the right in Content, Style and Advanced. This practice adds nothing: press Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="ds-canvas-page-panel"]',
        advance: "next",
        waitForMs: 6000,
        title: "The page's settings",
        body: "With nothing selected, the right side is this page: Photo or pattern behind it, Copy into other sizes (new designs, refit), Layouts for this page, Styles (a palette and a font pair; click again to shuffle), Guides, Page notes, Download settings, and Share and present (Present full screen). Further down are Layers (double-click a name to rename it) and Brand checks with Fix contrast. This practice changes nothing: press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ds-video-mp4"]',
        advance: "next",
        waitForMs: 6000,
        title: "Make it move, save a video",
        body: "To make something move, click it and open Advanced: Animation has When it arrives (Fade, Rise, Pan, Pop, Wipe, Breathe, Tumble, Count up for numbers, Grow for a chart), When it leaves, Speed and Start after. With nothing selected, This design has Page move (Dissolve, Slide, Circle wipe, Match and move) and Page length. MP4 and GIF, here in the top bar, save every page with its moves as a silent video at the size in Download settings (reel, square or wide). This practice saves nothing: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-ask-argus"]',
        advance: "next",
        waitForMs: 6000,
        title: "Ask IDA",
        body: "Ask IDA, in the top bar, writes words or makes a picture for you: say what you want, then Write words (pick one of the options; it replaces the words in the selected heading or text, or adds a new Heading) or Make a picture (it goes into the selected Image, or a new Image, and is kept in your library). It uses your AI and agent usage, and it waits until your plan is checked. This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-to-library"]',
        advance: "next",
        waitForMs: 6000,
        title: "Into your Media Library",
        body: "Save to Media Library keeps a PNG, JPG, PDF or SVG of the design in Media Studio, where every picture picker finds it. Press Back at the top left to leave this practice canvas; it was not changed, so nothing was saved.",
        placement: "bottom",
      },
    ],
  },
  my_brand_assets: {
    title: "Media Studio: your logo, icons and pictures",
    body:
      "Media Studio is where your logo, icons and banners are made, and where every picture and video is kept: uploads, generated images, logos, finished designs and the videos your reels post. Upload takes JPG, PNG, WEBP or SVG pictures (up to 10 MB) and MP4, MOV or WEBM videos (up to 250 MB on Standard, 500 MB on Pro and Business); every file counts toward your plan's storage (10 GB Standard, 50 GB Pro, 200 GB Business). + New Media starts a NEW one: Blank Media (Logo, Wide logo, Icon, Banner or Custom) or Start from a Template (logo starters made from your business name, icons, banners). Templates shows them all with a picture of each. Make or edit your logo opens the logo saved on your account (or starts one), and it saves as you go; Set as business logo puts it on your website, invoices, proposals and emails. Your colors, fonts and logo themselves live in Brand kit (the link under the logo box). Media Studio comes with ARION Standard and up; on Free the page says so, with the plan change. Setting up your website, I don't have one: make one here opens this logo editor inside setup; Use this logo keeps it in your Media Library and sets it as your logo in Brand kit. The header shows Storage (GB): what your pictures, videos and website files use of your plan's storage, with View plan.",
    onPage: [
      {
        title: "+ New Media",
        body: "Blank Media: pick Logo (800 x 800), Wide logo (1200 x 400), Icon (512 x 512), Banner (1500 x 500) or Custom, name it, then Create. Or Start from a Template. It opens in your brand and saves to your account as you go. Inside, Ask IDA in the top bar writes words (as a Text mark) or makes a picture.",
        targetSelector: '[data-tour="media-new"]',
        placement: "bottom",
      },
      {
        title: "Templates",
        body: "Logo starters made from your business name, an icon and a banner, each drawn as it really looks, and Your templates. Click one, then press Load and its name: it opens as a new design and the template never changes.",
        targetSelector: '[data-tour="media-templates"]',
        placement: "bottom",
      },
      {
        title: "Make or edit your logo",
        body: "Opens the logo saved on your account, or starts one in your brand, in the same Design Studio as every studio: widgets on the left (Icon, Image, Shape, Logo template, Text mark, Curved text, Monogram), settings for what you click on the right. With nothing clicked: Start from, Layout (icon above, left, right, badge, name only, icon only), Versions (primary, horizontal, icon, on light, on dark, all black, all white, as SVG or PNG, Save all to Brand kit), Small-size preview, Guides and Download settings; Favicon set is in the top bar.",
        targetSelector: '[data-tour="design-hub-door"]',
        placement: "bottom",
      },
      {
        title: "Upload",
        body: "Add your own pictures (JPG, PNG, WEBP or SVG, up to 10 MB) or videos for reels, TikTok and YouTube (MP4, MOV or WEBM, up to 250 MB on Standard and 500 MB on Pro and Business). A video shows a progress count while it uploads, and its first frame becomes its picture in the library. From 80% of your plan's storage an orange note on this page says how much you use, with the way up and its price; when storage is full the Upload window says so in a red box with the way up, and the file you picked stays.",
        targetSelector: '[data-tour="media-upload"]',
        placement: "bottom",
      },
    ],
    // Self Guided for Media Studio (2 Nov 2026, + New Media): opens a blank
    // icon and looks at where it is kept; changes nothing. 12 Nov 2026: it starts
    // at Upload (pictures and videos); the practice points and does not upload.
    doIt: [
      {
        targetSelector: '[data-tour="media-upload"]',
        advance: "next",
        waitForMs: 6000,
        title: "Upload pictures and videos",
        body: "Upload adds your own files to the library: JPG, PNG, WEBP or SVG pictures up to 10 MB, and MP4, MOV or WEBM videos up to 250 MB on Standard and 500 MB on Pro and Business. A video shows a count while it uploads, and its first frame becomes its picture. From 80% of your plan's storage an orange note on Media Studio says how much you use; when it is full the Upload window shows a red box with the way up, and the file you picked stays. This practice does not upload anything: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="media-new"]',
        advance: "click",
        waitForMs: 6000,
        title: "Start something new",
        body: "Press + New Media.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="new-media-template"]',
        advance: "next",
        waitForMs: 6000,
        title: "Blank or a template",
        body: "Blank Media is chosen, with the sizes below it. Start from a Template opens logo starters made from your business name. This time, stay on Blank Media and press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-testid="new-design-create"]',
        advance: "click",
        waitForMs: 8000,
        title: "Create it",
        body: "Logo (800 x 800) is picked. Press Create. A blank logo canvas opens in your brand.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="ds-account-state"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where it is kept",
        body: "Not saved yet means nothing has changed; change anything and it is Saved to your account. Press Next.",
        placement: "bottom",
      },
      // 16 Nov 2026: the logo tools (approved Media Studio mockup). The practice points; it changes nothing.
      {
        targetSelector: '[data-tour="logo-starts"]',
        advance: "next",
        waitForMs: 6000,
        title: "The logo's own settings",
        body: "With nothing clicked, the right side is the logo's own settings. Start from makes a monogram, a wordmark, an emblem, a badge or a mark beside the name from your business name. For a template by kind and trade, or eight options from your name, click Logo template in the widgets on the left. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="logo-layouts"]',
        advance: "next",
        waitForMs: 6000,
        title: "Layout in one click",
        body: "Icon above, Icon left, Icon right, Badge, Name only or Icon only: the same widgets, moved. Below it, Versions draws every version from this one design (tick all black and all white for the one-color ones), with Download every version, the website icon pack and Save all to Brand kit. Then Small-size preview, Guides and Download settings. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ds-favicon-set"]',
        advance: "next",
        waitForMs: 6000,
        title: "Favicon set",
        body: "Beside PNG, JPG, PDF and SVG, Favicon set downloads the website icon pack: favicon.ico, the sizes phones and browsers ask for, the site file and a read-me. This practice does not download anything: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-ask-argus"]',
        advance: "next",
        waitForMs: 6000,
        title: "Ask IDA",
        body: "Ask IDA, in the top bar, writes words or makes a picture: say what you want, then Write words (pick one; it replaces the words in the selected Text mark, or adds a new one) or Make a picture (it goes into the selected Image, or a new Image, and is kept in your library). It uses your AI and agent usage, and it waits until your plan is checked. This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-back"]',
        advance: "click",
        waitForMs: 4000,
        title: "Back to Media Studio",
        body: "Press Back at the top left to leave; nothing was changed, so nothing was saved.",
        placement: "bottom",
      },
    ],
  },
  my_brand_calendar: {
    title: "Social Hub: your posts across every channel",
    body:
      "Every social post in one place, on four tabs: Calendar, Drafts, Posts and results, and Plan. + New post writes one for every channel you connected. Social Hub's tabs: Calendar (what's scheduled and what's gone out, as a month or a week, or a list), Drafts (next week's posts and reels from your Social plan, waiting for your OK), Posts and results (the list with its status, platform and search filter, then every post with how it did, and the Google Business posts) and Plan (your Social plan). The header shows this page's own limits: social networks connected and posts this month, against your plan's numbers, with View plan. Approvals, with how many wait, opens the approval queue. + New post opens the post builder: where it goes, the words, a picture (made right there with Create this with Canvas Studio), then Publish now or Schedule for later. Click a post to open its window: Cancel post (it asks first), Reschedule, Edit in composer. Social Hub opens on a phone too; the editors (Canvas Studio) ask for a tablet or computer. Social Hub is on every ARION plan: Free posts to 1 network, 10 posts a month; Standard schedules Facebook and Instagram up to 30 days ahead; Pro adds LinkedIn and 90 days.",
    onPage: [
      {
        title: "New post",
        body: "Write once and post to every channel you connected. Publish now, or Schedule for later with a day and time. When a channel has two or more pages connected, the post builder asks which page it goes to (Post to which LinkedIn page?).",
        targetSelector: '[data-tour="social-new-post"]',
        placement: "bottom",
      },
      {
        // IDA runs your social media (approved 16 Nov 2026): the plan chat's door and the tabs.
        title: "Plan with IDA",
        body: "Talk your social media through with IDA: it asks one question at a time and saves your Social plan only when you press Save it. Nothing is posted or switched on.",
        targetSelector: '[data-tour="social-plan-with-ida"]',
        placement: "bottom",
      },
      {
        title: "The tabs",
        body: "Calendar, Drafts, Posts and results, Plan. Drafts is next week's posts and reels from your plan, each waiting for Approve. Posts and results is the list with its filters, then how each post did. Plan is your Social plan.",
        targetSelector: '[data-tour="social-hub-tabs"]',
        placement: "bottom",
      },
      {
        // RR-a5.3 (28 Nov 2026): Approvals is a header button with its count.
        title: "Approvals",
        body: "Approvals opens the approval queue, with how many wait in brackets: posts and other work waiting for someone's OK.",
        targetSelector: '[data-tour="social-approvals"]',
        placement: "bottom",
      },
      {
        // RR-a5.1 / PBP-54 (28 Nov 2026): the page's own limits, not SPARK's.
        title: "Your networks and posts",
        body: "Networks is how many social networks you have connected; Posts this month counts the posts made since the 1st. Each shows your plan's number beside it when it has one. View plan opens Plan & Pricing at ARION.",
        targetSelector: '[data-usage-strip="social"]',
        placement: "bottom",
        whenMissing: "Your networks and posts show at the top once they can be read.",
      },
      {
        // 11 Nov 2026 (Brandon): the picture is made from inside the post, so this stop has no button on the page to point at.
        // PBP-51 (28 Nov 2026): words to read (the How To), not a Tour stop: the page was dimmed with nothing lit.
        howToOnly: true,
        title: "The post's picture",
        body: "In the post builder, Create this with Canvas Studio opens Canvas Studio at the post's size: square for a feed post, tall for a Story or a Reel. Ask IDA, in its top bar, writes the words or makes the picture. Use in this post brings the picture back to the post you are writing. A photo already on the post has Edit in Media Studio, which works the same way.",
        placement: "bottom",
      },
      {
        // 16 Nov 2026 (D-SOCIAL-CHANNELS-NO-ENTRY): the way into Social Channels once every network is connected.
        title: "Social channels",
        // PBP-51 (28 Nov 2026): this stop carries the three that follow it in the How To (Connecting a channel,
        // Your plan's networks and posts, Which page it posts to) and The post's picture above.
        body: "Social channels, beside + New post, opens Social Channels: each network's card with Connect, Change pages, Reconnect and Disconnect. That is where you connect a network, choose which page it posts to, and see how many networks your plan connects. It is also a tile on Account menu, All settings.",
        targetSelector: '[data-tour="social-channels-link"]',
        placement: "bottom",
      },
      {
        // 16 Nov 2026 (D-SOCIAL-CONNECT-NO-ACCOUNT-CHOICE-RAW-ERROR): Social Channels' Connect step is told here.
        howToOnly: true,
        title: "Connecting a channel",
        body: "Social channels (or Connect a channel on an empty Social Hub) opens Social Channels. Connect on LinkedIn, Facebook or Instagram opens the sign-in straight away, with the account signed in to in this browser. To use another, press Use a different LinkedIn account (or Use a different Facebook account) under Connect, sign out there, then press Connect. If the account cannot post to a page, the window says why, with Try again and Back to Social Channels.",
        placement: "bottom",
      },
      {
        // 16 Nov 2026 (3.9 plan limit screens, MOCKUP_PLAN_LIMITS_2026-11-16 sections 2 and 3): the plan's networks and posts.
        howToOnly: true,
        title: "Your plan's networks and posts",
        body: "ARION Free connects 1 social network and includes 10 social posts a month; Standard connects Facebook and Instagram with no monthly number; Pro adds LinkedIn. TikTok and YouTube cannot be connected yet. From 80% an orange note on this page counts them, with the way up and its price. At the number, Connect answers on Social Channels at once with a red box (no sign-in window); on Standard the LinkedIn card shows Connect too, and its red box says your plan connects 2 social networks with Move up to ARION Pro and its price. An 11th post on Free shows the red box in the post window, with your post kept as you wrote it.",
        placement: "bottom",
      },
      {
        // 16 Nov 2026: the page picker lives on Social Channels (Social channels, beside + New post).
        howToOnly: true,
        title: "Which page it posts to",
        body: "Social channels opens Social Channels. If you manage more than one Facebook or LinkedIn page, or more than one Instagram account, Choose pages opens after you sign in: tick the page this business posts to and press Save. Change pages on a connected card chooses again without signing in.",
        placement: "bottom",
      },
    ],
    // Self Guided for "Blog and social posts" (Help, 31 Oct 2026): writes a post
    // and presses Cancel; never Publish or Schedule.
    doIt: [
      {
        targetSelector: '[data-tour="social-new-post"]',
        advance: "click",
        waitForMs: 6000,
        title: "Start a post",
        body: "Press New post. The post builder opens.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="social-post-body"]',
        advance: "input",
        waitForMs: 6000,
        title: "Write it",
        body: "Type a line in What do you want to share today?. The preview shows how it looks on each channel you picked under Destinations. A channel with two or more pages asks which page under Destinations (Choose a page).",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="social-destinations"]',
        advance: "next",
        waitForMs: 4000,
        title: "Where it goes",
        body: "Destinations are the channels connected on Social Channels; a channel that says Not connected has Connect, and a channel that cannot post what you attached is greyed with the reason. The post goes to the page you chose there when you connected (Choose pages, or Change pages on the channel's card). This practice changes nothing: press Next.",
        whenMissing: "Destinations are at the top of the post builder.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="social-canvas-create"]',
        advance: "next",
        waitForMs: 4000,
        title: "Make the picture here",
        body: "Create this with Canvas Studio opens Canvas Studio at this post's size (the line under the buttons says which). Ask IDA, in its top bar, writes the words (Write words) or makes the picture (Make a picture), using your AI and agent usage. Use in this post brings the picture back here, with your words as you left them. This practice does not open it: press Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="social-schedule"]',
        advance: "next",
        waitForMs: 4000,
        title: "Now, or later",
        body: "Publish now sends it as soon as you press the button. Schedule for later lets you pick the day and time, and it waits on the calendar until then.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="social-cancel"]',
        advance: "click",
        waitForMs: 4000,
        title: "Cancel this practice post",
        body: "Press Cancel. Nothing is posted. When you write a real one, press Publish or Schedule instead.",
        placement: "top",
      },
    ],
  },

  // ── Insights (the last group of the menu: Overview, Trends, Intelligence; Insights BI v2, 11 Nov 2026) ────────────────
  arion_ia_insights_health: {
    title: "Insights Overview: what matters right now",
    body:
      "Insights is the last group of the ARION menu: Overview, Trends and Intelligence, also the tabs at the top of the page. The Overview fits on one screen: the date range and what to compare it with, a row of your key numbers (each with a small 12-month line and its change), the Doing well and Focus section (three to five of each, the most important part of the page), and six charts: People finding you, Score by area, Biggest changes, Visits by channel, Visit to lead and Google listing actions. Every item in Doing well and Focus opens What this means: what the number is, what the change means and, for a Focus item, what to do (Try a small change, Revisit your strategy). Every chart has What is this? and a one-line note on whether you are doing well or badly; the note under Visits by channel states your Visits (people who stayed or clicked), the same number as the Visits card, and the bars split it by channel. Click a bar in Score by area to filter the page; the arrow opens that area.",
    onPage: [
      { title: "The tabs", body: "Overview, Trends and Intelligence: the same three as the menu. All reports opens every report as a full table.", targetSelector: "[data-tour=\"insights-tabs\"]", placement: "bottom" },
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months, and compare with the previous period or the same period last year. Every number, chart and Doing well or Focus item on the page uses this one comparison. A compare your history cannot hold yet is grayed out.", targetSelector: "[data-tour=\"insights-slicers\"]", placement: "bottom" },
      { title: "Your key numbers", body: "The ARION score first, then the numbers that matter most, each with its last 12 months and its change. Click one for its 12-month trend: this period against the one you compare with, in plain words.", targetSelector: "[data-tour=\"insights-kpis\"]", placement: "bottom" },
      { title: "Doing well and Focus", body: "Three to five of each: what is moving the right way, and what needs you, the biggest items marked Major. Click an item, or What this means, for a plain explanation; What to do gives a small change to try and a bigger rethink.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "The charts", body: "Six charts of your real numbers. The question mark on each says what it shows, and the line under it says how you are doing. Hover for exact numbers; Details or Full table goes deeper.", targetSelector: "[data-tour=\"insights-visuals\"]", placement: "left" },
    ],
    // Self Guided for "Insights basics" and "Reading your Insights" (Help; Insights BI v2, 11 Nov 2026): look and open only.
    doIt: [
      {
        targetSelector: "[data-tour=\"insights-slicers\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Date range and compare",
        body: "Every number on the page follows these: the months you look at, and what they are compared with.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-kpis\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Your key numbers",
        body: "Your ARION score, then the numbers that matter most. Green arrows are moving the right way; red, the wrong way. Click one for its trend over the year.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-ida-says\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Doing well and Focus",
        body: "The most important part of the page: three to five things going well (green), and three to five to focus on (amber, the biggest marked Major in a darker amber), biggest first.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-what-to-do\"]",
        advance: "click",
        waitForMs: 8000,
        title: "What to do about it",
        body: "Click What to do on a Focus item, Fresh Content Ratio down 8.7 points for example.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-actions\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Two ways to act",
        body: "Try a small change: one thing to do this week. Revisit your strategy: the bigger rethink if the small change is not enough. Above them, what the number is and what the change means. Close it with the X when you are done.",
        placement: "top",
      },
    ],
  },
  // Standing convention: a feature build updates its own walkthrough in the
  // same change. Journey steps are GENERATED from live nav, so a new page with
  // no authored copy is reported by missingPageContent().
  arion_ia_insights_reports: {
    title: "Every ARION report, as a full table",
    body:
      "Every ARION report from every area, listed on the left by area and section with a search. Category chips above the list (all of them on by default, with how many reports each holds) narrow it: pick one or more and the list shows the reports in any of them, and your pick is remembered. The open report is a full table: search it, filter it, click a column to sort, export it as a CSV, and click a row for its detail. Full analysis shows the report's longer reading. Only one area opens the same report with just that area's list.",
  },
  arion_ia_insights_trends: {
    title: "Trends: how each area is moving",
    body:
      "Trends fits on one screen: your Trends score and each area's main number, the Doing well and Focus section for every Trends area, and a small chart for each area (Search Visibility, Local Presence, Audience & Conversion, Content, Technical & Site Health and Social Presence) with its score and its last 12 months. Click an area's chart to open it. An area opens on one screen too: its numbers (click one for its 12-month trend, then Show it on the main chart), its own Doing well and Focus (See the trend opens the number behind each), and six charts, then its reports by section. Click a bar or a slice to filter the page to that item; Full table opens a report, Keyword rankings, every keyword you track for example, where you can search, sort, filter and export every row.",
    onPage: [
      { title: "Each area", body: "One small chart per area: its score, its main number over 12 months, and how many things are going well or need you. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "Doing well and Focus", body: "Across every Trends area, the biggest moves either way. Each opens What this means.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "Every report", body: "All reports opens every report as a full table: search, sort, filter and export, with the area's other reports on the left.", targetSelector: "[data-tour=\"insights-all-reports\"]", placement: "left" },
    ],
  },
  // IDA as your manager (16 Nov 2026, MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, built as drawn). IDA Ultra since 17 Nov 2026; names from src/lib/managerNames.ts; behind VITE_IDA_MANAGERS.
  arion_ia_insights_presence_plan: {
    title: `${MANAGER_NAMES.arion.plan}: is the strategy working, and what comes next?`,
    body:
      `Your ${MANAGER_NAMES.arion.plan} in one place, built the way a consultant would. Six buttons across the top, the five steps and Needs you: Discover, Where you are, Your goal, Who does what, Track and Needs you. Discover opens first: the interview, 12 questions, one card at a time, each with Approve, Change or Skip. The same interview runs in Ask IDA one card at a time: type Let's do my 2027 business plan. Everything the old four buttons held is here: the Report is under Where you are (the same run as your Strategic Business Plan), the Strategy's Goal and How we judge it are under Your goal and the rest under Who does what, and Adjustments and Weeks of the quarter are under Track. Year and Quarter show last quarter, this quarter or next quarter. It is one strategy for social, blog, Google profile, reviews and SEO; your Social plan is its Social part. Without IDA Ultra (a Business plan, or the IDA Ultra upgrade), IDA does the jobs you switch on and this page says it comes with IDA Ultra.`,
    // 29 Nov 2026 (D-TOUR-DP-DBS-CENTERED-NOTES): each stop opens the step it is about (?tab=), so the part its words
    // describe is on screen; it said "Open Your goal once Where you are is built" over a page that had built it.
    onPage: [
      { title: "Six buttons: the five steps and Needs you", route: "/app/services/arion_ia_insights_presence_plan?tab=discover", body: "Discover is the interview. Where you are is what's working, the gaps and the Report. Your goal is the goal with the math. Who does what is the cards for you, for IDA in your products and for a consultant, with the rest of the strategy. Track is your check-in day, each change proposed (Approve, Change something or Decline) and the weeks of the quarter. Needs you is this week's card.", targetSelector: "[data-tour=\"manager-plan-tabs\"]", placement: "bottom", whenMissing: "This page shows once IDA as your manager is switched on for your business." },
      { title: "Discover: the interview", route: "/app/services/arion_ia_insights_presence_plan?tab=discover", body: "12 questions, one at a time. Each card shows the question, Why IDA asks, What IDA already has (your real numbers, each with a Source link; a number IDA does not have says Not measured yet) and IDA's draft answer when your data answers it. All 12 questions lists every answer with Change my answer.", targetSelector: "[data-tour=\"strategy-step-discover\"]", placement: "top", whenMissing: "Open Discover to see the interview." },
      { title: "Approve, Change or Skip", route: "/app/services/arion_ia_insights_presence_plan?tab=discover", body: "Approve keeps IDA's draft word for word, and only shows when there is a draft. Change lets you type your own, then Save my answer. Skip means it is never asked again this year.", targetSelector: "[data-tour=\"strategy-card-decide\"], [data-tour=\"strategy-step-discover\"]", placement: "top", whenMissing: "The question card shows on Discover while a question waits for you." },
      { title: "Where you are", route: "/app/services/arion_ia_insights_presence_plan?tab=assess", body: "The headline numbers, In one line, then What's working and Gaps, the top five of each, each with its verdict, the details and its Source. Compared with others uses public sources only: search ranking data and AI answers, never another IDA customer's data. Open the full report lists every check, its source, and what is Not measured yet. See my goal moves on.", targetSelector: "[data-tour=\"strategy-step-assess\"]", placement: "top", whenMissing: "Where you are is built when all 12 questions are answered or skipped. Open Where you are to see it." },
      { title: "Your goal", route: "/app/services/arion_ia_insights_presence_plan?tab=goal", body: "Website quote requests a quarter, with the math: today's numbers tagged Your data, your goal tagged You said, up to three ways to get there, Not realistic in one year on a way that needs 3 times today's number or more, and IDA recommends on the realistic one. Accept this goal keeps it; Adjust changes your goal only.", targetSelector: "[data-tour=\"strategy-goal-accept\"]", placement: "top", whenMissing: "Open Your goal once Where you are is built." },
      { title: "Who does what", route: "/app/services/arion_ia_insights_presence_plan?tab=plan", body: "Three groups: You, IDA, in your products (each card names the product, like ARION SEO) and Consultant: IDA can do this for you (your agency's name when an agency runs your account). Each card says what it is, Closes: the gap, Know it by: the number, and the time or AI usage. Approve, Change or Skip on your cards and IDA's. Anything you said you will not do is left out.", targetSelector: "[data-tour=\"strategy-plan-columns\"]", placement: "top", whenMissing: "Open Who does what once you have pressed Accept this goal." },
      { title: "Ask about this", route: "/app/services/arion_ia_insights_presence_plan?tab=plan", body: "On a Consultant card, Ask IDA about this sends your request (the button names your agency instead of IDA when an agency runs your account). A quote comes first; the work is billed by the hour in 15-minute steps, and each card says the rate. Nothing is billed until you approve the proposal.", targetSelector: "[data-tour=\"strategy-consultant-ask\"], [data-tour=\"strategy-plan-columns\"]", placement: "top", whenMissing: "Ask IDA about this shows on a Consultant card that is still waiting for your answer; the cards here are already decided." },
      { title: "Track", route: "/app/services/arion_ia_insights_presence_plan?tab=track", body: "Pick the day of the month IDA checks in, then Set my check-in. Your goal, month by month starts with today's numbers; later months say not measured yet until they are measured. Under it: each change proposed, and the weeks of the quarter.", targetSelector: "[data-tour=\"strategy-track\"]", placement: "top", whenMissing: "Open Track once the Who does what cards are decided." },
      { title: "The Report", route: "/app/services/arion_ia_insights_presence_plan?tab=assess", body: "The Report is under Where you are: this quarter's run. Each finding has one verdict, On track, Keep an eye on or Needs attention, the same one your Strategic Business Plan shows, with IDA's note under it when looking downstream changed it. A number going up or down is a fact; the verdict says whether it is good for the business. Report opens on a summary: the headline numbers, then On track and Needs attention, or keep an eye on, the top five each by money at stake. A row opens the full report at that finding; Open the full report holds every finding and what IDA could not read. Back to the summary returns. The line at the top says Same run as your Strategic Business Plan with the day, Open the plan and Run again.", targetSelector: '[data-tour="manager-report"], [data-tour="manager-report-full"]', placement: "top", whenMissing: "The Report shows under Where you are once the page is switched on." },
      { title: "Open the full report", route: "/app/services/arion_ia_insights_presence_plan?tab=assess", body: "Everything else is one press away: every finding as a full card with IDA's note, and this strategy's own results. The line beside the button says what is inside. Back to the summary, top left, returns; so does your browser's Back.", targetSelector: '[data-tour="manager-report-open-full"], [data-tour="manager-report-full"]', placement: "top", whenMissing: "The button shows under the two columns once the page is switched on. Press Next." },
      { title: "Year and Quarter", route: "/app/services/arion_ia_insights_presence_plan?tab=assess", body: "Pick last quarter, this quarter or next quarter. Quarters after next are not offered yet.", targetSelector: "[data-tour=\"manager-plan-slicers\"]", placement: "bottom", whenMissing: "The Year and Quarter show once the page is switched on." },
      { title: "This week", route: "/app/services/arion_ia_insights_presence_plan?tab=needs-you", body: "On Needs you: what happened against the plan, this week's lines with what each needs from you, and Approve the week. Needs you is always this week.", targetSelector: "[data-tour=\"manager-needs-you-week\"]", placement: "top", whenMissing: "Open Needs you to see this week's card." },
    ],
    // Self Guided (20 Nov 2026, the consultant flow): open each of the six buttons in order. Nothing changes when you
    // look; every Approve, Change, Skip, Accept this goal and Ask IA about this is the owner's own press.
    doIt: [
      { targetSelector: '[data-plan-tab="discover"]', advance: "click", title: "Open Discover", body: "Click Discover: the interview, one question card at a time, with Approve, Change or Skip. Nothing changes when you look.", placement: "bottom", whenMissing: "This page shows once IDA as your manager is switched on for your business." },
      { targetSelector: '[data-plan-tab="assess"]', advance: "click", title: "Open Where you are", body: "Click Where you are: what's working and the gaps, each with its verdict and its Source, then this quarter's run, one verdict each. It is built when all 12 questions are answered or skipped.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="goal"]', advance: "click", title: "Open Your goal", body: "Click Your goal: website quote requests a quarter, with the math. Accept this goal or Adjust is your own step; this walk does not press them.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="plan"]', advance: "click", title: "Open Who does what", body: "Click Who does what: the cards under You, IDA, in your products and Consultant, then the rest of your strategy with its version history. The cards show once the goal is accepted.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="track"]', advance: "click", title: "Open Track", body: "Click Track: your check-in day, your goal month by month, each change proposed and the weeks of the quarter.", placement: "bottom" },
      { targetSelector: '[data-plan-tab="needs-you"]', advance: "click", title: "Open Needs you", body: "Click Needs you: this week's card. Approve the week, or each line's Approve, Change something or Skip, is your own step; this walk does not press them.", placement: "bottom" },
    ],
  },
  arion_ia_insights_intelligence: {
    title: "Intelligence: where things are heading",
    body:
      "The modeled view, in the same one-screen shape as Trends: the Intelligence score, the Doing well and Focus section from what the models read, and a small chart per area (Visibility Trajectory, Conversion Forecast, Local Momentum, and Content & Site Risk) with its history and the next three months projected, the likely range shaded. An area shows its forecast, the months that were unusual and its reports as full tables. A projection is a reading of your last 12 months, not a promise.",
    onPage: [
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way, and what is heading the wrong way, with what to do about it.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
    ],
  },

  // Added 2026-09-01 — the last ARION nav pages with no teaching copy.
  arion_service_area: {
    title: "Service Area: where you actually work",
    body:
      "The city, state, nearby regions and ZIP codes you serve. This is not just a map on your website: it feeds the local-relevance checks in SEO and decides which searches you're expected to show up for. Set it honestly: claiming the whole state when you work one county makes every ranking report look worse than it is.",
  },
  arion_plugin_provisioning: {
    title: "Plugin Provisioning: connecting your WordPress site",
    body:
      "Makes a one-time code that connects the plugin on your WordPress site to your account, which is what lets the portal read real data and act on the site rather than guessing. Until this is done, website pages here show what we can see from outside only.",
  },

  // 22 Oct 2026 (SCOPE_ARION_REDESIGN step 5): Settings > ARION > Publishing.
  arion_publishing: {
    title: "Publishing: how your website goes live",
    body:
      "Static sends plain, fast files to your host; WordPress keeps the website on WordPress and puts your pages in without a page builder. Below that are the tracking codes (Google Analytics, the Meta pixel, your own scripts) that go on every page the next time you publish, and Comments: Allow comments, off unless you turn it on.",
    // 11 Nov 2026: comments off by default (help/howto/website-comments.ts).
    onPage: [
      {
        title: "Comments",
        body: "Allow comments is off unless you turn it on. Off, nobody can leave a comment anywhere on your website, and the platform checks every day and turns comments back off if anything turns them on. On, each post still starts with comments off: switch them on for a post in its Page settings. It saves as soon as you click it.",
        targetSelector: '[data-tour="publishing-comments"]',
        placement: "top",
      },
      // 20 Nov 2026 (D-INSIGHTS-INTERNAL-TRAFFIC): help/howto/website-exclude-my-visits.ts.
      {
        title: "Your own visits",
        body: "Your own visits count as visits, so the numbers look better than they are. Exclude this browser from my stats opens your website once and leaves that browser out from then on; do it in each browser you use. It does not change visits already counted. Visits from your preview, staging and automated checks are never counted.",
        targetSelector: '[data-tour="publishing-own-visits"]',
        placement: "top",
      },
    ],
    // Self Guided for "Comments" (help/howto/website-comments.ts): looks only; changes nothing.
    doIt: [
      {
        targetSelector: '[data-tour="publishing-comments"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where comments are switched",
        body: "This is the Comments card. Allow comments turns comments on or off for your whole website; Your website right now says what your website holds, and What the platform did lists what the daily check changed. This practice doesn't click the switch. Press Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="publishing-own-visits"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where you leave your own visits out",
        body: "This is the Your own visits card. Exclude this browser from my stats opens your website once and that browser is left out from then on; Count this browser again turns it back on. This practice doesn't press either button.",
        placement: "top",
      },
    ],
  },

  // ARION's Workflows (process-flow phase 3) is ARGUS > Workflows filtered to
  // ARION since 23 Oct 2026; the Dashboard's "Workflows for your website" opens it.
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  arion_website_posts: {
    title: "Posts: your blog",
    body:
      "Every post on your website, newest first. On a website built in Website Studio, posts live on a blog page (a blog, a newsletter or a portfolio). + New post sets a post up and Edit opens its words in Website Studio.",
    more:
      "With none yet, + New post says Your posts need a blog page. Make it and start my post has IDA make the blog page in one click (Blog, with your colors and fonts and IDA's suggestions for each feature), then + New post opens on it. Let me choose the look (4 steps) opens Website Studio on a new blog page with IDA's guide: what it lists and its name, one of 13 looks, then the features one at a time (heading band, featured post, filter bar, post cards, page numbers, subscribe bar, stats strip, call to action), Review (with Back) and Create blog page; Back in Website Studio returns you to your post. The list's links are All, Published, Scheduled (a post with a later date, once there is one), Drafts and Trash, and Details' button reads Schedule for its day when the date is later. Every plan has 1 blog page. Posts go through the same steps as pages: + New post sets the post up (title, address, category, tags, summary, share picture, search title and description, its own header and footer), Start your post shows the post templates, and Website Studio opens on its body. Edit opens a post's body in Website Studio; Details holds the words editor, the date and Publish. Which posts a page shows is the Posts block's Query in Website Studio: Show posts from (a landing page, or every one), Include and Leave out (pick categories and tags with + Add) and Any or All of them. On a WordPress website, Add New Post makes a draft and opens it. An approved blog post from your website agent lands here, ready to publish. A post on your Newsletters page (a blog page that lists Newsletter issues) is an issue of your newsletter: its box says This post is Issue #N of your newsletter, and its buttons read Save draft and Publish with the newsletter.",
    onPage: [
      {
        title: "Start a post here",
        // D-PREWALK-DP-STEP-T3 (29 Nov 2026): the card names the two answers to "Your posts need a blog page" (they were in `more`, which the Tour card does not show).
        body: "+ New post starts a blog post: set it up, pick a template, then write it in Website Studio. With no blog page yet it first asks: Make it and start my post (IDA makes the blog page in one click) or Let me choose the look (IDA's four-step guide). Nothing is on your website until you press Publish.",
        more: "On a WordPress website the button reads Add New Post. Make it and start my post makes the blog page and then opens your post on it; Let me choose the look opens Website Studio with IDA's guide to the blog page, in four steps.",
        targetSelector: '[data-tour="posts-new"]',
        placement: "bottom",
      },
      {
        title: "Edit and Details",
        body: "Edit opens the post's body in Website Studio, under its title, date and picture, with its header and footer greyed. Details is the title, address, picture, categories, tags, search words, the date and Publish.",
        targetSelector: '[data-tour="posts-row-edit"]',
        placement: "left",
      },
      // Newsletter from a post (approved 17 Nov 2026).
      {
        title: "Newsletter issues can be posts too",
        body: "If your newsletter also goes on your website, each issue is a post on a blog page named Newsletters, written here with + New post. Its email is made from the post. A website without a Newsletters page has no issues in this list.",
        more: "To write one: + New post, then pick your Newsletters page as the post's page (its Category and Tags start with the ones in Newsletter settings). The box This post is Issue #N of your newsletter says when it goes: the website as soon as you press Publish with the newsletter, the email at its time to your list, with Open in Newsletter Studio and Send me a test. In Website Studio and in Details the buttons read Save draft (the issue stays a Draft) and Publish with the newsletter (your website is published now, so the post is live, and the issue waits in the queue for its email time). The email is made from the post for inboxes and follows it until you change the email in Newsletter Studio.",
        targetSelector: '[data-tour="posts-new"]',
        placement: "bottom",
      },
      {
        title: "More: Bring posts over from WordPress",
        body: "More (shown once your website has a blog page) holds Bring posts over from WordPress: it copies every published post with its date, author, categories, tags and pictures onto the blog page you choose. Each old WordPress address then goes to the post's new address by itself (SEO, Redirects & 404s). Nothing on WordPress changes, and bringing them over twice never makes a post twice.",
        targetSelector: '[data-tour="posts-more"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Blog and social posts" (Help, 31 Oct 2026): looks and searches; creates nothing.
    doIt: [
      {
        targetSelector: '[data-tour="posts-new"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where a blog post starts",
        body: "+ New post sets the post up (title, address, category, tags, summary, share picture, search words, header and footer), then Next: choose a template, then Website Studio opens on its body. With no blog page yet it first says Your posts need a blog page: Make it and start my post, or Let me choose the look (4 steps). On a WordPress website the button reads Add New Post. This practice doesn't press it.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="posts-search"]',
        advance: "input",
        waitForMs: 6000,
        title: "Find a post",
        body: "Type a word from a post's title: the list narrows to the posts that match (on a WordPress website, press Search posts beside the box). Then press Next. Clear the box to see every post again.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="posts-more"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open More",
        body: "Press More. It holds Bring posts over from WordPress.",
        placement: "bottom",
        whenMissing: "More shows once your website has a blog page.",
      },
      {
        targetSelector: '[data-tour="posts-import"]',
        advance: "next",
        waitForMs: 6000,
        title: "Where WordPress posts come over",
        body: "Bring posts over from WordPress opens a box: Put them on (the blog page) and WordPress website (empty reads your own address), then Bring them over. The old addresses redirect to the new ones by themselves. This practice doesn't press it. Press Next.",
        placement: "bottom",
      },
    ],
  },
  arion_website_menus: {
    title: "Menus: how people get around your website",
    body:
      "The links people click to get around your website. On a website built in Website Studio the menu is part of your header: this page says so, and Open Headers & footers takes you to Brand & Layout, where you change its links. A page nobody can reach from a menu is a page nobody finds.",
    more:
      "On a WordPress website this page holds the menus themselves: add a page you just built, drag it into order, and choose where the menu shows.",
  },
  arion_website_design: {
    title: "Brand & Layout: your site's look, on every page",
    body:
      "Your site's name and tagline on top, then three tabs. Colors and Text set the look once and every page follows. Headers & footers lists every header and footer your website has, each with where it shows, and + New makes another; the chat bubble switch is under the list. A website that is a second brand (its own colors, fonts and logo) sets them in Website Studio: Site settings, Brand kit for this site.",
    onPage: [
      {
        title: "Headers & footers",
        body: "Lists every header and footer: its name, Header or Footer, Shows on, Last changed, Edit (opens it in Website Studio) and Where it shows. When two fit a page, the more specific one wins: a chosen page beats All pages, which beats Entire site; a Not on rule takes it off.",
        targetSelector: '[data-tour="tab-header-footer"]',
        placement: "bottom",
      },
      {
        title: "+ New",
        body: "What are you making? Create header or Create footer, then Next. Name it (only you see the name) and say where it shows: Show on or Not on, with Entire site, All pages, All posts, Blog list, Chosen pages or Chosen posts; the line under the rules names the pages it would land on. Next: choose a template shows only header (or footer) templates, then Website Studio opens on it.",
        targetSelector: '[data-tour="parts-new"]',
        // PBP-51 (28 Nov 2026): + New is on the Headers & footers tab; the stop opens it.
        route: "/app/services/arion_website_design?tab=header-footer",
        placement: "left",
      },
    ],
    // Self Guided for Headers & footers (6 Nov 2026): looks; makes nothing.
    doIt: [
      {
        targetSelector: '[data-tour="tab-header-footer"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Headers & footers",
        body: "Press Headers & footers. The list shows every header and footer and where each one shows.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="parts-where"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where it shows",
        body: "Where it shows opens its rules: Show on or Not on, and the places (Entire site, All pages, All posts, Blog list, Chosen pages, Chosen posts). The line under them names the pages it lands on right now. This practice does not change them: press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="parts-edit"]',
        advance: "next",
        waitForMs: 6000,
        title: "Edit it in Website Studio",
        body: "Edit opens that header or footer in Website Studio with a page under it to preview (Preview under picks another). The header widgets are Site logo, Menu, Button, Phone / hours, Search and Social icons (a Menu's link can open a mega menu: open the link under Content, Links and pick it under Opens); with nothing selected, Header settings has Stick to the top when scrolling, Background when stuck, Hide on phones and Hide on desktops. Press Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="parts-new"]',
        advance: "next",
        waitForMs: 6000,
        title: "Make another",
        body: "+ New starts a new header or footer: Create header or Create footer, its name and where it shows, then a template. This practice stops here and makes nothing.",
        placement: "left",
      },
    ],
  },
  arion_website_shop: {
    title: "Shop: sell and take donations on your website",
    body:
      "Products are your OLIVER catalog, each with its choices (size, color) and stock. Orders lists every sale and gift; each is a paid OLIVER invoice you can mark shipped or refund. Storefront design sets shipping, tax, donations and discount codes, and Website Studio's Shop widgets put it all on your site.",
  },
};
