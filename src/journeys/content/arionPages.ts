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
        title: "Your scores, one click away",
        body: "ARION IA Insights at a glance: your ARION Trend Score and what it is made of. Open Insights goes to your scores and every report; ARGUS opens the Business Pulse across all your products.",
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
        body: "Your ARION Trend Score. Below it are your visitors, search clicks and the Hosting, Console and SEO cards. Website Analytics in the menu has the detail on your traffic.",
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
        targetSelector: '[data-tour="design-builder-open"]',
        advance: "next",
        waitForMs: 8000,
        title: "Where pages are built",
        body: "Open Website Studio builds and changes your pages. Nothing reaches your website until you press Publish now. Help's How To has this section written out step by step (Read it). You can stop here.",
        placement: "bottom",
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
      "Every page on your website, and the one place to change what they say. Open Website Studio builds pages in your brand: the widgets on the left (search them by name), the page in the middle with + Add section under the last section, and the full settings of whatever you click on the right (Content, Style, Advanced). Publish now sends your website live; only the files that changed are sent. On a WordPress website the list below works like WordPress's Pages screen: Add New Page, click a page to edit it, Save draft, then Publish (you are asked first), and Undo last change puts the version before back.",
    onPage: [
      {
        title: "Website Studio",
        body: "Builds your pages in your brand: pick a page at the top (or + New page…: the page name, its address, search title and description, share picture, search engines and menu, then Blank page or A page template), add a section with + Add section on the page, drag widgets in from the left, click anything to change it on the right. The bar on a selected widget has Edit, Duplicate and Delete; right-click for Copy, Paste and Paste style; Delete and Ctrl+Z work too. Your website saves to your account as you work (Saved to your account), and Versions lists your last saves so you can restore one.",
        targetSelector: '[data-tour="design-builder-open"]',
        placement: "bottom",
      },
      {
        title: "Publish",
        body: "Sends your website, the pages built in Website Studio and your posts, to your live website. Nothing goes live until you press Publish now, and it says which version went out.",
        targetSelector: '[data-tour="site-publish-bar"]',
        placement: "bottom",
      },
    ],
    // Self Guided for "Build a web page" (Help, 31 Oct 2026). Adds a section and
    // takes it back out; never presses Publish now.
    doIt: [
      {
        targetSelector: '[data-tour="design-builder-open"]',
        advance: "click",
        waitForMs: 8000,
        title: "Open Website Studio",
        body: "Press Open Website Studio. Your pages open from your account, already in your brand colors and fonts. If it asks Move it to your account, press Move it to your account.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="ds-shell"]',
        advance: "next",
        waitForMs: 6000,
        title: "The first time: Start your website",
        body: "If you see Start your website, press Blank (or A template). If your pages are already there, carry on. Then press Next.",
        placement: "auto",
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
        targetSelector: '[data-tour="ds-account-state"]',
        advance: "next",
        waitForMs: 6000,
        title: "Saved to your account",
        body: "Every change saves to your account by itself a moment later: this box says Saving…, then Saved to your account (your page is back as it was, and that is saved too). Saved in this browser only means your account did not answer; it goes up on the next save that works. Press Next.",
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
        title: "Close the builder",
        body: "Press Back. Nothing went to your website: your website only changes when you press Publish now.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="site-publish-bar"]',
        advance: "next",
        waitForMs: 6000,
        title: "Publish is your step",
        body: "When your pages are ready, Publish now sends them live. This practice stops here and does not press it.",
        placement: "bottom",
      },
    ],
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
    // Self Guided for "SEO basics" (Help, 31 Oct 2026): the tabs only; never presses Fix it.
    doIt: [
      {
        targetSelector: '[data-tour="tab-indexing"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Indexing",
        body: "Press the Indexing tab. It says which of your pages Google has kept and which Bing could not read. A page that is not indexed cannot be found in search.",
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
      "Canvas Studio is the free canvas for social posts, flyers and graphics, already in your brand colors and fonts (logos and icons are made in Media Studio). The page lists Your designs, each with a picture of it; hover one for Rename, Duplicate and Delete. + New Canvas starts a NEW design: Blank Canvas at the size you pick (social sizes, print sizes with bleed, Presentation or Custom) with a name, or Start from a Template. Templates shows every template with a picture of it: click one to look, then Load it; it opens as a new design and the template never changes. Every design saves to your account as you go.",
    onPage: [
      {
        title: "+ New Canvas",
        body: "Blank Canvas: pick a size (you can change it any time inside the canvas, under This design > Size) and a name, then Create canvas. Or Start from a Template. It opens in your colors, fonts and logo and saves to your account as you go.",
        targetSelector: '[data-tour="design-studio-new"]',
        placement: "bottom",
      },
      {
        title: "Templates",
        body: "Our templates and yours, each drawn as it really looks. Search, or pick a category (Posts, Stories, Flyers, Holidays, Promotions, Print); hover a card for what it is for. Click one, then press Load and its name: it opens as a new design. Your templates (saved with Save as template inside the canvas) have Rename and Delete.",
        targetSelector: '[data-tour="canvas-templates"]',
        placement: "bottom",
      },
      {
        title: "What the new editor does not do yet",
        body: "Open it for the list (more than one page, charts, curved text and effects, picture masks, gradients, flips, Smart Resize). An old design that uses one of these says so before it opens.",
        targetSelector: '[data-tour="canvas-not-yet"]',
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
        body: "Blank Canvas is chosen: the sizes below it, then a Name (Untitled canvas). Start from a Template opens the templates with a picture of each. This time, stay on Blank Canvas and press Next.",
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
      "Media Studio is where your logo, icons and banners are made, and where every picture is kept: uploads, generated images, logos and finished designs. + New Media starts a NEW one: Blank Media (Logo, Wide logo, Icon, Banner or Custom) or Start from a Template (logo starters made from your business name, icons, banners). Templates shows them all with a picture of each. Make or edit your logo opens the logo saved on your account (or starts one), and it saves as you go; Set as business logo puts it on your website, invoices, proposals and emails. Your colors, fonts and logo themselves live in Brand kit (the link under the logo box).",
    onPage: [
      {
        title: "+ New Media",
        body: "Blank Media: pick Logo (800 x 800), Wide logo (1200 x 400), Icon (512 x 512), Banner (1500 x 500) or Custom, name it, then Create. Or Start from a Template. It opens in your brand and saves to your account as you go.",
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
        body: "Opens the logo saved on your account, or starts one in your brand. Every version (primary, horizontal, icon, on light, on dark) is drawn from one design, as SVG or PNG.",
        targetSelector: '[data-tour="design-hub-door"]',
        placement: "bottom",
      },
    ],
    // Self Guided for Media Studio (2 Nov 2026, + New Media): opens a blank
    // icon and looks at where it is kept; changes nothing.
    doIt: [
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
        body: "Not saved yet means nothing has changed; change anything and it is Saved to your account. Press Back at the top left to leave; nothing was changed, so nothing was saved.",
        placement: "bottom",
      },
    ],
  },
  my_brand_calendar: {
    title: "Social Studio — the calendar, then every post",
    body:
      "What's scheduled and what's already gone out, across your connected channels. + New post opens the composer: where it goes, the words, a picture, then Publish now or Schedule for later. Below the calendar is every post with how it did, and the Google Business posts. Click a post on the calendar to reschedule or cancel it.",
    onPage: [
      {
        title: "New post",
        body: "Write once and post to every channel you connected. Publish now, or Schedule for later with a day and time.",
        targetSelector: '[data-tour="social-new-post"]',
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
        body: "Press New post. The composer opens.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="social-post-body"]',
        advance: "input",
        waitForMs: 6000,
        title: "Write it",
        body: "Type a line in What do you want to share today?. The preview shows how it looks on each channel you picked under Destinations.",
        placement: "right",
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

  // ── Insights (one row under Dashboard since 23 Oct 2026) ────────────────
  arion_ia_insights_health: {
    title: "Insights — your scores, then straight to the reports",
    body:
      "The Business Pulse and your ARION Score first, each with one plain sentence on what moved it, then one card per area: Search Visibility, Local Presence, Audience & Conversion, Content, Technical & Site Health, Social, and the modeled Intelligence areas. Open an area for its Summary: the score, the one sentence, its sections and the top priorities. Each section and each report is a tab, and the address keeps the tab, so a link, a refresh or Back lands on the same one.",
    onPage: [
      { title: "Your scores", body: "The Business Pulse, then ARION's own scores. Each shows the change since last month and one sentence on what moved it.", targetSelector: '[data-tour="insights-scores"]', placement: "bottom" },
      { title: "Two clicks to a report", body: "Open an area, then press a report's button on its section card. Or open the area, its section tab, then the report tab: three clicks at most.", targetSelector: '[data-tour="insights-area-card"]', placement: "bottom" },
      { title: "All reports", body: "Every report in one list, searchable by name, question or area. Your SEO report opens from here too.", targetSelector: '[data-tour="insights-all-reports"]', placement: "top" },
    ],
    // Self Guided for "Insights basics" and "Reading your Insights" (Help, 31 Oct 2026): look and open only.
    doIt: [
      {
        targetSelector: '[data-tour="insights-scores"]',
        advance: "next",
        waitForMs: 8000,
        title: "Read your scores",
        body: "Each score is out of 100, with the change since last month and one sentence on what moved it. Read the sentence first: it says where to look.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-area-card"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open an area",
        body: "Click an area card, Search Visibility for example. It opens on its Summary.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-area-tabs"]',
        advance: "next",
        waitForMs: 8000,
        title: "The area's tabs",
        body: "Summary first: the score, the one sentence, its sections and the top priorities. Each section is a tab, and each report is a tab under it. A link or a refresh keeps the tab you are on.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="insights-report-search"]',
        route: "/app/services/arion_ia_insights_reports",
        advance: "input",
        waitForMs: 8000,
        title: "Find any report",
        body: "This is All reports. Type a name, a question or an area, like traffic or reviews, to find a report. Click a row to open it in its area's tab.",
        placement: "bottom",
      },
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
    title: "An Intelligence area — the same data, modeled",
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
      "Every post on your website, newest first. On a website built in Website Studio, posts live on a landing page (a blog, a newsletter or a portfolio): New post opens the editor with the title, the words, a picture, the search engine fields and Publish (Save draft, or a later date). On a WordPress website, Add New Post makes a draft and opens it. An approved blog post from your website agent lands here, ready to publish.",
    onPage: [
      {
        title: "Start a post here",
        body: "New post (Add New Post on a WordPress website) starts a blog post. Nothing is on your website until you press Publish.",
        targetSelector: '[data-tour="posts-new"]',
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
        body: "New post opens the editor: Add a title, write the post, add a picture, fill Search engines, then Save draft or Publish. On a WordPress website the button reads Add New Post, and it makes the draft as soon as you press it. This practice doesn't press it.",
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
    ],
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
      "Products are your OLIVER catalog, each with its choices (size, color) and stock. Orders lists every sale and gift; each is a paid OLIVER invoice you can mark shipped or refund. Storefront design sets shipping, tax, donations and discount codes, and Website Studio's Shop widgets put it all on your site.",
  },
};
