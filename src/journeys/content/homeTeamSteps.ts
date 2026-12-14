// journeys/content/homeTeamSteps.ts - the Tour and Self Guided of the new Home's five tabs (Overview, Work, Plan,
// Calendar, Files), behind HOME_TEAM (config/featureFlags.ts). Gate B (WORK_PROCESS section 7): every new screen gets
// its Tour, Self Guided and How To in the same change (How To: help/howto/home-team.ts).
//
// Mockup reviews/ida-team-1213/v4/mockup-codex-v4-final2.html, approved by Brandon 12 Dec 2026 ("otherwise the mockup
// is approved and ready to code"). Words read from the built screens: components/home/HomeTeam.tsx, OverviewTab.tsx,
// OverviewBriefing.tsx, WorkTab.tsx, PlanTab.tsx, FilesTab.tsx. Self Guided only opens tabs and chips: answering an item,
// switching a role on or adding a file are the owner's own steps, and the walk says so instead of pressing them.
// PURE: no React.
import type { JourneyStep } from "../types";

const SECTION = "Home";
const at = (tab: string, extra = "") => `/app/overview?home=${tab}${extra}`;

export const HOME_TEAM_STEP_IDS = Object.freeze({
  overview: "settings.home_overview",
  work: "settings.home_work",
  plan: "settings.home_plan",
  calendar: "settings.home_calendar",
  files: "settings.home_files",
});

export const HOME_TEAM_STEPS: JourneyStep[] = [
  {
    id: HOME_TEAM_STEP_IDS.overview,
    label: "Home: Overview",
    sectionLabel: SECTION,
    route: at("overview"),
    keywords: ["home overview", "briefing", "what needs my ok", "team briefing", "today", "ida is doing for you"],
    explain: {
      title: "Overview: your briefing",
      body: "Home opens on Overview: what needs your OK, what your team is set to do, and what is on today. Five tabs across the top switch the rest: Overview, Work, Plan, Calendar and Files.",
      more: "Every line comes from your own records: Needs your OK is the same list as Ask IDA's Needs you, Team briefing reads your agents' roles, Today reads your calendar, and IDA is doing for you lists the roles that are switched on. IDA recommends ranks what to do first this week from your own records (drafts waiting, overdue invoices, leads waiting); batches from your own AI apps are named under it, since they wait in Work but are not in its draft count. Each manager's row adds what it did this week. A number that could not be read is said so, never shown as 0; when nothing qualifies, IDA recommends says so. Your numbers (the old Dashboard) and Needs attention (your alerts) are one click away at the foot of the page; on a phone the numbers stay right under the greeting.",
      targetSelector: '[data-home-tab="overview"]',
      placement: "bottom",
    },
    onPage: [
      { title: "Needs your OK", body: "The first items waiting for your OK, from your chats, agents and workflows. Review in Work opens the full list, where you answer them.", targetSelector: '[data-home-briefing="needs-ok"]', placement: "bottom" },
      { title: "IDA recommends", body: "What to do first this week and why. Review recommendation takes you to where you act; Ask IDA why opens a chat about it.", targetSelector: '[data-home-briefing="ida-recommends"]', placement: "left" },
      { title: "Team briefing", body: "One row per manager: how many of its roles are switched on, when it runs next, or the problem to fix, and what it did this week. Click a row to open that agent.", targetSelector: '[data-home-briefing="team"]', placement: "right" },
      { title: "Today", body: "What is on your calendar today: jobs, bookings, campaigns, posts and your Outlook meetings. Open Calendar shows the whole month.", targetSelector: '[data-home-briefing="today"]', placement: "left" },
      { title: "IDA is doing for you", body: "The roles that are switched on, with when each one runs. Open in Work shows all of them.", targetSelector: '[data-home-briefing="standing-work"]', placement: "top" },
      { title: "Your numbers", body: "The measures and quick actions from the old Dashboard. See your numbers opens them in place; Back to Overview returns.", targetSelector: "[data-home-numbers-card]", placement: "top", whenMissing: "On a phone your numbers sit right under the greeting. Press Next." },
    ],
    doIt: [
      { targetSelector: '[data-home-tab="overview"]', advance: "click", waitForMs: 8000, title: "Open Overview", body: "Click Overview.", placement: "bottom" },
      { targetSelector: '[data-home-briefing="needs-ok"]', advance: "next", waitForMs: 8000, title: "What needs your OK", body: "The first items waiting for you. You answer them in Work. Press Next.", placement: "bottom" },
      { targetSelector: "[data-home-numbers-open]", advance: "click", waitForMs: 8000, title: "See your numbers", body: "Click See your numbers: the old Dashboard opens in place.", placement: "top", whenMissing: "On a phone your numbers are already under the greeting. Press Next." },
      { targetSelector: "[data-home-numbers-back]", advance: "click", waitForMs: 8000, title: "Back to Overview", body: "Click Back to Overview.", placement: "bottom", whenMissing: "Press Next." },
    ],
  },
  {
    id: HOME_TEAM_STEP_IDS.work,
    label: "Home: Work",
    sectionLabel: SECTION,
    route: at("work"),
    keywords: ["home work", "needs your ok", "scheduled work", "done work", "what ida made", "approve posts"],
    explain: {
      title: "Work: what your team made and will make",
      body: "Work is where IDA's work lives: Needs your OK, Scheduled and Done. The number on the tab is how many things wait for your OK.",
      more: "Needs your OK is the full list Ask IDA's Needs you shows; you answer each item here (Allow once, Approve the week, Send them, No) and the chat it came from shows your answer too. Open the chat opens Ask IDA on that chat. Scheduled lists your agents' roles: what each one does, when it runs, whether it asks you first, and Open role to change it. Done lists your team's decided work first (approved or skipped, newest first, searchable, each opening where it lives), then the documents IDA wrote across every chat, with Preview in the panel beside it. In Ask IDA, How IDA did this > Where this went now opens these lists for the work a chat made.",
      targetSelector: '[data-home-tab="work"]',
      placement: "bottom",
    },
    onPage: [
      { title: "Three views", route: at("work"), body: "Needs your OK, Scheduled and Done. The amber number is what waits for you.", targetSelector: "[data-home-work-chips]", placement: "bottom" },
      { title: "Filter the list", route: at("work"), body: "One row: Held only, then Product and Type (From too, when items come from more than one place). Each choice says how many it would show; your picks show as tags you can remove. On a phone, Filters opens the dropdowns.", targetSelector: '[data-ida-needs-filters="bar"]', placement: "bottom", whenMissing: "Nothing is waiting, so there is nothing to filter. Press Next." },
      { title: "Scheduled", route: at("work", "&chip=scheduled"), body: "Each role on your team: what it does, when it runs, whether it asks first, and Open role to change it.", targetSelector: '[data-home-work-chip="scheduled"]', placement: "bottom" },
      { title: "Done", route: at("work", "&chip=done"), body: "Every document IDA wrote for you, searchable. Preview opens one in the panel beside the list.", targetSelector: "[data-home-work-done]", placement: "top", whenMissing: "Press Next." },
    ],
    doIt: [
      { targetSelector: '[data-home-tab="work"]', advance: "click", waitForMs: 8000, title: "Open Work", body: "Click Work.", placement: "bottom" },
      { targetSelector: '[data-ida-needs="page"]', advance: "next", waitForMs: 8000, title: "Needs your OK", body: "Everything waiting for your OK. Answering an item is your own step: this walk does not press Allow, Approve or No. Press Next.", placement: "top", whenMissing: "Press Next." },
      { targetSelector: '[data-ida-needs-filters="bar"]', advance: "next", waitForMs: 8000, title: "Filter the list", body: "Held only keeps the drafts a check held; Product and Type narrow the rest, and the line under them says how many are showing. Your picks show as tags you can remove. Press Next.", placement: "bottom", whenMissing: "Nothing is waiting, so there is nothing to filter. Press Next." },
      { targetSelector: '[data-home-work-chip="scheduled"]', advance: "click", waitForMs: 8000, title: "Open Scheduled", body: "Click Scheduled: your team's roles and when each one runs.", placement: "bottom" },
      { targetSelector: '[data-home-work-chip="done"]', advance: "click", waitForMs: 8000, title: "Open Done", body: "Click Done: what your team did that you approved or said no to, searchable, then the documents IDA wrote, with Preview beside them. Then click Finish.", placement: "bottom" },
    ],
  },
  {
    id: HOME_TEAM_STEP_IDS.plan,
    label: "Home: Plan",
    sectionLabel: SECTION,
    route: at("plan"),
    keywords: ["home plan", "strategic business plan in home", "my plan", "plan tab"],
    explain: {
      title: "Plan: your Strategic Business Plan",
      body: "Plan is your Strategic Business Plan, the same screen Ask IDA shows, now one tab from Home. Asking IDA from it opens the Ask IDA panel.",
      more: "The pills pick the plan and its tabs work as they do in Ask IDA. Talk it through with IDA in the full chat opens Ask IDA's plan screen with the chat beside it, where the plan interview runs. The plan shows once IDA as your manager is switched on for your business.",
      targetSelector: '[data-home-tab="plan"]',
      placement: "bottom",
    },
    onPage: [
      { title: "The plan, in Home", route: at("plan"), body: "Your Strategic Business Plan, exactly as Ask IDA shows it.", targetSelector: "[data-home-plan]", placement: "top", whenMissing: "The plan shows once IDA as your manager is switched on for your business. Press Next." },
    ],
    doIt: [
      { targetSelector: '[data-home-tab="plan"]', advance: "click", waitForMs: 8000, title: "Open Plan", body: "Click Plan: your Strategic Business Plan. Then click Finish.", placement: "bottom" },
    ],
  },
  {
    id: HOME_TEAM_STEP_IDS.calendar,
    label: "Home: Calendar",
    sectionLabel: SECTION,
    route: at("calendar"),
    keywords: ["home calendar", "unified calendar", "my calendar", "month view", "outlook", "outlook calendar", "my meetings"],
    explain: {
      title: "Calendar: everything in one month",
      body: "Jobs, bookings, scheduled email and text campaigns, social posts and your own Outlook meetings, on one month grid. Click a day for its detail.",
      more: "It is the calendar the old Home had, plus your Outlook: the arrows move a month, Today comes back, and a day opens everything on it. Your Outlook meetings show in Outlook blue; a meeting marked Free in Outlook shows pale and stays open for bookings. They are read live from Outlook each time and never stored. The line above the calendar says whether Outlook is connected, and its link opens Calendar sync to connect or reconnect it. The Show chips hide or show your products or your Outlook meetings.",
      targetSelector: '[data-home-tab="calendar"]',
      placement: "bottom",
    },
    onPage: [
      { title: "Your Outlook", body: "Says whether your Outlook calendar is connected. Its link opens Calendar sync, where you connect or reconnect it yourself.", targetSelector: "[data-home-outlook]", placement: "bottom" },
      { title: "Show", body: "Each chip is a colour on the calendar and a switch: click Outlook to hide your meetings, click it again to bring them back.", targetSelector: "[data-home-calendar-filter]", placement: "bottom" },
    ],
    doIt: [
      { targetSelector: '[data-home-tab="calendar"]', advance: "click", waitForMs: 8000, title: "Open Calendar", body: "Click Calendar.", placement: "bottom" },
      { targetSelector: '[data-home-calendar-chip="outlook"]', advance: "click", waitForMs: 8000, title: "Hide your meetings", body: "Click Outlook: your Outlook meetings leave the calendar. Click it again to bring them back, then click Finish.", placement: "bottom" },
    ],
  },
  {
    id: HOME_TEAM_STEP_IDS.files,
    label: "Home: Files",
    sectionLabel: SECTION,
    route: at("files"),
    keywords: ["home files", "my files", "price list for ida", "brand guide", "project files"],
    explain: {
      title: "Files: what you gave IDA",
      body: "Every file you gave IDA, once, newest first, with the project it is in and how much room they use. Managers using each file says who uses it. Add a file in a project opens Ask IDA's Projects.",
      more: "A file given to a manager names that manager. A project file says it is not recorded, because IDA reads it in that project's chats and nothing records which manager read it; the note under the card says so. The documents IDA wrote for you are in Work > Done.",
      targetSelector: '[data-home-tab="files"]',
      placement: "bottom",
    },
    onPage: [
      { title: "Your files", route: at("files"), body: "Every file once, with its project and when it was last updated, 8 to a page. Adding one is your own step, in Ask IDA's Projects.", targetSelector: "[data-home-files-library]", placement: "right", whenMissing: "Press Next." },
      { title: "Managers using each file", route: at("files"), body: "Which managers use each file, and how many.", targetSelector: "[data-home-files-managers]", placement: "left", whenMissing: "Press Next." },
    ],
    doIt: [
      { targetSelector: '[data-home-tab="files"]', advance: "click", waitForMs: 8000, title: "Open Files", body: "Click Files: every file you gave IDA, with its project. Adding a file is your own step. Click Finish.", placement: "bottom" },
    ],
  },
];
