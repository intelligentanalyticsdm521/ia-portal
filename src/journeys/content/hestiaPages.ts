// hestiaPages.ts - the Tour and Self Guided for HESTIA (the non-profit
// software in the FORGE line), as the screens stand on 13 Nov 2026.
//
// Gate B (knowledge-base WORK_PROCESS.md section 4): whatever a change
// touches, its Tour, Self Guided and How To are created or updated in the same
// change. HESTIA had none, so these are new. They plug into the FORGE journey
// the same way every product's pages do (pageGuide.buildPageSteps walks the
// FORGE menu, section by section, and uses this copy for each page), so the
// Tour reads Home > Programs > Fundraising > Grants > Contacts > Settings, in
// menu order, and every page can be jumped to on its own.
//
//   Tour         `body` (the menu stop) and `onPage` (what each thing on the
//                screen is)
//   Self Guided  `doIt`: it stops on each box so the person fills it in,
//                then moves on. Money is never moved as practice: a gift or a
//                pledge form ends on Cancel, with Create explained, not pressed.
//   Ask ARGUS    HESTIA_KEYWORDS: the ways people ask; ARGUS answers with the
//                step's title and body and offers Tour | Self Guided.
//   How To       help/howto/hestia.ts (the same walkthrough as a plain document).
//
// Every selector is a data-tour anchor drawn by a HESTIA screen;
// test/forge-hestia-tutorials.test.mjs fails when one goes missing, so a later
// screen change cannot quietly break a tour. Kept in its own file so the
// FORGE line's own tour words (forgePages.ts) stay as they are.
//
// PURE: types only from the journey modules, no React.
import type { PageContentMap } from "../pageGuide";
import type { JourneyStep } from "../types";
import { screenRoute } from "../../pages/forge/forgeSoftware";
import { LOWEST_PLAN, PLAN_LADDER, planLabel } from "../../pages/forge/forgePlan";

const R = (path: string) => screenRoute("hestia", path);
const T = (anchor: string) => `[data-tour=${JSON.stringify(anchor)}]`;
const FIELD = (key: string) => T(`forge-field-${key}`);

/** The menu key of a HESTIA page: forge_hestia_<path> (SubNav.tsx FORGE_NAV). */
export const hestiaKey = (path: string) => `forge_hestia_${path || "overview"}`;

/* ------------------------------------------------------------------ the list
   Every HESTIA list screen (Clients, Donations, Pledges...) is the same screen,
   so its stops are written once. */
const listStops = (plural: string, singular: string) => [
  {
    title: `New ${singular}`,
    body: `Adds ${/^[aeiou]/i.test(singular) ? "an" : "a"} ${singular.toLowerCase()}. The form opens on top of this page; Create saves it, Cancel closes it with nothing saved. More, beside it, holds Export CSV, Import and Bulk add (for many at once).`,
    // PBP-57 (28 Nov 2026 decisions, Wave 7): the three grey buttons moved into the header's More menu.
    keepClear: T("forge-list-more"),
    targetSelector: T("forge-list-new"),
    placement: "bottom" as const,
  },
  {
    title: "Search",
    body: `Type any part of a name to narrow the list of ${plural.toLowerCase()}. The boxes beside it narrow the list.`,
    targetSelector: T("forge-list-search"),
    placement: "bottom" as const,
  },
  {
    title: "Open a record",
    body: "Open shows the whole record as a window over this page, with its tabs (Overview, related records, Notes, History). Close it and you are back where you were.",
    targetSelector: T("forge-row-open"),
    placement: "left" as const,
  },
];

const nameLinkStop = {
  title: "Linked names open on top",
  body: "A name in the list (a client, a donor, a funder) is a link. Clicking it opens that record as a window over this page, so you never lose your place.",
  targetSelector: T("forge-name-link"),
  placement: "bottom" as const,
};

/* -------------------------------------------------------------- the picker */

export const HESTIA_PICKER_STEP: JourneyStep = {
  id: "forge.hestia_picker",
  label: "Your software",
  sectionLabel: "Your software",
  route: R(""),
  keywords: ["hestia", "non profit", "nonprofit", "switch software", "software picker", "hestia menu", "where is hestia"],
  explain: {
    title: "HESTIA: your non-profit software",
    body:
      "The box at the top of the menu says which software you are in: HESTIA, Non-Profit. Below it the menu reads Home, Programs, Fundraising, Grants, Contacts and Settings. If your organization has more than one piece of software, click the box to switch.",
    targetSelector: T("forge-software-picker"),
    placement: "right",
  },
  // PBP-34: the picker box is in the menu only for an organization that has HESTIA.
  needs: { software: "forge_hestia" },
};

/* --------------------------------------------------------------- the pages */

/**
 * The plan ladder in the Tour (17 Nov 2026, Gate B): the menu stop of every
 * page that belongs to a plan above the lowest says which plan has it and
 * what a lower plan sees there. Read from the plan table
 * (pages/forge/hestiaPlanLadder.json), so a changed row changes the Tour.
 */
export const planWords = (path: string): string => {
  const row = PLAN_LADDER.features.find((f) => f.plan !== LOWEST_PLAN && (f.screens ?? []).includes(path));
  return row
    ? ` It comes with ${planLabel(row.plan)}. On a plan without it, this menu row has a small lock and the page says Not in your plan, with a See HESTIA plans button.`
    : "";
};
const withPlanWords = (pages: PageContentMap): PageContentMap => Object.fromEntries(
  Object.entries(pages).map(([key, c]) => {
    const words = planWords(key.replace(/^forge_hestia_/, ""));
    return [key, words && c.body ? { ...c, body: `${c.body}${words}` } : c];
  }),
);

export const HESTIA_PAGES: PageContentMap = withPlanWords({
  // Home
  [hestiaKey("")]: {
    title: "Overview: the organization at a glance",
    body:
      "Home > Overview counts your clients, assistance, gifts and volunteer hours. Every tile is a link to the records behind its number.",
    onPage: [
      {
        title: "Waiting for the board",
        body:
          "With board review on, this tile counts the assistance awards set to Pending Approval that are not on a review yet. Click it to open Programs > Board review.",
        targetSelector: T("forge-tile-board"),
        // PBP-53 (28 Nov 2026): Board review comes with HESTIA Pro (hestiaPlanLadder.json switch_board_review).
        needs: { hestia: "switch_board_review" },
        whenMissing: "The tile shows once Board review is switched on in Settings > Customize.",
        placement: "bottom",
      },
    ],
  },
  [hestiaKey("reports")]: {
    title: "Reports: dashboards first, full reports one click away",
    body:
      "Home > Reports opens on the Overview dashboard. Programs, Fundraising, Grants and Money & compliance each have their own dashboard, and All reports lists every report. The Fundraising dashboard and its reports come with HESTIA Pro; on HESTIA Standard they stay listed with a small lock.",
    onPage: [
      {
        title: "The dashboards",
        body:
          "Overview, Programs, Fundraising, Grants, Money & compliance, then All reports. Each tab is one screen of tiles and charts for that area.",
        targetSelector: T("forge-reports-tabs"),
        placement: "bottom",
      },
      {
        title: "Filters for the whole page",
        body:
          "Period and Compare to set the time span. County, Program or Fund narrow the page. Reset puts everything back.",
        targetSelector: T("forge-reports-slicers"),
        placement: "bottom",
      },
      {
        title: "The numbers",
        body:
          "Each tile shows a number for the period and how it moved against the comparison. Click a tile to open the report behind it.",
        targetSelector: T("forge-reports-kpis"),
        placement: "bottom",
      },
      {
        title: "Charts: click a bar to filter",
        body:
          "Each chart says What is this under its name. Click a bar (a county, a program, a fund) and every number and chart on the page filters to it; Clear in the Showing chip takes it off. Full report opens the table behind the chart.",
        targetSelector: T("forge-reports-visuals"),
        placement: "top",
      },
      {
        title: "Doing well and Focus on",
        body:
          "IDA reads the numbers and lists what is going well and what needs attention. Click one to see What this means, Why it matters and What to do, with a button to the report behind it.",
        targetSelector: T("forge-reports-insights"),
        placement: "left",
      },
      {
        title: "Board summary",
        body: "A one-page, printable summary for your board: people served, assistance, the funding pipeline, reports due and volunteer hours.",
        targetSelector: T("forge-reports-board-summary"),
        placement: "bottom",
      },
      {
        title: "Scheduled emails",
        body: "Every report set to email itself, who gets it and how often. A full report's Email on a schedule button adds one.",
        targetSelector: T("forge-reports-scheduled"),
        placement: "bottom",
      },
    ],
    doIt: [
      {
        /* Works from the dashboard and from inside a full report: a report is
           the same address as the dashboard, so the runner did not move and
           "Click Programs" could not be found (clicked 13 Nov). */
        targetSelector: `${T("forge-reports-tab-overview")}, ${T("forge-back")}`,
        title: "Start from the dashboard",
        body: "Click Overview. (Inside a full report this is Back, which returns to its dashboard.)",
        placement: "bottom",
      },
      {
        targetSelector: T("forge-reports-tab-programs"),
        title: "Open the Programs dashboard",
        body: "Click Programs.",
        placement: "bottom",
      },
      {
        targetSelector: T("forge-reports-visuals"),
        title: "Click a bar",
        body: "Click any bar in a chart. The whole page filters to it and a Showing chip appears at the top. Then click Next.",
        placement: "top",
        advance: "next",
        waitForMs: 8000,
      },
      {
        targetSelector: T("forge-reports-list"),
        title: "Open a full report",
        body: "Click any report in this list. It opens as a full table.",
        placement: "left",
      },
      {
        targetSelector: T("forge-report-filters"),
        title: "The report's filters",
        body: "Change a filter and the table runs again. Back to the defaults puts them back. Click Next.",
        placement: "bottom",
        advance: "next",
        waitForMs: 8000,
      },
      {
        targetSelector: T("forge-report-table"),
        title: "The table",
        body: "Click a column name to sort. Search this table finds a word in any row. Click Next.",
        placement: "top",
        advance: "next",
        waitForMs: 8000,
      },
      {
        targetSelector: T("forge-report-export"),
        title: "Export",
        body: "CSV, Excel and PDF download this report with the filters you picked. Click Next.",
        placement: "bottom",
        advance: "next",
      },
      {
        /* Pointed at Export, which is always there: the schedule button only
           exists while Scheduled report emails is on, and a missing target
           showed "may not be available on your plan" (clicked 13 Nov). */
        targetSelector: T("forge-report-export"),
        title: "Email on a schedule",
        body: "When Scheduled report emails is turned on (Settings > Customize > Features), an Email on a schedule button sits beside Export: it sends this report every week, month or quarter to the people you pick. Click Next to finish; nothing was changed.",
        placement: "bottom",
        advance: "next",
      },
    ],
  },

  // Programs
  [hestiaKey("intake")]: {
    title: "Intake: requests for help, before anyone is a client",
    body:
      "Programs > Intake holds requests for help as they come in, from your website form or typed in by staff. Review a request, then turn it into a client or close it. Turn intake on in Settings > Organization Setup > Intake requests.",
  },
  [hestiaKey("clients")]: {
    title: "Clients: the people you serve",
    body:
      "Programs > Clients is everyone your organization serves. Open a client to see their assistance, services, outcomes, notes and history in one window.",
    onPage: listStops("Clients", "Client"),
  },
  [hestiaKey("assistance")]: {
    title: "Assistance: what you committed to a client",
    body:
      "Programs > Assistance lists each award: the client, the amount and the period. An award set to Pending Approval waits for your board when board review is on.",
    onPage: [
      ...listStops("Assistance", "Assistance"),
      nameLinkStop,
      {
        title: "Waiting for the board",
        body:
          "Open any award. One that is Pending Approval says Waiting for the board on its Overview, with a link to Programs > Board review, where the board sees it.",
        targetSelector: T("forge-row-open"),
        placement: "left",
      },
    ],
  },
  [hestiaKey("services")]: {
    title: "Services: what a client actually receives",
    body:
      "Programs > Services is each service a client receives, from which provider, and how it is paid. With units of service on, a service also records how much was delivered.",
    onPage: listStops("Services", "Service"),
    doIt: [
      {
        targetSelector: T("forge-list-new"),
        title: "Start a service",
        body: "Click New Service.",
        placement: "bottom",
      },
      {
        targetSelector: FIELD("client_id"),
        title: "Client",
        body: "Type part of the client's name and pick them. The list closes when you click anywhere else. Then click Next.",
        placement: "right", // beside the box: below it covered the list of names (clicked 13 Nov)
        advance: "next",
      },
      {
        targetSelector: FIELD("units"),
        title: "Total units",
        body: "How much was delivered, as a number (for example 4 or 2.5). Only shown when Settings > Organization Setup > What your forms ask > Record units of service is on. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: FIELD("unit_type"),
        title: "Unit of measure",
        body: "What the number counts: hours, visits, nights. Once Total units has a number, a unit is required. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: T("forge-form-cancel"),
        title: "Save or cancel",
        body: "For a real service, press Create Service. For this practice, press Cancel and nothing is saved.",
        placement: "top",
      },
    ],
  },
  [hestiaKey("board-review")]: {
    title: "Board review: put awards in front of your board",
    body:
      "Programs > Board review gathers the assistance waiting for approval, records the board's decision on each award, and applies them all in one step. An administrator turns it on in Settings > Customize > Features.",
    onPage: [
      {
        title: "Waiting for the board",
        body:
          "Every award set to Pending Approval that is not on a review yet. Each has a tick; untick any you are not taking to this meeting.",
        targetSelector: T("forge-board-waiting"),
        placement: "bottom",
      },
      {
        title: "Start a review with these",
        body:
          "Give the review a title and a meeting date, then press the start button (Start a review with these N when awards are ticked, Start review when none are). The ticked awards move onto that review, listed under Board reviews below.",
        targetSelector: T("forge-board-start"),
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: T("forge-board-waiting"),
        title: "The waiting list",
        body: "Look over the awards. Untick any that are not going to this meeting. Click Next.",
        placement: "bottom",
        advance: "next",
      },
      {
        targetSelector: T("forge-board-start"),
        title: "Start the review",
        body: "Fill in Title and Meeting date, then press the start button (Start a review with these N when awards are ticked, Start review when none are) to make the review. Or click Next to finish without starting one.",
        placement: "left",
        advance: "next",
      },
    ],
  },

  // Fundraising
  [hestiaKey("donations")]: {
    title: "Donations: every gift received",
    body:
      "Fundraising > Donations lists every gift, what is deductible, and where it was designated. Open a gift to see its funds, acknowledgement and history.",
    onPage: [...listStops("Donations", "Donation"), nameLinkStop],
    doIt: [
      {
        targetSelector: T("forge-list-new"),
        title: "Start a gift",
        body: "Click New Donation.",
        placement: "bottom",
      },
      {
        targetSelector: FIELD("person_id"),
        title: "Donor",
        body: "Type part of the donor's name and pick them. The list closes when you click away. Click Next.",
        placement: "right", // beside the box: below it covered the list of names (clicked 13 Nov)
        advance: "next",
      },
      {
        targetSelector: FIELD("amount"),
        title: "Amount",
        body: "Type the gift's amount. Click Next.",
        placement: "bottom",
        advance: "next",
      },
      {
        targetSelector: FIELD("pledge_id"),
        title: "Toward pledge",
        body: "If this gift pays down a pledge, pick it here. Only this donor's pledges are offered, so pick the donor first. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: FIELD("fund_id"),
        title: "Fund",
        body: "The fund the whole gift goes to (for example Building fund). A gift split across several funds says so here, and the split is changed on the gift's Funds tab. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: T("forge-form-cancel"),
        title: "Save or cancel",
        body: "For a real gift you would press Create Donation. For this practice, press Cancel and nothing is recorded.",
        placement: "top",
      },
    ],
  },
  [hestiaKey("campaigns")]: {
    title: "Campaigns: appeals and events",
    body:
      "Fundraising > Campaigns is each appeal or event: what you asked for, what it cost and what came in. Open one to see the gifts it brought.",
    onPage: listStops("Campaigns", "Campaign"),
  },
  [hestiaKey("pledges")]: {
    title: "Pledges: promises to give",
    body:
      "Fundraising > Pledges lists each promise, how much has been paid so far and how much is still owed. Gifts paid toward a pledge bring Still owed down by themselves.",
    onPage: [
      ...listStops("Pledges", "Pledge"),
      {
        title: "Paid so far, Still owed, Gifts toward it",
        body:
          "Open a pledge: its Overview shows Paid so far and Still owed, worked out from the gifts. The Gifts toward it tab lists those gifts, and Add a gift records the next one from this donor, dated today.",
        targetSelector: T("forge-row-open"),
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: T("forge-row-open"),
        title: "Open a pledge",
        body: "Click Open on any pledge.",
        placement: "left",
      },
      {
        targetSelector: T("forge-value-paid_amount"),
        title: "Paid so far",
        body: "The total of the gifts toward this pledge. Still owed beside it is what is left. Click Next.",
        placement: "bottom",
        advance: "next",
        waitForMs: 6000,
      },
      {
        targetSelector: T("forge-record-tab-donations"),
        title: "Gifts toward it",
        body: "Click the Gifts toward it tab.",
        placement: "bottom",
      },
      {
        targetSelector: T("forge-related-add"),
        title: "Add a gift",
        body: "Click Add a gift. The form opens with this pledge's donor and today's date filled in.",
        placement: "left",
      },
      {
        targetSelector: FIELD("pledge_id"),
        title: "Toward pledge",
        body: "Already set to this pledge. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: T("forge-form-cancel"),
        title: "Save or cancel",
        body: "For a real gift you would type the Amount and press Create Donation, and Still owed goes down. For this practice, press Cancel.",
        placement: "top",
      },
    ],
  },
  [hestiaKey("recurring")]: {
    title: "Recurring Gifts: standing gifts",
    body:
      "Fundraising > Recurring Gifts lists each standing gift, when it next runs, and any that have failed so you can follow up.",
    onPage: listStops("Recurring Gifts", "Recurring Gift"),
  },
  [hestiaKey("funds")]: {
    title: "Funds: where gifts are designated",
    body:
      "Fundraising > Funds is each fund (General, Building fund...) and whether donors restricted it. Open a fund to see every gift designated to it.",
    onPage: listStops("Funds", "Fund"),
  },
  [hestiaKey("acknowledgements")]: {
    title: "Acknowledgements: thank-you letters and receipts",
    body:
      "Fundraising > Acknowledgements lists the gifts still to be thanked and issues the written acknowledgements donors use as their tax receipt, one per gift or one annual statement per donor, with the wording from Settings > Organization Setup > Receipt wording.",
    onPage: [
      { title: "What is still owed a thank-you", body: "Outstanding counts the gifts with no acknowledgement yet; Required by law, the single gifts of $250 or more; Quid pro quo, the gifts over $75 where the donor received something.", targetSelector: T("forge-ack-counts"), placement: "bottom" },
      { title: "Issue acknowledgements", body: "Type the Tax year, pick One per gift or One annual statement per donor, and press Preview to read the exact wording. Issue gives each one its receipt number.", targetSelector: T("forge-ack-issue-card"), placement: "bottom" },
      { title: "Issued", body: "Every acknowledgement issued, with its number. View reads it, PDF downloads it for the donor. With emailing on, one for a donor with an email address waits under Waiting to send until someone presses Send.", targetSelector: T("forge-ack-issued"), placement: "top" },
    ],
    /* The practice never presses Issue: an issued acknowledgement takes a real receipt number and cannot be taken
       back (20 Nov 2026, D-HESTIA-IDA-MERGE-AND-TAX-RECEIPT). */
    doIt: [
      { targetSelector: T("forge-ack-year"), title: "Tax year", body: "Type the tax year, for example this year. Click Next.", placement: "bottom", advance: "next" },
      { targetSelector: T("forge-ack-kind"), title: "Kind", body: "Pick One per gift, or One annual statement per donor. Click Next.", placement: "bottom", advance: "next" },
      { targetSelector: T("forge-ack-preview"), title: "Preview", body: "Click Preview. It shows the exact wording below and issues nothing. It may instead say what to fill in first (the legal name and EIN, under Settings > Organization Setup > Legal identity) or Nothing outstanding for that year.", placement: "bottom" },
      { targetSelector: T("forge-ack-issue"), title: "Issue is the real step", body: "Read the preview below (or the line at the top saying what to fill in first). Issue gives each acknowledgement its receipt number and cannot be taken back, so this practice never presses it. Click Next.", placement: "bottom", advance: "next" },
      { targetSelector: T("forge-ack-issued"), title: "Issued", body: "Issued acknowledgements land here: View reads one, PDF downloads it for the donor. Click Next to finish.", placement: "top", advance: "next" },
    ],
  },

  // Grants
  [hestiaKey("funders")]: {
    title: "Funders: foundations and grantors",
    body:
      "Grants > Funders is each foundation or grantor you apply to. Open a funder to see every application you made to them.",
    onPage: listStops("Funders", "Funder"),
  },
  [hestiaKey("applications")]: {
    title: "Funding Applications: what you applied for",
    body:
      "Grants > Funding Applications lists each application: the funder, the amount, the status and when its report is due.",
    onPage: [...listStops("Funding Applications", "Funding Application"), nameLinkStop],
    /* Self Guided (rel/hestia-1119, 13 Nov 2026): main's Help gives every topic
       one; it ends on Cancel, so practice records no application. */
    doIt: [
      {
        targetSelector: T("forge-list-new"),
        title: "Start an application",
        body: "Click New Funding Application.",
        placement: "bottom",
      },
      {
        targetSelector: FIELD("funder_id"),
        title: "Funder",
        body: "Type part of the funder's name and pick them. A funder not on the list is added first under Grants > Funders. Click Next.",
        placement: "right",
        advance: "next",
      },
      {
        targetSelector: FIELD("amount_applied_for"),
        title: "Applied for",
        body: "Type the amount you asked for. Awarded is filled in when the funder decides. Click Next.",
        placement: "bottom",
        advance: "next",
      },
      {
        targetSelector: FIELD("reporting_due_date"),
        title: "Reporting due",
        body: "The date your report to the funder is due. Click Next.",
        placement: "top",
        advance: "next",
      },
      {
        targetSelector: T("forge-form-cancel"),
        title: "Save or cancel",
        body: "For a real application you would press Create Funding Application. For this practice, press Cancel and nothing is recorded.",
        placement: "top",
      },
    ],
  },

  // Contacts
  [hestiaKey("people")]: {
    title: "People: one record per person or organization",
    body:
      "Contacts > People holds everyone once: donors, volunteers, clients, board members. Each row says what the person is: Donor, Volunteer, Client, or more than one. Open a person to see their donations and pledges.",
    onPage: [
      ...listStops("People", "Person"),
      {
        title: "Who is a donor, a volunteer, a client",
        body: "Press a chip to show only Donors, Volunteers, Clients, or the people in more than one role. The tags are decided by the records: a gift or pledge makes a Donor, a volunteer record a Volunteer, a client record a Client. An archived record shows as past. The counts above use the same rule.",
        targetSelector: T("forge-role-chips"),
        placement: "bottom" as const,
      },
      {
        title: "The same person twice: Merge…",
        body: "Open one of the two records and press Merge…. Pick the other record, choose which one you keep, and Preview the merge lists everything that moves before anything changes. Merge these records archives the other one and moves its gifts, pledges, roles and notes to the one you kept.",
        targetSelector: T("forge-row-open"),
        placement: "left" as const,
      },
    ],
    /* The practice stops on the preview: it never presses Merge these records, and Cancel closes with nothing
       changed (20 Nov 2026, D-HESTIA-IDA-MERGE-AND-TAX-RECEIPT). */
    doIt: [
      { targetSelector: T("forge-row-open"), title: "Open a person", body: "Click Open on any person.", placement: "left" },
      { targetSelector: T("forge-record-merge"), title: "Merge…", body: "Click Merge… at the top of the record.", placement: "bottom", waitForMs: 6000 },
      { targetSelector: T("forge-merge-other"), title: "The other record", body: "Type part of the other person's name and pick them. Then click Next.", placement: "bottom", waitForMs: 6000, advance: "next" },
      { targetSelector: T("forge-merge-keep"), title: "Which record do you keep?", body: "Choose the record you are looking at, or the other one. Click Next.", placement: "top", advance: "next" },
      { targetSelector: T("forge-merge-preview"), title: "Preview the merge", body: "Click Preview the merge. It writes nothing.", placement: "top" },
      { targetSelector: T("forge-merge-check"), title: "Check the merge", body: "This lists every gift, pledge, role, record and note that moves, what stays and why, and the blanks filled in. For a real merge you would press Merge these records. Click Next.", placement: "bottom", waitForMs: 8000, advance: "next" },
      { targetSelector: T("forge-merge-back"), title: "Back", body: "For this practice, click Back.", placement: "top" },
      { targetSelector: T("forge-merge-cancel"), title: "Cancel", body: "Click Cancel. Nothing was merged.", placement: "top" },
    ],
  },
  [hestiaKey("volunteers")]: {
    title: "Volunteers: people who give their time",
    body:
      "Contacts > Volunteers lists your volunteers. With volunteer hours on, each has an Hours tab where hours are added for one day or several days at once.",
    onPage: [
      ...listStops("Volunteers", "Volunteer"),
      {
        title: "Add hours: One day or Several days",
        body:
          "Open a volunteer, click the Hours tab, then Add hours. One day is one entry. Several days takes a From and To date, ticks the weekdays, and saves one entry per day.",
        targetSelector: T("forge-row-open"),
        placement: "left",
      },
    ],
    doIt: [
      {
        targetSelector: T("forge-row-open"),
        title: "Open a volunteer",
        body: "Click Open on any volunteer.",
        placement: "left",
      },
      {
        targetSelector: T("forge-record-tab-volunteer_hours"),
        title: "Hours",
        body: "Click the Hours tab. (No Hours tab? An administrator turns on Volunteer hours in Settings > Customize > Features.)",
        placement: "bottom",
        waitForMs: 6000,
      },
      {
        targetSelector: T("forge-related-add"),
        title: "Add hours",
        body: "Click Add hours.",
        placement: "left",
      },
      {
        targetSelector: T("forge-hours-mode"),
        title: "One day or Several days",
        body: "Pick One day for a single entry, or Several days to enter a run of days at once, then click Next.",
        placement: "right", // below it hid the date boxes it asks you to fill (clicked 13 Nov)
        advance: "next",
      },
      {
        /* At the buttons it names; it sat on the One day / Several days
           switch (clicked 13 Nov). Both forms draw forge-form-cancel. */
        targetSelector: T("forge-form-cancel"),
        title: "Save",
        body: "Fill in the boxes (the date and hours, or From, To, the weekdays and the hours each day). Then Create Hours entry (Create N Hours entries for several days) records them, or Cancel leaves with nothing saved. Click Next to finish.",
        placement: "left",
        advance: "next",
      },
    ],
  },
  [hestiaKey("providers")]: {
    title: "Providers: who delivers services",
    body:
      "Contacts > Providers is each vendor that delivers services to your clients. Open one to see the services they delivered.",
    onPage: listStops("Providers", "Provider"),
  },

  // Settings
  [hestiaKey("setup")]: {
    title: "Organization Setup: the details everything depends on",
    body:
      "Settings > Organization Setup lists its sections on the left in three groups: Your organization, Clients and intake, and Money. Pick one; only that section shows, and it saves on its own button. Intake requests comes with HESTIA Premium; Receipt wording and Taking donations come with HESTIA Pro. On a lower plan the section says Not in your plan.",
    onPage: [
      {
        title: "The sections and their status",
        body:
          "Your organization (Legal identity, Fiscal year and time zone, Receipt wording), Clients and intake (What your forms ask, Intake requests, Yearly assistance limit) and Money (Taking donations, Financial statements). The status beside each says whether it is done.",
        targetSelector: T("forge-setup-sections"),
        placement: "right",
      },
    ],
    doIt: [
      {
        targetSelector: T("forge-setup-row-legal"),
        title: "Legal identity",
        body: "Click Legal identity.",
        placement: "right",
      },
      {
        targetSelector: T("forge-setup-save-legal"),
        title: "Fill it in and save",
        body: "Check Legal name and EIN exactly as on your IRS letter (receipts need both). Press Save legal identity to keep a change, then click Next.",
        placement: "top", // left of the button it covered the boxes it asks you to check (clicked 13 Nov)
        advance: "next",
      },
      {
        targetSelector: T("forge-setup-row-donate"),
        title: "Taking donations",
        body: "Click Taking donations.",
        placement: "right",
      },
      {
        targetSelector: T("forge-setup-fee"),
        title: "Connected, and our fee",
        body: "Connected means gifts can be taken online. Our fee is $0.05 per gift, on every plan. Click Next.",
        placement: "bottom",
        advance: "next",
      },
      {
        targetSelector: T("forge-setup-charity"),
        title: "The charity rate",
        body: "Your organization applies for the lower charity rate itself; the steps are written here. Once you hear back, press the matching Mark button. Click Next to finish.",
        placement: "top",
        advance: "next",
      },
    ],
  },
  [hestiaKey("customize")]: {
    title: "Customize: your lists, fields and names",
    body:
      "Settings > Customize sets your own dropdown lists, your own fields, what you call each record, and which features are on (Board review, Volunteer hours, Documents and more). A feature that belongs to a higher plan shows locked, with the plan that has it and a See HESTIA plans link.",
  },
  /* FORGE Plan & Pricing (approved 19 Nov 2026, walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html): Settings' last row.
     The practice only points: Upgrade, Move down, Add and Tell me when it's ready change a real plan or save a
     real ask, so every Self Guided step is Next and none presses them. */
  [hestiaKey("plans")]: {
    title: "Plan & Pricing: your HESTIA plan",
    body:
      "Settings > Plan & Pricing opens FORGE Plan & Pricing on HESTIA: your plan, your staff users, the three plans with their prices and what each adds, and the button that moves you up or down. The buttons at the top pick the custom software; See our other custom software solutions shows the rest.",
    onPage: [
      { title: "Your custom software", body: "One button for each FORGE software your organization has, HESTIA first. Pressing another one switches the page to its plans. See our other custom software solutions shows IDA Visual Analytics & Custom Reports, FORGE Database and Custom Data Solutions.", targetSelector: T("forge-plans-picker"), placement: "bottom" },
      { title: "Live usage", body: "Staff users signed in or invited, against what your plan includes (Standard 5, Pro 10, Premium 25, plus any extra staff users). Volunteers are free and never count.", targetSelector: T("forge-plans-usage"), placement: "bottom", whenMissing: "Live usage shows once your organization has HESTIA." },
      { title: "Choose your plan", body: "Standard, Pro and Premium with the price a month. Your plan is marked Current plan. Opened from a locked page, the plan that has it is chosen and marked, for example Has Fundraising.", targetSelector: T("forge-plans-tiers"), placement: "bottom" },
      { title: "What the plan includes", body: "What the chosen plan adds over the one below it. See full feature comparison lists every feature against the three plans.", targetSelector: T("forge-plans-included"), placement: "top" },
      { title: "Your plan", body: "Monthly or Annual (10% less), what you pay now, the new plan and the new total, with your discount if your organization has one. Moving up starts now and you pay only the difference this month; moving down happens on your renewal date and lists what locks then. Nothing is ever deleted.", targetSelector: T("forge-plans-your-plan"), placement: "left" },
      { title: "Extra staff users", body: "A monthly price each, on any HESTIA plan; the page shows it. When they can be bought in the app, set how many with + and press Add: you see the price before anything is charged. While it says Not for sale in the app yet there is no counter: contact us and we add them for you.", targetSelector: T("forge-plans-extra-staff"), placement: "top", whenMissing: "Extra staff users show once your organization has HESTIA." },
    ],
    doIt: [
      { targetSelector: T("forge-plans-picker"), title: "Pick the software", body: "These buttons pick the custom software whose plans you see. HESTIA is picked. Click Next.", placement: "bottom", advance: "next" },
      { targetSelector: T("forge-plans-tiers"), title: "Pick a plan", body: "Click Pro or Premium to see what it adds and its price. Then click Next.", placement: "bottom", advance: "next" },
      { targetSelector: T("forge-plans-compare"), title: "Compare every feature", body: "See full feature comparison lists every feature against Standard, Pro and Premium. Click Next.", placement: "left", advance: "next" },
      { targetSelector: T("forge-plans-your-plan"), title: "The button is your step", body: "Upgrade starts now and you pay the difference; Move down waits for your renewal date. This practice never presses it. Click Next.", placement: "left", advance: "next" },
      { targetSelector: T("forge-plans-other"), title: "Your other options", body: "See our other custom software solutions shows the software you do not have yet, with Tell me when it's ready and Book a discovery call. Click Next to finish.", placement: "bottom", advance: "next" },
    ],
  },
  [hestiaKey("roles")]: {
    title: "Roles: who can do what",
    body:
      "Settings > Roles says what each role can do and who is in your organization. It also sets what board members see in Reports.",
    onPage: [
      {
        title: "What board members see in Reports",
        body:
          "Tick the dashboards and reports board members may open. Unticking an area hides its dashboard and every report in it. Demographics is never shown to board members. Changes save as you make them.",
        targetSelector: T("forge-board-reports"),
        placement: "top",
      },
    ],
  },
});

/** How people ask for each HESTIA page (Ask ARGUS matches these; journeys/index.ts searchJourneySteps). */
export const HESTIA_KEYWORDS: Record<string, string[]> = {
  [hestiaKey("")]: ["hestia overview", "hestia dashboard", "waiting for the board"],
  [hestiaKey("reports")]: ["hestia reports", "nonprofit reports", "board summary", "scheduled emails", "email a report", "doing well", "focus on", "export a report", "all reports"],
  [hestiaKey("intake")]: ["intake", "request for help", "intake request"],
  [hestiaKey("clients")]: ["add a client", "new client", "clients"],
  [hestiaKey("assistance")]: ["assistance", "award", "pending approval"],
  [hestiaKey("services")]: ["new service", "units of service", "total units", "unit of measure"],
  [hestiaKey("board-review")]: ["board review", "start a review", "board approval", "board meeting"],
  [hestiaKey("donations")]: ["record a donation", "new donation", "record a gift", "gift fund", "assign gift to fund", "building fund", "toward pledge"],
  [hestiaKey("campaigns")]: ["campaign", "appeal", "fundraising event"],
  [hestiaKey("pledges")]: ["pledge", "paid so far", "still owed", "gifts toward it", "add a gift to a pledge"],
  [hestiaKey("recurring")]: ["recurring gift", "monthly gift", "failed gift"],
  [hestiaKey("funds")]: ["funds", "restricted fund", "split a gift"],
  [hestiaKey("acknowledgements")]: ["acknowledgement", "thank you letter", "donation receipt", "tax receipt", "giving statement"],
  [hestiaKey("funders")]: ["funder", "foundation", "grantor"],
  [hestiaKey("applications")]: ["funding application", "grant application", "apply for a grant"],
  [hestiaKey("people")]: ["donor", "people", "board member", "merge duplicate people"],
  [hestiaKey("volunteers")]: ["volunteer hours", "add hours", "several days", "log volunteer hours"],
  [hestiaKey("providers")]: ["provider", "vendor"],
  [hestiaKey("setup")]: ["organization setup", "legal name", "ein", "taking donations", "charity rate", "our fee"],
  [hestiaKey("customize")]: ["customize hestia", "dropdown list", "turn on board review", "turn on volunteer hours"],
  [hestiaKey("roles")]: ["hestia roles", "what board members see", "board members reports"],
  [hestiaKey("plans")]: ["hestia plan", "change my hestia plan", "upgrade hestia", "move down hestia", "forge plan and pricing", "hestia extra staff users", "see hestia plans"],
};

/** The FORGE journey's steps with HESTIA's ways of asking added (forgeJourney.ts). */
export function withHestiaKeywords(steps: JourneyStep[]): JourneyStep[] {
  return steps.map((s) => {
    const extra = HESTIA_KEYWORDS[s.id.replace(/^forge\./, "")];
    return extra ? { ...s, keywords: [...(s.keywords ?? []), ...extra] } : s;
  });
}
