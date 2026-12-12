import type { HelpTopic } from "./types";

// Time off requests, Home's Needs you, and time off on the schedule (STELLA Payroll paid time off, decision D13; the
// mockup walks/MOCKUP_STELLA_PAYROLL_PTO_2026-12-08.html part 3, approved by Brandon 7 Dec 2026 with the recommended
// answer on all 5 cards, D17; decision 2: requests are answered next to the team and the schedule). Words read 7 Dec 2026
// from src/pages/oliver/OliverTimeOffRequestsPage.tsx, src/components/oliver/TimeOffSchedule.tsx,
// src/components/oliver/TimeOffNeedsYou.tsx and oliver-api routes/teamTimeOff.js. The rules, holidays and balances
// are How To payroll-time-off. Tour: OLIVER's Time off requests and Schedule stops (journeys/content/oliverPages.ts).
// Self Guided opens the Approve window and leaves with Back, and opens Say no and leaves with Close: nothing is answered.
export const TOPIC: HelpTopic = {
  id: "time-off-requests",
  group: "oliver",
  title: "Answer time off requests and cover the jobs",
  short: "Time off requests",
  answer:
    "Time off requests are the days off your crew asks for in the crew app. You answer them in {path}: each request shows the person's jobs those days, and Approve moves the jobs to someone else in the same step. Approved days show as Off on the schedule, and paid time off goes on the right payroll by itself. Home shows a Needs you card while one waits.",
  learn: "To learn how to answer a request and cover the jobs:",
  path: ["Invoicing & Administration", "Team", "Time off requests"],
  open: { label: "Open Time off requests", route: "/app/services/oliver_workers?view=time_off" },
  tour: ["oliver.oliver_time_off_requests", "oliver.oliver_schedule"],
  selfGuided: ["oliver.oliver_time_off_requests", "oliver.oliver_schedule"],
  asks: [
    "time off requests",
    "approve time off",
    "approve a vacation request",
    "say no to a day off",
    "who covers the jobs when someone is off",
    "who's off this week",
    "book anyway",
    "needs you time off",
    "day off request",
  ],
  minutes: 5,
  updated: "2026-12-07",
  sections: [
    {
      heading: "Steps: approve a request and move the jobs",
      open: { label: "Open Time off requests", route: "/app/services/oliver_workers?view=time_off" },
      asks: ["approve and move jobs", "approve time off request", "who takes the jobs", "move a job to another day when someone is off", "leave a job unassigned", "see the jobs on a time off request", "answer time off from home"],
      steps: [
        "Open Invoicing & Administration → Team → Time off requests, or press Answer on Home's Needs you card. The line under the title counts what waits and what was answered this month.",
        "Each request says who, the days, the hours (for example 16.00 hr vacation, or 8.00 hr vacation + 8.00 hr unpaid), their note, and the jobs they are on those days. See the jobs lists each job and its day.",
        "Press the request's Approve button: it names the person (Approve and move Luis's jobs), or reads Approve when they have no jobs those days. The window lists each job with who takes it: IDA suggests someone with the same skills who is free that day. Change any line: pick another person, Move to their next working day, or Leave it unassigned. Under each job, Then says who has it, which day and what time once you approve.",
        "The window says what is paid and on which payroll, and that the person gets a notice in the crew app and their days show as Off on the schedule.",
        "Press Approve. The green line lists each job with who has it now, its day and its time. Back leaves everything as it was. A job moved to another day keeps its time; if one could not be moved, the green line says so and you move it on the schedule.",
      ],
    },
    {
      heading: "Steps: say no to a request",
      open: { label: "Open Time off requests", route: "/app/services/oliver_workers?view=time_off" },
      asks: ["decline time off", "say no to time off", "deny a vacation request", "tell them why i said no"],
      steps: [
        "Open Invoicing & Administration → Team → Time off requests and press Say no on the request.",
        "Type Why if you like (optional; they see it).",
        "Press Say no. They get a notice in the crew app. Back leaves the request waiting.",
      ],
    },
    {
      heading: "Steps: see who's off on the schedule",
      open: { label: "Open Schedule", route: "/app/services/oliver_schedule" },
      asks: ["who's off this week", "see time off on the schedule", "paid holidays on the schedule", "book someone who is off", "book anyway", "is someone off that day"],
      steps: [
        "Open Invoicing & Administration → Jobs → Schedule. The Who's off card sits shut under one line that names who is off this week; click Show the week to open the week by person: approved time off shows as Off, paid holidays show for everyone, and the other days show each person's job count. ‹ and › move a week back or ahead. On a phone it shows one day at a time with Back and Next.",
        "Putting someone on a job on a day they are off asks first: Book anyway? with their name and day. Nothing is saved and no Assigning shows until you answer: Book anyway saves it and says who was added to this job, with Undo; Cancel says Not booked and that the person stays off this job, and the job is as it was. It asks the same on a job's + Add worker, the Assign panel, a job moved to another day, and Offer on Invoicing & Administration → Jobs → Dispatch.",
        "The link under the week opens Time off requests.",
      ],
    },
    {
      heading: "How requests and pay fit together",
      asks: ["does approved time off go on payroll", "where do i answer time off on payroll", "unpaid time off request", "can my crew ask for unpaid time off", "what if they ask for more than they have"],
      text: [
        "Requests are answered here, not on Payroll: Ledger & Reporting, Payroll, Time off, Requests shows the same list to read. Approved paid time off goes on the payroll for those days by itself.",
        "A request past the person's balance arrives with the rest marked unpaid; balances never go below zero. Unpaid is a kind of request: it shows as Off on the schedule with no pay.",
        "Only the owner and admins can answer. Someone who can look but not answer sees the list without buttons.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with time off requests",
      open: { label: "Open Time off requests", route: "/app/services/oliver_workers?view=time_off" },
      asks: ["i'm having problems with time off requests", "i'm having problems approving time off", "no buttons on time off requests", "time off requests is empty", "this request was already answered", "a job could not be moved to the new day", "you can look at time off requests but not answer them"],
      steps: [
        "The page says Time off comes with STELLA Payroll: requests start once your business adds STELLA Payroll. The crew asks in the crew app's Pay tab.",
        "Nothing waiting: a request shows here once someone sends it from the crew app. Check they asked under Pay, Time off, and that it says Waiting there.",
        "No buttons, or it says you can look but not answer: only the owner and admins answer requests. Ask one of them, or change your role on Team Members.",
        "It says the request was already answered or is not here any more: someone answered it, or the person took it back. The page reloads with what is left.",
        "A job could not be moved to the new day: the request is approved; open Invoicing & Administration → Jobs → Schedule and move that job yourself.",
        "Still stuck? Open a support ticket from Ask IDA and say which request and what the page said.",
      ],
    },
  ],
};
