import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/AccountMenu.tsx (Business settings: Business Profile,
// Brand Identity), src/pages/settings/SettingsRoutes.tsx (BusinessProfileSettingsPage),
// src/pages/settings/TenantSettings.tsx (OrganizationTab: the fields and "Save business profile"),
// src/pages/settings/BrandIdentityPage.tsx (Logo, Colors, Typography, Brand Voice, Tagline, each
// with its own Save) and src/pages/myBrand/BrandKitPage.tsx with src/arion/arionNavMap.ts (the Brand
// kit's tabs: "Logo, colors & text" is the Brand Identity page itself, embedded).
export const TOPIC: HelpTopic = {
  id: "business-profile-brand-kit",
  group: "start",
  title: "Your business profile and brand kit",
  short: "Business profile and brand kit",
  answer:
    "Your business's name, address, phone, email, hours and logo are in {path}; they print on your invoices, quotes, portals and emails. Your brand (logo, colors, fonts, voice and tagline) is in Brand Identity, in the same menu, and the same settings show in Settings (the gear) → ARION → Brand kit.",
  learn: "To learn how to change them:",
  path: ["Account menu (top right)", "Business settings", "Business Profile"],
  open: { label: "Open Business Profile", route: "/app/settings/business-profile" },
  tour: [
    "settings.settings_business_profile",
    "settings.settings_brand_identity",
    "settings.my_brand_voice",
    "arion.my_brand_assets",
  ],
  selfGuided: ["settings.my_brand_voice", "arion.my_brand_assets"],
  asks: [
    "where do I change my business address and logo",
    "where is my brand kit",
    "how do I set my brand colors",
    "change my business name",
    "update my phone number",
    "change my logo",
    "set my fonts",
    "where is brand identity",
    "change my business hours",
    "what is the difference between brand kit and brand identity",
    "I don't have a logo",
    "make a logo when I set up my website",
    "upload my logo during setup",
    "why is make one here locked",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "Which is which",
      text: [
        "Business Profile is your business's details: its name, address, phone, email, hours and logo. They print on invoices, quotes, portals and emails across every product.",
        "Brand Identity is your look: logo, colors, typography (fonts), brand voice and tagline. Every builder, page, email and AI-written draft uses it.",
        "Brand kit, in Settings (the gear) → ARION → Brand kit, is the same Brand Identity page on its first tab (Logo, colors & text), plus a second tab, Voice & brand checks. Change it in either place: it is one setting.",
      ],
    },
    {
      heading: "Steps: change your address, phone or logo",
      asks: ["update my business profile", "change my business info", "change my business address"],
      steps: [
        "Open Account menu (top right) → Business settings → Business Profile.",
        "Change Business name (your legal name, used on invoices and contracts) or Preferred business name (the shorter name on booking pages, the customer portal and emails).",
        "Fill Website, Contact email and Phone. Billing email and Support email are optional; empty, they use the contact email. EIN (employer identification number) is only needed for your 1099 filing file.",
        "Type your Address: street, the second line, City, State and ZIP. It is printed on invoices, quotes and the 1099 payer block. When your business has no time zone yet, saving the address sets it from your state and ZIP; Account menu (top right) → Business settings → Your business → What time zone is your business in? shows it, and you can pick another there. Every date your screens, emails and PDFs show (a quote accepted, an invoice issued, IDA's today and yesterday) is a day on that time zone.",
        "Set your Business hours, or Closed for a day you don't work.",
        "Change the Logo, and Brand Colors if you want.",
        "Press Save business profile.",
      ],
    },
    {
      heading: "Steps: set your brand colors and fonts",
      asks: ["change my brand colors", "change my brand fonts"],
      steps: [
        "Open Account menu (top right) → Business settings → Brand Identity, or Settings (the gear) → ARION → Brand kit (its Logo, colors & text tab).",
        "Under Logo, pick your logo and press Save logo.",
        "To make a logo instead: Digital Presence → Creative Studio → Media Studio → Make or edit your logo. It opens the logo saved on your account (or starts one) and saves as you go; the top of the canvas says Saved to your account. With nothing selected, Start from offers Monogram, Wordmark, Emblem, Badge and Mark beside the name, each built from your business name (Undo puts your design back). Versions shows Primary, Horizontal, Icon, On light and On dark, each as SVG or PNG, with Set as business logo; Download every version (zip) gets them all at once, and Download the website icon pack (zip) gets favicon.ico, the sizes phones and browsers ask for, and a read-me that says where they go.",
        "To start a new logo, icon or banner: Digital Presence → Creative Studio → Media Studio → + New Media. Blank Media gives Logo (800 x 800), Wide logo (1200 x 400), Icon (512 x 512), Banner (1500 x 500) or Custom, with a name, then Create; Start from a Template (or Templates, beside Upload) shows logo starters made from your business name, an icon and a banner, each drawn as it really looks. Click one, then press Load and its name: it opens as a new design, and the template never changes. Media Studio links back here: Your colors, fonts and logo live in Brand kit. Inside the canvas, Ask IDA in the top bar writes words (into the selected Text mark, or a new one) or makes a picture (into the selected Image, or a new Image), using your AI and agent usage.",
        "Under Colors, type each color's code or click the swatch: Primary and Secondary always apply; Accent (optional) is for highlights. Press Save colors.",
        "Under Typography, pick your fonts and press Save typography.",
        "Under Brand Voice, describe how you sound (for example: avoid exclamation points) and press Save voice.",
        "Under Tagline, type it and press Save tagline.",
        "Each part says Saved when it is stored; it then applies across all products.",
      ],
    },
    {
      heading: "Steps: your logo when you set up your website",
      text: [
        "Right after you buy ARION, setup builds your website. Its second step, Your brand, starts with Your logo and three choices. Whichever you pick, the logo is kept in your Media Library and set as your logo in Brand kit, the same as uploading it here.",
      ],
      steps: [
        "Upload my logo: drop your logo on the box, or press Choose a file and pick a PNG, JPG or SVG (15 MB at most; a clear background works best). It shows on a light and a dark background. Use my logo's colors fills the step's main, second and accent colors from your logo; change any of them below.",
        "I don't have one: make one here: press Make my logo. Pick a starter already in your business name (Monogram, Wordmark, Emblem, Badge or Mark beside the name) or the blank card, then Load. Media Studio's logo editor opens inside setup in your colors and fonts. Ask IDA in its top bar writes words or makes a picture mark. Press Use this logo: it is kept, and setup shows Your logo is set with Change it. Back to setup leaves without keeping it.",
        "This choice comes with ARION Standard and up (Media Studio). On Free it shows locked with See Standard: it opens Plan & Pricing in a new tab, with Back to setup at the top. When you come back, setup checks your plan again, and the choice opens once the plan includes it.",
        "Skip for now: your business name shows as text in your website's header. Add a logo any time here, in Brand kit.",
        "Press Next to pick a look: every look shows your logo.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "EIN on Business Profile is only needed for your 1099 filing file from Ledger & Reporting; it appears nowhere else.",
        "Your website's own look (its colors, text styles, header and footer) starts from your brand and is set in Digital Presence → Website → Brand & Layout.",
        "A website for a second brand (a sister company or a product with its own look) can have its own brand kit: in Website Studio, with nothing selected, open Site settings and tick This website has its own brand kit under Brand kit for this site. Its colors, fonts and logo then show on that website only; this Brand kit and your other websites do not change.",
        "What your agents know about the business (what you do, where you work, how you talk) is a different page: Account menu (top right) → Business settings → Your business.",
      ],
    },
    {
      heading: "Steps: change how your writing sounds (your voice profile)",
      asks: ["how do I make ida write like me", "how do I set the tone for my posts", "where is my voice profile"],
      steps: [
        "Open Settings (the gear) → ARION → Brand kit and open the page's Profile tab.",
        "Click Edit voice profile. Pick up to 5 tone words that sound like you (for example friendly or straight-talking).",
        "Save. IDA uses it when it writes posts, emails and pages for you, so what it drafts sounds like your business.",
        "Your colors, fonts and logo are on the other tabs of the same Brand kit page.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): Your business, read from
    // src/pages/settings/YourBusinessPage.tsx (the questions, the borrowed blocks, one Save, What changed, and when).
    {
      heading: "Steps: fill in Your business (what your agents know) and set your time zone",
      asks: ["change my business time zone", "where do I describe my business for ida", "tell the agents what I sell"],
      steps: [
        "Open Account menu (top right) → Business settings → Your business.",
        "Answer the questions a new hire would ask: What kind of business are you, What do you do and for whom, What do you sell, Where do you work, When are you open, How do you talk, When a message comes in what happens, What rules should your agents always follow, and Which languages do you serve customers in.",
        "What time zone is your business in is near the bottom. Pick it there. Every date your screens, emails and PDFs show is a day on that time zone.",
        "Three blocks are shown here but changed elsewhere, each with its link: your opening hours and your business name, address and contact details are edited on Business Profile, and your full voice profile on Brand Identity.",
        "Press Save at the bottom. Nothing is saved until you press it. It answers Saved with a version number, or Nothing had changed.",
        "What changed, and when lists each saved version. Every agent reads this page before it works for you.",
      ],
    },
    {
      heading: "Which is which: Business Profile, Your business, Brand Identity and your Google Business Profile",
      asks: ["where do I update my business info", "is business profile the same as google business profile", "business profile or your business"],
      steps: [
        "The facts printed on your paperwork (business name, address, phone, contact email, business hours, logo, EIN): Account menu (top right) → Business settings → Business Profile, then Save business profile.",
        "What your agents should know (what you sell, where you work, how you talk, your rules, your time zone): Account menu (top right) → Business settings → Your business, then Save.",
        "Your look (logo, colors, fonts, brand voice, tagline): Account menu (top right) → Business settings → Brand Identity. Each part has its own Save button.",
        "Your listing on Google Search and Maps is Google's own record of you: Digital Presence → Business Profile → Overview. Changing the address on Business Profile does not change it on Google.",
        "You, the person who signs in (your own name and sign-in): Account menu (top right) → Account Settings.",
      ],
    },
  ],
};
