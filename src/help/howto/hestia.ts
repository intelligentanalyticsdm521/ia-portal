// help/howto/hestia.ts - HESTIA's How To documents (Gate B, 13 Nov 2026): the
// full walkthrough as plain steps, also the video script, one per HESTIA menu
// section, plus the basics. Written on feat/hestia-phase3 (as
// journeys/content/hestiaHowTo.ts) and moved here at rel/hestia-1119, where
// main's Help page, How To page, help index and Ask IDA read them.
//
// Help group "forge". Their menu paths start at HESTIA, the software picked at
// the top of the Custom Software menu ("HESTIA → Contacts → People");
// scripts/gen-help-index.mjs menuTree() reads that menu from forgeSoftware.ts,
// and test/help-topics.test.mjs plus test/forge-hestia-tutorials.test.mjs check
// every path and every Tour / Self Guided id.
//
// 17 Nov 2026 (the HESTIA plan ladder): each document says which plan has what ("Your plan"), in the words of
// pages/forge/hestiaPlanLadder.json; test/forge-hestia-tutorials.test.mjs holds the two together. Prices are
// on FORGE Plan & Pricing only (19 Nov 2026: the lock card says none), never written here.
//
// Plain words, American spelling, never the word "tenant". Money is never
// moved as practice: where a button records a gift, the steps say what it does.
import { screenRoute } from "../../pages/forge/forgeSoftware";
import type { HelpTopic } from "./types";

const R = (p: string) => screenRoute("hestia", p);
const S = (p: string) => `forge.forge_hestia_${p || "overview"}`;
const UPDATED = "2026-11-17";

export const HESTIA_HOWTO: readonly HelpTopic[] = Object.freeze([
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
    updated: "2026-11-29",
    sections: [
      {
        heading: "What HESTIA is",
        asks: ["what does hestia keep track of", "software for a non-profit", "charity case management software", "what is hestia for", "clients gifts grants and volunteers in one place"],
        text: [
          "HESTIA keeps your clients, the assistance and services you give them, your gifts and pledges, your grants, and your volunteers in one place, with reports for your staff and your board.",
        ],
      },
      {
        heading: "Steps",
        asks: ["find my way around hestia", "where is hestia in the menu", "open custom software", "hestia menu sections", "hestia non-profit box at the top of the menu", "switch to another piece of software", "tiles on the hestia overview", "what does open do on a hestia list", "a record opens as a window over the page", "search box in a hestia form", "where is integrations in hestia", "where are intake clients and assistance in the menu", "close a record window"],
        steps: [
          "Open Custom Software from the left rail. The box at the top of the menu reads HESTIA, Non-Profit. If your organization has more than one piece of software, click the box and pick the one you want.",
          "Below the box the menu has six sections: Home (Overview, Reports), Programs (Intake, Clients, Assistance, Services, Board review), Fundraising (Donations, Campaigns, Pledges, Recurring Gifts, Funds, Acknowledgements), Grants (Funders, Funding Applications), Contacts (People, Volunteers, Providers) and Settings (Organization Setup, Customize, Roles). Integrations sits under the line at the bottom.",
          "Open HESTIA → Home → Overview. Each tile counts something (clients, active assistance, gifts) and opens the records behind it.",
          "On any list, Open shows a record as a window over the page; a linked name (a client, a donor) opens that record on top too. Close it and you are back where you were.",
          "In a form, a search box (Client, Donor, Fund) lists matches as you type; click anywhere else and the list closes.",
        ],
      },
      {
        // PBP-57 (28 Nov 2026 decisions, Wave 7): Export CSV, Import and Bulk add moved into the list header's More.
        heading: "Steps: export a list, import a file or add many at once (More)",
        asks: ["where is export csv in hestia", "export my hestia clients to a spreadsheet", "import a csv into hestia", "bulk add volunteers", "add many funders at once", "where did the import button go", "more button on a hestia list"],
        steps: [
          "Open the list (for example HESTIA → Grants → Funders). The header has More and the dark + New button (New Funder) at the right.",
          "Press More: Export CSV writes the list as a spreadsheet file, with the search and filters you set (it says Preparing… while the file is made, and is grey while the list is empty).",
          "Import (in More) opens Import with Choose a file: bring a spreadsheet in. Nothing is saved until you press Import.",
          "Bulk add (in More) opens a grid: Tab across the fields, Tab on the last one starts a new row, and a block pasted from Excel fills in. Nothing saves until you press Save.",
          "Import and Bulk add show only for people whose role may add records many at once.",
        ],
      },
      {
        heading: "Your plan",
        asks: ["hestia menu row has a small lock", "a hestia page says not in your plan", "which hestia plan do i need for a page", "three hestia plans standard pro and premium", "see hestia plans button in hestia", "view plans button in hestia", "who can change our hestia plan", "where do i change my hestia plan"],
        text: [
          "HESTIA has three plans: Standard, Pro and Premium. Every plan has Home (Overview, Reports, the Board summary), Programs (Clients, Assistance, Services), Grants, Volunteers, Providers, Organization Setup and Customize.",
          "HESTIA Pro adds Fundraising (Donations, Campaigns, Pledges, Recurring Gifts, Funds, Acknowledgements, and the fundraising reports), People with merging (under Contacts), Board review, Scheduled report emails and Email acknowledgements to donors.",
          "HESTIA Premium adds Intake (under Programs) and Roles (under Settings).",
          "On a plan without it, the menu row stays where it is with a small lock, and the page says Not in your plan with the plan that has it and a See HESTIA plans button (no price on the page). See HESTIA plans opens FORGE Plan & Pricing with the plan that has it chosen; an administrator moves up there in a couple of clicks (also HESTIA → Settings → Plan & Pricing).",
        ],
      },
      {
        heading: "Good to know",
        asks: ["intake is not in my hestia menu", "the hestia menu uses different names than the guide", "we renamed a record type", "why are some hestia menu rows missing", "change the names on the hestia menu", "the menu calls our clients something else", "turn on intake and board review in the menu"],
        text: [
          "Intake and Board review show in the menu only once your organization turns them on (HESTIA → Settings → Organization Setup → Intake requests, and HESTIA → Settings → Customize → Features).",
          "If your organization renamed a record type under HESTIA → Settings → Customize, the menu uses your names.",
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
        asks: ["hestia reports tabs", "period and compare to in hestia", "filter the hestia dashboard by county program or fund", "reset the hestia dashboard", "click a bar to filter the hestia page", "showing chip and clear", "doing well and focus on in hestia", "find a report in hestia", "sort a hestia report", "search this table in hestia", "export a hestia report to csv excel or pdf", "email on a schedule button", "scheduled emails list", "board summary button", "print a one-page summary for my board", "send a report to people every month", "money and compliance dashboard", "open the report behind a tile"],
        steps: [
          "Open HESTIA → Home → Reports. The tabs across the top are Overview, Programs, Fundraising, Grants, Money & compliance and All reports.",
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
        heading: "Your plan",
        asks: ["is hestia reports on every plan", "fundraising tab has a lock in reports", "hestia scheduled emails need pro", "hestia scheduled emails button says they are turned off", "acknowledgements outstanding report is locked", "which plan has the fundraising dashboard"],
        text: [
          "Reports is on every HESTIA plan: the Overview, Programs, Grants and Money & compliance dashboards, their reports, the downloads and the Board summary.",
          "The Fundraising dashboard and its reports (and Acknowledgements outstanding, under Money & compliance) come with HESTIA Pro. On HESTIA Standard the Fundraising tab and those reports stay listed with a small lock; opening one says Not in your plan, with the plan that has it and a See HESTIA plans button.",
          "Scheduled emails come with HESTIA Pro. On HESTIA Standard the Scheduled emails button says Part of HESTIA Pro, with a See HESTIA plans link. On a plan that has them, while the switch is off under HESTIA → Settings → Customize → Features, it says they are turned off and who can turn them on.",
        ],
      },
      {
        heading: "Good to know",
        asks: ["no email on a schedule button", "turn on scheduled report emails", "a board member cant see a report", "which reports do board members see", "email on a schedule is missing in hestia reports", "switch on emailing hestia reports on a schedule"],
        text: [
          "Email on a schedule shows once Scheduled report emails is turned on under HESTIA → Settings → Customize → Features.",
          "Board members see only the dashboards and reports ticked under HESTIA → Settings → Roles → What board members see in Reports.",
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
    asks: ["add a client to a program", "record a service", "units of service", "board review", "waiting for the board", "start a board review"],
    minutes: 7,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: clients and assistance",
        asks: ["add a client", "new client button", "create client", "record assistance for a client", "new assistance button", "an award set to pending approval", "waiting for the board on an award", "a clients assistance services and outcomes tabs", "log help we committed to someone", "enter a new person we serve", "see a clients notes and history"],
        steps: [
          "Open HESTIA → Programs → Clients and press New Client. Fill in the form and press Create Client.",
          "Open a client to see their Assistance, Services and Outcomes tabs, Notes and History, in a window over the list.",
          "Open HESTIA → Programs → Assistance and press New Assistance to record what you committed to a client. An award set to Pending Approval waits for your board when board review is on, and its Overview says Waiting for the board with a link to HESTIA → Programs → Board review.",
        ],
      },
      {
        heading: "Steps: services and units",
        open: { label: "Open Services", route: "/app/services/forge_services" },
        asks: ["record a service with units", "new service button", "total units", "unit of measure", "hours visits or nights", "it says a unit is required", "pick the provider type and status", "log a service a client received", "create service", "how much service was delivered"],
        steps: [
          "Open HESTIA → Programs → Services and press New Service.",
          "In Client, type part of the name and pick the client; the list closes when you click away. Pick the Provider, Type and Status.",
          "Total units is how much was delivered (a number, for example 4 or 2.5) and Unit of measure is what it counts (hours, visits, nights). Once Total units has a number, a unit is required.",
          "Press Create Service.",
        ],
      },
      {
        heading: "Steps: board review",
        asks: ["start a board review", "awards waiting for the board", "start a review with these", "untick an award for this meeting", "title and meeting date", "record the boards decision on each award", "waiting for the board tile", "board reviews list", "take awards to the board meeting", "apply the boards decisions in one step"],
        steps: [
          "Open HESTIA → Programs → Board review. Waiting for the board (N) lists every award set to Pending Approval that is not on a review yet; HESTIA → Home → Overview has a Waiting for the board tile with the same count.",
          "Untick any award you are not taking to this meeting.",
          "Fill in Title and Meeting date and press the start button (Start a review with these N when awards are ticked, Start review when none are). The review appears under Board reviews, where you record the board's decision on each award and apply them all in one step.",
        ],
      },
      {
        heading: "Your plan",
        asks: ["are clients and services on every hestia plan", "which plan has board review", "which plan has intake", "assigned to field and my clients box", "board review row has a lock"],
        text: [
          "Clients, Assistance and Services are on every HESTIA plan, with the Assigned to field and the My clients box.",
          "Board review comes with HESTIA Pro, and Intake with HESTIA Premium. On a plan without it, the menu row stays where it is with a small lock, and the page says Not in your plan with the plan that has it and a See HESTIA plans button (no price on the page). See HESTIA plans opens FORGE Plan & Pricing with the plan that has it chosen; an administrator moves up there in a couple of clicks (also HESTIA → Settings → Plan & Pricing).",
        ],
      },
      {
        heading: "Good to know",
        asks: ["total units is not on my service form", "turn on record units of service", "board review is not showing under programs", "intake is not showing under programs", "who turns on board review", "switch on intake requests for programs", "units of service are missing from the service form", "turn on board review for our programs"],
        text: [
          "Total units and Unit of measure show once HESTIA → Settings → Organization Setup → What your forms ask → Record units of service is on.",
          "Board review shows in the menu once an administrator turns it on in HESTIA → Settings → Customize → Features. Intake shows once HESTIA → Settings → Organization Setup → Intake requests is on.",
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
    selfGuided: [S("donations"), S("pledges"), S("acknowledgements")],
    asks: ["record a donation", "assign a gift to a fund", "building fund", "pay toward a pledge", "how much is still owed on a pledge", "split a gift across funds"],
    minutes: 7,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: a gift",
        asks: ["record a donation", "new donation button", "enter a gift", "toward pledge box", "pick the fund for a gift", "split a gift across funds", "funds tab on a gift", "create donation", "log a check from a donor", "why are no pledges offered on a gift", "received and amount", "does a gift count toward its campaign"],
        steps: [
          "Open HESTIA → Fundraising → Donations and press New Donation.",
          "In Donor, type part of the name and pick the person. Fill in Received and Amount.",
          "Toward pledge: if the gift pays down a pledge, pick it. Only this donor's pledges are offered, so pick the donor first.",
          "Fund: pick the fund the whole gift goes to (for example Building fund). To split one gift across several funds, save it, open it and use its Funds tab; the form then says the gift is split and points to that tab.",
          "Press Create Donation. The gift now counts toward its fund, its campaign and its pledge.",
        ],
      },
      {
        heading: "Steps: a pledge",
        open: { label: "Open Pledges", route: "/app/services/forge_pledges" },
        asks: ["see what is still owed on a pledge", "pledged paid so far and still owed", "gifts toward it tab", "add a gift to a pledge", "record a pledge payment", "how much has a donor paid on their pledge", "open a pledge", "a donor promised money over time"],
        steps: [
          "Open HESTIA → Fundraising → Pledges. Each pledge shows Pledged, Paid so far and Still owed.",
          "Open a pledge. Its Overview shows Paid so far and Still owed, worked out from the gifts toward it.",
          "Click the Gifts toward it tab to see those gifts. Add a gift opens a gift form with this pledge's donor, this pledge and today's date filled in; type the Amount and press Create Donation, and Still owed goes down.",
        ],
      },
      {
        heading: "Steps: thank a donor (the tax receipt)",
        open: { label: "Open Acknowledgements", route: "/app/services/forge_receipts" },
        asks: ["send a donor their tax receipt", "donor tax receipt", "give a donor a receipt for their gift", "year end giving statement", "annual giving statement for each donor", "issue acknowledgements", "receipt number for a gift", "which gifts need a written acknowledgement", "gifts of 250 or more need an acknowledgement", "outstanding and required by law", "one per gift or one annual statement", "download the acknowledgement as a pdf", "a donation receipt as a pdf", "email the acknowledgement to the donor", "waiting to send list", "preview the acknowledgement wording"],
        steps: [
          "Open HESTIA → Fundraising → Acknowledgements. Outstanding counts the gifts with no acknowledgement yet; Required by law, the single gifts large enough that the law asks for a written acknowledgement; Quid pro quo, the gifts where the donor received something in return. The Outstanding list below names each gift and when it is needed by.",
          "Under Issue acknowledgements, type the Tax year and pick the Kind: One per gift, or One annual statement per donor.",
          "Press Preview and read the exact wording, from HESTIA → Settings → Organization Setup → Receipt wording. Preview issues nothing and uses no receipt number.",
          "Press Issue. Each acknowledgement gets its own receipt number (R-2026-00001, R-2026-00002 ...) and moves to the Issued list; it cannot be taken back.",
          "In Issued, press View to read one or PDF to download it for the donor. With Email acknowledgements to donors on, an issued one for a donor with an email address waits under Waiting to send (or press Add to Waiting to send) until someone presses Send.",
        ],
      },
      {
        heading: "Your plan",
        asks: ["fundraising rows have a lock", "donations says not in your plan", "which plan takes donations online", "is fundraising on hestia standard", "do i need hestia pro for pledges and funds"],
        text: [
          "Fundraising comes with HESTIA Pro and HESTIA Premium: Donations, Campaigns, Pledges, Recurring Gifts, Funds and Acknowledgements, the fundraising reports, and taking donations online.",
          "On HESTIA Standard the six Fundraising rows stay in the menu with a small lock. Each page says Not in your plan: Fundraising comes with HESTIA Pro and Premium, with a See HESTIA plans button. See HESTIA plans opens FORGE Plan & Pricing with the plan that has it chosen; an administrator moves up there in a couple of clicks (also HESTIA → Settings → Plan & Pricing).",
        ],
      },
      {
        heading: "Good to know",
        asks: ["does the practice record a real gift", "send thank-you letters to donors", "where is the thank-you letter wording", "where do acknowledgements get sent from", "receipt wording for letters"],
        text: [
          "The Self Guided practice for gifts and pledges stops at Cancel, so no gift is recorded while you learn.",
          "Thank-you letters are sent from HESTIA → Fundraising → Acknowledgements, with the wording from HESTIA → Settings → Organization Setup → Receipt wording.",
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
    selfGuided: [S("applications")],
    asks: ["add a funder", "grant application", "funding application", "when is the grant report due"],
    minutes: 3,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps",
        open: { label: "Open Funders", route: "/app/services/forge_funders" },
        asks: ["add a funder", "new funder button", "add a foundation or grantor", "new funding application", "record a grant application", "create funding application", "see every application we made to a funder", "track a grant we applied for", "pick the funder amount status and dates", "we applied to a foundation"],
        steps: [
          "Open HESTIA → Grants → Funders and press New Funder to add a foundation or grantor.",
          "Open HESTIA → Grants → Funding Applications and press New Funding Application. Pick the Funder, then fill in the amount, status and dates. Press Create Funding Application.",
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
    selfGuided: [S("volunteers"), S("people")],
    asks: ["log volunteer hours", "add hours for several days", "add a donor", "add a provider", "who is a donor and a volunteer", "donors who were also clients"],
    minutes: 4,
    updated: UPDATED,
    sections: [
      {
        heading: "Steps: who is a donor, a volunteer, a client",
        open: { label: "Open People", route: "/app/services/forge_people" },
        asks: ["roles column on people", "donors volunteers and clients chips", "more than one role chip", "show everyone again", "also on record as", "open client and open volunteer", "how does someone become a donor", "do i type in a persons role", "people by role report", "donors who were also helped", "an archived record shows as past", "see a persons gifts", "list of all our donors"],
        steps: [
          "Open HESTIA → Contacts → People. The Roles column tags each person Donor, Volunteer or Client; the counts above say how many of each, and how many are in more than one role.",
          "Press a chip (Donors, Volunteers, Clients, More than one role) to show only those people. Everyone shows them all again.",
          "Open a person. Their tags sit under the name, and Also on record as lists their other records: Open client and Open volunteer open that record on top; Donations tab shows their gifts.",
          "Nothing is typed: a gift or pledge makes a Donor, a volunteer record a Volunteer, a client record a Client. An archived client or volunteer record shows as past.",
          "For the whole list in a report: open HESTIA → Home → Reports, the Programs tab, then People by role. Filter Roles to Donor, Client for donors who were also helped; export it as CSV, Excel or PDF.",
        ],
      },
      {
        heading: "Steps: merge two records of the same person",
        open: { label: "Open People", route: "/app/services/forge_people" },
        asks: ["merge two duplicate people", "merge duplicate people", "merge two records of the same person", "the same person is in twice", "join two records into one", "merge button on a person", "which record do i keep when merging", "combine two donor records", "a donor was entered twice", "preview the merge", "merge these records button", "what happens to the record i do not keep", "undo a merge or find the archived record"],
        steps: [
          "Open HESTIA → Contacts → People and click Open on one of the two records.",
          "Press Merge… at the top of the record. In The other record, type part of the other person's name and pick them.",
          "Under Which record do you keep?, choose Keep (the record you are looking at) or Keep the other record.",
          "Press Preview the merge. It lists every gift, pledge, role, client and volunteer record and note that will move to the record you keep, anything that stays with the other one and why, and the blanks it fills in. Nothing has changed yet; Back goes back to the choice.",
          "Press Merge these records. The other record is archived and everything on it is now on the one you kept; its History lists what moved. The archived record is found with Show archived on the People list.",
        ],
      },
      {
        heading: "Steps: volunteer hours",
        asks: ["log volunteer hours", "add hours button", "hours tab on a volunteer", "one day or several days", "add hours for several days at once", "tick the weekdays", "create hours entry", "enter a week of volunteer time", "record the time a volunteer gave", "from and to dates for hours"],
        steps: [
          "Open HESTIA → Contacts → Volunteers and click Open on a volunteer.",
          "Click the Hours tab, then Add hours.",
          "Pick One day for a single entry: fill in the date and hours, then press Create Hours entry.",
          "Or pick Several days: fill in From and To, tick the weekdays (Mon to Fri are ticked), and the hours each day. Check the list of days it makes, then press Create N Hours entries; one entry is saved per day.",
        ],
      },
      {
        heading: "Your plan",
        asks: ["are volunteers and providers on every plan", "people row has a lock", "which plan has people", "which plan has merging people", "people to review tile"],
        text: [
          "Volunteers and Providers are on every HESTIA plan. People, and merging two records of the same person, come with HESTIA Pro.",
          "On HESTIA Standard the People row stays in the menu with a small lock, and the page says Not in your plan with a See HESTIA plans button. The People to review tile on the Overview still counts them.",
        ],
      },
      {
        heading: "Good to know",
        asks: ["no hours tab on a volunteer", "turn on volunteer hours", "the hours tab is missing"],
        text: [
          "No Hours tab? An administrator turns on Volunteer hours in HESTIA → Settings → Customize → Features.",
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
        asks: ["hestia organization setup", "legal identity section", "fiscal year and time zone", "what your forms ask", "intake requests section", "yearly assistance limit", "taking donations section", "financial statements section", "save legal identity", "does each setup section save on its own", "our fee per gift", "how to get the charity rate", "mark button for the charity rate", "taking donations says connected", "set up our non-profits details"],
        steps: [
          "Open HESTIA → Settings → Organization Setup. The sections are listed on the left in three groups, each with its status: Your organization (Legal identity, Fiscal year and time zone, Receipt wording), Clients and intake (What your forms ask, Intake requests, Yearly assistance limit) and Money (Taking donations, Financial statements).",
          "Click a section. Only that section shows on the right.",
          "Fill it in and press its own Save button (for example Save legal identity). Each section saves on its own; switching sections never loses what you typed.",
          "Click Taking donations. It says Connected when gifts can be taken online. The Our fee line says what we charge per gift; it is the same on every plan. Your organization applies for the charity rate itself, using the steps under How to get the charity rate; when you hear back, press the matching Mark button.",
        ],
      },
      {
        heading: "Steps: what board members see",
        asks: ["what board members see in reports", "hide a report from the board", "tick the dashboards the board may open", "untick an area for the board", "the board summary has its own tick", "limit what the board can open", "do board changes save on their own", "let the board see a dashboard"],
        steps: [
          "Open HESTIA → Settings → Roles and find What board members see in Reports.",
          "Tick the dashboards and reports board members may open. Unticking an area hides its dashboard and every report in it. The Board summary has its own tick.",
          "Changes save as you make them.",
        ],
      },
      {
        heading: "Your plan",
        asks: ["which plan has roles", "is organization setup on every plan", "intake requests needs premium", "receipt wording and taking donations need pro", "a features switch shows locked in customize", "documents outcomes and payments on assistance switches", "which features switches are on every plan"],
        text: [
          "Organization Setup and Customize are on every HESTIA plan. Roles comes with HESTIA Premium; on a lower plan its row has a small lock and the page says Not in your plan, with a See HESTIA plans button.",
          "In Organization Setup, Intake requests comes with HESTIA Premium; Receipt wording and Taking donations come with HESTIA Pro. On a lower plan the section stays in the list, shows the plan that has it where its status would be, and says Not in your plan when opened.",
          "Under HESTIA → Settings → Customize → Features, Documents, Volunteer hours, Outcomes and Payments on assistance are on every plan. Board review, Scheduled report emails and Email acknowledgements to donors come with HESTIA Pro; on HESTIA Standard each shows locked, with Part of HESTIA Pro and a See HESTIA plans link, and cannot be switched on.",
        ],
      },
      {
        heading: "Good to know",
        asks: ["can the board see demographics", "can the board see people by role", "why cant i show demographics to the board", "reports never shown to board members"],
        text: [
          "Demographics and People by role are never shown to board members, whatever is ticked: one holds sensitive fields, the other names the people you helped.",
        ],
      },
    ],
  },
  /* FORGE Plan & Pricing on HESTIA (approved 19 Nov 2026, walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html; Gate B).
     Words read 19 Nov 2026 from pages/forge/ForgePlansPage.tsx and pages/forge/forgePlansCatalog.ts. */
  {
    id: "hestia-change-plan",
    group: "forge",
    title: "Change your HESTIA plan",
    short: "Plan & Pricing",
    answer:
      "Your HESTIA plan is changed in {path} (FORGE Plan & Pricing): pick HESTIA at the top, pick Standard, Pro or Premium, and press the button under Your plan. Moving up starts now and you pay only the difference this month; moving down happens on your renewal date, and nothing is deleted.",
    learn: "To learn how to change your HESTIA plan:",
    path: ["HESTIA", "Settings", "Plan & Pricing"],
    open: { label: "Open FORGE Plan & Pricing", route: "/app/services/forge_plans?software=hestia" },
    tour: [S("plans")],
    selfGuided: [S("plans")],
    asks: ["change my hestia plan", "upgrade hestia", "move up to hestia pro", "downgrade hestia", "forge plan and pricing", "see hestia plans", "where do i change my hestia plan", "how do i get fundraising"],
    minutes: 3,
    updated: "2026-11-29",
    sections: [
      {
        heading: "What the page is",
        asks: ["what is forge plan and pricing", "where are the hestia plans", "see our other custom software solutions", "forge database plans"],
        text: [
          "FORGE Plan & Pricing is the plan page for your custom software, laid out like OLIVER's, SPARK's and ARION's. It opens from HESTIA → Settings → Plan & Pricing, from Account menu (top right) → Business settings → Plan & Pricing → FORGE → Manage plan, and from See HESTIA plans on any locked HESTIA page.",
          "The buttons at the top are the custom software your organization has, HESTIA first. See our other custom software solutions shows the rest: IDA Visual Analytics & Custom Reports and FORGE Database (coming soon, with their plans and prices and Tell me when it's ready) and Custom Data Solutions (Book a discovery call).",
        ],
      },
      {
        heading: "Steps: move up a plan",
        asks: ["upgrade to hestia pro", "get fundraising in hestia", "move up to hestia premium", "does a hestia upgrade start now", "what do i pay when i upgrade hestia", "has fundraising tag"],
        steps: [
          "Open HESTIA → Settings → Plan & Pricing (or press See HESTIA plans on a locked page: the plan that has it is already chosen and marked, for example Has Fundraising).",
          "Under Choose your plan, click Pro or Premium. HESTIA Pro: included lists what it adds; See full feature comparison lists every feature against the three plans.",
          "Under Your plan, pick Monthly or Annual (10% less). It shows what you pay now, the new plan and the new total, and your discount if your organization has one.",
          "Press Upgrade to HESTIA PRO. The change starts now; today you pay only the difference for the rest of this month. The locked pages open right away.",
        ],
      },
      {
        heading: "Steps: move down a plan",
        asks: ["downgrade hestia", "move down to standard", "what locks when i move down", "do i lose data when i move down", "too many staff users for the lower plan", "when does a downgrade happen"],
        steps: [
          "Open HESTIA → Settings → Plan & Pricing and click the lower plan.",
          "Your plan says the date it happens (your renewal date) and what locks then. Nothing is deleted; the pages open again if you move back up.",
          "If more staff users are active than the lower plan has, it says how many to keep or how many extra staff users to add.",
          "Press Move down to HESTIA STANDARD. Your plan stays as it is until that date.",
        ],
      },
      {
        heading: "Steps: extra staff users",
        asks: ["add staff users to hestia", "hestia extra staff user price", "more people need to sign in to hestia", "do hestia volunteers need a staff user"],
        steps: [
          "On the same page, find Extra staff users (a monthly price each, on any HESTIA plan; volunteers are always free).",
          "When extra staff users can be bought in the app, press + to set how many, then Add. The window shows the price before anything is charged; confirm there.",
          "While it says Not for sale in the app yet, there is no counter and no Add: contact us and we add them for you.",
        ],
      },
      {
        heading: "Troubleshooting: I'm having problems with my HESTIA plan",
        asks: ["i'm having problems with my hestia plan", "i'm having problems changing my hestia plan", "the hestia plan button says only a business admin can change the plan", "the hestia plan button is grey and says this is your current plan", "a hestia page is still locked after i upgraded", "add for hestia extra staff users does nothing", "tell me when it's ready on forge plan and pricing did nothing"],
        steps: [
          "The button says Only a business admin can change the plan: only an admin of your business changes billing. Ask an admin on your team. A consultant viewing a client's business switches to their own business first.",
          "The button is grey and says This is your current plan: click a different plan under Choose your plan first.",
          "A page still says Not in your plan after an upgrade: reload the page once, and the plan is read again.",
          "Add under Extra staff users stays grey until you set a number with +. If there is no + or Add and it says Not for sale in the app yet, contact us and we add them for you.",
          "Tell me when it's ready says Saved once your ask is recorded; IDA lets you know the day that software opens.",
          "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
        ],
      },
    ],
  },
]);
