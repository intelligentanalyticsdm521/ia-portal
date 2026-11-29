import type { HelpTopic } from "./types";

// The agency platform (knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, screens built
// 16 Nov 2026 behind the agency platform switch; Gate B). Words read 16 Nov 2026 from:
//   src/pages/agency/AgencyStartPage.tsx              Create your agency (screen 2)
//   src/pages/consulting/ConsultingClientsPage.tsx    Clients (screen 3)
//   src/components/agency/AgencyClientAccessCard.tsx  Your team: who can open which client (screen 4)
//   src/pages/settings/AgencyBrandPage.tsx            Your brand (screen 5)
//   src/components/agency/AgencyFooterLine.tsx        the line under a client's screens
// The Tour and Self Guided are journeys/content/agencyPlatform.ts (in the Consulting journey). IDA
// staff's Founder > Agencies page is one of the platform team's own pages, which Help leaves out.
export const TOPIC: HelpTopic = {
  id: "agency-platform",
  group: "start",
  title: "Run your agency on IDA: clients, team and your brand",
  short: "Your agency",
  answer:
    "An agency runs its clients on IDA under its own name. Your clients are in {path}: only your own, with Onboard client for a new one. Your team (Team Members) says which of your clients each person can open, and Your brand puts your logo, colors, portal address and email sender on every screen and message your clients get.",
  learn: "To learn how to run your agency:",
  path: ["Consulting", "Clients"],
  open: { label: "Open Clients", route: "/app/admin/consulting/clients" },
  tour: ["consulting.agency_start", "consulting.agency_clients", "consulting.agency_team", "consulting.agency_brand", "consulting.agency_powered_by"],
  selfGuided: ["consulting.agency_clients", "consulting.agency_team", "consulting.agency_brand"],
  asks: [
    "create an agency",
    "start my agency",
    "how do agencies work",
    "add a client to my agency",
    "give my team access to a client",
    "who can open which client",
    "set my agency brand",
    "white label for my clients",
    "use my own domain for my clients",
    "send email as my agency",
    "remove powered by ida",
  ],
  minutes: 6,
  updated: "2026-11-29",
  sections: [
    // PBP-38 + PBP6-5 (28 Nov 2026 decisions, Wave 7): IA and agency people get their own Consulting walkthrough.
    {
      heading: "Take the Consulting Tour for agencies",
      asks: ["consulting tour for agencies", "walk me through the agency consulting pages", "consulting overview work projects tour", "how do i learn the consulting pages"],
      steps: [
        "Press Help (the ? at the top), then Consulting. For an agency's own people its Tour walks the agency's Consulting menu, two or three sentences a page: Overview (Needs you, Waiting on the client, Who's loaded), Work, Projects, Deliverables, Document Library and Clients, then Your agency.",
        "A client of yours sees a different, client walkthrough for their own pages (Home, Requests, Projects, Files, Access).",
      ],
    },
    {
      heading: "Create your agency",
      asks: [
        "sign up as an agency",
        "start your agency on getida.ai",
        "create agency button",
        "the ida partner terms",
        "does someone approve my new agency",
        "do i wait for approval before clients",
        "go to your agency button",
        "who is the agency owner",
      ],
      text: [
        "Start on getida.ai: For agencies, then Start your agency. Sign in or create your account first; you come straight back.",
      ],
      steps: [
        "Agency name: the name of your agency.",
        "Owner: you, from your sign-in. It is never a typed email.",
        "Tick I accept the IDA partner terms for my agency (the words open the terms).",
        "Press Create agency. Someone at IDA looks at every new agency before it can add clients; you can set your brand and invite your team while you wait.",
        "Press Go to your agency.",
      ],
    },
    {
      heading: "Your clients",
      asks: [
        "add a client to my agency",
        "onboard client button",
        "onboard a new client",
        "the client onboarding wizard",
        "view as a client",
        "do the work inside a client's portal",
        "who can see my agency's clients",
        "is what i do in a client's portal recorded",
        "my agency's client list",
      ],
      text: [
        "Consulting, Clients lists only your agency's own clients. Nobody outside your agency sees them.",
        "Onboard client opens the same onboarding wizard every agency uses, for your clients only: their business, their products, their plan and their welcome email. The person who onboards a client can open it straight away.",
        "Open shows the business. View as opens its portal so you can do the work there; everything you do is recorded under your name.",
      ],
    },
    {
      heading: "Your team: who can open which client",
      asks: [
        "give my employee access to one client",
        "limit a staff member to certain clients",
        "all clients checkbox",
        "change button beside a person",
        "take a client away from someone on my team",
        "what happens to access when a client leaves my agency",
        "assign clients to my team",
      ],
      open: { label: "Open Team Members", route: "/app/settings/team-members" },
      steps: [
        "Open Account menu (top right) → Business settings → Team Members.",
        "Invite teammate invites a person by email and gives them a role, as for any business.",
        "Below the team, Your team: who can open which client lists each person and the clients they can open.",
        "Press Change beside a person, tick their clients (All clients ticks every one) and press Save.",
        "A person can only be given your own clients. If a client ever leaves your agency, the access stops by itself.",
      ],
    },
    {
      heading: "Your brand, and what your clients see",
      asks: [
        "use my own portal address",
        "send email as my agency",
        "white label my agency's client screens",
        "my logo on my clients' screens",
        "portal.youragency.com",
        "dns record for my agency's own address",
        "check the record button",
        "how long do new dns records take",
        "my agency's two colors",
        "the support email and phone my clients see",
        "sender name and address for my agency",
        "why does mail go out from ida's address",
        "see what my clients see",
      ],
      open: { label: "Open Your brand", route: "/app/settings/brand" },
      steps: [
        "Open Settings, then Your agency, then Your brand.",
        "Name your clients see; your logo for light and dark backgrounds, and your icon; two colors. Anything left blank shows IDA's.",
        "Portal address: type your own address, like portal.youragency.com, and press Add. Add the DNS record it shows at your domain host, then press Check the record. New records can take up to an hour.",
        "Email sender: your sender name and address. Until your sending domain is verified, mail goes out with your name from IDA's address.",
        "Support contact: the email and phone your clients see under Help.",
        "Press Save. The right side shows what your clients see.",
      ],
    },
    {
      heading: "Powered by IDA",
      asks: [
        "remove powered by ida",
        "hide the powered by line",
        "the small line at the bottom of my clients' screens",
        "what does the white-label plan switch off",
        "can i turn off powered by ida",
      ],
      open: { label: "Open Your brand", route: "/app/settings/brand" },
      text: [
        "Your clients' screens end with a small line: Help with your support email, and Powered by IDA. It is shown on every plan; on the white-label plan you can switch Powered by IDA off on Your brand.",
      ],
    },
  ],
};
