import type { HelpTopic } from "./types";

// Headers and footers (Brandon's approved mockup, 15 Nov 2026,
// knowledge-base/projects/MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15.html; Gate B).
// Words read 15 Nov 2026 from:
//   src/arion/sites/HeadersFooters.tsx       the list, + New, Where it shows, Save
//   src/design/siteParts.ts                  resolvePart: which header a page gets
//   src/design/samples/siteStarts.ts         every header and footer start
//   src/design/ui/DesignBuilder.tsx          Header settings (sticky), Desktop / Tablet / Phone
//   src/design/widgets/site.ts               the Menu's Fold into a button on and On a phone (in a header)
// The Tour and Self Guided are the Digital Presence walkthrough's "Build your header and footer"
// section (journeys/content/headersFooters.ts). Mega menus (a Menu link's Opens) are built on
// feat/studio-mega-menu-1115; its own How To is "Build a mega menu".
export const TOPIC: HelpTopic = {
  id: "headers-footers",
  group: "arion",
  title: "Headers and footers",
  short: "Headers and footers",
  section: "Build your header and footer",
  answer:
    "Your header and footer show on every page they fit. They live in {path}, in its Headers & footers tab: the list of every header and footer, where each one shows, + New to make another, and Edit to change one in Website Studio. Change a header once and every page that uses it changes.",
  learn: "To learn how to build your header and footer:",
  path: ["Digital Presence", "Website", "Brand & Layout"],
  open: { label: "Open Headers & footers", route: "/app/services/arion_website_design?tab=header-footer" },
  tour: ["arion.parts_build"],
  selfGuided: ["arion.parts_build"],
  asks: [
    "build my header and footer",
    "make a new footer",
    "change my website footer",
    "change the header on every page",
    "a different header on one page",
    "footer with a contact form",
    "footer with service areas",
    "designed and powered by line",
    "make my header stick to the top",
    "how does my menu look on a phone",
  ],
  minutes: 8,
  updated: "2026-11-15",
  sections: [
    {
      heading: "What they are",
      text: [
        "The header is the band at the top of your pages: logo, menu, a button. The footer is the band at the bottom: contact details, links, social icons, the small print.",
        "One header is shared by every page it shows on. Change it once in Website Studio and every one of those pages changes with it; you never change it page by page. The same goes for a footer.",
        "Every start is only a starting point, built from ordinary widgets. After you pick one you change anything on it in Website Studio, like a page.",
      ],
    },
    {
      heading: "The header starts",
      text: [
        "Classic with a button: your logo on the left, the menu and a Book now button on the right. For most websites.",
        "Logo and menu: your logo on the left and the menu on the right, nothing else. A clean, quiet top of the page.",
        "Top bar and menu: a thin bar with your phone and hours over your logo and menu. For businesses people call.",
        "Centered logo: your logo in the middle with the menu centered under it. For a shop, a restaurant or a studio.",
        "Any header can get a mega menu too (see Mega menus below).",
      ],
    },
    {
      heading: "The footer starts",
      text: [
        "Simple footer: one line, your name, on your dark color. For a small website.",
        "Contact and links: who you are, your pages, how to reach you, then the small print. For most websites.",
        "Social and small print: your social icons centered over the small print. For a business that lives on social media.",
        "Call to action with a form: a big Ready to get started?, a line, your phone and a message form (name, phone, email, message), then your phone, address, hours and social icons in a row, and a small line with your name, address and phone. The form asks for a phone number, so it keeps texting consent: an unticked Yes, you may text me about my request box and a consent line under the button.",
        "Link columns: your logo and a one-line promise, up to four columns of links, a Talk to us column with your phone, hours and your booking button, an optional line (for example a partner or sister company), then the small print: the year and your name on the left, Sign in, Privacy, Terms and social icons on the right.",
        "Columns with service areas: your name and what you do and where, Contact, the towns you serve, Quick links, then a small line with the year, your name, your city and your tagline.",
        "Logo, address and phone: centered and short, with your logo, address, phone and a Privacy Policy link. When an agency looks after your website, a small Designed and powered by line under it names that agency; with no agency the line is left out.",
        "Words like Your address and Your town are there for you to replace: click each one in Website Studio and put in your own.",
      ],
    },
    {
      heading: "Steps: make a header or footer",
      steps: [
        "Open Digital Presence → Website → Brand & Layout and press Headers & footers.",
        "Press + New. Pick Create header or Create footer, then press Next.",
        "Type a Name (only you see it) and say where it shows (next section). Press Next: choose a template.",
        "Click a start, then press Load and its name at the bottom, or press Start from an empty header (or footer). Website Studio opens on it, with a page under it to preview; Preview under picks another page.",
        "Click the logo, the menu or any words and change them on the right. It saves to your account as you work.",
        "Press Back. Publish now, on Digital Presence → Website → Pages, sends it to your live website.",
      ],
    },
    {
      heading: "Where it shows: which header a page gets",
      text: [
        "Each header and footer has rules: Show on or Not on, and a place: Entire site, All pages, All posts, Blog list, Chosen pages or Chosen posts. The line under the rules names the pages it lands on right now.",
        "When two headers fit the same page, one rule picks: first, a page's own choice (New page, Header and Footer) beats every rule, and No header means none. Next, a Not on rule takes it off that page whatever else fits. Then the more specific Show on wins: a chosen page or post beats All pages, All posts or Blog list, which beat Entire site. If both are just as specific, the one changed last wins.",
        "So a Main header on Entire site and a Landing header on one chosen page means that page gets the Landing header and every other page gets the Main header.",
      ],
      steps: [
        "To change where one shows, press Where it shows on its row.",
        "To delete one, press Delete on its row, then Yes, delete. Pages that had chosen it go back to the rules. Publish sends the change to your website.",
        "Change the rules (+ Add a rule adds one, Remove takes one off) and check the line under them.",
        "Press Save.",
      ],
    },
    {
      heading: "Sticky headers, phones and mega menus",
      text: [
        "Sticky header: in Website Studio, with nothing selected, Header settings has Stick to the top when scrolling, and then Background when stuck, the color it takes once the page scrolls under it. Hide on phones and Hide on desktops show a header on one kind of screen only.",
        "The phone menu: on tablets and phones the menu folds into a Menu button. Select the Menu: Fold into a button on picks Tablets and phones, Phones only or Never, and On a phone (in a header) picks how it opens: the list drops down, or one row with Call and Menu, or one row with the header's button and Menu, where the menu fills the screen. Press Phone at the top of Website Studio to see it.",
        "Mega menus: a menu link can open a big panel instead of a short list. Select the Menu, open a link (Services) and set Opens to a mega menu: two panels (groups on the left, the chosen group's services on the right) or columns (sections side by side, each with a picture or icon, a heading and links).",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): words read from src/arion/pages/website/WebsiteDesign.tsx
    // (the tabs Colors, Text and Headers & footers) and src/arion/sites/HeadersFooters.tsx.
    {
      heading: "Steps: change your website's colors and fonts (Brand & Layout)",
      asks: ["how do I change the colors on my website", "how do I change my website font", "what is brand and layout"],
      steps: [
        "Open Digital Presence → Website → Brand & Layout. The strip at the top shows this website's Site name, Tagline and Address. The page has three tabs: Colors, Text and Headers & footers.",
        "Colors: Your colors are used everywhere on your website at once. Pick the Main color, Second color, Highlight color and Words (click the color box, or type its code), then press Save colors.",
        "Text: Your text styles are the fonts every page uses. Type the font for Headings and for Body text, then press Save text styles.",
        "Use my brand, on either tab, copies in the colors and fonts from your Brand kit, so you do not type them again.",
        "This sets the look of one website. Your brand itself (the logo, colors, fonts and voice every builder and every website starts from) is Settings (the gear) → ARION → Brand kit. Your business's name, address and phone are Account menu (top right) → Business settings → Business Profile.",
        "On a website built in Website Studio you can also change the look inside the builder: press Edit on a page, then Theme at the top, or Site settings for colors, typography and buttons.",
      ],
    },
    {
      heading: "Steps: change, copy the rules of, or delete a header or footer",
      asks: ["how do I edit my website footer", "how do I delete a header", "how do I put a different header on one page"],
      steps: [
        "Open Digital Presence → Website → Brand & Layout and press Headers & footers. The list shows every header and footer with its Name, Type, Shows on and Last changed.",
        "To change what is on one (the logo, the menu, the phone number, the footer's links), press Edit on its row. It opens in Website Studio: click anything and change it on the right. Press Back when you are done.",
        "To change which pages it shows on, press Where it shows on its row, change the rules (Show on or Not on, and a place such as Entire site or Chosen pages) and press Save.",
        "To give one page a different header, either add a Show on rule for Chosen pages to that header, or open the page's own settings (New page, Header and Footer) and pick it there; No header means none.",
        "To delete one, press Delete on its row, then Yes, delete. Pages that had chosen it go back to the rules.",
        "Publish now, on Digital Presence → Website → Pages, sends the change to your live website.",
      ],
    },
  ],
};
