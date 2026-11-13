// hestiaHowTo.ts - HESTIA's How To documents (Gate B, 13 Nov 2026): the full
// walkthrough as plain steps, also the video script, one per HESTIA menu
// section, plus the basics.
//
// WHY THIS FILE AND NOT src/help/howto/
// The Help page, the How To page (/app/help/<id>), the help index
// (scripts/gen-help-index.mjs -> src/help/helpIndex.json) and Ask ARGUS's
// Tour | Self Guided | How To answer live on main (src/help, 31 Oct 2026).
// This branch (feat/hestia-phase3) was cut on 8 Oct, before them. So each
// topic here is written in main's HelpTopic shape (src/help/howto/types.ts),
// field for field, ready to move into src/help/howto/hestia-*.ts and
// src/help/topics.ts when this line meets main; group "forge" is the one
// addition main's HelpGroup needs. Until then the Tour and Self Guided run
// from the FORGE journey (hestiaPages.ts) and this text is checked by
// test/forge-hestia-tutorials.test.mjs: every "A → B" menu path below is a
// real HESTIA menu path, and every tour / selfGuided id is a journey step.
//
// Plain words, American spelling, never the word "tenant". Money is never
// moved as practice: where a button records a gift, the steps say what it does.
import { screenRoute } from "../../pages/forge/forgeSoftware";

export interface HowToSection {
  heading: string;
  text?: string[];
  steps?: string[];
}

/** main's HelpTopic (src/help/howto/types.ts), with HESTIA's group. */
export interface HestiaHowTo {
  id: string;
  group: "forge";
  title: string;
  short: string;
  answer: string;
  learn?: string;
  path: string[];
  open: { label: string; route: string };
  tour: string[];
  selfGuided: string[];
  asks: string[];
  minutes: number;
  updated: string;
  sections: HowToSection[];
}

const R = (p: string) => screenRoute("hestia", p);
const S = (p: string) => `forge.forge_hestia_${p || "overview"}`;
const UPDATED = "2026-11-13";

export const HESTIA_HOWTO: readonly HestiaHowTo[] = Object.freeze([
  {
    id: "hestia-basics",
    group: "forge",
    title: "HESTIA basics: find your way around",
    short: "HESTIA basics",
    answer:
      "HESTIA is your non-profit software: the people you serve, the help you give them, and where the money comes from. It starts at {path}. The box at the top of the menu says HESTIA, Non-Profit; below it are Home, Programs, Fundraising, Grants, Contacts and Settings.",
    learn: "To learn your way around:",
    path: ["HESTIA", "Home", "Overview"],
    open: { label: "Open the HESTIA Overview", route: R("") },
    tour: ["forge.hestia_picker", S(""), S("reports")],
    selfGuided: [S("reports")],
    asks: ["what is hestia", "how does hestia work", "hestia tour", "where do i start in hestia", "nonprofit software"],
    minutes: 4,
    updated: UPDATED,
    sections: [
      {
        heading: "What HESTIA is",
        text: [
          "HESTIA keeps your clients, the assistance and services you give them, your gifts and pledges, your grants, and your volunteers in one place, with reports for your staff and your board.",
        ],
      },
      {
        heading: "Steps",
        steps: [
          "Open Integrations & Software from the left rail. The box at the top of the menu reads HESTIA, Non-Profit. If your organization has more than one piece of software, click the box and pick the one you want.",
          "Below the box the menu has six sections: Home (Overview, Reports), Programs (Intake, Clients, Assistance, Services, Board review), Fundraising (Donations, Campaigns, Pledges, Recurring Gifts, Funds, Acknowledgements), Grants (Funders, Funding Applications), Contacts (People, Volunteers, Providers) and Settings (Organization Setup, Customize, Roles). Integrations sits under the line at the bottom.",
          "Open Home → Overview. Each tile counts something (clients, active assistance, gifts) and opens the records behind it.",
          "On any list, Open shows a record as a window over the page; a linked name (a client, a donor) opens that record on top too. Close it and you are back where you were.",
          "In a form, a search box (Client, Donor, Fund) lists matches as you type; click anywhere else and the list closes.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Intake and Board review show in the menu only once your organization turns them on (Settings → Organization Setup → Intake requests, and Settings → Customize → Features).",
          "If your organization renamed a record type under Settings → Customize, the menu uses your names.",
        ],
      },
    ],
  },
  {
    id: "hestia-reports",
    group: "forge",
    title: "Read your HESTIA reports and dashboards",
    short: "Reports and dashboards",
    answer:
      "Reports live in {path}. The page opens on the Overview dashboard; Programs, Fundraising, Grants and Money & compliance each have a dashboard, and All reports lists every report as a full table you can filter, export and email on a schedule.",
    path: ["HESTIA", "Home", "Reports"],
    open: { label: "Open Reports", route: R("reports") },
    tour: [S("reports")],
    selfGuided: [S("reports")],
    asks: ["hestia reports", "board summary", "email a report every month", "export a report to excel", "what does focus on mean", "filter the dashboard"],
    minutes: 6,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps",
        steps: [
          "Open Home → Reports. The tabs across the top are Overview, Programs, Fundraising, Grants, Money & compliance and All reports.",
          "Set the time span with Period and Compare to. County, Program or Fund (on the dashboards that have them) narrow the whole page. Reset puts everything back.",
          "Read the tiles: each shows the number for the period and how it moved. Click a tile to open the report behind it.",
          "Click a bar in any chart. Every number and chart on the page filters to that county, program or fund, and a Showing chip appears at the top; press Clear in the chip to take it off.",
          "Read Doing well and Focus on. Click one to see What this means, Why it matters and What to do, then press Open to go to the report behind it.",
          "Open a full report from the list on the right of a dashboard, or from All reports (Find a report searches by word). The report shows What is this, its filters, and the table. Click a column name to sort; Search this table finds a word.",
          "Export the report with CSV, Excel or PDF; the file uses the filters you picked.",
          "Press Email on a schedule to send the report every week, month or quarter to the people you pick. Scheduled emails at the top lists every report set to email itself.",
          "Press Board summary at the top for the one-page, printable summary for your board.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Email on a schedule shows once Scheduled report emails is turned on under Settings → Customize → Features.",
          "Board members see only the dashboards and reports ticked under Settings → Roles → What board members see in Reports.",
        ],
      },
    ],
  },
  {
    id: "hestia-programs",
    group: "forge",
    title: "Run your programs: intake, clients, assistance, services and board review",
    short: "Programs",
    answer:
      "Your programs live under {path}: Intake for requests, Clients for the people you serve, Assistance for what you committed, Services for what they receive, and Board review for awards waiting for your board.",
    path: ["HESTIA", "Programs", "Clients"],
    open: { label: "Open Clients", route: R("clients") },
    tour: [S("intake"), S("clients"), S("assistance"), S("services"), S("board-review")],
    selfGuided: [S("services"), S("board-review")],
    asks: ["add a client", "record a service", "units of service", "board review", "waiting for the board", "start a board review"],
    minutes: 7,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: clients and assistance",
        steps: [
          "Open Programs → Clients and press New Client. Fill in the form and press Create Client.",
          "Open a client to see their Assistance, Services and Outcomes tabs, Notes and History, in a window over the list.",
          "Open Programs → Assistance and press New Assistance to record what you committed to a client. An award set to Pending Approval waits for your board when board review is on, and its Overview says Waiting for the board with a link to Programs → Board review.",
        ],
      },
      {
        heading: "Steps: services and units",
        steps: [
          "Open Programs → Services and press New Service.",
          "In Client, type part of the name and pick the client; the list closes when you click away. Pick the Provider, Type and Status.",
          "Total units is how much was delivered (a number, for example 4 or 2.5) and Unit of measure is what it counts (hours, visits, nights). Once Total units has a number, a unit is required.",
          "Press Create Service.",
        ],
      },
      {
        heading: "Steps: board review",
        steps: [
          "Open Programs → Board review. Waiting for the board (N) lists every award set to Pending Approval that is not on a review yet; Home → Overview has a Waiting for the board tile with the same count.",
          "Untick any award you are not taking to this meeting.",
          "Fill in Title and Meeting date and press the start button (Start a review with these N when awards are ticked, Start review when none are). The review appears under Board reviews, where you record the board's decision on each award and apply them all in one step.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Total units and Unit of measure show once Settings → Organization Setup → What your forms ask → Record units of service is on.",
          "Board review shows in the menu once an administrator turns it on in Settings → Customize → Features. Intake shows once Settings → Organization Setup → Intake requests is on.",
        ],
      },
    ],
  },
  {
    id: "hestia-fundraising",
    group: "forge",
    title: "Record gifts, pledges and funds",
    short: "Fundraising",
    answer:
      "Fundraising lives under {path}: Donations for every gift, Campaigns for appeals, Pledges for promises and what is still owed, Recurring Gifts, Funds for where gifts go, and Acknowledgements for thank-you letters.",
    path: ["HESTIA", "Fundraising", "Donations"],
    open: { label: "Open Donations", route: R("donations") },
    tour: [S("donations"), S("campaigns"), S("pledges"), S("recurring"), S("funds"), S("acknowledgements")],
    selfGuided: [S("donations"), S("pledges")],
    asks: ["record a donation", "assign a gift to a fund", "building fund", "pay toward a pledge", "how much is still owed on a pledge", "split a gift across funds"],
    minutes: 7,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: a gift",
        steps: [
          "Open Fundraising → Donations and press New Donation.",
          "In Donor, type part of the name and pick the person. Fill in Received and Amount.",
          "Toward pledge: if the gift pays down a pledge, pick it. Only this donor's pledges are offered, so pick the donor first.",
          "Fund: pick the fund the whole gift goes to (for example Building fund). To split one gift across several funds, save it, open it and use its Funds tab; the form then says the gift is split and points to that tab.",
          "Press Create Donation. The gift now counts toward its fund, its campaign and its pledge.",
        ],
      },
      {
        heading: "Steps: a pledge",
        steps: [
          "Open Fundraising → Pledges. Each pledge shows Pledged, Paid so far and Still owed.",
          "Open a pledge. Its Overview shows Paid so far and Still owed, worked out from the gifts toward it.",
          "Click the Gifts toward it tab to see those gifts. Add a gift opens a gift form with this pledge's donor, this pledge and today's date filled in; type the Amount and press Create Donation, and Still owed goes down.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "The Self Guided practice for gifts and pledges stops at Cancel, so no gift is recorded while you learn.",
          "Thank-you letters are sent from Fundraising → Acknowledgements, with the wording from Settings → Organization Setup → Receipt wording.",
        ],
      },
    ],
  },
  {
    id: "hestia-grants",
    group: "forge",
    title: "Track funders and funding applications",
    short: "Grants",
    answer:
      "Grants live under {path}: Funders for the foundations you apply to, and Funding Applications for each application, its status and when its report is due.",
    path: ["HESTIA", "Grants", "Funding Applications"],
    open: { label: "Open Funding Applications", route: R("applications") },
    tour: [S("funders"), S("applications")],
    selfGuided: [],
    asks: ["add a funder", "grant application", "funding application", "when is the grant report due"],
    minutes: 3,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps",
        steps: [
          "Open Grants → Funders and press New Funder to add a foundation or grantor.",
          "Open Grants → Funding Applications and press New Funding Application. Pick the Funder, then fill in the amount, status and dates. Press Create Funding Application.",
          "Click a funder's name in the list: the funder opens in a window over the page, with every application you made to them.",
        ],
      },
    ],
  },
  {
    id: "hestia-contacts",
    group: "forge",
    title: "People, volunteers and providers",
    short: "Contacts",
    answer:
      "Contacts live under {path}: People holds everyone once (donors, volunteers, clients, board members) and tags each person Donor, Volunteer or Client, Volunteers lists the people who give their time and their hours, and Providers the vendors who deliver services.",
    path: ["HESTIA", "Contacts", "Volunteers"],
    open: { label: "Open Volunteers", route: R("volunteers") },
    tour: [S("people"), S("volunteers"), S("providers")],
    selfGuided: [S("volunteers")],
    asks: ["log volunteer hours", "add hours for several days", "add a donor", "add a provider", "who is a donor and a volunteer", "donors who were also clients"],
    minutes: 4,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: who is a donor, a volunteer, a client",
        steps: [
          "Open Contacts → People. The Roles column tags each person Donor, Volunteer or Client; the counts above say how many of each, and how many are in more than one role.",
          "Press a chip (Donors, Volunteers, Clients, More than one role) to show only those people. Everyone shows them all again.",
          "Open a person. Their tags sit under the name, and Also on record as lists their other records: Open client and Open volunteer open that record on top; Donations tab shows their gifts.",
          "Nothing is typed: a gift or pledge makes a Donor, a volunteer record a Volunteer, a client record a Client. An archived client or volunteer record shows as past.",
          "For the whole list in a report: open Home → Reports, the Programs tab, then People by role. Filter Roles to Donor, Client for donors who were also helped; export it as CSV, Excel or PDF.",
        ],
      },
      {
        heading: "Steps: volunteer hours",
        steps: [
          "Open Contacts → Volunteers and click Open on a volunteer.",
          "Click the Hours tab, then Add hours.",
          "Pick One day for a single entry: fill in the date and hours, then press Create Hours entry.",
          "Or pick Several days: fill in From and To, tick the weekdays (Mon to Fri are ticked), and the hours each day. Check the list of days it makes, then press Create N Hours entries; one entry is saved per day.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "No Hours tab? An administrator turns on Volunteer hours in Settings → Customize → Features.",
        ],
      },
    ],
  },
  {
    id: "hestia-settings",
    group: "forge",
    title: "Set up your organization, roles and what the board sees",
    short: "Settings",
    answer:
      "HESTIA's settings live under {path}: Organization Setup for your legal details, forms, intake and taking donations; Customize for your own lists, fields, names and features; and Roles for who can do what and what board members see in Reports.",
    path: ["HESTIA", "Settings", "Organization Setup"],
    open: { label: "Open Organization Setup", route: R("setup") },
    tour: [S("setup"), S("customize"), S("roles")],
    selfGuided: [S("setup")],
    asks: ["organization setup", "set up hestia", "charity rate", "what is your fee", "what board members see", "hide a report from the board"],
    minutes: 6,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: Organization Setup",
        steps: [
          "Open Settings → Organization Setup. The sections are listed on the left in three groups, each with its status: Your organization (Legal identity, Fiscal year and time zone, Receipt wording), Clients and intake (What your forms ask, Intake requests, Yearly assistance limit) and Money (Taking donations, Financial statements).",
          "Click a section. Only that section shows on the right.",
          "Fill it in and press its own Save button (for example Save legal identity). Each section saves on its own; switching sections never loses what you typed.",
          "Click Taking donations. It says Connected when gifts can be taken online. Our fee is $0.05 per gift, on every plan. Your organization applies for the charity rate itself, using the steps under How to get the charity rate; when you hear back, press the matching Mark button.",
        ],
      },
      {
        heading: "Steps: what board members see",
        steps: [
          "Open Settings → Roles and find What board members see in Reports.",
          "Tick the dashboards and reports board members may open. Unticking an area hides its dashboard and every report in it. The Board summary has its own tick.",
          "Changes save as you make them.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Demographics and People by role are never shown to board members, whatever is ticked: one holds sensitive fields, the other names the people you helped.",
        ],
      },
    ],
  },
]);
