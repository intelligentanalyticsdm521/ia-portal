import type { HelpTopic } from "./types";

// IDA apps (scope SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, mockup MOCKUP_IDA_MOBILE_APP_2026-11-10;
// built 11 Nov 2026, Gate B). Words read 11 Nov 2026 from:
//   src/components/AccountMenu.tsx      My account → Install the app (the browser's install window in
//                                       Chrome and Edge; this How To in other browsers)
//   src/components/mobile/HomeScreenCard.tsx   Home's "Add IDA to your home screen" card (phone, tablet)
//   src/components/mobile/MobileTabBar.tsx     Home · Reports · + · Ask IDA · Menu
//   src/components/mobile/quickActions.ts      + : Quick quote, Proposal from a template, ...
//   src/components/mobile/phoneReports.ts      Reports: All, Money, Customers, Online
//   src/lib/phoneStop.ts                       "Open this on a tablet or computer", Email me the link
// The Tour and Self Guided are the Settings walkthrough's Install the app step
// (journeys/content/accountPages.ts INSTALL_APP_STEP); the practice only points, it never installs.
export const TOPIC: HelpTopic = {
  id: "install-the-app",
  group: "start",
  title: "Install IDA on your phone or computer",
  short: "Install the app",
  answer:
    "IDA installs like an app, with its own icon: on a computer it opens in its own window from the taskbar or Dock, on a phone full screen from the Home screen. Install it from {path}, or on a phone from the Add to your home screen card on Home. It is the same Portal, so every change reaches it the day it ships.",
  learn: "To learn how to install it and what the phone app does:",
  path: ["Account menu (top right)", "Install the app"],
  open: { label: "Open Home", route: "/app/overview" },
  tour: ["settings.settings_install_app", "settings.settings_notifications"],
  selfGuided: ["settings.settings_install_app"],
  asks: [
    "install the app",
    "install ida",
    "desktop app",
    "download the app",
    "app for my computer",
    "app for my phone",
    "mobile app",
    "add ida to my home screen",
    "add to dock",
    "is there an app",
  ],
  minutes: 3,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What you get",
      asks: [
        "is it in the app store",
        "is the app different from the website",
        "do i download a file to install it",
        "does the app update by itself",
        "does the installed window hold creative studio too",
        "is my work the same on every device",
      ],
      text: [
        "IDA installs from your web browser, with no store and no download file. On a computer it opens in its own window with the IDA icon on the taskbar or Dock, and holds everything the website does, Creative Studio and the workflow builders included. On a phone it opens full screen from its icon on the Home screen.",
        "It is the same Portal you sign in to on the web, so every change reaches the app the day it ships and your work is the same on every device.",
      ],
    },
    {
      heading: "Install it on your computer (Chrome or Edge)",
      asks: [
        "where is install the app",
        "the install the app button",
        "install on windows",
        "install on my laptop",
        "install the app on my computer",
        "desktop app for my pc",
        "put ida on my taskbar",
        "ida in my start menu",
        "my browser asks whether to install it",
        "install the app opened a help page instead",
        "my browser does not offer the one-press install",
        "open ida in its own window",
      ],
      steps: [
        "Open the Portal in Chrome or Microsoft Edge and sign in.",
        "Open the Account menu (top right). Under My account, press Install the app.",
        "Your browser asks whether to install it. Press Install. The app opens in its own window, and its icon is on your taskbar or Dock and in your Start menu or Applications.",
        "If Install the app opens this page instead, your browser does not offer the one-press install: use the browser's own menu below.",
      ],
    },
    {
      heading: "Install it on a Mac with Safari",
      asks: ["add to dock", "install on my macbook", "file then add to dock", "safari on a mac", "ida icon in my dock"],
      steps: [
        "Open the Portal in Safari and sign in.",
        "In the menu bar, choose File, then Add to Dock.",
        "Press Add. The app's icon is in your Dock and opens in its own window.",
      ],
    },
    {
      heading: "Install it on your phone",
      asks: [
        "install the app on my phone",
        "put the app on my iphone or android",
        "add to home screen on android",
        "add to home screen on an iphone",
        "share button then add to home screen",
        "install app in the three dots menu",
        "add to home screen card on home",
        "ida icon on my phone's home screen",
      ],
      steps: [
        "Open the Portal in your phone's web browser (Safari on an iPhone, Chrome on Android) and sign in.",
        "iPhone: press the Share button (the square with an arrow), then Add to Home Screen, then Add. Android: on Home, press Add to home screen on the card at the top, or open the browser's menu (three dots) and press Install app.",
        "Open IDA from the new icon on your Home screen. On an iPhone this matters: Apple only sends notifications to apps opened from the Home Screen. To choose what reaches your phone, see What reaches your phone.",
      ],
    },
    {
      heading: "What the phone app is for",
      asks: [
        "what are the five buttons at the bottom on my phone",
        "what does the plus button do on my phone",
        "send a quick quote from my phone",
        "reports button on the phone",
        "menu button in the phone app",
        "what can i do in the phone app",
        "command center on my phone",
        "the bar at the bottom on mobile",
        "social hub on my phone says open on a computer",
      ],
      text: [
        "The phone is for the basics: finding out what to work on, looking at your reports, sending a quick quote, and asking IDA. The bar at the bottom has five buttons.",
        "Home: the Command Center, what needs you today. Reports: each product's Insights Overview, grouped All, Money, Customers and Online. The + button: Quick quote, Proposal from a template, and the other quick adds (a new invoice, job, customer, receipt, expense, contact or post). Ask IDA: the chat, full screen. Menu: every product and page.",
        "Social Hub, Creative Studio (Canvas and Media Studio) and the workflow builders are made for a bigger screen. On a phone they say Open this on a tablet or computer, with Email me the link to send yourself the link. A proposal's layout opens the same way; a quick quote is done on the phone.",
      ],
    },
  ],
};
