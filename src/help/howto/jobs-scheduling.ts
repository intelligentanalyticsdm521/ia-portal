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
  updated: "2026-10-31",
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
        "Keep New job picked (pick New quote instead if the customer needs a price first) and click Continue — open new job form.",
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
  ],
};
