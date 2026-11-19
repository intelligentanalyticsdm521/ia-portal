import type { HelpTopic } from "./types";

// Add a website (mockup knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html, approved by Brandon
// 15 Nov 2026 "Approve as shown"; Gate B). Words read 15 Nov 2026 from:
//   src/pages/sites/AddWebsiteFlow.tsx                 the six steps, the Free card, Done
//   src/arion/addWebsite/addWebsiteFlow.ts             WORDS (the mockup's wording)
//   src/components/spark/AddWebsiteFollowupCard.tsx    IDA's card on SPARK Contacts
//   src/pages/businesses/AddBusinessPage.tsx           "Continue with <name>'s website" (the sister path)
// The Tour and Self Guided are the Settings walkthrough's "Add a website" step (journeys/content/
// accountPages.ts ADD_WEBSITE_STEP). The practice stops before Pay and build my website, which charges the
// card on file and buys the domain. Prices are never written here: checkout shows the one for your plan.
export const TOPIC: HelpTopic = {
  id: "add-a-website",
  group: "arion",
  title: "Add another website",
  short: "Add a website",
  answer:
    "Add another website adds another website to your business: for a new location, another brand or service, or a different business. It opens from + Add a website beside the website name at the top of every page in {path}. Six steps: who it is for, its brand, its domain (a new one, or one you already own), a few details filled in from your first website, the checkout with the price for your plan, and Done. The new website is built for you with AI in Website Studio. IDA Free has one website; Standard and up can add more.",
  learn: "To learn how to add another website:",
  path: ["Digital Presence", "Website", "Overview"],
  open: { label: "Open Add a website", route: "/app/sites/new" },
  tour: ["settings.sites_new"],
  selfGuided: ["settings.sites_new"],
  asks: [
    "add another website",
    "add a second website",
    "website for my second location",
    "website for another brand",
    "website for my sister company",
    "use a domain i already own",
    "connect my own domain to a new website",
    "point my domain to you",
    "how much is another website",
    "is another website included in my plan",
    "keep the new website's contacts separate",
  ],
  minutes: 5,
  updated: "2026-11-15",
  sections: [
    {
      heading: "Who it is for (step 1)",
      asks: [
        "how do i add another website",
        "add another website to my business",
        "start adding a website",
        "add a second site for my other location",
        "add a website button",
        "start a new site for a different business",
        "linked as a sister or keep it inside this business",
        "what does its own business linked as a sister mean",
        "a site for a premium line of my company",
        "new location needs its own website",
        "which choice do i pick for a separate llc",
        "it opened add a business first",
        "where do i begin a second website",
      ],
      text: [
        "A new location of this business: same company, another address, same brand, its own pages, booking and Google profile.",
        "Another brand or service of this business: same company, a different name or offer, for example a premium line.",
        "A different business: its own company or LLC. Pick Its own business, linked as a sister (recommended) for separate contacts, campaigns and books under the same sign-in, or Keep it inside this business only if it shares customers and books.",
      ],
      steps: [
        "Press + Add a website beside the website name at the top of any Digital Presence page.",
        "Pick who the website is for. For a different business, also pick how it is set up.",
        "Press Continue. Its own business, linked as a sister, opens Add a business first: name the new company and pick its plans, press Add, then Continue with its website. Its website steps start at Brand, inside the new business.",
      ],
    },
    {
      heading: "Brand (step 2)",
      asks: [
        "use our current brand on the new website",
        "same family new name",
        "give the second website a different logo and colors",
        "pick a feel premium and calm or friendly and local",
        "does a new website change my first websites brand",
        "new brand for another website",
        "where do i add the logo for the new website",
        "different business name on the second site",
      ],
      steps: [
        "Add another website is the page this opens, from + Add a website beside the website picker.",
        "Use our current brand: the same logo, colors and fonts.",
        "Same family, new name: the colors and fonts stay; type the new name under Business name.",
        "A new brand: type its Business name and pick its Feel (Premium and calm, or Friendly and local). The colors and fonts are suggested for its industry; add its logo in Website Studio afterwards.",
        "Press Continue. Your first website's brand is never changed by the new one.",
      ],
    },
    {
      heading: "Domain (step 3)",
      asks: [
        "search for a domain for my new website",
        "is the domain name i want available",
        "i already own one check button",
        "can i get a premium domain",
        "is the domain included for another website",
        "the domain step says something is missing",
        "what details is a new domain registered with",
        "change nameservers for the new website",
        "my domain is already in my account with you",
        "does the new site work before my domain points",
      ],
      steps: [
        "I want a new domain: type the name you want and press Search. Pick one that is available. On paid plans a regular domain is included: we buy it and renew it for you. A premium domain is not offered here; pick another, or bring one you own.",
        "A new domain is registered to your business, from Settings > Business Profile (name, address, phone, email). If something is missing, the step says what; add it there and come back.",
        "I already own one: type it and press Check. If it is already in your account with us, we set it up for you: nothing to do. If it is with another company, the steps show: sign in where you bought it, change its nameservers to the two shown, and come back. The website starts on a free address and moves to your domain once it points to us.",
        "Press Continue.",
      ],
    },
    {
      heading: "About (step 4)",
      asks: [
        "what does the about step ask",
        "it filled in the services from my first site",
        "change the services on the about step",
        "main service area box",
        "location address box",
        "who you serve box",
        "does each service get its own page",
        "am i charged on the about step",
        "industry box on the about step",
      ],
      steps: [
        "Industry, Location address (for a location) or Main service area, Services (one per page) and Who you serve are filled in from your first website.",
        "Change anything that is different for the new website. Each service becomes its own page.",
        "Press Continue. Nothing is charged yet.",
      ],
    },
    {
      heading: "Review and checkout (step 5)",
      asks: [
        "how much does another website cost",
        "what do i pay today for another website",
        "pay and build my website button",
        "it says included for another website",
        "what does 2 of 3 mean at checkout",
        "is the first year of the domain free",
        "my card was declined adding a website",
        "is the charge prorated",
        "which card is charged for the new website",
        "when does the site build start",
      ],
      text: [
        "Another website: the price a month for your plan, or Included when your plan still has a website left (Business includes three, shown as 2 of 3 and 3 of 3).",
        "The domain's first year: Included with your plan for a regular new domain; No charge for one you own.",
        "Today: what is charged now, prorated to your billing day, on the card on file. The site build starts when payment clears.",
      ],
      steps: [
        "Read the lines.",
        "Press Pay and build my website. If the card is declined, nothing is charged and nothing is made.",
      ],
    },
    {
      heading: "Done (step 6) and after",
      asks: [
        "what happens after i pay for another website",
        "how long does the new website take to build",
        "where is my new website now",
        "start over button on done",
        "what is the card on contacts about my new website",
        "tag new website sign-ups automatically",
        "create a tag and a list for the new website",
        "copy contacts to my sister business",
        "start the new business empty",
        "not now on the new website card",
        "my new websites domain is still waiting",
        "edit and publish the second website",
      ],
      steps: [
        "Done says the new website is being built; its progress shows below and it usually takes a few minutes. Start over adds another one.",
        "If your own domain is waiting for its nameservers, the steps are on Done too: press Check again once you have changed them.",
        "The new website is in Website Studio like your first one: pick it in the website picker at the top of Digital Presence pages to edit and publish it.",
        "Once the new website is live, IDA shows a card on CRM & Marketing > CRM > Contacts. For a location or brand of this business: Create tag <name> and a list for it, or Tag new website sign-ups automatically (its form sign-ups then get the tag). For a sister business: Copy contacts tagged ... to <name> opens the copy from your other business (nothing is copied until you press Copy there), or Start <name> empty. Not now hides the card for a month.",
      ],
    },
    {
      heading: "Who can do this",
      asks: [
        "who is allowed to add a website",
        "can a team member add a website",
        "can i add a second website on the free plan",
        "it says another website is on paid plans",
        "must i be an admin to add a site",
        "see plans button on add a website",
      ],
      text: [
        "A business admin. IDA Free includes one website on a free IDA address: the page says another website is on paid plans, with See plans.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): words read from src/arion/components/ArionPageHeader.tsx
    // (the website picker and + Add a website); no screen deletes a website.
    {
      heading: "Steps: switch between your websites",
      open: { label: "Open the Dashboard", route: "/app/services/arion_dashboard" },
      asks: [
        "how do I change which website I am working on",
        "where is my other website",
        "how do I pick a different site",
        "where is the website picker",
        "the pages shown are for the wrong website",
        "flip between my two sites",
        "why is there no list of websites at the top",
        "website dropdown at the top left",
        "does switching website change publishing and service area",
      ],
      steps: [
        "Open any Digital Presence page, for example Digital Presence → Dashboard.",
        "At the top left, beside the website's name, is the website picker. With more than one website it is a list: pick the one you want. With one website it shows that website's address as a link.",
        "Every Digital Presence page then shows that website: its pages, posts, hosting, analytics, SEO and Google listing. The same goes for Settings (the gear) → ARION → Publishing and Settings (the gear) → ARION → Service Area.",
        "This switches websites inside one business. To switch to another business you own, use the business picker at the top of the Portal.",
      ],
    },
    {
      heading: "Steps: remove or cancel a website (what exists today)",
      open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
      asks: [
        "how do I delete a website",
        "how do I take my website down",
        "how do I cancel my extra website",
        "remove a website i dont use anymore",
        "get rid of my second site",
        "is there a delete website button",
        "stop paying for a website",
        "shut down my site",
        "take my site offline for good",
        "close one of my websites and keep the rest",
        "keep a copy before my website is removed",
      ],
      steps: [
        "There is no Delete website button in the Portal, so a website cannot be removed by accident.",
        "To stop paying for ARION, or for an extra website add-on, open Account menu (top right) → Business settings → Plan & Pricing: the ARION card has Manage plan, and add-ons are changed or removed in the add-ons list.",
        "To take a website down or remove one website while keeping the rest, ask IDA (the bubble at the bottom right) and press Open a support ticket under its answer. Say which website; a person does it with you.",
        "To take a single page off, see the steps for deleting a page. To keep a copy of your website before it goes, open Settings (the gear) → ARION → Publishing and press Download your site.",
      ],
    },
  ],
};
