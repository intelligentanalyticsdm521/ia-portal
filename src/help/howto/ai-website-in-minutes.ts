import type { HelpTopic } from "./types";

// Gate B for "AI website in minutes" (Brandon's approved mockup, 6 Nov 2026,
// https://claude.ai/artifact/PCAyaAX4YrBZPqQkzGuevn): steps A to G after paying
// for ARION (and in the consulting wizard), and H, the Website Tour. Words
// read from src/arion/build/WebsiteBuildWizard.tsx, src/arion/build/WebsiteTourAutoStart.tsx,
// src/arion/sites/PlatformPages.tsx, src/arion/sites/HeadersFooters.tsx and
// src/arion/sites/SitePublishBar.tsx.
export const TOPIC: HelpTopic = {
  id: "ai-website-in-minutes",
  group: "arion",
  title: "Build your website in minutes with AI",
  short: "AI website builder",
  answer:
    "Right after you pay for ARION, your website is built for you: you answer five short steps (your business, your brand, a look, your pages, the website type and address) and the AI writes every page and makes the pictures, in your brand colors. It lands as Website Studio pages you can change any time, from {path}.",
  learn: "To learn how the build works and where to change your new website:",
  path: ["Digital Presence", "Website", "Pages"],
  open: { label: "Open Pages", route: "/app/services/arion_website_pages" },
  tour: [
    "arion.newsite_build", "arion.newsite_brand", "arion.newsite_look", "arion.newsite_pages_pick", "arion.newsite_address", "arion.newsite_building", "arion.newsite_ready",
    "arion.newsite_pages", "arion.newsite_edit", "arion.newsite_studio", "arion.newsite_parts", "arion.newsite_publish",
  ],
  selfGuided: ["arion.newsite_pages", "arion.newsite_edit", "arion.newsite_parts", "arion.newsite_publish"],
  asks: [
    "build a website with ai",
    "ai website",
    "website in minutes",
    "how do i change the website the ai built",
    "what is the website tour",
    "can i buy a domain",
    "fast website or wordpress",
    "who owns my domain",
  ],
  minutes: 6,
  updated: "2026-11-06",
  sections: [
    {
      heading: "What it is",
      text: [
        "After you pay for ARION you build your website on the same screen, in five steps. The AI writes every page from your answers and makes the pictures, in your brand colors and fonts, and the website is published on its address in a few minutes. Everything it makes is ordinary Website Studio pages: change any word or picture afterwards, add pages, publish again.",
        "When your consultant builds your website for you, the same five steps are filled in from your Business Profile and Brand kit, and you are sent the preview.",
      ],
    },
    {
      heading: "Steps: build your website",
      steps: [
        "Your business. Check your business name, what you do and your services (one per line; each gets its own page under Services), where you work, your current website, phone, email, address, opening hours, what makes you different, your story, one line about you, who your customers are, how you sound, licenses, where your reviews are, social links and your team. It is filled in from your Business Profile, and what you change is saved back to it. Press Next.",
        "Brand. Add the address of your logo, or Skip for now (your business name is used). Check your main, second and accent colors and your two fonts; with no brand yet they are suggested for your kind of business. Pictures: Let us put in stand-ins (made with AI and marked as stand-ins until you replace them), or Use my own job photos. Saved to your Brand kit. Press Next.",
        "Pick a look: Classic, Bold, Modern or Minimal, each drawn in your colors. Bold shows two accent colors worked out from your brand colors: Use them, or Pick my own. Press Next.",
        "Your pages: Home and Contact are always built; Services (with one page per service) and About are ticked; tick Reviews, Service area or Blog if you want them. Your main header and footer are made too. Press Next.",
        "Website type and address. Fast website is recommended; WordPress (PHP) is there if you need WordPress. Address: Use a free address now (it says when the name is yours), Buy a domain, or Bring a domain I own.",
        "Buy a domain: type a name and press Search. Each domain shows Included with your plan, one yearly total, or taken. The domain is registered to your business (you own it), with privacy protection on, so step 1 needs your street address, city, state, ZIP, phone, email and your name as its contact; Get it (or Buy it) takes you back to step 1 if one is missing. On Standard, Pro and Business a domain at the regular yearly price is included and renewed for you; the search shows which.",
        "Press Build my website. Building your website shows each part as it happens, usually 3 to 5 minutes; you can leave the page, and we email you when it is ready.",
        "Your website is ready shows the preview. See it full size opens it in a new tab. Press Open my portal to sign in; the Website Tour starts on your first visit.",
      ],
    },
    {
      heading: "Steps: the Website Tour",
      steps: [
        "Open Digital Presence → Website → Pages. Every page the AI built is listed, with its search score and speed.",
        "Press Edit on Home. Website Studio opens on it: click any word or picture to change it; it saves to your account as you go. Replace the marked stand-in pictures and sample reviews with your own.",
        "Open Digital Presence → Website → Brand & Layout and press Headers & footers: your Main header and Main footer show on every page; Edit opens one in Website Studio.",
        "Back on Digital Presence → Website → Pages, press Publish now when your changes are ready. It says which version is live, with Open it to see it.",
        "The tour starts by itself once. To see it again, open Help, Digital Presence, Your new website.",
      ],
    },
  ],
};
