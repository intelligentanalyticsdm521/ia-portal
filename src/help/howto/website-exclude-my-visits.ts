import type { HelpTopic } from "./types";

// 20 Nov 2026, D-INSIGHTS-INTERNAL-TRAFFIC. Brandon: "can't we eliminate internal traffic? I really doubt
// that Intelligent Analytics got 930 visits the last 90 days. I'd assume a lot of that is you and me."
// Words read from src/arion/sites/ExcludeMyVisitsCard.tsx (Settings > ARION > Publishing > Your own visits).
export const TOPIC: HelpTopic = {
  id: "website-exclude-my-visits",
  group: "arion",
  title: "Leave your own visits out of your website's numbers",
  short: "Exclude my visits",
  answer:
    "Your own visits count as visits on your website, so the numbers look better than they are. The button Exclude this browser from my stats, in {path}, on the Your own visits card, leaves the browser you press it in out of the count from then on. It does not change visits already counted. Visits from automated checks, your preview and your staging address are never counted.",
  learn: "To learn how to leave your own visits out of your numbers:",
  path: ["Settings (the gear)", "ARION", "Publishing"],
  open: { label: "Open Publishing", route: "/app/services/arion_publishing" },
  tour: ["settings.arion_publishing"],
  selfGuided: ["settings.arion_publishing"],
  asks: [
    "exclude my own visits from my website stats",
    "my visit numbers include me",
    "stop counting my own visits",
    "internal traffic in my analytics",
    "why does my website have so many visits",
    "leave my team out of my website stats",
  ],
  minutes: 3,
  updated: "2026-11-20",
  sections: [
    {
      heading: "What it does",
      asks: [
        "what does exclude this browser do",
        "what is direct traffic",
        "are my own visits counted",
        "does it change past visits",
        "does staging count as visits",
        "do automated checks count as visits",
      ],
      text: [
        "Every time you or your team open your own website, the visit is counted like a customer's. Press the button in each browser you use and that browser is left out from then on. Nothing is sent to Google Analytics for it.",
        "It does not change visits already counted. Your visit numbers include your own visits until the day you used the button, and the Insights tile says so.",
        "Visits from your preview, your staging address and automated checks (a browser driven by a program) are never counted, with no button needed.",
        "Direct means people who typed your address, used a bookmark, or came from somewhere that does not say where (an email app, a message, your own browsers). Search is the number that tells you how many new people found you.",
      ],
    },
    {
      heading: "Steps: leave this browser out",
      asks: [
        "where is exclude this browser from my stats",
        "how do i exclude my own visits",
        "how do i count this browser again",
        "i'm having problems excluding my visits",
        "exclude button does nothing",
        "exclude my phone from website stats",
        "your live website was published before this was added",
      ],
      steps: [
        "Open Settings (the gear) → ARION → Publishing. Check that the website named at the top is the one you mean.",
        "Find the Your own visits card, under Tracking & scripts.",
        "Press Exclude this browser from my stats. Your website opens in a new tab once. That is all: this browser is now left out, and you can close the tab.",
        "Do the same in each browser you use: your computer, your phone, and each person on your team (each one signs in to the Portal and presses it).",
        "To count a browser again, press Count this browser again on the same card.",
        "If the card says your live website was published before this was added, open Digital Presence → Website → Pages, publish once, then press the button.",
        "Troubleshooting: if you clear your browser's site data, or use a private window, the browser forgets and counts again. Press the button again.",
      ],
    },
  ],
};
