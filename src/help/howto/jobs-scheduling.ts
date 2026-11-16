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
  ],
};
