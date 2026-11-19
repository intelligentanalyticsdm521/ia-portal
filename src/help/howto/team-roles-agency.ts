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
      asks: [
        "what roles are there",
        "admin vs user vs read only",
        "what can the user role do",
        "what can read only do",
        "who can manage the team",
        "the page headed team access",
        "does everyone need their own sign-in",
        "can a user see settings or billing",
      ],
      text: [
        "Everyone who signs in to your business has their own sign-in. Team Members (the page is headed Team access) is where you invite them, give each a role, and choose which products each can open. Only an Admin can change these.",
        "The roles: Admin has full access and can manage the team. User does the day-to-day work, without settings or billing. Read only can look but not change anything.",
      ],
    },
    {
      heading: "Steps: invite someone",
      asks: [
        "invite my office manager",
        "add a user to my account",
        "give someone a login",
        "how do I add a team member",
        "add someone to my team",
        "invite a teammate to the portal",
        "invite teammate button",
        "send invite button",
        "add my business partner",
        "new staff login",
        "let my spouse log in",
        "share my account with someone",
        "which role do i pick when i invite",
        "how does the person i invited join",
      ],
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
      asks: [
        "accountant role where",
        "let my cpa look at my numbers",
        "bookkeeper access",
        "read only login for my accountant",
        "what can the accountant role open",
        "tax preparer needs to see invoices and reports",
        "invite my accountant",
      ],
      steps: [
        "Invite your accountant as above, with the Read only role, and give them the products they need under Product access.",
        "For a read-only view of your OLIVER billing, open Settings (the gear) → OLIVER → Team Access. Give them the Accountant role: Billing, Invoices, Payments, Reports and Reminders, without changing anything.",
      ],
    },
    {
      heading: "Your agency",
      asks: [
        "can my consultant see what i pay my crew",
        "let my consultant see pay on pay estimate",
        "does my agency see rates and amounts",
        "what can my agency see",
        "where do i give my agency access",
        "is my agency one of my team members",
        "my marketing agency needs to get in",
        "hide pay from my consultant",
        "your consultant and pay switch",
      ],
      text: [
        "There is no button for this on your side. When an agency manages your business, its access is set up from the agency's side when it takes you on, and it never appears as one of your team members. Ask your agency if you are not sure what it can see.",
        "Pay is the exception you decide. On Pay estimate your consultant sees hours, never rates or amounts, until you turn on Let my consultant see pay on Pay estimate in Settings (the gear) → OLIVER → Team Access, under Your consultant and pay. Either way they can never change anything, and every change of the switch is recorded.",
      ],
    },
    {
      heading: "Good to know",
      asks: [
        "how many staff logins does hestia give me",
        "hestia staff users 5 10 or 25",
        "do volunteers count as users",
        "send invite says the plan is full",
        "does a waiting invitation count as a user",
        "is anyone switched off when the plan is full",
      ],
      text: [
        "To take someone's access away from a product, press that product again in their Product access.",
        "On HESTIA, each plan includes staff users: Standard 5, Pro 10, Premium 25. Everyone who signs in, or has an invitation waiting, counts; volunteers never sign in, so they never count. When the plan is full, Send invite says so and holds that invitation back. Nobody on your team is switched off, and an invitation already sent can always be accepted."
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Steps: change someone's role or remove their access",
      asks: [
        "an employee quit shut off their login",
        "remove a user's login",
        "boot a person off my account",
        "block a former employee",
        "delete a team member",
        "turn off one product for a team member",
        "make someone an admin",
        "change an admin to a user",
        "set someone to read only",
        "product access buttons",
        "why can't i change my own role",
        "is there a delete user button",
        "revoke someone's access",
        "let go of a staff member what do i do with their login",
      ],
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
      // 19 Nov 2026 (merge of fix/missing-controls-1116 into review/1117): the owner's own words for this section.
      asks: [
        "I'm having problems removing a team member",
        "it won't let me remove someone",
        "it says this is the only admin",
        "I can't remove myself from the business",
        "someone I removed can still see the business",
      ],
      steps: [
        "Remove says This is the only admin on your business: change another person's Role to Admin first, then press Remove again.",
        "Remove says You can't remove yourself: ask another admin on your team to remove you.",
        "Someone you removed still sees the business: have them sign out and sign in again. Every page they open after the removal is refused, and the business is no longer in their list.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): src/pages/settings/PlatformTeamAccess.tsx has
    // Invite teammate, Send invite, Pending invitations, Role and Product access, and no cancel, resend or delete.
    {
      heading: "Which is which: a team member, a worker and a contact",
      asks: [
        "team member or worker",
        "do my crew need a login",
        "is a worker a user",
        "team member vs worker vs contact",
        "where do i add a worker",
        "is a customer a team member",
        "office staff vs field crew",
      ],
      steps: [
        "A team member is someone who signs in to your business with their own email: an office manager, a partner, your accountant. Invite them in Account menu (top right) → Business settings → Team Members.",
        "A worker is someone on your crew who is given jobs and shows on the schedule and pay estimate. Add them in Invoicing & Administration → Team → Workers. A worker does not need to be a team member.",
        "A contact is a customer or a lead you know, never someone who works for you. They are in CRM & Marketing → CRM → Contacts.",
        "What a team member can open in invoicing (Admin or Accountant) is one more setting: Settings (the gear) → OLIVER → Team Access.",
      ],
    },
    {
      heading: "Steps: an invitation that is still pending (what exists today)",
      asks: [
        "cancel an invite I sent",
        "resend a team invitation",
        "my teammate never got the invite",
        "it still says pending invitation",
        "waiting for the invitee to sign in for the first time",
        "i invited the wrong email",
        "they signed in with a different email",
        "take a pending invite off the list",
      ],
      steps: [
        "Open Account menu (top right) → Business settings → Team Members. Pending invitations lists each email you invited, with Waiting for the invitee to sign in for the first time.",
        "There is no button to resend or to cancel an invitation. The person joins the first time they sign in to the Portal with exactly that email address, so send them the Portal's address and tell them which email you invited.",
        "Wrong email? Invite the right one with Invite teammate. To have the wrong invitation taken off, ask IDA \"remove a team member\" and press Open a support ticket under the answer.",
        "An invited person who signed in with a different email is not matched. Have them sign in with the invited email, or invite the one they use.",
      ],
    },
  ],
};
