import type { HelpTopic } from "./types";

// Words read 16 Nov 2026 from src/lib/connectYourAi.ts, src/pages/ida/ConnectYourAiView.tsx and
// src/pages/connectYourAi/ConnectYourAiAuthorizePage.tsx (Settings > IDA > Connect your AI and the page
// that asks you to allow an app; walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html), and from the connector's
// own rules (LUMEN services/mcp/server.js, platform-api lib/mcpOAuth.js). No AI app is named here
// (scripts/help-safety.mjs): the page's three cards name them. Its Tour and Self Guided are the page's
// stop in the Settings walkthrough (journeys/content/argusPages.ts ida_connect); the Self Guided copies
// nothing and disconnects nothing.
// 19 Nov 2026 (Connect your AI decisions on review/1117, Brandon's 16 Nov answers, on top of IDA work by level): it needs
// IDA Advanced (Pro, or the IDA Advanced upgrade, which includes the Lite usage plan); IDA Basic sees the upgrade
// sentence; looking is free and only work that writes with IDA's AI uses the usage; who may connect is the business's
// own setting (admins only by default); ARGUS > Connections > Integrations has its steps page.
// 22 Nov 2026 (Brandon's decisions; projects/PLAN_AI_SUBSCRIPTION_INTEGRATIONS_2026-11-22.md): every plan can connect
// (IDA Basic looks only; doing work through IDA is IDA Advanced); EVERY request the app sends to IDA uses the business's
// IDA usage (1 unit per look-up, 1 per piece of work IDA handles, plus the AI of anything IDA writes), and nothing when
// the app answers without asking IDA; a usage limit or the request limit is said in the app; anyone in a business with
// a plan may connect (admins and members unless the owner picks Only admins). The app cards on the page name the apps;
// this page may not (scripts/help-safety.mjs), so it says "your AI app" and "the card for your app".
export const TOPIC: HelpTopic = {
  id: "connect-your-ai",
  group: "argus",
  title: "Use IDA inside your own AI app",
  short: "Connect your AI",
  answer:
    "Connect your AI lets the AI app you already use look at this business and ask IDA to do work, under the same rules as IDA. It lives in {path}. That page has the connector address to paste into your app, the steps for each app, the apps connected now with Disconnect, and a link to What IDA may do.",
  learn: "To learn how to connect your AI app:",
  path: ["Settings (the gear)", "IDA", "Connect your AI"],
  open: { label: "Open Connect your AI", route: "/app/services/argus_settings?view=ida&tab=connect" },
  tour: ["settings.ida_connect"],
  selfGuided: ["settings.ida_connect"],
  asks: [
    "connect your ai",
    "use ida from my ai app",
    "add ida as a connector",
    "connector address",
    "connect an ai app",
    "disconnect my ai app",
    "which ai apps are connected",
    "can my ai app see my business",
    "my ai app wants to send reminders",
    "which plan has connect your ai",
    "connect your ai needs a plan",
    "let members connect their own ai app",
    "use ida inside my ai app",
    "does my ai app use my ida usage",
  ],
  minutes: 5,
  updated: "2026-11-22",
  sections: [
    {
      heading: "What it is",
      asks: ["i dont see connect your ai in settings", "connect your ai is missing from the menu", "what is connect your ai", "add ida to my own ai app", "use ida as a connector", "can my ai app see my other businesses", "can my ai app allow its own request", "what can my ai app see", "does my ai app follow what ida may do", "run my business from my ai chat app"],
      text: [
        "If you already work in your own AI app, you can add IDA to it as a connector and run this business from there. Your app can look at your customers, invoices, inquiries, books and numbers, and ask IDA to do work, like sending payment reminders or drafting an invoice.",
        "It only ever sees the one business you pick when you connect it. It never sees any other business. Once it is connected, ask your app about this business in your own words, like which invoices are overdue.",
        "Anything IDA does for your app follows What IDA may do. On Ask first, the request waits for your OK in Ask IDA, in a chat named for the app, and your phone gets a notification. Your app can never allow its own request. On Never, it is refused. IDA only sends something for your OK when your app asked her to do it; what your app does on its own is between you and your app.",
        "Connect your AI shows in the Settings menu only when it is switched on for your business. It is also listed in Automations & Integrations → Connections → Integrations: its Connect your AI tile opens a page with the steps for each app.",
      ],
    },
    {
      heading: "Which plans have it",
      asks: ["which plan has connect your ai", "connect your ai needs a plan", "connect your ai on a standard plan", "connect your ai on a free plan", "do i need ida advanced to connect my ai", "connect your ai on a pro plan", "why cant my ai app connect to my business", "my ai app can only look things up", "my ai app says ida does not do work here"],
      text: [
        "Every plan can connect. Anyone in a business with a plan can connect their own AI app to that business (unless the owner picked Only admins).",
        "On IDA Basic (a Free or Standard plan without the IDA Advanced upgrade), your app can look things up; under Your connector address the page says that doing work through IDA comes with IDA Advanced. If your app asks IDA to do work there, it is told the same and nothing is done.",
        "On IDA Advanced (a Pro plan, or the IDA Advanced upgrade) and IDA Ultra, your app can also ask IDA to do work, under What IDA may do.",
        "A business with no plan sees Connect your AI needs a plan, with Open Plan & Pricing. If the page says we couldn't check this business's plan just now, nothing is wrong with your plan: try again in a minute.",
      ],
    },
    {
      heading: "What each request to IDA uses",
      asks: ["does my ai app use my ida usage", "does looking from my ai app cost usage", "how much usage does my ai app use", "my ai app says ida usage is used up", "my ai app says too many requests", "is reading from my ai app free", "who pays for my ai app"],
      text: [
        "Each time your AI app asks IDA for something, it uses this business's IDA usage: 1 unit when IDA looks something up, and 1 unit when IDA handles a piece of work (does it, or sends it for your OK). Work IDA writes with AI, like a reply or a campaign draft, also uses that AI's usage at what it costs. Usage rates may apply.",
        "If your AI app answers on its own without asking IDA, nothing is used. Your AI app's own plan is yours with that app.",
        "When this business's IDA usage for the month is used up, your app is told so and nothing is done or charged; the owner can add more under Account menu (top right) → Plan & Pricing. Your app is also told to wait a moment if it asks IDA too many times in one minute.",
        "These show on this business's usage as Your AI app: IDA looked something up, and Your AI app: IDA handled a request to do work.",
      ],
    },
    {
      heading: "Steps: connect your AI app",
      asks: ["where is the connector address", "copy the connector address", "your connector address", "look only or allow which do i pick", "what does look only mean", "allow look only or cancel", "pick the business when connecting my ai", "paste the address into my ai app", "why is only look only offered", "hook up my ai assistant to ida", "link my ai chat app to my account", "sign in page that my ai app opens", "how do i connect my ai app to ida", "connect my chat app to ida"],
      steps: [
        "Open Settings (the gear) → IDA → Connect your AI.",
        "Under Your connector address, press Copy.",
        "In your AI app, open its settings where it adds a connector (each card on the page shows the steps for that app) and paste the address.",
        "Your app opens a page that asks you to sign in to IDA. Pick the business in Business.",
        "Press Allow to let the app look and ask to do work, Look only to let it only look, or Cancel to say no. If your account in the business can only look, only Look only and Cancel are offered. If only admins may connect and you are not an admin, only Cancel is offered.",
        "Back in Connect your AI, the app is listed under Connected apps.",
      ],
    },
    {
      heading: "Steps: allow or refuse what your app asks for",
      open: { label: "Open Ask IDA", route: "/app/services/argus_chat?view=chats" },
      asks: ["my ai app asked ida to do something", "approve a request from my ai app", "chat named connected ai", "notification that my ai app wants to do something", "who asked on the card", "say no to what my ai app asked for", "who can press always allow for an ai app", "when does my ai app hear my answer", "my ai app says it is waiting for my ok"],
      steps: [
        "When your app asks IDA to do something set to Ask first, open the notification on your phone, or open Ask IDA and the chat named Connected AI with the app's name and the day.",
        "The card says what would be done, who asked (the app, for the person who connected it), and whether it can be undone.",
        "Press Allow once, Always allow (an admin only: the line in What IDA may do changes too), Change something, or No. Your app is told the answer the next time it asks.",
      ],
    },
    {
      heading: "Steps: disconnect an app",
      asks: ["disconnect my ai app", "remove an ai app", "unlink my ai assistant", "how fast does a disconnected ai app stop", "stops within 15 minutes", "use a disconnected ai app again", "cut off an ai apps access", "revoke my ai app"],
      steps: [
        "Open Settings (the gear) → IDA → Connect your AI.",
        "Under Connected apps, find the app and the person, and press Disconnect. An admin can disconnect any app; a member only their own.",
        "The app stops within 15 minutes. To use it again, connect it again.",
      ],
    },
    {
      heading: "Steps: choose who may connect",
      asks: ["let members connect their own ai app", "who may connect", "only admins can connect an ai app", "change who may connect", "members connect ai and use our usage", "turn off members connecting ai", "stop members connecting their ai app"],
      steps: [
        "Open Settings (the gear) → IDA → Connect your AI.",
        "Under Who may connect, pick Admins and members (the default) or Only admins. Only an admin can change it; it saves right away and says Saved.",
        "Members who connect use this business's IDA usage. Changing to Only admins disconnects members' apps within 15 minutes.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["who connected this ai app", "connected apps list columns", "when was my ai app last used", "what does can look and do work mean", "a person was removed does their ai app still work", "can a consultant connect an ai app for a client", "look-only account and its ai app", "see which ai apps are connected and by whom"],
      text: [
        "Connected apps shows each app, who connected it, Can (Look and do work, or Look only), when it was connected and when it was last used.",
        "If a person is removed from the business, their app stops within 15 minutes. If their account becomes look-only, their app can only look.",
        "A consulting session cannot connect an AI app for a client.",
        "Only people of this business can see or disconnect its connected apps; anyone else is refused.",
      ],
    },
  ],
};
