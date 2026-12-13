// oliverPages.ts — teaching copy for every page in the OLIVER nav, in order.
//
// PAYMENT-DATA CAUTION (Brandon 2026-07-28): "probably OLIVER we need to be a
// little more careful there since that's actual payment data." So the
// interactive walkthrough NEVER practices on anything that moves money — no
// practice payments, no refunds, no subscription changes, no charges. Payments,
// Subscriptions and Coupons stay readOnly and the tour explains them instead.
//
// 31 Oct 2026 (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, item 8): the tour
// teaches the one flow, customer -> quote -> job -> invoice -> paid, with a stop
// on each Billing and Jobs page saying where it hands off to the next. Quotes,
// the Job Board and Invoices got click-and-look practice: each opens the real
// form, points at the fields, and ends on Cancel, BEFORE any save, send or
// charge, so nothing is created and no money can move. That is why Quotes and
// Invoices are no longer readOnly (the old practice-invoice worry is answered by
// never reaching the Create button).
import type { PageContentMap } from "../pageGuide";
import { MANAGER_NAMES } from "../../lib/managerNames";
import { strategyRowContent } from "./planTabsContent";

export const OLIVER_PAGES: PageContentMap = {
  // ── Dashboard ───────────────────────────────────────────────────────────
  oliver_dashboard: {
    title: "Today, at a glance",
    body:
      "Jobs happening now, money outstanding, and anything waiting on you. Open this first each morning: three numbers and Do today on top, and tabs for the rest, so nothing is a long scroll.",
    // 28 Nov 2026 (RR-o1.1 to o1.3): the page moved under tabs. Today, This week, Money, Activity and
    // Set up (n); the numbers and Do today stay on top.
    onPage: [
      {
        title: "How OLIVER fits together",
        body:
          "Work moves in one line: a customer, then a quote, then a job, then an invoice, then paid. Contacts holds the customer. Quotes & Proposals prices the work. The Job Board runs it. Invoices bills it. Payments shows the money that came in. The next stops walk that line, page by page.",
      },
      {
        title: "The three numbers",
        body:
          "Customers owe you is every invoice sent and not paid yet, the same total as Billing, Invoices; on Home its four cards come first on a phone, and Today's focus says how much of it is past due. Late is the part past its due date, the first thing to chase. Today is the jobs on today's schedule and when the first one starts.",
        targetSelector: '[data-tour="oliver-dashboard-numbers"]',
        placement: "bottom",
      },
      {
        title: "Do today",
        body:
          "What needs you, from those numbers: late invoices to remind customers about, new service requests, invoices still a draft. Each button opens the page where you do it; nothing is sent from here.",
        targetSelector: '[data-tour="oliver-dashboard-do-today"]',
        placement: "bottom",
      },
      {
        title: "The tabs",
        body:
          "Today opens first: the day's headline, today's schedule and new service requests. This week has the Weekly Glance and upcoming jobs. Money has the Insights strip, the four money tiles, who owes you, recent payments and renewals. Activity has what happened and your workflows. Set up counts what is left to set up and goes away when it is done.",
        targetSelector: '[data-tour="oliver-dashboard-tabs"]',
        placement: "bottom",
      },
      {
        title: "Trend score",
        body:
          "The chip at the top opens Invoicing & Administration Insights. The Money tab has the full strip: the score's sparkline, Open Insights and Open ARGUS.",
        targetSelector: '[data-tour="oliver-dashboard-trend-chip"]',
        placement: "bottom",
      },
      {
        title: "Before the first invoice: payments",
        body:
          "Until card payments are set up, the Set up tab holds a card that says Set up payments to start invoicing, with Set one up for me or I already have a Stripe account. Either button opens Stripe's own pages, where your business and bank details go. Your money goes from your customers to your bank, never through us.",
        targetSelector: '[data-tour="oliver-dashboard-tab-setup"]',
        placement: "bottom",
        whenMissing: "Payments are set up, so there is no Set up tab: everything in it is done.",
      },
      {
        // Move from QuickBooks Q1 (approved 18 Nov 2026): the same line as STELLA's Finish setting up.
        title: "Moving from QuickBooks?",
        body:
          "Until something has come over from QuickBooks, the Set up tab has a line that opens Move from QuickBooks: your customers, products and open invoices (and, with Ledger & Reporting, your vendors, unpaid bills and balances) in one go, with a check that the totals match.",
        targetSelector: '[data-tour="oliver-dashboard-tab-setup"]',
        placement: "bottom",
        whenMissing: "Moving from QuickBooks? Once something has come over, the line is gone; Move from QuickBooks is under Ledger & Reporting, Ledger, Accounting, or Contacts, Import.",
      },
      {
        title: "Workflows for your office",
        body: "On the Activity tab. \"When this happens, do that\": a booking is confirmed, a job is finished, an invoice is paid, and the next steps run on their own. It opens the one Workflow Builder showing OLIVER's, with the ready-made ones (the booking and invoice emails, the quote follow-up, the overdue invoice reminders, the review request).",
        targetSelector: '[data-tour="oliver-dashboard-tab-activity"]',
        placement: "bottom",
      },
    ],
    // Self Guided (28 Nov 2026): look through the tabs. Read only: it opens tabs and nothing else.
    doIt: [
      {
        targetSelector: '[data-tour="oliver-dashboard-numbers"]',
        advance: "next",
        title: "The three numbers",
        body: "Customers owe you, Late and Today. Customers owe you is the same total as Billing, Invoices. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-dashboard-tab-week"]',
        advance: "click",
        title: "This week",
        body: "Click This week: the Weekly Glance (click a day for the calendar, a job to open it) and upcoming jobs. A booking still waiting for your yes says booking request.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-dashboard-tab-money"]',
        advance: "click",
        title: "Money",
        body: "Click Money: the Insights strip with Open Insights and Open ARGUS, the four money tiles, who owes you, recent payments and renewals.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-dashboard-money"]',
        advance: "next",
        waitForMs: 1500,
        title: "The four tiles",
        body: "Active jobs (click it for the Scheduled list), Revenue (paid), Outstanding and Overdue. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-dashboard-tab-today"]',
        advance: "click",
        title: "Back to Today",
        body: "Click Today: this is the tab the Dashboard opens on. Then click Finish.",
        placement: "bottom",
      },
    ],
  },

  // ── Customers ───────────────────────────────────────────────────────────
  oliver_contacts: {
    title: "Contacts: everyone you do business with",
    body:
      "Step one of the flow: every quote, job and invoice belongs to a customer record. Get the email right: that's how they receive quotes, invoices and payment links, and it's what ties their whole history together in one window.",
    // Move from QuickBooks Q2 (approved 18 Nov 2026): the Import button opens Import from another system.
    onPage: [
      {
        title: "Import",
        body:
          "Bring your customers, jobs and invoices across from Wave, Jobber, Housecall Pro or any spreadsheet. Choosing QuickBooks Online there points you to Move from QuickBooks, which brings everything in the right order and checks the totals.",
        targetSelector: '[data-tour="contacts-import"]',
        placement: "bottom",
      },
      // The shared Add drawer (approved 17 Nov 2026): the same form SPARK > Contacts opens.
      {
        title: "+ New customer: a person or a business",
        body:
          "+ New customer opens one drawer, the same one SPARK uses. Who is this?: Individual (a person, one address; their email starts as Personal) or Business (a company or property, one or several locations; the main contact's email starts as Work). A business gets its main contact, its office phone and Billing email, a billing address, and a card per location, each with its own contact when someone else runs it. Before saving it checks your records and asks; it never joins two records by itself.",
        targetSelector: 'button[data-tour="new-customer"]',
        placement: "bottom",
      },
      {
        title: "These look like businesses",
        body:
          "Find duplicates has a third tab, These look like businesses: people records that are really companies (a first name that is the company, \"Stripe Customer\", \"New Inquiry\"). Tick the right ones and Make these businesses; every job and invoice stays on the same record, and Undo puts it back.",
      },
    ],
    doIt: [
      {
        targetSelector: 'button[data-tour="new-customer"]',
        advance: "click",
        title: "Let's add a practice customer",
        body: "Click + New customer. We'll create one together so you've done it once. Name it Test so it's easy to spot later.",
        placement: "bottom",
      },
      {
        // The drawer opens on Business; the practice makes a person (fewest boxes).
        targetSelector: 'button[data-tour="add-type-individual"]',
        advance: "click",
        waitForMs: 1500,
        title: "Who is this? Individual",
        body: "The drawer asks Who is this?. Click Individual: a person with one address. (Business is for a company or a property with one or several locations.)",
        placement: "bottom",
      },
      {
        targetSelector: 'input[data-tour="customer-first-name"]',
        advance: "input",
        waitForMs: 1000,
        title: "First name",
        body: "Type anything. \"Test\" is fine for this one.",
        placement: "right",
      },
      {
        targetSelector: 'input[data-tour="customer-last-name"]',
        advance: "input",
        title: "Last name",
        body: "Type a last name too. One name or an email is enough to save, but a full name is what prints on quotes and invoices.",
        placement: "right",
      },
      {
        targetSelector: 'input[data-tour="customer-email"]',
        advance: "input",
        title: "Email",
        body: "This is where quotes, invoices and payment links would go for a real customer. A person's email starts labeled Personal (a business's main contact starts as Work). Nothing is sent to this address by creating the record; use your own address for practice.",
        placement: "right",
      },
      {
        targetSelector: 'button[data-tour="save-customer"]',
        advance: "click",
        title: "Create customer",
        body: "Click Create customer. If a box says This might already be in your records, press an answer first; nothing is joined unless you do.",
        placement: "top",
      },
      {
        targetSelector: 'button[data-tour="add-done"]',
        advance: "click",
        waitForMs: 2500,
        title: "Saved: Done",
        body: "The drawer says Saved. and lists what was made. Under What next?, Quote them opens a new quote for this customer and Schedule a job opens a new job for them. For practice, click Done. The record is in the list; click it to open the customer's window with their jobs, quotes and invoices. Use this Test customer for the quote and job practice that comes next.",
        placement: "top",
      },
    ],
  },
  oliver_service_requests: {
    body:
      "Inbound asks that haven't become jobs yet: booking-page submissions, contact forms, phone notes. Open a booking to Confirm booking, Decline it, or Reschedule it on the same calendar as Schedule job (a day, then a time under Available times). Work this list daily; requests go cold within about 24 hours and speed of reply wins more of them than price does.",
  },
  oliver_booking: {
    title: "Booking: your booking pages",
    body:
      "Your booking pages: real availability, real services from your catalog. Many inquiries come outside business hours; this is how you capture the ones who would otherwise call the next name on the list. On Standard, customers book from your customer portal and you confirm each one. Pro and up, or the booking pages add-on on Payments and Standard, adds the public link for your website, where customers book without an account.",
    onPage: [
      {
        title: "+ Create new",
        body:
          "Makes a booking page: what can be booked (Job scopes, Products & services catalog, or Custom), the questions you need answered, your hours, and whether the price shows. Publish booking page puts it live with its own link, a button for your website, an embed code and a QR code.",
        targetSelector: '[data-tour="oliver-booking-create"]',
        placement: "bottom",
      },
      {
        title: "Each page's card",
        body:
          "Edit and Switch off, plus Copy link and Open on Pro and up or with the booking pages add-on. Click a card to edit it. A booking made here lands in Service Requests and on the Schedule.",
      },
      {
        title: "Calendar sync",
        body:
          "Calendar sync (top right) opens its own window: it is for your whole business, every page and your schedule. Connect Microsoft 365 or Google Calendar and the times you are busy there are hidden from your booking pages. Once connected, Add bookings to my calendar (off until you switch it on) puts every booking and job on that calendar too: moved or cancelled here, it moves or goes there; moved there, it moves here when the new time is free, and goes back if it is not. The first time you switch it on you are asked to allow it to add events.",
        targetSelector: '[data-tour="oliver-booking-calendar-sync-open"]',
        placement: "bottom",
      },
    ],
    // Click-and-look: opens the editor, types a title, leaves on Cancel. Nothing
    // is published until Publish booking page, which the practice never presses.
    doIt: [
      {
        targetSelector: '[data-tour="oliver-booking-create"]',
        advance: "click",
        title: "Start a booking page",
        body: "Click + Create new. We'll look at the editor and leave before anything is published.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-booking-title"]',
        advance: "input",
        waitForMs: 2000,
        title: "What you're booking",
        body: "Type a title customers will see, like Book a free estimate. Press Enter or click Next.",
        placement: "right",
      },
      // PBP-6 (28 Nov 2026): Calendar sync has its own window on the Booking page; the editor keeps a link.
      {
        targetSelector: '[data-tour="oliver-booking-editor-calendar-link"]',
        advance: "next",
        title: "Your own calendar",
        body: "Further down this editor, Open Calendar sync opens the Calendar sync window, the same one as the Calendar sync button on the Booking page: it is for your whole business, not just this page. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-booking-close"]',
        advance: "next",
        title: "The rest, then stop",
        body: "The editor also holds the services, your questions, whether the price shows, your hours and the branding, with a live preview. Publish booking page puts it live with its link, website button, embed code and QR code. For practice, press Cancel and choose to close without saving. Then click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-booking-calendar-sync-open"]',
        advance: "click",
        waitForMs: 2500,
        title: "Calendar sync",
        body: "Click Calendar sync, top right on the Booking page.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-booking-calendar-sync"]',
        advance: "next",
        waitForMs: 2000,
        title: "Connect your calendar",
        body: "Microsoft 365 and Google Calendar each have a row: Connect, and once connected Add bookings to my calendar puts bookings and jobs there too and brings back moves you make there. For practice, look but leave it as it is; press Done to close the window, then click Finish.",
        placement: "top",
      },
    ],
  },

  // ── Jobs ────────────────────────────────────────────────────────────────
  oliver_job_board: {
    title: "Job Board: everything in flight",
    body:
      "Step three of the flow: the work itself. Track every job from inquiry to paid. The habit worth building: mark jobs completed the day they finish, because a completed job is what you invoice.",
    onPage: [
      {
        title: "The six tiles",
        body:
          "Quotes, Scheduled, In Progress, Job Completed, Job Closed and Canceled, counted for the week in the bar above. Click a tile to open the List filtered to it; Kanban and List switch the view.",
        targetSelector: '[data-tour="oliver-job-buckets"]',
        placement: "bottom",
      },
      {
        title: "+ New job",
        body:
          "Pick the customer (or create one), then Next: what and when, then New job or New quote. The job form takes a Job title, Location, Scheduled start and end, notes and line items; Create job saves it.",
        targetSelector: '[data-tour="oliver-new-job"]',
        placement: "bottom",
      },
      {
        title: "Open a job: schedule it, assign it, invoice it",
        body:
          "Click any job. Quick actions has Schedule job (a calendar that opens on the week, Month for further out: pick a day, then a time under Available times, and Email the customer the time is a tick you can clear), Edit details (the title, the notes, and the time on the same calendar) and + Create invoice. Workers & Time has + Add worker to assign someone. The status pill at the top moves the job along. When it is done, + Create invoice opens Invoices with the customer and the job filled in: that is the hand-off to billing.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="oliver-new-job"]',
        advance: "click",
        title: "Start a new job",
        body: "Click + New job. We'll walk the form and leave before anything is saved.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-new-job-customer"]',
        // PBP-15 (28 Nov 2026): the card sat on the customer results; it keeps clear of the list now.
        keepClear: "[data-customer-results]",
        advance: "next",
        waitForMs: 1500,
        title: "Pick the customer",
        body: "Search for your Test customer and pick them (or create one here). Then click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="oliver-new-job-next"]',
        advance: "click",
        title: "Next: what and when",
        body: "Click Next: what and when.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-new-job-kind"]',
        advance: "next",
        waitForMs: 1500,
        title: "New job or New quote",
        body: "New job schedules work straight away, when the customer has already said yes. New quote prices it first. Leave New job picked and click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-new-job-continue"]',
        // PBP-15: the words say "close this window"; the card keeps clear of the window's X.
        keepClear: '[role="dialog"] button[aria-label="Close"]',
        advance: "next",
        title: "Where you would carry on",
        body: "Continue opens the job form: Job title, Location, When (the same calendar as Schedule job: a day, then a time, or No time yet), notes and line items, then Save as draft or Create job. For practice, stop here: close this window and nothing is saved. Then open any job and use Schedule job and Workers & Time to schedule and assign it.",
        placement: "top",
      },
    ],
  },
  oliver_schedule: {
    title: "Schedule: the calendar",
    body:
      "Jobs and booking-page reservations by day. Drag a job from Needs scheduling onto a day, then open the job to set the time or assign a worker; on a phone, click Schedule on the job and pick a day and a time on the scheduling calendar. Click a day to see it hour by hour: click a free time, Add job, pick the customer and New job, and the job form opens with that time filled in; nothing is saved until Create job. One rule makes this work: if it isn't on here, it doesn't exist. The moment half the crew works off texts, you've lost the thread.",
    // STELLA Payroll paid time off (D13, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 part 3 screen 3, approved 7 Dec 2026,
    // D17): the Who's off week and the question before booking someone who is off. The practice only moves the week.
    onPage: [
      {
        title: "Who's off",
        body: "With STELLA Payroll, the week by person: approved time off shows as Off, paid holidays show for everyone, and the other days show each person's job count. On a phone it shows one day at a time. Putting someone on a job on a day they are off asks Book anyway? first.",
        more: "The same question comes on a job's + Add worker, the Assign panel, a job dragged to another day, and Offer on Dispatch: Book anyway books them, Cancel leaves the job as it was. The link under the week opens Team > Time off requests.",
        targetSelector: '[data-tour="schedule-who-off"]',
        placement: "bottom",
        whenMissing: "Who's off shows once your business has STELLA Payroll and a team. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="schedule-off-open"]',
        advance: "click",
        waitForMs: 4000,
        title: "Open the week",
        body: "The Who's off card shows one line: who is off this week. Press Show the week to open the week by person.",
        placement: "bottom",
        whenMissing: "Who's off shows once your business has STELLA Payroll and a team. Press Next.",
      },
      {
        targetSelector: '[data-tour="schedule-off-next"]',
        advance: "click",
        waitForMs: 6000,
        title: "The week after",
        body: "On the Who's off card, press › to see next week. It only changes what you look at.",
        placement: "left",
        whenMissing: "Who's off shows once your business has STELLA Payroll and a team. Press Next.",
      },
      {
        targetSelector: '[data-tour="schedule-off-prev"]',
        advance: "click",
        waitForMs: 2500,
        title: "Back to this week",
        body: "Press ‹ to come back. Off is approved time off; a holiday's name shows for everyone.",
        placement: "left",
        whenMissing: "Press Next.",
      },
    ],
  },
  oliver_jobs_archive: {
    body:
      "Finished and closed work, searchable. Useful when a customer calls about something you did eighteen months ago and you need the detail in ten seconds.",
  },

  // ── Products & Services ─────────────────────────────────────────────────
  oliver_catalog: {
    title: "Products & Services: build this first",
    body:
      "Your price list: what you sell, what it costs, how long it takes. It feels like admin and it's the highest-leverage half hour in OLIVER: quotes, booking and invoices all pull from here, so you stop retyping prices and stop making the arithmetic mistakes that quietly cost you margin.",
  },
  oliver_categories: {
    body:
      "One list of categories (for example Maintenance or Service call): it groups your products & services on quotes, invoices, the booking page and the customer portal, and the workers you tag with a category are the ones Skill match assigns those jobs to. Products & Services > Categories and Settings > OLIVER > Service Categories edit the same list.",
  },
  oliver_service_categories: {
    body:
      "One list of categories (for example Maintenance or Service call): it groups your products & services on quotes, invoices, the booking page and the customer portal, and the workers you tag with a category are the ones Skill match assigns those jobs to. Products & Services > Categories and Settings > OLIVER > Service Categories edit the same list. Tag each worker with the categories they cover, so scheduling suggests the right person.",
  },
  oliver_coupons: {
    body:
      "Discount codes for your invoices and quotes; customers can also type one when they pay online (the Online checkout column says which codes work there). Handy for seasonal offers and win-back campaigns; each one tracks its own redemptions so you can tell whether a promotion actually paid.",
    readOnly: true,
    readOnlyNote: "Read-only in this walkthrough: coupons affect real billing.",
  },

  // ── Billing ─────────────────────────────────────────────────────────────
  oliver_quotes: {
    title: "Quotes & Proposals: speed wins more than price does",
    body:
      "Step two of the flow: price the work. Every quote and proposal is in one list with its status (Draft, Sent, Viewed, Accepted, Declined). Quotes pull from your price list, so building one is picking items rather than doing math. Send same-day where you can.",
    onPage: [
      {
        title: "Create a quote",
        body:
          "A price for a known job. Quote a customer (or From an existing job), set Valid until, add lines from your service catalog, and add notes. Save as draft keeps it; Create & send emails it to the customer.",
        targetSelector: '[data-tour="oliver-quote-create"]',
        placement: "bottom",
      },
      {
        title: "Create a proposal",
        body:
          "A pitch document, for when you're selling the work, not just pricing it. It starts with the customer: pick who it is for (or + New customer), pick a template, tick the locations it covers, then Fill the proposal. It opens as the customer will see it, with Save draft and Send to customer.",
        more:
          "Templates are Your templates or IDA templates, each drawn in your brand kit; a customer with several locations has a tick for each one. When a location has no saved map, it first asks to run the maps (how many map runs it uses) and opens each map for you to review; a map you have not reviewed yet (the review was closed) opens for review again before it fills. The proposal is titled Preview as and their name, with What's wrong on the right and the Numbers. Document Studio is for making or changing a template, or a one-off design: No customer yet: make or edit a template, or Start blank.",
        targetSelector: '[data-tour="oliver-proposal-create"]',
        placement: "bottom",
      },
      // Proposal flow, Slice 2 (19 Nov 2026): every proposal opens on Preview; a sent one is re-bid with Update information.
      {
        title: "Preview, and the More menu",
        body:
          "Preview on a row opens the proposal as the customer sees it. On a draft, More has Change locations, Save as template, Download PDF (marked Draft), Update information and Open in Document Studio, and the customer's name beside Preview as picks another customer. When an edit changed the template's words or lines, Save draft asks: Save template updates, or Save for this customer only.",
        targetSelector: '[data-tour="oliver-proposal-preview"]',
        placement: "left",
      },
      {
        title: "Re-bid with Update information",
        body:
          "A sent proposal's row has Update information: it lists what changed since it was made (your prices, Good until, saved maps, the customer's locations), old beside new, each with a tick, and saves a NEW draft. The proposal it came from stays exactly as it was sent. A price you set by hand for this customer is kept unless you tick it.",
        targetSelector: '[data-tour="oliver-proposal-update-information"]',
        placement: "left",
      },
      {
        title: "The hand-off: from yes to job and invoice",
        body:
          "Open a quote from the list: the Customer card at the top says who it is for (name, company, email, phone, service address). A draft has Send to customer. A sent one has Mark accepted, for when they say yes by phone or email (or they accept online); a sent one past its Valid until date shows Expired, with Extend 30 days and Mark accepted anyway. Quotes waiting for an answer opens the newest 10 with the cursor in search; Show more adds ten. The status buttons read Waiting for answer, Expired, Accepted and Declined, each with a count. An accepted one names its job and has View job, Schedule it (the same calendar as Schedule job) and Convert to invoice.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="oliver-quote-create"]',
        advance: "click",
        title: "Open a new quote",
        body: "Click Create a quote. We'll look at the form and leave before anything is saved or sent.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="oliver-quote-customer"]',
        advance: "next",
        waitForMs: 1500,
        title: "Pick the customer",
        body: "Pick your Test customer from the list, then click Next. The tabs above switch to From an existing job when the work already exists.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="oliver-quote-lines"]',
        // PBP-15: the words name Add from your service catalog, just above the lines.
        keepClear: '[data-tour="oliver-line-catalog"]',
        advance: "next",
        title: "Add a line",
        body: "Pick a service from Add from your service catalog, or type a Description, Qty and Unit price. The totals, discount and sales tax add up below. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-quote-actions"]',
        advance: "next",
        title: "Stop here: Cancel",
        body: "Save as draft keeps the quote without sending it. Create & send emails it to the customer now. For practice, press Cancel and nothing is saved. Click Next when you have.",
        placement: "top",
      },
      // Proposal flow (approved 17 Nov 2026): a proposal starts with the customer. The practice stops before anything is made.
      {
        targetSelector: '[data-tour="oliver-proposal-create"]',
        advance: "click",
        title: "Start a proposal",
        body: "Click Create a proposal. The start box opens on step 1, Customer. Nothing is made until you press Fill the proposal, and we stop before that.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="proposal-start-search"]',
        // PBP-15: the card sat on the Recent customers under the search box.
        keepClear: "[data-flow-customer]",
        advance: "next",
        waitForMs: 2500,
        title: "Who is it for?",
        body: "Type a name, email, phone or company to find a customer, or pick one under Recent. Each card says Individual or Business, how many locations they have, and a yellow tag when their real name or contact is not known yet. Click Next.",
        placement: "bottom",
      },
      // Slice 2 (19 Nov 2026): + New customer is the shared New customer box, with the typed name already in Business name.
      {
        targetSelector: '[data-tour="proposal-start-new-customer"]',
        advance: "next",
        title: "A customer you do not have yet",
        body: "+ New customer opens the New customer box, the same one as Customers, with the name you typed already in Business name. Several locations gives a card for each one, and Paste a list of addresses turns one address per line into cards. Create customer and continue brings you back here on 2 Template. For practice, don't press it. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="proposal-start-no-customer"]',
        // PBP-15: "close the box with the X at the top right".
        keepClear: '[role="dialog"] button[aria-label="Close"]',
        advance: "next",
        title: "The door into Document Studio",
        body: "No customer yet: make or edit a template opens Document Studio. That is where a template is made or changed; an everyday proposal never needs it. For practice, close the box with the X at the top right: nothing was made. Click Finish when you have.",
        placement: "top",
      },
    ],
  },
  oliver_proposal_templates: {
    body:
      "Reusable scopes so you're not rewriting the same proposal every time. Build the three you send most and quoting stops being the bottleneck.",
  },
  oliver_invoices: {
    title: "Invoices: where the money actually lands",
    body:
      "Step four of the flow: bill the work. An invoice can start from a completed job, so the line items are already right. The biggest cash leak in field service is work finished but never invoiced. Invoice within 48 hours while it's fresh.",
    onPage: [
      {
        title: "+ Create invoice",
        body:
          "Bill a customer, or From a completed job. Add lines from your service catalog, a due date and any discount or sales tax. It saves as a draft: nothing is sent or charged until you send it.",
        targetSelector: '[data-tour="new-invoice"]',
        placement: "bottom",
      },
      {
        title: "Ready to invoice",
        body:
          "Bills a month's finished work in one go: one invoice per customer, with a section for each of their sites.",
        targetSelector: '[data-tour="oliver-ready-to-invoice"]',
        placement: "bottom",
      },
      {
        title: "Who to chase",
        body:
          "Who owes you money, one row per customer, most owed first: total owed, the late part, how late the oldest is, and the invoice number (or how many). Click a customer to open their window on the invoices they still owe (Unpaid with its total first, Paid folded below); Send a reminder there asks before anything is emailed. The total sits above the table and the table pages ten at a time.",
        targetSelector: '[data-tour="oliver-who-to-chase"]',
        placement: "bottom",
      },
      {
        title: "The cards and the list",
        body:
          "The cards count every invoice the business has: Paid all-time, Outstanding (every balance still owed), Overdue (owed and past its due date, the same invoices Reminders chases) and Drafts. The filter row reads All, Draft, Unpaid, Sent, Paid, Refunded and Void. Unpaid is everything a customer still owes (sent, past due and part-paid: the same count as the Outstanding card); Sent is only the invoices marked sent. The list shows 100 at a time, newest first; Previous and Next move through the rest, and the filters and search look through all of them.",
      },
      {
        title: "Send it, then get paid",
        body:
          "Open an invoice. Send invoice emails it to the customer with a pay link, and they pay by card through Stripe. Paid by check or cash? Record payment records it. Paid invoices show on Payments, which is the last step of the flow. Refunds are on a paid invoice and send real money back, so this tour only points at them.",
      },
    ],
    doIt: [
      {
        targetSelector: 'button[data-tour="new-invoice"]',
        advance: "click",
        title: "Open a new invoice",
        body: "Click + Create invoice. We'll look at the form and leave before anything is saved, sent or charged.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="invoice-customer"]',
        // PBP-32: the customer results open under the box.
        keepClear: "[data-customer-results]",
        advance: "next",
        waitForMs: 1500,
        title: "Who it's for",
        body: "Bill a customer: find your Test customer here. From a completed job (the tab above) fills the customer and the lines from the job. Click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="oliver-invoice-lines"]',
        // PBP-32: "pick from your service catalog above" names the box above the lines.
        keepClear: '[data-tour="oliver-line-catalog"]',
        advance: "next",
        title: "The lines",
        body: "Description, Qty and Unit price, or pick from your service catalog above. Discounts and sales tax total below. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="oliver-invoice-actions"]',
        advance: "next",
        title: "Stop here: Cancel",
        body: "Create invoice (draft) would save a draft; Send invoice, on the draft, is what emails the pay link. For practice, press Cancel and nothing is saved. Click Next when you have.",
        placement: "top",
      },
      // 7 Dec 2026: Who to chase, one row per customer, and the customer window's money.
      {
        targetSelector: '[data-tour="oliver-who-to-chase"]',
        advance: "click",
        title: "Who owes you",
        body: "Click Who to chase.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="chase-filter"]',
        advance: "next",
        waitForMs: 1500,
        title: "One row per customer",
        body: "Most owed first. The total is at the top, above the filters, and the table pages ten customers at a time. Narrow it to Late, or Over 30 days late (chase these today), or search a customer or invoice number. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="chase-row"]',
        advance: "click",
        title: "Open a customer",
        body: "Click the customer at the top of the list.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="customer-invoice-filter"]',
        advance: "next",
        waitForMs: 2000,
        title: "What they owe",
        body: "Their window opens on All invoices: what they still owe first, then drafts and paid ones, each with its status, and a line above saying what they owe and how much is late. Outstanding, Late, Paid and Drafts narrow the list. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-record-footer]',
        advance: "next",
        title: "Chase them",
        body: "Send a reminder emails each late invoice with its pay link, and asks you first. For practice, don't press it. Click Finish, then close the window with the X.",
        placement: "top",
      },
    ],
  },
  oliver_recurring: {
    body:
      "Subscriptions bill and schedule on repeat: maintenance plans, seasonal contracts. One recurring customer is worth several one-offs because you stop paying to win the same work twice.",
    readOnly: true,
    readOnlyNote: "Read-only: subscriptions charge real cards on a schedule.",
  },
  oliver_payments: {
    title: "Payments: every payment, in one place",
    body:
      "The last step of the flow: the money that came in. Every payment and refund, however it was paid (card payments, and the checks, cash and wires you record), with Net collected, Gross, Refunded and Average. If invoices go out but nothing lands here, check your Stripe connection under Settings (the gear), OLIVER, Business Setup. Card payment on the invoice turns \"I'll mail a check\" into money today.",
    onPage: [
      {
        title: "+ Record payment",
        body:
          "For money that came in outside Stripe: a check, cash, a wire or a manual ACH. Pick the invoice, the amount, the method and the date received. It records the payment; it moves no money.",
        targetSelector: '[data-tour="oliver-record-payment"]',
        placement: "bottom",
      },
      {
        title: "Refunds and payouts",
        body:
          "Open a payment for its details; Issue refund there sends real money back to the customer's card, so use it only when you mean it. Stripe pays your money out to your bank on the schedule under Account menu (top right), Business settings, Plan & Pricing, Payments & payouts.",
      },
    ],
    readOnly: true,
    readOnlyNote: "Strictly read-only: this is live payment data.",
  },
  oliver_templates: {
    body:
      "Document Design: branded templates for your invoices, quotes, proposals and recurring bills, and which documents use each one. These are the pages your customers actually hold, so make them look like you.",
  },

  // ── Team ────────────────────────────────────────────────────────────────
  oliver_workers: {
    body:
      "Your crew, their skills and availability, and their portal invitations. This is where field-service software sticks or dies: if logging a job takes under a minute, you get clean records automatically. If it's slower than a text message, you'll get a text message.",
    more:
      "Your plan includes a number of users (Free 1, Standard 1, Pro 5, Business 10, and extra users on Standard and up; a crew member with no business login is a crew-only member at $4.99 past the included users; switched on from 1 January 2027): near the number an orange note above the list says how many are left, and at the number Add worker shows a red box with Add an extra user and See OLIVER plans, keeping what you typed.",
    onPage: [
      {
        // Crew-only members (Brandon, 11 Dec 2026, automatic): the Plan seat column of the Workers list.
        title: "Full user or Crew app only",
        body: "The Plan seat column says what each active person is on your plan: Full user (they have a business login) or Crew app only · $4.99 (they only use the crew app). Nothing to set: it follows whether their email has a business login. Your plan's included users go to full users first; past them a full user is an extra user and a crew app only person costs $4.99 a month. Invite someone to the business side and they become a full user.",
        targetSelector: '[data-tour="oliver-workers-list"]',
        placement: "top",
        whenMissing: "No one is on your team yet. The Plan seat column shows once you add people. Press Next.",
      },
      {
        // 16 Nov 2026 (D-MISSING-WORKER-INACTIVE): the worker's card ends with Remove from the crew.
        title: "Someone leaves the crew",
        body: "Click their row, then scroll to Remove from the crew at the end of their card. Make inactive keeps their jobs, time and pay, takes them off scheduling and the crew app, and stops them counting as a user on your plan. Delete is there only for someone added by mistake, with no history. Pick Inactive at the top of the list to see them, and Make active again to bring them back.",
        placement: "bottom",
      },
      {
        // PBP-4 (28 Nov 2026): four stops in a row pointed inside a drawer the Tour never opens, each waiting
        // and then saying "Open a person to see ...". They are Self Guided steps now (it opens the drawer);
        // this one stop says what the drawer holds.
        // Clicked on the review host 28 Nov 2026: a person opens in the standard record window (side drawers are retired), so the words say window.
        title: "Inside a person's window",
        body: "Click a person to open their window. It holds how they are paid, who added them and whether they wait for your approval, their home address and their qualifications. Self Guided opens one and shows you each.",
        targetSelector: '[data-tour="oliver-workers-list"]',
        placement: "top",
        whenMissing: "No one is on your team yet. Press + Add worker and the same window opens for the new person.",
      },
      {
        // STELLA Payroll plans (7 Dec 2026, part 7): Last day worked and the final pay prompt, only with STELLA Payroll.
        title: "Last day worked, and final pay",
        body: "With STELLA Payroll, a person's window has End employment at the top, next to their name: it shows the Last day worked pane with the date box first. Set the date and one panel opens: the final pay date (Iowa's next regular payday), the hours and amount, unused paid time off, and how it is paid, with On the next payroll already picked, so Prepare final pay for review is one press (nothing is paid yet). Cancel puts the last day back as it was.",
        targetSelector: '[data-tour="oliver-workers-list"]',
        placement: "top",
        whenMissing: "No one is on your team yet. Last day worked shows on a person's window once your business has STELLA Payroll. Press Next.",
      },
      {
        // Paid time off (D13, mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 part 4, approved 7 Dec 2026): with time-off rules the
        // final pay window fills the unused hours from each rule's balance (PayrollFinalPay.tsx, data-final-pay-tracked).
        title: "Unused time off at final pay",
        body: "With time-off rules on Payroll > Time off, the final pay window lists each rule's unused hours from the person's balance; only rules set to pay out are paid. Change the hours paid out (optional) takes another number, with Why.",
        more: "Without time-off rules the window works as before: it asks whether your written policy pays out unused paid time off, and you type the hours.",
        targetSelector: '[data-tour="oliver-workers-list"]',
        placement: "top",
        whenMissing: "No one is on your team yet. The final pay window shows once your business has STELLA Payroll. Press Next.",
      },
    ],
    // The practice opens one person and leaves with Cancel: nothing is saved.
    doIt: [
      {
        // Crew-only members (11 Dec 2026): read the Plan seat column before opening anyone.
        targetSelector: '[data-tour="oliver-workers-list"]',
        advance: "next",
        title: "Find the Plan seat column",
        body: "Scroll the list to the Plan seat column. Each active person reads Full user or Crew app only · $4.99. It is worked out from their email, so there is nothing to change here.",
        placement: "top",
        whenMissing: "No one is on your team yet. Press + Add worker first, then come back to this step.",
      },
      {
        targetSelector: '[data-tour="oliver-workers-list"]',
        advance: "click",
        title: "Open one person",
        body: "Click any person in the list. We'll look at how they are paid, who added them, their Home address and their Qualifications, and leave without saving.",
        placement: "top",
        whenMissing: "No one is on your team yet. Press + Add worker first, then come back to this step.",
      },
      {
        // Brandon, 16 Nov 2026: "for the pay type it would be set per employee by the client".
        targetSelector: '[data-tour="oliver-worker-pay-type"]',
        advance: "next",
        waitForMs: 2000,
        title: "How each person is paid",
        body: "Pay type: Hourly (hours on your jobs x the rate), Per job (a flat amount for each finished job, or a percent of the job's invoice total) or Salary (a fixed amount each pay period, no overtime, employees only). Pay estimate pays each person by theirs; a pay period keeps the pay type it started with. Click Next.",
        placement: "left",
      },
      {
        // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): components/oliver/WorkerRecordSummary.tsx.
        targetSelector: '[data-tour="oliver-worker-summary"]',
        advance: "next",
        waitForMs: 2000,
        title: "Waiting for approval, and who added them",
        body: "A crew member your consultant's IDA added waits for your approval: an amber Waiting pill in Status and No invite sent under Crew app. Until you approve in Ask IDA, Needs you, they cannot sign in to the crew app, be put on a job or be invited. Here you see who added them (Added by the consultant's name, their agency, via IDA) and the Activity list. Click Next.",
        placement: "left",
        whenMissing: "This shows at the top of a person's window when IDA added them or they are waiting for approval. This person was added by hand.",
      },
      {
        // Brandon, 19 Nov 2026: "Yes to home address and yes to qualifications" (oliver-api migration 360).
        targetSelector: '[data-tour="oliver-worker-home"]',
        advance: "next",
        waitForMs: 2000,
        title: "Home address",
        body: "Optional: where this person starts from. Street, City, State and ZIP code, saved with Save; the line under it says whether the map found it. Coverage ranks who is closest to a site by it; without one it says distance not on file. Click Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="oliver-worker-qualifications"]',
        advance: "next",
        waitForMs: 2000,
        title: "Qualifications",
        body: "Licenses, certifications, armed or unarmed and the like, from your business's own list, each with Good through, Expired or Does not expire. Add takes a name from your list (or a new one) and an optional expiry date; each change saves at once. A post on Coverage can require them; one past its expiry date shows Expired and counts as missing. Click Next.",
        placement: "left",
        whenMissing: "A new person gets Qualifications after the first Save.",
      },
      {
        targetSelector: '[data-tour="oliver-worker-cancel"]',
        advance: "next",
        title: "Leave without saving",
        body: "Press Cancel at the bottom of the window. Nothing was saved. Click Finish.",
        placement: "top",
      },
    ],
  },
  // Time off requests (STELLA Payroll paid time off, D13; mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08 part 3, approved by
  // Brandon 7 Dec 2026 with the recommended answer on all 5 cards, D17; decision 2: answered next to the team and the
  // schedule, plus Home's Needs you). A row with the Workers key and its own id. Self Guided opens the Approve window and
  // leaves with Back, and opens Say no and leaves with the X: nothing is answered.
  oliver_time_off_requests: {
    title: "Time off requests: answer them and cover the jobs",
    body:
      "The days off your crew asks for in the crew app. Each request shows the person's jobs those days; Approve moves them to someone else in the same step. Approved days show as Off on the schedule, and paid time off goes on the right payroll by itself.",
    more:
      "Home shows a Needs you card with Answer while a request waits. Approve and move opens a window with each job and who takes it: IDA suggests someone with the same skills who is free that day, or Move to their next working day, or Leave it unassigned. It says what is paid and on which payroll. Say no asks why (optional; they see it). A request past the person's balance arrives with the rest unpaid, and Unpaid is a kind of its own: it blocks the schedule with no pay. Payroll > Time off > Requests shows the same list to read. Only the owner and admins answer.",
    whenMissing: "Time off requests shows under Team. Press Next.",
    onPage: [
      {
        title: "A request waiting for you",
        body: "Who, the days, the hours (paid and any unpaid), their note, and the jobs they are on those days. Say no, See the jobs, and Approve and move their jobs (Approve when there are no jobs).",
        targetSelector: '[data-tour="time-off-request-card"]',
        placement: "bottom",
        whenMissing: "Nothing is waiting. A request your crew sends from the crew app's Pay tab shows here. Press Next.",
      },
      {
        title: "Answered this month",
        body: "Each request you answered this month, with Approved or Not approved and when.",
        targetSelector: '[data-tour="time-off-answered"]',
        placement: "top",
        whenMissing: "Nothing answered this month yet. Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="time-off-approve-open"]',
        advance: "click",
        waitForMs: 6000,
        title: "Open Approve",
        body: "On a waiting request, press Approve and move their jobs (or Approve). The window opens; nothing is approved until you press Approve in it.",
        placement: "top",
        whenMissing: "Nothing is waiting, so there is nothing to open. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-approve-window"]',
        advance: "next",
        waitForMs: 4000,
        title: "Who takes each job",
        body: "Each job with IDA's pick: someone with the same skills who is free that day. Change any line to another person, Move to their next working day, or Leave it unassigned. Under it: what is paid and on which payroll. Press Next.",
        placement: "right",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-approve-back"]',
        advance: "click",
        title: "Back, without answering",
        body: "Press Back. The request is still waiting. Approve is your own step for a real answer.",
        placement: "top",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-say-no"]',
        advance: "click",
        waitForMs: 2500,
        title: "Say no",
        body: "Press Say no. A small window asks why; nothing is sent until you press Say no in it.",
        placement: "top",
        whenMissing: "Nothing is waiting. Press Next.",
      },
      {
        targetSelector: '[data-tour="time-off-decline-words"]',
        advance: "next",
        waitForMs: 2500,
        title: "Why (optional)",
        body: "What you type here, the person sees with the notice in the crew app. Press Next.",
        placement: "bottom",
        whenMissing: "Press Next.",
      },
      {
        targetSelector: '[data-tour="modal-close"]',
        advance: "click",
        title: "Leave it waiting",
        body: "Press the X to close. Nothing was sent.",
        placement: "left",
        whenMissing: "Press Next.",
      },
    ],
  },
  // Pay estimate (approved 16 Nov 2026, MOCKUP_PAY_ESTIMATE_2026-11-16): Tour stops and a Self Guided
  // practice that opens one person's Adjust and leaves with Cancel (nothing saved, nothing recorded).
  // Decision D6 (7 Dec 2026): the Pay estimate moved to STELLA > Payroll > Start a payroll run; this row opens it there
  // (the same page, so the same stops; stellaPages.ts stella_pay_estimate has them too).
  oliver_pay_estimate: {
    title: "Pay estimate, now Start a payroll run in STELLA",
    body:
      "The Pay estimate moved: it is STELLA > Payroll > Start a payroll run now, and this row opens it there. What each person earned this pay period, from their hours on your jobs and their rate. Until STELLA Payroll is on it is an estimate: IDA does not pay anyone, hold back taxes or file anything, and employee amounts are before taxes.",
    onPage: [
      {
        title: "The pay period",
        body: "Opens on the pay period that includes today, labelled This pay period. The arrows step to earlier and later ones. Pay period settings sets how often you pay (weekly, every two weeks, twice a month or monthly), the first day of a period and the federal overtime line.",
        targetSelector: '[data-tour="pay-estimate-period"]',
        placement: "bottom",
      },
      {
        title: "The totals",
        body: "Estimated for everyone, employees (before taxes), contractors, the hours counted, and how many lines need a look before you pay.",
        targetSelector: '[data-tour="pay-estimate-totals"]',
        placement: "bottom",
      },
      {
        title: "Employees and contractors, never mixed",
        body: "Each person's pay type (Hourly, Per job or Salary, set on Workers), hours, rate, pay, extras (overtime for hourly employees, bonus, reimbursement, other) and estimated pay. Click a name to see where the hours came from: logged in the crew app, entered by the office, or the job's start and finish times. A line marked Needs a look (over 12 hours, crossing midnight, or taken off the job) and a scheduled time are not counted until you fix them or click Use.",
        targetSelector: '[data-tour="pay-estimate-employees"]',
        placement: "top",
      },
      {
        title: "Adjust",
        body: "Change the hours on any job (the same hours the Job Board uses for job profit), the rate for this period only or from now on, and add a Bonus, Reimbursement or Other line. Every change is kept in the history with who made it.",
        targetSelector: '[data-tour="pay-estimate-adjust"]',
        placement: "left",
        whenMissing: "Adjust shows on each person's row once someone has hours in the period.",
      },
      {
        title: "Record who was paid",
        body: "After you pay, record what each person really got, the day and how. It locks their numbers for the period (Reopen unlocks them, and that is recorded). It adds nothing to your books: the expense is the bank line that paid them.",
        targetSelector: '[data-tour="pay-estimate-record"]',
        placement: "bottom",
      },
      {
        title: "Export CSV",
        body: "One row per job and per extra line, for your accountant or payroll service. No taxpayer ids, no addresses.",
        targetSelector: '[data-tour="pay-estimate-export"]',
        placement: "bottom",
      },
      {
        title: "Not this period, and lines from another date",
        body: "With STELLA, the bank check sits under the tables. Next to a bank line paid for another period, Not this period stops counting it here (Undo puts it back). Count a line from another date lists this account's lines from around this period: Count it here for a payment made early or late.",
        targetSelector: '[data-tour="pay-estimate-count-another"]',
        placement: "top",
        whenMissing: "The bank check shows when your business also has STELLA.",
      },
      {
        title: "STELLA Payroll",
        body: "Before STELLA Payroll is on sale: Let me know when it's ready puts your business on the list (one request for the business, nothing emailed now); Take me off the list undoes it. Once it is on sale the banner offers Add STELLA Payroll; while you set it up it says Open setup.",
        targetSelector: '[data-tour="pay-estimate-let-me-know"], [data-tour="pay-estimate-leave-list"], [data-tour="pay-estimate-add-payroll"], [data-tour="pay-estimate-open-setup"]',
        placement: "bottom",
        whenMissing: "STELLA Payroll is on for your business: the next stop is its banner. Press Next.",
      },
      {
        // STELLA Payroll (approved 7 Dec 2026, MOCKUP_STELLA_PAYROLL_CHECK screens 7 and 8).
        title: "Start payroll from these hours",
        body: "With STELLA Payroll on, the banner shows this pay period's payday and the day to approve by. Start payroll from these hours shows exactly what goes to payroll for each person (regular and overtime hours, salary, per-job pay, bonus, contractor payments) before anything is made; Create the draft opens Run payroll to review and approve. While lines need a look the button says Fix N lines first. Nothing is paid until you approve.",
        targetSelector: '[data-tour="pay-estimate-start-payroll"], [data-tour="pay-estimate-open-payroll"]',
        placement: "bottom",
        whenMissing: "This button shows once STELLA Payroll is added and set up (Plan & Pricing, STELLA card). Press Next.",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="pay-estimate-adjust"]',
        advance: "click",
        title: "Open one person's Adjust",
        body: "Click Adjust on any row. We'll look at it and leave without saving anything.",
        placement: "left",
        whenMissing: "No one has hours in this pay period. Step back a period with the arrow, then come back to this step.",
      },
      {
        // D-PAY-ESTIMATE-SG-STEP2-CARD-COVERS-BOXES (29 Nov 2026): the step is about EVERY job's box, so it lights the
        // whole row of boxes (it used to light the first box and the card sat on the rest) and the card keeps clear of it.
        targetSelector: '[data-tour="pay-estimate-hours"]',
        keepClear: '[data-tour="pay-estimate-hours"]',
        advance: "next",
        waitForMs: 2000,
        title: "Hours on each job",
        body: "Each box is one job's hours for this person. A red box Needs a look: type the real hours to count it. Changing them here changes the Job Board's hours too, so job profit and the estimate agree. Click Next.",
        placement: "right",
      },
      {
        targetSelector: '[data-tour="pay-estimate-history"]',
        advance: "next",
        title: "The history",
        body: "Who changed what and when, for this pay period: hours, rates, lines, the rate kept when the period started, and who was paid. Click Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="pay-estimate-cancel"]',
        advance: "next",
        title: "Leave without saving",
        body: "Press Cancel at the bottom. Nothing was saved. When you do change something, Save keeps it and adds it to the history. Click Finish.",
        placement: "top",
      },
    ],
  },
  // OLIVER app versions (approved 19 Nov 2026, MOCKUP_OLIVER_APP_VERSIONS_2026-11-19 screen 2b): the Staffing
  // version's office board. The practice opens one Fill list and closes it: nothing is offered, assigned or swapped.
  oliver_coverage: {
    title: "Coverage",
    // PBP-16 (28 Nov 2026): Coverage is the Staffing crew app's office screen. Its stops and its practice
    // are shown only to a business that picked Staffing in Settings > OLIVER > Your apps.
    needs: { crewApp: "staffing" },
    body:
      "For the Staffing version of your crew app: your clients' sites, the posts at each one and how many people each shift needs. Fill a call-off in one tap from a list ranked by overtime risk and distance, offer a client's request for more people, and watch live hours and the overtime forecast before you assign.",
    onPage: [
      {
        title: "Shifts filled, open now, overtime",
        body: "Shifts filled counts the seats filled out of the seats needed on this day. Open now is the seats still empty. Overtime this week is the forecast for your hourly employees: hours worked plus hours still scheduled, over 40.",
        targetSelector: '[data-tour="coverage-tiles"]',
        placement: "bottom",
      },
      {
        title: "Sites and posts",
        body: "Each client's site with its posts and the people on each shift (Gate post 6a-2p: 1 of 2). The pill says 1 short when someone called off, Client asked for more when a client sent a request, or Covered.",
        targetSelector: '[data-tour="coverage-sites"]',
        placement: "right",
      },
      {
        title: "Fill a call-off",
        body: "Fill opens the list of who can take the seat, ranked by overtime risk first, then distance from each person's home address. People who are busy then, called off, not qualified (or whose qualification expired) or already on the shift are listed last and never offered.",
        targetSelector: '[data-tour="coverage-fill"]',
        placement: "left",
        whenMissing: "Fill shows on a site card when someone has called off a shift.",
      },
      {
        title: "A client asked for more",
        body: "A client's Request more staff from their app shows here with their note. Offer opens the same ranked list for the new open shifts.",
        targetSelector: '[data-tour="coverage-offer"]',
        placement: "left",
        whenMissing: "Offer shows when a client has asked for more people from their app.",
      },
      {
        title: "Offer to the top people",
        body: "Offer to the top 2 now offers the seat to the two best people (two for each open seat); Pick one person offers it to just one. The first to press Take it in their crew app gets it.",
        targetSelector: '[data-tour="coverage-offer-top"]',
        placement: "top",
        whenMissing: "This button is in the fill list that Fill or Offer opens.",
      },
      {
        title: "Add a post, add shifts",
        body: "Add a post puts a named post at a client's site with the qualifications it needs (names from your list on Team, a new one joins it) and the client's hourly rate. Add shifts puts a post on a day with a start, an end and how many people it needs.",
        targetSelector: '[data-tour="coverage-add-post"], [data-tour="coverage-add-shift"]',
        placement: "top",
      },
      {
        title: "Another day",
        body: "The board shows one day. Pick another day here.",
        targetSelector: '[data-tour="coverage-day"]',
        placement: "bottom",
      },
      {
        title: "Live hours",
        body: "Who is on the clock now, hours this week, the overtime forecast, who is heading into overtime by Sunday, and a Swap that moves a shift to someone with no overtime.",
        targetSelector: '[data-tour="coverage-tab-hours"]',
        placement: "bottom",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="coverage-fill"], [data-tour="coverage-offer"]',
        advance: "click",
        title: "Open a fill list",
        body: "Click Fill (or Offer) on a site card. We'll look at the list and close it without offering anything.",
        placement: "left",
        whenMissing: "No shift needs filling on this day. Pick another day with the day box, then come back to this step.",
      },
      {
        targetSelector: '[data-tour="coverage-fill-panel"]',
        advance: "next",
        waitForMs: 2000,
        title: "The ranked list",
        body: "Each person shows their hours this week, what they would end at and how far they are from their home address. No overtime first, then the closest. Busy then, Called off, Not qualified and Expired (a qualification past its date) are at the bottom and are never offered. Click Next.",
        placement: "left",
      },
      {
        targetSelector: '[data-tour="coverage-fill-panel"]',
        advance: "next",
        title: "Close without offering",
        body: "Press Close at the top of the list. Nothing was offered. When you do offer, the people you picked see Shift offered in their crew app. Click Finish.",
        placement: "left",
      },
    ],
  },
  oliver_crew_performance: {
    body:
      "Per-worker numbers for the dates you pick: jobs assigned and completed, revenue, labor cost, profit, average job and completion rate. Use it for coaching rather than league tables; a low completion rate is usually a scheduling problem, not a person problem.",
  },

  // ── Workflow & Automations: dissolved 23 Oct 2026 ──────────────────────
  // OLIVER's Workflows is ARGUS > Workflows filtered to OLIVER (the Dashboard's
  // "Workflows for your office", step above); Customer & Crew Portals is under
  // Customers; Add-ons is a section of Plan & Pricing.
  // OLIVER app versions (approved 19 Nov 2026, mockup screen 1): Settings > OLIVER > Your apps. The practice
  // looks at the cards and What's on your app and picks nothing.
  oliver_app_versions: {
    title: "Your apps",
    body:
      "What your crew app is for (On-site, Staffing or Front Desk) and where your customers' app starts. With Front Desk picked, Front Desk setup holds your rooms and equipment, staff PINs, the lobby form and your counter tablets. A pick changes the words both apps use and which screens they show. Your customers always see your business's own name, logo, colors and address.",
    onPage: [
      {
        title: "What is your crew app for?",
        body: "Pick one card. On-site is work at the customer's place; Staffing is people at sites and shifts; Front Desk is a shared tablet at your counter. The crew app comes with OLIVER Pro and Business. You can change it later; nothing you entered is lost.",
        targetSelector: '[data-tour="app-versions-crew"]',
        placement: "bottom",
      },
      {
        title: "Staffing",
        body: "Who is on, call-offs filled in one tap, live hours and overtime before you assign. The office runs it from Invoicing & Administration, Jobs, Coverage.",
        targetSelector: '[data-tour="app-versions-staffing"]',
        placement: "bottom",
      },
      {
        title: "Front Desk",
        body: "A shared tablet at your counter that nobody signs in to: check guests in, book a person with a room and equipment, the lobby intake form, and checkout with a staff PIN.",
        targetSelector: '[data-tour="app-versions-front-desk"]',
        placement: "bottom",
      },
      {
        title: "Front Desk setup: rooms and equipment",
        body: "What can be booked with a person. A room's clean-up minutes keep it busy after each booking, so the tablet never offers a time it is still being cleaned.",
        targetSelector: '[data-tour="front-desk-rooms"]',
        placement: "top",
        whenMissing: "Front Desk setup shows here when Front Desk is the picked card.",
        // PBP-16 (28 Nov 2026): left out unless the business picked Front Desk.
        needs: { crewApp: "front_desk" },
      },
      {
        title: "Staff PINs",
        body: "Anyone can check guests in; money needs a staff PIN, and the checkout is saved under that person. Set PIN beside each person who may take money. 4 to 6 digits, each person's their own.",
        targetSelector: '[data-tour="front-desk-pins"]',
        placement: "top",
        whenMissing: "Front Desk setup shows here when Front Desk is the picked card.",
        // PBP-16 (28 Nov 2026): left out unless the business picked Front Desk.
        needs: { crewApp: "front_desk" },
      },
      {
        title: "Lobby intake form",
        body: "Tick it on, give it a heading and add questions (a written answer or a choice). Guests sign it on the tablet; the board warns about anyone who has not.",
        targetSelector: '[data-tour="front-desk-form"]',
        placement: "top",
        whenMissing: "Front Desk setup shows here when Front Desk is the picked card.",
        // PBP-16 (28 Nov 2026): left out unless the business picked Front Desk.
        needs: { crewApp: "front_desk" },
      },
      {
        title: "Front desk tablets",
        body: "Add a tablet shows a 6-digit code for 15 minutes. On the tablet, open your crew app address with /desk and type it once; after that the tablet needs no sign-in. Remove stops a tablet at once.",
        targetSelector: '[data-tour="front-desk-tablets"]',
        placement: "top",
        whenMissing: "Front Desk setup shows here when Front Desk is the picked card.",
        // PBP-16 (28 Nov 2026): left out unless the business picked Front Desk.
        needs: { crewApp: "front_desk" },
      },
      {
        title: "The words your apps use",
        body: "A piece of work, the people you serve, your team and where: Job, Customer, Crew and Job address for On-site; Shift, Client, Team and Site for Staffing; Appointment, Guest, Team and Room for Front Desk.",
        targetSelector: '[data-tour="app-versions-words"]',
        placement: "top",
      },
      {
        title: "Your customers' app",
        body: "Pick where it starts (General, On-site customers, Staffing clients or Front Desk guests), then switch on what fits. These are the same switches as Buttons & functions on the Customer & Crew Portals Look tab.",
        targetSelector: '[data-tour="app-versions-customer"]',
        placement: "top",
      },
      {
        title: "What customers can do",
        body: "Green is on. Buy products and packages, Membership wallet and Live visit updates with photos are coming.",
        targetSelector: '[data-tour="app-versions-modules"]',
        placement: "top",
      },
      {
        title: "Add another crew app version",
        body: "For a business that needs two, for example On-site and a Front Desk tablet. The price is a recommendation that is not decided yet; the button opens with IDA Apps.",
        targetSelector: '[data-tour="app-versions-add"]',
        placement: "top",
      },
      {
        title: "What's on your app",
        body: "Each app as it is stored: its screens in order, what customers can do and its words. Change it in IDA Apps (coming) is where you will add screens and modules, up to what your plan allows.",
        targetSelector: '[data-tour="app-versions-on-app"]',
        placement: "top",
      },
    ],
    doIt: [
      {
        targetSelector: '[data-tour="app-versions-crew"]',
        advance: "next",
        title: "Look at the versions",
        body: "Read the cards. The one marked Picked is what your crew app is for now. Cards marked Coming cannot be picked yet. Don't pick anything for this practice. Click Next.",
        placement: "bottom",
      },
      {
        targetSelector: '[data-tour="front-desk-pins"]',
        advance: "next",
        // PBP-16 (28 Nov 2026): left out unless the business picked Front Desk.
        needs: { crewApp: "front_desk" },
        title: "Front Desk setup",
        body: "If Front Desk is picked, this is where the counter tablet is set up: rooms and equipment, staff PINs, the lobby form and the tablets. Read it; don't change anything for this practice. Click Next.",
        placement: "top",
        whenMissing: "Front Desk setup shows only while Front Desk is the picked card. Click Next.",
      },
      {
        targetSelector: '[data-tour="app-versions-words"]',
        advance: "next",
        title: "The words",
        body: "These four words are what your crew app and screens say for the version you picked. Click Next.",
        placement: "top",
      },
      {
        targetSelector: '[data-tour="app-versions-on-app"]',
        advance: "next",
        title: "What's on your app",
        body: "This is each app as your team and customers see it now. It is read only. Click Finish.",
        placement: "top",
      },
    ],
  },
  oliver_portals_hub: {
    title: "Customer & Crew Portals",
    body:
      "Your customer portal and crew portal: the look, both signup forms, custom domains and workflow. Customers see their jobs, quotes and invoices and can pay; crew see their schedule and paperwork. Fewer \"can you send me that again\" calls.",
    onPage: [
      {
        title: "The two portal cards",
        body:
          "Customer Portal and Crew Portal, each with its address, Open portal and Edit portal. The first Edit portal sets one up: Name (pick a subdomain), Look, Signup, Workflow, then Publish. After that the editor has Look, Signup form, Domain and Workflow tabs.",
        targetSelector: '[data-tour="oliver-portal-cards"]',
        placement: "bottom",
      },
      // D-PBP-S1-PORTALS-HOWTO (29 Nov 2026): the page's Your apps section had no stop.
      {
        title: "Your apps",
        body:
          "The addresses you hand out: Customer app, Crew app and, where your plan has it, Booking page, each with its QR code, Copy link, Open and Share. Under them: how someone puts one on their phone (iPhone: Safari, Share, Add to Home Screen; Android: Chrome, Install app or Add to home screen).",
        targetSelector: '[data-tour="oliver-portal-your-apps"]',
        placement: "top",
      },
    ],
  },
  oliver_workflow_settings: {
    body:
      "The rules behind your bookings, in three cards. Reschedule policy: whether customers can move or cancel a visit themselves, and how much notice they must give. After a booking is created: the confirmation email, whether an invoice is made, and whether a worker is assigned. Customer signup form: the fields a customer fills in to join your portal. Press Save workflow settings after a change.",
  },

  // ── Insights (the last group of the menu: Overview, Trends, Intelligence; Insights BI v2, 11 Nov 2026) ────────────────
  oliver_ia_insights_health: {
    title: "Insights Overview: what matters right now",
    body:
      "Insights is the last group of the OLIVER menu: Overview, Trends and Intelligence, also the tabs at the top of the page. The Overview fits on one screen: the date range and what to compare it with, your key numbers, the Doing well and Focus section, and six charts.",
    more:
      "Each key number has a small 12-month line and its change. Doing well and Focus holds three to five of each and is the most important part of the page. The six charts are Revenue collected, Score by area, Biggest changes, Revenue by service line, Receivables by how overdue and Jobs by service line. Every item in Doing well and Focus opens What this means: what the number is, what the change means and, for a Focus item, what to do (Try a small change, Revisit your strategy). Every chart has What is this? and a one-line note on whether you are doing well or badly. Click a bar in Score by area to filter the page; the arrow opens that area.",
    onPage: [
      { title: "The tabs", body: "Overview, Trends and Intelligence: the same three as the menu. All reports opens every report as a full table.", targetSelector: "[data-tour=\"insights-tabs\"]", placement: "bottom" },
      { title: "Date range and compare", body: "Pick 1, 3, 6 or 12 months, and compare with the previous period or the same period last year. Every number, chart and Doing well or Focus item on the page uses this one comparison. A compare your history cannot hold yet is grayed out.", targetSelector: "[data-tour=\"insights-slicers\"]", placement: "bottom" },
      { title: "Your key numbers", body: "The OLIVER score first, then the numbers that matter most, each with its last 12 months and its change. Click one for its 12-month trend: this period against the one you compare with, in plain words.", targetSelector: "[data-tour=\"insights-kpis\"]", placement: "bottom" },
      { title: "Doing well and Focus", body: "Three to five of each: what is moving the right way, and what needs you, the biggest items marked Major. Click an item, or What this means, for a plain explanation; What to do gives a small change to try and a bigger rethink.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "The charts", body: "Six charts of your real numbers. The question mark on each says what it shows, and the line under it says how you are doing. Hover for exact numbers; Details or Full table goes deeper.", targetSelector: "[data-tour=\"insights-visuals\"]", placement: "left" },
    ],
    // Self Guided for "Insights basics" and "Reading your Insights" (Help; Insights BI v2, 11 Nov 2026): look and open only.
    doIt: [
      {
        targetSelector: "[data-tour=\"insights-slicers\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Date range and compare",
        body: "Every number on the page follows these: the months you look at, and what they are compared with.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-kpis\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Your key numbers",
        body: "Your OLIVER score, then the numbers that matter most. Green arrows are moving the right way; red, the wrong way. Click one for its trend over the year.",
        placement: "bottom",
      },
      {
        targetSelector: "[data-tour=\"insights-ida-says\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Doing well and Focus",
        body: "The most important part of the page: three to five things going well (green), and three to five to focus on (amber, the biggest marked Major in a darker amber), biggest first.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-what-to-do\"]",
        advance: "click",
        waitForMs: 8000,
        title: "What to do about it",
        body: "Click What to do on a Focus item, Collection Rate down 3 points for example.",
        placement: "right",
      },
      {
        targetSelector: "[data-tour=\"insights-actions\"]",
        advance: "next",
        waitForMs: 8000,
        title: "Two ways to act",
        body: "Try a small change: one thing to do this week. Revisit your strategy: the bigger rethink if the small change is not enough. Above them, what the number is and what the change means. Close it with the X when you are done.",
        placement: "top",
      },
    ],
  },
  oliver_ia_insights_trends: {
    title: "Trends: how each area is moving",
    body:
      "Trends fits on one screen: your Trends score and each area's main number, the Doing well and Focus section for every Trends area, and a small chart for each area with its score and its last 12 months. Click an area's chart to open it.",
    more:
      "The areas are Revenue & Cash, Jobs & Operations, Sales Pipeline, Crew & Capacity, and Customer Retention. An area opens on one screen too: its numbers (click one for its 12-month trend, then Show it on the main chart), its own Doing well and Focus (See the trend opens the number behind each), and six charts, then its reports by section. Click a bar or a slice to filter the page to that item; Full table opens a report, Receivables Aging for example, where you can search, sort, filter and export every row.",
    onPage: [
      { title: "Each area", body: "One small chart per area: its score, its main number over 12 months, and how many things are going well or need you. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "Doing well and Focus", body: "Across every Trends area, the biggest moves either way. Each opens What this means.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
      { title: "Every report", body: "All reports opens every report as a full table: search, sort, filter and export, with the area's other reports on the left.", targetSelector: "[data-tour=\"insights-all-reports\"]", placement: "left" },
    ],
  },
  // IDA as your manager (16 Nov 2026, MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, built as drawn). IDA Ultra since 17 Nov 2026; names from src/lib/managerNames.ts; behind VITE_IDA_MANAGERS.
  // 7 Dec 2026: this row opens the one plan screen with its plan picked (journeys/content/planTabsContent.ts).
  oliver_ia_insights_office_plan: strategyRowContent("oliver"),
  oliver_ia_insights_intelligence: {
    title: "Intelligence: where things are heading",
    body:
      "The modeled view, in the same one-screen shape as Trends: the Intelligence score, the Doing well and Focus section from what the models read, and a small chart per area with its history and the next three months projected. A projection is a reading of your last 12 months, not a promise.",
    more:
      "The areas are Demand Forecast, Cash Pressure, Pipeline Revenue, Churn & Retention, and Crew Utilization; the likely range is shaded. An area shows its forecast, the months that were unusual and its reports as full tables.",
    onPage: [
      { title: "Each area", body: "Its score, its main number and the next three months projected. Click one to open the area.", targetSelector: "[data-tour=\"insights-first-visual\"]", placement: "bottom" },
      { title: "What the models read", body: "What is heading the right way, and what is heading the wrong way, with what to do about it.", targetSelector: "[data-tour=\"insights-ida-says\"]", placement: "right" },
    ],
  },
  oliver_ia_insights_reports: {
    title: "Every OLIVER report, as a full table",
    body:
      "Every OLIVER report from every area, listed on the left by area and section with a search. Category chips above the list (all of them on by default, with how many reports each holds) narrow it: pick one or more and the list shows the reports in any of them, and your pick is remembered. The open report is a full table: search it, filter it, click a column to sort, export it as a CSV, and click a row for its detail. Full analysis shows the report's longer reading. Only one area opens the same report with just that area's list.",
  },

  // Added 2026-09-01 — the last OLIVER nav pages with no teaching copy.
  oliver_settings: {
    title: "Business Setup: payments and the details every document inherits",
    body:
      "Stripe Connect, your invoice template and your business profile. Every quote, invoice and proposal a customer receives is built from what's here, so a blank field shows up as a blank on a document someone is being asked to pay.",
    onPage: [
      {
        title: "Payments: Stripe Connect",
        body:
          "Connect Stripe opens Stripe's own setup: business name, EIN, bank account and an ID photo, about five minutes. Once charges are enabled you can send invoices customers pay by card or ACH, and Stripe sends the money straight to your bank. Continue setup finishes an unfinished one; Refresh status re-reads it.",
      },
      {
        // 22 Nov 2026 (Brandon: "invoices should always have a due date, it should be part of onboarding").
        title: "Payment terms: when your invoices are due",
        body: "Pick Due on receipt, Net 15, Net 30, Net 45 or Net 60 under Invoice template, then Save template. Every invoice you send without its own due date is due that many days after the day you send it, so late ones show on AR aging and reminders go out. Setup asks the same question (OLIVER · Payments, Net 30 picked for you).",
        targetSelector: "[data-payment-terms]",
        placement: "top",
        whenMissing: "Payment terms is under Invoice template, further down this page.",
      },
      // D-PBP-S1-BUSINESSSETUP-HOWTO (29 Nov 2026): the page's QuickBooks and Business profile cards had no stop.
      {
        title: "Accounting: QuickBooks Online",
        body:
          "For a business whose accountant stays on QuickBooks: it sends your customers, invoices, payments and refunds to QuickBooks, one way, and What gets sent to QuickBooks? lists exactly what. Until it is switched on for your account the card says Not available yet and Connect QuickBooks is gray. Moving your books OFF QuickBooks is a different job: Ledger & Reporting > Ledger > Accounting > Move from QuickBooks.",
      },
      {
        title: "Business profile",
        body:
          "Your logo (Upload, From website or Paste URL), accent color, address and contact details. Every quote, invoice and proposal is built from them.",
      },
      {
        title: "Fill this before you send anything",
        body:
          "A quote from a business with no logo, no phone number and a generic sender reads as suspicious, and money documents are exactly where suspicion costs you. Ten minutes here pays for itself on the first send.",
      },
    ],
  },
  oliver_team_access: {
    body:
      "Who on your team can get in, and what they're allowed to do. Give people the least they need: an office admin rarely needs to change pricing, and a crew member rarely needs invoices.",
    onPage: [
      {
        // Brandon, 16 Nov 2026: a consultant sees pay only when the business turns it on.
        title: "Your consultant and pay",
        body: "On Pay estimate your consultant sees hours, never rates or amounts. Tick Let my consultant see pay to let them compare pay with the work; they still can never change anything, and every change of this switch is recorded.",
        targetSelector: '[data-tour="oliver-consultant-pay"]',
        placement: "top",
        whenMissing: "Your consultant and pay shows here on plans with Pay estimate (OLIVER Standard and up).",
      },
    ],
  },
  oliver_locations: {
    body:
      "For businesses running from more than one place. Each location has its own jobs, team, invoices and reports, and the Location picker at the top of the page switches between them.",
  },
  // ── Added 21 Oct 2026 (Ask ARGUS help index: every menu page has a tour) ──
  oliver_dispatch: {
    title: "Dispatch: who takes each job",
    body:
      "Assign and offer jobs to your team: pick a worker under Select worker and press Offer. The worker accepts or declines on their device, and the job shows who has it (Unassigned, Offered, Assigned). Use it when jobs come in faster than you can phone around.",
  },
  oliver_reschedule_requests: {
    title: "Reschedule Queue: customers asking to move a visit",
    body:
      "When a customer asks to move a visit from their portal, the request waits here. Approve or Decline and the customer is emailed either way, so nobody is left wondering.",
  },
};
