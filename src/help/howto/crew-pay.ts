import type { HelpTopic } from "./types";

// Your team sets up their own pay in the crew app's Pay tab (decision D5, Brandon 7 Dec 2026:
// scopes-and-research/PAYROLL_DESIGN_SESSION_2026-12-07.md; the approved mockup's "Set up your pay" and "Your pay"
// screens, walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html). Words read 7 Dec 2026 from the crew app
// (oliver-employee-portal src/pages/PayPage.tsx, PaySetupPage.tsx, src/lib/pay.ts), oliver-api routes/employeePay.js
// and lib/payrollPerson.js, and the owner's People window (src/pages/stella/payroll/StellaPayrollPeoplePage.tsx).
// Tour and Self Guided: STELLA's People stop (the owner's side: invite, Office staff, the person's own setup); the
// crew app has no Tour of its own. No step invites, saves or sends anything. It replaces the public "Your pay" page.
export const TOPIC: HelpTopic = {
  id: "crew-pay",
  group: "stella",
  title: "Your team sets up their pay in the crew app",
  short: "Crew app Pay",
  answer:
    "Each person on STELLA Payroll sets up their own pay in the crew app's Pay tab, with the same sign-in as their jobs: they accept your invite, fill in their details and Social Security number, sign the W-4 and Iowa W-4 (contractors: the W-9), link their bank or pick paper check, and say whether they want their W-2 electronically. Their pay stubs and W-2s or 1099s show there too. You invite them from {path}.",
  learn: "To learn how to invite someone and what they see:",
  path: ["Ledger & Reporting", "Payroll", "People"],
  open: { label: "Open People", route: "/app/services/stella_payroll_runs?view=people" },
  tour: ["stella.stella_payroll_people"],
  selfGuided: ["stella.stella_payroll_people"],
  asks: [
    "how does my employee set up payroll",
    "where does my team enter their w-4",
    "employee direct deposit setup",
    "where do employees see pay stubs",
    "crew app pay tab",
    "invite to set up pay",
    "office staff payroll login",
    "your pay page",
    "w-9 for contractors",
    "electronic w-2",
  ],
  minutes: 5,
  updated: "2026-12-07",
  sections: [
    {
      heading: "Invite someone to set up their pay",
      open: { label: "Open People", route: "/app/services/stella_payroll_runs?view=people" },
      asks: ["invite an employee to payroll", "send reminders", "how do employees get the payroll invite"],
      steps: [
        "Open Ledger & Reporting → Payroll → People and click the person.",
        "Press Payroll details, then Invite to set up pay (Send reminders on People invites everyone not ready at once).",
        "No text or email is sent yet: tell them to open the crew app (the link with your business in it), tap Pay, and press Accept and set up my pay.",
        "Their window shows what they did: legal name, the Social Security number as its last 4 digits only, each form with the day it was signed, and how they are paid. Nobody, you included, sees the whole number or a bank account number.",
      ],
    },
    {
      heading: "What the person does in the crew app",
      asks: ["what does the employee fill in", "how long does pay setup take", "w-4 in the crew app", "iowa w-4", "link a bank for pay", "split my pay between two accounts", "paper check instead of direct deposit"],
      steps: [
        "In the crew app, tap Pay, then Accept and set up my pay. It takes about 5 minutes; the steps show as chips at the top and each has Back and Continue.",
        "Your details: legal name, home address, date of birth and Social Security number (kept encrypted; only the last 4 digits ever show).",
        "Federal W-4 (the 2020 and later form) and Iowa W-4, each signed by typing their legal name. Contractors sign the W-9 instead, with an SSN or EIN.",
        "How you're paid: Direct deposit links their bank (they sign in to their bank in a secure window; up to 2 accounts, the second gets a dollar amount or a percent), or Paper check.",
        "Electronic W-2 (optional): yes to get it in the crew app, or no for paper by mail. They can change it any time.",
        "When every step has a tick, Pay says You are ready for payday. Until then they can still be paid by paper check with the standard withholding.",
      ],
    },
    {
      heading: "Pay stubs and tax forms",
      asks: ["where are my pay stubs", "where is my w-2", "change my bank or w-4"],
      steps: [
        "The Pay tab lists the pay stubs (each payday's take-home, gross and pay period) and, by 31 January, the W-2 or 1099-NEC.",
        "Change bank or W-4 opens How you're paid; the W-4, Iowa W-4 and Your details buttons open those steps. A new W-4 replaces the old one from the next payday.",
        "The old Your pay link (/p/your-pay) now sends people to the crew app's Pay tab.",
      ],
    },
    {
      heading: "Office staff who are not field crew",
      asks: ["office staff pay only", "bookkeeper payroll login", "employee without jobs"],
      steps: [
        "Open Ledger & Reporting → Payroll → People → the person → Payroll details.",
        "Tick Office staff: the crew app shows Pay only, then press Save.",
        "They sign in to the crew app like your crew; they see the Pay tab and nothing else, with Sign Out at the bottom.",
      ],
    },
  ],
};
