import type { HelpTopic } from "./types";

// OLIVER app versions PHASE 2: the Front Desk crew app version (approved by Brandon 19 Nov 2026: "we need
// both pieces the customer portal/app version that comes on standard then the On-site, Staffing, Front
// Desk that you get to choose from on Pro+"). walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screen 2c
// (check-in board, book person + room + equipment, intake form on the lobby tablet, checkout with a staff
// PIN) and screen 5 (the counter tablet). Generic, not medical: salons, spas, gyms, groomers, studios,
// auto shops. Words read 19 Nov 2026 from src/lib/frontDeskSetup.ts (FD_WORDS),
// src/components/oliver/FrontDeskSetup.tsx and the crew app's pages/desk screens. Tour and Self Guided:
// the Settings walkthrough's Your apps stop (journeys/content/oliverPages.ts oliver_app_versions, the
// Front Desk setup steps). No dollar figures or names in help (help-safety).
//
// SIX SECTIONS ON PURPOSE (19 Nov 2026): IDA Basic's "Do you mean" rule asks when the runner-up scores
// within 0.94 of the top section, and the checker's strict-jobs case ("how do i disconnect quickbooks from
// my books") sits right at that line: any How To that adds seven or more sections tips it into a "Do you
// mean" (measured: nine empty sections do it too). Logged on the register for the IDA Basic owner; this
// topic keeps its jobs in six sections.
export const TOPIC: HelpTopic = {
  id: "front-desk",
  group: "oliver",
  title: "Run your front desk on a shared tablet (the Front Desk version)",
  short: "Front Desk",
  answer:
    "Front Desk is the crew app version for a business where guests come to you: one tablet at your counter, nobody signed in. Anyone can check guests in, book a person together with a room and equipment, and hand the tablet to a guest for the intake form; money (checkout) needs a staff PIN. You set it up in {path}: pick Front Desk, then Front Desk setup has your rooms and equipment, staff PINs, the lobby form and your tablets.",
  learn: "To learn how to set up the counter tablet and run a day on it:",
  path: ["Settings (the gear)", "OLIVER", "Your apps"],
  open: { label: "Open Your apps", route: "/app/services/oliver_app_versions" },
  tour: ["settings.oliver_app_versions"],
  selfGuided: ["settings.oliver_app_versions"],
  asks: [
    "front desk",
    "front desk tablet",
    "counter tablet",
    "kiosk mode",
    "check in guests",
    "check-in board",
    "walk-in",
    "book a room",
    "book equipment",
    "intake form",
    "lobby form",
    "staff pin",
    "front desk checkout",
    "salon front desk",
  ],
  minutes: 8,
  updated: "2026-12-11",
  sections: [
    {
      heading: "What it is, and what is coming",
      asks: [
        "what is the front desk version",
        "front desk for a salon or spa",
        "can oliver run my front desk",
        "does the front desk tablet need a login",
        "is front desk for medical offices",
        "card reader for the front desk",
        "tap to pay",
        "memberships at the front desk",
        "sell a package",
        "split a payment",
        "no-show fee",
        "deposit at booking",
        "text the guest the form",
      ],
      text: [
        "Front Desk is one of the crew app versions (OLIVER Pro and Business). It runs on a tablet at your counter that nobody signs in to. Anyone at the desk can check guests in and book; a staff PIN is asked only for money, and the checkout is saved under the person whose PIN it was.",
        "It fits any business where guests come to you: salons, spas, gyms, groomers, studios, auto shops. It is not set up for medical records; that comes later as its own add-on.",
        "The tablet has three tabs: Check-in (the board), Book, and This tablet. The words follow the version: an Appointment, a Guest, your Team and the Room.",
        "Coming in the first quarter of 2027: card readers and tap to pay, an installed tablet app, and app store apps. Until then the guest pays on the tablet's pay screen. Also coming: memberships and packages with a balance, split payments, a deposit and a no-show fee on a held card when booking, scanning products, and texting a guest the form. The checkout shows Split payment and Sell a package as coming.",
      ],
    },
    {
      heading: "Steps: set up the front desk and its tablet",
      asks: [
        "pick the front desk version",
        "add a room",
        "add equipment that can be booked",
        "room clean-up time",
        "set a staff pin",
        "change a staff pin",
        "turn on the intake form",
        "add a question to the intake form",
        "pair the front desk tablet",
        "add a tablet",
        "front desk code",
        "set up the tablet at the counter",
        "remove a front desk tablet",
        "lost the front desk tablet",
      ],
      steps: [
        "Open Settings (the gear) → OLIVER → Your apps, and under What is your crew app for? click Front Desk. The card shows Picked and Front Desk setup shows under the cards.",
        "In Rooms and equipment, pick Room or Equipment, type its name (for a room, its clean-up minutes) and click Add. A room stays busy for its clean-up after every booking.",
        "In Staff PINs, click Set PIN beside each person who may take money at the desk, type 4 to 6 digits and click Save. Each person's PIN is their own; two people cannot share one.",
        "In Lobby intake form, tick Ask guests to fill in the form, type the heading, and add questions: a written answer, or a choice (type the choices with commas, for example Light, Medium, Firm). Click Add question. Remove takes one off.",
        "In Front desk tablets, click Add a tablet. A 6-digit code shows once; it works for 15 minutes.",
        "Do this on the tablet, not on a phone: on a phone the crew app's Front desk tab says Front desk runs on the counter tablet and shows these steps, with Back to my day. On the tablet, open your crew app address with /desk at the end, type the code and press Set up this tablet. The check-in board opens; the tablet needs no sign-in from now on.",
        "Turn on the tablet's own lock so only this app shows (iPad: Guided Access; Android: screen pinning). The This tablet tab lists these steps and how many staff PINs are set.",
        "If a tablet is lost or replaced, click Remove beside it in Front desk tablets: it stops working at once.",
      ],
    },
    {
      heading: "Steps: check a guest in, and the lobby form",
      asks: [
        "check a guest in",
        "who is here",
        "tell the stylist the guest is here",
        "move a guest to with staff",
        "coming here with staff board",
        "guest did not sign the form",
        "send the form to the lobby tablet",
        "intake form on the tablet",
        "where are the guest's form answers",
      ],
      steps: [
        "On the tablet's Check-in tab, today's appointments are in three columns: Coming, Here and With staff. Each guest shows as first name and last initial, the time, the service and the room.",
        "Press Check in on the guest's card. They move to Here and the person they are booked with gets a notification on their crew app (the card says told and their name, or that they have no notifications on).",
        "When the form is on, the board warns about each guest who has not signed it and the card says form not signed. Press Send to lobby tablet (or Lobby form on the card) and hand the tablet to the guest.",
        "The tablet says Welcome and the guest's first name, with your questions. The guest answers, taps Sign here, signs with a finger and presses Done, hand the tablet back. The board's card then says form signed. While the guest holds it, Back does not leave the form; staff can press and hold Staff: hold to go back.",
        "When the guest goes in, press With and the person's name. They move to With staff with the room and the time it ends.",
      ],
    },
    {
      heading: "Steps: book a person with a room and equipment",
      asks: [
        "book an appointment at the front desk",
        "book a person and a room together",
        "find a time when the room is free",
        "book a walk-in",
        "book the next appointment at checkout",
      ],
      steps: [
        "On the tablet, press the Book tab (or + Walk-in at the top for someone who is here now).",
        "Find the guest by name or phone, or type a new guest's first name, last name and phone.",
        "Pick the service, then who the guest is with (up to three people), the room and any equipment.",
        "The day's times show All free, or which person or room is busy. A room's clean-up counts. Pick a time and press Book and the time. A walk-in has no times: press Check in now and the guest is booked from now and checked in.",
      ],
    },
    {
      heading: "Steps: check out with a staff PIN",
      asks: [
        "check out a guest",
        "take payment at the front desk",
        "add a product at checkout",
        "add a tip for the stylist",
        "staff pin at checkout",
        "who took the payment",
      ],
      steps: [
        "On the board, press Checkout on the guest's card. The checkout lists the appointment's service.",
        "Add a product or service from your price list and click Add; type a tip for the person the guest was with. The Total updates.",
        "Type your staff PIN on the pad (the dots show how many digits) and press Charge with the total. The checkout is saved under you.",
        "The pay screen opens for the guest: the card on file, a card typed in, or their phone. When it is paid, the hand-back returns the tablet to the board.",
        "Under the lines, Rebook ... Book it opens the Book tab with the same guest, service and person.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems with the front desk tablet",
      asks: [
        "front desk code does not work",
        "the tablet says it is not set up",
        "staff pin is not right",
        "pin pad is locked",
        "the tablet stopped working",
        "check in did not tell the staff member",
        "a time shows busy",
      ],
      steps: [
        "The tablet says That code is not right, or it has run out: codes work once and for 15 minutes, and five wrong codes cancel the waiting ones. Click Add a tablet again for a new code.",
        "The tablet says The owner removed this tablet from the front desk: it was removed in Front desk tablets. Add a tablet again and type the new code.",
        "The tablet says This business's crew app is no longer Front Desk: your crew app was changed in Your apps. Pick Front Desk again.",
        "That PIN is not right, with the tries left: after five wrong PINs in a row the pad locks for five minutes. The owner can set a new PIN in Staff PINs.",
        "The card says the person has no notifications on: they turn on notifications in their crew app (Profile) so the desk can tell them a guest is here.",
        "A time says a room or a person is busy: they are booked then, or the room is still in its clean-up time. Pick another time, room or person.",
        "Still stuck? Open a support ticket from Ask IDA: say what the tablet said and which step you were on.",
      ],
    },
  ],
};
