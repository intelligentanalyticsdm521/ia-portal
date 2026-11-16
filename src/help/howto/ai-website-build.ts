import type { HelpTopic } from "./types";

// Words read 6 Nov 2026 from src/arion/build/WebsiteBuildWizard.tsx, ArgusInterviewPanel.tsx,
// buildInterview.ts and WebsiteAiUpdate.tsx (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06,
// approved by Brandon 6 Nov 2026: ARGUS asks on the side after the basic form, at most
// a few questions; the Shop is ARION Pro and up, with a products form; the read-back
// before the build; Update my whole site with AI on Website > Overview). 16 Nov 2026: the template library's
// screens (walks/MOCKUP_TEMPLATE_LIBRARY_SCREENS_2026-11-16.html; src/arion/build/templateScreens.ts): Year you
// started, up to 6 photos, Try another style and what was left out, shown only when the website is written from
// the owner's answers (arion-api ARION_TEMPLATE_CONTENT on for that website).
export const TOPIC: HelpTopic = {
  id: "ai-website-build",
  group: "arion",
  title: "Build or update your whole website with AI",
  short: "Website with AI",
  answer:
    "Your website is built with AI from your business details and a few questions from IDA. A new business does it right after paying for ARION, once it has created its sign-in; a business with a website updates it from {path}, with Update my whole site with AI at the top. That opens the steps: your business details, IDA's questions on the side, Brand, Look, Pages (with the Shop on ARION Pro) and Check and build, which reads back the website before it is built.",
  learn: "To learn how to build or update your website with AI:",
  path: ["Digital Presence", "Website", "Overview"],
  open: { label: "Open Website Overview", route: "/app/services/arion_website_overview" },
  // One How To for the AI website (7 Nov 2026): the Thursday release folded "Build your website in minutes
  // with AI" (rel3) into this one; its Tour of steps A to G and the Website Tour, and its Self Guided, live here.
  tour: [
    "arion.arion_website_overview",
    "arion.newsite_build", "arion.newsite_brand", "arion.newsite_look", "arion.newsite_pages_pick", "arion.newsite_address", "arion.newsite_building", "arion.newsite_ready", "arion.newsite_restyle",
    "arion.newsite_pages", "arion.newsite_edit", "arion.newsite_studio", "arion.newsite_parts", "arion.newsite_publish",
  ],
  selfGuided: ["arion.newsite_pages", "arion.newsite_edit", "arion.newsite_parts", "arion.newsite_publish"],
  asks: [
    "build my website with ai",
    "update my whole website",
    "redo my website with ai",
    "rebuild my website",
    "ai website builder",
    "why is argus asking me questions",
    "skip the questions",
    "add a shop to my website",
    "sell products on my website",
    "add products to my shop page",
    "get my old website back",
    "what will my website say",
    "try another style",
    "upload photos for my website",
  ],
  minutes: 7,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "The AI writes every page of your website from what you tell it: your business details, then a few questions from IDA. It only writes what you gave it. Anything it does not know is left out, never made up, and there are no reviews on your website until you have real ones.",
        "A new business builds its website right after paying for ARION, as soon as it has created its sign-in (the way back to the website and the portal). A business that already has a website uses Update my whole site with AI on Digital Presence → Website → Overview: the same steps, filled in from your Business Profile. The AI for the build is on us; it does not use your AI and agent usage.",
      ],
    },
    {
      heading: "Steps: right after paying, create your sign-in",
      steps: [
        "If your payment is still being confirmed, the page says Your payment went through. We are setting up your account. It moves on by itself as soon as it is ready, usually in under a minute; Check again asks at once.",
        "Right after you pay for ARION, the page shows Payment received with your plan, then First, create your sign-in, with the email you paid with under Your email.",
        "Press Create my sign-in. The sign-up page opens with your email filled in. Type the code we send to your email, then pick a password.",
        "You come back to the website setup, already signed in, and it goes on to Tell us about your business by itself. The website steps do not start until your sign-in is made.",
        "The same link is in the email Payment received: create your sign-in (Create my sign-in, or Continue building my website to come back to the setup). If you made your sign-in somewhere else, the setup page moves on by itself within a few seconds.",
        "Bought ARION with another product (SPARK, OLIVER, STELLA or ARGUS)? The steps show at the top: 1 Create your sign-in, 2 Your company, 3 Build your website (ARION), 4 Open my portal. Your company is Tell us about your business, once for every product; press Finish setup and the website steps start.",
      ],
    },
    {
      heading: "Steps: your business and IDA's questions",
      steps: [
        "Check Tell us about your business: your business name, what you do, your services (one per line; each gets its own page), where you work, phone, email, hours and the rest. It is filled in from your Business Profile, and what you change is saved back to it.",
        "Press Next. IDA opens on the side (on a phone it fills the screen), in the same look as Ask IDA.",
        "IDA asks one question at a time, only about what changes your website and is not already answered: what a service actually is, how people buy or book, whether you want an online shop, what makes you different, and pictures you have. The top line says Question 1 of about 6.",
        "Press one of the quick answers under the question, or type your own answer and press Send.",
        "Skip the rest and build with what you have stops the questions at any time. IDA also stops by itself when it has enough, after about 6 answers at most.",
        "When it is done, IDA shows Here's what I learned: what it will write about you and each of your services. Change something asks What should I change?: type it and press Send. Looks right closes IDA and goes on to Brand.",
        "If IDA cannot be reached, it says IDA could not ask its questions right now. Try again asks again; Continue without questions goes on, and your website is built from what you typed.",
        "Closing IDA (the X) keeps you on your business details with the conversation kept; Next opens it again where you left off.",
      ],
    },
    {
      heading: "Steps: the Shop and your products",
      steps: [
        "On Pages, tick the pages you want. Home and Contact are always built; Contact has a form connected to your CRM.",
        "Shop (your products, prices, photos and checkout) comes with ARION Pro. On another plan it shows locked with Comes with ARION Pro and See Pro, which opens the plans.",
        "If you told IDA you want to sell online and your plan has the Shop, Shop is already ticked.",
        "With Shop ticked, Your shop products shows a row for each product: its name, price (like 9.99), a short description and a photo. Signed in, press Upload a photo; right after signing up, paste the web address of the photo. + Add a product adds a row and Remove takes one out.",
        "No products yet? Leave the rows empty. The Shop page is built with a note to add them, never a made-up product. You can add more in Digital Presence → Website → Shop any time.",
      ],
    },
    {
      heading: "Steps: check and build",
      steps: [
        "The last step shows Here's the website I'll build: Pages lists every page, each service with what IDA learned about it and the Shop with how many products, and What it says about you lists what the pages will say, in your words, with No reviews until you have real ones.",
        "Change something goes back to your business details. See what IDA learned opens IDA's summary again.",
        "A new website: pick Fast website or WordPress, and Buy a domain or Bring a domain I own, then press Build my website.",
        "Update my whole site: your website stays at its address, so there is nothing to pick. The note says This replaces your website's pages with a new version, and the version you have now is kept. Press Build the new version.",
        "Building your website shows the progress, usually 3 to 5 minutes. Then Your website is ready shows it as built.",
        "Your answers so far are kept in this browser while you work, the conversation with IDA and your products included, so a refresh does not start over.",
      ],
    },
    {
      heading: "Steps: when your website is written from your answers",
      text: [
        "For some kinds of business (lawn care, cleaning, roofing, heating and cooling, plumbing and electrical, with more to come) your website can be written from your own answers in our library of website words, with no AI writing. It says only what you told us: a sentence that needs something you did not give is left out, never guessed. When it is switched on for your website, these steps show.",
      ],
      steps: [
        "On Tell us about your business, Year you started sits beside How you sound. It is optional: your website says how long you have been in business only when you fill it in. A year that is not a year stops Next with Year you started: use a year like 2016.",
        "On Your brand, under Pictures, pick Use my own job photos. Up to 6 places show: Top of your Home page, Your About page and a page for each of your first 4 services. Press Upload a photo on a place (PNG, JPG, WEBP or GIF, 15 MB at most), or paste the photo's address. Change the photo replaces it and Remove takes it out.",
        "Any place you leave empty gets a drawn stand-in in your brand colors, marked until you add a photo in Website Studio. While it builds, the pictures line says Your photos are used. The other places get drawn stand-ins until you add yours in Website Studio.",
        "On Your website is ready, press Try another style for the same facts in other words and another layout. It builds again and Ready comes back; press it as often as you like. The style you had is kept in Versions in Website Studio.",
        "If part of a page had nothing true to say, Your website can say more lists it, for example Services page, Questions and answers: add your opening hours or the towns you work in. Press Add them and build again: your business details open with every answer kept, and Build my website builds it again.",
        "When your consultant builds it for you, Ready also shows them the IDA Basic check: how many checks passed (your name on Home, your phone shown, nothing said twice, easy to read, no reviews, written in your voice) and any that did not.",
      ],
    },
    {
      heading: "Put the old version back",
      text: [
        "Update my whole site keeps the version you had before. To put it back, open Digital Presence → Website → Pages, press Edit on any page, then Versions at the top of Website Studio, and Restore on the version from before the update. Publish now sends it live.",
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
