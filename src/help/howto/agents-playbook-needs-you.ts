import type { HelpTopic } from "./types";
import { MANAGER_NAMES } from "../../lib/managerNames";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx (ARGUS_NAV: Agents → Overview, then one row per role) and src/lib/agentNav.ts
// (ROLE_NAV, ROLE_TABS: Needs you | Plan | History | Playbook | Learnings | Settings),
// src/pages/argus/ArgusAgentPage.tsx (one role's page), src/components/argus/team/RoleBanner.tsx with
// src/lib/roleBanner.ts (BANNER_WORDS: How it works, How it learns your business, When it writes, Schedule,
// Write now), src/components/argus/team/RoleSchedule.tsx with src/lib/roleSchedule.ts (SCHEDULE_WORDS),
// src/components/argus/team/RoleSettingsPanel.tsx (How much, What I read about your business, Notes and
// activity), src/components/argus/team/RoleChanges.tsx (What it changed: Undo, Lock),
// src/components/argus/team/NeedsYouCard.tsx with DraftEditor.tsx and TellArion.tsx (the editor's When it
// goes out and Tell ARION what to change), src/components/argus/knowledge/ArionSetupPanel.tsx,
// RoleKnowledgeModal.tsx (RoleKnowledgePanel, on every role since 31 Oct 2026: lib/agentKnowledge.ts
// showsKnowledgePanel / showsWrittenPlaybook, lib/roleBanner.ts planTabWords) and ContentPlanPanel.tsx.
// How it learns your business on every role that reads its Playbook (31 Oct 2026, Brandon: "allow them to
// add the process document, or answer a few questions"): lib/agentKnowledge.ts PLAYBOOK_READERS and
// setupReader, lib/roleBanner.ts offersSetup, the panel's Set up <role> (as given, then Save).
//
// Choosing Off, Ask me first or Automatic (and Save and switch on in the setup) is the owner's own step:
// this How To explains it, and the Self Guided (settings.role_arion.social) never changes anything.
// 11 Nov 2026 (approved Settings > IDA): the role rows moved from ARGUS > Agents to Settings > IDA.
// 12 Nov 2026 (approved simple Settings > IDA menu): the role rows left the menu; each job is on its
// agent's card in Settings > IDA > Agents (src/pages/ida/IdaSettingsPage.tsx), with Back to Agents on its page.
export const TOPIC: HelpTopic = {
  id: "agents-playbook-needs-you",
  group: "argus",
  title: "Agents: roles, the Playbook and Needs you",
  short: "Agents, Playbook and Needs you",
  answer:
    "Each job has its own page, opened from its agent's card in Settings > IDA > Agents, like {path}. The banner card at the top says How it works (Off, Ask me first or Automatic), How it learns your business (Add your process document or Answer a few questions) and When it writes (its schedule, with Schedule and Write now). Below it are the tabs Needs you, Plan, History, Playbook, Learnings and Settings. Needs you is where its drafts wait for your yes.",
  learn: "To learn how a role works and how to check its work:",
  path: ["Settings (the gear)", "IDA", "Agents", "ARION Social Media"],
  open: { label: "Open ARION - Social", route: "/app/services/argus_agent_arion?role=arion.social" },
  tour: ["settings.ida_agents", "settings.role_arion.social"],
  selfGuided: ["settings.role_arion.social"],
  asks: [
    "what is the playbook",
    "where is needs you",
    "how do I switch an agent on",
    "when does my agent write",
    "what has my agent learned",
    "approve a draft from my agent",
    "plan next month's posts",
    "set up arion",
    "add my process document",
    "ask me first or automatic",
    "how do I turn on a role",
    "change when arion writes",
    "suggest a better time to post",
    "write next month now",
  ],
  minutes: 7,
  updated: "2026-12-09",
  sections: [
    {
      heading: "What a role's page is",
      asks: ["what is a role page", "what is a role", "what is the number beside a job", "number on the agents row", "arion social page", "does arion blog work the same way", "do roles start switched on", "what is a job in settings ida"],
      text: [
        "Every role is a job on its agent's card in Settings (the gear) → IDA → Agents: ARION's Social Media, Blog Posts, Reviews and SEO, SPARK's Bulk Marketing, OLIVER's Customer Outreach and the rest. The number beside a job is how many of its drafts need you, and the Agents row in the menu adds them all up. A job's page is named for its agent and its job, like ARION - Social, and Back to Agents at its top left goes back to the cards. This How To uses ARION - Social, the role with the most parts; ARION - Blog works the same way.",
        "A role is one job. Nothing happens until you switch it on. Every new role starts off, and set to Ask me first.",
      ],
    },
    {
      heading: "The banner card: How it works",
      asks: ["turn off the blog agent", "turn off an agent job", "switch a role on", "turn on the social media agent", "off ask me first or automatic", "what does ask me first do", "what does automatic do on a role", "how it works on the banner card", "automatic says which plan has it", "stop the agent posting", "make the agent wait for my yes", "switch on arion social"],
      steps: [
        "Open Settings (the gear) → IDA → Agents and press Social Media on the ARION card. ARION - Social opens; the banner card is at the top of the page.",
        "How it works has three choices: Off, Ask me first and Automatic. Choosing one is always your own step.",
        "Ask me first switches the role on and puts everything it writes in Needs you for your yes. Automatic lets it go on its own; where your plan does not include Automatic, it says which plan does. Off switches it off.",
      ],
    },
    {
      // 16 Nov 2026 (Brandon): the warning before any work goes automatic (lib/automaticWarning.ts).
      heading: "Steps: turn on automatic after IDA's warning",
      asks: ["why does it warn me when I turn on automatic", "turn on automatic", "keep reviewing or turn on anyway", "IDA AI can make mistakes", "what does keep reviewing do", "turn on anyway button", "is my answer to the warning recorded", "untick ask me before each days emails go out", "let it post without my review", "which changes show the automatic warning"],
      steps: [
        "Whenever you switch a piece of work from Ask me first to Automatic (a role's How it works, The Responder's small quotes, a workflow's Runs, Always in Settings (the gear) → IDA → What IDA may do, or unticking a workflow's Ask me before each day's emails go out), IDA asks first: IDA AI can make mistakes. We always recommend reviewing before anything is posted or sent.",
        "Keep reviewing changes nothing: the work still asks you first.",
        "Turn on anyway switches it to Automatic. Both answers are kept in the Audit Log, with who answered and when.",
      ],
    },
    {
      heading: "Troubleshooting: I'm having problems turning on automatic",
      asks: ["I'm having problems turning on automatic", "turn on anyway did nothing", "we couldn't record this just now", "automatic is greyed out", "nothing changed when i picked automatic", "automatic names a plan", "cant switch to automatic", "i'm having problems making close a month's books automatic"],
      steps: [
        "It says We couldn't record this just now, so nothing changed: the record of your choice could not be written, so IDA did not switch anything. Press Turn on anyway again in a moment.",
        // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): LUMEN's eachTime lines can never be Always (said in the step a
        // second try shows; a third step would never show before the ticket).
        "Automatic is greyed out or names a plan: your plan does not include Automatic for that work yet; the line under it says which plan does. Saving your plan, saving your Social plan and closing a month's books are never automatic: on Settings (the gear) → IDA → What IDA may do they say Asks you each time, so IDA waits for your own press every time. That is on purpose.",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "How it learns your business",
      asks: ["give the agent my process document", "add your process document", "answer a few questions to set up an agent", "set up arion panel", "upload my written process for the agent", "read it button", "heres what i understood", "what i still need from you", "save and switch on", "start again throws the reading away", "talk it through with ida on arion social", "which roles can be set up from my document", "setting up from your document comes later", "paste my process for the agent", "which playbook does the role use", "how long does agent setup take", "teach the agent my business"],
      steps: [
        "Under How it learns your business, press Add your process document (a .md or .txt file, or paste the words) or Answer a few questions (leave out any you don't know yet). The Set up ARION panel opens under the banner. It takes 5 to 10 minutes. On ARION - Social, Talk it through with IDA opens the plan chat in Ask IDA instead (see Plan your social media with IDA).",
        "Press Read it. ARION shows Here's what I understood: your business details and how each role should work, with Edit on each part.",
        "What I still need from you lists anything missing. You can add it later in the role's Playbook.",
        "Save and switch on saves what you read and switches those roles on. That is your decision: press it only when you are happy. Start again throws the reading away.",
        "The line under the two buttons says which Playbook the role uses and where it came from, like from your document or from your answers.",
        "ARION - Reviews, SPARK - Bulk Marketing, OLIVER - Customer Outreach, OLIVER - Virtual Assistant and ARGUS - Research have the same two buttons. Their panel is Set up and the role's name: your document as you gave it, or your answers under each question, is the role's Playbook. Read it, press Edit to change the words, then press Save. Save keeps it as a new version and changes nothing else (not How it works, not the schedule). The role follows it from its next piece of work.",
        "ARION - SEO, OLIVER - Scheduling and the roles not built yet say that setting them up from your document comes later.",
      ],
    },
    {
      heading: "When it writes: the Schedule and Write now",
      asks: ["change when the agent writes", "schedule button on a role", "write now button", "next run", "only when i ask", "have the agent write weekly or monthly", "every other week", "save schedule", "what time does the agent write", "make the agent write right now", "what does write now do on a monthly schedule", "what it writes", "set the day the agent runs"],
      steps: [
        "When it writes shows the role's schedule, its Next run and What it writes.",
        "Press Schedule. Pick Only when I ask, Weekly (on the day you pick), Every other week, or Monthly (the first, second, third, fourth or last weekday you pick, or a day of the month), then At a time, your time.",
        "What it writes lands in Needs you. Each post goes out at its own time from the Playbook. Press Save schedule, or Cancel to leave it as it was.",
        "Write now (on a role that is on) writes straight away. On a Monthly schedule it plans all of next month and writes every post into Needs you, the same as the monthly run; a month you already planned keeps your rows. On any other schedule it writes the next week's posts.",
      ],
    },
    {
      heading: "The tabs: Needs you, Plan, History, Playbook, Learnings and Settings",
      asks: ["what is the playbook tab", "approve skip or edit a draft post", "held before it went out", "why was my post held", "i changed the words but cant approve", "approve anyway", "this offer isnt in the offers you allow", "this uses negative wording", "skip a draft", "tell arion what to change", "rewrite this post", "keep this post write a new one for this slot", "move when a draft goes out", "plan next month", "plan my december posts from ask ida", "plan the month with my own direction", "write these drafts", "plan again", "see every time the role ran", "edit the playbook", "playbook versions was and now", "what is the learnings tab", "approve or not now on a suggestion", "how many posts before it suggests a new time", "how much limits on a role", "what i read about your business set or not set", "notes and activity on a role", "open the steps", "change a topic or keyword in the plan"],
      steps: [
        "When more than three drafts wait, Needs you shows one short row for each: its title, its kind, where it stands (Held, Ready to approve) and one line. Press a row to open the whole draft: Previous draft and Next draft move through the list as filtered, and Back to the list returns. Beside a blog post, Read the whole article opens it in a larger window, and the box under the preview lists the offers, services and area from your business details that the draft may rely on, what it kept (like Kept: Free spring yard check, one of your allowed offers), what Version 21 means, and a note when it was written for another season than its planned date. In Ask IDA's Needs you panel, From chips (All, From your chats, From your agents, From workflows) narrow the list and Show the other keeps the first eight short.",
        "Held counts every draft that says a check stopped it, including one that failed IDA's own quality check, and shows the reason. Beside Edit it says that saving checks the draft again and the hold clears when nothing trips. A held draft lists every place that tripped a check, not only the first, and says what clears each one: for a claim with no source, remove the claim, or name your source under Proof you allow in Your business. Then save, and IDA checks them again. The line about it on Home opens that draft.",
        "To find the month's plans fast: CRM & Marketing → Dashboard opens with This month's content plan, with Open the Social Media plan and Open the Blog Posts plan. Automations & Integrations → Workflows has Everything, Agents and Workflows chips, so your agents are not buried among the workflows.",
        "Needs you: every draft waiting for you, shown as it will look. Held, Ready to approve and Approved, not out yet buttons above the list narrow it. When you got here from Review and approve in Ask IDA, only that one draft shows, with Show everything waiting to bring back the rest. Approve sends it on (a post asks when it should go out), Skip drops it. Once you decide, the card leaves and what happened stays in a green line at the top of the list, for example Skipped. It won't come back; Home and Ask IDA count it again straight away. Edit opens it: change the words; When it goes out moves its date and time; Tell ARION what to change takes a note, then Rewrite this post writes it again with your note, or Keep this post, write a new one for this slot moves this post to the new date and writes a new one for the old slot. Whatever ARION writes comes back to Needs you for your approval.",
        "A draft held for its words (for example negative wording or an offer that is not in your list) says which sentence and in which caption. IDA checks its own writing before it reaches you and rewrites what it can, so a hold means it could not fix it itself. A draft that failed IDA's own quality check (for example a post under 300 words) says what you are doing on its button: Approve anyway (275 of 300 words). A draft held for a fact, an offer that is not allowed, a price, a customer or a competitor has no Approve until its words change: its first button is Edit the words. Where a hold names a sentence of a blog post, the editor shows that sentence in its own small box with Replace this sentence: it goes back into the post, is saved and checked again, and says Hold cleared or Still held with the words, right there; the whole-post editor stays below it. In Email Studio the block that holds the flagged words opens selected, in view, with the words highlighted. A social post's preview shows the whole post, with a marker where the network would cut it. Press it and the editor says why it is held and quotes the words to change; change them and press Save. IDA checks the saved words again straight away and says what it found: the hold is gone (Approve comes back), or it is still held and names the words that still trip a rule. This is the same for a blog post, a social post and a SPARK campaign (Email Studio). A social post held only for its wording also offers Approve anyway; a hold about facts, prices, customers or competitors waits for you to change the words.",
        "Plan: press Plan next month and ARION plans the month: a Topic, a Keyword and a Date and time for each post. Change or Remove any row, then press Write these drafts. On a written row, Written: open its draft opens that one draft in Needs you. They are written one at a time, a minute or two each, and arrive in Needs you. Plan again replaces the rows not written yet; drafts already written stay.",
        "Or do it all in Ask IDA with your own words: type Plan my December posts and what the month should cover (themes, series, links, style), and press Allow once on ARION's card. The plan comes into the chat as it is made, and the chat is where you keep, view, edit or remove topics, pick your Take topics, answer the questions for your co-authored and Take pieces, and approve the drafts (see Ask IDA: plan and write a month of posts in the chat). This Plan tab shows the same plan; while IDA is planning it says so and fills in by itself. Plan next month only shows when nothing is planned; Plan again replaces the topics not written yet.",
        "History: every time the role ran, and what each run did.",
        "Playbook: ARION's knowledge base for the role, the steps, rules and settings it follows every time it works for you. Edit changes it (Write one if it is empty); Save keeps it as a new version. History lists every version: when, who made and approved it, the reason, and each Was and Now. Under it: When I do it, The steps, What I'm allowed to do and What I never do.",
        "Learnings: What ARION has learned from your results. When it suggests a change to the Playbook, or a new day or time to post, read it (the reason says which days or times did better, with the numbers; it suggests one only when at least 4 of your posts on each day or time of day it compares clearly say so; on Social Media it suggests the day it writes, the day before the posts go out, and the time they go out) and press Approve or Not now. Approve saves it as your own change; Not now leaves everything as it is. What it changed lists each change the role made to its own settings.",
        "Every other role has the same Playbook and Learnings tabs. Its Playbook shows its written Playbook when it has one (with Edit; Write one when it is empty on a role that follows one: ARION - Reviews, SPARK - Bulk Marketing, OLIVER - Customer Outreach, OLIVER - Virtual Assistant and ARGUS - Research), otherwise When I do it, The steps, What I'm allowed to do and What I never do. Its Learnings shows what its own agent found, like SPARK found something on SPARK - Bulk Marketing with a better Send day, with Approve or Not now, and What it changed. Its Plan says what starts its work, like When a new Google review comes in, it writes the reply.",
        "Settings: How much (its limits, then Save), What I read about your business (each Set or Not set, with Change it beside it) and Notes and activity (every change to the role). Open the steps shows the workflow the role runs.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["what are the managers on the agent cards", "manager on an agent card", "manager says it comes with ida ultra", "undo a change the role made to its settings", "lock a setting so the role cant change it", "what it changed list", "will a role change its own schedule", "does ida make up my stories or opinions", "your name add your story here", "approve is refused on a draft missing my story", "do my rules on your business ever change", "does agent work count in my usage", "where is a managers plan and needs you"],
      text: [
        "Under Learnings, What it changed: a role can change one of its own settings from its results, like posts a week. Each change has Undo, and Lock keeps a setting from ever being changed by the role.",
        `With IDA Ultra (every Business plan has it), each agent's card starts with its manager (ARION ${MANAGER_NAMES.arion.name}, SPARK ${MANAGER_NAMES.spark.name}, OLIVER ${MANAGER_NAMES.oliver.name}, STELLA ${MANAGER_NAMES.stella.name}). A manager's page here keeps only its banner: Off, Ask me first or Automatic, and the day and time IDA plans your week, which you pick before it switches on. Its plan, results, changes and Needs you are on that product's Insights page (for example CRM & Marketing → Insights → ${MANAGER_NAMES.spark.plan}). Without IDA Ultra the manager says it comes with IDA Ultra; every other role works as it does today.`,
        "A role never changes its own day, time or schedule. When other days or times did better, it suggests them under Learnings and waits for your Approve or Not now.",
        "Your rules on Your business (what never to say, names that stay private, work you won't take) never change by themselves.",
        "IDA never writes your own memories, opinions or stories. In a piece written as you (like a Take or a post signed with your name), every line in your voice comes from what you told it: your answers to its questions, your note, or what you said in the chat. Where your own story belongs and you have not given it, the draft says [Your name: add your story here] and waits in Needs you; Approve stays refused until you write your words there or take that line out.",
        "Every agent's work counts in your AI and agent usage: Account menu (top right) → Business settings → AI and agent usage.",
      ],
    },
  ],
};
