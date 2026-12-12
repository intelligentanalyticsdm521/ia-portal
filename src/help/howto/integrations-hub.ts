import type { HelpTopic, HowToSection } from "./types";
import { INTEGRATIONS_APP_PAGES } from "../../config/featureFlags";

// The Integrations hub (approved by Brandon 19 Nov 2026: walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html,
// scopes-and-research/SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.md). Words read 19 Nov 2026 from
// src/lib/integrationsHub.ts (HUB, APPS, APP_PAGE), src/pages/argus/IntegrationsHubPage.tsx and
// IntegrationAppPage.tsx. Tour and Self Guided: the Integrations stop (journeys/content/argusPages.ts
// forge_integrations); the Self Guided opens Connected and Requests and sends nothing.
//
// 25 Nov 2026, the three LATER items (behind config/featureFlags INTEGRATIONS_APP_PAGES, so this How To
// teaches the screens the build really has): a page per app for Google Analytics, Search Console, Bing
// Webmaster Tools, Google Business Profile, Stripe and the Lead intake address; QuickBooks two-mode
// connect and the Mode row; Reconnect straight to the app's own sign-in. Words read 25 Nov 2026 from
// src/lib/integrationsHub.ts (APP_PAGE, QBO_MODE, HUB), src/pages/argus/integrationAppPages.tsx and the
// components it shares with Settings > Connected Accounts (pages/settings/TenantSettings.tsx).
const ON = INTEGRATIONS_APP_PAGES;
const HUB_CONNECTED = { label: "Open Integrations", route: "/app/services/forge_integrations?tab=connected" };

/** One section per app page, and the QuickBooks connect: only when the build has them. */
const APP_PAGE_SECTIONS: HowToSection[] = [
  {
    heading: "The Google Analytics page",
    open: HUB_CONNECTED,
    asks: ["connect google analytics in integrations", "google analytics page in integrations", "change my ga4 property", "pick a different analytics property", "use a different google account for analytics", "exclude my own visits from analytics in integrations", "i'm having problems connecting google analytics"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Google Analytics under Website analytics and click Connect (or Open when it is connected).",
      "Not connected: click Connect and sign in with Google. When you come back, Select Google Properties opens: pick your GA4 Property and your Search Console Site, then click Save selections.",
      "Connected: Your connection shows Connected to with the property's name. Click Change property to pick another one.",
      "Reconnect at the top signs in with Google again. Use a different Google account under it does the same, so you can pick another account on Google's screen.",
      "Needs attention warns you when no GA4 property is selected, or when the property's name doesn't match your website.",
      "Settings holds Exclude internal traffic: click Exclude my current network, or type an address and click Add. Remove takes one off the list.",
    ],
  },
  {
    heading: "The Search Console page",
    open: HUB_CONNECTED,
    asks: ["connect search console in integrations", "search console page in integrations", "which search console site is connected", "search console says it doesn't match my website", "i'm having problems connecting search console"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Search Console under Website analytics and click Connect (or Open).",
      "Search Console uses the same Google connection as Analytics: click Connect and sign in with Google once for both.",
      "Your connection shows Connected to with your site. Click Change property to pick another Search Console Site, then Save selections.",
      "Needs attention warns you when the site doesn't match your website. Pick the right one with Change property.",
    ],
  },
  {
    heading: "The Bing Webmaster Tools page",
    open: HUB_CONNECTED,
    asks: ["connect bing in integrations", "bing webmaster tools page", "use my own bing account", "paste my bing key", "disconnect bing", "bing is still verifying", "i'm having problems connecting bing"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Bing Webmaster Tools under Website analytics and click Connect (or Open).",
      "Click Connect. The button says Connecting: verifying ownership... while IDA adds your website to Bing and Bing checks it. This usually takes 30 to 90 seconds and can take up to 3 minutes.",
      "If it does not finish, Needs attention says why in one sentence. Click Connect again in a few minutes.",
      "To use your own Bing account instead, open Settings on the page, click Advanced: use my own Bing account, paste your Bing key and click Verify & Connect.",
      "Disconnect at the top asks you to confirm first. It removes your stored Bing key.",
    ],
  },
  {
    heading: "The Google Business Profile page",
    open: HUB_CONNECTED,
    asks: ["google business profile page in integrations", "connect google business profile in integrations", "select business for my google listing", "disconnect google business profile in integrations", "i'm having problems with google business profile in integrations"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Google Business Profile under Reviews and local and click Connect (or Open). The usual place to connect it is Digital Presence → Google Business Profile → Overview, Connect Google (the How To Connect your Google Business Profile); this page holds the same connection.",
      "Your connection holds the same card as before: click Connect to sign in with Google, then Select Business to choose which Google listing this website shows.",
      "Reconnect signs in with Google again, which is how you switch Google accounts. Disconnect asks you to confirm first.",
      "No listing found: click Show all, or click Create my Business Profile to make a listing you own.",
    ],
  },
  {
    heading: "The Stripe page",
    open: HUB_CONNECTED,
    asks: ["stripe page in integrations", "connect stripe in integrations", "finish my stripe setup", "continue setup on stripe", "manage my stripe account from integrations", "i'm having problems connecting stripe"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Stripe under Payments and click Connect (or Open).",
      "Not connected: click Connect. Stripe opens so you can create or link your account.",
      "Finish setup (amber): Stripe still needs a few details before you can take card payments. Click Continue setup.",
      "Ready to charge: click Manage to open your Stripe setup again. Your connection shows the account.",
    ],
  },
  {
    heading: "The Lead intake address page",
    open: HUB_CONNECTED,
    asks: ["lead intake address page", "where is my lead intake key", "show my lead intake address", "rotate my lead intake key", "send form leads into oliver", "i'm having problems with my lead intake address"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations, find Lead intake address under Leads and click Connect (or Open).",
      "Under Your connection click Show. The address and your key appear; click either one to select it for copying.",
      "Give the address and the key to the form or system that sends your leads. Each lead becomes an OLIVER service request.",
      "Rotate key makes a new key and asks you to confirm first. Anything that sends leads must be given the new key.",
    ],
  },
  {
    heading: "The QuickBooks connect window: how you use QuickBooks",
    asks: ["how do you use quickbooks", "quickbooks keeps my books", "i'm moving my books to stella", "change my quickbooks mode", "continue to quickbooks", "the mode row on quickbooks", "i'm having problems connecting quickbooks in integrations"],
    steps: [
      "Open Automations & Integrations → Connections → Integrations and click Open (or Why?) on QuickBooks Online. While the page says Not set up yet, Connect QuickBooks is greyed out: click Tell me when it's ready.",
      "Once it can be connected, click Connect QuickBooks. A window asks How do you use QuickBooks?",
      "Pick QuickBooks keeps my books if QuickBooks stays your books: OLIVER sends your customers, invoices and payments to QuickBooks. Click Continue to QuickBooks, sign in to Intuit and pick your company.",
      "Pick I'm moving my books to STELLA if you are leaving QuickBooks: Continue to QuickBooks opens Move from QuickBooks, where you pick the day your books start and connect.",
      "After connecting, Your connection shows Mode. Click Change to pick the other one, then Save.",
    ],
  },
];

export const TOPIC: HelpTopic = {
  id: "integrations-hub",
  group: "argus",
  title: "Connect your apps: the Integrations hub",
  short: "Integrations",
  answer:
    "Integrations is one place for every app your business uses. It lives in {path}. Browse lists every app by category with its logo and state (Connected, Needs reconnect, Not set up yet, or Coming with its quarter), Connected shows every connection your business has with its health, and Requests is where you request an app and see every Tell me when it's ready you pressed.",
  learn: "To learn how to find, connect and request an app:",
  path: ["Automations & Integrations", "Connections", "Integrations"],
  open: { label: "Open Integrations", route: "/app/services/forge_integrations" },
  tour: ["argus.forge_integrations"],
  selfGuided: ["argus.forge_integrations"],
  asks: [
    "integrations hub",
    "which apps can i connect",
    "is xero coming",
    "request an app",
    "tell me when it's ready",
    "app not listed",
  ],
  minutes: 5,
  updated: "2026-11-29",
  sections: [
    {
      heading: "Browse: find an app",
      asks: ["find an app to connect", "search the integrations", "which outside apps does ida connect to", "integration categories", "is square coming", "which integrations are coming", "not set up yet on an app tile", "coming on an app tile", "import now on adp"],
      steps: [
        "Open Automations & Integrations → Connections → Integrations. It opens on Browse, on the Your apps chip: the apps your business has connected, plus Accounting. Each chip is its own pane. Typing in Search apps looks through every app.",
        "Type an app's name or what you need (QuickBooks, Gusto, payroll, my bank, taxes) in Search apps, or click a chip. Each chip switches to its own pane (Your apps, All, then one per category such as Payroll or Payments) and shows how many apps it has.",
        "Each tile has the app's logo, what it does for you, which products use it and its state: Connected (Open), Needs reconnect (Fix), Not connected (Connect), Not set up yet (Why? says what IDA is waiting on), Import now (import its report today), Ready or Always on for file imports, and Coming with the quarter it is planned for.",
        ON
          ? "Open on a working app goes to its own page for QuickBooks Online, Google Analytics, Search Console, Bing Webmaster Tools, Google Business Profile, Stripe and the Lead intake address. The others open the screen that manages them: Booking for calendars; Social Channels for LinkedIn, Facebook and Instagram; Bank and card accounts for your bank; the Payroll page for payroll."
          : "Open on a working app goes to the screen that manages it today: Connected Accounts in Settings for Google, Bing, Stripe, Google Business Profile and the lead intake address; Booking for calendars; Social Channels for LinkedIn, Facebook and Instagram; Bank and card accounts for your bank; the Payroll page for payroll.",
      ],
    },
    {
      heading: "Steps: Tell me when it's ready",
      asks: ["tell me when it's ready", "notify me when xero is ready", "let me know when gusto connects", "stop telling me", "you asked", "how many businesses want an app"],
      steps: [
        "On a Coming or Import now tile, click Tell me when it's ready. The tile then says You asked.",
        "On a Not set up yet tile, click Why?, then Tell me when it's ready.",
        "Your list is on the Requests tab under Tell me when it's ready. Click Stop telling me beside an app to come off its list.",
        "A tile may count the businesses that want an app. It never says who.",
      ],
    },
    {
      heading: "Steps: see your connections and fix one",
      open: { label: "Open Integrations", route: "/app/services/forge_integrations?tab=connected" },
      asks: ["the connected tab", "apps my business has connected", "the needs you count", "waiting on ida", "time of the last check"],
      steps: [
        "Open Automations & Integrations → Connections → Integrations and click Connected.",
        "The strip at the top counts what is connected, what needs you, and what waits on IDA, with the time of the last check.",
        ON
          ? "An app that stopped working is amber, first in the list, with the reason in one sentence. Click Reconnect: it opens that app's own sign-in straight away (a calendar, LinkedIn, Facebook, Instagram, QuickBooks, Google, or Stripe's setup). A bank reconnects on Bank and card accounts and payroll on the Payroll page."
          : "An app that stopped working is amber, first in the list, with the reason in one sentence. Click Reconnect: it opens that app's own sign-in, or the screen where it is fixed.",
        ...(ON ? ["Under Reconnect, Use a different account lets you sign in as someone else. For LinkedIn, Facebook and Instagram it first offers that network's sign-out, then Connect."] : []),
        "Not set up yet rows wait on the app's own approval. Nothing is wrong on your side; where the app has a file import, the row offers it until then.",
      ],
    },
    {
      heading: "Steps: ask for an app we don't have",
      open: { label: "Open Integrations", route: "/app/services/forge_integrations?tab=requests" },
      asks: ["ask for an app", "request an integration", "my app is not listed", "can you add jobber", "requests tab", "what you asked for"],
      steps: [
        "Search for the app on Browse. When nothing matches, the page says No app called (its name) yet: click Ask for it. Or click Requests, then Ask for an app.",
        "Type the app's name in Which app? and, if you like, what you would use it for.",
        "Leave Tell me when it's ready ticked to hear when it is ready, then click Send. Cancel closes it without sending.",
        "The app shows under What you asked for with its status: Planned with the quarter when it is on our plan, otherwise Asked.",
      ],
    },
    {
      heading: "The QuickBooks Online page",
      asks: ["quickbooks online page in integrations", "why can't i connect quickbooks yet", "connect quickbooks is greyed out", "quickbooks not set up yet"],
      steps: [
        "Open Automations & Integrations → Connections → Integrations and click Open (or Why?) on QuickBooks Online.",
        "Until Intuit approves the connection, the page says QuickBooks can't be connected yet and Connect QuickBooks is greyed out. Click Tell me when it's ready to hear when it is.",
        "The page lists What IDA reads, What IDA writes and what it Never touches, which products use QuickBooks, what your plan includes, Your connection, Needs attention and Activity.",
        "Once connected, Send now sends what is waiting, Try again resends something that was not sent, and Disconnect stops sending. Nothing already in QuickBooks changes.",
      ],
    },
    ...(ON ? APP_PAGE_SECTIONS : []),
    {
      heading: "Troubleshooting: when a connection or a request does not work",
      asks: ["i'm having problems with integrations", "i'm having problems connecting an app", "tell me when it's ready did not save", "connected tab shows nothing", "we need an email on your account"],
      steps: [
        "Tell me when it's ready or Send says We need an email on your account: add an email under your profile, then press it again.",
        "A tile says Not connected but you connected it: the product that owns it could not be read. Open it from its tile to check there, then come back.",
        "Connected shows nothing: nothing is connected yet, or your plan does not include the products that use those apps. Browse still lists every app.",
        ...(ON ? [
          "Reconnect opens nothing for LinkedIn, Facebook or Instagram: your browser blocked the sign-in window. Allow pop-ups for this site and click Reconnect again.",
          "Connect is greyed out on Google Analytics, Search Console or Bing: the page says to add your website in ARION first. Add your website, then come back.",
          "Bing says the record is in place but Bing has not verified yet: wait up to 15 minutes and click Connect again.",
          "Google Analytics is connected but reports are empty: Needs attention says No GA4 property selected. Click Change property and pick yours.",
          "Stripe says Finish setup: click Continue setup and give Stripe the details it asks for.",
          "You picked I'm moving my books to STELLA and Intuit did not open: that is right. Move from QuickBooks opens instead; pick the day your books start there.",
        ] : []),
        "A connection is amber: click Reconnect and sign in again. If it stays amber, open Ask IDA, click the I'm stuck button and send the support ticket.",
      ],
    },
  ],
};
