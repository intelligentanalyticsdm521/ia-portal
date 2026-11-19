import type { HelpTopic } from "./types";

// The Integrations hub (approved by Brandon 19 Nov 2026: walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html,
// scopes-and-research/SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.md). Words read 19 Nov 2026 from
// src/lib/integrationsHub.ts (HUB, APPS, APP_PAGE), src/pages/argus/IntegrationsHubPage.tsx and
// IntegrationAppPage.tsx. Tour and Self Guided: the Integrations stop (journeys/content/argusPages.ts
// forge_integrations); the Self Guided opens Connected and Requests and sends nothing.
export const TOPIC: HelpTopic = {
  id: "integrations-hub",
  group: "argus",
  title: "Connect your apps: the Integrations hub",
  short: "Integrations",
  answer:
    "Integrations is one place for every app your business uses. It lives in {path}. Browse lists every app by category with its logo and state (Connected, Needs reconnect, Not set up yet, or Coming with its quarter), Connected shows every connection your business has with its health, and Requests is where you ask for an app and see every Tell me when it's ready you pressed.",
  learn: "To learn how to find, connect and ask for an app:",
  path: ["Automations", "Connections", "Integrations"],
  open: { label: "Open Integrations", route: "/app/services/forge_integrations" },
  tour: ["argus.forge_integrations"],
  selfGuided: ["argus.forge_integrations"],
  asks: [
    "integrations hub",
    "which apps can i connect",
    "is xero coming",
    "ask for an app",
    "tell me when it's ready",
    "app not listed",
  ],
  minutes: 5,
  updated: "2026-11-19",
  sections: [
    {
      heading: "Browse: find an app",
      asks: ["find an app to connect", "search the integrations", "which outside apps does ida connect to", "integration categories", "is square coming", "which integrations are coming", "not set up yet on an app tile", "coming on an app tile", "import now on adp"],
      steps: [
        "Open Automations → Connections → Integrations. It opens on Browse.",
        "Type an app's name or what you need (QuickBooks, Gusto, payroll, my bank, taxes) in Search apps, or click a category chip. Each chip shows how many apps it has.",
        "Each tile has the app's logo, what it does for you, which products use it and its state: Connected (Open), Needs reconnect (Fix), Not connected (Connect), Not set up yet (Why? says what IDA is waiting on), Import now (import its report today), Ready or Always on for file imports, and Coming with the quarter it is planned for.",
        "Open on a working app goes to the screen that manages it today: Connected Accounts in Settings for Google, Bing, Stripe, Google Business Profile and the lead intake address; Booking for calendars; Social Channels for LinkedIn, Facebook and Instagram; Bank and card accounts for your bank; the Payroll page for payroll.",
      ],
    },
    {
      heading: "Steps: Tell me when it's ready",
      asks: ["tell me when it's ready", "notify me when xero is ready", "let me know when gusto connects", "stop telling me", "you asked", "how many businesses asked"],
      steps: [
        "On a Coming or Import now tile, click Tell me when it's ready. The tile then says You asked.",
        "On a Not set up yet tile, click Why?, then Tell me when it's ready.",
        "Your list is on the Requests tab under Tell me when it's ready. Click Stop telling me beside an app to come off its list.",
        "A tile may say how many businesses asked for an app. It never says who.",
      ],
    },
    {
      heading: "Steps: see your connections and fix one",
      open: { label: "Open Integrations", route: "/app/services/forge_integrations?tab=connected" },
      asks: ["connected tab in integrations", "every app my business has connected", "needs you on integrations", "waiting on ida", "last check on integrations"],
      steps: [
        "Open Automations → Connections → Integrations and click Connected.",
        "The strip at the top counts what is connected, what needs you, and what waits on IDA, with the time of the last check.",
        "An app that stopped working is amber, first in the list, with the reason in one sentence. Click Reconnect: it opens that app's own sign-in, or the screen where it is fixed.",
        "Not set up yet rows wait on the app's approval of IDA. Nothing is wrong on your side; where the app has a file import, the row offers it until then.",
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
        "Open Automations → Connections → Integrations and click Open (or Why?) on QuickBooks Online.",
        "Until Intuit approves IDA, the page says QuickBooks can't be connected yet and Connect QuickBooks is greyed out. Click Tell me when it's ready to hear when it is.",
        "The page lists What IDA reads, What IDA writes and what it Never touches, which products use QuickBooks, what your plan includes, Your connection, Needs attention and Activity.",
        "Once connected, Send now sends what is waiting, Try again resends something that was not sent, and Disconnect stops sending. Nothing already in QuickBooks changes.",
      ],
    },
    {
      heading: "Troubleshooting: when a connection or a request does not work",
      asks: ["i'm having problems with integrations", "i'm having problems connecting an app", "tell me when it's ready did not save", "integrations page is empty", "connected tab shows nothing", "we need an email on your account"],
      steps: [
        "Tell me when it's ready or Send says We need an email on your account: add an email under your profile, then press it again.",
        "A tile says Not connected but you connected it: the product that owns it could not be read. Open it from its tile to check there, then come back.",
        "Connected shows nothing: nothing is connected yet, or your plan does not include the products that use those apps. Browse still lists every app.",
        "A connection is amber: click Reconnect and sign in again. If it stays amber, open Ask IDA, click the I'm stuck button and send the support ticket.",
      ],
    },
  ],
};
