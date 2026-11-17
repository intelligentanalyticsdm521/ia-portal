import type { HelpTopic } from "./types";

// Gate B for 3.9, the plan limit screens (walks/MOCKUP_PLAN_LIMITS_2026-11-16.html, approved by
// Brandon 16 Nov 2026 with every Recommended answer). Words read 16 Nov 2026 from:
//   src/components/planLimit/PlanLimit.tsx   the near-limit banner (from 80%, red from 90%) and the red box
//   src/lib/planLimit.ts                     the way-up buttons and where they go (Plan & Pricing at the product)
//   src/pages/myBrand/SocialChannelsPage.tsx Connect past the plan answers on the page, no sign-in window
//   src/components/myBrand/SocialComposerModal.tsx  the post window keeps the post
//   src/pages/myBrand/AssetLibraryPage.tsx   the Upload window keeps the file
//   platform-api lib/socialOAuth/networkCap.js, LUMEN routes/myBrand/social.js, LUMEN lib/arionStorage.js
//                                            the sentences, word for word
// What each plan holds is getida.ai's; prices are the sign-up catalog's and are never written here.
// The Tour and Self Guided are Social Hub's and Media Studio's own stops (journeys/content/arionPages.ts).
export const TOPIC: HelpTopic = {
  id: "plan-limits",
  group: "start",
  title: "When you reach a plan limit",
  short: "Plan limits",
  answer:
    "Some plans hold a number of things: users in OLIVER, social networks, social posts a month and storage in ARION, contacts and emails a month in SPARK. When you get close, an orange note on the page says how many you use and what is left; when the plan is full, a red box right where you pressed the button says the plan's number and the way up, with its price. What you typed stays. The way up opens {path} at that product.",
  learn: "To learn what each message means and what to do:",
  path: ["Account menu (top right)", "Business settings", "Plan & Pricing"],
  open: { label: "Open Plan & Pricing", route: "/app/settings/plan-pricing" },
  tour: ["oliver.oliver_workers", "arion.my_brand_calendar", "arion.my_brand_assets", "spark.spark_contacts", "settings.settings_plan_pricing"],
  selfGuided: ["arion.my_brand_assets"],
  asks: [
    "my plan is full",
    "I reached my plan limit",
    "why can't I connect instagram",
    "why can't I connect another social network",
    "why can't I post",
    "my storage is full",
    "why can't I upload",
    "why can't I add a crew member",
    "how do I add an extra user",
    "why were some contacts not imported",
    "my contacts are full",
    "why did my campaign not send",
  ],
  minutes: 3,
  updated: "2026-11-17",
  sections: [
    {
      heading: "Two messages, the same on every limit",
      text: [
        "Near your limit: from 80% of your plan's number, an orange note shows at the top of the page you are on, after the add that got you there. It says how many you use of how many, shows a bar and how many are left, and has a button for the way up with its price. From 90%, and when full, the note turns red. Close it with the x.",
        "At the limit: when an add would go past your plan's number, it is not made. A red box shows right where you pressed the button, with the plan's number in plain words and the way up as a button with its price. The window you were in stays open with what you typed, so after you move up you can press the same button again.",
        "Every way-up button opens Account menu (top right) → Business settings → Plan & Pricing at that product. On a phone the note and the box are full width, the sentence on top and the buttons under it.",
      ],
    },
    {
      heading: "Social networks (ARION)",
      text: [
        "ARION Free connects 1 social network, Standard connects Facebook and Instagram, Pro adds the other networks, and Business connects several accounts per network.",
        "Connect on a network your plan has no room for answers on Social Channels at once, with no sign-in window: \"Your plan connects 1 social network. Disconnect one, or upgrade to connect more.\" The button moves you up a plan. Reconnecting a network you already have is always allowed.",
      ],
      steps: [
        "Go to Digital Presence → Creative Studio → Social Hub and press + New post.",
        "Next to a channel that says Not connected, press Connect. Social Channels opens.",
        "If your plan has room, Connect opens the network's sign-in. If not, the red box says your plan's number; press Move up to ARION Standard (or Pro) to see the plan and its price, or Dismiss.",
      ],
    },
    {
      heading: "Social posts a month (ARION Free)",
      text: [
        "ARION Free includes 10 social posts a month; Standard and up have no monthly number. From the 8th post an orange note on Social Hub counts them: \"This is post 8 of the 10 social posts a month your plan includes.\"",
        "A post counts in the month it goes out, so you can plan next month's 10 posts now. The 11th post of a month shows a red box in the post window: \"Your plan includes 10 social posts a month, and this month's are used. Move up to ARION Standard for more, or post again next month.\" Your post stays in the window as you wrote it.",
      ],
    },
    {
      heading: "Storage (ARION)",
      text: [
        "Every picture, video, AI clip and saved design in Media Studio counts toward your plan's storage: Free 1 GB, Standard 10 GB, Pro 50 GB, Business 200 GB.",
        "From 80% an orange note on Media Studio says \"You are using 8.2 GB of the 10 GB of storage your plan includes.\" When it is full, the Upload window (and Image Studio, an AI clip or a design export) shows the same red box: \"Your plan includes 10 GB of storage and it is full. Delete files you no longer need, or upgrade for more.\" The file you picked stays picked, and nothing you already have is removed.",
      ],
      steps: [
        "Go to Digital Presence → Creative Studio → Media Studio and press Upload.",
        "Pick a file and press Upload. If storage is full, the red box shows under the file.",
        "Delete files you no longer need, or press Move up to ARION Pro (or the next plan) and come back to press Upload again.",
      ],
    },
    {
      heading: "Users (OLIVER)",
      text: [
        "OLIVER Free and Standard include 1 user, Pro 5 and Business 10; on Standard and up you can add extra users on Plan & Pricing. This limit is switched on from 1 January 2027.",
        "Near the number an orange note on Team says \"You are using 4 of the 5 users your Pro plan includes. Add an extra user on Plan & Pricing, or upgrade for more.\" At the number, Add worker shows the red box in the drawer with Add an extra user and See OLIVER plans, and what you typed stays. Nobody already on the team is switched off. On Free the red box says \"Your Free plan allows 1 user. Upgrade to a paid plan to add more.\" with one button, See OLIVER plans, which names Standard and its price, then the price of each extra user.",
      ],
      steps: [
        "Go to Invoicing & Administration → Team → Workers and press + Add worker.",
        "Fill in the person and press Add worker. If your plan has no user left, the red box shows at the top of the drawer.",
        "Press Add an extra user (it opens Plan & Pricing at the OLIVER add-ons), then come back and press Add worker again.",
      ],
    },
    {
      heading: "Contacts and emails (SPARK)",
      text: [
        "SPARK Free includes 500 contacts and 1,000 emails a month. On a paid plan the volume you pick on the slider sets both, from 1,000 contacts and 5,000 emails up to 200,000 contacts and 500,000 emails.",
        "From 80% the orange note on Contacts and Campaigns says how many you have (\"You have 400 contacts of the 500 your SPARK plan includes.\"), how many are left (\"100 contacts left\"), and has the next plan or volume as a button with its price; close it with the x. Below 80% there is no note: 398 of 500 shows none. When contacts are full, Save contact shows the red box in the New contact drawer and the list stays. An import keeps the rows that fit and says so in the Import drawer, for example \"Imported 400 of 500. Kept 400, held 100.\" Held rows are not stored: after you move up, import the same file again and the ones already in are matched, not added twice. Someone already in your contacts is updated, never held, and website forms and the Lead Inbox are never held.",
        "A campaign send that goes past the month's emails waits whole, with the red box in the campaign window and the way up: a bigger volume, or send the rest next month.",
      ],
      steps: [
        "Go to CRM & Marketing → CRM → Contacts and press Import.",
        "Pick your file and press Import. The answer shows in the drawer: how many were kept and how many were held.",
        "If some were held, press the way-up button, choose a bigger volume on Plan & Pricing, then import the same file again.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): src/pages/settings/UsagePlanPage.tsx (This month,
    // Used this month, Plans, Boosts, Agents, How usage works) and pages/ida/IdaSettingsPage.tsx (Usage and limits).
    {
      heading: "Steps: see your AI and agent usage, and get more (a boost or a bigger usage plan)",
      asks: ["how much ai usage do I have left", "I ran out of ai usage", "buy more ai usage"],
      steps: [
        "Open Account menu (top right) → Business settings → AI and agent usage.",
        "This month shows how much of the month's usage is used, your usage Plan and the day it starts again. Used this month lists how much each agent and tool used since the 1st.",
        "Plans lists the usage plans (Standard, Extra and Max), with Your plan on the one you have. Move to and the plan's name opens the payment page for a bigger one. A bigger plan replaces the one you have.",
        "Boosts adds usage for this month only: press Buy and the boost's name. It also opens the payment page, where the price is shown before anything is charged.",
        "Agents shows each agent as Switched on, Included, On trial, Coming soon or Not switched on, with the button that switches one on for your business.",
        "How usage works: plans renew on the 1st of each month, and usage left over does not carry over.",
        "When the month's usage is used up, IDA stops and asks: work waits until the month starts again or you add a boost. Nothing is charged automatically. IDA Basic answers are free and never count.",
        "The same meter is on Settings (the gear) → IDA → Usage and limits, with Open AI and agent usage.",
      ],
    },
    {
      heading: "Which usage is which: AI usage, plan limits and email sending limits",
      asks: ["what usage do you mean", "where do I see my usage", "usage and limits"],
      steps: [
        "AI and agent usage is how much work IDA and your agents did this month: Account menu (top right) → Business settings → AI and agent usage.",
        "Plan limits are the numbers your product plan includes (contacts, emails, users, storage, social networks, workflows). Open Account menu (top right) → Business settings → Plan & Pricing and press Manage plan on a product's card: this month's usage is at the top.",
        "Email sending limits are how many marketing emails you may send a day and an hour, with your bounce and spam rates. They are on the Sending limits card at the top of Deliverability, which has no menu row: open Help (the ? at the top), open the How To called Email sending limits and a paused sender, and press Open Deliverability.",
        "Texts used this month are on Account menu (top right) → All settings → Phone & texting.",
      ],
    },
  ],
};
