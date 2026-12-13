import type { HelpTopic } from "./types";

// OLIVER app versions phase 1 (approved by Brandon 19 Nov 2026: "OLIVER Apps mockup looks good, we need
// both pieces the customer portal/app version that comes on standard then the On-site, Staffing, Front
// Desk that you get to choose from on Pro+"; "go with the six templates"). walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html
// screen 1, scopes-and-research/SCOPE_OLIVER_EDITIONS_AND_APPS_2026-11-19.md section 6. Words read 19 Nov
// 2026 from src/lib/appVersions.ts (APP_WORDS) and src/pages/oliver/OliverAppVersionsPage.tsx. Tour and
// Self Guided: the Settings walkthrough's Your apps stop (journeys/content/oliverPages.ts
// oliver_app_versions); the practice looks at the cards and What's on your app and picks nothing.
export const TOPIC: HelpTopic = {
  id: "oliver-app-versions",
  group: "oliver",
  title: "Pick what your crew app and your customers' app are for",
  short: "Your apps",
  answer:
    "Your apps sets what your team's crew app is for (On-site, Staffing or Front Desk) and where your customers' app starts (General, On-site customers, Staffing clients or Front Desk guests). It lives in {path}. A pick changes the words both apps use (job or shift, customer or client) and which screens they show. Your customers always see your business's own name, logo, colors and address.",
  learn: "To learn how to pick a version and see what is on each app:",
  path: ["Settings (the gear)", "OLIVER", "Your apps"],
  open: { label: "Open Your apps", route: "/app/services/oliver_app_versions" },
  tour: ["settings.oliver_app_versions"],
  selfGuided: ["settings.oliver_app_versions"],
  asks: [
    "your apps",
    "what is my crew app for",
    "crew app version",
    "switch my crew app to staffing",
    "staffing version of the crew app",
    "security company crew app",
    "customer app template",
    "what can my customers do in their app",
    "change the words my apps use",
    "call jobs shifts",
    "front desk app",
    "add another crew app version",
    "white label the customer app",
  ],
  minutes: 5,
  updated: "2026-12-11",
  sections: [
    {
      heading: "What it is",
      asks: [
        "what are app versions",
        "what is the staffing version",
        "is the crew app only for trades",
        "can oliver work for a security company",
        "will my customers see ida or oliver in their app",
        "does the customer app show my brand",
      ],
      text: [
        "OLIVER stays the same; you pick what your two apps are for. The crew app is your team's app (OLIVER Pro and Business). The customers' app is your customers' app (OLIVER Standard and up).",
        "Your customers' app always carries your business's own name, logo, colors and address. It never shows IDA or OLIVER names to your customers.",
        "Each app is stored as screens, modules and words, so later you can change it in IDA Apps (coming) within what your plan allows. The version you pick is only where it starts.",
      ],
    },
    {
      heading: "Steps: pick what your crew app is for",
      asks: [
        "pick the crew app version",
        "change crew app to staffing",
        "change crew app back to on-site",
        "which crew app versions are there",
        "change crew app to front desk",
        "routes and deliveries version",
        "classes and memberships version",
        "rentals and equipment version",
        "build your own app with ida apps",
      ],
      steps: [
        "Open Settings (the gear) → OLIVER → Your apps. You can also start from Invoicing & Administration → Customers → Customer & Crew Portals: Your apps there has a Choose your app version button that opens the same page.",
        "Under What is your crew app for?, click a card. (On the crew app, the job page puts the job, the customer and the address together at the top, folds the notes into one card, folds What was sold after four lines with Show all lines, and keeps Start Job and Complete Job above the tab bar.) On-site is work at the customer's place (my jobs, on my way, products, a live estimate, pay on the device, photos). Staffing is people at sites and shifts (who is on, call-offs filled in one tap, live hours and overtime before you assign). Front Desk is a shared tablet at your counter (check in, book a person with a room and equipment, forms, checkout with a staff PIN).",
        "The card you picked shows Picked and the page says Saved. Your crew app is now <the version>. You can change it later; nothing you entered is lost.",
        "Routes & Deliveries, Classes & Memberships and Rentals & Equipment show Coming Q1 2027. Build your own with IDA Apps shows Coming. These cannot be picked yet.",
        "When you pick Front Desk, Front Desk setup shows under the cards: your rooms and equipment, staff PINs, the lobby form and your counter tablets (see the Front Desk How To).",
      ],
    },
    {
      heading: "The words your apps and screens will use",
      asks: [
        "why does my crew app say shifts",
        "words change from job to shift",
        "customer or client wording",
        "where does the word site come from",
      ],
      text: [
        "Under the cards, The words your apps and screens will use shows four words for the version you picked: a piece of work, the people you serve, your team, and where. On-site uses Job, Customer, Crew and Job address. Staffing uses Shift, Client, Team and Site. Front Desk uses Appointment, Guest, Team and Room.",
        "The crew app's tabs follow the words: On-site shows Home, Jobs, Today, Hours, Profile; Staffing shows Home, Shifts, Open, Hours, Profile; Front Desk shows Home, Front desk, Today, Hours, Profile (the counter tablet itself needs no sign-in).",
      ],
    },
    {
      heading: "Steps: pick what your customers can do in their app",
      asks: [
        "customer app starting template",
        "staffing clients template",
        "front desk guests template",
        "turn off book a visit in the customer app",
        "turn on site status for my clients",
        "request more staff button for clients",
        "buy products and packages in the customer app",
        "membership wallet",
        "live visit updates with photos",
      ],
      steps: [
        "On the same page, under What can your customers do in their app?, pick where it starts: General, On-site customers, Staffing clients or Front Desk guests. The version you picked above suggests one (Suggested for Staffing: Staffing clients).",
        "Under the cards, click a switch to turn it on (green) or off: Request service (Request more staff for Staffing clients), Book a visit, Pay invoices and quotes, Site status, Messages, Change my schedule (Change coverage for Staffing clients).",
        "Buy products and packages, Membership wallet and Live visit updates with photos say (Coming) and cannot be switched on yet.",
        "These are the same switches as Buttons & functions on the Look tab of the Customer & Crew Portals page, so the two pages always agree.",
      ],
    },
    {
      heading: "Add another crew app version, and the crew-member price",
      asks: [
        "two crew app versions",
        "on-site and front desk at the same time",
        "how much is an extra crew app version",
        "how much is a crew member who only uses the app",
        "how much does a crew member cost",
        "can I add a crew only member",
        "how do I add a crew only member",
      ],
      text: [
        "Add another crew app version is for a business that needs two, for example On-site work and a Front Desk tablet. Each extra version is an IDA App (OLIVER Business includes one) and has a monthly price that shows on the page once IDA Apps opens. The Add a version button says Coming with IDA Apps; nothing is charged today.",
        "The line under it shows the price for crew members who only use the crew app, only past the users your plan includes. An active crew member counts as crew app only while their email has no business login. Once they have a business login (Account menu (top right) → Business settings → Team Members, Invite teammate, and they accept), they count as a full user, billed as an extra user past the included users. Crew members show which one they are on the Workers list.",
      ],
    },
    {
      heading: "What's on your app",
      asks: [
        "see what is on my crew app",
        "which screens my customers see",
        "change it in ida apps",
        "edit my app screens",
      ],
      text: [
        "At the bottom, What's on your app shows each app as it is stored: its screens in order, what customers can do, and its words. It is read only.",
        "Change it in IDA Apps (coming) is where you will add screens and modules, up to what your plan allows (the line next to it says how many). It is not open yet.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with my crew app version",
      asks: [
        "i cannot pick staffing",
        "the crew app cards are greyed out",
        "front desk setup does not show",
        "my crew app did not change",
        "the crew app comes with oliver pro and business",
      ],
      steps: [
        "The page says The crew app comes with OLIVER Pro and Business. Upgrade to pick what it is for: your plan is Standard. The crew app, and its version, come with Pro and Business; the customers' app still works on Standard.",
        "A card that says Coming Q1 2027 or Coming does nothing when you click it: that version is not built yet.",
        "Front Desk setup does not show: it shows only while Front Desk is the picked card, and only on Pro and Business.",
        "Your team still sees the old tabs: they close and reopen the crew app (or pull down to refresh) to load the new version.",
        "The page says Your crew app version was not saved. Please try again: press the card again.",
        "Still stuck? Open a support ticket from Ask IDA: say which version you picked and what the page said.",
      ],
    },
  ],
};
