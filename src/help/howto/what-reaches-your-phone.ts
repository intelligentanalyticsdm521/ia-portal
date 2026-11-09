import type { HelpTopic } from "./types";

// Runs itself (approved 9 Nov 2026: MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09, scope
// SCOPE_ARGUS_RUNS_THE_BUSINESS_2026-11-09 "Runs itself"). Words read 9 Nov 2026 from
// src/pages/settings/PersonalSettings.tsx (the Notifications tab: This phone, Send a test
// notification, the five switches), src/lib/pushTopics.ts (the switch labels, word for word),
// src/components/AccountMenu.tsx (My account: Your account & sign-in, the page headed Personal
// Settings) and src/components/SubNav.tsx (where each notification opens):
//   posts           Agents & Automations → Agents → ARION - Blog / ARION - Social, Needs you;
//                   posts from both wait: Agents & Automations → Workflows → Workflows, Needs you
//   expenses        Ledger & Reporting → Ledger → Inbox
//   weekly report   Invoicing & Administration → Insights → Overview
//   Google reviews  Digital Presence → Business Profile → Reviews
// The Tour and Self Guided are the Settings walkthrough's Notifications step
// (journeys/content/accountPages.ts NOTIFICATIONS_STEP); the practice only shows, it never
// switches anything or sends a test.
export const TOPIC: HelpTopic = {
  id: "what-reaches-your-phone",
  group: "start",
  title: "What reaches your phone",
  short: "What reaches your phone",
  answer:
    "Your phone tells you the three things that need you: posts ready for your OK, expenses that need a category, and your weekly report on Monday at 6:00 am. You choose what reaches you in {path}, on the Notifications tab. That tab turns notifications on for this phone, sends a test, and has one switch for each kind of notification.",
  learn: "To learn how to set up your phone and choose what reaches you:",
  path: ["Account menu (top right)", "Your account & sign-in"],
  open: { label: "Open Notifications", route: "/app/account?tab=notifications" },
  tour: [
    "settings.settings_notifications",
    "argus.role_arion.blog",
    "stella.stella_ledger_inbox",
    "oliver.oliver_ia_insights_health",
  ],
  selfGuided: ["settings.settings_notifications"],
  asks: [
    "what reaches my phone",
    "phone notifications",
    "turn on notifications",
    "send a test notification",
    "install the app on my phone",
    "add to home screen",
    "stop notifications",
    "turn off notifications for expenses",
    "weekly report notification",
    "notify me when a post is ready",
    "push notifications",
  ],
  minutes: 4,
  updated: "2026-11-09",
  sections: [
    {
      heading: "What reaches your phone",
      text: [
        "The business keeps running on its own: invoices, reminders, quote follow-ups, booking and job emails, and your posts once you OK them. Your phone tells you only the things that wait for you, and each notification opens the one screen that needs you.",
        "Posts ready for my OK: when an agent holds a blog or social post for your OK. One notification counts every post waiting, and a newer one replaces the older. A tap opens the post's role under Agents & Automations → Agents (ARION - Blog or ARION - Social) on its Needs you tab, where you press Approve, Edit or Skip. When posts from both wait, it opens Agents & Automations → Workflows → Workflows on Needs you, showing ARION's.",
        "Expenses that need a category: at most once a day, at 7:00 am your time, when bank lines wait for a category. A tap opens Ledger & Reporting → Ledger → Inbox, where you pick a category for each.",
        "My weekly report: every Monday at 6:00 am, last week's money in and out, jobs done, new leads and new reviews. A tap opens Invoicing & Administration → Insights → Overview.",
        "New Google reviews (off until you turn it on): a new review on your Google profile. A tap opens Digital Presence → Business Profile → Reviews.",
      ],
    },
    {
      heading: "Install the app on your phone",
      steps: [
        "On your phone, open the Portal in the phone's web browser (Safari on an iPhone, Chrome on Android) and sign in.",
        "Add it to your Home screen. iPhone: press the Share button, then Add to Home Screen. Android: press the menu (three dots), then Install app or Add to Home screen.",
        "Open the Portal from the new icon on your Home screen. On an iPhone this matters: Apple only sends notifications to apps opened from the Home Screen.",
      ],
    },
    {
      heading: "Turn notifications on and send a test",
      steps: [
        "In the app on your phone, open Account menu (top right) → Your account & sign-in, then press the Notifications tab.",
        "Under This phone, turn the switch on. Your phone asks whether to allow notifications: press Allow. The line under This phone then says Notifications are on for this phone.",
        "Press Send a test notification. In a few seconds a notification called Test notification appears, with the words Notifications are working on this device. It goes only to your own devices, never to anyone else in your business.",
        "If nothing arrives, the line under the button says why: no device is set up yet (turn the switch on first), or the test could not reach your device (turn the switch off and on again, then send another).",
      ],
    },
    {
      heading: "Choose what reaches you",
      steps: [
        "On the same Notifications tab, below This phone, are five switches: Posts ready for my OK, Expenses that need a category, My weekly report (Monday 6:00 am), New Google reviews, and Anything else that waits for me.",
        "The first three start on, the last two start off. Press a switch to change it. It saves at once and says so, for example Saved. New Google reviews is on.",
        "Your switches are yours alone: everyone in your business chooses their own. They apply to every phone and computer where you turned notifications on.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Notifications are per device: a new phone, or a phone whose browser data was cleared, needs the This phone switch turned on again.",
        "To stop every notification on one phone, turn the This phone switch off there. To stop one kind everywhere, turn its switch off.",
        "If your browser blocks notifications for the Portal, the tab says so: allow notifications for the site in the browser's own settings, then reload the page.",
        "Emails are separate and are not affected by these switches.",
      ],
    },
  ],
};
