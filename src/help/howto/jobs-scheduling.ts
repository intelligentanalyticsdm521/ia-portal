import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "jobs-scheduling",
  group: "oliver",
  title: "Create, schedule and assign a job",
  short: "Jobs and scheduling",
  answer:
    "Jobs are the work itself, from inquiry to paid. They live in {path}. That page shows every job by status, with + New job, and opening a job is where you schedule it, assign a worker and start the invoice.",
  learn: "To learn how to create and schedule one:",
  path: ["Invoicing & Administration", "Jobs", "Job Board"],
  open: { label: "Open the Job Board", route: "/app/services/oliver_job_board" },
  tour: ["oliver.oliver_job_board", "oliver.oliver_schedule", "oliver.oliver_dispatch"],
  selfGuided: ["oliver.oliver_job_board"],
  asks: [
    "how do I create a job",
    "how do I schedule a job",
    "how do I assign a job to a worker",
    "add a new job",
    "where are my jobs",
    "put a job on the calendar",
    "send a job to my crew",
    "offer a job to a worker",
    "change a job's status",
    "reschedule a job",
    "how do I approve a reschedule request",
    "how do I move a job to another day",
    "how do I add the schedule to my google calendar",
    "how do I subscribe to the job calendar",
  ],
  minutes: 5,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What a job is",
      text: [
        "A job is one piece of work for one customer: what, where, when and who. The Job Board shows every job in six tiles, Quotes, Scheduled, In Progress, Job Completed, Job Closed and Cancelled, as a Kanban board or a List. A finished job is what you invoice.",
      ],
    },
    {
      heading: "Create a job",
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board and click + New job.",
        "Search for the customer and pick them, or create a new one there.",
        "Click Next: what and when.",
        "Keep New job picked (pick New quote instead if the customer needs a price first) and click Continue: open new job form.",
        "Keep One-time (or pick Recurring for repeat work), type a Job title and pick the Location.",
        "Set the Scheduled start and Scheduled end, or leave them for later.",
        "Add Customer notes (visible in portal), Internal team notes and any line items.",
        "Click Create job. Save as draft keeps it unfinished.",
      ],
    },
    {
      heading: "Schedule it",
      steps: [
        "Click the job on the Job Board to open it.",
        "Under Quick actions, click Schedule job (Reschedule once it has a date). It shows the week, so you can see what is free; pick the day and time there.",
        "Or open Invoicing & Administration → Jobs → Schedule and drag the job from Needs scheduling onto a day.",
      ],
    },
    {
      heading: "Assign a worker",
      asks: ["assign a job to a worker", "put a worker on a job"],
      steps: [
        "In the open job, click the Workers & Time tab.",
        "Click + Add worker and pick the person under Assign a worker.",
        "Or offer it: open Invoicing & Administration → Jobs → Dispatch, pick a name under Select worker on the job's row and click Offer. The worker accepts or declines on their device.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The status pill at the top of an open job moves it along: Scheduled, In Progress, Completed and so on.",
        "When the job is done, + Create invoice under Quick actions opens Invoices with the customer and the job filled in.",
        "Workers are added under Invoicing & Administration → Team → Workers.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: add a worker",
      asks: ["how do I add a technician", "add a crew member", "where are my workers"],
      steps: [
        "Open Invoicing & Administration → Team → Workers.",
        "Press + Add worker. (To put yourself on the crew, press Add yourself as a crew member.)",
        "Type their First name, Last name, Email and Phone, pick their Type (Employee or Contractor), and if you like their Hourly rate (optional), skills and service categories.",
        "Press Add worker. They show in the list as Never invited.",
        "Press Invite beside them to send them the address of the crew app. It says Invited until they sign in, then Signed in.",
        "Open a worker and set their Weekly availability, then Save: auto-scheduling uses those hours.",
      ],
    },
    // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): src/lib/workerHold.ts,
    // src/components/oliver/WorkerRecordSummary.tsx and the Status and Crew app columns of OliverWorkersPage.tsx.
    {
      heading: "A crew member who is Waiting for approval",
      asks: ["what does waiting for approval mean on a worker", "why can't this worker be invited", "who added this crew member"],
      steps: [
        "When your consultant asks their IDA to add someone to your crew, the person shows on Invoicing & Administration → Team → Workers with an amber Waiting pill in the Status column and No invite sent under Crew app. They are in the first list with your active crew, not under Inactive.",
        "While they wait they cannot sign in to the crew app, cannot be put on a job and cannot be invited. They do not use a crew seat until they are approved.",
        "To answer, press Ask IDA and open Needs you: Approve makes them active and sends their invite; Approve, but don't invite yet makes them active only; Decline takes them off your crew list. The Workers page cannot make a waiting person active.",
        "Click the person to see who added them (Added by the consultant's name, their agency in brackets, via IDA, with the date) and the Activity list of what happened, newest first.",
      ],
    },
    {
      heading: "Steps: remove a worker from the crew",
      steps: [
        "Open Invoicing & Administration → Team → Workers. The list has All, Employees, Contractors and Inactive.",
        "There is no Delete button for a worker yet, because their past jobs and hours stay on your reports. To stop giving them work, take them off your jobs on Invoicing & Administration → Jobs → Job Board, and clear their Weekly availability, then Save.",
        "To have a worker made inactive, ask IDA \"remove a worker\" and press Open a support ticket under the answer: our team does it for you.",
      ],
    },
    {
      heading: "Troubleshooting: jobs, the schedule and the crew app",
      steps: [
        "A worker can't see their jobs: on Invoicing & Administration → Team → Workers, check they say Signed in. If they say Never invited or Invited, press Invite (or Send again) and have them open the address from that email on their phone.",
        "A job is missing from the schedule: open it on Invoicing & Administration → Jobs → Job Board and check it has a date and a worker. Jobs without a date wait under Needs scheduling.",
        "Auto-scheduling puts jobs at odd times: check each worker's Weekly availability on Workers, then Save.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Steps: answer a request to move a job (Reschedule Queue)",
      asks: ["a customer asked to change their appointment", "where do time change requests go", "how do I reschedule a visit"],
      steps: [
        "Open Invoicing & Administration → Jobs → Reschedule Queue (the page is titled Reschedule Requests). When a customer or a worker asks to move a scheduled job, the request lands here for you.",
        "Approve it to move the job, or click Decline. Declining asks Decline and keep the original time? and you click Yes, decline (or Keep to go back).",
        "To move a job yourself, open the job or service request, click Reschedule, pick the New start time and click Send new time. The customer gets the new time.",
        "Open a job and click Edit details to change its title, time or notes. New change order adds extra work the customer must agree to, with its own lines. Charge the default card on file, on the customer, takes payment from their saved card, so confirm the amount first.",
      ],
    },
    {
      heading: "Steps: see the schedule in your own calendar",
      asks: ["how do I see jobs in google calendar", "how do I sync my schedule with my phone calendar", "how do I get a link to a worker's calendar"],
      steps: [
        "Open Invoicing & Administration → Team → Workers and open a worker. Under Calendar sync, click Show subscribe URL and copy the link. Google Calendar, Outlook and Apple Calendar all work, and changes show within about 15 minutes.",
        "Click One-click subscribe to add it to the calendar app on your computer or phone, or click Add to Google Calendar to add it to Google Calendar.",
        "If the link ever gets shared by mistake, click Rotate token. The old link stops working and you subscribe again with the new one.",
      ],
    },
    {
      heading: "Steps: finish the setup hints on the Invoicing & Administration Dashboard",
      asks: ["what should I set up first in oliver", "what are the setup tips on the invoicing dashboard", "how do I publish my customer portal"],
      steps: [
        "Open Invoicing & Administration → Dashboard. Setup hints show what is still to do, and each goes away once it is done.",
        "Invite your crew: click Add a worker to add the people who work jobs. Workers see their jobs in the crew portal.",
        "Publish your customer portal: click Open portal hub and finish the portal. Pick a subdomain or bring your own domain, so customers can serve themselves.",
        "Switch on a workflow: click Open Workflows for your office and start one from a template. A workflow does the next step for you when a booking is confirmed, a job is finished or an invoice is paid.",
        "Customize your signup form: click Edit signup form to say what you need from customers when they sign up, such as their service address and key questions.",
      ],
    },
    // 17 Nov 2026 (D-IDA-BASIC-WRONG-ANSWER-COLD-SENDER): every jobs and team screen, card and button, read from the code.
    {
      heading: "Steps: cancel a job, or change its status",
      asks: ["how do I cancel a job", "how do I delete a job", "how do I mark a job complete"],
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board and click the job to open it.",
        "Click the status pill under the job's title, at the top. It lists Inquiry, Quoted, Scheduled, Dispatched, Assigned, In progress, Completed, Invoiced, Paid and Canceled; the one it is on says current.",
        "To cancel the job, pick Canceled. It leaves the active tiles and shows under Job Closed, and later on Invoicing & Administration → Jobs → Archive with the Canceled filter.",
        "To finish a job, pick Completed. It moves to Job Completed, ready for + Create invoice.",
        "There is no Delete for a job: a canceled job stays on your records. To bring one back, open it and pick another status.",
        "On the board you can also move a job without opening it: on a computer, drag its card to another tile; on a phone, use Move to on the job and pick the tile.",
        "Canceling a job does not cancel its invoice. If one was sent, open it on Invoicing & Administration → Billing → Invoices and click Void.",
      ],
    },
    {
      heading: "Steps: find a job on the Job Board (Kanban, List, weeks and filters)",
      asks: ["I can't find a job on the board", "how do I see next week's jobs", "how do I see jobs with nobody assigned"],
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board. Kanban shows the tiles side by side; List shows one table. Clicking a tile's name opens that tile's jobs in the List, and Back to board returns.",
        "The board shows one week at a time. Use Previous week and Next week, or Back to this week. Switch on All dates to see every job whatever its date. Jobs with no date show every week.",
        "Search by title or customer. Filter by worker with All workers or Unassigned only, and by kind with All types, Recurring only or One-off only. With more than one location, the Location box narrows it to one.",
        "Open the full calendar goes to the Schedule page.",
        "A job that is paid or canceled more than a week ago is on Invoicing & Administration → Jobs → Archive: pick Last 7 days, Last 30 days, Last 90 days, Last 12 months or All time, and All closed, Paid or Canceled.",
      ],
    },
    {
      heading: "Steps: add priced lines, hours or a change order to a job",
      asks: ["how do I add a charge to a job", "how do I log hours on a job", "the customer wants extra work added"],
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board and click the job. Its tabs are Details, Line items, Workers & Time and Proof of Work.",
        "Line items: add what the job includes from your catalog or as a custom line, then click Save line items. The job total updates, and the invoice you make from the job starts with these lines.",
        "Workers & Time: beside each assigned worker, type the Hours they worked and save. Those hours feed the job's Profitability and the Pay estimate.",
        "Extra work the customer must agree to: click New change order. Say why, add lines under Add to the job (or tick lines under Take off the job), and click Save change order. Copy the customer's signing link and send it. It shows Open for the customer to sign until they do, then who signed it and when.",
        "Edit details, under Quick actions, changes the Title, Scheduled start, Scheduled end and the Team notes (internal). Click Save details.",
      ],
    },
    {
      heading: "Steps: check the photos and proof of work a worker sent",
      asks: ["where are the photos my crew took", "how do I approve proof of work", "how do I reject a worker's photos"],
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board, click the job and open the Proof of Work tab.",
        "Each proof the worker sent from the crew app is listed as Pending review, Approved or Rejected.",
        "Click Approve to accept it. To send it back, type a note (it is shown to the crew) and click Reject.",
        "Reopen review puts a decided one back to Pending review.",
      ],
    },
    {
      heading: "Steps: offer a job to a worker on Dispatch",
      asks: ["how do I dispatch a job", "a worker declined a job", "how do I see which jobs still need a worker"],
      steps: [
        "Open Invoicing & Administration → Jobs → Dispatch. A job shows here once it is scheduled. The cards at the top count Unassigned, Offered, Assigned and Active workers.",
        "Filter with All ready, Scheduled (unassigned), Dispatched (offered) and Assigned, or search by job, customer or worker.",
        "On the job's row, pick a name under Select worker (it shows how many active jobs each person has) and click Offer.",
        "The worker accepts or declines in the crew app. The row says Offered to them while it waits, Assigned to them once they accept, or Declined by them.",
        "After a decline, pick someone else and click Re-offer.",
        "To put someone on a job without asking them, open the job, go to Workers & Time and use + Add worker.",
      ],
    },
    {
      heading: "Steps: use the Schedule page",
      asks: ["where is the calendar of jobs", "how do I drag a job to another day", "what are booking requests on the schedule"],
      steps: [
        "Open Invoicing & Administration → Jobs → Schedule. It shows your jobs and the times customers booked from your booking pages, with counts for Today, Upcoming (60d), Jobs and Booking requests.",
        "Jobs with no date wait under Needs scheduling. On a computer, drag one onto a day. On a phone, pick a day for it under Schedule for.",
        "A job dropped on a day is set for 9:00 AM. Open the job to change the time or assign a worker. Moving a job that already has a time keeps its time of day and its length.",
        "Click a job to open it. Click a Booking request to confirm it on Service Requests.",
        "Click a day to open it hour by hour. Pick How long?, click a free time and click Add job at that time to make a new job there.",
      ],
    },
    {
      heading: "Steps: invite a worker to the crew app, and choose what they can do on site",
      asks: ["how do I give a worker the crew app", "how do I let a worker take payment", "how do I resend a worker's invite"],
      steps: [
        "Open Invoicing & Administration → Team → Workers.",
        "Click Invite beside the worker. They are emailed the address of your crew app: it is the same address every time and it does not expire. The row says Invited, then Signed in. Send again resends it.",
        "If it says the invite was not sent, the reason follows: there is no email address on their record, they are not an active crew member, or they asked not to receive messages.",
        "To choose what they may do on site, click the worker and scroll to On site, in the crew app. Tick or untick Can quote on site, Can send quotes, Can add custom lines and Can take payment. Each box saves when you click it.",
        "The crew app shows prices, never your costs, and a worker never sees pay.",
        "To put the app on a phone, the worker opens the link, then adds it to the Home Screen. The steps for iPhone and Android are on Invoicing & Administration → Customers → Customer & Crew Portals, under Your apps.",
      ],
    },
    {
      heading: "Steps: change a worker's details, pay, skills, locations and hours",
      asks: ["how do I change a worker's hourly rate", "how do I set which days someone works", "how do I make someone a contractor"],
      steps: [
        "Open Invoicing & Administration → Team → Workers and click the worker. Filter the list with All, Employees, Contractors and Inactive, or search by name or email.",
        "Profile: First name, Last name, Email, Phone and Type (Employee or Contractor).",
        "Pay: Rate from now on (optional) and Pay type. A pay period that has started keeps the rate it started with.",
        "Specialties: tick their Service categories, and type Regions / territories and Skills separated by commas. Auto-assign uses them to match jobs.",
        "Locations: tick the locations they can be scheduled at. Leave all off to keep them on the default location.",
        "Weekly availability: for each day click + Add and set the hours, or leave the day Off. Remove takes a window away.",
        "Click Save. Auto-scheduling uses these hours and the jobs they already have.",
        "A worker is a person on your crew. Someone who needs to sign in to this Portal is a team member: Account menu (top right) → Business settings → Team Members.",
      ],
    },
    {
      heading: "Steps: see how each worker is doing (Performance)",
      asks: ["who is my best worker", "how many jobs did each worker finish", "where is crew performance"],
      steps: [
        "Open Invoicing & Administration → Team → Performance. The page is titled Team Performance.",
        "The cards show Team revenue (paid invoices in the range), Labor cost, Profit and Top by revenue.",
        "The table shows each person's Assigned and Completed jobs, Revenue, Labor cost and Profit. Filter with All, Employees and Contractors, or search by name.",
        "With more than one location, By location shows the same numbers for each location.",
        "Labor cost needs hours on the jobs and a rate on the worker. If it is empty, add the hours on each job's Workers & Time tab.",
        "This page is about people. Reports about jobs, quotes and money are on Invoicing & Administration → Insights → Overview, and what you owe each person is on Invoicing & Administration → Team → Pay estimate.",
      ],
    },
    {
      heading: "Steps: make a job that repeats (recurring)",
      asks: ["how do I set up a weekly job", "how do I make a recurring job", "how do I schedule monthly maintenance"],
      steps: [
        "Open Invoicing & Administration → Jobs → Job Board and click + New job. Pick the customer, click Next: what and when, keep New job and continue.",
        "At the top of the form switch One-time to Recurring.",
        "Pick the Recurring product/service: a service from your catalog with a weekly, monthly or other recurring price. If the list is empty, add a recurring price to the service first on Invoicing & Administration → Products & Services → Products & Services.",
        "Set the First occurrence date, the Job title and the notes.",
        "Choose how it is billed each cycle: Auto-charge charges the customer's default card on file, and Send invoice emails them a payment link each cycle with the Days until invoice is due. Auto-charge needs a card saved on the customer first.",
        "Click Create subscription & first job. The subscription shows on Invoicing & Administration → Billing → Subscriptions, and each cycle makes the next job.",
      ],
    },
    {
      heading: "Which is which: Job Board, Schedule, Dispatch, Reschedule Queue, Booking and calendar sync",
      asks: ["what is the difference between schedule and dispatch", "where do I schedule jobs", "what is the reschedule queue for"],
      steps: [
        "Job Board is every job by status, and where you make one: Invoicing & Administration → Jobs → Job Board.",
        "Schedule is the calendar: which day each job is on, and the jobs still waiting for a day. Invoicing & Administration → Jobs → Schedule.",
        "Dispatch is who does it: offer a scheduled job to a worker. Invoicing & Administration → Jobs → Dispatch.",
        "Reschedule Queue is requests from customers and workers to move a job, waiting for your yes or no. Invoicing & Administration → Jobs → Reschedule Queue.",
        "Booking is the public page where customers pick a time themselves. Invoicing & Administration → Customers → Booking. What they book waits on Invoicing & Administration → Customers → Service Requests.",
        "Calendar sync has two parts. Calendar sync on the Booking page connects your Google or Microsoft 365 calendar so busy times are hidden and bookings are added to it. Calendar sync on a worker (Invoicing & Administration → Team → Workers) is a link that shows that worker's jobs in any calendar app.",
      ],
    },
  ],
};
