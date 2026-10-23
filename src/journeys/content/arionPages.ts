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

export const ARION_PAGES: PageContentMap = {
  // ── Dashboard ───────────────────────────────────────────────────────────
  arion_dashboard: {
    title: "Your website at a glance",
    body:
      "Start here. This is the one screen that tells you whether your site is healthy, being found, and getting visitors — without opening anything else. Everything below in the menu is the detail behind one of these numbers.",
    onPage: [
      {
        title: "The site you're working on",
        body: "The domain, when it was created, and when it last changed. Run more than one site and you switch between them here — everything on screen then refers to that site.",
        targetSelector: '[data-tour="site-domain"]',
        placement: "bottom",
      },
      {
        // ARION pack 2 (D-ARION-G) replaced this step. It used to point at a
        // WP Admin button and say "if you remember one button here, make it
        // this one" — and that button is IA staff only now, so the step was
        // about to point a client at something they cannot see.
        title: "Where you actually change your website",
        body: "Everything you edit lives under Website. Pages is where you write and publish a page, Posts is your blog, Menus is what people click to get around, and Brand & Layout holds your colors, text styles, header and footer. You never sign in anywhere else — this is the whole of it.",
        targetSelector: "a[href='/app/services/arion_website_pages']",
        placement: "right",
      },
      {
        title: "Workflows for your website",
        body: "Steps that run on their own when something happens on your website: a form is sent, a review comes in, a page is published. They are built in the one Workflow Builder, and this opens it showing ARION's. A step your plan does not include shows the plan it needs.",
        targetSelector: '[data-tour="arion-dashboard-workflows"]',
        placement: "top",
      },
    ],
  },

  // ── Website ─────────────────────────────────────────────────────────────
  arion_website_overview: {
    body:
      "The health of the site itself — is it up, is it fast, is the certificate valid, is the plugin talking to us. When someone says \"my website is broken\", this is the first page to open.",
  },
  arion_website_pages: {
    body:
      "Every page on your site, and the one place to change what they say. Open a page and you get the builder: the page as a visitor sees it, a panel of sections and parts beside it, and an inspector for the pictures, links and how-many. Type straight onto the page. Preview shows it on your own site, Publish puts it live, Undo puts the last version straight back. Anything built by hand on the site itself is shown but left alone — and offered as \"make it editable\" where we can recognize it.",
  },
  arion_website_staging: {
    body:
      "A private copy of your site only you can see. Try the redesign, break it, try again, then push it live when you're happy. For anything bigger than changing a paragraph, work here first — it's what makes experimenting safe.",
  },

  // ── Hosting ─────────────────────────────────────────────────────────────
  arion_hosting_overview: {
    body:
      "Where your site actually lives — the plan, the server, disk and bandwidth. Mostly you'll never touch this; it's here for when you need to prove something to a developer.",
  },
  arion_hosting_domain_dns: {
    body:
      "Your domain name and its DNS records. Two things matter: the domain doesn't expire, and the SSL certificate stays valid. An expired certificate shows every visitor a security warning, which costs you more than a slow month of SEO.",
  },
  arion_hosting_backups: {
    title: "Backups — the page that makes everything else safe",
    body:
      "Your site is backed up automatically and you can roll back to an earlier day yourself. Look at this once so you believe it: the reason most owners never touch their own website is fear of breaking it permanently. You can't.",
  },

  // ── Moved by the 22 Oct 2026 navigation: Security (Hosting), Site speed (Website Analytics), Media (Website) ──
  arion_website_security_overview: {
    title: "Security — scans, sign-in protection, and the WordPress tabs",
    body:
      "Scans and sign-in protection. Most hacked small-business sites weren't targeted; they had an unpatched door open. On a WordPress site, Vulnerabilities (known weak spots, treat the criticals as real) and Plugins (updates waiting) are tabs here.",
  },
  arion_website_performance_cache: {
    title: "Site speed — how fast your website feels",
    body:
      "Core Web Vitals: Google's measure of how fast your site feels to a real person. Load time is a ranking factor and a bounce factor: a slow page loses the visitor before your words get a chance.",
  },
  arion_website_performance_images: {
    title: "Media — the pictures on your website",
    body:
      "Images are the usual reason a site is slow: a photo straight off a phone can be twenty times bigger than it needs to be. This shows every picture and makes them lighter without a difference you can see.",
  },

  // ── Website Analytics ───────────────────────────────────────────────────
  arion_analytics_overview: {
    body:
      "Who visited, how many, and the trend. If Google Analytics isn't connected yet, this and the next four pages stay dark — connecting it is the highest-value five minutes in ARION.",
  },
  arion_analytics_traffic: {
    body:
      "Where visitors came from — search, direct, social, referral, paid. The mix matters more than the total: all-search is fragile, all-direct means nothing new is finding you.",
  },
  arion_analytics_audience: {
    body:
      "Who they are — devices, cities, new versus returning. The city breakdown is the one to check: if most of your traffic is outside your service area, your content is attracting the wrong people.",
  },
  arion_analytics_content: {
    body:
      "Which pages actually get read. Usually a surprise — a page you forgot about is doing the work while the one you labored over sits idle. Put your effort where the traffic already is.",
  },
  arion_analytics_conversions: {
    body:
      "Visits that turned into something — a form, a call, a booking. This is the number that connects the website to money. Everything else on the analytics pages is a means to this.",
  },

  // ── SEO ─────────────────────────────────────────────────────────────────
  arion_seo_overview: {
    body:
      "What to do next comes first: three to five actions chosen from your own data, each with the button that does it. Then your search health in one score, with what's moving it. Search moves slowly — check this monthly, not daily, or you'll be reacting to noise.",
  },
  arion_seo_rankings: {
    title: "Keywords & Rankings — what customers type, and where you show up",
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
      "A crawl of your site looking for the technical things that quietly hold rankings back: broken links, missing titles, redirect chains. Work the errors first and ignore most warnings: Fix it changes what is safe to change (and Undo puts it back), Approve shows new words for you to accept, How to says what to do. The Indexing tab says whether Google has actually kept your pages and which pages Bing could not read; a page that isn't indexed cannot rank at all. Competitor content gap lists services you sell that competitors have a page for and you do not.",
  },
  arion_seo_redirects: {
    title: "Redirects & 404s — keep old addresses working",
    body:
      "Pages people could not find comes first: addresses someone asked for that your website does not have, most asked first (your website's own 404 page tells us). Redirect it sends one to the right page. Redirects lists them all: yours, and the ones made by themselves when a post's, landing page's, category's or tag's address changed. Good means moved for good (what search engines want); For now is for a sale or a short closure. A change reaches your website the next time you publish.",
  },
  arion_seo_links_mentions: {
    title: "Links & Mentions — who links to you",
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
    title: "Google Business Profile — for a local business this outranks your website",
    body:
      "When someone searches for what you do near where they are, Google shows map listings first. That listing — hours, photos, services, reviews — does more work than your homepage. If you fix one thing this month, make it this. Google posts now live in Social Studio.",
  },
  arion_business_locations: {
    body:
      "Your address, hours and service area as Google shows them. Wrong hours is the single most expensive small error in local search: someone drives to you and you're shut.",
  },
  arion_business_reviews: {
    title: "Reviews — the cheapest advantage available to you",
    body:
      "About 89% of customers expect a reply and only around 5% of businesses give one. Answer everything within a couple of days, especially the negatives — a calm reply to a bad review persuades more future customers than the five-star ones do.",
  },
  arion_business_listings: {
    title: "Listings — Google, Bing and Apple in one place",
    body:
      "Your business on Google, Bing Places and Apple Maps. Every iPhone reads Apple's listing, not Google's, and Bing feeds Copilot, so a listing you haven't claimed is a customer who can't find you. All shows the three side by side; each has its own tab.",
  },
  arion_business_insights: {
    body:
      "How people found the listing and what they did — calls, direction requests, website clicks. These are people trying to reach you, so it's closer to revenue than most website metrics.",
  },
  arion_business_services: {
    body:
      "The services listed on your profile. Fill these in properly — they're matched against what people search for, and a thin list means you simply don't appear for half of what you actually do.",
  },

  // ── Creative Studio ─────────────────────────────────────────────────
  my_brand_voice: {
    title: "Brand kit — your brand, in one place",
    body:
      "Your logo, colors, text styles and voice. Every builder, every page and every email reads them from here, so change your brand once and everything follows. The Voice tab checks your copy against how you said you sound.",
  },
  my_brand_templates: {
    title: "Design Studio — designs already in your brand",
    body:
      "Reusable designs in your brand colors and fonts. Build a layout once and every future post starts at eighty percent done, which is the difference between posting regularly and posting once.",
  },
  my_brand_calendar: {
    title: "Social Studio — the calendar, then every post",
    body:
      "What's scheduled and what's already gone out, across your connected channels. Below the calendar is every post with how it did, and the Google Business posts. The calendar is what turns \"we should post more\" into an actual plan.",
  },

  // ── Insights (one row under Dashboard since 23 Oct 2026) ────────────────
  arion_ia_insights_health: {
    title: "Insights — your scores, then straight to the reports",
    body:
      "The Business Pulse and your ARION score first, each with one plain sentence on what moved it, then one card per area: Search Visibility, Local Presence, Audience & Conversion, Content, Technical & Site Health, Social, and the modelled Intelligence areas. Open an area for its Summary: the score, the one sentence, its sections and the top priorities. Each section and each report is a tab, and the address keeps the tab, so a link, a refresh or Back lands on the same one.",
    onPage: [
      { title: "Two clicks to a report", body: "Open an area, then press a report's button on its section card. Or open the area, its section tab, then the report tab: three clicks at most." },
      { title: "All reports", body: "Every report in one list, searchable by name, question or area. Your SEO report opens from here too." },
    ],
  },
  // Standing convention: a feature build updates its own walkthrough in the
  // same change. Journey steps are GENERATED from live nav, so a new page with
  // no authored copy is reported by missingPageContent().
  arion_ia_insights_reports: {
    title: "All reports — every ARION report, searchable",
    body: "Every report we produce for your site, by area. Search by name, the question it answers, or the area. Each row opens the report in its own tab on the area page: the same report, the same address.",
  },
  arion_ia_insights_trends: {
    title: "A Trends area — scored on where you stand and which way you're moving",
    body:
      "Each area opens on its Summary. Open an area for its Summary: the score, the one sentence, its sections and the top priorities. Each section and each report is a tab, and the address keeps the tab, so a link, a refresh or Back lands on the same one.",
  },
  arion_ia_insights_intelligence: {
    title: "An Intelligence area — the same data, modelled",
    body:
      "Where things are heading, what's unusual, and where effort pays off most, in the same Summary-and-tabs shape as Trends. Start with the opportunities; they're ranked by what they're actually worth.",
  },

  // Added 2026-09-01 — the last ARION nav pages with no teaching copy.
  arion_service_area: {
    title: "Service Area — where you actually work",
    body:
      "The towns and radius you serve. This is not just a map on your website: it feeds the local-relevance checks in SEO and decides which searches you're expected to show up for. Set it honestly — claiming the whole state when you work one county makes every ranking report look worse than it is.",
  },
  arion_plugin_provisioning: {
    title: "Plugin Provisioning — connecting your WordPress site",
    body:
      "Installs and configures the IA plugin on your site, which is what lets the portal read real data and act on the site rather than guessing. Until this is done, website pages here show what we can see from outside only.",
  },

  // 22 Oct 2026 (SCOPE_ARION_REDESIGN step 5): Settings > ARION > Publishing.
  arion_publishing: {
    title: "Publishing — how your website goes live",
    body:
      "Static sends plain, fast files to your host; WordPress keeps the website on WordPress and puts your pages in without a page builder. Below that are the tracking codes (Google Analytics, the Meta pixel, your own scripts) that go on every page the next time you publish.",
  },

  // ARION's Workflows (process-flow phase 3) is ARGUS > Workflows filtered to
  // ARION since 23 Oct 2026; the Dashboard's "Workflows for your website" opens it.
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  arion_website_posts: {
    title: "Posts — your blog",
    body:
      "Every post on your website, newest first, the way WordPress lists them. Add New Post opens the editor on a headline and a paragraph; an approved blog post from your website agent lands here, ready to publish.",
  },
  arion_website_menus: {
    title: "Menus — how people get around your website",
    body:
      "The links at the top and bottom of your website. Add a page you just built, drag it into order, and choose where the menu shows. A page nobody can reach from a menu is a page nobody finds.",
  },
  arion_website_design: {
    title: "Brand & Layout — your site's look, on every page",
    body:
      "Your site's name and tagline on top, then three tabs. Colors and Text set the look once and every page follows. Header & footer is what sits on every page, with your Book now button and the chat bubble.",
  },
  arion_website_shop: {
    title: "Shop — sell and take donations on your website",
    body:
      "Products are your OLIVER catalog, each with its choices (size, color) and stock. Orders lists every sale and gift; each is a paid OLIVER invoice you can mark shipped or refund. Storefront design sets shipping, tax, donations and discount codes, and the Design Builder's Shop widgets put it all on your site.",
  },
};
