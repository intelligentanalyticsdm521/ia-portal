import type { HelpTopic } from "./types";

// Google Business Profile self-connect (16 Nov 2026, D-ASKIDA-GBP-SAYS-NOT-OPEN).
// Brandon: "GBP - Intelligent Analytics I'll connect it for them. IDA AI will not,
// IDA Basic can help them get connected".
// Words read 16 Nov 2026 from src/arion/pages/business/BusinessOverview.tsx (the two
// cards, Connect Google, Choose your business listing, Use this listing, Get started,
// Connect Google & Create, the verification panel), src/pages/settings/TenantSettings.tsx
// (the Google Business Profile card: Connect, Reconnect, Select Business, Disconnect),
// arion-api routes/oauth.js (the Google email must match; one listing is chosen for you)
// and lib/googleCallbackPage.js (the words when it does not connect).
export const TOPIC: HelpTopic = {
  id: "google-business-profile",
  group: "arion",
  title: "Connect your Google Business Profile",
  short: "Google Business Profile",
  answer:
    "Your Google Business Profile is your listing on Google Search and Maps. You connect it at {path}: press Connect Google and choose the Google account that manages your listing, or create a listing you own there. If an agency looks after your business, it connects it for you.",
  learn: "To learn how:",
  path: ["Digital Presence", "Business Profile", "Overview"],
  open: { label: "Open Business Profile", route: "/app/services/arion_business_overview" },
  tour: ["arion.arion_business_overview", "settings.settings_integrations"],
  selfGuided: ["arion.arion_business_overview"],
  asks: [
    "how do I connect my google business profile",
    "connect google business profile",
    "connect my google listing",
    "add my business to google maps",
    "create a google business profile",
    "verify my google business profile",
    "who connects my google business profile",
    "choose my google listing",
    "change which google listing my website shows",
  ],
  minutes: 4,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What it is",
      text: [
        "Your Google Business Profile is the listing people see when they search for you on Google or Maps: your hours, phone, photos, services and reviews. Connected, your reviews, calls, direction requests and views show on Business Profile, and your Google posts go out from Social Hub.",
        "It uses the same Google sign-in as Google Analytics and Search Console, so one Connect covers all three.",
        "If an agency looks after your business, it connects your Google Business Profile for you: Business Profile shows a card at the top with a button to ask them, and Ask IDA says the same. You can still connect it yourself.",
      ],
    },
    {
      heading: "Steps: connect the listing you have",
      steps: [
        "Open Digital Presence → Business Profile → Overview.",
        "Under I already have a Google Business Profile, press Connect Google.",
        "Google shows its list of accounts. Choose the Google account that is an owner or manager of your listing. It can be a different email than the one you sign in here with. If it is, a page says You signed in to Google as that email, which is different from your IDA email, and asks Connect this Google account's listings to your business? Press Confirm to go on, or Use a different Google account to choose again. Nothing is connected until you confirm, and your confirmation is recorded.",
        "Press Allow on Google's screen. You come back to Business Profile.",
        "If that Google account manages one listing, or one on your website's address, it is chosen for you and the page shows it. If it manages more, pick yours under Choose your business listing and press Use this listing. Show all listings on my Google account lists the rest.",
      ],
    },
    {
      heading: "Steps: create a listing you own",
      steps: [
        "Open Digital Presence → Business Profile → Overview.",
        "Under I need one created, press Get started.",
        "Fill in Business name, Business category and Business phone, then your address, or tick I serve customers at their locations and list the areas you serve.",
        "Press Connect Google & Create and sign in with your Google account. The listing is created under your account, so it stays yours.",
        "Google then asks to verify the business. Choose a phone call, text, email or postcard on the same page, enter the code when it arrives, and the listing goes live once Google finishes. Creating a listing comes with ARION Standard and up.",
      ],
    },
    {
      heading: "Change, reconnect or disconnect",
      steps: [
        "Open Account menu (top right) → Business settings → Connected Accounts. The Google Business Profile card says Connected or Not connected.",
        "Select Business chooses which listing this website shows. Reconnect signs in with Google again, to use a different Google account. Disconnect stops reading your listing.",
        "To remove the access completely, also remove the app under Third-party connections in your Google Account (myaccount.google.com/connections).",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "If you press Cancel on Google's screen, nothing is connected and the page says so, with Back to go where you were.",
        "A just-created listing shows no reviews or numbers until Google verifies it. Postcards can take up to two weeks.",
        "If Business Profile says it is waiting on Google, there is nothing for you to do: your listing shows as soon as Google lets it be read again.",
      ],
    },
    // 17 Nov 2026 (the bank written from the screens): words read from src/pages/settings/TenantSettings.tsx (the Google
    // Business Profile card: Select Business, Reconnect, Disconnect) and src/arion/pages/business/*.tsx.
    {
      heading: "Steps: disconnect your Google Business Profile",
      asks: ["how do I disconnect google business profile", "how do I unlink my google listing", "how do I remove google business from my account"],
      steps: [
        "Open Account menu (top right) → Business settings → Connected Accounts and find the Google Business Profile card.",
        "Press Disconnect. It asks Disconnect Google Business Profile? and says that to use it again you press Connect and sign in with Google. Press OK.",
        "The card says Not connected. Your reviews, numbers and Google posts stop showing in the Portal. Nothing is changed or deleted on Google: your listing stays live there.",
        "To remove the access on Google's side too, remove the app under Third-party connections in your Google Account (myaccount.google.com/connections).",
        "To connect it again, press Connect on the same card and sign in with the Google account that owns or manages the listing.",
      ],
    },
    {
      heading: "Steps: reconnect Google or pick a different listing",
      asks: ["how do I reconnect google business profile", "the wrong business shows on my google profile page", "how do I switch to a different google listing"],
      steps: [
        "Open Account menu (top right) → Business settings → Connected Accounts and find the Google Business Profile card.",
        "To show a different listing from the same Google account, press Select Business and pick the listing this website shows.",
        "When a page says Google Business Profile: Reconnect Needed, Google wants you to sign in again: press Reconnect on the card and sign in. Reconnect is also how you change to a different Google account.",
        "Digital Presence → Business Profile → Overview has the same choice: Choose your business listing lists the listings on your Google account, and Use this listing picks one.",
        "If a page says Google Business Profile: waiting on Google, there is nothing to do: your listing shows again when Google lets it be read.",
      ],
    },
  ],
};
