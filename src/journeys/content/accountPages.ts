// accountPages.ts - the tour stops for the pages under the account menu (top
// right) and the Settings hub, which no product menu lists, so buildPageSteps
// (it walks the menus) never made a step for them. Added 21 Oct 2026 when the
// Ask ARGUS help index listed them as pages without a tour; they ride on the
// Settings journey (settingsJourney.ts), so "Show me" and the Help page
// reach them the same way.
//
// Each id is "settings.<help index id>" (src/help/helpTerms.ts EXTRA_PAGES
// names the same id as its tourStep). Plain words, American spelling.
import type { JourneyStep } from "../types";
import { HOME_TEAM } from "../../config/featureFlags";
import { HOME_TEAM_STEPS } from "./homeTeamSteps";

const step = (id: string, label: string, route: string, title: string, body: string, sectionLabel = "Your account", doIt?: JourneyStep["doIt"]): JourneyStep => ({
  id: `settings.${id}`, label, sectionLabel, route, keywords: [label.toLowerCase()],
  explain: { title, body, placement: "center" },
  ...(doIt ? { doIt } : {}),
});

// Self Guided for "Team, roles and agency access" (31 Oct 2026): it fills the
// invite in with you and stops before Send invite, which emails a real person.
const INVITE_PRACTICE: JourneyStep["doIt"] = [
  { targetSelector: '[data-tour="team-invite"]', advance: "click", waitForMs: 6000, title: "Invite someone", body: "Press Invite teammate.", placement: "left" },
  { targetSelector: '[data-tour="team-invite-email"]', advance: "input", waitForMs: 4000, title: "Their email", body: "Type the email address they sign in with. Then press Next.", placement: "bottom" },
  { targetSelector: '[data-tour="team-invite-role"]', advance: "next", waitForMs: 4000, title: "Their role", body: "Admin: full access, can manage the team. User: day-to-day work, no settings or billing. Read only: can look, can't change anything. For an accountant, pick Read only.", placement: "bottom" },
  { targetSelector: '[data-tour="team-invite"]', advance: "next", waitForMs: 4000, title: "Send invite is your step", body: "Send invite emails them an invitation, so press it only for a real person. To stop here, press Close: nothing is sent.", placement: "left" },
  // 16 Nov 2026 (D-MISSING-REMOVE-TEAM-MEMBER): Remove is pointed at, never pressed.
  { targetSelector: '[data-tour="team-remove"]', advance: "next", waitForMs: 4000, title: "Remove someone", body: "Remove at the end of a person's row takes them off the business. It asks first (Yes, remove or Keep); they lose access right away and their work stays under their name. You can't remove yourself or the last admin. This practice changes nothing: press Next.", whenMissing: "Remove shows on every row but your own, once someone else is on the team.", placement: "left" },
];

// Data & Privacy and Account Settings (D-PBP-S6-NO-SELFGUIDED, 29 Nov 2026: the two pages had no Self Guided). Words
// read from src/pages/settings/TenantSettings.tsx (DataPrivacyTab) and src/pages/settings/PersonalSettings.tsx
// (ProfileTab, the tabs). Request data export files a real request and emails people, so the practice points at it
// and never presses it; Save changes on Account Settings is the person's own step.
const DATA_PRIVACY_PRACTICE: JourneyStep["doIt"] = [
  { targetSelector: '[data-tour="privacy-export"]', advance: "next", waitForMs: 6000, title: "Ask for a copy of your data", body: "Request data export files a request; a person prepares the export and emails you, with a reference number. It is not an instant download. This practice doesn't press it: press Next.", whenMissing: "An open request shows here instead, with its reference.", placement: "bottom" },
  { targetSelector: '[data-tour="privacy-retention"]', advance: "next", waitForMs: 4000, title: "How long it is kept", body: "Your data is kept while you have a plan and for 90 days after you cancel; then the personal details are deleted for good. Press Next.", placement: "top" },
  { targetSelector: '[data-tour="privacy-contact"]', advance: "next", waitForMs: 4000, title: "Who to ask", body: "For questions about your data, or to have it deleted sooner, write to the address shown here: the company that looks after your account. Press Finish.", placement: "top" },
];
const DATA_PRIVACY_STOPS: JourneyStep["onPage"] = [
  { title: "Data export", body: "Request data export: a person prepares a copy of your data and emails you.", targetSelector: '[data-tour="privacy-export"]', placement: "bottom" },
  { title: "Data retention policy", body: "Kept while you have a plan and 90 days after you cancel, and the address to write to about it.", targetSelector: '[data-tour="privacy-retention"]', placement: "top" },
];
const ACCOUNT_PRACTICE: JourneyStep["doIt"] = [
  { targetSelector: '[data-tour="account-first-name"]', advance: "next", waitForMs: 6000, title: "Your first name", body: "This is your own name, the one shown on anything you send or approve. Change it here if you want to, then press Next.", whenMissing: "Open the Profile tab.", placement: "bottom" },
  { targetSelector: '[data-tour="account-last-name"]', advance: "next", waitForMs: 4000, title: "Your last name", body: "Then press Next.", placement: "bottom" },
  { targetSelector: '[data-tour="account-save"]', advance: "next", waitForMs: 4000, title: "Save changes is your step", body: "Save changes keeps a new name; it stays grey until something changed. Your email is the address you sign in with and is changed on the Sign-in tab. Press Next.", placement: "top" },
  { targetSelector: '[data-tour="account-tab-notifications"]', advance: "next", waitForMs: 4000, title: "Notifications and Sign-in", body: "Notifications is what reaches your phone; Sign-in is how to change your password or the address you sign in with. Press Finish.", placement: "bottom" },
];
const ACCOUNT_STOPS: JourneyStep["onPage"] = [
  { title: "Your name", body: "First name and last name: the name shown on anything you send or approve. Save changes keeps it.", targetSelector: '[data-tour="account-first-name"]', placement: "bottom" },
  { title: "The tabs", body: "Profile, Notifications (what reaches your phone) and Sign-in (your password and the address you sign in with).", targetSelector: '[data-tour="account-tab-profile"]', placement: "bottom" },
];

// IDA Learning (Brandon, 16 Nov 2026, changed decision: one switch, on by default, opt out;
// help/howto/ida-learning.ts): the Self Guided shows the switch, See full details and the Terms link, and
// never changes the switch: turning it off is the business's own choice, so every practice step is Next.
const IDA_LEARNING_PRACTICE: JourneyStep["doIt"] = [
  { targetSelector: '[data-ida-learning-switch]', advance: "next", waitForMs: 6000, title: "The switch", body: "IDA Learning is on unless an owner or admin turns it off. Switching it saves at once, so change it only when you mean to. Press Next.", placement: "bottom" },
  { targetSelector: '[data-ida-learning-details]', advance: "next", waitForMs: 4000, title: "See full details", body: "IDA uses a combination of AI models and is learning all the time. Opting out means IDA never uses your business to learn, and only the established AI providers write your content. Press Next.", placement: "bottom" },
  { targetSelector: '[data-ida-learning-terms]', advance: "next", waitForMs: 4000, title: "The Terms", body: "Read the full terms opens the IDA Learning part of the Terms in a new tab. The line under the switch says who changed it last and when. Press Finish.", placement: "top" },
];

// Close account (D-MISSING-CLOSE-ACCOUNT, 16 Nov 2026): the Tour and Self Guided of the How To
// "Steps: close your account" (help/howto/choose-your-plans.ts). The practice points at each part and
// never types the name or presses Close account.
export const CLOSE_ACCOUNT_STEP: JourneyStep = {
  ...step(
    "settings_close_account",
    "Close account",
    "/app/settings/close-account",
    "Close account: close this business's account",
    "Account menu, Business settings, Close account. Ask for a copy of your data first, read what happens (every paid product stays on to the end of the period you paid for and is not billed again; your data is kept 90 days after that, then deleted for good, except records the law makes us keep), then type the business name and press Close account. Only an admin of the business can. Changed your mind? Before the data is deleted, email the address the page names.",
    "Your account",
    [
      { targetSelector: '[data-tour="close-account-export"]', advance: "next", waitForMs: 6000, title: "A copy of your data first", body: "Request data export files a request; a person prepares the export and emails you. This practice doesn't press it: press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="close-account-what-happens"]', advance: "next", waitForMs: 4000, title: "What happens", body: "Paid products stay on to the end of the period you paid for, then end. Your data is kept 90 days after that, then deleted. Read it, then press Next.", placement: "top" },
      { targetSelector: '[data-tour="close-account-name"]', advance: "next", waitForMs: 4000, title: "Type the business name", body: "Close account works only once the name typed here matches your business name. This practice types nothing: press Next.", whenMissing: "Only an admin of the business sees the name box.", placement: "top" },
      { targetSelector: '[data-tour="close-account-button"]', advance: "next", waitForMs: 4000, title: "Close account is your step", body: "Close account ends every paid product at the end of its period and emails you a confirmation. Press it only when you mean it. This practice stops here.", whenMissing: "Only an admin of the business sees Close account.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "A copy of your data first", body: "Request data export: a person prepares it and emails you.", targetSelector: '[data-tour="close-account-export"]', placement: "bottom" },
    { title: "What happens", body: "Paid products stay on to the end of the period you paid for. Your data is kept 90 days after that, then deleted for good, except records the law makes us keep.", targetSelector: '[data-tour="close-account-what-happens"]', placement: "top" },
    { title: "Close the account", body: "Type the business name, then press Close account. You get a confirmation email.", targetSelector: '[data-tour="close-account-confirm"]', placement: "top" },
  ],
};

// Business hours (N-IDA-BASIC-NO-BUSINESS-HOURS-HOWTO, 19 Nov 2026): the Tour and Self Guided of the How To
// "Set your business hours" (help/howto/business-hours.ts). Words read from src/pages/settings/TenantSettings.tsx
// (OrganizationTab: Business hours, BusinessHoursEditor, Save business profile). The practice lets the person
// change a day and tick Closed, and stops before Save business profile: saving changes the hours every booking
// page and the customer portal show, so it is the person's own step.
export const BUSINESS_HOURS_STEP: JourneyStep = {
  ...step(
    "business_hours",
    "Business hours",
    "/app/settings/business-profile",
    "Business hours: when you're open, set once",
    "Account menu, Business settings, Business Profile, Business hours. Each day has an opening and a closing time, or Closed. Your booking pages, the customer portal, invoices and email signatures show these hours, and a booking page follows them unless you give it its own. Press Save business profile to keep them.",
    "Your account",
    [
      { targetSelector: '[data-tour="business-hours"]', advance: "next", waitForMs: 6000, title: "Your business hours", body: "One row per day, Monday to Sunday. With no hours saved yet, the box says so and shows Monday to Friday, 9 to 5, for you to adjust. Press Next.", placement: "top" },
      { targetSelector: '[data-tour="business-hours-day"]', advance: "next", waitForMs: 4000, title: "Opening and closing time", body: "Click Monday's first time and set when you open, then the second for when you close. Change any day the same way. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="business-hours-closed"]', advance: "next", waitForMs: 4000, title: "A day you don't work", body: "Tick Closed for that day: its times clear. Untick it to open the day again. Press Next.", placement: "left" },
      { targetSelector: '[data-tour="business-profile-save"]', advance: "next", waitForMs: 4000, title: "Save business profile is your step", body: "Save business profile keeps your changes, and every booking page that follows your hours changes with them. It stays grey until something changed. This practice doesn't press it: leave the page without saving and nothing changes.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Your business hours", body: "One row per day: an opening time, a closing time, or Closed. They are kept here once for every product.", targetSelector: '[data-tour="business-hours"]', placement: "top" },
    { title: "Opening and closing time", body: "Set when you open and when you close for each day.", targetSelector: '[data-tour="business-hours-day"]', placement: "bottom" },
    { title: "Closed", body: "Tick Closed for a day you don't work.", targetSelector: '[data-tour="business-hours-closed"]', placement: "left" },
    // D-PBP-S5-BIZPROFILE-DUP (29 Nov 2026): one home for the logo and the brand colors.
    { title: "Logo and brand colors", body: "Your logo and brand colors show here so you can see them, but they are changed in one place: Edit on Brand Identity. Invoices, quotes, portals, emails and your website all read them from there.", targetSelector: '[data-tour="business-profile-brand"]', placement: "top" },
    { title: "Save business profile", body: "Press it to keep your hours. Booking pages, the customer portal, invoices and email signatures then show them.", targetSelector: '[data-tour="business-profile-save"]', placement: "top" },
  ],
};

// Runs itself (approved 9 Nov 2026, MOCKUP_RUNS_ITSELF_NOTIFICATIONS_2026-11-09): the
// Notifications tab of Account Settings, the Tour and Self Guided of the How To
// "What reaches your phone" (help/howto/what-reaches-your-phone.ts). The address opens the
// tab directly (?tab=notifications). The practice changes nothing: turning a switch or
// sending a test is the person's own choice, so every practice step is Next.
export const NOTIFICATIONS_STEP: JourneyStep = {
  ...step(
    "settings_notifications",
    "Notifications",
    "/app/account?tab=notifications",
    "Notifications: what reaches your phone",
    "Your phone tells you the three things that need you: posts ready for your OK, expenses that need a category, and your weekly report on Monday at 6:00 am. Here you set up this phone, send a test, and choose what reaches you.",
    "Your account",
    [
      { targetSelector: '[data-tour="notify-this-phone"]', advance: "next", waitForMs: 6000, title: "This phone", body: "The switch turns notifications on for the phone (or computer) you are holding. Your browser asks for permission the first time. On an iPhone, add the Portal to your Home Screen first and open it from that icon.", placement: "bottom" },
      { targetSelector: '[data-tour="notify-test"]', advance: "next", waitForMs: 4000, title: "Send a test notification", body: "Once the switch is on, press Send a test notification. A notification called Test notification should appear on this phone in a few seconds. It goes only to your own devices.", placement: "bottom" },
      { targetSelector: '[data-tour="notify-topics"]', advance: "next", waitForMs: 4000, title: "Choose what reaches you", body: "Five switches, each saved the moment you press it. Posts, expenses and the weekly report start on; New Google reviews and Anything else start off. Nobody else in your business is affected. Emails to you are separate: the ones about bookings, quotes, payments and tickets are set on OLIVER's Notifications page (Search, then Notifications), on its Alert me on my phone card.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "This phone", body: "The switch turns notifications on for this phone. Your browser asks for permission the first time.", targetSelector: '[data-tour="notify-this-phone"]', placement: "bottom" },
    { title: "Send a test notification", body: "Proves the phone is set up: a notification called Test notification arrives on your own devices only.", targetSelector: '[data-tour="notify-test"]', placement: "bottom" },
    { title: "What reaches you", body: "Posts ready for my OK opens the post's job in Settings, IDA, on its Needs you. Expenses that need a category opens Ledger & Reporting, Inbox. My weekly report opens your Insights Overview. Each switch saves at once. Emails to you are set on OLIVER's Notifications page (Search, then Notifications).", targetSelector: '[data-tour="notify-topics"]', placement: "top" },
  ],
};

// IDA apps (SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10, built 11 Nov 2026): the Tour and Self Guided of
// the How To "Install IDA on your phone or computer" (help/howto/install-the-app.ts). The account menu's
// Install the app opens the browser's own install window (Chrome, Edge) or this How To (Safari,
// Firefox). The practice only points: installing is the person's own choice, so it is Next, never a press.
export const INSTALL_APP_STEP: JourneyStep = {
  ...step(
    "settings_install_app",
    "Install the app",
    "/app/overview",
    "Install the app: its own window and icon",
    "The Portal installs like an app, with its own icon: on your computer it opens in its own window from the taskbar or Dock; on your phone it opens full screen from the Home screen. It is the same Portal, with every change the day it ships. Chrome or Edge: account menu, Install the app, then Install. Safari on a Mac: File, then Add to Dock. iPhone: Share, then Add to Home Screen. Android: Add to home screen on Home's card, or the browser menu (three dots), then Install app. On a phone it is for the basics: what to work on, reports, quick quotes and Ask; Creative Studio and the workflow builders open on a tablet or computer.",
    "Your account",
    [
      { targetSelector: '[data-tour="account-menu"]', advance: "next", waitForMs: 6000, title: "Install the app is in the account menu", body: "Open the account menu at the top right. Under My account, Install the app opens your browser's own install window in Chrome or Edge. In Safari or Firefox it opens the How To with the steps for your browser. Installing is your choice: nothing installs until you press Install in your browser's window.", placement: "bottom" },
    ],
  ),
  onPage: [
    { title: "Install the app", body: "The account menu (top right) has Install the app under My account.", targetSelector: '[data-tour="account-menu"]', placement: "bottom" },
  ],
};

// Business groups, phase 1 (approved mockup MOCKUP_BUSINESS_GROUP_2026-11-11, built 11 Nov 2026,
// Gate B): the Tours and Self Guided of the How Tos "Run several businesses from one sign-in"
// (help/howto/business-group.ts) and "One bill for your business group" (help/howto/group-bill.ts).
// Words read 11 Nov 2026 from components/BusinessPicker.tsx, pages/businesses/AllBusinessesPage.tsx,
// pages/businesses/AddBusinessPage.tsx and components/billing/GroupBillCard.tsx. The practice never
// presses Add (it makes a real business) and never changes a plan (the bill's picker is a preview).
const GROUP_SECTION = "Your businesses";

export const BUSINESS_PICKER_STEP: JourneyStep = {
  ...step(
    "settings_business_picker",
    "Business picker",
    "/app/overview",
    "The business picker: each of your businesses, one sign-in",
    "When you own or run more than one company, the business picker at the top of every page switches between them: plans, money, customers, everything follows the business you pick. All businesses shows them side by side with one bill. ARION's site picker is different: it only changes which website of this business you are editing.",
    GROUP_SECTION,
    [
      { targetSelector: '[data-tour="business-picker"]', advance: "click", waitForMs: 6000, title: "Open the business picker", body: "Press the business name at the top of the page.", placement: "bottom", whenMissing: "The business picker shows when you run two or more businesses, or can add one." },
      { targetSelector: '[data-tour="business-picker-menu"]', advance: "next", waitForMs: 4000, title: "Your businesses", body: "Each business you run, with its plan for each product. Press a business to work in it: the page reloads in that business, and a business from the other brand opens at its own address (Opens at, under its name). Add a business to your group is at the bottom.", placement: "left" },
      { targetSelector: '[data-tour="business-picker-all"]', advance: "click", waitForMs: 4000, title: "All businesses", body: "Press All businesses to see every business side by side.", placement: "left", whenMissing: "All businesses shows once two of your businesses are in one group." },
      { targetSelector: '[data-tour="all-businesses-tiles"]', route: "/app/businesses", advance: "next", waitForMs: 6000, title: "A tile per business", body: "Each business's key numbers this month, from the products it has. Open works in that business.", placement: "bottom" },
      { targetSelector: '[data-tour="all-businesses-usage"]', route: "/app/businesses", advance: "next", waitForMs: 4000, title: "One AI usage allowance", body: "Your businesses share one AI usage allowance: each business's included allowance added together. The bar shows how much each business used this month.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "The business picker", body: "Switches between the businesses you run. All businesses shows them side by side.", targetSelector: '[data-tour="business-picker"]', placement: "bottom", whenMissing: "The business picker shows when you run two or more businesses, or can add one." },
  ],
};

// Your businesses (approved 17 Nov 2026, MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17): the Tour and Self
// Guided of the How To "Switch between your businesses" (help/howto/switch-businesses.ts), for anyone
// with two or more businesses, agency and platform staff included (components/OwnBusinessPicker.tsx).
// Words read 17 Nov 2026 from OwnBusinessPicker.tsx and BusinessPicker.tsx. The practice opens the
// menu and stops: pressing a business reloads the page in it, which is the person's own choice.
export const SWITCH_BUSINESSES_STEP: JourneyStep = {
  ...step(
    "settings_switch_businesses",
    "Switch businesses",
    "/app/overview",
    "Switch between your businesses",
    "When you belong to two or more businesses, the business picker at the top of every page lists them under Your businesses. Each one opens at its own web address in the same tab, so it wears its own name, colors and logo (an IDA business opens at app.getida.ai). You stay signed in.",
    GROUP_SECTION,
    [
      { targetSelector: '[data-tour="business-picker"]', advance: "click", waitForMs: 6000, title: "Open the business picker", body: "Press Business: and the name at the top of the page.", placement: "bottom", whenMissing: "The business picker shows when you belong to two or more businesses." },
      { targetSelector: '[data-tour="business-picker-menu"]', advance: "next", waitForMs: 4000, title: "Your businesses", body: "Every business you belong to; the one you are in says Open now. The line under a name says what it is and its address (for example Platform · app.getida.ai). Press one when you want to work in it: the page reloads there. To stop here, press Escape.", placement: "left" },
    ],
  ),
  onPage: [
    { title: "Your businesses", body: "Switches between the businesses you belong to. A business from the other brand opens at its own address, and you stay signed in.", targetSelector: '[data-tour="business-picker"]', placement: "bottom", whenMissing: "The business picker shows when you belong to two or more businesses." },
  ],
};

// Several sign-ins in one browser (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, built 8 Dec 2026, Gate B): the
// Tour and Self Guided of the How To "Use several sign-ins in one browser" (help/howto/several-sign-ins.ts). Words
// read 8 Dec 2026 from components/AccountMenu.tsx. The practice opens the menu and points: Switch, Add another
// sign-in and the sign-outs are the person's own choice, so it never presses them.
export const SEVERAL_SIGNINS_STEP: JourneyStep = {
  ...step(
    "settings_several_signins",
    "Several sign-ins",
    "/app/overview",
    "Several sign-ins in one browser",
    "When you have more than one email, this browser keeps up to five sign-ins. The account menu says which one is in use (Signed in as), lists the others under Switch sign-in with the business each last opened, and has Add another sign-in. Sign out of this sign-in signs out only the one in use; Sign out of all removes every one. Several businesses under one email stay in the business picker.",
    "Your account",
    [
      { targetSelector: '[data-tour="account-menu"]', advance: "click", waitForMs: 6000, title: "Open the account menu", body: "Click your name at the top right.", placement: "bottom" },
      { targetSelector: '[data-tour="account-signins"]', advance: "next", waitForMs: 4000, title: "Switch sign-in", body: "Signed in as shows the email in use. Each other sign-in in this browser is listed with its business: press one to open the Portal as it. Add another sign-in opens Microsoft's sign-in and asks which account. Press Next.", placement: "left" },
      { targetSelector: '[data-tour="account-signout"]', advance: "next", waitForMs: 4000, title: "Sign out of one, or all", body: "Sign out of this sign-in signs out only the email in use; the others stay. Sign out of all removes every sign-in from this browser. This practice signs nobody out: press Next, and press Escape to close the menu.", placement: "left" },
    ],
  ),
  onPage: [
    { title: "Several sign-ins", body: "The account menu (top right) shows Signed in as, Switch sign-in, Add another sign-in, Sign out of this sign-in and Sign out of all.", targetSelector: '[data-tour="account-menu"]', placement: "bottom" },
  ],
};

export const ALL_BUSINESSES_STEP: JourneyStep = {
  ...step(
    "settings_all_businesses",
    "All businesses",
    "/app/businesses",
    "All businesses: your group at a glance",
    "A tile per business with this month's key numbers, an Open button to work in it, the AI usage your businesses share, IDA's suggestion when the same people are customers of two of your businesses, and Money across your businesses (OLIVER and STELLA, read only, per business plus a total). Each business keeps its own customers, money, books and websites; this page only puts them side by side.",
    GROUP_SECTION,
    // Business groups phase 2 (11 Nov 2026): the Tour and Self Guided of All businesses. Show me
    // only opens a list to look at; nothing is copied until Copy is pressed there.
    [
      { targetSelector: '[data-tour="all-businesses-tiles"]', advance: "next", waitForMs: 6000, title: "A tile per business", body: "Each business's key numbers this month. Also <business> customers: how many of this month's new contacts were already customers of your other business.", placement: "bottom" },
      { targetSelector: '[data-tour="all-businesses-ida"]', advance: "next", waitForMs: 4000, title: "IDA's suggestion", body: "When people your other business already knows become customers here, IDA offers a list of the others who might be a fit. Show me opens that list in SPARK to look at; Not now hides it for this month.", placement: "top", whenMissing: "IDA's suggestion shows when this month's new contacts of one business were already customers of another, and there are more people to list." },
      { targetSelector: '[data-tour="all-businesses-money"]', advance: "next", waitForMs: 4000, title: "Money across your businesses", body: "OLIVER's revenue and open invoices, and STELLA's profit and loss this month, per business and added up. Read only: each business keeps its own books. Open a business to change anything.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "A tile per business", body: "Up to three numbers from the products each business has: revenue and open invoices from OLIVER, new contacts from SPARK, website leads from ARION, and how many new contacts were already customers of your other business.", targetSelector: '[data-tour="all-businesses-tiles"]', placement: "bottom" },
    { title: "One AI usage allowance for the group", body: "The allowance is each business's included allowance added together, and every business draws from it. The bar and the sentence show each business's share this month.", targetSelector: '[data-tour="all-businesses-usage"]', placement: "top" },
    { title: "IDA's suggestion", body: "A list idea when the same people are customers of two of your businesses. Show me opens it in SPARK > Lists; nothing is copied until you press Copy there.", targetSelector: '[data-tour="all-businesses-ida"]', placement: "top", whenMissing: "IDA's suggestion shows when this month's new contacts of one business were already customers of another." },
    { title: "Money across your businesses", body: "OLIVER and STELLA per business plus a total, read only. Each business keeps its own books, invoices and payment account.", targetSelector: '[data-tour="all-businesses-money"]', placement: "top" },
  ],
};

// Business groups phase 2 (mockup tab 3 "SPARK: overlap and lists", built 11 Nov 2026, Gate B): the
// Tours and Self Guided of the How To "Customers of more than one of your businesses"
// (help/howto/group-contacts.ts). Words read 11 Nov 2026 from components/spark/CrossBusinessListModal.tsx,
// pages/spark/SparkListsPage.tsx and components/businesses/GroupContactOverlap.tsx. The practice
// never presses Copy: it copies real people into this business.
export const GROUP_SPARK_LIST_STEP: JourneyStep = {
  ...step(
    "settings_group_spark_list",
    "A list from your other business",
    "/app/services/spark_lists",
    "A list from your other business",
    "In SPARK > Lists, From another business makes a list of people your other business knows who are not contacts here yet, for example everyone tagged Sleep consult. Copying them is a deliberate step: consent never copies (everyone starts with marketing emails off, and people who unsubscribed are not copied), and each copy is logged with who did it and when, in both businesses.",
    GROUP_SECTION,
    [
      { targetSelector: '[data-tour="lists-from-another-business"]', advance: "click", waitForMs: 6000, title: "From another business", body: "Press From another business.", placement: "bottom", whenMissing: "From another business shows when this business has SPARK and is in a group with another of your businesses that has SPARK." },
      { targetSelector: '[data-tour="cross-business-from"]', advance: "next", waitForMs: 6000, title: "Which business", body: "The business the people come from: only businesses in your group that you own or run.", placement: "bottom" },
      { targetSelector: '[data-tour="cross-business-tag"]', advance: "next", waitForMs: 4000, title: "Which tag", body: "Narrow it to the people with one of that business's tags, or leave Any tag for everyone.", placement: "bottom" },
      { targetSelector: '[data-tour="cross-business-rule"]', advance: "next", waitForMs: 4000, title: "Who is on the list", body: "The list in words, and how many people it has. Someone who is already a contact here (same email or phone) is left out, and so is anyone who unsubscribed there: the line under it says how many.", placement: "bottom" },
      { targetSelector: '[data-tour="cross-business-note"]', advance: "next", waitForMs: 4000, title: "Read this first", body: "Copying people between two companies is a deliberate step. For healthcare practices it may need patient permission: check with your compliance contact. Consent never copies: they start with marketing emails off, and anyone who unsubscribed is not copied.", placement: "top" },
      { targetSelector: '[data-tour="cross-business-copy"]', advance: "next", waitForMs: 4000, title: "Copy is your step", body: "Copy puts these people into this business as new contacts, in a new list, and logs it in both businesses. Press it only when you mean it. To stop here, press Cancel: nothing is copied.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "From another business", body: "A list of people your other business knows who are not contacts here yet, and the logged copy.", targetSelector: '[data-tour="lists-from-another-business"]', placement: "bottom", whenMissing: "From another business shows when this business is in a group with another of your businesses that has SPARK." },
  ],
};

export const GROUP_CONTACT_OVERLAP_STEP: JourneyStep = {
  ...step(
    "settings_group_also_customer",
    "Also a customer of your other business",
    "/app/services/spark_contacts",
    "Also a customer of your other business",
    "When the same person (same email or phone) is a contact of two of your businesses, their window in SPARK shows Also a <business> customer, and a card Seen from <business> with the year they became a customer there. Only that fact shows: the other business's notes, money and consent stay in that business.",
    GROUP_SECTION,
  ),
  onPage: [
    { title: "Also a customer", body: "This person is also a customer of your other business. Only that fact shows here; that business's notes, money and consent stay there.", targetSelector: '[data-tour="contact-group-overlap"]', placement: "bottom", whenMissing: "Open a person who is also a customer of another of your businesses." },
  ],
};

export const ADD_BUSINESS_STEP: JourneyStep = {
  ...step(
    "settings_add_business",
    "Add a business",
    "/app/businesses/add",
    "Add a business to your group",
    "For a different company (its own LLC, its own books). It is made under your sign-in with the products and plans you pick, and joins your group: one bill, the lower plan of each product half price, one AI usage allowance. A new location or brand of the same company stays in that business: add a website or a location there instead.",
    GROUP_SECTION,
    [
      { targetSelector: '[data-tour="add-business-name"]', advance: "input", waitForMs: 6000, title: "The new company's name", body: "Type the name of the new company. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="add-business-products"]', advance: "next", waitForMs: 4000, title: "Its products and plans", body: "Pick a plan for each product the new business needs and leave the rest Off. Each business picks its own plans.", placement: "bottom" },
      { targetSelector: '[data-tour="add-business-discount"]', advance: "next", waitForMs: 4000, title: "What it costs in your group", body: "The green line says which plans are half price: in each product the business on the lower plan pays half.", placement: "top", whenMissing: "Pick a plan for at least one product and the line appears." },
      { targetSelector: '[data-tour="add-business-submit"]', advance: "next", waitForMs: 4000, title: "Add is your step", body: "Add makes the new business and adds it to your bill, so press it only for a real company. To stop here, leave the page: nothing is made.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Name and products", body: "The new company's name, and a plan for each product it needs.", targetSelector: '[data-tour="add-business-products"]', placement: "bottom" },
    { title: "The discount line", body: "Which of the new plans are the lower plans in your group, and so half price.", targetSelector: '[data-tour="add-business-discount"]', placement: "top", whenMissing: "Pick a plan for at least one product and the line appears." },
  ],
};

// Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11, approved 15 Nov 2026; pages/sites/AddWebsiteFlow.tsx).
// The Tour points at the steps; Self Guided walks steps 1 to 5 with you and STOPS before "Pay and build my
// website", which charges the card on file and buys the domain: the practice never pays and never buys.
export const ADD_WEBSITE_STEP: JourneyStep = {
  ...step(
    "sites_new",
    "Add a website",
    "/app/sites/new",
    "Add another website",
    "For a new location, another brand or service, or a different business. Answer who it is for, its brand, its domain and a few details (filled in from your first website), then check the price for your plan and pay: the new website is built for you with AI, in Website Studio. IDA Free has one website; Standard and up can add more.",
    "Digital Presence",
    [
      { targetSelector: '[data-tour="add-website-who"]', advance: "click", waitForMs: 6000, title: "Who is it for?", body: "Pick one: a new location of this business, another brand or service of it, or a different business.", placement: "bottom", whenMissing: "On IDA Free the card says another website is on paid plans: See plans shows them." },
      { targetSelector: '[data-tour="add-website-next"]', advance: "click", waitForMs: 4000, title: "Continue", body: "Press Continue. (Its own business, linked as a sister, opens Add a business first.)", placement: "top" },
      { targetSelector: '[data-tour="add-website-brand"]', advance: "click", waitForMs: 6000, title: "Its brand", body: "Use your current brand, keep the colors with a new name, or start a new brand. A new name goes in Business name.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-next"]', advance: "click", waitForMs: 4000, title: "Continue", body: "Press Continue.", placement: "top" },
      { targetSelector: '[data-tour="add-website-domain-kind"]', advance: "next", waitForMs: 6000, title: "Its domain", body: "I want a new domain searches for one we buy for you; I already own one checks a domain you have. For practice, pick I already own one. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-domain-input"]', advance: "input", waitForMs: 4000, title: "Type the domain", body: "Type a domain you own, like yourbusiness.com. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-domain-check"]', advance: "click", waitForMs: 4000, title: "Check it", body: "Press Check. In your account with us: we set it up, nothing to do. Elsewhere: the steps to point it to us show here.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-next"]', advance: "click", waitForMs: 4000, title: "Continue", body: "Press Continue.", placement: "top" },
      { targetSelector: '[data-tour="add-website-about"]', advance: "next", waitForMs: 6000, title: "About it", body: "Filled in from your first website: the industry, the address or service area, the services (each gets its own page) and who you serve. Change anything. Then press Next.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-next"]', advance: "click", waitForMs: 4000, title: "Continue to checkout", body: "Press Continue. Nothing is charged yet.", placement: "top" },
      { targetSelector: '[data-tour="add-website-checkout"]', advance: "next", waitForMs: 8000, title: "Review and checkout", body: "Another website: the price for your plan, or Included. The domain's first year. Today: what is charged now, prorated to your billing day, on the card on file.", placement: "bottom" },
      { targetSelector: '[data-tour="add-website-pay"]', advance: "next", waitForMs: 4000, title: "Pay and build is your step", body: "Pay and build my website charges the card on file and buys the domain, so press it only for a real website. This practice stops here: nothing is charged or bought.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Six steps", body: "Who is it for, Brand, Domain, About, Checkout, Done. The step you are on is orange.", targetSelector: '[data-tour="add-website-steps"]', placement: "bottom", whenMissing: "On IDA Free the steps are not shown: another website is on paid plans." },
    { title: "Who is it for?", body: "A new location, another brand or service, or a different business. A different business can be its own business, linked as a sister, or kept inside this one.", targetSelector: '[data-tour="add-website-who"]', placement: "bottom" },
  ],
};

export const GROUP_BILL_STEP: JourneyStep = {
  ...step(
    "settings_group_bill",
    "Your group's bill",
    "/app/settings/plan-pricing",
    "One bill for your group",
    "At the top of Plan & Pricing: every business's plan for each product and what it costs a month. For each product two or more of your businesses use, the highest plan is full price and every other business pays half. A product only one business uses is full price.",
    GROUP_SECTION,
    [
      { targetSelector: '[data-tour="group-bill"]', advance: "next", waitForMs: 6000, title: "One bill for your group", body: "One block per business, read like the invoice: each plan and its price, then the business's subtotal, its group discount and its total.", placement: "bottom", whenMissing: "The group's bill shows when this business is in a group and you run every business in it." },
      { targetSelector: '[data-tour="group-bill-plan"]', advance: "input", waitForMs: 4000, title: "Try a different plan", body: "Use Change next to any plan. The bill shows what it would be, and the discount follows the lower plan.", placement: "bottom" },
      { targetSelector: '[data-tour="group-bill-preview"]', advance: "next", waitForMs: 4000, title: "Nothing has changed yet", body: "This is a preview. A plan changes in that business's own Plan & Pricing: Open goes there. Undo puts the bill back.", placement: "top", whenMissing: "Pick a different plan in the table first." },
      { targetSelector: '[data-tour="group-bill-savings"]', advance: "next", waitForMs: 4000, title: "Group discounts", body: "What the half-price plans take off your bill each month.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "One bill for your group", body: "Each business with its plans, its subtotal, its discount and its total.", targetSelector: '[data-tour="group-bill"]', placement: "bottom", whenMissing: "The group's bill shows when this business is in a group and you run every business in it." },
    { title: "The total", body: "Everything your businesses pay together each month.", targetSelector: '[data-tour="group-bill-total"]', placement: "left" },
  ],
};

// Plan & Pricing (Gate B for the 10 Nov 2026 catalogs, the caps and the add-ons bought in the app,
// 12 Nov 2026): the Tour and Self Guided of "Your plan" in the OLIVER, SPARK and ARION basics How Tos.
// The practice only points: Manage plan, Remove, Subscribe and Payment method & invoices change a
// real subscription or open a real payment page, so they are the person's own step, never Next.
export const PLAN_PRICING_STEP: JourneyStep = {
  ...step(
    "settings_plan_pricing",
    "Plan & Pricing",
    "/app/settings/plan-pricing",
    "Plan & Pricing: what you have and what it includes",
    "Your products and plans, your invoices from us, and changing or adding a plan. Each product has its plans, and each plan has its own limits: users, storage, contacts, emails and how many price book items. SPARK is Free, or how much you send plus the features you want. A page your plan does not include says which plan has it.",
    "Your account",
    [
      { targetSelector: '[data-plan-card]', advance: "next", waitForMs: 8000, title: "One card for each product", body: "Each card shows the plan you are on, what it costs a month, and one line under it: when it renews, that it ends, or that it is not bought yet. Add a product from its card; Remove asks first, and the product stays on until the date its line shows.", placement: "right" },
      { targetSelector: '[data-plan-card]', advance: "next", waitForMs: 4000, title: "Manage plan is where the limits are", body: "Manage plan opens that product's own plan page. At the top, Live usage shows how much of the month you have used (users, storage, contacts and so on) and resets on the 1st. Below it are the four plans side by side with what each includes. This practice does not press it: changing a plan is your own step.", placement: "right" },
      { targetSelector: '[data-addons]', advance: "next", waitForMs: 4000, title: "Add-ons are bought here", body: "Add-ons sit under the product cards: one card for OLIVER, ARION and SPARK, each add-on with its price a month and one button. Add and Change show the price before anything is charged. This practice does not press them.", placement: "top", whenMissing: "Add-ons show here once your business has OLIVER, ARION or SPARK." },
    ],
  ),
  onPage: [
    { title: "Your products", body: "One card for each product: the plan you are on, what it costs a month, and a line under it saying when it renews, that it ends, or that it is not bought yet. A business that already pays for a product keeps the price it pays today.", targetSelector: '[data-plan-card]', placement: "right", whenMissing: "The product cards show once the page has loaded your plan." },
    { title: "Manage plan", body: "Opens that product's own plan page: Live usage at the top (what you have used this month, reset on the 1st), then the four plans side by side. The limits that differ by plan are users, storage, contacts, emails, price book items and document designs. At a limit, the next upload, import or send says so, and what you already have stays.", targetSelector: '[data-plan-card]', placement: "right" },
    { title: "Payment method and invoices", body: "On each product's card, Payment method & invoices opens our payment page in a new tab: your card, and every invoice we have sent you. Only a business admin sees the button.", targetSelector: '[data-plan-card]', placement: "right" },
    { title: "The SPARK card", body: "SPARK shows Free, or your features and volume (for example Pro, 25k volume), what each part costs and the total a month, and this month's emails, contacts and texts. On Free it says where replies go and offers See paid plans. With no SPARK yet it offers Start SPARK Free (no card) and See plans.", targetSelector: '[data-plan-card="spark"]', placement: "right", whenMissing: "The SPARK card shows once the page has loaded your plan." },
    // HESTIA for Nonprofits (16 Nov 2026, sold on the pricing page and here). 19 Nov 2026 (approved FORGE Plan & Pricing
    // mockup): the FORGE card opens FORGE Plan & Pricing (Manage plan, or See FORGE plans); the plans live there.
    { title: "The FORGE card", body: "With HESTIA, the card says your HESTIA plan and when it renews, with Manage plan and Payment method & invoices. Without it, See FORGE plans. Both open FORGE Plan & Pricing: HESTIA for Nonprofits (Standard, Pro or Premium, with 5, 10 or 25 staff users; volunteers are free), IDA Visual Analytics & Custom Reports and FORGE Database, picked at the top.", targetSelector: '[data-plan-card="forge"]', placement: "right", whenMissing: "The FORGE card shows once the page has loaded your plan." },
    { title: "The ARGUS card", body: "The card says your ARGUS plan. A Pro or Business plan on any product already includes ARGUS at the same level, so the card then shows that level at $0 and says which plan includes it; every other account has ARGUS Free. See plans shows Free, Standard, Pro and Business, Monthly or Yearly (10% off yearly), each with Choose ARGUS and its plan; a paid plan can move to ARGUS Free at the end of its period.", targetSelector: '[data-plan-card="argus"]', placement: "right", whenMissing: "The ARGUS card shows once the page has loaded your plan." },
    { title: "Add-ons", body: "Extras for the products you have, one card each for OLIVER, ARION and SPARK: extra users, storage, Booking pages, the custom domain (one purchase covers your website and SPARK), mailboxes and senders, Digital Marketing, the IDA Shop, Newsletter Studio and texts. Each goes on your plan's monthly bill.", more: "Instead of a button, some say why, with your plan's name: Included in Business (you have it already), Not on Pro (a higher plan has it), On your plan (you added it) or Coming soon. The Client Experience add-on is retired: the customer portal look and your own domain are on Invoicing & Administration, Customers, Customer & Crew Portals, Edit portal.", targetSelector: '[data-addons]', placement: "top", whenMissing: "Add-ons show here once your business has OLIVER, ARION or SPARK." },
  ],
};

// Add-ons (item 3.8, walks/MOCKUP_ADDON_PURCHASE_2026-11-10, built 16 Nov 2026): Plan & Pricing > Add-ons,
// the Tour and Self Guided of the How To "Add or remove an add-on" (help/howto/buy-add-ons.ts). The practice
// opens Add (it only shows the price) and stops before the button that buys: that is the person's own step.
export const ADDONS_STEP: JourneyStep = {
  ...step(
    "settings_addons",
    "Add-ons",
    "/app/settings/plan-pricing#addons",
    "Add-ons: extras for the products you have",
    "Under your product cards on Plan & Pricing: one card for OLIVER, ARION and SPARK with every add-on, its price a month and one button. Add or Change shows what is charged today and each month before anything is charged. Remove shows what comes off your next bill, or the date it ends.",
    "Your account",
    [
      { targetSelector: '[data-addons-card]', advance: "next", waitForMs: 8000, title: "One card for each product", body: "Each add-on says what it gives you and its price a month. Some say why there is no button, with your plan's name in it: Included in Business (your plan has it already), Not on Pro (a higher plan has it), On your plan (you added it), Coming soon (not for sale yet), or Add the custom domain first (a mailbox needs your own domain).", placement: "top", whenMissing: "Add-ons show here once your business has OLIVER, ARION or SPARK." },
      { targetSelector: '[data-addon-action="add"]', advance: "click", waitForMs: 6000, title: "Press Add", body: "Press Add on any add-on. Nothing is charged: the next window only shows the price.", placement: "left", whenMissing: "Every add-on here is on your plan or not for sale yet, so there is nothing to add." },
      { targetSelector: '[data-addon-dialog]', advance: "next", waitForMs: 6000, title: "The price before anything is charged", body: "Today: what is charged now for the rest of this billing period, on the card on your plan. Then what it costs each month from your next bill. With no plan to add it to, you enter your card on the next page. For more than one, use the minus and plus.", placement: "left" },
      { targetSelector: '[data-addon-confirm]', advance: "next", waitForMs: 4000, title: "The button that buys is your step", body: "It charges the amount it shows, so this practice does not press it. If the price changed, or the window sat open 15 minutes, nothing is charged and the new price shows. Press Cancel to close.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Add-ons", body: "One card for OLIVER, ARION and SPARK: each add-on, what it gives you, its price a month and one button.", targetSelector: '[data-addons-card]', placement: "top", whenMissing: "Add-ons show here once your business has OLIVER, ARION or SPARK." },
    { title: "Your plan changed", body: "When a new plan includes an add-on you pay for, or no longer fits it, a note says so here with Remove. Nothing is removed for you.", targetSelector: '[data-addons-notices]', placement: "top", whenMissing: "No add-on needs a look after a plan change." },
  ],
};

// SPARK plan page (approved 12 Nov 2026, SCOPE_SPARK_PLANS_SIGNUP_2026-11-12): Plan & Pricing >
// SPARK > Manage plan, the same picker as the sign-up SPARK step. The Tour and Self Guided of the
// "Look at your plan" part of the CRM & Marketing basics How To. The practice only points: Save
// change, Upgrade and Move to Free change a real plan, so they are the person's own step, never Next.
export const SPARK_PLAN_STEP: JourneyStep = {
  ...step(
    "spark_usage",
    "SPARK plan",
    "/app/services/spark_usage",
    "Your SPARK plan: Free, or how much you send plus the features you want",
    "This month's usage at the top, then the same picker as sign-up: Free, the slider that sets your emails, contacts and texts and their price, and Standard, Pro or Business on top for features. The total shows your new price against what you pay now. Lead Generation is below it.",
    "Your account",
    [
      { targetSelector: '[data-spark-free]', advance: "next", waitForMs: 8000, title: "Free", body: "500 contacts and 1,000 emails a month, no card. No inbox and no texts: replies go to your own email. Your plan shows on this card when you are on Free.", placement: "bottom" },
      { targetSelector: '#spark-volume-range', advance: "next", waitForMs: 4000, title: "1. How much you send", body: "The slider sets your emails, contacts and texts a month, and the price beside it. Texts send on Pro and Business.", placement: "bottom" },
      { targetSelector: '[data-spark-tier="pro"]', advance: "next", waitForMs: 4000, title: "2. Which features", body: "Standard is included. Pro and Business are a flat monthly amount on top, for features only. Your plan is marked on the card you have.", placement: "top" },
      { targetSelector: '[data-spark-past-plan]', advance: "next", waitForMs: 4000, title: "Past your plan this month", body: "Under this month's usage: anything past what your plan includes, counted in blocks of 1,000 (postcards one by one), and what it adds to your next bill. Until billing for it starts, it says Not billed yet.", placement: "bottom", whenMissing: "This shows once your SPARK usage for the month has been read." },
      { targetSelector: '[data-spark-total]', advance: "next", waitForMs: 4000, title: "Your new price", body: "Adds the volume, the features and any Lead Generation card, and says what you pay now. Monthly or Yearly at the top switches every price.", placement: "top" },
      { targetSelector: '[data-spark-save]', advance: "next", waitForMs: 4000, title: "Save change is your step", body: "Save change (Upgrade on Free, Move to Free for Free) changes your real plan, so this practice does not press it. You see the exact amount before anything is charged.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Free", body: "500 contacts and 1,000 emails a month, no card, no inbox and no texts. Replies go to your own email address.", targetSelector: '[data-spark-free]', placement: "bottom" },
    { title: "Past your plan", body: "What you used past your plan this month: emails and contacts in blocks of 1,000, postcards one by one, and the total for your next bill, or Not billed yet while billing for it is coming soon.", targetSelector: '[data-spark-past-plan]', placement: "bottom", whenMissing: "This shows once your SPARK usage for the month has been read." },
    { title: "1. How much you send", body: "The slider: each stop sets your emails, contacts and texts a month and its price.", targetSelector: '#spark-volume-range', placement: "bottom" },
    { title: "2. Which features", body: "Standard is included; Pro and Business are a flat monthly amount on top, for features only.", targetSelector: '[data-spark-tier="standard"]', placement: "top" },
    { title: "The total", body: "Your new price, and what you pay now. A change is prorated on your next bill; moving to Free waits for the end of the period you paid for, and your contacts stay.", targetSelector: '[data-spark-total]', placement: "top" },
  ],
};

// Pick your plans (Gate B for the 16 Nov 2026 launch: the pricing page sells ARGUS, STELLA Free, SPARK volume and
// Leads, FORGE "Book a discovery call", yearly 10% off, no consulting card). Words read 16 Nov 2026 from
// src/pages/signup/SignupPage.tsx, src/lib/stellaPlans.ts and oliver-api lib/signupPricing.js (the ARGUS plan
// cards). The pricing page itself is public, so the Tour explains it from Plan & Pricing, where a business that
// already has products changes plans; the Self Guided is Plan & Pricing's own practice (it never presses a button).
const PLANS_ROUTE = "/app/settings/plan-pricing";
const PLANS_SECTION = "Your account";
// `more`: the rest, for the How To only; the Tour's card shows `body` (PBP-40, 28 Nov 2026).
const planStep = (id: string, label: string, title: string, body: string, keywords: string[], more?: string): JourneyStep => ({
  id: `settings.${id}`, label, sectionLabel: PLANS_SECTION, route: PLANS_ROUTE, keywords,
  explain: { title, body, ...(more ? { more } : {}), placement: "center" },
});
export const PICK_PLANS_STEPS: JourneyStep[] = [
  planStep("plans_where", "Where you pick a plan", "Pick your plans: two places",
    "A product you do not have yet is bought on the pricing page. The Start and plan buttons on getida.ai open it with your choice already filled in. A product you already have is changed here, in Plan & Pricing. Either way you see the plan, what it includes and the full price before anything is charged.",
    ["pricing page", "sign up", "choose a plan", "pick a plan", "buy a product", "which plan"]),
  // 8 Dec 2026: the pricing page opens on the job picker (src/pages/signup/JobPicker.tsx); the id stays for the Tour.
  planStep("plans_cards", "Start from the job", "Start from the job",
    "The pricing page asks What do you want to get done first? Press a job (Get a website, Find and keep customers, Quote, schedule and get paid, Keep the books, Automate the routine, Run my nonprofit) and its product opens with the price, what you get to start and Plans and prices, every plan with what it includes and the add-ons. Run my nonprofit sells HESTIA for Nonprofits: See HESTIA plans opens Standard, Pro and Premium, each with its staff users (5, 10 or 25; volunteers are free). FORGE's other lines, Custom Data Solutions and IDA Visual Analytics, say Book a discovery call, because they are built with you. Consulting is not on the pricing page.",
    ["forge discovery call", "book a discovery call", "custom software", "products on the pricing page", "hestia plans", "buy hestia"]),
  planStep("plans_cycle_free", "Monthly, Annual and Free", "Monthly or Annual, and the Free plans",
    "Monthly or Annual: Annual takes 10% off and shows the yearly total on each plan. Free plans need no card: ARION Free, SPARK Free, STELLA Free and ARGUS Free. You can move to a paid plan any time.",
    ["annual discount", "yearly price", "10% off", "free plans", "no card"]),
  planStep("plans_arion_spark", "ARION and SPARK plans", "ARION and SPARK: what you pick",
    "ARION shows Free (Start free opens Start your free website) and the paid plans side by side, with the SEO levels Essentials, Growth and Authority under them. SPARK is Free, or two choices: how much you send (the slider sets contacts, emails and texts) and the features you want (Pro or Business). An optional SPARK Leads card (Essentials, Growth or Authority) adds lead search. The total updates as you move.",
    ["arion seo level", "spark volume", "spark leads", "spark features", "start free"]),
  planStep("plans_stella_argus", "STELLA and ARGUS plans", "STELLA and ARGUS: Free first",
    "STELLA starts on STELLA Free: real books, and bank data by importing statements. Automatic bank sync and the paid plans are extra. ARGUS Free comes with every account: workflow templates, Automations, Needs you, a health watch over your business and the accounts your products connect. ARGUS Standard switches on 3 workflows and lets you build your own, Pro switches on 10, and Business 50 with webhook connections. ARGUS Pro and Business are also included with any Pro or Business plan on any product. Outside apps are coming soon.",
    ["argus plans", "argus free", "argus standard", "workflow limit", "how many workflows", "stella free"]),
  // STELLA Payroll plans (approved 7 Dec 2026, MOCKUP_STELLA_PAYROLL_PLANS part 1): the add-on row on the STELLA card.
  // Self Guided opens Compare plans, looks at the cards and the deposits link, and leaves with Close: tapping a plan is the
  // person's own step (it opens the confirm window; Add and set up payroll adds the add-on).
  {
    ...planStep("plans_stella_payroll", "STELLA Payroll plans", "STELLA Payroll: three plans on the STELLA card",
      "On the STELLA card, under Add-ons, STELLA Payroll shows its starting price and one line for each plan: Essentials, Growth and Authority, each a monthly price plus a price for each person paid. Compare plans opens the three cards, priced for the people on your People list; tap one to see the confirm window before anything is added. Nothing is charged while you set up.",
      ["payroll plans", "compare plans", "stella payroll price", "essentials growth authority", "change payroll plan", "penalty promise"],
      "Each card says only what that plan adds: Essentials runs full payroll; Growth adds the IDA Payroll Checker, next-day deposits and priority support; Authority adds same-day deposits, forecasts, the quarterly payroll review and the IDA-guided switch. How deposits and the penalty promise work opens two panes. A business that has STELLA Payroll sees its plan on the row with Change plan: moving up starts right away, moving down starts next month. STELLA Free shows Not on Free and See paid plans."),
    onPage: [
      { title: "STELLA Payroll on the STELLA card", body: "The row under Add-ons: its starting price, one line for each plan, and Compare plans. With STELLA Payroll added it shows your plan, Open Run payroll and Change plan.", targetSelector: '[data-stella-payroll-addon]', placement: "top", whenMissing: "The STELLA Payroll row shows on the STELLA card once the page has loaded your plan. Press Next." },
      { title: "Deposit speed and the promise", body: "On the same row: when each plan pays your team, what faster deposits need, and the Penalty promise with your cap. No need to open Change plan to read them.", targetSelector: '[data-stella-payroll-deposits-promise]', placement: "top", whenMissing: "This shows once the plans have loaded. Press Next." },
    ],
    doIt: [
      { targetSelector: '[data-tour="payroll-compare-plans"], [data-tour="payroll-change-plan"]', advance: "click", waitForMs: 8000, title: "Open the plans", body: "On the STELLA card, under Add-ons, press Compare plans (Change plan when you already have STELLA Payroll). Nothing is added by looking.", placement: "top", whenMissing: "Compare plans shows on the STELLA card once your business has a paid STELLA plan and STELLA Payroll is for sale. Press Next." },
      { targetSelector: '[data-tour="payroll-plan-cards"]', advance: "next", waitForMs: 6000, title: "Three plans", body: "Each card: the plan's price, what it comes to for your people, and what it adds. On a phone one plan shows at a time; the buttons above switch. Tapping a card picks it, which is your own step: it opens the confirm window. Press Next.", placement: "bottom", whenMissing: "The plan cards show once the window has loaded. Press Next." },
      { targetSelector: '[data-tour="payroll-plans-deposits-link"]', advance: "next", waitForMs: 4000, title: "Deposits and the penalty promise", body: "This link opens two panes: when your team is paid on each plan, and the penalty promise. Press Next, then Close to leave without picking a plan.", placement: "top", whenMissing: "Press Next, then Close." },
    ],
  },
  // After you pay (16 Nov 2026, PLAN_IDA_WORK 9.1, MOCKUP_SELF_SERVE_FIXES_2026-11-10): the page after payment waits for
  // the real product (src/pages/signup/OnboardingFlow.tsx WaitingForPayment) and a cart with ARION gets every product's steps.
  planStep("plans_after_payment", "After you pay", "After you pay: the steps for what you bought",
    "Right after paying, the page says Your payment went through. We are setting up your account. It moves on by itself as soon as your account is ready, usually in under a minute, and Check again asks at once.",
    ["after payment", "after I pay", "setting up your account", "check again", "payment went through", "arion and spark together", "build your website after payment"],
    "After a Free plan it says We are setting up your account. Then the steps follow everything you bought. ARION alone: create your sign-in, then build your website. ARION with another product: 1 Create your sign-in, 2 Your company (Tell us about your business, once for every product), 3 Build your website (ARION), 4 Open my portal. Any other product: Tell us about your business, then create your sign-in."),
];

/** Home's first stop while HOME_TEAM is on: the five tabs replace the old one-page Home (homeTeamSteps.ts has each tab). */
const HOME_TEAM_OVERVIEW_BODY =
  "Where every day starts. Five tabs across the top: Overview (what needs your OK, your team's briefing and today), Work (what IDA made and will make), Plan (your Strategic Business Plan), Calendar and Files. Until your business is set up, Finish setup sits near the top. The left rail opens each product; the account menu at the top right holds your settings.";

export const ACCOUNT_STEPS: JourneyStep[] = [
  step("portal_overview", "Home", "/app/overview", "Home: where every day starts", HOME_TEAM ? HOME_TEAM_OVERVIEW_BODY : "Every product you have, and what needs you today. Until your business is set up, Finish setup sits near the top: it walks you through your profile and each product, saves as you go, and goes away when you finish. The left rail opens each product; the account menu at the top right holds your settings. The name and logo follow the web address you opened the Portal from; your account and data are the same on either.", "Home"),
  // The new Home's five tabs (Overview, Work, Plan, Calendar, Files), only while HOME_TEAM is on, so no Tour teaches a
  // screen the owner does not have (homeTeamSteps.ts).
  ...(HOME_TEAM ? HOME_TEAM_STEPS : []),
  step("settings_hub", "All settings", "/app/settings", "All settings: one page for your business's setup", "Every business setting in one place: your business, brand, plan, AI and agent usage, team, connected accounts, Social Channels, sender domain, phone and texting, Data & Privacy and Close account. Open any tile to change it."),
  step("settings_your_business", "Your business", "/app/settings/your-business", "Your business: what every agent reads", "What a new hire would ask: what you do, what you sell, where you work, your hours, how you talk and your time zone. Fill it in once; every agent and every draft reads it."),
  step("settings_responder", "The Responder", "/app/settings/responder", "The Responder: your receptionist", "Who it answers, what it drafts, and what it may send on its own when a message comes in."),
  step("settings_business_profile", "Business Profile", "/app/settings/business-profile", "Business Profile: name, address, phone, hours", "The details that show on your emails, invoices and pages. Change them here once. Your logo and brand colors show here too, with Edit on Brand Identity: Brand Identity is their one home."),
  BUSINESS_HOURS_STEP,
  step("settings_brand_identity", "Brand Identity", "/app/settings/brand-identity", "Brand Identity: your look everywhere", "Your logo, colors, fonts, voice and tagline. Designs, emails and images use them."),
  PLAN_PRICING_STEP,
  ADDONS_STEP,
  SPARK_PLAN_STEP,
  ...PICK_PLANS_STEPS,
  step("settings_usage_plan", "AI and agent usage", "/app/settings/usage-plan", "AI and agent usage: this month's meter", "How much of this month's AI and agent usage you have used, what each agent used, boosts and bigger plans, and which agents your plan includes (Included or Coming soon; you switch agents on or off on Settings > IDA > Agents). At 100% work waits; nothing is charged automatically."),
  step("settings_team_members", "Team Members", "/app/settings/team-members", "Team Members: invite your team", "Invite people to your business; each gets their own sign-in and a role (Admin, User or Read only). Remove at the end of a person's row takes them off the business: they lose access right away and their work stays. Your accountant can also get the Accountant role in Settings (the gear), OLIVER, Team Access.", "Your account", INVITE_PRACTICE),
  step("settings_integrations", "Connected Accounts", "/app/settings/integrations", "Connected Accounts: Google, Bing, Stripe", "Connect the accounts the platform reads from: Google, Bing, your payments, and your lead sources."),
  step("settings_sender_domain", "Email Sender Domain", "/app/settings/sender-domain", "Email Sender Domain: send as your business", "The records that prove your email domain is yours, and the check that they are right. Until it is verified, email can't go out from your own address."),
  step("settings_phone_texting", "Phone & texting", "/app/settings/phone-texting", "Phone & texting: your numbers", "Your business numbers, texts used this month, the texting registration, and who asked you to stop texting them."),
  step("settings_ida_learning", "IDA Learning", "/app/settings/ida-learning", "IDA Learning: on unless you turn it off", "IDA uses a specialized AI model which learns your business and industry standards. Opting out of IDA Learning means IDA cannot use your business to learn and grow. It learns from activity by ID (never names, emails or phone numbers) and from writing your team wrote or approved; never AI drafts nobody changed or pasted text. Only an owner or admin can change it; a consultant or agency can't.", "Your account", IDA_LEARNING_PRACTICE),
  { ...step("settings_data_privacy", "Data & Privacy", "/app/settings/data-privacy", "Data & Privacy", "Ask for a copy of your data, and how long we keep it.", "Your account", DATA_PRIVACY_PRACTICE), onPage: DATA_PRIVACY_STOPS },
  CLOSE_ACCOUNT_STEP,
  step("help", "Help", "/app/help", "Help: the How To guides", "Every walkthrough written out as numbered steps, the same steps the Tour shows, listed by the left rail's groups and their sections. To take a Tour or do it Self Guided, press Help (the ? at the top of every page)."),
  step("settings_tutorials", "Tutorials", "/app/settings/tutorials", "Tutorials: your switches for the built-in help", "Turn the welcome walk-through and builder tips on or off, show or hide Get started and the next step strip on Home for this business, run onboarding again, and see when you last took each walkthrough. These are yours: nobody else in your business is affected."),
  { ...step("settings_account", "Account Settings", "/app/account", "Account Settings", "Your name, the address you sign in with, what reaches your phone (the Notifications tab), and how to change your password.", "Your account", ACCOUNT_PRACTICE), onPage: ACCOUNT_STOPS },
  NOTIFICATIONS_STEP,
  INSTALL_APP_STEP,
  BUSINESS_PICKER_STEP,
  SWITCH_BUSINESSES_STEP,
  SEVERAL_SIGNINS_STEP,
  ALL_BUSINESSES_STEP,
  ADD_BUSINESS_STEP,
  GROUP_BILL_STEP,
  GROUP_SPARK_LIST_STEP,
  GROUP_CONTACT_OVERLAP_STEP,
  step("team_access", "Team access", "/app/team-access", "Team access: who sees which product", "Which products each person on your team can open."),
  ADD_WEBSITE_STEP,
  // A client's Consulting stops moved to the Consulting walkthrough (PBP-38 + PBP6-5, 28 Nov 2026):
  // journeys/consultingJourney.ts, from journeys/content/consultingClientPages.ts.
];
