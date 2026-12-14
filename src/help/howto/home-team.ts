import type { HelpTopic } from "./types";
import { HOME_TEAM_STEP_IDS } from "../../journeys/content/homeTeamSteps";

// The new Home's How To (Gate B, build step 4 of the approved Home redesign, 12 Dec 2026), registered in
// help/topics.ts only while HOME_TEAM is on. Words read from the built screens: components/home/HomeTeam.tsx (the five
// tabs, the amber count on Work), OverviewBriefing.tsx (Needs your OK, IDA recommends, Team briefing, Today, IDA is
// doing for you), OverviewTab.tsx (See your numbers, See all alerts), WorkTab.tsx (Needs your OK, Scheduled, Done),
// PlanTab.tsx (the Strategic Business Plan, Talk it through with IDA in the full chat), CalendarTab.tsx and
// FilesTab.tsx (Your files, Managers using each file, Add a file in a project, Open Done; wired 13 Dec 2026). The Tour and Self Guided are
// journeys/content/homeTeamSteps.ts.
export const TOPIC: HelpTopic = {
  id: "home-team",
  group: "start",
  title: "Use Home: Overview, Work, Plan, Calendar and Files",
  short: "Home and its five tabs",
  answer:
    "{path} has five tabs across the top. Overview is your briefing: what needs your OK, what your team is set to do, and what is on today. Work holds what IDA made and will make (Needs your OK, Scheduled, Done). Plan is your Strategic Business Plan. Calendar is everything on one month, your Outlook meetings included. Files is what you gave IDA.",
  learn: "To see each tab in turn:",
  path: ["Home"],
  open: { label: "Open Home", route: "/app/overview" },
  tour: [
    "settings.portal_overview",
    HOME_TEAM_STEP_IDS.overview,
    HOME_TEAM_STEP_IDS.work,
    HOME_TEAM_STEP_IDS.plan,
    HOME_TEAM_STEP_IDS.calendar,
    HOME_TEAM_STEP_IDS.files,
  ],
  selfGuided: [
    HOME_TEAM_STEP_IDS.overview,
    HOME_TEAM_STEP_IDS.work,
    HOME_TEAM_STEP_IDS.plan,
    HOME_TEAM_STEP_IDS.calendar,
    HOME_TEAM_STEP_IDS.files,
  ],
  asks: [
    "what are the five tabs on home",
    "where do I approve what ida made",
    "where is what needs my ok",
    "where are my scheduled posts",
    "where are the documents ida wrote",
    "where is my dashboard",
    "where are my numbers",
    "where is my calendar",
    "where is my business plan on home",
    "where are my files",
  ],
  minutes: 3,
  updated: "2026-12-13",
  sections: [
    {
      heading: "Overview",
      asks: ["what is the briefing", "what needs my ok", "where did the dashboard go", "where are my alerts"],
      text: [
        "Needs your OK shows the first items waiting for you; Review in Work opens the whole list. Team briefing has one row per manager: how many of its roles are switched on and when it runs next. Today is what is on your calendar today. IDA is doing for you lists the roles that are switched on.",
        "IDA recommends ranks what to do first this week from your own records: drafts waiting, overdue invoices, leads waiting. Review recommendation takes you where you act; Ask IDA why opens a chat about it, and IDA answers from the same records. Batches from your own AI apps wait in Work too; a recommendation that counts drafts says how many it leaves out. Each manager's row on Team briefing adds what it did this week. A number that could not be read is said so, never shown as 0.",
        "Your numbers (the old Dashboard) open with See your numbers at the foot of Overview, and your alerts with See all under Needs attention. Back to Overview returns. On a phone your numbers sit right under the greeting.",
      ],
    },
    {
      heading: "Work",
      asks: ["how do I approve posts", "where is needs your ok", "what is scheduled", "where is done", "filter needs your ok", "show only held drafts", "clear filters", "manage agents from work"],
      steps: [
        "On Home, click the Work tab. The amber number on the tab is how many things wait for your OK.",
        "Needs your OK lists each item. Answer it here: Allow once, Approve the week, Send them or No. The chat it came from shows your answer too, and Open the chat opens it in Ask IDA.",
        "To narrow the list, use the one row above it: Held only, then the Product and Type dropdowns (From too, when items come from more than one place). Each choice says how many it would show. Your picks show as tags: click a tag's × to remove it, or Clear filters. On a phone, Filters opens the dropdowns. Manage agents, at the right of Needs your OK, Scheduled and Done, opens your agents.",
        "Click Scheduled: each role on your team, what it does, when it runs and whether it asks you first. Open role changes it.",
        "Click Done. Your team's work comes first: every draft your agents wrote that you approved or said no to, newest first, with Approved or Skipped, the day, and a link to where it lives (Open the draft campaign, for example). Type in Search past work to find one. Below it are the documents IDA wrote in your chats, with Preview in the panel beside the list.",
      ],
      text: [
        "In an Ask IDA chat, the Where this went line under How IDA did this opens these lists for the work a chat made.",
      ],
    },
    {
      heading: "Plan",
      asks: ["where is my strategic business plan", "how do I talk through my plan"],
      text: [
        "Plan is your Strategic Business Plan, the same screen Ask IDA shows. Its pills and tabs work the same way, and Ask IDA on it opens the Ask IDA panel. Talk it through with IDA in the full chat opens Ask IDA's plan screen with the chat beside it.",
        "The plan shows once IDA as your manager is switched on for your business.",
      ],
    },
    {
      heading: "Calendar",
      asks: ["where is the unified calendar", "how do I see this month", "how do I see my outlook meetings"],
      text: [
        "Jobs, bookings, scheduled campaigns, social posts and your Outlook meetings on one month grid. The arrows move a month, Today comes back, and a day opens everything on it.",
        "Your Outlook meetings are read live from Outlook each time you look and are never stored. A meeting marked Free in Outlook shows pale and stays open for bookings. The line above the calendar says whether Outlook is connected; its link opens Calendar sync, where you connect or reconnect it. The Show chips hide or show your products or your Outlook meetings.",
      ],
    },
    {
      heading: "Files",
      asks: ["how do I give ida my price list", "where are my project files"],
      steps: [
        "On Home, click the Files tab. Your files lists every file you gave IDA once, newest first, with its project and how much room they use. Managers using each file says which managers use each one. With more than 8 files, Previous and Next under either card move both cards to the next 8.",
        "Click Add a file in a project: Ask IDA's Projects opens, where you add the file to a project.",
        "Open Done shows what your team did that you decided, and the documents IDA wrote for you.",
      ],
      text: [
        "A file given to a manager names that manager. A project file says it is not recorded: IDA reads it in that project's chats, and nothing records which manager read it.",
      ],
    },
  ],
};
