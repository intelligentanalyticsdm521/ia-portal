import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/AccountMenu.tsx (Business settings → Team Members),
// src/pages/settings/SettingsRoutes.tsx (TeamMembersSettingsPage renders PlatformTeamAccess, the
// page headed "Team access"; /app/team-access is the same page), src/pages/settings/PlatformTeamAccess.tsx
// (Invite teammate, Email, Role, Send invite, Pending invitations, Product access) and
// src/pages/oliver/OliverTeamAccessPage.tsx (Settings → OLIVER → Team Access: Admin or Accountant).
//
// Agency access: there is no screen today where a business gives an agency access. An agency's
// access to a client business is set up from the agency's side (its onboarding and access grant),
// so this How To says so plainly instead of inventing a button.
export const TOPIC: HelpTopic = {
  id: "team-roles-agency",
  group: "start",
  title: "Your team, their roles, and access for your accountant or agency",
  short: "Team, roles and agency access",
  answer:
    "Your team is in {path}. That page (headed Team access) invites people by email, gives each a role (Admin, User or Read only) and chooses which products each can open. Your accountant can also get the read-only Accountant role in Settings (the gear) → OLIVER → Team Access.",
  learn: "To learn how to invite someone and set what they see:",
  path: ["Account menu (top right)", "Business settings", "Team Members"],
  open: { label: "Open Team Members", route: "/app/settings/team-members" },
  tour: ["settings.settings_team_members", "settings.team_access", "settings.oliver_team_access"],
  selfGuided: ["settings.settings_team_members"],
  asks: [
    "how do I invite my team",
    "how do I give my accountant access",
    "how do I give my agency access",
    "how do I give the agency access to my business",
    "what roles are there",
    "add a user",
    "give someone a login",
    "who can see what",
    "change someone's role",
    "remove access to a product",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What Team Members is",
      text: [
        "Everyone who signs in to your business has their own sign-in. Team Members (the page is headed Team access) is where you invite them, give each a role, and choose which products each can open. Only an Admin can change these.",
        "The roles: Admin has full access and can manage the team. User does the day-to-day work, without settings or billing. Read only can look but not change anything.",
      ],
    },
    {
      heading: "Steps: invite someone",
      steps: [
        "Open Account menu (top right) → Business settings → Team Members.",
        "Press Invite teammate.",
        "Type their Email.",
        "Pick their Role: Admin, User or Read only.",
        "Press Send invite. They join your team automatically the first time they sign in with that email.",
        "Until then they show under Pending invitations.",
        "Once they have joined, their row shows their Role (change it in the box) and Product access: press a product to give or take it away. You can't change your own role.",
      ],
    },
    {
      heading: "Steps: give your accountant access",
      steps: [
        "Invite your accountant as above, with the Read only role, and give them the products they need under Product access.",
        "For a read-only view of your OLIVER billing, open Settings (the gear) → OLIVER → Team Access. Give them the Accountant role: Billing, Invoices, Payments, Reports and Reminders, without changing anything.",
      ],
    },
    {
      heading: "Your agency",
      text: [
        "There is no button for this on your side. When an agency manages your business, its access is set up from the agency's side when it takes you on, and it never appears as one of your team members. Ask your agency if you are not sure what it can see.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "To take someone's access away from a product, press that product again in their Product access."
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: change someone's role or remove their access",
      steps: [
        "Open Account menu (top right) → Business settings → Team Members.",
        "Find the person in the list. Change the Role box beside their name: Admin (full access, can manage the team), User (day-to-day work, no settings or billing) or Read only (view, no changes). It saves when you pick.",
        "Under Product access, press a product to take it away (press it again to give it back).",
        "To take someone off the business completely, press Remove at the end of their row. The row asks Remove (their name)? Press Yes, remove (or Keep to change nothing). They lose access to this business right away; everything they did stays, still under their name. You can invite them again later with Invite teammate.",
        "You can't change your own role or remove yourself, and the last admin of the business can't be removed: make someone else an admin first. Only an admin sees Team Members and Remove.",
      ],
    },
    {
      heading: "Troubleshooting: team members and access",
      steps: [
        "Remove says This is the only admin on your business: change another person's Role to Admin first, then press Remove again.",
        "Remove says You can't remove yourself: ask another admin on your team to remove you.",
        "Someone you removed still sees the business: have them sign out and sign in again. Every page they open after the removal is refused, and the business is no longer in their list.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
  ],
};
