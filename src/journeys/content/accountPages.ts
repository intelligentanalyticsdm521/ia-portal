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
];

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
      { targetSelector: '[data-tour="notify-topics"]', advance: "next", waitForMs: 4000, title: "Choose what reaches you", body: "Five switches, each saved the moment you press it. Posts, expenses and the weekly report start on; New Google reviews and Anything else start off. Nobody else in your business is affected.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "This phone", body: "The switch turns notifications on for this phone. Your browser asks for permission the first time.", targetSelector: '[data-tour="notify-this-phone"]', placement: "bottom" },
    { title: "Send a test notification", body: "Proves the phone is set up: a notification called Test notification arrives on your own devices only.", targetSelector: '[data-tour="notify-test"]', placement: "bottom" },
    { title: "What reaches you", body: "Posts ready for my OK opens Agents & Automations, Agents, on the post's Needs you. Expenses that need a category opens Ledger & Reporting, Inbox. My weekly report opens your Insights Overview. Each switch saves at once.", targetSelector: '[data-tour="notify-topics"]', placement: "top" },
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
      { targetSelector: '[data-oliver-addons]', advance: "next", waitForMs: 4000, title: "Add-ons are bought here", body: "OLIVER add-ons sit under the product cards. Each one shows its price a month, what is included, what extra use costs, and Subscribe (it opens Stripe's payment page) or Cancel at period end. This practice does not press them: subscribing charges your card.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Your products", body: "One card for each product: the plan you are on, what it costs a month, and a line under it saying when it renews, that it ends, or that it is not bought yet. A business that already pays for a product keeps the price it pays today.", targetSelector: '[data-plan-card]', placement: "right", whenMissing: "The product cards show once the page has loaded your plan." },
    { title: "Manage plan", body: "Opens that product's own plan page: Live usage at the top (what you have used this month, reset on the 1st), then the four plans side by side. The limits that differ by plan are users, storage, contacts, emails, price book items and document designs. At a limit, the next upload, import or send says so, and what you already have stays.", targetSelector: '[data-plan-card]', placement: "right" },
    { title: "Payment method and invoices", body: "On each product's card, Payment method & invoices opens our payment page in a new tab: your card, and every invoice we have sent you. Only a business admin sees the button.", targetSelector: '[data-plan-card]', placement: "right" },
    { title: "The SPARK card", body: "SPARK shows Free, or your features and volume (for example Pro, 25k volume), what each part costs and the total a month, and this month's emails, contacts and texts. On Free it says where replies go and offers See paid plans. With no SPARK yet it offers Start SPARK Free (no card) and See plans.", targetSelector: '[data-plan-card="spark"]', placement: "right", whenMissing: "The SPARK card shows once the page has loaded your plan." },
    { title: "Add-ons", body: "OLIVER add-ons (such as texting for your jobs) are bought here, each its own monthly subscription on top of your plan. The IDA Shop (shop and donations) comes with ARION Pro; on Free and Standard it is an add-on that is coming soon. The Client Experience add-on is retired: the customer portal look and your own domain are on Invoicing & Administration, Customers, Customer & Crew Portals, Edit portal.", targetSelector: '[data-oliver-addons]', placement: "top", whenMissing: "OLIVER add-ons show here once your business has OLIVER." },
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
      { targetSelector: '[data-spark-total]', advance: "next", waitForMs: 4000, title: "Your new price", body: "Adds the volume, the features and any Lead Generation card, and says what you pay now. Monthly or Yearly at the top switches every price.", placement: "top" },
      { targetSelector: '[data-spark-save]', advance: "next", waitForMs: 4000, title: "Save change is your step", body: "Save change (Upgrade on Free, Move to Free for Free) changes your real plan, so this practice does not press it. You see the exact amount before anything is charged.", placement: "top" },
    ],
  ),
  onPage: [
    { title: "Free", body: "500 contacts and 1,000 emails a month, no card, no inbox and no texts. Replies go to your own email address.", targetSelector: '[data-spark-free]', placement: "bottom" },
    { title: "1. How much you send", body: "The slider: each stop sets your emails, contacts and texts a month and its price.", targetSelector: '#spark-volume-range', placement: "bottom" },
    { title: "2. Which features", body: "Standard is included; Pro and Business are a flat monthly amount on top, for features only.", targetSelector: '[data-spark-tier="standard"]', placement: "top" },
    { title: "The total", body: "Your new price, and what you pay now. A change is prorated on your next bill; moving to Free waits for the end of the period you paid for, and your contacts stay.", targetSelector: '[data-spark-total]', placement: "top" },
  ],
};

export const ACCOUNT_STEPS: JourneyStep[] = [
  step("portal_overview", "Home", "/app/overview", "Home — where every day starts", "Every product you have, and what needs you today. Until your business is set up, Finish setup sits near the top: it walks you through your profile and each product, saves as you go, and goes away when you finish. The left rail opens each product; the account menu at the top right holds your settings. The name and logo follow the web address you opened the Portal from; your account and data are the same on either."),
  step("settings_hub", "All settings", "/app/settings", "All settings — one page for your business's setup", "Every business setting in one place: your business, brand, plan, AI and agent usage, team, connected accounts, sender domain, phone and texting. Open any tile to change it."),
  step("settings_your_business", "Your business", "/app/settings/your-business", "Your business — what every agent reads", "What a new hire would ask: what you do, what you sell, where you work, your hours, how you talk and your time zone. Fill it in once; every agent and every draft reads it."),
  step("settings_responder", "The Responder", "/app/settings/responder", "The Responder — your receptionist", "Who it answers, what it drafts, and what it may send on its own when a message comes in."),
  step("settings_business_profile", "Business Profile", "/app/settings/business-profile", "Business Profile — name, address, phone, logo", "The details that show on your emails, invoices and pages. Change them here once."),
  step("settings_brand_identity", "Brand Identity", "/app/settings/brand-identity", "Brand Identity — your look everywhere", "Your logo, colors, fonts, voice and tagline. Designs, emails and images use them."),
  PLAN_PRICING_STEP,
  SPARK_PLAN_STEP,
  step("settings_usage_plan", "AI and agent usage", "/app/settings/usage-plan", "AI and agent usage — this month's meter", "How much of this month's AI and agent usage you have used, what each agent used, boosts and bigger plans, and switching agents on. At 100% work waits; nothing is charged automatically."),
  step("settings_team_members", "Team Members", "/app/settings/team-members", "Team Members — invite your team", "Invite people to your business; each gets their own sign-in and a role (Admin, User or Read only). Your accountant can also get the Accountant role in Settings (the gear), OLIVER, Team Access.", "Your account", INVITE_PRACTICE),
  step("settings_integrations", "Connected Accounts", "/app/settings/integrations", "Connected Accounts — Google, Bing, Stripe", "Connect the accounts the platform reads from: Google, Bing, your payments, and your lead sources."),
  step("settings_sender_domain", "Email Sender Domain", "/app/settings/sender-domain", "Email Sender Domain — send as your business", "The records that prove your email domain is yours, and the check that they are right. Until it is verified, email can't go out from your own address."),
  step("settings_phone_texting", "Phone & texting", "/app/settings/phone-texting", "Phone & texting — your numbers", "Your business numbers, texts used this month, the texting registration, and who asked you to stop texting them."),
  step("settings_data_privacy", "Data & Privacy", "/app/settings/data-privacy", "Data & Privacy", "Ask for a copy of your data, and how long we keep it."),
  step("help", "Help", "/app/help", "Help: the How To guides", "Every walkthrough written out as numbered steps, the same steps the Tour shows, listed by the left rail's groups and their sections. To take a Tour or do it Self Guided, press Help (the ? at the top of every page)."),
  step("settings_tutorials", "Tutorials", "/app/settings/tutorials", "Tutorials: your switches for the built-in help", "Turn the welcome walk-through and builder tips on or off, run onboarding again, and see when you last took each walkthrough. These are yours: nobody else in your business is affected."),
  step("settings_account", "Account Settings", "/app/account", "Account Settings", "Your name, the address you sign in with, what reaches your phone (the Notifications tab), and how to change your password."),
  NOTIFICATIONS_STEP,
  INSTALL_APP_STEP,
  step("team_access", "Team access", "/app/team-access", "Team access — who sees which product", "Which products each person on your team can open."),
  step("sites_new", "Add a website", "/app/sites/new", "Add a website", "Adds another website to your account and shows its setup as it goes.", "Digital Presence"),
  step("consulting_client_projects", "Your projects", "/app/consulting/projects", "Your projects — the work we are doing for you", "Each project with its milestones and what is next.", "Consulting"),
  step("consulting_client_deliverables", "Your deliverables", "/app/consulting/deliverables", "Your deliverables", "Everything we delivered: logos, copy, designs and documents, to review and download.", "Consulting"),
  step("consulting_client_requests", "Your requests", "/app/consulting/requests", "Your requests", "Ask us for work and follow each request.", "Consulting"),
];
