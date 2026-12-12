// startJourney.ts - Getting started: find your way around (scope
// SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, fix 5: "a first-login find your way
// around tour (left rail by product, account menu, settings gear, Ask ARGUS
// bubble, Help)").
//
// No product menu lists these, so the steps are written here, not generated
// from SubNav. The rail, the header and the bubble are on every page, so those
// steps have no route. The product's menu is not on Home or Help (where the
// tour starts), so that one step opens CRM & Marketing's Dashboard first
// (D-TOUR-FIND-MENU-NOT-SHOWN, 31 Oct 2026); nothing it opens changes data.
// The Self Guided half clicks each one with you; nothing it opens changes data.
import type { Journey, JourneyStep } from "./types";
import { PLATFORM_BLUE } from "../config/productTheme";

const STEPS: JourneyStep[] = [
  {
    id: "platform.find_welcome",
    label: "Where everything lives",
    sectionLabel: "Find your way around",
    keywords: ["find my way around", "where do i start", "first login"],
    explain: {
      title: "Welcome: where everything lives",
      body: "This short tour shows the five things you will use every day: the left rail, each product's menu, the account menu, the Settings gear, Help and Ask IDA. About two minutes; Skip tour ends it any time.",
      placement: "center",
    },
  },
  {
    id: "platform.find_rail",
    label: "The left rail",
    sectionLabel: "Find your way around",
    keywords: ["left rail", "product rail"],
    explain: {
      title: "The left rail: one button per product",
      body: "Each button is a product, named for what it does: Digital Presence (your website, SEO, listings and Creative Studio), Invoicing & Administration, CRM & Marketing, Ledger & Reporting, Custom Software and Automations, then Consulting (your work with your agency, or your clients if you are one). Ask IDA and Home are at the top. A product you don't have shows a lock; you can still open it and look around.",
      targetSelector: '[data-tour="left-rail"]',
      placement: "right",
    },
    doIt: [
      {
        targetSelector: '[data-tour="left-rail"]',
        advance: "next",
        title: "The left rail",
        body: "One button per product. Click any product to open its menu now if you like, then press Next.",
        placement: "right",
      },
    ],
  },
  {
    id: "platform.find_menu",
    label: "The product's menu",
    route: "/app/services/spark_overview",
    sectionLabel: "Find your way around",
    keywords: ["product menu", "sub menu"],
    explain: {
      title: "Beside it: that product's menu",
      body: "Next to the rail is the open product's menu, here CRM & Marketing's; every product's menu works the same way. Dashboard sits at the top and Insights at the bottom; between them each group (like CRM, Outreach or Sales) holds its pages. Click a group's name to open or close it. Automations, Custom Software and Consulting have their own groups.",
      targetSelector: '[data-tour="sub-nav"]',
      placement: "right",
    },
  },
  {
    id: "platform.find_account",
    label: "The account menu",
    sectionLabel: "Find your way around",
    keywords: ["account menu", "my account", "business settings"],
    explain: {
      title: "The account menu: your name at the top right",
      body: "Your name at the top right opens the account menu: Account Settings and Tutorials, then Business settings (Your business, Business Profile, Brand Identity, Plan & Pricing, AI and agent usage, Team Members, Connected Accounts, Email Sender Domain), Data & Privacy and All settings. It starts with Signed in as and Switch sign-in (several sign-ins in one browser), and ends with Sign out of this sign-in and Sign out of all.",
      targetSelector: '[data-tour="account-menu"]',
      placement: "bottom",
    },
    doIt: [
      {
        targetSelector: '[data-tour="account-menu"]',
        advance: "click",
        title: "Open the account menu",
        body: "Click your name at the top right.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="account-menu-list"]',
        advance: "next",
        waitForMs: 2000,
        title: "Everything about you and your business",
        body: "Account Settings and Tutorials at the top, then Business settings, then All settings at the bottom. Press Next; the menu closes when you click away.",
        placement: "left",
      },
    ],
  },
  {
    id: "platform.find_gear",
    label: "The Settings gear",
    sectionLabel: "Find your way around",
    keywords: ["settings gear", "the gear"],
    explain: {
      title: "The gear: each product's setup",
      body: "The gear at the bottom of the rail opens Settings: one group for IDA and one per product (IDA, ARION, OLIVER, SPARK, STELLA, ARGUS) for the pages you set up once, like Senders, Business Setup, Bank and card accounts and Period Close.",
      targetSelector: '[data-tour="settings-gear"]',
      placement: "right",
    },
    doIt: [
      {
        targetSelector: '[data-tour="settings-gear"]',
        advance: "click",
        title: "Open Settings",
        body: "Click the gear at the bottom of the left rail.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="sub-nav"]',
        advance: "next",
        waitForMs: 2000,
        title: "The Settings menu",
        body: "One group per product. Open a group to see its setup pages. Press Next.",
        placement: "right",
      },
    ],
  },
  {
    id: "platform.find_help",
    label: "Help",
    sectionLabel: "Find your way around",
    keywords: ["help page", "the help button"],
    explain: {
      title: "Help: every walkthrough, by the menu",
      body: "Help (the ? at the top) opens a list of the left rail's groups, from Digital Presence to Settings. Open one for its full walkthrough or one of its sections, as a Tour (boxes that say what each thing is) or Self Guided (the same walk, pausing while you do it yourself). Read it opens the same steps written out. Every How To, to read, at the foot of the list, opens Help: every walkthrough and section, then each How To, such as When you reach a plan limit. Your switches for the built-in help are in the account menu, Tutorials.",
      targetSelector: '[data-tour="header-help"]',
      placement: "bottom",
    },
    doIt: [
      {
        targetSelector: '[data-tour="header-help"]',
        advance: "click",
        title: "Open Help",
        body: "Click Help (the ? at the top).",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="help-topics"]',
        advance: "next",
        waitForMs: 3000,
        title: "Every walkthrough, by the menu",
        body: "Open a group, then pick Tour, Self Guided or Read it, for the whole walkthrough or one section. Press Next.",
        placement: "top",
      },
    ],
  },
  {
    id: "platform.find_ask_argus",
    label: "Ask IDA",
    sectionLabel: "Find your way around",
    keywords: ["ask ida", "ask argus", "chat bubble", "ask a question"],
    explain: {
      title: "Ask IDA: the bubble at the bottom right",
      body: "Ask where something is or how it works, in your own words. IDA says what it is and where it lives, then offers its Tour, Self Guided and How To, and a button to open the page. That is IDA Basic: free, no AI usage. Each new question starts a chat you find again in Ask IDA, at the top of the left rail. On a phone, the editors you change by hand (Design Studio, the Workflow Builder, the proposal builder, FORGE's grid) say Open this on a tablet or computer, and Or ask IDA to change it opens this chat.",
      targetSelector: '[data-tour="ask-argus-bubble"]',
      placement: "left",
    },
    doIt: [
      {
        targetSelector: '[data-tour="ask-argus-bubble"]',
        advance: "click",
        title: "Open Ask IDA",
        body: "Click Ask IDA at the bottom right.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="ask-argus-panel"]',
        advance: "next",
        waitForMs: 3000,
        title: "Ask it anything about where things are",
        body: "Type a question, like how do I create an email campaign, and press the arrow. It starts a new chat in the panel beside the page. Close puts it away; Open full chat opens the full chat page. Press Finish when you're done.",
        placement: "left",
      },
    ],
  },
  {
    id: "platform.find_next",
    label: "Where to start",
    sectionLabel: "Find your way around",
    keywords: ["where do i start", "first steps"],
    explain: {
      title: "Where to start",
      body: "If Home shows Finish setup, start there: it walks you through your business profile, your own details and each product's setup, saves as you go, and goes away when you press Save & Finish. Nothing is emailed. Then open Help and take your product's basics: its Tour shows the pages in the order a consultant would teach them. Most pages also have Explain this page at the top, which tours just that screen.",
      placement: "center",
    },
  },
];

export const START_JOURNEY: Journey = {
  product: "platform",
  productLabel: "Getting started",
  accent: PLATFORM_BLUE,
  tourId: "journey_start_tour_v1",
  interactiveId: "journey_start_interactive_v1",
  tourTitle: "Getting started: Tour",
  interactiveTitle: "Getting started: Self Guided",
  oneLiner: "The rail, the menus, the account menu, the gear, Help and Ask IDA",
  steps: STEPS,
};
