import type { HelpTopic } from "./types";

// Runs itself (approved 9 Nov 2026: MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09, scope
// SCOPE_ARGUS_RUNS_THE_BUSINESS_2026-11-09 "Runs itself"). Words read 9 Nov 2026 from
// src/pages/settings/PersonalSettings.tsx (the Notifications tab: This phone, Send a test
// notification, the five switches), src/lib/pushTopics.ts (the switch labels, word for word),
// src/components/AccountMenu.tsx (My account: Account Settings, the page headed Account
// Settings) and src/components/SubNav.tsx (where each notification opens):
//   posts           Agents & Automations → Agents → ARION - Blog / ARION - Social, Needs you;
//                   posts from both wait: Agents & Automations & Integrations → Workflows → Workflows, Needs you
//   expenses        Ledger & Reporting → Ledger → Inbox
//   weekly report   Invoicing & Administration → Insights → Overview
//   Google reviews  Digital Presence → Google Business Profile → Reviews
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
  path: ["Account menu (top right)", "Account Settings"],
  open: { label: "Open Notifications", route: "/app/account?tab=notifications" },
  tour: [
    "settings.settings_notifications",
    "settings.role_arion.blog",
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
  updated: "2026-11-29",
  sections: [
    {
      heading: "What reaches your phone",
      asks: [
        "what kind of things will it notify me about",
        "what kinds of notifications are there",
        "what opens when i tap a notification",
        "posts ready for my ok notification",
        "expenses that need a category alert",
        "what time does the weekly report come",
        "what is in my weekly report",
        "new google review alert",
        "how often does the expense notification come",
        "the 7:00 am notification what is it",
      ],
      text: [
        "The business keeps running on its own: invoices, reminders, quote follow-ups, booking and job emails, and your posts once you OK them. Your phone tells you only the things that wait for you, and each notification opens the one screen that needs you.",
        "Posts ready for my OK: when an agent holds a blog or social post for your OK. One notification counts every post waiting, and a newer one replaces the older. A tap opens the post's role in Settings (the gear) → IDA (ARION - Blog or ARION - Social) on its Needs you tab, where you press Approve, Edit or Skip. When posts from both wait, it opens Automations & Integrations → Workflows → Workflows on Needs you, showing ARION's.",
        "Expenses that need a category: at most once a day, at 7:00 am your time, when bank lines wait for a category. A tap opens Ledger & Reporting → Ledger → Inbox, where you pick a category for each.",
        "My weekly report: every Monday at 6:00 am, last week's money in and out, jobs done, new leads and new reviews. A tap opens Invoicing & Administration → Insights → Overview.",
        "New Google reviews (off until you turn it on): a new review on your Google profile. A tap opens Digital Presence → Google Business Profile → Reviews.",
      ],
    },
    {
      heading: "Install the app on your phone",
      asks: [
        "notifications need the home screen icon on an iphone",
        "why must i open the portal from the home screen for notifications",
        "apple only sends notifications to home screen apps",
        "put the portal on my home screen before turning on notifications",
      ],
      steps: [
        "On your phone, open the Portal in the phone's web browser (Safari on an iPhone, Chrome on Android) and sign in.",
        "Add it to your Home screen. iPhone: press the Share button, then Add to Home Screen. Android: press the menu (three dots), then Install app or Add to Home screen.",
        "Open the Portal from the new icon on your Home screen. On an iPhone this matters: Apple only sends notifications to apps opened from the Home Screen.",
      ],
    },
    {
      heading: "Turn notifications on and send a test",
      asks: [
        "turn on notifications on my phone",
        "this phone switch what is it",
        "enable push alerts",
        "my phone asks whether to allow notifications",
        "send a test notification button",
        "the test notification never arrived",
        "notifications are working on this device",
        "does the test go to anyone else in my business",
        "get alerts on my phone",
        "no device is set up yet",
        "the test could not reach your device",
      ],
      steps: [
        "In the app on your phone, open Account menu (top right) → Account Settings, then press the Notifications tab.",
        "Under This phone, turn the switch on. Your phone asks whether to allow notifications: press Allow. The line under This phone then says Notifications are on for this phone.",
        "Press Send a test notification. In a few seconds a notification called Test notification appears, with the words Notifications are working on this device. It goes only to your own devices, never to anyone else in your business.",
        "If nothing arrives, the line under the button says why: no device is set up yet (turn the switch on first), or the test could not reach your device (turn the switch off and on again, then send another).",
      ],
    },
    {
      heading: "Choose what reaches you",
      asks: [
        "what does anything else that waits for me do",
        "anything else that waits for me switch",
        "which notification switches start on",
        "the five notification switches",
        "only get the weekly report",
        "get notified about new google reviews",
        "do my switches change what my team gets",
        "pick which alerts i get",
        "do my choices apply to all my devices",
      ],
      steps: [
        "On the same Notifications tab, below This phone, are five switches: Posts ready for my OK, Expenses that need a category, My weekly report (Monday 6:00 am), New Google reviews, and Anything else that waits for me.",
        "The first three start on, the last two start off. Press a switch to change it. It saves at once and says so, for example Saved. New Google reviews is on.",
        "Your switches are yours alone: everyone in your business chooses their own. They apply to every phone and computer where you turned notifications on.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "i got a new phone and notifications stopped",
        "cleared my browser data and notifications stopped",
        "notifications are per device",
        "set up notifications again on a new phone",
        "are emails affected by the notification switches",
      ],
      text: [
        "Notifications are per device: a new phone, or a phone whose browser data was cleared, needs the This phone switch turned on again.",
        "To stop every notification on one phone, turn the This phone switch off there. To stop one kind everywhere, turn its switch off.",
        "If your browser blocks notifications for the Portal, the tab says so: allow notifications for the site in the browser's own settings, then reload the page.",
        "Emails are separate and are not affected by these switches.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): src/pages/settings/PersonalSettings.tsx
    // NotificationsTab (This phone / This device, Send a test notification, the five switches, Your other devices, Remove).
    {
      heading: "Steps: turn notifications off, or remove a device you no longer use",
      asks: [
        "stop notifications on my phone",
        "turn off notifications",
        "remove my old phone from notifications",
        "mute notifications on this computer only",
        "this device switch",
        "your other devices list",
        "remove button beside a device",
        "notifications are off for this phone",
        "i lost my phone stop notifications on it",
        "my browser blocked notifications how do i unblock",
        "padlock beside the address",
        "stop one kind of notification everywhere",
        "silence the alerts on my laptop",
      ],
      steps: [
        "Open Account menu (top right) → Account Settings and press the Notifications tab.",
        "To stop every notification on the phone or computer you are holding, turn the This phone switch off (on a computer it says This device). It says Notifications are off for this phone, and only that one device changes.",
        "To stop one kind everywhere, turn its switch off: Posts ready for my OK, Expenses that need a category, My weekly report (Monday 6:00 am), New Google reviews or Anything else that waits for me.",
        "Your other devices lists every other phone and browser where you turned notifications on, with the day it was added. Press Remove beside one to stop notifications on it, for example an old phone.",
        "If the page says your browser blocked notifications, the block is in the browser: click the padlock beside the address, allow notifications for the site, then reload the page.",
      ],
    },
    {
      heading: "Which is which: notifications to you, quiet hours for customers, and emails",
      asks: [
        "notifications or quiet hours",
        "stop texts to customers at night",
        "are notifications the same as emails",
        "where do i set do not disturb",
        "do notification switches turn off the emails too",
        "where are all the emails the platform sends listed",
        "switch off an invoice or reminder email",
        "too many emails from you",
        "get fewer emails from the platform",
        "turn off the emails you send me about my business",
        "stop the alert emails about bookings and payments",
        "which emails do you send me",
        "stop getting emails from you",
        "i get too many emails about my business",
        "stop the emails i get when a booking comes in or an invoice is paid",
      ],
      steps: [
        "Notifications are what reaches you, on your own phone or computer: Account menu (top right) → Account Settings, the Notifications tab. Each person chooses their own.",
        "Quiet hours are for your customers: the hours when texts to them must not go out. Set them in Account menu (top right) → All settings → Phone & texting, under Quiet hours.",
        "Emails the platform sends (invoices, reminders, booking and job emails) are not notifications and are not changed by either setting. Each is switched on the page of the product that sends it, and Automations & Integrations → Workflows → Automations lists them all.",
        "Emails to you about your own business (Someone requests a booking, A quote is accepted, An invoice is paid, A customer opens a support ticket, A new Google review arrives and the rest) are set on OLIVER's Notifications page, which has no menu row: press Search in the header, type Notifications and open it. On its Alert me on my phone card, untick Email to stop those emails (Push and Text message sit beside it), or untick the lines under Tell me when… that you do not need. It saves at once and says Saved.",
        "Marketing alert emails (when your numbers move sharply) go to the addresses on the Alerts page: Remove takes yours off (CRM & Marketing → Insights → Overview, a report, then Alerts: when something moves sharply under More reports).",
      ],
    },
  ],
};
