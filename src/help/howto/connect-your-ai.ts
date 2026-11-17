import type { HelpTopic } from "./types";

// Words read 16 Nov 2026 from src/lib/connectYourAi.ts, src/pages/ida/ConnectYourAiView.tsx and
// src/pages/connectYourAi/ConnectYourAiAuthorizePage.tsx (Settings > IDA > Connect your AI and the page
// that asks you to allow an app; walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html), and from the connector's
// own rules (LUMEN services/mcp/server.js, platform-api lib/mcpOAuth.js). No AI app is named here
// (scripts/help-safety.mjs): the page's three cards name them. Its Tour and Self Guided are the page's
// stop in the Settings walkthrough (journeys/content/argusPages.ts ida_connect); the Self Guided copies
// nothing and disconnects nothing.
export const TOPIC: HelpTopic = {
  id: "connect-your-ai",
  group: "argus",
  title: "Connect your own AI app to IDA",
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
    "connect my ai",
    "use ida from my ai app",
    "add ida as a connector",
    "connector address",
    "connect an ai app",
    "disconnect my ai app",
    "which ai apps are connected",
    "can my ai app see my business",
    "my ai app wants to send reminders",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      asks: ["i dont see connect your ai in settings", "connect your ai is missing from the menu", "what is connect your ai", "add ida to my own ai app", "use ida as a connector", "can my ai app see my other businesses", "can my ai app allow its own request", "does looking from my ai app cost usage", "what can my ai app see", "does my ai app follow what ida may do"],
      text: [
        "If you already work in your own AI app, you can add IDA to it as a connector. Your app can then look at your customers, invoices, inquiries, books and numbers, and ask IDA to do work, like sending payment reminders or drafting an invoice.",
        "It only ever sees the one business you pick when you connect it. It never sees any other business.",
        "Anything that sends or charges follows What IDA may do. On Ask first, the request waits for your OK in Ask IDA, in a chat named for the app, and your phone gets a notification. Your app can never allow its own request. On Never, it is refused. Looking is free; each finished piece of work uses a small part of your plan's AI usage.",
        "Connect your AI shows in the Settings menu only when it is switched on for your business.",
      ],
    },
    {
      heading: "Steps: connect your AI app",
      asks: ["where is the connector address", "copy the connector address", "your connector address", "look only or allow which do i pick", "what does look only mean", "allow look only or cancel", "pick the business when connecting my ai", "paste the address into my ai app", "why is only look only offered", "hook up my ai assistant to ida", "link my ai chat app to my account", "sign in page that my ai app opens"],
      steps: [
        "Open Settings (the gear) → IDA → Connect your AI.",
        "Under Your connector address, press Copy.",
        "In your AI app, open its settings where it adds a connector (each card on the page shows the steps for that app) and paste the address.",
        "Your app opens a page that asks you to sign in to IDA. Pick the business in Business.",
        "Press Allow to let the app look and ask to do work, Look only to let it only look, or Cancel to say no. If your account in the business can only look, only Look only and Cancel are offered.",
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
        "Under Connected apps, find the app and the person, and press Disconnect.",
        "The app stops within 15 minutes. To use it again, connect it again.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["who connected this ai app", "connected apps list columns", "when was my ai app last used", "what does can look and do work mean", "a person was removed does their ai app still work", "can a consultant connect an ai app for a client", "look-only account and its ai app", "see which ai apps are connected and by whom"],
      text: [
        "Connected apps shows each app, who connected it, Can (Look and do work, or Look only), when it was connected and when it was last used.",
        "If a person is removed from the business, their app stops within 15 minutes. If their account becomes look-only, their app can only look.",
        "A consulting session cannot connect an AI app for a client.",
      ],
    },
  ],
};
