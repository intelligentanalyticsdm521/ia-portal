import type { HelpTopic, HowToSection } from "./types";
import { WORKFLOW_CONNECTED_APPS } from "../../config/featureFlags";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx (ARGUS_NAV: AI Projects and Chat | Agents | Workflows | Insights),
// src/lib/agentNav.ts (ROLE_NAV, ROLE_TABS, CHAT_VIEWS), src/pages/argus/ArgusAgentsOverviewPage.tsx,
// src/pages/argus/ArgusAgentPage.tsx with src/components/argus/team/RoleBanner.tsx, and
// src/pages/argus/AskArgusPage.tsx.
// 11 Nov 2026 (Brandon, approved Settings > IDA: "IDA = AI, platforms = agents"): ARGUS is the rail's
// Automations (Workflows, Automations, Connections, Insights); the agents and their jobs are in
// Settings > IDA (src/lib/idaSettings.ts, src/pages/ida/IdaSettingsPage.tsx), the same role pages.
// 12 Nov 2026 (Brandon): SPARK's Webhooks page moved to Automations & Integrations > Connections > Webhooks
// (src/lib/argusWebhooks.ts, src/pages/argus/ArgusWebhooksPage.tsx).
// 12 Nov 2026 (approved simple Settings > IDA menu): the jobs are on the agents' cards in Settings > IDA > Agents, not in the menu.
// 25 Nov 2026 (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section 3.5, approved mockup screen 7):
// outside apps as workflow starts and steps. Words read from src/lib/flowConnectedApps.ts and
// src/components/flows/FlowBuilderModal.tsx (the chip row, the app rows, the Connection row).
// The screens are behind VITE_WORKFLOW_CONNECTED_APPS (off in production), so the How To section
// and the troubleshooting step below are in the Help only when the switch is on: an owner is
// never told to press a chip that is not on their screen.
const CONNECTED_APP_SECTIONS: HowToSection[] = WORKFLOW_CONNECTED_APPS ? [
  {
    heading: "Steps: add a connected app to a workflow",
    open: { label: "Open Workflows", route: "/app/services/argus_workflows" },
    asks: [
      "add a connected app to a workflow", "add quickbooks to a workflow", "use quickbooks in a workflow", "use an outside app in a workflow",
      "connected apps chip in the workflow builder", "create a customer in quickbooks from a workflow", "send an invoice to quickbooks from a workflow",
      "start a workflow when an invoice is paid in quickbooks", "connection row on a workflow step", "connect quickbooks button on a workflow step",
      "what does not set up yet mean on a workflow step", "use what a quickbooks step found in the next step",
    ],
    steps: [
      "Open Automations & Integrations → Workflows → Workflows and click a workflow's row to open it on the canvas.",
      "On the left, under the search box, press Connected apps. The other chips are All, IDA products and Custom.",
      "Each app is a row with its logo, its name and, on the right, where it stands: the connected account's name, Not set up yet, or Coming and the quarter. Its starts and steps are listed under it; a start reads Starts: and what happens.",
      "Click a step, for example Create or find a customer in QuickBooks. It lands where the header says, and its options open on the right. A row that says Not set up yet cannot be picked yet.",
      "Fill in the fields. Press Dynamic content under a field to put in a value from the trigger or a step above, such as the customer's name.",
      "Look at the Connection row: it names the connected account, with Change beside it. When there is none it says Connect and the app's name. Press it, connect on the page that opens, come back and press Check again.",
      "The step lists what it produces as Outputs. A later step can put them in its fields, and a Condition can read them, for example Found or created is Created.",
      "Press Save, then Check. Switch on starts the workflow once the app is connected.",
    ],
  },
] : [];

/** The troubleshooting step for a connected app's step, in the Help only with the switch on. */
const CONNECTED_APP_TROUBLE: string[] = WORKFLOW_CONNECTED_APPS ? [
  "A step for a connected app won't switch on: Switch on says to connect the app before you turn the workflow on. Click the step, press Connect and the app's name, connect on the page that opens, then come back, press Check again and Switch on. A row that says Not set up yet cannot be picked until that app is ready, and a Coming app shows its quarter.",
] : [];

export const TOPIC: HelpTopic = {
  id: "argus-basics",
  group: "argus",
  title: "ARGUS basics: Workflows, automations, connections and agents",
  short: "ARGUS basics",
  answer:
    "IDA is the AI you talk to, and each product is an agent she calls. ARGUS is Automations & Integrations in the left rail (a group with one page, like Insights, is a direct link, one click): the Workflows that run on their own, your automations, the connections to your outside apps, and Insights across all your products. The agents and their jobs are in {path}.",
  learn: "To learn what each part does:",
  path: ["Settings (the gear)", "IDA", "Agents"],
  open: { label: "Open Agents", route: "/app/services/argus_settings?view=ida&tab=agents" },
  tour: [
    "settings.ida_agents",
    "settings.role_arion.social",
    "argus.argus_workflows",
    "argus.argus_automations",
    "argus.flow_custom_steps",
    "argus.spark_webhooks",
    "argus.argus_health",
  ],
  selfGuided: ["settings.role_arion.social", "argus.argus_automations", "argus.flow_custom_steps", "argus.spark_webhooks"],
  asks: [
    "what do agents do",
    "what is argus",
    "what are automations",
    "what are agents and automations",
    "what are my agents doing",
    "which agents are on",
    "ai agents",
    "what runs automatically",
    "who writes my posts",
    "where are my workflows",
    "where are my integrations",
    "where are webhooks",
    "where are spark webhooks",
    "webhook deliveries",
  ],
  minutes: 4,
  updated: "2026-11-29",
  sections: [
    {
      heading: "What ARGUS is",
      asks: ["what are agents", "what is argus", "what is an agent", "which agents do i have", "what jobs does arion have", "what does spark bulk marketing do", "oliver virtual assistant job", "argus research job", "what does forge do as an agent", "social marketing and se marketing coming", "does a job start on its own", "new job starts on ask me first", "list of agent jobs"],
      text: [
        "IDA is the AI you talk to. Each product is an agent she calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. ARGUS is also what runs behind the scenes: its menu, Automations & Integrations in the left rail, has Workflows, Connections and Insights. The chats and projects are Ask IDA, at the top of the left rail.",
        "Each agent has jobs, on its card in Settings (the gear) → IDA → Agents. ARION's are Social Media, Blog Posts, Reviews and SEO, with Social Marketing (boosted posts) and SE Marketing (Google search ads) coming. SPARK's are SPARK - Bulk Marketing (email and text campaigns), with Promotions coming. OLIVER's are Customer Outreach, Scheduling and Virtual Assistant. ARGUS - Research works inside Ask IDA. FORGE works in the custom software built for your business.",
        "A job does nothing until you switch it on, and every new job starts set to Ask me first: its drafts wait for your yes in Needs you.",
      ],
    },
    {
      heading: "Steps: find your way around ARGUS",
      asks: ["tour of agents and automations", "where is the agents page", "open the brief", "tell your agents about the business", "where is the business pulse", "where do i find workflows in the menu", "what is in the automations menu", "back to agents button", "open a job from its card", "is a job on off or coming", "where do i approve what an agent wrote", "event subscriptions and deliveries tabs", "spark events box", "where is everything for agents and automations"],
      steps: [
        "Press Ask IDA at the top of the left rail: ask IDA about your own business, or have her send a piece of work to an agent. Its left side holds your chats and your projects.",
        "Open Settings (the gear) → IDA → Agents: a card for every agent with its jobs, and whether each is On, Off or Coming.",
        "Press Open the brief under Tell your agents about the business. Every agent reads what you save there.",
        "Open a job: press Social Media on the ARION card. ARION - Social opens, and its banner card at the top has How it works: Off, Ask me first or Automatic. Back to Agents, top left, goes back to the cards.",
        "Open the job's Needs you tab to read, approve, edit or skip what it wrote.",
        "Open Automations & Integrations → Workflows → Workflows: everything that runs on its own. Automations & Integrations → Workflows → Automations: every setting that makes something happen by itself.",
        "Open Automations & Integrations → Connections → Webhook connections: the web addresses your workflows use to reach other systems.",
        "Open Automations & Integrations → Connections → Webhooks: one page for your web addresses. Workflow webhook connections opens the page above; SPARK events has two tabs, Event subscriptions (New webhook, Use in a flow, Send test, Edit, Turn off) and Deliveries (every message sent, with Retry). Inbound webhooks, the third box, is the other direction: New receiver gives you a web address (and a signing secret, shown once) that another system, like Stripe, Typeform or Zapier, sends leads to. It needs SPARK.",
        "Open Automations & Integrations → Insights → Insights: the Business Pulse and every product's scores.",
      ],
    },
    {
      heading: "ARGUS plans",
      asks: ["how many workflows does my plan allow", "how many workflows can i switch on", "argus free standard pro and business", "what does argus free include", "which plan lets me build my own workflow", "which plan has webhook connections", "switch on says i am at my plans number", "workflow limit reached", "is argus included with my pro plan", "workflow builder plan", "outside apps coming soon"],
      text: [
        "ARGUS Free comes with every account: workflow templates, Automations, Needs you, a health watch over your whole business and the accounts your products connect.",
        "Standard switches on 3 workflows and lets you build your own in the Workflow Builder. Pro switches on 10. Business switches on 50 and adds webhook connections. Pro and Business are also included with any Pro or Business plan on any product. Outside apps are coming soon.",
        "At your plan's number, Switch on says so and holds the next workflow back. Buy a plan on the pricing page, or change it in Account menu (top right) → Business settings → Plan & Pricing. The How To Pick your plans shows how.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["should i pick ask me first until i trust it", "do agents use my ai usage", "where is the usage meter for agents", "is the chat bubble free", "who switches an agent job on"],
      text: [
        "Switching a job on is always your own step. Choose Ask me first until you trust what it writes.",
        "What IDA may do, in Settings (the gear) → IDA → What IDA may do, says what IDA may do on her own in each product.",
        "Agents and IDA Advanced use your AI and agent usage. The meter is in Account menu (top right) → Business settings → AI and agent usage.",
        "Ask IDA, the chat bubble at the bottom right of every page, answers where things are and how they work for free (IDA Basic).",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: workflows and automations",
      asks: ["my workflow isnt running", "workflow not sending", "nobody is moving through my workflow", "workflow stuck waiting for me", "how does my workflow work", "switch on wont let me turn on another workflow", "workflow stopped working", "i'm stuck button for a workflow",
        ...(WORKFLOW_CONNECTED_APPS ? ["problems with a connected app step in my workflow", "my workflow wont switch on because of a connected app", "workflow says connect the app before you turn it on"] : [])],
      steps: [
        "A workflow isn't running: open Automations & Integrations → Workflows → Workflows and check it is switched on. A paused workflow moves nobody. At your plan's number of workflows, Switch on holds the next one back until you switch another off or move up a plan.",
        "A workflow is waiting for you: if it asks you first, its send days wait in Needs you until you approve them.",
        ...CONNECTED_APP_TROUBLE,
        "Ask IDA \"how does my workflow work\" to see its steps in plain words, with whether it is on and how many people are in it.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Steps: tell another system when something happens (webhook)",
      open: { label: "Open Webhooks", route: "/app/services/argus/webhooks" },
      asks: ["how do I send data to another program", "how do I stop a webhook", "how do I check a webhook went through", "new webhook", "event subscriptions tab", "where should we send it", "what should we tell it about", "copy the signing secret for a webhook i send", "x-iadm-signature header", "send test button on a webhook", "webhook deliveries page", "delete a webhook for good", "bin button switch it off for good", "turn off a webhook but keep it", "notify my other software when something happens in my crm", "webhook address must start with https", "use in a flow on an event subscription", "can I tell another system when a new contact is added", "tell my other software when a new contact comes in", "send new contacts to another system as they are added", "let another app know when someone is added to my contacts"],
      steps: [
        "Open Automations & Integrations → Connections → Webhooks. The Event subscriptions tab is for sending.",
        "Click to add one, give it a Name (for example Accounts package) so you can tell it apart later, type the full web address (it must start with https) under Where should we send it?, and tick What should we tell it about?. Then click Create webhook.",
        "Copy the signing secret now: it is shown once and cannot be seen again. The receiving system uses it to check a message really came from you (the signature is in the X-IADM-Signature header).",
        "Click Send test to check it works. Each row also has Use in a flow, to make a journey whose step sends to that address, Edit, and Turn on or Turn off.",
        "The Webhook deliveries page lists every try: When, What happened, the Answer, the number of Tries and the Problem. Use it when something did not arrive.",
        "To remove one for good, click the bin button (Switch it off for good) on its row. Turn off keeps it for later.",
      ],
    },
    {
      heading: "Steps: set up an inbound webhook receiver so another system can send to you",
      open: { label: "Open Webhooks", route: "/app/services/argus/webhooks" },
      asks: ["how do I get data from zapier", "how do I make a url another program can call", "how do I catch form data from another tool", "get leads from zapier into my crm", "new inbound webhook", "inbound webhooks tab", "create receiver button", "field mapping for what i receive", "create merge contact action", "fire automation event", "log only action", "apply tags to contacts that come in", "event trigger name", "webhook ready box url and signing secret", "receiver says live or off", "send typeform or stripe leads into my contacts", "start a workflow when a form is submitted somewhere else"],
      steps: [
        "Open Automations & Integrations → Connections → Webhooks scroll to Inbound webhooks and click New receiver. The box is called New inbound webhook.",
        "Give it a Name (for example Stripe checkout completed) and what it receives. Pick the Action: Create / merge contact, Fire automation event, or Log only (to inspect what arrives).",
        "For Create / merge contact, fill in the Field mapping so each field in what you receive lands in the right contact field (the mapping uses paths such as $.email). You can also Apply tags, comma-separated.",
        "For Fire automation event, type an Event trigger name (for example form.submitted) so a workflow can start on it.",
        "Click Create receiver. The Webhook ready box shows its URL and the Signing secret. Copy the secret now, then click I've saved it, hide this. You cannot see it again.",
        "Live means it is receiving, Off means it is paused. A receiver with No events received yet has not been called: check the address in the other system.",
      ],
    },
    {
      heading: "Steps: make an API key",
      asks: ["how do I connect zapier to my account", "how do I get a key for my developer", "how do I cancel a key I leaked", "revoke an api key", "create api key button", "api key scopes", "set an api key to expire", "can i see an api key again later", "i lost my api key", "api key prefix", "which api keys are in use", "last used on an api key", "where are api keys", "your new api key is ready", "is it safe to email an api key"],
      steps: [
        "Settings (the gear) → SPARK has no API Keys row: making an API key (a key that lets another program into your account) is not offered to businesses today.",
        "To connect another tool today, use Automations & Integrations → Connections → Webhooks: a webhook sends your events to the other tool, and an inbound webhook lets it send to you.",
        "For anything a webhook cannot do, open Ask IDA, click the I'm stuck button and send the support ticket, saying what you need it for.",
        "Never paste a key or a signing secret into an email, a chat or a public page.",
      ],
    },
    {
      heading: "Steps: start a stopped agent again",
      asks: ["my agent says it stopped itself", "how do I turn an agent job back on", "what does start it again mean", "start it again button on an agent", "resume a paused agent job", "nothing ran it has stopped itself", "amber line on an agent job", "my agent quit working", "agent keeps stopping", "restart an agent"],
      steps: [
        "Open Settings (the gear) → IDA → Agents and open the agent whose job stopped.",
        "A job that stopped itself shows an amber line saying why, with a Start it again button. Click it once the reason is fixed.",
        "If a run says Nothing ran: it has stopped itself, press Start it again on its row first, and then run it.",
        "A paused job may show Resume: click it to carry on. If it stops again, open Ask IDA, click the I'm stuck button and send the ticket. It carries what the agent said.",
      ],
    },
    {
      heading: "Troubleshooting: webhooks and integration keys",
      asks: ["webhook did not arrive", "my webhook isnt working", "the other system says the signature is wrong", "i lost my webhook signing secret", "no events received yet on my receiver", "api key stopped working", "my api key expired", "turn a revoked key back on", "zapier stopped getting my data"],
      steps: [
        "A webhook did not arrive: open Automations & Integrations → Connections → Webhooks and open the deliveries. Look at the row. The Answer and Problem columns say what the other system replied. Fix the address or the other system and click Send test again.",
        "The other system says the signature is wrong: it must use the signing secret shown when you created the webhook, and check the X-IADM-Signature header over the raw body. If you lost the secret, make a new webhook.",
        "An inbound receiver shows No events received yet: copy its URL again from Automations & Integrations → Connections → Webhooks (the Inbound webhooks box) and check it matches what the other system calls. Check it is Live, not Off.",
        "An API key stopped working: API keys are not offered to businesses today, so a tool that used one connects through Automations & Integrations → Connections → Webhooks instead.",
        "Still wrong? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Steps: add a rule or a case to a workflow condition",
      open: { label: "Open Workflows", route: "/app/services/argus_workflows" },
      asks: ["how do I add an if to a workflow", "how do I take a rule out of a workflow", "how do I branch a workflow on a value", "condition step", "if and or rules in a workflow", "switch step cases", "add a case", "remove this rule", "remove this case", "add at least one case", "send different emails depending on an answer", "split a workflow into two paths", "test a workflow with one contact", "switch paths on or off in spark lead sources link", "change in argus workflows link"],
      steps: [
        "Open Automations & Integrations → Workflows → Workflows, open a workflow and click a Condition step.",
        "A condition has rules. The first reads If, the next read And or Or, depending on whether all or any must match. Pick the value to look at, how to compare it and what to compare it with. Click Remove this rule (the X beside a rule) to drop one.",
        "A switch step looks at one value and has Cases. Add a case for each answer you want to handle, and click Remove this case (the X beside a case) to drop one. A switch with no cases says Add at least one case.",
        "Save and switch the workflow on. Test it with one contact before you let it run.",
        "Two links you may see: Switch paths on or off in SPARK, Lead sources (on the Workflows page) takes you to the page that turns lead paths on and off, and Change in ARGUS, Workflows (on a chat workflow card) takes you back to the workflow to change it.",
      ],
    },
    {
      heading: "Where to find: your connected apps and the cross-product reports in Automations & Integrations",
      open: { label: "Open Integrations", route: "/app/services/forge_integrations" },
      asks: ["where are my integrations", "where are my connected apps", "where do I see my connected apps", "where is the report across all my products", "cross-platform intelligence tab", "acquisition performance report", "marketing effectiveness report", "reputation impact report", "channel performance report", "customer lifetime value report", "business health trajectory", "integrations page in automations"],
      steps: [
        "The apps and accounts you have connected: open Automations & Integrations → Connections → Integrations and click Connected. Browse lists every app IDA connects to, with what is coming; Requests is where you ask for one.",
        "Reports that look across all your products: open Automations & Integrations → Insights → Insights. From there the Intelligence tab has two areas, Revenue Journey and Platform Connectivity & Data Quality, and All reports lists every report as a full table.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens). Words read from src/components/flows/FlowsList.tsx
    // and FlowBuilderModal.tsx (Workflows), AutomationsList.tsx + lib/automationKnobs.ts (Automations),
    // src/pages/flows/WebhookConnectionsPage.tsx, src/lib/argusSettings.ts (ARGUS settings and the Integrations cards),
    // src/pages/settings/TenantSettings.tsx (Connected Accounts) and src/pages/oliver/QuickBooksCard.tsx.
    {
      heading: "Which is which: a workflow, an automation, a journey and an agent",
      asks: ["workflow or automation", "is a journey the same as a workflow", "what is the difference between an agent and a workflow", "where are journeys", "what is an automation", "what is a workflow", "what is a journey", "is an agent job built from steps", "do journeys show on the workflows page", "automation vs agent"],
      steps: [
        "A workflow is a set of steps that runs one after another for each person who enters it (send an email, wait, check a condition). Open Automations & Integrations → Workflows → Workflows.",
        "An automation is one setting on one feature that makes something happen by itself, like payment reminders, booking rules or quiet hours. Open Automations & Integrations → Workflows → Automations for the list of all of them, each with Open to the page where it is set.",
        "A journey is a workflow made in CRM & Marketing for your contacts. Open CRM & Marketing → Journeys → Journeys. A workflow made there shows on the Workflows page too.",
        "An agent's job is work IDA hands to an agent, like writing next week's posts. It is not built from steps: you switch it on in Settings (the gear) → IDA → Agents.",
      ],
    },
    {
      heading: "Steps: make a workflow, switch it on, pause it or change it",
      open: { label: "Open Workflows", route: "/app/services/argus_workflows" },
      asks: ["how do I create a workflow", "how do I turn a workflow off", "how do I delete a workflow", "pause a workflow", "start from a template button", "use this on a template", "template says needs a higher plan", "new workflow button", "name this workflow", "workflow canvas", "pick a trigger", "add a step to a workflow", "check button on a workflow", "what does active mean on a workflow", "why does my new workflow start paused", "apply changes after editing a workflow", "enroll people in a workflow", "who went through my workflow", "build an automated follow-up"],
      steps: [
        "Open Automations & Integrations → Workflows → Workflows. The tabs are All, Needs you and History.",
        "Press Start from a template and press Use this on the one you want. It is made paused, with its steps laid out. A template your plan does not include says Needs and the plan.",
        "Or press New workflow, type a name under Name this workflow and press Create. It starts paused, so you can lay out the steps before anybody enters it.",
        "Click a workflow's row to open it on the canvas. Pick a trigger on the left, click a step to add it, and click a card to change its options. Save keeps your changes, and Check lists anything not connected.",
        "Press Switch on to save, check and start moving people through it. The row then says Active. At your plan's number of workflows, Switch on says so and holds it back.",
        "Press Pause to stop it. Nobody moves on until it is switched back on, and the row says Paused. There is no button that deletes a whole workflow: pause it.",
        "After you change a workflow that is on, press Apply changes so people go through the new version. Enroll people adds the people on a list, and History shows who went through it and what each step did. To find one run, use the Search, What happened and From day / To day boxes above the History list (Clear puts everything back). History lists each workflow's latest 20 runs; for what IDA did for you and who allowed it, use the link above the list to What IDA did in Settings under IDA. Open Automations & Integrations → Workflows or Automations and press See Insights to go straight to your scores and reports.",
      ],
    },
    ...CONNECTED_APP_SECTIONS,
    {
      heading: "Steps: see everything that runs by itself (Automations)",
      open: { label: "Open Automations", route: "/app/services/argus_automations" },
      asks: ["what is running automatically", "where do I turn off an automatic email", "list of my automations", "open button on an automation row", "see every automatic thing in one list", "what is on the automations list", "lock on an automation row", "lead rules survey schedules alerts and quiet hours rows", "can i change a setting on the automations page", "automations grouped by product", "where are payment reminders and booking rules switched", "what things run on their own in my business", "what runs on its own in my business", "what happens automatically in my business", "show me everything that runs by itself"],
      steps: [
        "Open Automations & Integrations → Workflows → Automations.",
        "The list is grouped by product. Each row is one setting that makes something happen on its own: Lead rules, Customer lifecycle, Survey schedules, Alerts, Quiet hours, Booking rules, Payment reminders, Backups, Website updates, Scheduled reports, Compliance reminders, and each agent's roles.",
        "Press Open on a row to go to the page where that setting is switched on, off or changed. Nothing is changed on the Automations page itself.",
        "A row with a lock says which plan it needs.",
        "Steps that run one after another for a person are workflows, on Automations & Integrations → Workflows → Workflows.",
      ],
    },
    // 29 Nov 2026 (D-PBP-S6-WORKFLOWS-IDA): "which workflows are waiting for me" answered with Ask IDA's Needs you and
    // no Open to Workflows. Words read from src/pages/argus/ArgusWorkflowsPage.tsx (the tabs, the held email's Send it
    // now and Don't send, a visitor's message's Reply now) and ?tab=needs-you (workflowsTabFrom).
    {
      heading: "Steps: see which workflows are waiting for you (Needs you)",
      open: { label: "Open Workflows", route: "/app/services/argus_workflows?tab=needs-you" },
      asks: ["which workflows are waiting for me", "what is waiting for me in workflows", "workflows that need my ok", "needs you tab on workflows", "which automations are waiting for my approval", "a workflow is held for me", "send it now or don't send on a workflow"],
      steps: [
        "Open Automations & Integrations → Workflows → Workflows and press the Needs you tab. The number beside Needs you is how many things wait for you.",
        "Each card says what is waiting and which workflow or agent it came from. A workflow's held email has Send it now and Don't send; a message a visitor sent has Reply now; an agent's draft opens where you approve, change or skip it.",
        "Press an agent's name above the list to see only what came from it.",
        "What you decide moves to History. The same things also wait in Ask IDA's Needs you.",
      ],
    },
    {
      heading: "Steps: make a webhook connection for a workflow (incoming or outgoing)",
      open: { label: "Open Webhook connections", route: "/app/services/flow_custom_steps" },
      asks: ["start a workflow from another system", "have a workflow call another system", "make a new secret for a webhook connection", "new incoming connection", "new outgoing connection", "make the address button", "their web address", "call a webhook step", "a web address receives a call", "delete a webhook connection", "switch off a webhook connection", "do webhook connections need argus business", "where is webhook connections", "use in a flow on a webhook connection", "i saved it button"],
      steps: [
        "Open Automations & Integrations → Connections → Webhook connections. It has two lists: Incoming and Outgoing.",
        "Incoming (another system calls you): press New incoming connection, type a Name like the system that will call it, and press Make the address. Copy the address and the secret, give them to the other system, then press I saved it. A workflow that starts with A web address receives a call runs for each call.",
        "Outgoing (a workflow calls them): press New outgoing connection, type a Name and Their web address, and press Save the address. A workflow reaches it with the step Call a webhook, signed so they know it is you.",
        "On a connection's row, Use in a flow makes a workflow that uses it, Switch off turns calls away until you Switch on again, New secret replaces the secret (the old one stops working at once) and Delete removes it after Yes, delete it.",
        "Webhook connections come with the ARGUS Business plan. To tell another system about something that happened in your CRM instead, use Automations & Integrations → Connections → Webhooks.",
      ],
    },
    {
      heading: "Which is which: Connected Accounts, Integrations, Connect your AI, webhooks and API keys",
      asks: ["connected accounts or integrations", "where do I connect an outside app", "is connect your ai the same as integrations", "what is on the integrations page", "quickbooks an outside website and more says coming", "what is an api key for", "what are webhooks for", "integrations cards", "is payroll under integrations"],
      steps: [
        "Connected Accounts is where your business signs in to Google (Analytics, Search Console, Business Profile), Bing and the payment provider: Account menu (top right) → Business settings → Connected Accounts.",
        "Integrations is the one page that points to every kind of connection: Automations & Integrations → Connections → Integrations. It has three tabs: Browse lists every app by category (search or pick a chip), Connected shows what you have connected, and Requests is where you ask for an app.",
        "Connect your AI adds IDA to your own AI app as a connector: Settings (the gear) → IDA → Connect your AI.",
        "Webhooks are web addresses for systems to talk to each other with no sign-in: Automations & Integrations → Connections → Webhooks to tell another system when something happens, and Automations & Integrations → Connections → Webhook connections for a workflow.",
        "An API key would let a developer or another tool read and write your CRM: it is not offered to businesses today, so Settings (the gear) → SPARK has no API Keys row. Use webhooks.",
      ],
    },
    {
      heading: "Where every connection lives: connect, disconnect and reconnect",
      asks: ["how do I disconnect an account", "where do I reconnect something that dropped", "list of everything I can connect", "quickbooks says not set up yet", "connect quickbooks button is gray", "where do i connect gusto payroll", "where do i connect my calendar", "where do i connect a wordpress site", "is there a disconnect for stripe", "rotate key on a lead source", "does quickbooks sync both ways", "where does each connection live", "which connections have a disconnect button"],
      steps: [
        "Every connection in one list: Automations & Integrations → Connections → Integrations, the Connected tab, with each one's health and Reconnect. Browse lists every app, and Open on a tile goes to where it is managed (below).",
        "Google Analytics, Google Search Console, Bing Webmaster Tools and Google Business Profile: Account menu (top right) → Business settings → Connected Accounts. Each has Connect, then Reconnect. Bing and Google Business Profile also have Disconnect.",
        "Social channels (Facebook, Instagram, LinkedIn and the rest): Digital Presence → Creative Studio → Social Hub, then + New post and Connect beside a channel. Social Channels has Connect, Reconnect and Disconnect for each.",
        "Taking payments: Settings (the gear) → OLIVER → Business Setup, under Payments: Stripe Connect. There is no Disconnect button for it.",
        "QuickBooks Online: Settings (the gear) → OLIVER → Business Setup, on the Accounting: QuickBooks Online card. Connect QuickBooks, then Sync now, Reconnect QuickBooks when it asks, and Disconnect. It sends customers, invoices, payments and refunds one way, to QuickBooks. Until the connection is offered for your account the card says QuickBooks is not set up yet and the button is gray.",
        "Moving your books over from QuickBooks is a different thing, with no connection: Ledger & Reporting → Ledger → Accounting, Move from QuickBooks.",
        "Your bank and cards: Settings (the gear) → STELLA → Bank and card accounts. Connect a bank or card, Sync now and Disconnect.",
        "Payroll (Gusto): Automations & Integrations → Connections → Integrations, the Gusto tile in Payroll opens the Payroll page. Connect Gusto, Reconnect Gusto and Disconnect are on that page.",
        "Your calendar (Microsoft 365 or Google Calendar): Invoicing & Administration → Customers → Booking, the Calendar sync button.",
        "Email: your sending domain is Account menu (top right) → Business settings → Email Sender Domain, your sender addresses are Settings (the gear) → SPARK → Senders, and business mailboxes are Digital Presence → Hosting → Mailboxes.",
        "A WordPress website: Settings (the gear) → ARION → Plugin Provisioning.",
        "Lead sources and the website chat: CRM & Marketing → Leads → Lead sources. Each source has Disconnect and Rotate key.",
        "Your own AI app: Settings (the gear) → IDA → Connect your AI, with Disconnect under Connected apps.",
        "Webhooks: Automations & Integrations → Connections → Webhooks and Automations & Integrations → Connections → Webhook connections. API keys are not offered today.",
      ],
    },
    {
      heading: "Steps: open ARGUS settings",
      open: { label: "Open ARGUS settings", route: "/app/services/argus_settings" },
      asks: ["where are the automation settings", "argus settings page", "what is on argus settings", "argus settings cards", "settings gear argus", "is there anything to save on argus settings", "open settings ida link at the bottom", "what ida may do is not on argus settings"],
      steps: [
        "Open Settings (the gear) → ARGUS → ARGUS settings.",
        "It is a page of links, one card each: Workflows (with All, Needs you and History), Automations, Connections (with Integrations, Webhook connections and Webhooks) and Insights.",
        "Press a card to go to that page. There is nothing to save on ARGUS settings itself.",
        "What IDA may do and the agents are not here: the note at the bottom has Open Settings > IDA.",
      ],
    },
  ],
};
