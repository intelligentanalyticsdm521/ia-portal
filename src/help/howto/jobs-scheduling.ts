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
  updated: "2026-11-16",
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
      steps: [
        "Open Invoicing & Administration → Team → Workers.",
        "Press + Add worker. (To put yourself on the crew, press Add yourself as a crew member.)",
        "Type their First name, Last name, Email and Phone, pick their Type (Employee or Contractor), and if you like their Hourly rate (optional), skills and service categories.",
        "Press Add worker. They show in the list as Never invited.",
        "Press Invite beside them to send them the address of the crew app. It says Invited until they sign in, then Signed in.",
        "Open a worker and set their Weekly availability, then Save: auto-scheduling uses those hours.",
      ],
    },
    {
      heading: "Steps: remove a worker from the crew",
      steps: [
        "Open Invoicing & Administration → Team → Workers and click the worker's row. Their card opens on the right.",
        "Scroll to the last section, Remove from the crew, and press Make inactive. It asks Make (their name) inactive? Press Yes, make inactive (or Keep to change nothing).",
        "An inactive worker can't sign in to the crew app, isn't offered for new jobs, and no longer counts as a user on your plan. Their jobs, time and pay stay on your reports. If they still had open jobs, the page says how many: assign those to someone else on Invoicing & Administration → Jobs → Job Board.",
        "Delete shows only for someone added by mistake, with no jobs, time or pay in your records. Press Delete, then Yes, delete: they come off the crew for good, and this can't be undone. Anyone with history can only be made inactive.",
        "To bring someone back, pick Inactive at the top of the Workers list, click their row and press Make active again. Only a business admin sees these buttons.",
      ],
    },
    {
      heading: "Troubleshooting: jobs, the schedule and the crew app",
      steps: [
        "A worker can't see their jobs: on Invoicing & Administration → Team → Workers, check they say Signed in. If they say Never invited or Invited, press Invite (or Send again) and have them open the address from that email on their phone.",
        "A job is missing from the schedule: open it on Invoicing & Administration → Jobs → Job Board and check it has a date and a worker. Jobs without a date wait under Needs scheduling.",
        "Auto-scheduling puts jobs at odd times: check each worker's Weekly availability on Workers, then Save.",
        "A worker you made inactive is missing from the list: pick Inactive at the top of Workers to see them. Make active again is refused when your plan has no user left: make another worker inactive or move to a bigger plan in Plan & Pricing.",
        "Delete isn't there for a worker: they have jobs, time or pay in your records, so the card says so and offers Make inactive, which keeps that history.",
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
  ],
};
