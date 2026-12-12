import type { HelpTopic } from "./types";

// Staffing: Coverage, the crew app's Staffing version (OLIVER app versions phase 1, approved by Brandon
// 19 Nov 2026; walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screens 2b and 3). Brandon: "A client
// requested more guards, someone called in sick and you need to find a replacement. Needs to be able to
// report on real time hours so you aren't paying OT". Words read 19 Nov 2026 from src/lib/staffing.ts
// (STAFFING_WORDS), src/pages/oliver/OliverCoveragePage.tsx, the crew app's StaffingHome and the
// customer app's Site and Request more staff pages. Tour and Self Guided: the Invoicing & Administration
// walkthrough's Coverage stop (journeys/content/oliverPages.ts oliver_coverage); the practice opens one
// Fill list and closes it (nothing is offered, assigned or swapped).
export const TOPIC: HelpTopic = {
  id: "staffing-coverage",
  group: "oliver",
  title: "Cover your sites and shifts (the Staffing version)",
  short: "Coverage (Staffing)",
  answer:
    "Coverage is the office board for the Staffing version of your crew app: your clients' sites, the posts at each one and how many people each shift needs. It lives in {path}. From it you fill a call-off in one tap from a list ranked by overtime risk and distance, offer a client's request for more people, and watch live hours and the overtime forecast before you assign. Your team takes shifts, clocks in at the post and calls off in their crew app; your clients see their sites and ask for more people in their app.",
  learn: "To learn how to fill a call-off and keep overtime down:",
  path: ["Invoicing & Administration", "Jobs", "Coverage"],
  open: { label: "Open Coverage", route: "/app/services/oliver_coverage" },
  tour: ["oliver.oliver_coverage"],
  selfGuided: ["oliver.oliver_coverage"],
  asks: [
    "coverage",
    "someone called off",
    "a guard called in sick",
    "fill a shift fast",
    "find a replacement",
    "who is on the clock",
    "overtime forecast",
    "client wants more guards",
    "how many people each shift needs",
    "staffing schedule",
    "avoid paying overtime",
  ],
  minutes: 7,
  updated: "2026-11-28",
  sections: [
    {
      heading: "What it is",
      asks: [
        "what is coverage",
        "what is a post",
        "what is a site",
        "is coverage only for security",
        "where is coverage in the jobs menu",
        "i'm having problems finding coverage",
        "shifts filled open now overtime this week",
      ],
      text: [
        "Coverage is for businesses whose crew app is the Staffing version (Settings, OLIVER, Your apps), and its row shows in the Jobs menu only when Staffing is the version picked there. A site is one of your client's locations; a post is a named spot at the site (Gate post, Lobby post, Patrol) with the qualifications it needs and the client's hourly rate; a shift is a post on a day with how many people it needs.",
        "The top of the board shows Shifts filled, Open now and Overtime this week. Each site card shows its posts (Gate post 6a-2p: 1 of 2) and its state: 1 short (someone called off), Client asked for more, open, or Covered.",
      ],
    },
    {
      heading: "Steps: add a post and add shifts",
      asks: [
        "add a post",
        "add shifts",
        "set how many people a shift needs",
        "set the qualifications for a post",
        "client hourly rate for a post",
        "overnight shift",
      ],
      steps: [
        "Open Invoicing & Administration → Jobs → Coverage.",
        "Press Add a post. Pick the Client site, type the Post name, the Qualifications (comma between, for example Unarmed license, CPR; On your list shows the names your business already uses, and a new name joins the list) and the Client's hourly rate. Press Save. A site with no point on the map is looked up then, so distance works.",
        "Press Add shifts. Pick the Post, the Day, Starts and Ends (an end before the start ends the next day) and People needed. Press Save. The shift shows on the board for that day.",
        "Use the day box at the top right to see another day.",
      ],
    },
    {
      heading: "Steps: fill a call-off",
      asks: [
        "fill a call off",
        "offer a shift to the top 2",
        "pick one person for a shift",
        "who gets the shift first",
        "why is someone not qualified",
        "why does it say expired",
        "distance not on file",
        "busy then",
        "ranked by overtime risk",
      ],
      steps: [
        "On the site card that says 1 short, read who called off and why, then press Fill.",
        "The fill list opens: Fill: <site>, <post>, <day> <time> (<hours> h), with what the post needs. People are ranked by overtime risk first, then distance from their home address to the site.",
        "Each line says their hours this week, what they would end at, and the distance (distance not on file when the person has no home address on Invoicing & Administration → Team → Workers), with No overtime or the overtime this shift would add.",
        "Busy then, Called off, Not qualified (No <qualification> on file), Expired (<qualification> expired <date>) and On shift people are listed last and are never offered the shift.",
        "Press Offer to the top 2 now (two people for each open seat), or Pick one person, click a name and press Offer to <name>.",
        "They see Shift offered in their crew app. The first to press Take it gets the seat; anyone after that sees that it is filled.",
      ],
      text: [
        "Overtime here is the Pay estimate's rule: hours over 40 in a Sunday-to-Saturday week, at half the rate again, for employees paid hourly. Contractors and salaried people never add overtime.",
      ],
    },
    {
      heading: "Steps: offer a client's request for more people",
      asks: [
        "client asked for more",
        "client requested more guards",
        "offer the new open shifts",
        "where do client requests show up",
      ],
      steps: [
        "A client's Request more staff from their app shows on the site card as Client asked for more, with their note and the time they sent it, and the open shifts it made.",
        "Press Offer. The same ranked fill list opens; offer it the same way as a call-off.",
      ],
    },
    {
      heading: "Steps: watch live hours and swap overtime away",
      asks: [
        "live hours",
        "who is on the clock now",
        "hours this week",
        "forecast overtime",
        "heading into overtime by sunday",
        "swap a shift to save overtime",
      ],
      steps: [
        "On Coverage, press Live hours.",
        "Read On the clock now, Hours this week and Forecast overtime (hours worked plus hours still scheduled this week, over 40).",
        "Under Heading into overtime by Sunday, each person shows their hours now and their scheduled hours.",
        "When a swap saves overtime, a green line says who to move and about how much it saves. Press Swap: the shift moves to that person, the other person comes off it, and the new person's phone is told.",
      ],
    },
    {
      heading: "In the crew app: take a shift, clock in, call off",
      asks: [
        "how does my guard take a shift",
        "clock in at post",
        "clock out",
        "call off a shift from the app",
        "open shifts tab",
        "where do clock in hours go",
      ],
      text: [
        "Home shows Shift offered with the site, post, time and distance, and You would be at N h this week. Take it gets the shift; Can't says no.",
        "The shift that is on now shows Clock in at post, then On the clock since <time> and Clock out. The hours land on the shift, where Pay estimate and Performance read them.",
        "Call off a shift: pick the shift, add a reason if you like, press Send call-off. The office sees it on Coverage right away. Report says Coming (incident reports are later).",
        "The Open tab lists the shifts offered to you; the Shifts tab lists your shifts.",
      ],
    },
    {
      heading: "In your clients' app: site status and Request more staff",
      asks: [
        "what does my client see",
        "client site status",
        "client request more staff",
        "is the extra staff request billed",
      ],
      text: [
        "With the Staffing clients customer app, your client opens on Site: each of their sites with who is on site now, today's shifts filled, and the hours covered this week.",
        "Request more staff asks how many, when and why, and shows the estimate at your contract rate (people x hours x the post's hourly rate). Sending it makes the open shifts on your Coverage board. Nothing is added to an invoice automatically yet: bill it the way you bill today.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems filling a shift",
      asks: [
        "coverage says pick staffing",
        "nobody can be offered the shift",
        "offer failed busy then not qualified",
        "my guard says someone else took it",
        "coverage locked upgrade",
        "the shift was not offered",
        "everyone says not qualified",
        "qualification expired on the fill list",
      ],
      steps: [
        "Coverage says Coverage is for the Staffing crew app: open Settings (the gear) → OLIVER → Your apps and pick Staffing.",
        "Coverage shows a lock or an upgrade message: Coverage comes with OLIVER Pro and Business, like the crew app.",
        "The offer says One of the people picked is busy then, not qualified or already on this shift: the list changed since you opened it. Close it, press Fill again and offer from the fresh list.",
        "Your team member says Someone else took this shift first. It is filled: the seat went to whoever pressed Take it first. Offer them another open shift.",
        "Everyone is Not qualified: the post needs qualifications nobody has on file. Add them on Invoicing & Administration → Team → Workers: open the person, then Qualifications, with the same name the post uses (capital letters do not matter).",
        "Someone shows Expired: their qualification's expiry date is before the shift's day. Open them on Invoicing & Administration → Team → Workers and pick the new expiry date when it is renewed.",
        "Every line says distance not on file: your team members have no home address yet. Add one on Invoicing & Administration → Team → Workers: open the person, then Home address (or they add it in their crew app under Profile). Until then the list ranks by overtime risk and hours only.",
        "The fill list says the site's address was not found on the map: fix the site's address on the client (street number, city, ZIP code), then press Fill again.",
        "Still stuck? Open a support ticket from Ask IDA: say which site, post and day, and what the page said.",
      ],
    },
  ],
};
