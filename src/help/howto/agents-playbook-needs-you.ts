import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/pages/argus/ArgusAgentPage.tsx, src/components/argus/team/JobRow.tsx,
// src/components/argus/team/NeedsYouCard.tsx, src/components/argus/team/RoleChanges.tsx,
// src/components/argus/knowledge/ArionSetupPanel.tsx, RoleKnowledgeModal.tsx and ContentPlanModal.tsx,
// and src/lib/team.ts (ROLES and AGENT_TABS: Today, Needs you, History, What I know).
//
// On screen today the role buttons read "Playbook", "What I've learned" and "Plan next month";
// the window for learnings is titled "<role>: What I've learned".
//
// Switching a role on (and Save and switch on in Set up ARION) is the owner's own step: this How To
// explains it, and the Self Guided (argus.argus_agent_arion) never switches anything.
export const TOPIC: HelpTopic = {
  id: "agents-playbook-needs-you",
  group: "argus",
  title: "Agents: roles, the Playbook and Needs you",
  short: "Agents, Playbook and Needs you",
  answer:
    "Each agent has its own page, like {path}. It holds Set up ARION, the agent's roles (each with its On switch and Ask me first or Automatic; Social Media and Blog Posts also have a Playbook, What I've learned and Plan next month), and the tabs Today, Needs you, History and What I know. Needs you is where its drafts wait for your yes.",
  learn: "To learn how an agent works and how to check its work:",
  path: ["Agents & Automations", "Agents", "ARION"],
  open: { label: "Open the ARION agent", route: "/app/services/argus_agent_arion" },
  tour: ["argus.argus_agents", "argus.argus_agent_arion"],
  selfGuided: ["argus.argus_agent_arion"],
  asks: [
    "what is the playbook",
    "where is needs you",
    "how do I switch an agent on",
    "what does what I know mean",
    "what has my agent learned",
    "approve a draft from my agent",
    "plan next month's posts",
    "set up arion",
    "ask me first or automatic",
    "how do I turn on a role",
  ],
  minutes: 7,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What an agent page is",
      text: [
        "Every agent has a page in the Agents part of Agents & Automations: ARION, SPARK, OLIVER, STELLA (coming soon) and ARGUS. This How To uses ARION, the agent with the most parts: its roles are SEO, Social Media, Blog Posts and Reviews.",
        "A role is one job. Nothing happens until you switch it on. Every new role starts off, and set to Ask me first.",
      ],
    },
    {
      heading: "Set up ARION",
      steps: [
        "Open Agents & Automations → Agents → ARION. Press Set up ARION at the top.",
        "Pick Give ARION your process document (a .md or .txt file, or paste the words) or Answer a few questions (leave out any you don't know yet). It takes 5 to 10 minutes.",
        "Press Read it. ARION shows Here's what I understood: your business details and how each role should work, with Edit on each part.",
        "What I still need from you lists anything missing. You can add it later in each role's Playbook.",
        "Save and switch on saves what you read and switches those roles on. That is your decision: press it only when you are happy. Start again throws the reading away.",
      ],
    },
    {
      heading: "The roles: switching on, Ask me first or Automatic",
      steps: [
        "Each role's card says what it does, when it runs next and what is waiting for you.",
        "The On switch on the card switches the role on or off. Switching a role on is always your own step.",
        "Ask me first puts everything it writes in Needs you for your yes. Automatic lets it go on its own; where your plan does not include Automatic, the card says which plan does.",
        "Run it now (on a role that is on) makes it do its job straight away.",
        "Open the steps shows the workflow the role runs. The gear (Settings) beside the role's name opens its settings.",
      ],
    },
    {
      heading: "Playbook, What I've learned and Plan next month",
      steps: [
        "Press Playbook on Social Media or Blog Posts (the roles that have one today). This is ARION's knowledge base for that role: the steps, rules and settings it follows every time it works for you.",
        "Edit changes the Playbook (Write one if it is empty); Save keeps it as a new version. History lists every version: when, who made and approved it, the reason, and each Was and Now.",
        "Press What I've learned on the same role. It lists what ARION noticed from your results. When it suggests a change to the Playbook, read it and press Approve or Not now.",
        "Press Plan next month on Social Media or Blog Posts. Press Plan next month inside the window and ARION plans the month: a Topic, a Keyword and a Date and time for each post.",
        "Change or Remove any row, then press Write these drafts. They are written one at a time, a minute or two each, and arrive in Needs you. Plan again replaces the rows not written yet; drafts already written stay.",
      ],
    },
    {
      heading: "The tabs: Today, Needs you, History and What I know",
      steps: [
        "Today: What I did in the last 7 days, What needs you, and What I changed (each change to a role's settings and who made it).",
        "Needs you: every draft waiting for you, shown as it will look. Approve sends it on (a post asks when it should go out), Skip drops it. Edit opens it: change the words; When it goes out moves its date and time; Tell ARION what to change takes a note, then Rewrite this post writes it again with your note, or Keep this post, write a new one for this slot moves this post to the new date and writes a new one for the old slot. Whatever ARION writes comes back to Needs you for your approval.",
        "History: every time the agent's steps ran, and what each did.",
        "What I know: What I know about your business. The agent only uses what you saved on Your business; each line says Set or Not set, with Change it beside it.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Under What I changed, a role can change one of its own settings from its results. Each change has Undo, and Lock keeps a setting from ever being changed by the role.",
        "Your rules on Your business (what never to say, names that stay private, work you won't take) never change by themselves.",
        "Every agent's work counts in your AI and agent usage: Account menu (top right) → Business settings → AI and agent usage.",
      ],
    },
  ],
};
