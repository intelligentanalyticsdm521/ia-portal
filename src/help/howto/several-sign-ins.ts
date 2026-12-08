import type { HelpTopic } from "./types";

// Several sign-ins in one browser (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, Brandon 8 Dec 2026; Gate B).
// Words read 8 Dec 2026 from:
//   src/components/AccountMenu.tsx       Signed in as, Switch sign-in (each email, its business, Switch),
//                                        Add another sign-in, Sign out of this sign-in, Sign out of all
//   src/app/SignInLinkScreen.tsx         a link for another email: Continue as / Sign in as / Stay as, Welcome back
//   src/arion/build/SignInFirst.tsx      First, create your sign-in: the line about the other sign-in,
//                                        Create sign-in for, Already have one? Sign in instead
//   src/auth/signIns.ts + pca.ts         at most 5 sign-ins; the idle sign-out signs out only the one in use
// The Tour and Self Guided are the Settings walkthrough's Several sign-ins step
// (journeys/content/accountPages.ts SEVERAL_SIGNINS_STEP). The practice opens the menu and stops: switching,
// adding and signing out are the person's own choice.
export const TOPIC: HelpTopic = {
  id: "several-sign-ins",
  group: "start",
  title: "Use several sign-ins in one browser",
  short: "Several sign-ins",
  answer:
    "When you have more than one email (for example one per company), this browser can keep up to five sign-ins. {path} shows the one in use and lists the others under Switch sign-in; Add another sign-in adds one. Several businesses under ONE email stay in the business picker instead.",
  learn: "To learn how to switch, add and sign out:",
  path: ["Account menu (top right)", "Switch sign-in"],
  open: { label: "Open Home", route: "/app/overview" },
  tour: ["settings.settings_several_signins"],
  selfGuided: ["settings.settings_several_signins"],
  asks: [
    "switch sign-in",
    "switch accounts",
    "sign in with another email",
    "use two logins in one browser",
    "add another sign-in",
    "log in as my other company",
    "switch to my other email",
    "sign out of one account only",
    "sign out of all",
    "which email am i signed in as",
  ],
  minutes: 2,
  updated: "2026-12-08",
  sections: [
    {
      heading: "Switch to another sign-in",
      asks: [
        "how do i switch sign-in",
        "switch to my other login",
        "change which email i'm signed in as",
        "where is switch sign-in",
        "do i type my password again when i switch sign-in",
        "signed in as at the top of the account menu",
      ],
      steps: [
        "Click your name at the top right. The account menu starts with Signed in as and the email in use.",
        "Under Switch sign-in, each other sign-in this browser knows is listed with the business it last opened. Press the one you want.",
        "The Portal opens Home as that sign-in, and the business picker shows that sign-in's businesses. There is no password to type unless that sign-in has expired.",
      ],
    },
    {
      heading: "Add another sign-in",
      asks: ["add another sign-in", "add a second login", "sign in with a second email", "add my other email", "how many sign-ins can i keep"],
      steps: [
        "Account menu (top right), then Add another sign-in. Microsoft's sign-in opens and asks which account.",
        "Sign in with the other email. You come back signed in as it, and the first sign-in stays in the list.",
        "This browser keeps up to five sign-ins. When a sixth is added, the one unused the longest is removed from this browser (its login is not deleted: sign in again any time).",
      ],
    },
    {
      heading: "Sign out of one sign-in, or all of them",
      asks: ["sign out of this sign-in", "sign out of all", "sign out of one account only", "remove a sign-in from this browser", "what happens to my other sign-ins when i sign out"],
      steps: [
        "Account menu (top right). Sign out of this sign-in is near the bottom, in red: it signs out only the email in use. The others stay, and the one you used most recently opens next.",
        "Sign out of all, under it, removes every sign-in from this browser. Use it on a shared computer.",
        "After 90 minutes without using the Portal, only the sign-in in use is signed out; the others stay.",
      ],
    },
    {
      heading: "A link for another email",
      asks: ["you're signed in as", "continue as", "stay as", "this link is for another email", "welcome back this link is for the sign-in you are already using", "already has a sign-in sign in instead"],
      text: [
        "When a welcome link is for a different email than the one signed in, the Portal asks first and never switches by itself: it says This link is for Y. When Y already has a sign-in in this browser, Continue as Y switches to it with no password, and Stay as X carries on as you are. Otherwise Sign in as Y opens Microsoft's sign-in with the email filled in (Microsoft's page has Create one if it has no sign-in yet), and Continue as X carries on as you are. The setup page's Already have one? Sign in instead link, opened while someone else is signed in, asks first the same way.",
        "On First, create your sign-in, when this browser is signed in as someone else, a line says that sign-in stays as it is and the new one is added next to it. Already have one? Sign in instead opens Microsoft's sign-in with the email filled in.",
      ],
    },
  ],
};
