import type { HelpTopic } from "./types";

// ARION Free (approved mockup knowledge-base/walks/MOCKUP_FREE_SITES_2026-11-10.html, Brandon 16 Nov 2026;
// Gate B). Words read 16 Nov 2026 from:
//   src/pages/signup/FreeWebsiteSignup.tsx   Start your free website (screen 1)
//   src/pages/signup/SignupPage.tsx          the ARION plans' Free card and Start free
//   src/pages/public/ReportSitePage.tsx      Report a website (screen 3)
//   arion-api lib/freeSites/overlay.js       the badge (screen 2) and the resting / not available pages (screen 5)
//   arion-api lib/freeSites/ownerEmails.js   the two owner emails (LUMEN migration 318)
// The Tour and Self Guided are journeys/content/freeWebsite.ts. IDA staff's Founder > Free websites page
// is one of the platform team's own pages, which Help leaves out (scripts/gen-help-index.mjs).
export const TOPIC: HelpTopic = {
  id: "free-website",
  group: "arion",
  title: "Start and keep a free website",
  short: "Your free website",
  answer:
    "ARION Free gives you one website on a free address, yourname.idasites.com, with a small Built with IDA badge at the foot of each page. Start it from the pricing page (ARION, Free, Start free): your email, your business name and your free address. Once your email is confirmed it is built with AI and looked after from {path}. A free website with no visitors and no sign-in for 90 days rests (you are emailed 7 days before), and one that breaks the rules for free websites is taken offline by a person at IDA.",
  learn: "To learn how a free website works:",
  path: ["Digital Presence", "Website", "Overview"],
  open: { label: "Open Website Overview", route: "/app/services/arion_website_overview" },
  tour: ["arion.free_start", "arion.free_badge", "arion.free_resting", "arion.free_taken_down"],
  selfGuided: ["arion.free_start"],
  asks: [
    "start a free website",
    "how do I get a free website",
    "what is arion free",
    "what is idasites.com",
    "change my free address",
    "remove the built with ida badge",
    "report a website",
    "report this site",
    "my free website is resting",
    "wake up my website",
    "why was my website taken down",
    "my website says not available",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "Start your free website",
      asks: [
        "can i pick my idasites.com address",
        "start free button",
        "sign up for the no cost website",
        "what do i need to sign up free",
        "my free address was refused",
        "the address i want is already taken",
        "what characters can my free address have",
        "do i have to prove i am a person",
        "where do i get the code for my free website",
        "arion free button on getida.ai",
        "what happens after i press start free",
        "it says yourname.idasites.com is yours",
      ],
      text: [
        "Open the pricing page, pick ARION, and press Start free on the Free card. The ARION Free button on getida.ai opens the same screen.",
      ],
      steps: [
        "Your email: you sign in with it. We send a code to it before your website goes live.",
        "Business name: your free address is made from it as you type; change the address if you like.",
        "Your free address: letters, digits and dashes, then .idasites.com. It says yourname.idasites.com is yours when it is free; another company's name, words that read like a sign-in page, and addresses already taken are refused with the reason.",
        "A quick check that you are a person runs in the background: there is nothing to click.",
        "Press Start free. Next you create your sign-in with the code sent to your email; then the website steps start and your website is built with AI.",
      ],
    },
    {
      heading: "What Free includes",
      asks: [
        "what do i get with the free website",
        "can i have two free websites",
        "one free website per email",
        "my signup email was refused as a throwaway inbox",
        "is hosting and ssl free too",
        "do forms on a free site send me leads",
        "own domain on a free website",
        "is the free site really free",
      ],
      text: [
        "One website on your free address, up to 5 pages in Website Studio, forms that send your leads to SPARK, hosting, SSL, basic backups and site health.",
        "One free website per email. A throwaway inbox cannot sign up.",
        "Your own domain and no badge: the custom domain add-on, or any paid plan.",
      ],
    },
    {
      heading: "The badge and Report this site",
      asks: [
        "report a scam website built on ida",
        "gray line at the bottom of my free site",
        "what does the built with ida link open",
        "flag a phishing site",
        "a site is pretending to be my business",
        "send report button",
        "must i give my email to report a site",
        "who reads website reports",
        "is a reported site taken down automatically",
        "does the badge cover my page",
        "what is wrong choices on report a website",
      ],
      text: [
        "Every page of a free website ends with a small gray line under its own footer: Built with IDA, and Report this site. It never sits on top of the page.",
        "Built with IDA opens the ARION pricing page.",
      ],
      steps: [
        "Report this site opens Report a website with the website's address filled in.",
        "Pick What is wrong: it asks for passwords or bank details (phishing), a scam, harmful downloads, spam, pretends to be another business, illegal, adult content, hate, or something else.",
        "Tell us more if you like. Add your email only if you want us to tell you what we did.",
        "Press Send report. It says Thank you. We look at every report.",
        "A person at IDA reads every report. Nothing is taken down by itself.",
      ],
    },
    {
      heading: "Resting after 90 quiet days",
      asks: [
        "it says this website is resting",
        "my free site went to sleep",
        "email says your free website rests in 7 days",
        "how do i keep my free website up",
        "is my resting website deleted",
        "how long until a resting site wakes up",
        "my free site is paused for no visitors",
        "bring my resting website back",
        "what counts as 90 quiet days",
      ],
      text: [
        "A free website with no visitors and no sign-in to IDA for 90 days rests: every address shows This website is resting. Nothing is deleted.",
        "7 days before, the owner gets an email: Your free website rests in 7 days, with Sign in to IDA. Signing in keeps it up.",
        "A resting website wakes up within the hour of a sign-in.",
      ],
    },
    {
      heading: "Taken down",
      asks: [
        "it says this website is not available",
        "my free website was removed",
        "my free site was taken offline by mistake",
        "are my files kept after a takedown",
        "who decides to take a free website down",
        "appeal my website being taken offline",
        "my free site broke the rules",
      ],
      text: [
        "A free website that breaks the rules for free websites is taken offline by a person at IDA: it shows This website is not available, its files are kept, and the owner is emailed.",
        "If you think it is a mistake, write to IDA support.",
      ],
    },
  ],
};
