import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 (after the ARGUS navigation, SCOPE_ARGUS_NAVIGATION_2026-10-31) from
// src/components/SubNav.tsx (ARGUS_NAV: AI Projects and Chat | Agents | Workflows | Insights),
// src/lib/agentNav.ts (ROLE_NAV, ROLE_TABS, CHAT_VIEWS), src/pages/argus/ArgusAgentsOverviewPage.tsx,
// src/pages/argus/ArgusAgentPage.tsx with src/components/argus/team/RoleBanner.tsx, and
// src/pages/argus/AskArgusPage.tsx.
// 11 Nov 2026 (Brandon, approved Settings > IDA: "IDA = AI, platforms = agents"): ARGUS is the rail's
// Automations (Workflows, Automations, Connections, Insights); the agents and their jobs are in
// Settings > IDA (src/lib/idaSettings.ts, src/pages/ida/IdaSettingsPage.tsx), the same role pages.
// 12 Nov 2026 (Brandon): SPARK's Webhooks page moved to Automations > Connections > Webhooks
// (src/lib/argusWebhooks.ts, src/pages/argus/ArgusWebhooksPage.tsx).
// 12 Nov 2026 (approved simple Settings > IDA menu): the jobs are on the agents' cards in Settings > IDA > Agents, not in the menu.
export const TOPIC: HelpTopic = {
  id: "argus-basics",
  group: "argus",
  title: "ARGUS basics: Workflows, automations, connections and agents",
  short: "ARGUS basics",
  answer:
    "IDA is the AI you talk to, and each product is an agent she calls. ARGUS is Automations in the left rail: the Workflows that run on their own, your automations, the connections to your outside apps, and Insights across all your products. The agents and their jobs are in {path}.",
  learn: "To learn what each part does:",
  path: ["Settings (the gear)", "IDA", "Agents"],
  open: { label: "Open Agents", route: "/app/services/argus_settings?view=ida&tab=agents" },
  tour: [
    "settings.ida_agents",
    "settings.role_arion.social",
    "argus.argus_workflows",
    "argus.argus_automations",
    "argus.spark_webhooks",
    "argus.argus_health",
  ],
  selfGuided: ["settings.role_arion.social", "argus.spark_webhooks"],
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
  updated: "2026-11-16",
  sections: [
    {
      heading: "What ARGUS is",
      text: [
        "IDA is the AI you talk to. Each product is an agent she calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. ARGUS is also what runs behind the scenes: its menu, Automations in the left rail, has Workflows, Connections and Insights. The chats and projects are Ask IDA, at the top of the left rail.",
        "Each agent has jobs, on its card in Settings (the gear) → IDA → Agents. ARION's are Social Media, Blog Posts, Reviews and SEO, with Social Marketing (boosted posts) and SE Marketing (Google search ads) coming. SPARK's are SPARK - Bulk Marketing (email and text campaigns), with Promotions coming. OLIVER's are Customer Outreach, Scheduling and Virtual Assistant. ARGUS - Research works inside Ask IDA. FORGE works in the custom software built for your business.",
        "A job does nothing until you switch it on, and every new job starts set to Ask me first: its drafts wait for your yes in Needs you.",
      ],
    },
    {
      heading: "Steps: find your way around",
      steps: [
        "Press Ask IDA at the top of the left rail: ask IDA about your own business, or have her send a piece of work to an agent. Its left side holds your chats and your projects.",
        "Open Settings (the gear) → IDA → Agents: a card for every agent with its jobs, and whether each is On, Off or Coming.",
        "Press Open the brief under Tell your agents about the business. Every agent reads what you save there.",
        "Open a job: press Social Media on the ARION card. ARION - Social opens, and its banner card at the top has How it works: Off, Ask me first or Automatic. Back to Agents, top left, goes back to the cards.",
        "Open the job's Needs you tab to read, approve, edit or skip what it wrote.",
        "Open Automations → Workflows → Workflows: everything that runs on its own. Automations → Workflows → Automations: every setting that makes something happen by itself.",
        "Open Automations → Connections → Webhook connections: the web addresses your workflows use to reach other systems.",
        "Open Automations → Connections → Webhooks: one page for your web addresses. Workflow webhook connections opens the page above; SPARK events has two tabs, Event subscriptions (New webhook, Use in a flow, Send test, Edit, Turn off) and Deliveries (every message sent, with Retry). Inbound webhooks, the third box, is the other direction: New receiver gives you a web address (and a signing secret, shown once) that another system, like Stripe, Typeform or Zapier, sends leads to. It needs SPARK.",
        "Open Automations → Insights → Insights: the Business Pulse and every product's scores.",
      ],
    },
    {
      heading: "ARGUS plans",
      text: [
        "ARGUS Free comes with every account: workflow templates, Automations, Needs you, a health watch over your whole business and the accounts your products connect.",
        "Standard switches on 3 workflows and lets you build your own in the Workflow Builder. Pro switches on 10. Business switches on 50 and adds webhook connections. Pro and Business are also included with any Pro or Business plan on any product. Outside apps are coming soon.",
        "At your plan's number, Switch on says so and holds the next workflow back. Buy a plan on the pricing page, or change it in Account menu (top right) → Business settings → Plan & Pricing. The How To Pick your plans shows how.",
      ],
    },
    {
      heading: "Good to know",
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
      steps: [
        "A workflow isn't running: open Automations → Workflows → Workflows and check it is switched on. A paused workflow moves nobody. At your plan's number of workflows, Switch on holds the next one back until you switch another off or move up a plan.",
        "A workflow is waiting for you: if it asks you first, its send days wait in Needs you until you approve them.",
        "Ask IDA \"how does my workflow work\" to see its steps in plain words, with whether it is on and how many people are in it.",
        "Still not fixed? Ask IDA (the bubble at the bottom right of every page) and press Open a support ticket under its answer, or press I'm stuck. The ticket form opens filled in with your question, your business and what you tried; press Send the ticket and it comes straight to our team, who answer at your account email.",
      ],
    },
    {
      heading: "Steps: tell another system when something happens (webhook)",
      asks: ["how do I send data to another program", "how do I stop a webhook", "how do I check a webhook went through"],
      steps: [
        "Open Automations → Connections → Webhooks. The Event subscriptions tab is for sending.",
        "Click to add one, give it a Name (for example Accounts package) so you can tell it apart later, type the full web address (it must start with https) under Where should we send it?, and tick What should we tell it about?. Save.",
        "Copy the signing secret now: it is shown once and cannot be seen again. The receiving system uses it to check a message really came from you (the signature is in the X-IADM-Signature header).",
        "Click Send test to check it works. Each row also has Use in a flow, to make a journey whose step sends to that address, Edit, and Turn on or Turn off.",
        "The Webhook deliveries page lists every try: When, What happened, the Answer, the number of Tries and the Problem. Use it when something did not arrive.",
        "To remove one for good, click the bin button (Switch it off for good) on its row. Turn off keeps it for later.",
      ],
    },
    {
      heading: "Steps: set up an inbound webhook receiver so another system can send to you",
      asks: ["how do I get data from zapier", "how do I make a url another program can call", "how do I catch form data from another tool"],
      steps: [
        "Open Automations → Connections → Webhooks and open the Inbound webhooks tab, then click to add one. The box is called New inbound webhook.",
        "Give it a Name (for example Stripe checkout completed) and what it receives. Pick the Action: Create / merge contact, Fire automation event, or Log only (to inspect what arrives).",
        "For Create / merge contact, fill in the Field mapping so each field in what you receive lands in the right contact field (the mapping uses paths such as $.email). You can also Apply tags, comma-separated.",
        "For Fire automation event, type an Event trigger name (for example form.submitted) so a workflow can start on it.",
        "Click Create receiver. The Webhook ready box shows its URL and the Signing secret. Copy the secret now, then click I've saved it, hide this. You cannot see it again.",
        "Live means it is receiving, Off means it is paused. A receiver with No events received yet has not been called: check the address in the other system.",
      ],
    },
    {
      heading: "Steps: make an API key",
      asks: ["how do I connect zapier to my account", "how do I get a key for my developer", "how do I cancel a key I leaked"],
      steps: [
        "Open Settings (the gear) → SPARK → API Keys and click Create API key.",
        "Type a Name for what will use it (for example Zapier integration), pick its Scopes (what it may do), and optionally the days until it Expires. Leave the days blank for no expiry.",
        "Click Create key. The key shows once under Your new API key is ready. Copy it, store it somewhere safe, and click I've saved it, hide this. IDA keeps only its Prefix afterwards.",
        "The list shows each key's Scopes, Last used, Expires and Status, so you can see which are in use. A key you no longer trust can be revoked from its row, and it stops working at once.",
        "Never paste an API key into an email, a chat or a public page.",
      ],
    },
    {
      heading: "Steps: start a stopped agent again",
      asks: ["my agent says it stopped itself", "how do I turn an agent job back on", "what does start it again mean"],
      steps: [
        "Open Settings (the gear) → IDA → Agents and open the agent whose job stopped.",
        "A job that stopped itself shows an amber line saying why, with a Start it again button. Click it once the reason is fixed.",
        "If a run says Nothing ran: it has stopped itself, press Start it again on its row first, and then run it.",
        "A paused job may show Resume: click it to carry on. If it stops again, open Ask IDA, click the I'm stuck button and send the ticket. It carries what the agent said.",
      ],
    },
    {
      heading: "Troubleshooting: webhooks and integration keys",
      steps: [
        "A webhook did not arrive: open Automations → Connections → Webhooks and open the deliveries. Look at the row. The Answer and Problem columns say what the other system replied. Fix the address or the other system and click Send test again.",
        "The other system says the signature is wrong: it must use the signing secret shown when you created the webhook, and check the X-IADM-Signature header over the raw body. If you lost the secret, make a new webhook.",
        "An inbound receiver shows No events received yet: copy its URL again from Automations → Connections → Webhooks (Inbound webhooks tab) and check it matches what the other system calls. Check it is Live, not Off.",
        "An API key stopped working: open Settings (the gear) → SPARK → API Keys and check its Status and Expires. A revoked or expired key cannot be turned back on: click Create API key, then replace it where it was used.",
        "Still wrong? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Steps: add a rule or a case to a workflow condition",
      asks: ["how do I add an if to a workflow", "how do I take a rule out of a workflow", "how do I branch a workflow on a value"],
      steps: [
        "Open Automations → Workflows → Workflows, open a workflow and click a Condition step.",
        "A condition has rules. The first reads If, the next read And or Or, depending on whether all or any must match. Pick the value to look at, how to compare it and what to compare it with. Click Remove this rule (the X beside a rule) to drop one.",
        "A switch step looks at one value and has Cases. Add a case for each answer you want to handle, and click Remove this case (the X beside a case) to drop one. A switch with no cases says Add at least one case.",
        "Save and switch the workflow on. Test it with one contact before you let it run.",
        "Two links you may see: Switch paths on or off in SPARK, Lead sources (on the Workflows page) takes you to the page that turns lead paths on and off, and Change in ARGUS, Workflows (on a chat workflow card) takes you back to the workflow to change it.",
      ],
    },
    {
      heading: "Where to find: your connected apps and the cross-product reports in Automations",
      asks: ["where are my integrations", "where are my connected apps", "where do I see my connected apps", "where is the report across all my products"],
      steps: [
        "The apps and accounts you have connected: open Automations → Connections → Integrations. It is where you start or check a connection to another system.",
        "Reports that look across all your products: open Automations → Insights → Insights. From there the Cross-Platform Intelligence tab has six reports: Acquisition Performance, Marketing Effectiveness, Reputation Impact, Channel Performance, Customer Lifetime Value and Business Health Trajectory.",
      ],
    },
  ],
};
