// journeys/content/websiteBuild.ts — Gate B for "AI website in minutes"
// (Brandon's approved mockup, 6 Nov 2026; https://claude.ai/artifact/PCAyaAX4YrBZPqQkzGuevn):
//
//   "Build your website in minutes"  the Tour of steps A to G, the screens a
//                                    business sees after paying for ARION (and
//                                    IA in the consulting wizard). They run
//                                    before the portal, so these stops explain
//                                    each screen in the middle of the page.
//   "Your new website"               H, the Website Tour: the first portal
//                                    visit after a build (WebsiteTourAutoStart),
//                                    Website > Pages, Edit on Home and Website
//                                    Studio, Brand & Layout's headers and
//                                    footers, Publish, ending on the Pages list.
//                                    Its Self Guided clicks the same places and
//                                    never changes anything.
//
// The template library's screens (walks/MOCKUP_TEMPLATE_LIBRARY_SCREENS_2026-11-16.html, 16 Nov 2026) are in
// A (Year you started), B (up to 6 photos), F (the pictures line) and G (Try another style, what was left out):
// they show only when the website is written from the owner's answers (arion-api ARION_TEMPLATE_CONTENT on).
// Words read from src/arion/build/WebsiteBuildWizard.tsx, src/arion/build/templateScreens.ts, src/arion/sites/PlatformPages.tsx,
// src/arion/sites/HeadersFooters.tsx and src/arion/sites/SitePublishBar.tsx.
// The steps join the Digital Presence journey (arionJourney.ts), last, so the
// Website Tour started from its first step plays only its own five stops.
import type { JourneyStep } from "../types";
import { BRAND as PLATFORM_BRAND } from "../../config/brand";

const PAGES = "/app/services/arion_website_pages";
const BRAND = "/app/services/arion_website_design";
const OVERVIEW = "/app/services/arion_website_overview";
const BUILD = "Build your website in minutes";
const TOUR = "Your new website";

export const WEBSITE_TOUR_FIRST_STEP = "arion.newsite_pages";

export const WEBSITE_BUILD_STEPS: JourneyStep[] = [
  {
    id: "arion.newsite_build", label: "A. Your business", sectionLabel: BUILD,
    keywords: ["build my website", "ai website", "website in minutes", "new website", "make my website", "year you started", "years in business"],
    explain: {
      title: "A. Tell us about your business",
      body: "A new website is built in seven screens, A to G, after you pay for ARION (or by your consultant), before the portal opens. Update my whole site with AI, here, opens the same steps for the website you have. A is your Business Profile, filled in from what it already has. Step 1 is the whole profile, filled in from what it already has: name, what you do, your services one per line (each gets its own page), where you work, phone, email, address, opening hours, what makes you different, your story, how you sound, licenses, where your reviews are, social links and your team. When your website is written from your answers, Year you started is there too: it is optional, and your website says how long you have been in business only when you fill it in. Anything you change is saved back to your Business Profile. Bought ARION with another product? After your sign-in comes Your company (Tell us about your business, once for every product), then these steps, then Open my portal.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_brand", label: "B. Brand", sectionLabel: BUILD,
    keywords: ["website colors", "website logo", "brand kit website", "upload my photos", "my own photos on my website"],
    explain: {
      title: "B. Your brand",
      body: "Start from I have a brand, We are brand new: decide for me (IDA makes 3 brands from your interview; Shuffle for more) or Skip for now. Then Logo (upload yours, or your name as a word logo), Colors (main, second and accent, with an easy to read check), Fonts (headings and text, each shown in its own font), More branding (tagline, voice and icon style) and a live preview, and your pictures: your own job photos, or stand-ins that are marked as stand-ins until you replace them. When your website is written from your answers, Use my own job photos takes up to 6: the top of your Home page, your About page and up to 4 service pages. Press Upload a photo on each, or paste its address; any place you leave empty gets a drawn stand-in in your brand colors. It is filled in from your Brand kit and saved back to it. No brand yet? We suggest colors and fonts for your kind of business.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_look", label: "C. Pick a look", sectionLabel: BUILD,
    keywords: ["website look", "website style", "bold classic modern minimal"],
    explain: {
      title: "C. Pick a look",
      body: "Classic, Bold, Modern or Minimal. Every look uses your brand colors and fonts. Bold adds two accent colors worked out from your brand colors: Use them, or Pick my own. You can switch looks later in Website Studio (Theme) without retyping a word.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_pages_pick", label: "D. Pages", sectionLabel: BUILD,
    keywords: ["which pages", "website pages built"],
    explain: {
      title: "D. Your pages",
      body: "Ticked pages are built now: Home, Services plus one page for each service, About, and Contact with a form connected to your " + PLATFORM_BRAND.platformName + " CRM. Reviews, Service area and Blog are there to tick. Your main header and footer are made too, and show on every page. You can add more pages any time with + New page.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_address", label: "E. Type + address", sectionLabel: BUILD,
    keywords: ["fast website", "wordpress website", "free address", "buy a domain", "bring my domain"],
    explain: {
      title: "E. Website type and address",
      body: "Fast website (recommended) publishes your pages as fast, clean files; WordPress (PHP) is still a choice, and you still build in Website Studio. Then the address: a free address now (yourname." + PLATFORM_BRAND.appDomain + "), Buy a domain (registered to your business, with privacy protection; Standard, Pro and Business include a domain at the regular yearly price, otherwise you see one yearly total), or Bring a domain I own. Build my website starts it.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_building", label: "F. Building", sectionLabel: BUILD,
    keywords: ["building my website", "how long does the website take"],
    explain: {
      title: "F. Building your website",
      body: "Usually 3 to 5 minutes, and you can leave the page: we email you when it is ready. Each line ticks as it happens: your brand kit saved, your address set up, your Home page, your Services pages, About and Contact written, your pictures made, your header and footer, every page checked, and a preview published. When your website is written from your answers, the pictures line says Your photos are used, and any place still empty gets a drawn stand-in until you add yours in Website Studio.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_ready", label: "G. Ready", sectionLabel: BUILD,
    keywords: ["website ready", "open my portal", "send it to the client"],
    explain: {
      title: "G. Your website is ready",
      body: "The preview of your new website, See it full size, and Open my portal, which signs you in and starts the Website Tour. Stand-in pictures and sample reviews are marked: replace them with your own in Website Studio. When your consultant builds it for you, Ready also has Send it to the client.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
  {
    id: "arion.newsite_restyle", label: "G. Try another style", sectionLabel: BUILD,
    keywords: ["try another style", "different words on my website", "another layout", "what was left out", "your website can say more"],
    explain: {
      title: "G. Try another style",
      body: "When your website is written from your answers, Ready has Try another style: the same facts in other words and another layout, as often as you like. The style you have now is kept in Versions in Website Studio. If a part of a page had nothing true to say, Your website can say more lists it with the answer that would fill it (for example your opening hours or the towns you work in); Add them and build again goes back to your business details with every answer kept. When your consultant builds it for you, they also see the IDA Basic check.",
      // Where it lives (D-TOUR-DP-WIDGET-STOPS-NO-RING, 29 Nov 2026): these screens run before the portal opens; in
      // the portal, Update my whole site with AI (Website > Overview) opens the same steps, so the stop lights it.
      route: OVERVIEW, targetSelector: '[data-tour="website-ai-update"]', placement: "bottom",
      whenMissing: "Update my whole site with AI is at the top of Digital Presence, Website, Overview.",
    },
  },
];

export const WEBSITE_TOUR_STEPS: JourneyStep[] = [
  {
    id: WEBSITE_TOUR_FIRST_STEP, label: "Your pages", sectionLabel: TOUR, route: PAGES,
    keywords: ["website tour", "my new website", "where are my pages"],
    explain: {
      title: "Your website, step 1 of 5",
      body: "This is your new website. Every page the AI built is listed here, with its search score and speed. Let's open your pages so you can change any word or picture.",
      // The first page in the list (it lit the + New page button; sixth pre-walk pass, 27 Nov 2026). No page yet: the button.
      targetSelector: '[data-tour="pages-first-page"], [data-tour="pages-new"]', placement: "bottom",
      whenMissing: "Your pages are listed on Digital Presence, Website, Pages.",
    },
    doIt: [
      { targetSelector: '[data-tour="pages-new"]', route: PAGES, advance: "next", waitForMs: 8000, title: "Your pages", body: "Every page of your new website is in this list. + New page adds another any time. Press Next.", placement: "bottom" },
    ],
  },
  {
    id: "arion.newsite_edit", label: "Edit on Home", sectionLabel: TOUR, route: PAGES,
    keywords: ["edit my home page", "change words on my website"],
    explain: {
      title: "Step 2 of 5: Edit on Home",
      body: "Edit on a page opens it in Website Studio. Start with Home: click any word or picture to change it, and it saves to your account as you go. Stand-in pictures are marked; replace them with your own photos.",
      targetSelector: '[data-tour="pages-row-edit"]', placement: "bottom",
      whenMissing: "Each page's row has Edit.",
    },
    doIt: [
      { targetSelector: '[data-tour="pages-row-edit"]', route: PAGES, advance: "next", waitForMs: 8000, title: "Edit opens Website Studio", body: "Edit on the Home row opens it in Website Studio. Look, then press Next; nothing changes until you do.", placement: "bottom" },
    ],
  },
  {
    id: "arion.newsite_studio", label: "Website Studio", sectionLabel: TOUR, route: PAGES,
    keywords: ["website studio", "how do i change my website"],
    explain: {
      title: "Step 3 of 5: Website Studio",
      body: "In Website Studio, widgets are on the left and settings on the right. Click anything to change it; double-click words to type on them. Ask IDA writes words or makes a picture. Your work saves by itself (Saved to your account), and Versions keeps your last saves.",
      placement: "center",
    },
  },
  {
    id: "arion.newsite_parts", label: "Headers & footers", sectionLabel: TOUR, route: BRAND,
    keywords: ["my header", "my footer", "change my menu"],
    explain: {
      title: "Step 4 of 5: your header and footer",
      body: "Brand & Layout, Headers & footers, holds the Main header and Main footer the AI made (logo, menu, phone, Request a quote button). They show on every page; Edit opens one in Website Studio.",
      targetSelector: '[data-tour="tab-header-footer"]', placement: "bottom",
      whenMissing: "Headers & footers is a tab on Digital Presence, Website, Brand & Layout.",
    },
    doIt: [
      { targetSelector: '[data-tour="tab-header-footer"]', route: BRAND, advance: "click", waitForMs: 8000, title: "Open Headers & footers", body: "Click Headers & footers. Your Main header and Main footer are listed there.", placement: "bottom" },
      { targetSelector: '[data-tour="parts-edit"]', advance: "next", waitForMs: 8000, title: "Edit opens it", body: "Edit opens the header or footer in Website Studio. Press Next; nothing changes.", placement: "bottom" },
    ],
  },
  {
    id: "arion.newsite_publish", label: "Publish", sectionLabel: TOUR, route: PAGES,
    keywords: ["publish my website", "make my changes live"],
    explain: {
      title: "Step 5 of 5: Publish",
      body: "Your changes reach your live website when you press Publish, in Website Studio or on the page's row in this list. Each page says Live, Draft or Unpublished changes. Publish says which version is live, with Open it to see it. If a page holds a widget this version of Website Studio cannot publish, the publish still goes ahead and says Published with a problem, naming the page and the widget, because that spot is empty on your live website. That is the whole of it: your pages are back in this list whenever you want to change them.",
      targetSelector: '[data-testid="page-status"]', placement: "right",
      whenMissing: "Each page's status and its Publish are on Digital Presence, Website, Pages.",
    },
    doIt: [
      { targetSelector: '[data-testid="page-status"]', route: PAGES, advance: "next", waitForMs: 8000, title: "Publish", body: "A page that says Draft or Unpublished changes has Publish on its row: it sends that page live. Do not press it now unless the page is ready. After a publish, the note says which version is live, or Published with a problem and which widget on which page was left out. You can stop here: your pages are listed below.", placement: "right" },
    ],
  },
];
