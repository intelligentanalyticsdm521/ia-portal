// helpTerms.ts - the hand-kept words of the help index (scripts/gen-help-index.mjs
// reads this; the app never imports it, only the generated helpIndex.json).
//
// Everything structural is GENERATED (which pages exist, their menu, their
// address, their tour, the plan they need). What a person can't generate is
// here: how a business owner actually asks for a page, the short answer in
// their words, the 3-5 steps for "how does it work", the synonyms, the main
// controls, and where a page with no menu row of its own opens from.
//
// RULES for every word in this file (test/ask-argus-help-safety.test.mjs scans
// the generated index): plain words a business owner uses; American spelling;
// never "tenant"; "lifecycle status", never "stage"; inside the builder it is a
// workflow; no client or person names, no email addresses, no dollar figures,
// no internal addresses, no vendor or AI model names beyond what the owner
// connects (Google, Bing, Apple, Facebook, Instagram, LinkedIn, Stripe).

import { BRAND } from "../config/brand";
export interface PageTerm {
  /** The name to answer with when the menu label is not what people call it. */
  name?: string;
  /** One or two sentences, in the owner's words. */
  answer?: string;
  /** Three to six ways an owner would ask. */
  asks?: string[];
  /** For "how does it work": three to five plain steps. */
  steps?: string[];
  synonyms?: string[];
  /** For a page with no menu row: the button on its parent page that opens it. */
  via?: string;
}

const T = (answer: string, asks: string[], more: Omit<PageTerm, "answer" | "asks"> = {}): PageTerm => ({ answer, asks, ...more });

export const PAGE_TERMS: Record<string, PageTerm> = {
  // ── SPARK: CRM & Marketing ─────────────────────────────────────────────
  spark_overview: T("Your marketing week at a glance: new contacts, campaigns sent, opens and clicks, new leads and inquiries.", ["how is my marketing doing", "spark dashboard", "where are my marketing numbers", "how many emails did I send this month"], { synonyms: ["marketing dashboard", "crm home"] }),
  spark_contacts: T("Everyone you know, one row per person. Open a person to see their notes, tags, emails, jobs and lifecycle status; Import brings a spreadsheet in.", ["where are my contacts", "where is my customer list", "how do I add a contact", "how do I import my customers", "where do I find a customer"], {
    synonyms: ["customer list", "address book", "people", "import contacts", "upload a spreadsheet"],
    steps: ["Open CRM & Marketing > CRM > Contacts.", "Press New contact to add one person, or Import to bring in a spreadsheet (.csv or Excel).", "Click a person to open their window: notes, tags, emails, jobs and lifecycle status.", "Duplicates merge into the person you already have instead of making a twin."],
  }),
  spark_contact_import: T("Brings a spreadsheet of people into your contacts. It matches your column names, shows what it found, and merges duplicates.", ["how do I import contacts", "upload a spreadsheet of customers", "import a csv", "bring my list in"], { via: "Import", synonyms: ["csv import", "excel import"] }),
  spark_contact_360: T("A person's whole history in one place: emails, texts, jobs and website activity. It is the Activity tab in the person's window.", ["see everything about a customer", "customer history", "contact timeline"], { via: "a person > Activity" }),
  spark_health_score: T("How engaged each customer is, from 0 to 100. It shows in the person's window.", ["customer health score", "who is at risk of leaving", "engagement score"], { via: "a person > Health" }),
  spark_accounts: T("The businesses your contacts work for. A company groups its people, so four people at one firm are one row here.", ["where are my companies", "how do I add a company", "business accounts", "group contacts by company"], { synonyms: ["accounts", "organizations", "firms"] }),
  spark_lists: T("Hand-picked groups of people for a campaign: a list you import, people you add, or people a workflow adds.", ["where are my email lists", "how do I make a list", "add people to a list", "mailing list"], { synonyms: ["email list", "mailing list", "audience"] }),
  spark_segments: T("Groups that fill themselves from a rule, like everyone with no job in 45 days or a score of at least 55. A campaign to a segment reads the rule when it sends.", ["how do I target customers who haven't booked", "make a smart list", "filter my contacts for a campaign", "dynamic list"], { synonyms: ["smart list", "dynamic list", "filter", "audience rule"] }),
  spark_campaigns: T("Email and text campaigns: one message to a list or a segment. Write it (or have Write with AI draft it), pick who gets it, then schedule it or send it. Each campaign is Draft, Ready or Archived; open a Ready one for its window: Totals, Sends, What went out and Revisions. A/B test the subject line from the composer.", ["how do I send an email to my customers", "where are my campaigns", "schedule an email", "how do I A/B test a subject line", "how do I send a newsletter email", "I need to set up an email campaign", "set up an email campaign"], {
    synonyms: ["email campaign", "send an email", "email marketing", "text campaign"],
    steps: ["Open CRM & Marketing > Outreach > Campaigns and press + New campaign.", "Pick Email Basic, Email Studio or SMS, name it, and write the subject and the message (Write with AI can draft it).", "Pick the list under Recipients (list) and the From sender. To test two subject lines, switch on A/B test the subject line and type Subject B.", "Save draft keeps it; in Email Studio, Send me a test mails it to you. Then Schedule a day and time, or Send now.", "Open the campaign for its window: Totals, Sends (each send's people), What went out and Revisions."],
  }),
  spark_newsletter: T("Your recurring newsletter, issue by issue, built in Newsletter Studio. Save draft keeps an issue a draft; Publish puts it in the schedule's queue. Newsletter settings says where it goes (email, your website or both) and to which list; Schedule sets when issues go out by themselves. Each issue is Draft, Published or Sent, and its menu can Send now or Post to my website now.", ["how do I write a newsletter", "where is the newsletter", "monthly newsletter", "where are newsletter settings", "how do I schedule my newsletter"], {
    synonyms: ["newsletter", "newsletter studio", "newsletter schedule"],
    steps: ["Open CRM & Marketing > Outreach > Newsletter Studio and press + New issue (or + Website post to start from a post on your website).", "Pick how to start: Start fresh, From a past issue, From a website post or From a saved template.", "Write the issue; Send me a test mails it to you. Save draft keeps it a draft, Publish puts it in the schedule's queue.", "Newsletter settings: Where it goes, the Email list, the website Category and Tag, reminders. Schedule: None (send manually), Weekly, Every other week, Monthly or Custom, and the times.", "An issue's menu: Open, Send me a test, Send now, Post to my website now, Back to draft, Delete."],
  }),
  spark_deliverability: T("Whether your email lands in inboxes: bounces, complaints and the people who must never be emailed again. It opens from Senders.", ["why are my emails going to spam", "bounce rate", "who unsubscribed", "suppression list"], { via: "Deliverability", synonyms: ["spam", "bounces", "unsubscribes"] }),
  spark_forms: T("Your website forms. A filled-in form drops the person into your Lead Inbox, tagged and dated; each form sends to your SPARK inbox unless you turn its switch off.", ["where are my website forms", "how do I make a contact form", "why aren't form leads showing up", "form submissions"], { synonyms: ["contact form", "web form", "sign up form"] }),
  spark_form_builder: T("Where a form's fields are set up. It opens from Forms.", ["edit a form's fields", "add a field to my form"], { via: "a form" }),
  spark_landing_pages: T("Simple pages for one offer with one form, so every visitor has one thing to do.", ["make a landing page", "page for an offer", "promo page"], { synonyms: ["landing page", "promo page"] }),
  spark_qr_codes: T("QR codes for your truck, flyers and cards, with every scan counted so you can tell whether the print paid off.", ["make a qr code", "track flyer scans", "qr code for my business card"], { synonyms: ["qr code"] }),
  spark_tasks: T("Follow-ups with a person and a due date, so 'someone should call them back' becomes someone's job.", ["where are my tasks", "follow up reminders", "to do list"], { synonyms: ["to do", "reminders", "follow-ups"] }),
  spark_journey_builder: T("Your workflows: steps that run for each person on their own, like an email on Tuesday, a wait, a check whether they opened it, then a call on your Call list. Start from a template or a blank workflow, then Switch on.", ["how does my journey work", "where are my journeys", "how do I build an automation", "how do I make a workflow", "how do I set up a drip campaign", "how do I automate follow-ups"], {
    name: "Journeys (workflows)",
    synonyms: ["journey builder", "workflow builder", "automations", "drip", "sequence", "nurture", "follow-up sequence"],
    steps: ["Open CRM & Marketing > Journeys > Journeys and press New workflow, or Start from a template.", "Click the Trigger card and pick what starts it: a schedule, something that happens, or people you add.", "Add steps from the left: Send a campaign, Wait, a Condition (If yes / If no, for example on The last email sent), Create a call task, Add a tag.", "Every path ends at the one End card. Press Check to see anything missing.", "Press Switch on. History shows each person step by step; Pause stops it."],
  }),
  spark_approvals: T("What waits for your OK before it goes out: a workflow's day of emails when you chose Ask me first, and campaigns or posts that need a second look.", ["what's waiting for my approval", "where do I approve emails", "approve a send", "what needs my ok"], { synonyms: ["needs you", "approval queue", "review before sending"] }),
  spark_templates: T("Saved email and text layouts, so the next one starts mostly done. It opens from Campaigns.", ["where are my email templates", "save an email as a template", "reuse an email"], { via: "Templates", synonyms: ["email template", "text template"] }),
  // 12 Nov 2026 (Brandon): Webhooks moved to Automations (ARGUS) > Connections > Webhooks, one page
  // beside Webhook connections; SPARK's plan still gates it.
  spark_webhooks: T("One page for your web addresses: the webhook connections your workflows use, SPARK events, which tell another system when something happens in SPARK, like a new contact or a booked call (Event subscriptions holds them; Deliveries is the log of every message sent, with Retry), and Inbound webhooks, where other systems send leads in.", ["send my leads to another app", "connect to zapier", "notify another system", "webhook", "where are my spark webhooks", "where did webhooks go", "receive leads from another system", "inbound webhook", "stripe or typeform sends me a lead"], {
    synonyms: ["integration", "zapier", "connect another app", "event subscriptions", "outbound webhook"],
    steps: ["Open Automations > Connections > Webhooks.", "Under SPARK events, Event subscriptions: press New webhook, name it, give the web address and pick what to tell it about. Copy the signing secret then; it shows once.", "Each one has Use in a flow, Send test, Edit, Turn off and What we sent it.", "Deliveries: every message sent for 1, 7 or 30 days, filtered by status or event; open a row for what was sent and what came back, and press Retry on one that failed.", "Inbound webhooks: press New receiver, name it and pick what it does with what arrives (make or update a contact, start an automation, or only log it). Copy the web address and the signing secret then; the secret shows once."],
  }),
  spark_webhook_deliveries: T("The log of every message your webhooks sent, with Retry. It is the Deliveries tab of Automations > Connections > Webhooks.", ["did my webhook fire", "webhook log", "webhook deliveries"], { via: "Deliveries" }),
  spark_audience_sync: T("Sends a group of your contacts to your Google or Facebook ads, so you advertise to the right people.", ["advertise to my customer list", "google ads audience", "facebook custom audience"], { synonyms: ["ads audience", "custom audience"] }),
  spark_lead_inbox: T("Every new lead in one queue before it becomes a contact: website forms, chats, texts, calls and the businesses a lead search found, each scored hot, warm or cold with the reason. Move to contacts, Add to call list, or set the lifecycle status from a row.", ["where are my leads", "how many leads do I have", "where do new inquiries go", "where are my website leads", "lead inbox"], {
    synonyms: ["leads", "new leads", "inquiries", "prospects", "lead list"],
    steps: ["Open CRM & Marketing > Leads > Lead Inbox.", "Each row is one lead with its score (hot, warm or cold) and why.", "Open a row for the lead's window: notes, tags, chat and Add to call list.", "Tick rows to Move to contacts, Modify lifecycle or Add to call list for all of them.", "New B2B Lead Run finds new businesses; Saved Searches runs one you saved."],
  }),
  spark_call_list: T("The people to call, hottest first: calls your workflows asked for and people you added by hand. Each row has the phone number, why now, and five buttons for how the call went: Called, Left a message, Call later, Not interested, Booked.", ["where is my call list", "who should I call today", "who do I need to call", "my calls for today", "how does the call list work", "where are my call tasks"], {
    synonyms: ["calls to make", "phone list", "who to call", "call sheet", "call tasks"],
    steps: ["Open CRM & Marketing > Outreach > Call list. The hottest person is on top.", "Click the phone number to call; the row shows why now (they opened or clicked) and the latest note.", "Press how it went: Called, Left a message, Call later (tries again in two days), Not interested, or Booked (moves their lifecycle status forward).", "The button tags the person, so the workflow that asked for the call knows what happened.", "Filter by workflow, saved search, score, lifecycle status, due day, priority or tag; Sort by Score, Due date or Last engagement."],
  }),
  spark_conversations: T("Every text, call, voicemail and website chat in one place, including the ones that haven't become a lead yet.", ["where are my text messages", "website chat messages", "where do I see chats", "missed calls", "voicemails"], { synonyms: ["messages", "chats", "texts", "inbox"] }),
  spark_lead_sources: T("Where your leads come from: connect your website chat, Google lead forms and other sources so their leads land in your Lead Inbox.", ["connect google ads leads", "where do my leads come from", "add a lead source", "website chat settings"], { synonyms: ["lead source", "chat bubble", "google lead forms"] }),
  spark_pipelines: T("Your deal board: each deal moves across the steps of your sales process.", ["sales pipeline", "where is my deal board", "track my sales"], { synonyms: ["pipeline", "sales board", "kanban"] }),
  spark_deals: T("Each sale you are working on, with its value, close date, chance of winning and owner, and the forecast. A deal's card shows its proposal (sent, opened, viewed again, gone quiet) and \"Quiet N days\" when nothing has happened on it; Booking link sends one of your booking pages and moves the deal when they book.", ["where are my deals", "sales forecast", "add a deal", "track an opportunity", "did they open my proposal", "has my quote been viewed", "which deals have gone quiet", "send a booking link to a prospect"], {
    synonyms: ["opportunities", "sales", "proposal tracking", "quiet deals", "booking link"],
    steps: ["Open CRM & Marketing > Sales > Deals.", "Each card shows its proposal: Sent, Opened, Viewed again or Gone quiet, with the dates.", "\"Quiet N days\" means nothing has happened on the deal in that long; its owner is told once.", "Press Booking link on a card to send one of your booking pages; choose the pipeline step it moves to when sent and when they book.", "List shows the same as a table; Sales settings sets the days for gone quiet."],
  }),
  spark_sales_property_measure: T("Property Maps (SPARK Pro): measure a property from above, the parking lot, drives, sidewalks, lawn, roof and fence lines, and price each shape for a proposal. The page lists every saved map with its customer or deal, what was measured and the proposal it is in; Map a property makes a new one. With OLIVER each shape prices from your Products & Services; without OLIVER you get the specs (each shape's size and the labeled picture). In a proposal, drag Property Maps from the Elements list to where the map and its lines go.", ["measure a parking lot", "measure a property", "how big is the lot", "square feet of a roof", "satellite picture for a quote", "where are my measurements", "property maps", "price snow removal by square foot"], {
    synonyms: ["measure the property", "measurements", "property measurement", "lot size", "takeoff", "aerial measurement"],
    steps: ["Open CRM & Marketing > Sales > Property Maps.", "Click Map a property, type the address with its city and state and click Find the property, then pick it.", "Keep the shapes you price, or Draw an area or Draw a line for your own; Attach to a contact, deal or proposal if you want.", "Price each shape (with OLIVER, pick a product from Products & Services), then Save, Add to a proposal… or Start a proposal with these lines."],
  }),
  spark_nps: T("Customer surveys that ask how likely they are to recommend you, with your score and who your fans and critics are.", ["customer satisfaction survey", "nps score", "send a survey"], { synonyms: ["survey", "net promoter"] }),
  spark_nps_schedules: T("Sends your survey on a schedule: once, weekly, monthly or quarterly.", ["schedule a survey", "send surveys automatically"], { synonyms: ["survey schedule"] }),
  spark_reviews: T("Your reviews in one place, with replies we post on Google for you.", ["where are my reviews", "reply to a google review", "reputation", "bad review"], { synonyms: ["reviews", "reputation hub", "ratings"] }),
  spark_referrals: T("Your referral program: who sent you customers and their rewards.", ["referral program", "track referrals", "reward customers for referrals"], { synonyms: ["referral"] }),
  // No page since 23 Oct 2026 (Brandon: the AI is in the pieces): Write with AI in the
  // campaign composer, Email Studio and the social post composer, on this key.
  spark_ai_writer: T("Write with AI is in the campaign composer, beside the subject, the body and a text message, and in Email Studio beside the subject and each text block: it writes an email from a sentence, five subject lines from your email, or rewrites yours shorter, warmer or more persuasive, in your business's voice. A social post has it too.", ["write an email for me", "help me write a subject line", "improve my email copy", "ai writer", "where did ai writer go", "write a text message with ai", "write a social post with ai"], { name: "Write with AI", via: "New campaign > Write with AI", synonyms: ["ai writer", "write it for me", "copywriting", "rewrite with ai"] }),
  spark_intelligence: T("How each contact is scored, from their opens, clicks, replies and jobs. It opens from the SPARK Insights Overview.", ["how are contacts scored", "lead scoring"], { via: "Contact scoring" }),
  spark_activity_stream: T("Every open, click, bounce, reply and tag across your contacts, newest first. It opens from the SPARK Insights Overview.", ["who opened my email", "activity feed", "recent activity"], { via: "Activity stream" }),
  // IA Insights (1 Nov 2026, the approved BI pages): Insights is the last group of
  // the ARION, SPARK and OLIVER menus, a dropdown of Overview, Trends and
  // Intelligence; Reports, the searchable list, is a merged row.
  spark_ia_insights_health: T("SPARK Insights Overview: your Platform, Trend and Intelligence scores, each with one sentence on what moved it, the Platform score over 12 months, and a card per area.", ["marketing health", "how healthy is my marketing", "spark insights", "where are my marketing reports", "business pulse"], { name: "Insights Overview", synonyms: ["insights", "health", "marketing score", "overview"] }),
  spark_ia_insights_trends: T("SPARK Trends: what you are doing well and what to focus on, then each area (Contact Health, Lead Pipeline, Campaign Performance, Deliverability, Automation & Retention) with its sections, filters, charts and every report.", ["marketing trends", "are my leads going up", "what should I focus on"], { synonyms: ["trends"] }),
  spark_ia_insights_intelligence: T("SPARK Intelligence: the modeled view: who might stop buying, which campaigns are worth more time, where the pipeline is heading, each area with its reports.", ["best time to send email", "campaign roi", "who might leave"], { synonyms: ["intelligence", "forecast"] }),
  spark_ia_insights_reports: T("Every SPARK report in one list, searchable; each opens in its area under Trends or Intelligence.", ["marketing reports", "campaign report", "find a report"]),
  arion_ia_insights_health: T("ARION Insights Overview: your Platform, Trend and Intelligence scores, each with one sentence on what moved it, the Platform score over 12 months, and a card per area. Your SEO report opens from here too.", ["how is my website doing", "arion insights", "where are my seo reports", "search visibility score"], { name: "Insights Overview", synonyms: ["insights", "health", "website score", "overview"] }),
  arion_ia_insights_trends: T("ARION Trends: what you are doing well and what to focus on, then each area such as Search Visibility or Local Presence with its sections, filters, charts and every report.", ["keyword movement report", "is my traffic going up", "what should I fix on my website"], { synonyms: ["trends"] }),
  arion_ia_insights_intelligence: T("ARION Intelligence: where your search, leads and local presence are heading, modeled, each area with its reports.", ["where is my search heading", "visibility forecast"], { synonyms: ["intelligence", "forecast"] }),
  arion_ia_insights_reports: T("Every ARION report in one list, searchable; each opens in its area under Trends or Intelligence. Your SEO report opens from here too.", ["website reports", "find a report", "seo report"]),
  oliver_ia_insights_health: T("OLIVER Insights Overview: your Platform, Trend and Intelligence scores, each with one sentence on what moved it, the Platform score over 12 months, and a card per area.", ["how is my business doing", "oliver insights", "operations score"], { name: "Insights Overview", synonyms: ["insights", "health", "overview"] }),
  oliver_ia_insights_trends: T("OLIVER Trends: what you are doing well and what to focus on, then each area such as Revenue & Cash or Jobs & Operations with its sections, filters, charts and every report.", ["revenue trend", "who owes me money report"], { synonyms: ["trends"] }),
  oliver_ia_insights_intelligence: T("OLIVER Intelligence: cash pressure, demand, churn and crew use, modeled, each area with its reports.", ["cash flow forecast", "demand forecast"], { synonyms: ["intelligence", "forecast"] }),
  oliver_ia_insights_reports: T("Every OLIVER report in one list, searchable; each opens in its area under Trends or Intelligence.", ["operations reports", "find a report"]),
  stella_ia_insights_trends: T("STELLA Insights Overview: your books on one screen. Income, expenses, net profit and cash with their last 12 months, Doing well and Focus from your statements, six charts, the month and Cash or Accrual basis, and Open an area for its reports as full tables with Export and Print.", ["stella insights", "financial reports by area", "how are my books doing"], { name: "Insights Overview", synonyms: ["insights", "overview", "books dashboard"] }),
  spark_anomaly_alerts: T("Warnings when something looks wrong: bounces jumping, sign-ups dropping, a webhook failing.", ["alert me when bounces spike", "marketing alerts"], { synonyms: ["alerts", "warnings"] }),
  spark_customer_lifecycle: T("Where you choose the lifecycle statuses people move through (Basic: Lead, Prospect, Customer, Past customer, Re-engaged customer; Moderate and Advanced add more) and switch on or off the rules that move people by themselves.", ["where do I change my lifecycle", "how do I change a customer's lifecycle status", "lead to customer", "customer status settings", "how does the lifecycle work"], {
    synonyms: ["lifecycle status", "lifecycle settings", "customer status", "lead status", "funnel"],
    steps: ["Open Settings (the gear) > SPARK > Customer lifecycle.", "Pick Basic, Moderate or Advanced.", "Under each lifecycle status, see the rule that moves people there by itself, and switch any rule off.", "Press Save. It applies from now on; nobody already placed is moved.", "To change one person, open them and use Modify lifecycle (on the Lead Inbox, tick rows and press Modify lifecycle)."],
  }),
  spark_senders: T("The addresses your email comes from, like hello@ your business. Add sender walks you through proving the address is yours; set a reply-to a person reads. Cold emails to new leads go out from their own domain and mailboxes, on the Sending domain for Cold Emails card here.", ["change the from address", "send email from my domain", "set up my sender", "reply-to address", "why can't I send email", "where do I set up cold email"], { synonyms: ["from address", "sender domain", "email domain", "cold email domain"] }),
  spark_signatures: T("The block at the bottom of your emails: name, phone, links. Set it once and pick it in the composer.", ["email signature", "change my signature"], { synonyms: ["signature"] }),
  spark_custom_fields: T("Extra fields you track on contacts, deals and companies, like a renewal date or a gate code. Usable in segments and as merge words in emails.", ["add a custom field", "track extra information on a contact", "new field"], { synonyms: ["custom field", "extra field"] }),

  // ── ARGUS: Automations (was Agents & Automations; the agents are Settings > IDA since 11 Nov 2026) ──
  // 21 Oct 2026: the menu page is ARGUS AI; "Ask ARGUS" is the chat bubble (lib/askArgusBubble.ts answers questions about itself).
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): the page is AI Projects and Chat (New chat | Chats | Projects); its assistant is ARGUS AI.
  // 11 Nov 2026 (approved Ask IDA mockup): the page is Ask IDA's full chat page, its own entry at the top of the left rail (EXTRA_PAGES below).
  argus_chat: T("Ask IDA, the full chat page: Search chats, Needs you (everything waiting for your OK), your projects and chats on the left, the conversation in the middle, and How IDA did this on the right (where IDA sent the work, in each product's color, what it looked at, what the chat used and the rules it followed). Ask about your own numbers, posts, customers and reports, or the web, or ask IDA to do the work. IDA Basic answers for free; IDA Advanced does the work and uses your AI usage. Projects are folders you make for chats that belong together.", ["where is ask ida", "where is argus ai", "write a post with ai", "research a question with sources", "ask a question about my business", "have an agent write a post", "archive a project", "where is ai projects and chat", "what is waiting for my ok", "search my chats"], { name: "Ask IDA", synonyms: ["ask ida", "ida", "argus ai", "ai assistant", "research", "ai chat", "assistant", "ai projects", "ai projects and chat", "full chat page", "open full chat", "needs you", "how ida did this"] }),
  // 11 Nov 2026 (approved Settings > IDA): the Agents Overview is Settings > IDA > Agents; the role rows moved there too.
  // 12 Nov 2026 (approved simple Settings > IDA menu): the job rows left the menu; each job is on its agent's card.
  argus_agents: T("Settings > IDA > Agents: a card for each product's agent (ARION, SPARK, OLIVER, STELLA, FORGE, ARGUS) with its jobs inside, each On, Off or Coming, and how many need you. Press a job, like Social Media on the ARION card, to open its page.", ["what are my agents doing", "which agents are on", "ai agents", "where are my agents"], { synonyms: ["agents overview", "ai employees", "agents"] }),
  argus_agent_arion: T("The website agent's roles, each with its own page: ARION - Social, ARION - Blog, ARION - Reviews and ARION - SEO. The banner card says How it works (Off, Ask me first or Automatic), How it learns your business (Add your process document or Answer a few questions) and When it writes (Schedule, Write now). The tabs are Needs you, Plan, History, Playbook, Learnings and Settings; drafts wait in Needs you.", ["write my blog posts automatically", "who writes my social posts", "reply to reviews automatically"], { synonyms: ["website agent", "blog agent", "social agent"] }),
  argus_agent_spark: T("The marketing agent's roles, each with its own page (SPARK - Bulk Marketing first): it drafts campaigns from a one-line brief and win-back emails for quiet customers. Drafts wait in Needs you.", ["write a campaign for me", "win back old customers", "marketing agent"], { synonyms: ["marketing agent", "bulk marketing"] }),
  argus_agent_oliver: T("The office agent's roles, each with its own page (OLIVER - Customer Outreach, OLIVER - Scheduling, OLIVER - Virtual Assistant): follow-ups on quotes and overdue invoices, review requests after a job, who takes each job, and replies to new inquiries.", ["follow up on unpaid invoices automatically", "chase quotes", "office assistant"], { synonyms: ["office agent", "customer outreach", "virtual assistant"] }),
  argus_agent_stella: T("Coming soon: the bookkeeping agent.", ["bookkeeping agent"]),
  argus_agent_argus: T("ARGUS - Research: answers from your own data and the web, with sources. It works inside Ask IDA.", ["research agent"]),
  argus_workflows: T("Every workflow your business runs, in one list: what starts it, whether it is on, how many people are in it. Needs you holds what waits for you; History shows every run.", ["where are all my workflows", "what automations are running", "list of my journeys", "what's switched on"], {
    synonyms: ["all workflows", "automations list", "process list"],
    steps: ["Open Automations > Workflows > Workflows.", "Each row is a workflow: what starts it, on or paused, and how many people are in it.", "Open one to see it in the builder; Needs you holds every held send and agent draft; History lists every run.", "New workflow or Start from a template adds one."],
  }),
  argus_automations: T("Every setting that makes something happen by itself, one per feature and grouped by product, with a link to where it is set.", ["what runs automatically", "automatic settings", "turn off an automation"], { synonyms: ["automatic", "auto rules"] }),
  argus_health: T("ARGUS Insights: the Business Pulse first, with one sentence on which product moved it, then ARGUS's cross-platform areas and every product's areas.", ["overall business score", "business health", "business pulse"], { synonyms: ["insights"] }),
  argus_trends: T("An ARGUS Trends area: the products rolled up, the customer journey, and how your automations and data are behaving.", ["workflow performance", "automation trends"], { via: "an area card on ARGUS Insights" }),
  argus_cross_platform: T("An ARGUS Intelligence area: reports that join your products, such as which marketing brought paying jobs.", ["which marketing brings in jobs", "cross product report", "marketing to revenue"], { via: "an Intelligence card on ARGUS Insights" }),
  argus_settings: T("Settings > IDA, five rows: What IDA may do (each agent's actions, Always, Ask first or Never, with limits), Agents, How IDA works for you, Usage and limits, and What IDA did. ARGUS settings beside it holds the workflows, automations, connections and Insights.", ["ida settings", "what ida may do", "agent settings", "argus settings", "what did ida do"], { synonyms: ["ida settings", "ida permissions"] }),

  // ── OLIVER: Invoicing & Administration ─────────────────────────────────
  oliver_dashboard: T("Today's jobs, money in and owed, open requests, and a short story of the day.", ["office dashboard", "what's happening today", "money owed to me"]),
  oliver_contacts: T("Your customers with their jobs, invoices and notes. The same people as your CRM contacts.", ["customer list", "find a customer's invoices"], { synonyms: ["customers"] }),
  oliver_service_requests: T("Booking requests from your website and customer portal. Confirm one and it becomes a job; the customer gets the confirmation.", ["booking requests", "where do website booking requests go", "confirm a booking"], { synonyms: ["requests", "booking requests"] }),
  oliver_booking: T("Your public booking page: what can be booked, when, how long, and how many at once.", ["set up online booking", "booking page", "let customers book online", "change my availability"], { synonyms: ["online booking", "availability", "scheduler"] }),
  oliver_job_board: T("Every job by status, from inquiry to paid, with who is on it. Create a job here or from a quote.", ["where are my jobs", "create a job", "job status"], { synonyms: ["jobs", "work orders"] }),
  oliver_schedule: T("Your calendar of jobs and booking-page reservations. Drag a job from Needs scheduling onto a day; open the job to set the time or assign a worker.", ["job calendar", "who is working when", "schedule"], { synonyms: ["calendar"] }),
  oliver_dispatch: T("Offer a job to a worker; they accept or decline in the crew app.", ["assign a job to a worker", "dispatch", "send a job to my crew"], { synonyms: ["assign"] }),
  oliver_reschedule_requests: T("Customers' requests to move a visit. Approve or decline and the customer is emailed.", ["reschedule requests", "customer wants to move appointment"]),
  oliver_jobs_archive: T("Finished jobs, paid and cancelled, by date.", ["old jobs", "past jobs", "job history"]),
  oliver_catalog: T("What you sell and the prices. Quotes and invoices pick their lines from here.", ["add a service", "change my prices", "price list", "products and services"], { synonyms: ["price list", "services", "products"] }),
  oliver_categories: T("Groups for your products and services.", ["service categories", "organize my services"]),
  oliver_coupons: T("Discount codes for quotes and invoices.", ["make a coupon", "discount code"], { synonyms: ["discount", "promo code"] }),
  oliver_quotes: T("Quotes and proposals: build one, send it, and the customer accepts online (or Mark accepted when they say yes by phone). An accepted quote has Convert to invoice. A proposal starts from a template on Start your document.", ["how do I send a quote", "make an estimate", "where are my proposals", "quote follow up"], { synonyms: ["estimates", "proposals", "bids"] }),
  oliver_invoices: T("Create and send invoices with a pay-online link, record payments, refund, and see what is overdue.", ["how do I send an invoice", "who owes me money", "overdue invoices", "mark an invoice paid", "invoice a customer"], { synonyms: ["bills to customers", "billing", "accounts receivable"] }),
  oliver_recurring: T("Recurring services billed on a schedule.", ["recurring billing", "service plan", "monthly billing"], { synonyms: ["recurring", "subscriptions", "service plans"] }),
  oliver_payments: T("Every payment and refund through your Stripe account; + Record payment adds a check, cash or wire payment.", ["payments received", "who paid", "payment history"]),
  oliver_workers: T("Your team and contractors, and what each may do.", ["add a worker", "add an employee", "my crew"], { synonyms: ["crew", "employees", "team", "staff"] }),
  oliver_pay_estimate: T("What each person earned this pay period from their job hours and rate: an estimate, with overtime, extras, who was paid and a CSV.", ["pay estimate", "how much do I owe my crew", "what do I pay my team", "hours times rate", "mini payroll"], { synonyms: ["payroll", "wages", "pay"] }),
  oliver_crew_performance: T("Jobs finished and assigned per team member.", ["crew performance", "who finishes the most jobs"]),
  // No menu row since 23 Oct 2026: the one Workflow Builder filtered to OLIVER, opened from the OLIVER Dashboard.
  oliver_automations: T("Your office workflows: what happens when a booking is confirmed, a job is finished or an invoice is paid. They are in the one Workflow Builder, filtered to OLIVER; the OLIVER Dashboard's Workflows for your office opens it.", ["office automations", "send a reminder automatically", "booking confirmed workflow", "where did oliver workflows go", "oliver workflows"], { via: "Workflows for your office", synonyms: ["office workflows", "oliver automations"] }),
  // A section of Plan & Pricing since 23 Oct 2026 (it had a menu row of its own).
  oliver_addons: T("Extras for OLIVER, ARION and SPARK: extra users, storage, Booking pages, the custom domain, mailboxes, Digital Marketing, the IDA Shop, Newsletter Studio and texts. They are in Plan & Pricing, under Add-ons, each with its price before anything is charged.", ["add ons", "buy more texts", "where are oliver add-ons", "buy an add-on", "add an extra user"], { via: "Add-ons", synonyms: ["add-ons", "extras"] }),
  oliver_portals_hub: T("Your customer portal and crew app: how the customer portal looks, its sign-up form and address.", ["customer portal", "crew app", "let customers pay online", "portal settings"], { synonyms: ["customer portal", "crew portal"] }),
  oliver_settings: T("Your office setup: business details, payment connection and the defaults for jobs and invoices.", ["business setup", "connect stripe", "get paid online"]),
  oliver_templates: T("How your invoices, quotes and proposals look.", ["change invoice design", "invoice template", "add my logo to invoices"], { synonyms: ["invoice look", "document design"] }),
  oliver_workflow_settings: T("Your reschedule policy and what happens after a booking: send the confirmation, make the invoice, assign a worker.", ["reschedule policy", "after booking settings", "auto invoice"]),
  oliver_service_categories: T("The kinds of work you do, and which workers cover each.", ["which workers do which jobs", "service types"]),
  oliver_team_access: T("Who in your team can do what in the office side, including the Accountant role for your bookkeeper.", ["give my accountant access", "team permissions", "user roles"], { synonyms: ["roles", "permissions", "accountant access"] }),
  oliver_locations: T("Your business locations, so jobs, team, invoices and reports can be split by location.", ["add a location", "second location"], { synonyms: ["branches", "locations"] }),

  // ── STELLA: Ledger & Reporting (was Ledger & Data Management) ───────────────────────────────────
  // The rail's old name (until 23 Oct 2026) still finds STELLA.
  stella_dashboard: T("Your books at a glance: what is left to set up, what needs you, and a way into each part.", ["bookkeeping dashboard", "my books", "finish setting up my books", "where is ledger and data management"], { synonyms: ["Ledger & Data Management", "Data Management", "Ledger & Reporting", "STELLA"] }),
  stella_ledger_overview: T("The month's money in, money out and net, your bank balances, and what needs review.", ["how much did I make this month", "money in and out", "cash flow"]),
  stella_ledger_inbox: T("Bank and card lines waiting to be sorted. Pick a category or mark a line Personal; Import a statement brings a bank file in.", ["categorize my transactions", "where are my bank transactions", "import a bank statement", "mark a charge personal"], { synonyms: ["bank lines", "uncategorized", "transactions to review"] }),
  stella_ledger_transactions: T("Everything booked, over any date range, with money in and money out totals.", ["all transactions", "find a transaction", "spending this year"]),
  stella_ledger_vendors: T("Who you pay and who pays you, with 1099 tracking.", ["vendors", "1099", "add a vendor"]),
  stella_ledger_coa: T("The categories your money is sorted into. Rename, add or hide any.", ["chart of accounts", "expense categories", "add a category"], { synonyms: ["categories"] }),
  stella_ledger_receipts: T("Snap or upload a receipt, then book it against the line.", ["upload a receipt", "where do receipts go", "scan a receipt"]),
  stella_ledger_mileage_materials: T("Business miles and job materials, so each job's margin is right.", ["track mileage", "log materials"]),
  stella_payroll_runs: T("Each payroll run from your payroll service (imported report, or Gusto once connected) posted as one entry, with the bank debits matched so wages count once.", ["payroll runs", "import payroll report", "gusto payroll", "adp payroll report", "payroll in my books", "payroll liabilities", "post and match"], { synonyms: ["payroll"] }),
  stella_pay_estimate: T("Your OLIVER team's pay estimate, read only, and whether what you recorded as paid adds up with the bank lines.", ["does payroll add up", "payroll debit does not match", "wages check"]),
  stella_ledger_accounting: T("Move from QuickBooks (bring your QuickBooks Online books over in one pass and check the totals), opening balances, journal entries, bank reconciliation, a record of who changed what, your Document Library and your Compliance Reminders.", ["journal entry", "reconcile my bank", "manual entry", "move from quickbooks", "switch from quickbooks", "opening balances"]),
  // A Transactions tab since 23 Oct 2026 (was a menu row of its own).
  stella_db_tags: T("Labels for money records: a transaction, a vendor, an account, a document. Group and report on what your categories don't capture, like a property, a crew or a grant. Make tags on Transactions > Tags; add one to a transaction from the transaction itself.", ["where are tags", "tag a transaction", "label transactions by property", "group expenses by job site", "where did tags go"], { via: "Tags tab", synonyms: ["tags", "labels"] }),
  // Accounting tabs since 22 Oct 2026 (moved from the retired Database Manager).
  stella_ledger_documents: T("Receipts, contracts, W-9s and insurance papers kept with your books; an expiry date shows when a renewal is near. Comes with STELLA Pro and up.", ["where do I keep my documents", "upload a contract", "store a W-9", "document library"], { via: "Document Library", synonyms: ["documents", "files", "paperwork"] }),
  stella_ledger_compliance: T("The dates you can't miss: filings, renewals and licenses, with the days left on each. It keeps the list; it does not email you.", ["compliance reminders", "license renewal", "when is my annual report due", "remind me to renew"], { via: "Compliance Reminders", synonyms: ["renewals", "filing deadlines"] }),
  stella_report_builder: T("Build a report from your own books: pick the data, click the fields, and it totals the numbers. Data you can report on lists every set of data and its fields; Export to Excel or CSV takes the rows out.", ["build a report", "custom report", "export my data", "get my raw data", "download my data to excel"], {
    synonyms: ["report builder", "data export", "raw data", "excel export", "csv export"],
    // 16 Nov 2026: in FORGE, IDA Visual Analytics & Custom Reports (lib/customReportsHome.ts).
    steps: ["Open Custom Software > IDA Visual Analytics & Custom Reports > Report Builder.", "Press Data you can report on to see every set of data and its fields, and pick one.", "Click fields: numbers are totaled, everything else groups the rows.", "Press Export to Excel or Export to CSV to take the rows out, or Save report to keep it."],
  }),
  stella_report_exports: T("Export any saved report to CSV, Excel or PDF, and see everything that has run.", ["export a report", "download a report", "excel export"]),
  stella_bills: T("What you owe your suppliers: record a bill, pay it, see what is overdue.", ["bills to pay", "what do I owe", "add a bill"], { synonyms: ["accounts payable", "bills to pay"] }),
  stella_assets: T("Vehicles, machines and tools you own, and how much of their cost belongs to each month.", ["add a truck", "depreciation", "equipment"]),
  stella_budgets: T("What you planned to earn and spend, beside what actually happened.", ["set a budget", "budget vs actual"]),
  stella_ue_margins: T("Profit per job, per customer, per worker and per service.", ["which jobs make money", "profit per customer", "margins"]),
  stella_ledger_reports: T("Your financial statements: profit and loss, balance sheet, cash flow, aging and sales tax.", ["profit and loss", "p&l", "balance sheet", "tax report"], { synonyms: ["financial reports", "statements"] }),
  stella_settings_bank: T("Connect the bank and card accounts your business runs on, and choose which are in your books.", ["connect my bank", "link a credit card", "bank feed"], { synonyms: ["bank connection"] }),
  stella_settings_period_close: T("Close a month once its lines are in; a closed month refuses changes.", ["close the month", "month end", "lock last month"]),
  stella_settings_sales_tax: T("The sales-tax rate you charge and which services are taxable.", ["sales tax rate", "set up sales tax"]),

  // ── ARION: Digital Presence ────────────────────────────────────────────
  arion_dashboard: T("Your website, hosting, search and Google profile at a glance.", ["website dashboard", "how is my website doing"]),
  arion_website_overview: T("Your website's health, its inquiries and its forms in one place.", ["website inquiries", "is my website up", "website forms"]),
  arion_website_pages: T("Every page on your website. + New page sets up a new page and opens it in Website Studio; Edit opens a page there. Publish now puts them live.", ["edit my website", "change a page on my website", "add a page", "update my homepage"], { synonyms: ["edit website", "web pages", "site builder"] }),
  arion_website_posts: T("Your blog posts. + New post sets one up, then a post template, then Website Studio builds its body (Add New Post on a WordPress website); an approved agent post lands here.", ["write a blog post", "where are my blog posts", "publish a post"], { synonyms: ["blog", "articles"] }),
  arion_website_menus: T("The links people click to get around your website. Add a page, reorder, choose where it shows.", ["change my website menu", "add a page to the menu", "navigation"]),
  arion_website_design: T("Your site's name and tagline, then tabs for Colors, Text, and Headers & footers: every header and footer, where each shows, + New to make one, and the chat bubble.", ["change website colors", "website fonts", "header and footer", "make a new header", "a different footer on one page", "turn on the chat bubble", "change my site name"], { name: "Brand & Layout", synonyms: ["website settings", "site identity", "chat bubble", "book now button"] }),
  arion_website_content: T("Every page and post with when it last changed. It left the Website menu (it becomes an Insights report); its address still opens.", ["list of my pages", "content inventory"]),
  arion_website_content_seo_overview: T("Each page's keyword, title and description for search engines. It left the Website menu (it becomes an Insights report; the score shows in the lists); its address still opens.", ["page titles for google", "meta description", "seo for each page"]),
  arion_website_staging: T("A copy of your website with its own address, to try changes and share a preview with your client before they go live.", ["test changes before going live", "staging site", "share a preview of my website with my client"]),
  arion_website_settings: T("Website Settings is part of Brand & Layout now: your site's name, tagline and address on top, and the chat bubble and Book now button under Header & footer.", ["website settings", "where are my website settings"], { via: "Header & footer tab" }),
  arion_hosting_overview: T("Your hosting: whether the site is up and how hard the server is working.", ["is my site down", "hosting"]),
  arion_hosting_domain_dns: T("Your domain name, its records and the security certificate.", ["my domain", "dns records", "ssl certificate"]),
  arion_hosting_backups: T("Your website's backups and restore points.", ["restore my website", "backups"]),
  // 16 Nov 2026: Hosting > Mailboxes (item 7.7, MOCKUP_BUSINESS_MAILBOXES_2026-11-10).
  arion_mailboxes: T("Business email on your own domain (info@, sales@): Add mailbox makes one and shows its password once, New password sets another, and the email records your domain needs are listed below.", ["make an email address", "business email", "set up info@ my domain", "email on my own domain", "reset my email password", "add a mailbox", "how many mailboxes do i get"], {
    synonyms: ["business email", "email account", "mailbox", "email address on my domain"],
    steps: ["Open Digital Presence > Hosting > Mailboxes.", "Press Add mailbox, type the name before the @ (for example info) and, if you like, the name people see.", "Press Make mailbox and write the password down: it is shown once.", "Mail goes somewhere else today? Press Switch my mail here under Email records when you are ready to move it."],
  }),
  arion_website_security_overview: T("Your website's security scans and sign-in protection, under Hosting. On a WordPress site, Vulnerabilities and Plugins are tabs here.", ["is my website secure", "security scan", "website security"], { name: "Security" }),
  arion_website_security_vulnerabilities: T("Known weak spots in your website's plugins and theme, and whether they are fixed. A tab on Hosting > Security.", ["website vulnerabilities"], { via: "Vulnerabilities tab" }),
  arion_website_performance_cache: T("How fast your pages load, from Google's speed data, with the cache controls.", ["website speed", "page speed", "core web vitals", "site speed"], { name: "Site speed" }),
  arion_website_performance_images: T("The pictures on your website, and making them lighter.", ["optimize images", "image size", "website pictures"], { name: "Media", synonyms: ["images", "pictures"] }),
  arion_website_updates: T("Updates waiting for your website's plugins and theme. A tab on Hosting > Security.", ["update plugins", "plugin updates"], { via: "Plugins tab" }),
  arion_analytics_overview: T("Your website visitors: how many, where from, and the top pages.", ["how many people visit my website", "website traffic", "google analytics"], { synonyms: ["analytics", "visitors"] }),
  arion_analytics_traffic: T("Where your visitors come from.", ["traffic sources", "where do my visitors come from"]),
  arion_analytics_audience: T("Who your visitors are: new or returning, and when they visit.", ["website audience"]),
  arion_analytics_content: T("Your most-read pages.", ["top pages", "most visited pages"]),
  arion_analytics_conversions: T("Form fills and other actions visitors took.", ["website conversions", "form submissions from website"]),
  arion_seo_overview: T("Your search visibility, tracked keywords and trends.", ["seo overview", "how do I show up on google"], { synonyms: ["seo", "search ranking"] }),
  arion_seo_keywords: T("Research keywords and add the ones you want to track. Both open as pop-ups on Keywords & Rankings.", ["add a keyword", "keyword research", "what should I rank for"], { via: "Research keywords or Add keyword" }),
  arion_seo_rankings: T("Where you show up for each keyword, week by week. Research keywords, Add keyword and Competitors open as pop-ups; Competitor moves is a tab.", ["my google rankings", "where do I rank", "keywords"], { name: "Keywords & Rankings" }),
  arion_seo_site_audit: T("A check of your whole website for broken links and search problems.", ["site audit", "broken links", "seo problems"]),
  arion_seo_competitors: T("How you compare to competitors in search. A pop-up on Keywords & Rankings.", ["competitors", "who outranks me"], { via: "Competitors" }),
  arion_seo_redirects: T("Send an old address on your website to a new one, and see the pages people could not find.", ["redirect a page", "301 redirect", "broken links", "404", "page not found", "old address"], { name: "Redirects & 404s" }),
  arion_seo_ai_search: T("Whether AI answers mention your business, Bing Copilot included. The prompts we ask are in a pop-up.", ["do ai search engines mention me", "ai search", "copilot"], { name: "AI Search" }),
  arion_seo_ai_prompts: T("The questions we check in AI search for your business. A pop-up on AI Search.", ["ai prompts"], { via: "Prompts we ask" }),
  arion_seo_market_monitor: T("Market Monitor is split: competitor page changes and big ranking moves are the Competitor moves tab on Keywords & Rankings; new and lost links are Links & Mentions.", ["market monitor", "competitor moves"], { via: "Competitor moves tab" }),
  arion_seo_reports: T("Your search report for the last 30 days, with a schedule and past reports. It opens from " + BRAND.platformShortName + " Insights > Reports.", ["seo report", "monthly seo report"], { via: "Open the SEO report" }),
  arion_search_performance: T("Clicks and appearances on Google and Bing search, together or one at a time.", ["search console", "google clicks", "bing clicks"]),
  arion_search_indexing: T("Whether Google has your pages, and why not. A tab on SEO > Site Audit.", ["is my page on google", "indexing"], { via: "Indexing tab" }),
  arion_search_bing_copilot: T("How your business shows up in Bing and its AI answers. A tab on SEO > AI Search.", ["bing", "copilot"], { via: "Bing Copilot tab" }),
  arion_business_overview: T("Your Google Business Profile: listing status, hours and categories. Google posts now live in Social Hub.", ["google business profile", "google listing", "change my hours on google"], { synonyms: ["google profile", "gbp", "google maps listing"] }),
  arion_business_locations: T("Your Google profile locations and which is primary.", ["google locations"]),
  arion_business_reviews: T("Reviews from Google, Bing and Apple; reply drafts wait for you.", ["reply to google reviews", "my google reviews"]),
  arion_business_insights: T("How people find your Google profile: searches, views, directions and calls.", ["google profile views", "how many calls from google"]),
  arion_business_posts: T("Posts on your Google profile now live in Social Hub, under Google Business posts.", ["post on google", "google business post"], { via: "Google Business posts" }),
  arion_business_services: T("The services listed on your Google profile.", ["google services list"]),
  arion_business_bing_overview: T("Your Bing Places listing. A tab on Business Profile > Listings.", ["bing places"], { via: "Bing tab" }),
  arion_business_apple_overview: T("Your Apple Maps listing. A tab on Business Profile > Listings.", ["apple maps"], { via: "Apple tab" }),
  my_brand_image_studio: T("Makes on-brand images from a sentence, in your colors. It left the Creative Studio menu; its address still opens.", ["make an image", "create a picture for a post", "ai image"], { synonyms: ["image generator", "pictures"] }),
  my_brand_templates: T("Canvas Studio: social posts, flyers and graphics on a free canvas, already in your brand. + New Canvas starts a new design, blank at the size you pick or from a template; Templates shows every template with a picture of it; Your designs lists what you made.", ["design a social post", "make a flyer", "design studio", "canvas studio", "add a table to a flyer", "draw on a design", "make a sticker", "resize a design to another size", "present a design full screen", "make a reel", "save a design as a video", "make an mp4", "make a gif", "animate a design", "make an infographic video"], { name: "Canvas Studio", synonyms: ["design hub", "design studio", "smart resize", "mockup", "stickers", "animation", "reel", "video", "mp4", "gif"] }),
  my_brand_assets: T("Media Studio: + New Media makes a logo, icon or banner (blank, or from a template made from your business name), Make or edit your logo opens yours, and every logo, photo and design is kept in one library.", ["where are my images", "upload a logo", "media library", "make a logo", "design an icon"], { name: "Media Studio", synonyms: ["photos", "images", "files", "logo maker", "asset library"] }),
  my_brand_calendar: T("The calendar of your social posts, then every post with its numbers, and your Google Business posts.", ["schedule a social post", "social media calendar", "post to facebook", "my social posts", "how did my posts do"], { name: "Social Hub", synonyms: ["social calendar", "social scheduler", "social content", "social studio", "post builder"] }),
  my_brand_social_content: T("Every published and scheduled social post with its numbers, below the Social Hub calendar.", ["my social posts", "how did my posts do"], { via: "Every post" }),
  arion_website_shop: T("Sell products and take donations on your website, paid through OLIVER Payments: Products, Orders and Storefront design. A business without OLIVER sees coming soon and can press Notify me.", ["sell on my website", "online store", "ida shop", "take donations"], { synonyms: ["ida shop", "store", "ecommerce", "donations"] }),
  arion_seo_links_mentions: T("Two tabs: Links, the websites that link to yours (Growth and up), and Mentions (Authority), pages that name you without a link, with the wrong link or phone, lists of your competitors without you, and AI sources that skip you, each with an email asking for the link.", ["who links to my website", "backlinks", "lost links", "who mentions my business", "ask for a link"], { synonyms: ["backlinks", "referring domains", "mentions", "unlinked mentions"] }),
  arion_business_listings: T("Your Google, Bing Places and Apple Maps listings in one place: All, Google, Bing and Apple.", ["my listings", "bing places", "apple maps listing", "is my business on apple maps"], { synonyms: ["directory listings", "maps listings"] }),
  arion_brand: T("Your brand: logo, colors, text styles and voice. The old My Brand address opens Brand kit, now under Settings > ARION.", ["my brand", "brand settings", "where is my brand"], { via: "Logo, colors & text tab" }),
  my_brand_voice: T("Your logo, colors, text styles and voice in one place; every builder reads it. The Voice & brand checks tab checks your words against how you said you sound.", ["change my logo", "brand colors", "brand kit", "brand voice"], { name: "Brand kit", synonyms: ["brand guide", "brand identity", "style guide"] }),
  // No menu section since 23 Oct 2026: the one Workflow Builder filtered to ARION, opened from the ARION Dashboard.
  arion_flows: T("Website workflows: steps that run when something happens on your website, like a form or a new review. They are in the one Workflow Builder, filtered to ARION; the ARION Dashboard's Workflows for your website opens it.", ["website automations", "when someone fills a form", "where did website workflows go", "arion workflows"], { via: "Workflows for your website", synonyms: ["website workflows", "arion automations"] }),
  arion_service_area: T("Where you work: cities, regions and zip codes.", ["service area", "where do I work", "zip codes"]),
  arion_plugin_provisioning: T("Connects your WordPress website to the platform.", ["connect my wordpress site", "install the plugin"]),
  arion_publishing: T("How your website goes live: static files or WordPress, the tracking codes on every page, and Comments (Allow comments, off unless you turn it on).", ["publish my website", "static or wordpress", "google analytics code", "facebook pixel", "tracking code", "add a script", "turn off comments", "allow comments", "comments on my website", "comment spam"], { synonyms: ["comments", "blog comments", "comment settings"] }),
  flow_custom_steps: T("Web addresses in or out, made once and used in any workflow: another system starts a workflow, or a workflow calls another system.", ["webhook connection", "connect another system to a workflow"]),
  forge_integrations: T("ARGUS > Connections > Integrations: what connects to your business today (Connected Accounts and webhook connections); QuickBooks and more are coming.", ["integrations", "connect quickbooks", "connect another app"], { synonyms: ["connections"] }),
};

/** A page with no menu row of its own, and the page it opens from. */
export const MERGED_INTO: Record<string, string> = {
  // STELLA Accounting tabs (22 Oct 2026, from the retired Database Manager).
  stella_ledger_documents: "stella_ledger_accounting",
  // Tags, a Transactions tab (23 Oct 2026).
  stella_db_tags: "stella_ledger_transactions",
  // ARION's and OLIVER's workflows (23 Oct 2026): no menu row; each Dashboard opens
  // the one Workflow Builder filtered to that product.
  arion_flows: "arion_dashboard",
  // Write with AI (23 Oct 2026): in the campaign composer; Campaigns > New campaign.
  spark_ai_writer: "spark_campaigns",
  // OLIVER add-ons (23 Oct 2026): a section of Plan & Pricing.
  oliver_addons: "settings_addons",
  oliver_automations: "oliver_dashboard",
  stella_ledger_compliance: "stella_ledger_accounting",
  spark_contact_import: "spark_contacts",
  spark_contact_360: "spark_contacts",
  spark_health_score: "spark_contacts",
  spark_deliverability: "spark_senders",
  spark_form_builder: "spark_forms",
  spark_templates: "spark_campaigns",
  spark_webhook_deliveries: "spark_webhooks",
  spark_inbound_webhooks: "spark_webhooks",
  spark_intelligence: "spark_ia_insights_health",
  spark_activity_stream: "spark_ia_insights_health",
  // IA Insights (1 Nov 2026): Trends and Intelligence are menu rows again; Reports,
  // the searchable list, opens by its address; Alerts opens from SPARK's Overview.
  spark_anomaly_alerts: "spark_ia_insights_health",
  spark_ia_insights_reports: "spark_ia_insights_health",
  arion_ia_insights_reports: "arion_ia_insights_health",
  oliver_ia_insights_reports: "oliver_ia_insights_health",
  stella_ia_insights_intelligence: "stella_ia_insights_trends",
  stella_ledger_reports: "stella_ia_insights_trends",
  argus_trends: "argus_health",
  argus_cross_platform: "argus_health",
  // 12 Nov 2026 (approved simple Settings > IDA menu): each job's page opens from its card on Settings > IDA > Agents.
  argus_agent_arion: "argus_agents",
  argus_agent_spark: "argus_agents",
  argus_agent_oliver: "argus_agents",
  argus_agent_stella: "argus_agents",
  argus_agent_argus: "argus_agents",
  spark_ab_tests: "spark_campaigns",
  spark_saved_searches: "spark_lead_inbox",
  spark_lead_suppression: "spark_lead_inbox",
  spark_lead_territories: "spark_lead_inbox",
  spark_leads: "spark_lead_inbox",
  spark_email_templates: "spark_campaigns",
  spark_sms_campaigns: "spark_campaigns",
  spark_sms_templates: "spark_campaigns",
  spark_contact_scoring: "spark_ia_insights_health",
  oliver_proposals: "oliver_quotes",
  oliver_quote_options: "oliver_quotes",
  oliver_territories: "oliver_settings",
  oliver_sla_policies: "oliver_settings",
  oliver_portal_domains: "oliver_portals_hub",
  // ARION navigation, 22 Oct 2026 (src/arion/arionNavMap.ts MOVED_ARION_KEYS).
  arion_seo_keywords: "arion_seo_rankings",
  arion_seo_competitors: "arion_seo_rankings",
  arion_seo_market_monitor: "arion_seo_rankings",
  arion_seo_ai_prompts: "arion_seo_ai_search",
  arion_search_indexing: "arion_seo_site_audit",
  arion_search_bing_copilot: "arion_seo_ai_search",
  arion_website_security_vulnerabilities: "arion_website_security_overview",
  arion_website_updates: "arion_website_security_overview",
  arion_website_settings: "arion_website_design",
  arion_business_bing_overview: "arion_business_listings",
  arion_business_apple_overview: "arion_business_listings",
  arion_business_posts: "my_brand_calendar",
  my_brand_social_content: "my_brand_calendar",
  arion_seo_reports: "arion_ia_insights_reports",
  arion_brand: "my_brand_voice",
};

/** Business words for the non-page pages above (when PAGE_TERMS has none). */
Object.assign(PAGE_TERMS, {
  spark_ab_tests: T("The results of an A/B subject test: both subjects, their opens or clicks, and the winner. A test set to finish by itself picks the winner after its wait (clicks unless you chose opens) and sends it to everyone who was held back; the page says what happened. The test itself is switched on inside the campaign.", ["a/b test results", "which subject line won", "how do I a/b test", "did my a/b test pick a winner", "why is my a/b test waiting"], { via: "the campaign's A/B badge > Results" }),
  spark_saved_searches: T("Your saved lead searches: the cities, distance and kinds of business to find. Click one to run it again.", ["where are my saved searches", "run a saved search", "my lead searches", "rerun a lead search"], { via: "Saved Searches tab", synonyms: ["saved lead search"] }),
  spark_leadgen_new: T("Finds new businesses to contact: pick the kinds of business, the cities and how far out, see what it will do, then start. Leads come out of your monthly allowance, never charged automatically. Search profiles is its second tab. It comes with a SPARK Leads package.", ["how do I find new leads", "start a lead search", "find businesses to contact", "how many leads do I have left", "new lead run", "search profiles", "find leads"], {
    name: "Find leads",
    steps: ["Open CRM & Marketing > Leads > Find leads.", "On the New search tab, pick the kinds of business, the cities and the distance; the right side shows what the search will do.", "Choose how many leads; a run that asks for more than you have left is stopped before it starts.", "Start it. The run page shows its progress; the leads land in your Lead Inbox, scored hot, warm or cold.", "Save the search to run it again; the Search profiles tab keeps the searches you set up."],
  }),
  spark_sales_forecast: T("The full sales forecast, opened from Deals > Full report: open value, expected, won, win rate and average days to close, by close month, by lead source, by rep (SPARK Business) and why deals are won and lost with stalled deals (SPARK Business), for the dates, pipeline, rep, stage and lead source you pick.", ["sales forecast", "how much will I close this month", "forecast report", "forecast by lead source", "slice the forecast"], {
    via: "Deals > Full report", name: "Sales forecast",
    steps: ["Open CRM & Marketing > Sales > Deals.", "On the Forecast at the top, press Full report.", "Pick the dates, the pipeline, the rep, the stage and the lead source; every number follows what you pick.", "Back to Deals, top left, returns to the board."],
  }),
  spark_lead_suppression: T("Domains you never want as leads.", ["block a company from my leads", "suppressed domains"], { via: "Suppressed Domains tab" }),
  spark_lead_territories: T("The areas leads are assigned by.", ["lead territories"], { via: "Territories tab" }),
  spark_leads: T("The Lead Inbox's list of leads.", ["leads list"], { via: "Lead Inbox" }),
  spark_email_templates: T("Saved email layouts.", ["email templates"], { via: "Templates" }),
  spark_sms_campaigns: T("Text campaigns: one short message to people who agreed to texts.", ["send a text campaign", "mass text"], { via: "New campaign > Text" }),
  spark_sms_templates: T("Saved text messages.", ["text templates"], { via: "Templates" }),
  spark_contact_scoring: T("How each contact's score is worked out.", ["how is my score calculated"], { via: "Contact scoring" }),
  oliver_proposals: T("Proposals: a document with sections the customer accepts or declines by link.", ["make a proposal", "proposal builder"], { via: "New proposal" }),
  oliver_quote_options: T("Options on a quote the customer can choose between.", ["good better best quote", "quote options"], { via: "a quote > Options" }),
  oliver_territories: T("The zones you serve.", ["service zones", "territories"], { via: "Territories" }),
  oliver_sla_policies: T("How fast you promise to respond.", ["response time promise", "sla"], { via: "SLA policies" }),
  oliver_portal_domains: T("Your customer portal's web address.", ["customer portal address", "portal domain"], { via: "Domain" }),
});

/** Catalog pages that are not a page a person is sent to (a placeholder, an old address, a page only the platform's own team uses). */
export const NOT_PAGES: Record<string, string> = {
  forge_coming: "an empty row with nothing on it yet",
  stella_coming: "an empty row with nothing on it yet",
  stella_expenses_coming: "an empty row with nothing on it yet",
};

/**
 * Pages outside the product menus: the account menu (top right), the
 * Settings hub, and the pages a button opens. `routes` lists every address
 * the entry answers for (the coverage test reads it).
 */
export const EXTRA_PAGES: Array<{ id: string; name: string; path: string[]; route: string; routes?: string[]; answer: string; asks: string[]; steps?: string[]; synonyms?: string[]; product?: string; feature?: string; tourStep?: string; parent?: string; kind?: "page" | "setting" }> = [
  // 16 Nov 2026 (ARGUS payroll connections, approved): the Payroll page below Integrations (the card opens it).
  { id: "argus_payroll", tourStep: "argus.forge_integrations", name: "Payroll", parent: "forge_integrations", path: ["Automations", "Connections", "Integrations", "Payroll"], route: "/app/services/argus/payroll", routes: ["/app/services/argus/payroll"], answer: "Bring each payroll run into STELLA: import your payroll service's report (any STELLA plan), or connect Gusto once Gusto approves IDA (STELLA Standard and up). Read only: IDA never pays anyone. Here you also pick the accounts each run posts to and link people to your OLIVER workers.", asks: ["connect gusto", "connect my payroll", "payroll connection", "import payroll report", "link payroll people to workers", "which account does payroll post to"], synonyms: ["payroll integration", "gusto", "adp", "paychex"], product: "argus", feature: "stella_payroll_runs" },
  // 11 Nov 2026: Ask IDA's full chat page, the top of the left rail (no menu of its own).
  { id: "argus_chat", tourStep: "askida.page", name: "Ask IDA", path: ["Ask IDA"], route: "/app/services/argus_chat", routes: ["/app/services/argus_chat"], answer: "Ask IDA, the full chat page: Search chats, Needs you, your projects and chats on the left, the conversation in the middle, and How IDA did this on the right. IDA Basic answers for free; IDA Advanced does the work and uses your AI usage.", asks: ["where is ask ida", "open the full chat page", "where are my chats", "where are my projects", "where is ai projects and chat", "where is argus ai"], synonyms: ["ask ida", "ai projects and chat", "argus ai", "full chat page"], product: "argus", feature: "argus_chat" },
  // 11 Nov 2026: business groups, phase 1 (MOCKUP_BUSINESS_GROUP_2026-11-11). Reached from the business picker in the top bar.
  { id: "all_businesses", tourStep: "settings.settings_all_businesses", name: "All businesses", path: ["Business picker (top bar)", "All businesses"], route: "/app/businesses", answer: "Your business group side by side: a tile per business with this month's key numbers and Open, and the AI usage your businesses share, split by business.", asks: ["all businesses", "see all my businesses", "both businesses at a glance", "where is the business picker", "switch business"], synonyms: ["business group", "sister company", "business picker"] },
  // 11 Nov 2026: business groups, phase 2 (mockup tab 3): a list from another business of the group, in SPARK > Lists.
  { id: "group_spark_list", tourStep: "settings.settings_group_spark_list", name: "A list from your other business", path: ["CRM & Marketing", "CRM", "Lists", "From another business"], route: "/app/services/spark_lists", answer: "People your other business knows who are not contacts here yet, by one of its tags. Copy brings them in as new contacts in a new list, logged in both businesses; consent never copies, so everyone starts with marketing emails off, and people who unsubscribed are not copied.", asks: ["list from my other business", "copy contacts to my other business", "customers of my other business", "patients of my other practice", "share contacts between businesses"], synonyms: ["cross business list", "shared customers", "also a customer"] },
  { id: "add_business", tourStep: "settings.settings_add_business", name: "Add a business to your group", path: ["Business picker (top bar)", "Add a business to your group"], route: "/app/businesses/add", answer: "Adds a different company (its own LLC, its own books) under your sign-in, with its own products and plans, in your business group: one bill with the lower plan of each product half price, and one AI usage allowance.", asks: ["add a business", "add another company", "second business", "sister company", "new llc"], synonyms: ["another business", "second company"] },
  { id: "portal_overview", tourStep: "settings.portal_overview", name: "Home", path: ["Home"], route: "/app/overview", answer: "Your starting page: every product you have and what needs you today.", asks: ["where is the home page", "go back to the start", "main dashboard"] },
  { id: "settings_hub", tourStep: "settings.settings_hub", name: "All settings", kind: "setting", path: ["Account menu (top right)", "All settings"], route: "/app/settings", routes: ["/app/settings", "/app/settings/all", "/app/settings/edit"], answer: "Every business setting in one place: your business, brand, plan, AI and agent usage, team, connected accounts, sender domain, phone and texting.", asks: ["where are my settings", "all settings", "account settings", "business settings"] },
  { id: "settings_your_business", tourStep: "settings.settings_your_business", name: "Your business", kind: "setting", path: ["Account menu (top right)", "Business settings", "Your business"], route: "/app/settings/your-business", answer: "What a new hire would ask: what you do, what you sell, where you work, your hours, how you talk and your time zone. Every agent reads it.", asks: ["where do I describe my business", "set my business hours", "change my time zone", "tell the agents about my business", "business brief"], synonyms: ["brief", "business brief", "business hours", "time zone"] },
  { id: "settings_responder", tourStep: "settings.settings_responder", name: "The Responder", kind: "setting", path: ["Account menu (top right)", "All settings", "The Responder"], route: "/app/settings/responder", answer: "Your receptionist: who it answers, what it drafts, and what it may send on its own.", asks: ["auto reply to inquiries", "who answers my website messages", "responder settings"] },
  { id: "settings_business_profile", tourStep: "settings.settings_business_profile", name: "Business Profile", kind: "setting", path: ["Account menu (top right)", "Business settings", "Business Profile"], route: "/app/settings/business-profile", answer: "Your business name, address, phone, email and logo.", asks: ["change my business address", "update my phone number", "change my logo", "business name"] },
  { id: "settings_brand_identity", tourStep: "settings.settings_brand_identity", name: "Brand Identity", kind: "setting", path: ["Account menu (top right)", "Business settings", "Brand Identity"], route: "/app/settings/brand-identity", answer: "Your logo, colors, fonts, voice and tagline, used everywhere.", asks: ["change my brand colors", "set my fonts", "brand voice"] },
  { id: "settings_plan_pricing", tourStep: "settings.settings_plan_pricing", name: "Plan & Pricing", kind: "setting", path: ["Account menu (top right)", "Business settings", "Plan & Pricing"], route: "/app/settings/plan-pricing", answer: "Your products and plans, what each plan includes and limits, your add-ons, your invoices from us, and changing or adding a plan.", asks: ["what plan am I on", "upgrade my plan", "change my subscription", "see my bill from you", "cancel my plan", "what does my plan include", "how many users does my plan have", "how much storage do I have", "where did the client experience add-on go"], synonyms: ["subscription", "billing", "upgrade", "plan limits", "add-ons"], feature: "settings_plan_pricing" },
  // SPARK plan page (12 Nov 2026): Plan & Pricing > SPARK > Manage plan, the sign-up picker.
  { id: "settings_addons", tourStep: "settings.settings_addons", name: "Add-ons", kind: "setting", parent: "settings_plan_pricing", path: ["Account menu (top right)", "Business settings", "Plan & Pricing", "Add-ons"], route: "/app/settings/plan-pricing#addons", answer: "Extras for the products you have, one card each for OLIVER, ARION and SPARK: extra users, storage, Booking pages, the custom domain, mailboxes and senders, Digital Marketing, the IDA Shop, Newsletter Studio and texts. Add or Change shows what is charged today and each month before anything is charged; Remove shows what comes off your next bill.", asks: ["buy an add-on", "add an extra user", "more storage", "add booking pages", "buy a custom domain", "add a mailbox", "remove an add-on", "cancel an add-on", "digital marketing add-on", "how much is an extra user"], synonyms: ["add-ons", "extras", "add on"], feature: "settings_addons" },
  { id: "spark_usage", tourStep: "settings.spark_usage", name: "SPARK plan", kind: "setting", product: "spark", parent: "settings_plan_pricing", path: ["Account menu (top right)", "Business settings", "Plan & Pricing", "SPARK", "Manage plan"], route: "/app/services/spark_usage", answer: "Your SPARK plan: Free, or how much you send (the slider sets your emails, contacts and texts) plus Standard, Pro or Business features on top, and Lead Generation. Your new price shows as you pick; this month's usage is at the top, with anything past your plan under it.", asks: ["what did i use past my plan", "extra emails charge", "change my spark plan", "move to spark free", "upgrade spark", "what does spark free include", "add leads to spark", "more emails in spark"], synonyms: ["spark plan", "spark pricing", "volume slider"], feature: "spark_usage" },
  { id: "settings_usage_plan", tourStep: "settings.settings_usage_plan", name: "AI and agent usage", kind: "setting", path: ["Account menu (top right)", "Business settings", "AI and agent usage"], route: "/app/settings/usage-plan", routes: ["/app/settings/usage-plan"], answer: "How much of this month's AI and agent usage you have used, what each agent used, boosts and bigger usage plans, and switching agents on.", asks: ["how much ai have I used", "my usage meter", "am I out of usage", "add more usage", "switch an agent on"], synonyms: ["usage", "meter", "boost"] },
  { id: "settings_team_members", tourStep: "settings.settings_team_members", name: "Team Members", kind: "setting", path: ["Account menu (top right)", "Business settings", "Team Members"], route: "/app/settings/team-members", answer: "Invite people to your business; each gets their own sign-in.", asks: ["invite my team", "add a user", "give someone a login", "invite my accountant"], synonyms: ["users", "invite"] },
  { id: "settings_integrations", tourStep: "settings.settings_integrations", name: "Connected Accounts", kind: "setting", path: ["Account menu (top right)", "Business settings", "Connected Accounts"], route: "/app/settings/integrations", answer: "Connect Google, Bing, Stripe and your lead sources.", asks: ["connect google", "connect my google analytics", "connected accounts", "link stripe"], synonyms: ["integrations", "connections"] },
  { id: "settings_sender_domain", tourStep: "settings.settings_sender_domain", name: "Email Sender Domain", kind: "setting", path: ["Account menu (top right)", "Business settings", "Email Sender Domain"], route: "/app/settings/sender-domain", answer: "Send email from your own domain: the records to add and the check that they are right.", asks: ["send email from my own domain", "verify my domain", "dns for email"] },
  { id: "settings_phone_texting", tourStep: "settings.settings_phone_texting", name: "Phone & texting", kind: "setting", path: ["Account menu (top right)", "All settings", "Phone & texting"], route: "/app/settings/phone-texting", routes: ["/app/settings/phone-texting", "/app/settings/phone-texting/registration"], answer: "Your business numbers, texts used this month, the texting registration, and who asked you to stop texting them.", asks: ["get a business phone number", "texting number", "how many texts have I used", "register for texting"], synonyms: ["phone number", "texting"] },
  // 16 Nov 2026 (changed decision): IDA Learning, one switch, on by default with an opt-out (help/howto/ida-learning.ts).
  { id: "settings_ida_learning", tourStep: "settings.settings_ida_learning", name: "IDA Learning", kind: "setting", path: ["Account menu (top right)", "Business settings", "IDA Learning"], route: "/app/settings/ida-learning", answer: "IDA learns your business and industry standards so it works better for you. On unless an owner or admin turns it off; opting out means IDA never uses your business to learn, and only the established AI providers write your content.", asks: ["ida learning", "how do I turn off ida learning", "does ida learn from my business", "opt out of ida learning", "stop training on my content", "turn off ai training", "does ida train on my content", "help improve ida", "don't use my data"] },
  { id: "settings_data_privacy", tourStep: "settings.settings_data_privacy", name: "Data & Privacy", kind: "setting", path: ["Account menu (top right)", "Platform", "Data & Privacy"], route: "/app/settings/data-privacy", answer: "Ask for a copy of your data, and how long we keep it.", asks: ["download my data", "data privacy", "delete my data"] },
  { id: "help", tourStep: "settings.help", name: "Help", kind: "setting", path: ["Help (the ? at the top)", "Every How To, to read"], route: "/app/help", routes: ["/app/help", "/app/help/docs", "/app/help/docs/:group", "/app/help/docs/:group/:section", "/app/help/:topicId"], answer: "The How To guides: every walkthrough, and every section of one, written out as numbered steps, the same steps the Tour shows. Help (the ? at the top of every page) opens a list of the left rail's groups; open one for its full walkthrough or a section, as a Tour or Self Guided, or Read it.", asks: ["where is help", "where are the walkthroughs", "how do I learn the platform", "where are the how to guides", "take a tour", "read the steps"], synonyms: ["how to", "walkthroughs", "tours", "self guided", "guide"] },
  { id: "settings_tutorials", tourStep: "settings.settings_tutorials", name: "Tutorials", kind: "setting", path: ["Account menu (top right)", "Tutorials"], route: "/app/settings/tutorials", routes: ["/app/settings/tutorials", "/app/settings/tours", "/app/settings/walkthroughs"], answer: "Your switches for the built-in help: the welcome walk-through and builder tips, Get started on Home and the next step strip (for this business), Run onboarding again, and when you last took each walkthrough.", asks: ["show me the tutorials", "turn off the tours", "turn off builder tips", "run onboarding again", "when did I last take a tour", "bring back get started", "hide get started", "get started keeps coming back"], synonyms: ["tutorials", "tips", "onboarding", "welcome walk-through", "get started"] },
  { id: "settings_account", tourStep: "settings.settings_account", name: "Account Settings", kind: "setting", path: ["Account menu (top right)", "Account Settings"], route: "/app/account", routes: ["/app/account", "/app/profile", "/app/profile/edit"], answer: "Your name, the address you sign in with, what reaches your phone (the Notifications tab), and how to change your password.", asks: ["change my password", "change my email address", "my profile", "sign in settings"], synonyms: ["password", "profile", "login"] },
  { id: "spark_leadgen_run", name: "Lead search run", parent: "spark_lead_inbox", path: ["CRM & Marketing", "Leads", "Lead Inbox", "a lead run"], route: "/app/spark/leadgen/jobs/:id", answer: "One lead search's progress and results: how many businesses were found, checked and delivered, and the leads to accept.", asks: ["how did my lead search do", "lead run results", "is my lead search done"], product: "spark", feature: "spark_leadgen_new" },
  { id: "spark_leadgen_terms", name: "Lead use terms", parent: "spark_lead_inbox", path: ["CRM & Marketing", "Leads", "Lead Inbox", "Lead use terms"], route: "/app/spark/leadgen/terms", answer: "How leads we find may be used: for your own outreach, never resold.", asks: ["can I sell the leads", "lead terms"], product: "spark" },
  { id: "spark_customer_flow", name: "Customer flow", parent: "spark_overview", path: ["CRM & Marketing", "Dashboard", "Set up SPARK", "Customer flow"], route: "/app/spark/customer-flow", answer: "Pick the path customers take with you, rename and reorder its steps, and save it as your own.", asks: ["customer journey template", "pick my customer flow"], product: "spark" },
  { id: "spark_sync_issues", name: "Sync issues", parent: "spark_overview", path: ["CRM & Marketing", "Dashboard", "Sync issues"], route: "/app/spark/sync-issues", answer: "Contacts whose payment-account details didn't copy over, and why.", asks: ["contacts not syncing", "sync problems"], product: "spark" },
  { id: "team_access", tourStep: "settings.team_access", name: "Team access", kind: "setting", path: ["Account menu (top right)", "All settings", "Team access"], route: "/app/team-access", answer: "Who on your team can open which product.", asks: ["who can see what", "give a team member access to a product"] },
  { id: "sites_new", tourStep: "settings.sites_new", name: "Add a website", path: ["Digital Presence", "Website", "Overview", "Add a website"], route: "/app/sites/new", routes: ["/app/sites/new", "/app/sites/new/classic", "/app/sites/:siteId/provisioning"], answer: "Adds another website: a new location, another brand or service, or a different business. Pick its brand and domain (a new one, or one you own), check the details from your first website, see the price for your plan, and pay: it is built for you with AI in Website Studio. IDA Free has one website.", asks: ["add another website", "connect a second site", "second website", "website for my other location", "website for another brand", "add a website for my sister company", "use a domain i already own", "how much is another website"], product: "arion" },
  { id: "consulting_client_projects", tourStep: "settings.consulting_client_projects", name: "Your projects", path: ["Consulting", "Projects"], route: "/app/consulting/projects", routes: ["/app/consulting", "/app/consulting/projects", "/app/consulting/intake/:submissionId"], answer: "The projects we are doing for you, their milestones and what is next.", asks: ["where is my project", "project status", "what are you working on for me"], product: "consulting" },
  { id: "consulting_client_deliverables", tourStep: "settings.consulting_client_deliverables", name: "Your deliverables", path: ["Consulting", "Deliverables"], route: "/app/consulting/deliverables", answer: "Everything we delivered: logos, copy, designs and documents, to review and download.", asks: ["where are my deliverables", "download my logo files", "review a deliverable"], product: "consulting" },
  { id: "consulting_client_requests", tourStep: "settings.consulting_client_requests", name: "Your requests", path: ["Consulting", "Requests"], route: "/app/consulting/requests", answer: "Ask us for work and follow each request.", asks: ["ask for help with a project", "request work", "submit a request"], product: "consulting" },
];

/**
 * The main controls on a page: a button, a tab, a filter. `where` is the
 * click after the page ("Add to call list" on a row's menu). Each becomes its
 * own index entry, so "how do I add someone to the call list" lands on the
 * button, not just the page.
 */
export const CONTROLS: Record<string, Array<{ name: string; where?: string; answer: string; asks: string[]; synonyms?: string[]; selector?: string; route?: string; feature?: string; steps?: string[] }>> = {
  spark_deals: [
    { name: "Call", where: "a deal's card > Call (or a contact's window > Call)", answer: "Call opens the person's number on your phone or computer, then How did the call go: Connected, Voicemail, No answer or Call back (with a time), a next step and notes. The call goes on the deal's history and the person's timeline.", asks: ["call a customer from a deal", "log a call", "record a call outcome"], synonyms: ["click to call", "phone a lead"], selector: "[data-deal-call]", feature: "spark_sales_click_to_call" },
    { name: "Follow up", where: "a deal's card > Follow up (or a contact's window > Follow up)", answer: "Pick one of the Sales templates (Follow up after a proposal, Wake a quiet deal, Before the booked visit) and press Start the follow-up. It runs for this one person as a journey: emails go out as the deal's owner, and it leaves on its own when they reply, book, sign the proposal, or the deal is won or lost. It shows in Journeys, where you can pause it.", asks: ["send follow-up emails to one person", "follow up on a deal", "stop a follow-up", "email sequence on a deal"], synonyms: ["sequence", "drip to one person", "follow-up emails", "cadence"], selector: "[data-deal-follow-up]", feature: "spark_sales_sequences" },
    { name: "Renewals and upsells", where: "the Renewals and upsells card on Deals", answer: "Deals made from your OLIVER customers: a Renewal deal the days you choose (30 to start) before a yearly plan renews or a plan is set to end, and a suggested Upsell when what their history shows points to a service they don't have yet, with the reason on the card. Find them now runs it at once; it also runs on its own.", asks: ["renewal deals", "find upsell opportunities", "who should I upsell"], synonyms: ["account growth", "cross-sell"], selector: "[data-growth-run]", feature: "spark_sales_account_growth" },
    { name: "Booking link", where: "a deal's card > Booking link", answer: "Your sales booking page is picked to start with (or pick another booking page); Send it (emailed to the deal's person) or Copy the link. Choose the pipeline step the deal moves to when it is sent and when they book; the deal's history shows both.", asks: ["send a booking link from a deal", "let a prospect book a call"], synonyms: ["scheduling link", "book a meeting"], selector: "[data-booking-link]", feature: "spark_sales_booking_links" },
    { name: "Sales settings", where: "Sales settings (top right)", answer: "After how many days a sent proposal has gone quiet (no view or reply; 5 to start) and a deal has gone quiet (no activity; 7 to start), and Your sales booking page.", asks: ["change when a deal goes quiet", "quiet days setting"], selector: "[data-open-sales-settings]", feature: "spark_sales_quiet_alerts" },
    { name: "Your sales booking page", where: "Sales settings > Your sales booking page", answer: "SPARK Pro and Business each include one sales booking page of their own, separate from OLIVER's: set its Title, Length, Weekly hours and Intro, tick On, press Save, and Copy the link. A deal card's Booking link sends it, and a booking through it moves the deal.", asks: ["set up my sales booking page", "sales booking link", "where is my booking page for deals"], synonyms: ["sales calendar link", "booking page"], selector: "[data-sales-booking-page]", feature: "spark_sales_booking_links" },
    { name: "Full report", where: "the Forecast on Deals > Full report", answer: "Opens the full sales forecast, which you can look at by dates, pipeline, rep, stage and lead source.", asks: ["open the forecast report", "slice the forecast"], selector: "[data-forecast-full-report]", feature: "spark_sales_forecast" },
    { name: "List", where: "List (beside the pipelines)", answer: "The deals as a table: person, pipeline step, value, the proposal's tracking and how quiet each deal is.", asks: ["deals as a list", "deals table"], selector: "[data-view-list]", feature: "spark_sales_quote_tracking" },
    { name: "Why deals are won and lost", where: "Deals > Full report > Why deals are won and lost", answer: "Your loss and win reasons with how many deals and how much money each, the usual days a deal spends in each pipeline step, and the open deals that have stalled. Marking a deal Lost asks why (a reason from the list, or Other with your own words); Won asks too, and that one is optional.", asks: ["why are we losing deals", "loss reasons", "how long do deals sit in each pipeline step", "which deals are stuck"], synonyms: ["win loss analysis", "time in each step", "stalled deals"], selector: "[data-forecast-full-report]", feature: "spark_sales_forecast_reasons" },
    { name: "Summarize this deal and Draft my next email", where: "a deal's card > Summarize this deal (or Draft my next email)", answer: "The AI deal assistant reads the deal's history, notes, emails and proposal and gives a short summary with the next step, or writes your next email for you to copy and send yourself. It uses your AI usage.", asks: ["summarize a deal", "write my next email to a prospect", "what should I do next on this deal"], synonyms: ["AI deal assistant", "deal summary"], selector: "[data-deal-summarize]", feature: "spark_sales_ai_assistant" },
    { name: "Proposal approval", where: "Sales settings > Authority settings > Proposal approval", answer: "Require a manager's approval before a proposal goes out, and choose who approves (admins, users, or named people). A rep's Send then waits for approval; the approver is emailed, opens it from Waiting for your approval, and presses Approve or Send back with a note. Every step goes on the deal's history.", asks: ["require approval before a proposal is sent", "who approves proposals", "approve a proposal", "send a proposal back"], synonyms: ["manager approval", "proposal sign-off"], selector: "[data-approval-settings]", feature: "spark_sales_proposal_approval" },
    { name: "Round robin", where: "Sales settings > Authority settings > Round robin", answer: "New deals made without an owner (from a form's workflow, the Lead Inbox or by hand) go to your reps in turn. Choose who is in the rotation, tick Away for anyone out, and give a pipeline its own list if you like. Each assignment goes on the deal's history.", asks: ["assign deals to reps automatically", "share leads between salespeople", "skip a rep who is away"], synonyms: ["auto-assign", "lead rotation"], selector: "[data-rr-settings]", feature: "spark_sales_round_robin" },
    { name: "History", where: "a deal's card > History", answer: "Everything that happened on the deal: when it was made, every move with the win or loss reason, who it was given to, booking links, calls, follow-ups and each step of a proposal's approval.", asks: ["deal history", "what happened on this deal", "who moved this deal"], synonyms: ["deal timeline", "activity log"], selector: "[data-deal-history-open]" },
  ],
  spark_call_list: [
    { name: "Outcome buttons", where: "a row > Called / Left a message / Call later / Not interested / Booked", answer: "Press how the call went. Called and Not interested finish the call; Left a message keeps it; Call later tries again in two days; Booked moves their lifecycle status forward. Each button tags the person so their workflow knows.", asks: ["how do I mark a call done", "log a call outcome", "what do the call buttons do", "they booked, what do I press"], synonyms: ["called", "left a message", "call later", "not interested", "booked"], selector: "[data-call-outcome]" },
    { name: "Filters and Sort by", where: "Filters (Workflow, Source or saved search, Score, Lifecycle status, Due, Priority, Tag, Fit) and Sort by", answer: "Narrow the list by workflow, saved search, score, lifecycle status, due day, priority, tag or fit, and sort by Score, Due date or Last engagement. The filters stay in the address, so a saved link opens the same view.", asks: ["filter my call list", "only show hot leads to call", "sort calls by due date", "calls due today"], selector: "[data-call-filters]" },
    { name: "Fit and the call opener", where: "a row > Fit beside the score, Open the call with under the phone number", answer: "On SPARK Pro a lead checked for fit shows Strong fit, Maybe, Not a fit or Not checked beside its score, and Open the call with gives one line to start the call, built from what their own website says. The Fit filter shows only the leads with that fit.", asks: ["what should I say when I call", "call opener", "only call strong fit leads"], synonyms: ["opener", "strong fit"], selector: "[data-call-opener]" },
  ],
  spark_lead_inbox: [
    { name: "Add to call list", where: "a row's menu (or tick rows) > Add to call list", answer: "Puts the lead on your Call list as a call due today. Tick several rows and press Add to call list to add them all; a contact's or lead's own window has the same button.", asks: ["how do I add someone to the call list", "add a lead to my call list", "put this person on my calls", "add contacts to call list"], synonyms: ["add to calls"], selector: "[data-row-call-list]", feature: "spark_call_list", steps: ["Open CRM & Marketing > Leads > Lead Inbox (or open a contact).", "On a lead's row, open the row menu and press Add to call list; or tick several rows and press Add to call list in the bar.", "In a person's window, press Add to call list under Call list.", "They show on CRM & Marketing > Outreach > Call list, due today."] },
    { name: "Move to contacts", where: "a row (or tick rows) > Move to contacts", answer: "Turns the lead into a contact, so campaigns and workflows can reach them. You pick their lifecycle status as they move.", asks: ["turn a lead into a contact", "move leads to contacts", "promote a lead"], selector: "[data-bulk-move]" },
    { name: "Modify lifecycle", where: "tick rows > Modify lifecycle", answer: "Sets the lifecycle status of the leads you ticked, for example Prospect.", asks: ["change a lead's lifecycle status", "mark leads as prospects"], selector: "[data-bulk-stage]" },
    { name: "Saved Searches tab", where: "Saved Searches", answer: "Your saved lead searches. Click one to open it filled in and run it again.", asks: ["where are my saved searches", "run my saved search again"], route: "/app/services/spark_lead_inbox?tab=saved" },
    { name: "Fit column and Fit chips", where: "the Fit column after Score, and the Fit chips", answer: "On SPARK Pro each business lead with a website says whether it is a fit: Strong fit, Maybe, Not a fit or Not checked, with the reasons from its own website when you point at it. The Fit chips show only those leads, with how many of each; the Fit heading puts Strong fit first. Homeowner leads get no verdict.", asks: ["is this lead a good fit", "show only strong fit leads", "what does not a fit mean", "sort leads by fit"], synonyms: ["strong fit", "lead fit"], selector: "[data-lead-fit-chips]" },
    { name: "Check fit", where: "a row's menu > Check fit (or tick rows > Check fit)", answer: "Reads up to 3 more pages of the business's own website (About, Team, Careers) and answers your strong fit questions, each with the sentence or link it came from. Ticked rows show the cost first (about half a cent a lead, at no charge to you). The lead's window then shows Is it a fit?: the verdict, Why, What their website shows and a line to open the call with.", asks: ["how do I check if a lead is a fit", "check fit on my leads", "what does check fit cost"], selector: "[data-row-fit-check]" },
    { name: "New B2B Lead Run", answer: "Starts a search for new businesses to contact.", asks: ["start a new lead search", "find new leads"], route: "/app/spark/leadgen/b2b_new" },
  ],
  // 18 Nov 2026: the lead fit check's strong fit questions (Find leads > Who is a good customer?).
  spark_leadgen_new: [
    { name: "Strong fit questions", where: "Who is a good customer? > Strong fit questions (up to five)", answer: "Up to five plain yes/no questions about the business you want to sell to, each marked Must have, Nice to have or Deal-breaker, saved with the search. Ask IDA to suggest reads your own won deals, paid invoices and kinds of job (never another business's); Accept, Edit or Remove each one, or Start from a preset. Check fit answers them from each lead's own website. They label and sort your leads; nothing is left out because of them.", asks: ["what is a strong fit question", "tell IDA what a good lead looks like", "set deal breakers for my leads", "suggest questions for my lead search"], synonyms: ["fit questions", "deal-breaker", "must have"], selector: "[data-testid='leadgen-fit-questions']" },
  ],
  spark_contacts: [
    { name: "Tags", where: "a person > Tags", answer: "Short labels on a person, like replied, booked or vip. Add or remove them in the person's window; workflows add them too, and segments and workflow exits read them.", asks: ["how do I tag a contact", "add a tag", "where are my tags", "remove a tag"], synonyms: ["label"] },
    { name: "Import", answer: "Brings a spreadsheet (.csv or Excel) of people in, matching your columns and merging duplicates.", asks: ["import my contacts", "upload a spreadsheet"], selector: "button[data-tour=\"contact-import\"]" },
    { name: "New contact", answer: "Adds one person: first and last name, email, phone, their company and role. Save contact keeps them.", asks: ["add a contact", "add a new customer"], selector: "button[data-tour=\"new-contact\"]" },
    { name: "A person's ... menu", where: "a person's row > ...", answer: "Open shows the person's window; See everything about this person opens their whole history; Delete asks first, shows anything linked to them, and can be undone from the trash for 30 days.", asks: ["where is the row menu on contacts", "how do I delete a contact", "delete a person", "open a contact"], selector: "[data-tour=\"contact-row-menu\"]", steps: ["Open CRM & Marketing > CRM > Contacts.", "On the person's row, click ... at the right.", "Pick Open, See everything about this person, or Delete.", "Delete shows what is linked to them; press Confirm delete. It comes back from the trash for 30 days."] },
    { name: "A company's ... menu", where: "a company's row > ...", answer: "Open company goes to the company's page; People here lists everyone at the company (click a name to open them); Delete company and its people, last and in red, lists the people and offers Delete the company and its people, or Company only. Everything comes back from the trash for 30 days.", asks: ["how do I delete a company and its people", "delete a company", "see the people at a company", "people at this company"], selector: "[data-tour=\"contact-company-menu\"]", steps: ["Open CRM & Marketing > CRM > Contacts. Companies are at the top of the list.", "On the company's row, click ... at the right.", "Open company opens its page; under People here, click a name to open that person.", "Delete company and its people lists who is there; press Delete the company and its people, or Company only to keep them."] },
    { name: "Add to call list (contact window)", where: "a person > Call list > Add to call list", answer: "In a person's window, Add to call list puts them on your Call list, due today; if they are already on it you see the call and the outcome buttons.", asks: ["add this contact to my call list", "call this customer later"], feature: "spark_call_list" },
    { name: "Modify lifecycle (contact window)", where: "a person > Lifecycle status", answer: "Changes one person's lifecycle status from their window.", asks: ["change a customer's lifecycle status", "mark a contact as customer"] },
  ],
  spark_campaigns: [
    { name: "Merge words", where: "the composer > type {{", answer: "Words in double braces fill in per person, like {{first name|there}}: the first name, or there when it is blank. {{company}} is the person's company; {{business name}} is your own business. Always give a fallback after the bar.", asks: ["how do I put their first name in an email", "personalize an email", "merge tags", "what is business name in an email"], synonyms: ["merge tag", "personalize", "first name"] },
    { name: "A/B test the subject line", where: "New campaign > A/B test the subject line", answer: "Switch it on in the composer, type Subject B, pick the winner by clicks (the default) or opens (Apple Mail inflates open counts), and pick the test group (20%, 50% or everyone). After the wait you set, a test left to finish by itself sends the winner to the rest and tells you how it went. A small list gets a warning, never a block. The list shows an A/B badge with Results.", asks: ["how do I A/B test", "test two subject lines", "split test an email", "does an A/B test pick the winner by itself", "my list is too small for an A/B test"], selector: "[data-tour=\"campaign-ab-badge\"]", steps: ["Open a campaign (or press New campaign), switch on A/B test the subject line and type Subject B; the body and sender stay the same.", "Pick the Test group (20%, 50% or 100%, where no one waits) and Winner is the email with more (Clicks by default, or Opens).", "Leave After 4 hours, pick the winner and send it to everyone else ticked (change the hours if you like), or untick it to press Declare yourself.", "If a card says Your list is small, press Send one email to everyone or Test anyway.", "After it sends, the A/B badge's Results shows both subjects, the winner and what was sent to the rest."] },
    { name: "New campaign", answer: "Starts a campaign: pick Email Basic, Email Studio or SMS, write it, pick who gets it, then Save draft, Schedule or Send now.", asks: ["create a campaign", "new email"], selector: "button[data-tour=\"new-campaign\"]" },
    { name: "Draft, Ready, Archived", where: "the Status column", answer: "Draft is still being written and opens the composer. Ready is finished or already sent, and opens the campaign's window: Totals, Sends (open one for its people), What went out (the copy each send used) and Revisions, with Edit. Archived is put away; Restore brings it back.", asks: ["what does ready mean on a campaign", "archive a campaign", "see who got my campaign", "campaign results"], selector: "[data-tour=\"campaign-status\"]" },
    { name: "Send me a test", where: "New campaign > Email Studio > Send me a test", answer: "In Email Studio, Send me a test mails the email to you exactly as a real send would. Email Basic has no test button of its own.", asks: ["how do I send a test email", "test my campaign", "send a test to myself"] },
    { name: "Templates", answer: "Your saved email and text layouts.", asks: ["email templates"], selector: "[data-tour=\"campaign-templates\"]" },
    { name: "Schedule", where: "a campaign > Schedule", answer: "Pick a day and time to send; a scheduled campaign can be unscheduled until it starts.", asks: ["schedule an email for later", "send on tuesday morning", "campaigns scheduled"] },
  ],
  spark_journey_builder: [
    { name: "Switch", where: "open a workflow > + > Switch", answer: "Sends people a different way for each answer, for example one way per call outcome, plus Anything else.", asks: ["one path per call outcome", "different path for each answer", "switch step"] },
    { name: "Apply to each, Do until, Group", where: "open a workflow > + > Timing and control", answer: "Apply to each goes through a list one item at a time; Do until repeats steps until something is true; Group keeps steps together with an If it fails way out.", asks: ["loop in a workflow", "repeat until", "go through a list in a workflow"] },
    { name: "Trigger", where: "open a workflow > the Trigger card", answer: "What starts the workflow: On a schedule (a day and time, who enters, how many each run), something that happens (a tag, a form, a booking), or people you add. Click the Trigger card, then pick a trigger under Triggers on the left.", asks: ["how do I start a workflow on a schedule", "what starts my journey", "change the trigger", "run every tuesday"], steps: ["Open the workflow and click the Trigger card.", "Under Triggers on the left, click what should start it.", "Fill in its options on the right (a day and time, who enters, how many people each run).", "Save; Switch on starts it."] },
    { name: "Condition", where: "open a workflow > + > Condition", answer: "Asks a question and sends people If yes or If no. It can read any step above it, like The last email sent: Opened or clicked, and wait a few days for the answer.", asks: ["how do I check if they opened the email", "if they opened then", "branch a journey", "add a yes no step", "the last email sent"], synonyms: ["if yes if no", "opened or clicked", "the last email sent"], steps: ["Press + where the question goes and pick Condition.", "Pick what it reads, for example The last email sent, then Opened or clicked.", "Set Decide after, for example 2 days, so people have time to open.", "Add steps under If yes and If no; a blank way goes to the End."] },
    { name: "Wait", where: "open a workflow > + > Wait", answer: "Holds each person for days, hours or minutes, or until a weekday and time, before the next step.", asks: ["add a delay", "wait two days", "wait until tuesday"] },
    { name: "End", where: "open a workflow > the End card", answer: "Every workflow has one End card; every path finishes there. Exit tags (replied, booked) take a person straight out.", asks: ["how do I end a workflow", "stop people in a journey", "exit tags"] },
    { name: "Create a call task", where: "open a workflow > + > Create a call task", answer: "Puts the person on your Call list with a title, due day and priority. The call's outcome comes back to the workflow.", asks: ["make my journey add people to the call list", "create call tasks automatically", "call hot leads from a workflow"], feature: "spark_call_list" },
    { name: "Ask me first (approvals)", where: "open a workflow > click the empty canvas > Ask me before each day's emails go out", answer: "Holds each day's emails until you approve them. The day's sends wait in the workflow's History until you approve them.", asks: ["approve emails before they send", "hold sends for my approval", "ask me first"], synonyms: ["approval", "approve before sending"] },
    { name: "Check and Switch on", where: "open a workflow > Check / Switch on / Apply changes", answer: "Check lists anything missing. Switch on saves, checks and starts. Changing a switched-on workflow keeps a draft until Apply changes; Pause stops it.", asks: ["turn on my journey", "start my workflow", "why won't my workflow switch on", "pause a workflow"] },
    { name: "History", where: "open a workflow > History", answer: "Each person who went through, step by step, with what each step did and Retry on a failed one.", asks: ["who is in my journey", "did my workflow send", "workflow history"] },
    { name: "Start from a template", where: "Start from a template", answer: "Ready-made workflows: the Lead Journey for new leads (New leads, weekly outreach), welcome new contacts, re-engage quiet contacts, win back past customers, happy birthday, and more. Use this makes one, paused.", asks: ["journey templates", "workflow templates", "welcome email series", "lead journey template"] },
  ],
  spark_customer_lifecycle: [
    { name: "Basic, Moderate or Advanced", answer: "Pick how many lifecycle statuses you use; Basic is Lead, Prospect, Customer, Past customer, Re-engaged customer.", asks: ["add more lifecycle statuses", "change lifecycle options"], selector: "[data-lifecycle-presets]" },
    { name: "Lifecycle rules", answer: "The rules that move people by themselves, like a booking making someone a Customer. Switch any off.", asks: ["stop moving people automatically", "lifecycle automation rules"], selector: "[data-lifecycle-rules]" },
  ],
  spark_approvals: [
    { name: "Approve or decline", answer: "Open a waiting item to see what would go out, then Approve or Decline.", asks: ["approve a send", "decline a campaign"] },
  ],
  spark_senders: [
    { name: "Sending domain for Cold Emails", where: "Sending domain for Cold Emails card", answer: "Cold emails to new leads go out from a separate domain and its own mailboxes, never your everyday address; replies come to your inbox. The card suggests a domain and mailbox names you can change; OK, set up buys that domain (real money), and Pick your own sending domain searches for another name. Once set up it shows each mailbox's warm-up: 20 cold emails the first day, 5 more each day, up to 50 a day.", asks: ["how do I set up cold email", "how do I set up a sending domain for cold emails", "how do I add a mailbox for cold email", "what is the warm up", "cold email mailboxes"], selector: "[data-tour=\"sending-domain-card\"]", synonyms: ["cold email", "sending mailboxes", "warm up"] },
  ],
  spark_newsletter: [
    { name: "Newsletter settings", where: "Newsletter settings", answer: "Where it goes (Email only, Website only or Both), the Email list, the Category and Tag every website post gets, and reminders before a scheduled send when nothing is published.", asks: ["where are newsletter settings", "what is newsletter settings", "change my newsletter list"], selector: "[data-tour=\"newsletter-settings\"]" },
    { name: "Schedule", where: "Schedule", answer: "When issues go out by themselves: None (send manually), Weekly, Every other week, Monthly or Custom, with the Website post at and Email at times. Each time, the oldest published issue that hasn't been sent goes.", asks: ["how do I schedule my newsletter", "send my newsletter automatically"], selector: "[data-tour=\"newsletter-schedule\"]" },
    { name: "An issue's menu", where: "an issue's row > ...", answer: "Open; Send me a test; Send now (to your list now, whatever the schedule; it asks first); Post to my website now; Back to draft (takes a published issue out of the queue); Delete.", asks: ["how do I post my newsletter to my website now", "send my newsletter now", "send me a test of my newsletter"], selector: "[data-tour=\"newsletter-row-menu\"]" },
    { name: "+ Website post", answer: "Starts a new issue from a post on your website, re-formatted for email; it opens for you to check, then Save draft or Publish.", asks: ["how do I add a website post to my newsletter", "turn a blog post into a newsletter"], selector: "[data-tour=\"newsletter-from-post\"]" },
  ],
  argus_agents: [
    { name: "What it changed", where: "Agents > a role > Learnings > What it changed", answer: "A role may change one of its own settings from its results (the win-back days, the follow-up days, posts a week). Each change is listed with Undo, and a setting you Lock is never changed again. Its day, time and schedule are never changed by the role: it suggests a better day or time under Learnings, with the numbers, for your Approve or Not now.", asks: ["what did my agent change", "undo an agent change", "stop the agent changing settings"] },
  ],
  stella_ledger_inbox: [
    { name: "Match a bank line", where: "a bank line > Already in your books? or A reimbursement to you? > Match", answer: "Money out to you can be matched to the expenses you paid personally (marked paid back); a deposit can be matched to customer payments already in your books, so income is counted once. Undo match puts it back.", asks: ["match a deposit to payments", "reimburse myself", "paid a business expense personally", "match a bank transaction"] },
  ],
  stella_dashboard: [
    { name: "Catch up a year of books", where: "Finish setting up", answer: "Bring old months in from statements, give every line a category, then close each month in order, oldest first.", asks: ["catch up my books", "enter last year's transactions", "how do I get my books up to date"], steps: ["Import each old statement: Ledger > Inbox > + Record > Import a statement takes the PDF statement or a CSV or OFX/QFX file (a connected bank only sends about three months).", "Ledger > Inbox: give every line a category, or mark it Personal.", "Settings > Period Close: close each month in order once its lines are booked.", "Work oldest month first; the Dashboard's Month-end close tile names the next month to close."] },
  ],
  argus_workflows: [
    { name: "Needs you", where: "Needs you tab", answer: "Every held send and agent draft waiting for you, across all workflows.", asks: ["what needs me", "drafts waiting for approval", "what's waiting for my approval"], route: "/app/services/argus_workflows?tab=needs-you" },
    { name: "History tab", where: "History tab", answer: "Every workflow run, newest first.", asks: ["workflow runs", "what ran today"], route: "/app/services/argus_workflows?tab=history" },
    // 23 Oct 2026: STELLA has no Workflows section of its own; its workflows are this list filtered to STELLA.
    { name: "STELLA's workflows", where: "STELLA filter (Ledger & Reporting > Dashboard > Workflows for your books opens it)", answer: "Workflows for your books: start when an expense is booked, a month is closed or a scheduled report is due; add an expense line to a job, or run a report and email it. They are in this one Workflow Builder, filtered to STELLA.", asks: ["accounting workflows", "stella workflows", "where did stella workflows go", "do something when I close a month", "email my accountant a report every month", "bookkeeping automation"], route: "/app/services/argus_workflows?tag=stella", synonyms: ["accounting automation", "books workflows"] },
  ],
  // Move from QuickBooks (approved 18 Nov 2026): the first tab on Accounting, and the way into Import on Contacts.
  stella_ledger_accounting: [
    { name: "Move from QuickBooks", where: "the Move from QuickBooks tab (first)", answer: "Bring your QuickBooks Online books over in one pass: pick the day your books start in IDA, drop the reports QuickBooks gives you (Excel or CSV, any order), check what will happen, press Bring it all in, then see whether the totals match. Every plan, Free included; Undo the move takes back what nothing uses yet.", asks: ["move from quickbooks", "switch from quickbooks", "import everything from quickbooks", "bring my quickbooks books over", "do my books match quickbooks", "undo the quickbooks move"], route: "/app/services/stella_ledger_accounting?tab=move", selector: '[data-tour="stella-accounting-tabs-move"]', synonyms: ["quickbooks import", "switch from qbo", "qbo migration"], steps: ["Open Ledger & Reporting > Ledger > Accounting and click Move from QuickBooks.", "Set Books start on (the first day of the month after your last reconciled month).", "Export each report on the list from QuickBooks Online to Excel, then drop them all on Drop all your files here.", "Check each file's What will happen; fix any marked Look; type your bank statement's ending balance and any checks or deposits that had not cleared.", "Press Bring it all in, then read Do the totals match?"] },
  ],
  oliver_contacts: [
    { name: "Import", where: "Import (top right, beside + New customer)", answer: "Opens Import from another system: customers, jobs and invoices from Wave, Jobber, Housecall Pro or any spreadsheet, checked before anything is imported. Choosing QuickBooks Online there points to Move from QuickBooks.", asks: ["import customers", "where is import on contacts", "import from another system", "import invoices from my old system"], route: "/app/services/oliver_customer_import", selector: '[data-tour="contacts-import"]', synonyms: ["import button", "bring customers in"] },
  ],
  stella_ledger_coa: [
    { name: "Import a chart of accounts", where: "Import", answer: "Bring your chart in from a QuickBooks or Xero export, or any CSV or Excel sheet with the account name and type. The preview maps each type to ours and skips any account already in your chart (same number or same name) with the reason; Undo takes the import back out.", asks: ["import my chart of accounts", "import accounts from quickbooks", "upload my chart of accounts", "xero chart of accounts", "move my accounts from quickbooks"], route: "/app/services/stella_ledger_coa", steps: ["Open Ledger & Reporting > Ledger > Chart of Accounts and press Import.", "Choose the CSV or Excel file (in QuickBooks: Chart of Accounts > Run report > Export; in Xero: Chart of accounts > Export).", "Check the preview: each type mapped to ours (pick one for any we couldn't tell) and the rows skipped and why.", "Press Import. Recent imports below the table has Undo, which takes out what the import added that nothing uses yet."], synonyms: ["coa import", "accounts import"] },
  ],
  stella_ledger_transactions: [
    { name: "Tag a transaction", where: "a transaction > Tags", answer: "Click a transaction and pick a tag under Tags; × takes it off. Make new tags on the Tags tab.", asks: ["add a tag to a transaction", "tag this expense", "remove a tag"], route: "/app/services/stella_ledger_transactions" },
  ],
};

/** Related pages to offer beside an answer (the section's neighbors are added after these). */
export const RELATED: Record<string, string[]> = {
  spark_call_list: ["spark_lead_inbox", "spark_journey_builder", "spark_customer_lifecycle"],
  spark_lead_inbox: ["spark_call_list", "spark_saved_searches", "spark_leadgen_new", "spark_contacts"],
  spark_journey_builder: ["argus_workflows", "spark_approvals", "spark_call_list", "spark_campaigns"],
  spark_campaigns: ["spark_ab_tests", "spark_lists", "spark_segments", "spark_senders"],
  spark_customer_lifecycle: ["spark_contacts", "spark_lead_inbox"],
  spark_approvals: ["argus_workflows", "spark_journey_builder"],
  argus_workflows: ["spark_journey_builder", "spark_approvals", "argus_agents"],
  settings_usage_plan: ["settings_plan_pricing", "argus_agents"],
  settings_plan_pricing: ["settings_usage_plan"],
};

/**
 * Where a feature that is not a page lives (core.features kind action / job /
 * send / limit / addon). The key first, then its catalog group.
 */
export const FEATURE_HOME: { byKey: Record<string, string>; byGroup: Record<string, string> } = {
  byKey: {
    spark_sms: "spark_campaigns",
    spark_campaign_suggest: "spark_campaigns",
    spark_email_studio: "spark_campaigns",
    // 31 Oct 2026: the cold email mailboxes are on the Sending domain for Cold Emails card (Settings > SPARK > Senders).
    spark_outreach_mailboxes: "spark_senders",
    spark_attribution: "spark_ia_insights_trends",
    spark_journey_schedule_trigger: "spark_journey_builder",
    spark_journey_rescore_weekly: "spark_journey_builder",
    spark_journey_rescore_on_demand: "spark_journey_builder",
    flows_active_limit: "spark_journey_builder",
    flow_custom_steps: "flow_custom_steps",
    flows_platform_steps: "spark_journey_builder",
    arion_flows: "arion_flows",
    // 23 Oct 2026: STELLA's workflows are ARGUS > Workflows filtered to STELLA.
    stella_flows: "argus_workflows",
    ai_features: "settings_usage_plan",
    agent_arion: "argus_agent_arion", arion_social: "argus_agent_arion", arion_blog: "argus_agent_arion", arion_reviews: "argus_agent_arion",
    agent_spark: "argus_agent_spark", spark_bulk: "argus_agent_spark",
    agent_oliver: "argus_agent_oliver", oliver_outreach: "argus_agent_oliver", oliver_assistant: "argus_agent_oliver", oliver_scheduling: "argus_agent_oliver",
    agent_argus: "argus_agent_argus",
    spark_sales_essentials: "settings_plan_pricing", spark_sales_growth: "settings_plan_pricing", spark_sales_authority: "settings_plan_pricing",
    spark_sales_pipeline_limit: "spark_pipelines", spark_sales_proposals: "spark_deals", spark_sales_deal_steps: "spark_journey_builder",
    my_brand_studio: "my_brand_templates", my_brand_bg_remove: "my_brand_image_studio", my_brand_voice_monitor: "my_brand_templates",
    oliver_quote_pricebook: "oliver_quotes", oliver_quote_to_job: "oliver_quotes", oliver_digital_signatures: "oliver_quotes", oliver_public_estimate_viewer: "oliver_quotes",
    oliver_job_templates_checklists: "oliver_job_board", oliver_proof_of_work: "oliver_job_board", oliver_completion_verification: "oliver_job_board", oliver_active_job_limit: "oliver_job_board",
    oliver_recurring_jobs: "oliver_recurring", oliver_recurring_auto_schedule: "oliver_recurring", oliver_recurring_billing: "oliver_recurring",
    oliver_scheduling_calendar: "oliver_schedule", oliver_basic_job_assignment: "oliver_dispatch", oliver_dispatch_board: "oliver_dispatch",
    oliver_document_templates: "oliver_templates", oliver_partial_payments: "oliver_invoices", oliver_contractor_payouts: "oliver_payments",
    oliver_basic_reporting_30d: "oliver_ia_insights_reports", oliver_full_reporting_history: "oliver_ia_insights_reports", oliver_revenue_dashboards: "oliver_dashboard", oliver_job_costing_reporting: "oliver_ia_insights_reports",
    oliver_included_users: "oliver_workers", oliver_additional_seats: "oliver_workers", oliver_roles_permissions: "oliver_team_access", oliver_approval_workflows: "oliver_team_access", oliver_audit_logs: "oliver_ia_insights_reports",
    oliver_sso_saml: "settings_account", oliver_multi_location: "oliver_locations", oliver_custom_exports_api: "oliver_ia_insights_reports",
    oliver_spark_contact_sync: "oliver_contacts", oliver_arion_form_to_job: "oliver_service_requests", oliver_arion_booking_to_job: "oliver_service_requests", oliver_stella_reporting_feed: "oliver_ia_insights_reports", oliver_argus_event_bus: "oliver_automations",
    spark_workflows_automations: "spark_journey_builder", spark_automations: "spark_journey_builder", spark_workflow_triggers: "spark_journey_builder",
    spark_sales_forecast_by_rep: "spark_sales_forecast",
    spark_sales_booking_links: "spark_deals", spark_sales_quiet_alerts: "spark_deals",
    spark_sales_sequences: "spark_deals", spark_sales_click_to_call: "spark_deals", spark_sales_account_growth: "spark_deals",
    spark_sales_forecast_reasons: "spark_sales_forecast", spark_sales_proposal_approval: "spark_deals", spark_sales_ai_assistant: "spark_deals", spark_sales_round_robin: "spark_deals",
    forge_catalog: "forge_integrations",
    // 3.9 plan limits (16 Nov 2026): where each limit's message is seen.
    arion_storage: "my_brand_assets", my_brand_social_networks: "my_brand_calendar", my_brand_social_posts_month: "my_brand_calendar",
    spark_contacts_included: "spark_contacts", spark_emails_month: "spark_campaigns",
    oliver_automations_engine: "oliver_automations", oliver_automations_custom_rules: "oliver_automations", oliver_auto_assign_worker: "oliver_workflow_settings", oliver_auto_invoice_on_complete: "oliver_workflow_settings", oliver_fcfs_contractor_broadcast: "oliver_dispatch",
  },
  byGroup: {
    "Customer Portal": "oliver_portals_hub",
    "Employee / Contractor Portal": "oliver_portals_hub",
    "My Brand": "my_brand_calendar",
    "Creative Studio": "my_brand_calendar",
    "Usage plan": "settings_usage_plan",
    Agents: "argus_agents",
  },
};

/** Business words for features that are not pages (else the catalog name is used, cleaned). */
export const FEATURE_TERMS: Record<string, PageTerm> = {
  spark_sms: T("Text messages: text campaigns, texts from workflows and two-way texting. Needs texting consent and a registered number.", ["can I send texts", "text my customers", "sms"]),
  spark_email_studio: T("Design custom, branded emails in Email Studio: New campaign > Email Studio, Newsletter Studio's issues, and a workflow's Send an email step. View as shows Gmail, Outlook, Apple Mail and a phone; Send me a test mails it to you; the checks keep it out of spam. Email Basic writes quick text emails on every plan.", ["how do I design an email", "make a branded email", "email template designer", "email builder", "html email"], { synonyms: ["email designer", "designed email", "email basic"] }),
  flows_active_limit: T("How many workflows can be switched on at once on your plan: 3 on ARGUS Standard, 10 on Pro and 50 on Business. Pro and Business are also included with any Pro or Business plan on any product.", ["how many journeys can I have", "workflow limit", "how many workflows do I get", "argus plans"]),
  ai_features: T("AI writing, images and answers across the platform; they use your monthly AI and agent usage.", ["ai features", "can I use ai"]),
  spark_journey_schedule_trigger: T("Starts a workflow on a schedule, like every Tuesday at 9:00.", ["run a journey on a schedule"]),
  spark_journey_rescore_weekly: T("Scores everyone again each week inside a workflow.", ["rescore weekly"]),
  spark_journey_rescore_on_demand: T("A Re-score step that scores the person again right then.", ["rescore a contact"]),
  flows_platform_steps: T("Workflow steps any product can use: inside business hours, has the plan, start another workflow, notify me.", ["notify me step", "business hours in a workflow"]),
  oliver_partial_payments: T("Take a deposit or part of an invoice.", ["take a deposit", "partial payment"]),
  oliver_digital_signatures: T("Customers sign quotes and invoices online.", ["e-signature", "customer signs the quote"]),
  oliver_recurring_jobs: T("Jobs that repeat on a schedule, like a monthly service visit.", ["recurring jobs", "repeat a job every month"]),
  oliver_customer_portal_access: T("A website your customers sign in to: see jobs, accept quotes, pay invoices, book and reschedule.", ["customer portal", "let customers pay online"]),
  spark_workflows_automations: T("Automations are workflows now: Journeys > Start from a template has the ready-made ones (welcome, re-engage, win back, birthday).", ["where are my automations", "spark automations", "automation rules"]),
  spark_automations: T("The ready-made automations are workflow templates now: Journeys > Start from a template.", ["automation switches", "turn on welcome emails"]),
  spark_workflow_triggers: T("What starts a workflow is its Trigger card; calling another system is the Call a webhook step.", ["workflow triggers", "start a workflow when something happens"]),
  // The catalog's SPARK section row (spark_feature_journeys) still has the section's old two-word
  // name; the section was renamed "Journeys" on 12 Nov 2026 (Brandon) and webhooks moved to ARGUS.
  spark_feature_journeys: T("SPARK's Journeys section: Tasks, Journeys, Approvals and Audience Sync. Webhooks are in Automations > Connections > Webhooks.", ["can I use journeys", "where is journeys", "do I have journeys"], { name: "Journeys" }),
  spark_sales_quote_tracking: T("Every proposal you made and where each one stands: Draft, Needs approval, Sent, Opened, Viewed again, Gone quiet, Accepted or Declined, with its deal. Tabs: All, Needs my approval (SPARK Business), Gone quiet, Accepted, Drafts. New proposal starts one; a row opens it (SPARK Pro).", ["where are all my proposals", "proposal tracking", "did they open my proposal", "which proposals have gone quiet", "list of proposals"]),
  spark_sales_booking_links: T("Send one of your booking pages from a deal; sending it, and the person booking through it, moves the deal to the pipeline step you choose (SPARK Pro).", ["booking link on a deal", "send a booking link"]),
  spark_sales_quiet_alerts: T("When a deal has had no activity for 7 days (or the days you set), its owner is told once and the card says \"Quiet N days\" (SPARK Pro).", ["alert me when a deal goes quiet", "stale deals"]),
  spark_sales_sequences: T("Follow up on a deal or a contact: one of the Sales templates, run in Journeys for that one person, emailing as the deal's owner and stopping when they reply, book or sign (SPARK Pro).", ["follow-up journey on a deal", "follow-up emails that stop on reply", "email sequence on a deal"]),
  spark_sales_click_to_call: T("Call from the deal card or the contact, then log how it went, the next step and notes on the deal (SPARK Pro).", ["call from a deal", "log a sales call"]),
  spark_sales_account_growth: T("Renewal and suggested upsell deals made from your OLIVER customers' plans and history (SPARK Business, with OLIVER).", ["renewal deals", "upsell suggestions"]),
  spark_sales_forecast_reasons: T("Why deals are won and lost, the usual days in each pipeline step, and the open deals that have stalled (SPARK Business).", ["loss reasons", "time in each pipeline step"]),
  spark_sales_proposal_approval: T("A manager approves a rep's proposal before it goes to the customer, or sends it back with a note (SPARK Business).", ["approve proposals before they go out", "proposal approval"]),
  spark_sales_ai_assistant: T("Summarize this deal and Draft my next email on the deal card; uses your AI usage (SPARK Business).", ["AI deal summary", "draft a sales email"]),
  spark_sales_round_robin: T("New deals without an owner go to your reps in turn, skipping anyone away (SPARK Business).", ["round robin", "assign deals in turn"]),

  spark_sales_forecast_by_rep: T("The revenue forecast split by who owns each deal (SPARK Business).", ["forecast by salesperson", "forecast by rep"]),
  forge_catalog: T("Custom software we can build for your business.", ["custom software", "build an app for my business"]),
  oliver_crew_portal_access: T("The crew app: schedule, job offers, status, proof of work and time clock.", ["crew app", "app for my workers"]),

  // 3.9 plan limits (16 Nov 2026). Storage, social networks and posts a month are on (as on production);
  // users and SPARK contacts are switched on by IDA when ready. When a limit is on, adding past it shows a
  // message naming the plan's number and the way up, and a note shows at 80%.
  oliver_included_users: T("How many people on your team can use OLIVER: 1 on Free and Standard, 5 on Pro, 10 on Business, plus any extra users you add. When they are all in use, adding or switching back on a crew member says so: add an extra user on Plan & Pricing (Standard and up) or upgrade. Nobody already on your team is switched off.", ["how many users does my plan have", "why can't I add a crew member", "add more users", "user limit", "extra user"], {
    synonyms: ["seats", "team size", "users included"],
    steps: ["Open Invoicing & Administration > Team > Workers to see who is active.", "Switch off someone who no longer works with you, or open Plan & Pricing.", "On Plan & Pricing, add an extra user or move up a plan, then add the crew member again."],
  }),
  arion_storage: T("How much your website, its pictures and your Media Library may hold: 1 GB on Free, 10 GB on Standard, 50 GB on Pro, 200 GB on Business. When it is full, a new upload says so; delete files you no longer need or upgrade. Nothing you already have is removed, and a note shows when you reach 80%.", ["how much storage do I have", "my storage is full", "why can't I upload a picture", "storage limit", "media library full"], {
    synonyms: ["storage", "space", "file space"],
    steps: ["Open Digital Presence > Creative Studio > Media Studio and delete pictures or videos you no longer use.", "Try the upload again.", "Still full: open Plan & Pricing and move up a plan."],
  }),
  my_brand_social_networks: T("How many social networks you can connect: 1 on Free, Facebook and Instagram on Standard, every network on Pro and Business. Connecting one more than your plan allows says so on Social Channels, with the plan that connects more. Reconnecting a network you already have is always allowed.", ["how many social accounts can I connect", "why can't I connect instagram", "social network limit", "connect another network"], {
    synonyms: ["social channels", "connected accounts"],
  }),
  my_brand_social_posts_month: T("How many social posts you can make a month: 10 on Free, no limit on Standard and up. After the 10th, a new post waits for next month or for ARION Standard; a note shows from the 8th.", ["how many posts can I make", "why can't I post", "post limit", "posts a month"], {
    synonyms: ["monthly posts", "social post limit"],
  }),
  spark_contacts_included: T("How many contacts your SPARK plan holds: 500 on Free; on a paid plan, the contact volume you picked. When they are all in use, adding a contact says so, and an import keeps the rows that fit and tells you how many were not added. Someone already in your contacts is always updated. Free: upgrade to a paid plan; paid: choose a bigger contact volume on Plan & Pricing.", ["how many contacts can I have", "contact limit", "why were some contacts not imported", "my contacts are full", "add more contacts"], {
    synonyms: ["contact volume", "contacts included", "list size"],
    steps: ["Open CRM & Marketing > CRM > Contacts and delete people you no longer need.", "Or open Plan & Pricing and choose a bigger contact volume (Free: a paid plan).", "Import again: people already there are updated, the rest are added."],
  }),
  spark_emails_month: T("How many emails you can send a month: 1,000 on Free; on a paid plan, the email volume you picked. A send that goes past it says how many are left this month: move up a volume or send the rest next month.", ["how many emails can I send", "email limit", "monthly email allowance", "why did my campaign not send"], {
    synonyms: ["email volume", "emails a month"],
  }),
};

/** Router cases that render a page with no catalog row and no menu row, and where they open from. */
export const ROUTER_PAGES: Record<string, { name: string; parent: string; via?: string; answer: string; asks: string[]; synonyms?: string[]; product?: string }> = {
  oliver_customer_import: { name: "Import from another system", parent: "oliver_contacts", via: "Import", answer: "Brings your customers, jobs and invoices across from Wave, Jobber, Housecall Pro or any spreadsheet, with a check before anything is imported. Coming from QuickBooks Online? Its choice there opens Move from QuickBooks, which brings everything in the right order.", asks: ["import my customers", "upload a customer spreadsheet", "import invoices from another system", "import from wave", "import from jobber", "import from housecall pro"], synonyms: ["import customers", "import from another system"], product: "oliver" },
  oliver_workflow_templates: { name: "Office workflow templates", parent: "oliver_automations", via: "Start from a template", answer: "Ready-made office workflows, like making a person a prospect when their booking is confirmed.", asks: ["office workflow templates", "booking confirmed template"], product: "oliver" },
  spark_sender_domains: { name: "Sender domain setup", parent: "spark_senders", via: "Add sender", answer: "Proves your email domain is yours so email can go out from it: the records to add, and Check.", asks: ["verify my email domain", "sender domain records"], product: "spark" },
};
