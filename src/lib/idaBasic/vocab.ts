import { MANAGER_NAMES } from "../managerNames";
// idaBasic/vocab.ts - IDA Basic's domain vocabulary: the thesaurus that makes an
// owner's words and the How To's words meet (Brandon, 16 Nov 2026: "Text analytics
// ... these look ups and whatnot don't need an LLM").
//
// Each concept is one meaning with the ways people say it. A question and every How
// To section go through the same table (idaBasic/text.ts withConcepts), so "unlink my
// LinkedIn" and the section "Steps: disconnect a social channel" share §disconnect and
// §linkedin. Words are written as people type them; text.ts lemmatizes both sides.
//
//   action    what the owner wants to do (connect, disconnect, cancel, close, add ...)
//   object    the thing it is done to (LinkedIn, a bank, a worker, an invoice ...)
//   product   ARION, SPARK, OLIVER, STELLA, ARGUS, FORGE and their rail names
//
// To teach IDA Basic a new way of saying something, add the words here (the miss log,
// idaBasic/misses.ts, lists the questions it could not place). PURE.

export type ConceptKind = "action" | "object" | "product";

export interface Concept {
  id: string;
  kind: ConceptKind;
  /** The ways it is said, as typed. Multi-word phrases are matched whole. */
  words: string[];
  /** Objects only: the How To area its troubleshooting lives in (idaBasic/areas.ts). */
  area?: string;
  /** How the answer names it ("LinkedIn", "your bank"). */
  label?: string;
}

export const CONCEPTS: readonly Concept[] = Object.freeze([
  // -- actions ------------------------------------------------------------------------------
  { id: "disconnect", kind: "action", words: ["disconnect", "unlink", "unhook", "cut ties with", "cut ties", "unconnect", "revoke", "remove the connection", "remove connection", "log out of", "sign out of", "detach", "turn off the connection", "stop it posting", "stop posting to", "disconnected", "unsync", "stop syncing", "stop the sync", "turn off the sync"] },
  { id: "reconnect", kind: "action", words: ["reconnect", "re connect", "connect again", "connect it again", "link again", "relink", "re link", "re authorize", "reauthorize", "expired", "needs to be reconnected", "needs reconnect", "re sync", "resync"] },
  { id: "connect", kind: "action", words: ["connect", "link up", "hook up", "hook in", "integrate", "integration", "sync up", "authorize", "plug in", "tie in", "attach", "link my", "link the", "link a", "link it", "link to", "link our"] },
  { id: "close", kind: "action", words: ["close", "shut down", "shut it down", "terminate", "close out", "leave the platform", "quit", "stop using"] },
  { id: "cancel", kind: "action", words: ["cancel", "end my", "stop paying", "stop the subscription", "stop billing", "unsubscribe from", "get out of", "end the subscription", "end subscription", "end one product"] },
  { id: "delete", kind: "action", words: ["delete", "remove", "get rid of", "erase", "trash", "wipe", "take off", "take out"] },
  // 17 Nov 2026: archiving is not deleting ("jobs archive" was read as delete a job), and deactivating is switching off.
  { id: "archive", kind: "action", words: ["archive", "archived", "unarchive", "un archive"] },
  { id: "invite", kind: "action", words: ["invite", "give access", "give them access", "let my", "share access", "grant access", "add a login", "add user", "add a user"] },
  { id: "add", kind: "action", words: ["add", "create", "new", "make", "start", "set up", "setup", "build", "put in", "enter", "record", "+ add", "+ new"] },
  { id: "change", kind: "action", words: ["change", "edit", "update", "modify", "switch", "rename", "adjust", "move", "fix the", "correct", "set", "take away", "turn into", "convert", "reword", "swap", "replace"] },
  { id: "choose", kind: "action", words: ["choose", "pick", "select", "which page", "which account"] },
  { id: "buy", kind: "action", words: ["buy", "purchase", "sign up for", "subscribe to", "add a product", "get a product"] },
  { id: "upgrade", kind: "action", words: ["upgrade", "downgrade", "move up", "move down", "go up a plan", "go down a plan"] },
  { id: "export", kind: "action", words: ["export", "download", "get a copy", "save as csv", "csv", "excel", "back up", "backup", "get a copy of", "copy of everything", "spreadsheet of"] },
  { id: "import", kind: "action", words: ["import", "upload", "bring in", "bring over", "bring it over", "bring my", "move my", "migrate", "transfer"] },
  { id: "send", kind: "action", words: ["send", "email it", "text it", "mail", "deliver", "resend", "send again"] },
  { id: "pay", kind: "action", words: ["pay", "payment", "charge", "collect", "take a card", "take card", "take payment", "take payments", "card payments", "accept payments", "accept card", "get paid", "deposit"] },
  { id: "refund", kind: "action", words: ["refund", "give money back", "money back", "reverse a charge", "chargeback", "dispute"] },
  { id: "schedule", kind: "action", words: ["schedule", "book", "plan for", "set a time", "calendar", "reschedule", "how do i post", "how to post", "can i post", "i want to post", "post something", "make a post", "write a post", "share on", "publish to"] },
  { id: "publish", kind: "action", words: ["publish", "go live", "make it live", "put it live", "launch", "push live", "unpublish", "push it live", "push my changes live", "make my changes live", "put my changes live", "go live with"] },
  { id: "find", kind: "action", words: ["where is", "where are", "where do i find", "find", "locate", "can not find", "look at", "see my", "view", "open"] },
  { id: "turnon", kind: "action", words: ["turn on", "switch on", "enable", "activate", "start it", "restart", "start it again", "start again", "resume", "reactivate", "switch it on", "turn back on"] },
  { id: "turnoff", kind: "action", words: ["turn off", "switch off", "disable", "pause", "stop it", "mute", "silence", "deactivate", "switch it off", "shut off"] },
  { id: "reset", kind: "action", words: ["reset", "forgot", "forgotten", "recover", "restore", "put back", "undo"] },
  { id: "approve", kind: "action", words: ["approve", "approval", "sign off", "ok it", "okay it", "accept"] },
  { id: "assign", kind: "action", words: ["assign", "dispatch", "give the job to", "send a worker", "send the crew"] },
  { id: "clear", kind: "action", words: ["clear", "clear out", "go through", "sort out", "categorize", "categorise", "work through"] },
  { id: "print", kind: "action", words: ["print", "pdf", "printout"] },

  // -- objects ------------------------------------------------------------------------------
  { id: "linkedin", kind: "object", area: "social", label: "LinkedIn", words: ["linkedin", "linked in", "linkdin", "linkden", "linkedn", "linked-in"] },
  { id: "facebook", kind: "object", area: "social", label: "Facebook", words: ["facebook", "fb", "face book", "meta page", "facebook page"] },
  { id: "instagram", kind: "object", area: "social", label: "Instagram", words: ["instagram", "insta", "ig", "instagram account"] },
  { id: "tiktok", kind: "object", area: "social", label: "TikTok", words: ["tiktok", "tik tok"] },
  { id: "youtube", kind: "object", area: "social", label: "YouTube", words: ["youtube", "you tube"] },
  { id: "xnet", kind: "object", area: "social", label: "X", words: ["twitter", "x.com", "x account", "tweet"] },
  { id: "social", kind: "object", area: "social", label: "your social channels", words: ["social", "social media", "social channel", "social channels", "social account", "social accounts", "social network", "social hub", "social post", "social posts", "channel", "channels", "my posts", "post", "posts"] },
  { id: "gbp", kind: "object", area: "website", label: "Google Business Profile", words: ["google business", "google business profile", "google my business", "gbp", "google listing", "google maps listing", "business profile on google", "google profile", "google business listing", "my google listing"] },
  { id: "google", kind: "object", area: "connections", label: "Google", words: ["google", "google analytics", "search console", "ga4", "gmail"] },
  { id: "bank", kind: "object", area: "bank", label: "your bank", words: ["the inbox", "ledger inbox", "bank", "bank account", "banks", "bank feed", "credit card account", "card account", "plaid", "checking account", "savings account", "bank and card accounts", "bank sync", "bank lines", "transactions coming in", "bank connection", "bank feeds", "card feed", "bank line", "bank transactions"] },
  { id: "stripe", kind: "object", area: "payments", label: "Stripe", words: ["stripe", "stripe account", "card processing", "merchant account", "payment processor", "stripe connect", "card reader"] },
  // 18 Nov 2026 (Move from QuickBooks, approved): moving the books over is a job of its own, not the
  // QuickBooks connection; and a carried-over invoice's reminders are not a tax-filing reminder.
  { id: "appversions", kind: "object", area: "appversions", label: "your crew app version", words: ["crew app version", "app version", "staffing version", "on-site version", "front desk version", "customer app template", "your apps"] },
  { id: "frontdesk", kind: "object", area: "frontdesk", label: "the front desk tablet", words: ["front desk", "front desk tablet", "counter tablet", "staff pin", "pin pad", "check-in board", "lobby form", "lobby tablet"] },
  { id: "coverage", kind: "object", area: "coverage", label: "filling a shift", words: ["filling a shift", "fill a shift", "fill the shift", "called off", "call-off", "call off", "open shift", "shift offer", "coverage board"] },
  // 19 Nov 2026 (home address and qualifications on the team member): the fill list words.
  { id: "qualification", kind: "object", area: "coverage", label: "qualifications on the fill list", words: ["qualification", "qualifications", "not qualified", "expired license", "expired qualification", "license expired", "certification expired", "distance not on file", "starting address"] },
  { id: "qbomove", kind: "object", area: "qbomove", label: "moving from QuickBooks", words: ["move from quickbooks", "moving from quickbooks", "move my books", "switch from quickbooks", "switching from quickbooks", "leave quickbooks", "carried over", "carried-over", "had not cleared", "not cleared", "uncleared"] },
  { id: "quickbooks", kind: "object", area: "connections", label: "QuickBooks", words: ["quickbooks", "quick books", "qbo", "intuit", "quickbooks online", "quick books online"] },
  // A person's own profile (name, sign-in) is not the Business Profile, the Brand kit or the Google Business Profile.
  // "how do I update my profile" was answered with the business's address and phone (Brandon, 17 Nov 2026).
  { id: "myprofile", kind: "object", area: "signin", label: "your own profile", words: ["my profile", "my own profile", "own profile", "personal profile", "user profile", "profile", "my name", "my own name", "my first name", "my last name", "display name", "profile picture", "profile photo", "avatar", "account settings", "my email address", "my login email", "sign in email", "sign-in email", "my job title", "my title", "photo of me", "picture of me", "my headshot", "headshot", "my own details", "my personal details", "my personal info"] },
  { id: "bizprofile", kind: "object", area: "account", label: "your Business Profile", words: ["business profile", "company profile", "business info", "business information", "business details", "company info", "company details", "business address", "company address", "business phone", "business name", "legal name", "your business page"] },
  { id: "idabill", kind: "object", area: "account", label: "your bill from us", words: ["my bill", "bill from you", "bill from ida", "my ida bill", "billing", "billing info", "billing details", "card on file", "payment method", "what i pay", "what am i paying", "invoice from you", "receipt for my subscription", "billing history", "invoice history", "bill from us", "bills from us", "from you guys", "invoice for my subscription", "invoices for my subscription", "receipts for my subscription", "receipts for the subscription", "subscription invoice", "subscription receipt", "what you charge me", "what do you charge me", "charged me", "my card on file", "change my card", "update my card"] },
  { id: "account", kind: "object", area: "account", label: "your account", words: ["account", "my account", "the account", "whole account", "entire account", "ida account", "platform account"] },
  // 17 Nov 2026 (add-ons walk, step 1): "how do I buy an add-on" was read as the verb "add" with no object
  // and answered "Buy HESTIA on the pricing page". An add-on is its own thing.
  { id: "addon", kind: "object", area: "account", label: "add-ons", words: ["add-on", "add-ons", "addon", "addons", "add on", "add ons", "extra user", "extra users", "extra website", "extra websites", "extra storage", "extra mailbox", "extra sender", "another user seat", "user seat", "user seats", "more seats", "more storage", "more users"] },
  { id: "plan", kind: "object", area: "account", label: "your plan", words: ["plan", "plans", "subscription", "subscriptions", "tier", "pricing", "membership", "package"] },
  { id: "team", kind: "object", area: "account", label: "your team", words: ["team member", "team members", "teammate", "teammates", "user", "users", "login for", "staff login", "office manager", "my assistant", "my partner", "accountant", "bookkeeper", "role", "roles", "permissions", "access", "their access", "someone access", "team access", "invitation", "invitations", "pending invite", "admin user", "read only", "read-only", "view only", "view-only", "what can they see"] },
  { id: "idaperm", kind: "object", area: "ida", label: "what IDA may do", words: ["what ida may do", "ida may do", "what ida can do", "ida permissions", "allow ida", "let ida"] },
  { id: "businessgroup", kind: "object", area: "businesses", label: "your businesses", words: ["switch business", "switch businesses", "another business", "other business", "business group", "second business", "business picker", "my group", "your group", "to the group", "all businesses", "my other business", "second company", "another company", "sister company", "sister companies", "other company", "my other company", "second llc", "both my businesses", "two businesses", "my two businesses"] },
  { id: "worker", kind: "object", area: "jobs", label: "a worker", words: ["worker", "workers", "crew", "crew member", "crew members", "technician", "tech", "techs", "employee", "employees", "contractor", "contractors", "helper", "laborer", "field worker", "subcontractor", "my guys", "my crew", "the crew", "field tech", "field techs"] },
  // A customer's subscription (Invoicing > Billing > Subscriptions, a recurring invoice) is not the owner's own plan.
  { id: "custsub", kind: "object", area: "payments", label: "a customer's subscription", words: ["customer subscription", "customer subscriptions", "customer's subscription", "customers subscription", "client subscription", "recurring invoice", "recurring invoices", "recurring billing", "recurring charge", "recurring payment", "recurring payments", "bill on a schedule", "bill every month", "auto bill", "autobill", "subscriptions page"] },
  { id: "invoice", kind: "object", area: "payments", label: "invoices", words: ["invoice", "invoices", "bill a customer", "bill the customer", "bill my customer", "billing a customer", "receipt for a customer", "bill for a job", "invoice a job"] },
  { id: "quote", kind: "object", area: "payments", label: "quotes", words: ["quote", "quotes", "estimate", "estimates", "bid", "bids"] },
  { id: "proposal", kind: "object", area: "payments", label: "proposals", words: ["proposal", "proposals"] },
  { id: "job", kind: "object", area: "jobs", label: "jobs", words: ["job", "jobs", "work order", "work orders", "appointment", "appointments", "visit", "visits", "service call", "schedule board", "job board", "dispatch"] },
  { id: "payment", kind: "object", area: "payments", label: "payments", words: ["payment link", "card payment", "money coming in", "get paid"] },
  // 18 Nov 2026 (pricing v12.75): the payment fee questions land on the How To's "What each card payment costs".
  { id: "fee", kind: "object", area: "payments", label: "payment fees", words: ["fee", "fees", "processing fee", "processing fees", "payment fee", "payment fees", "card fee", "card fees", "how much do you take", "percent do you take", "stripe charge", "stripe's fee"] },
  { id: "payout", kind: "object", area: "payments", label: "payouts", words: ["payout", "payouts", "deposit to my bank", "paid out", "money to my bank", "transfer to my bank", "payouts page", "money hit my bank", "money hits my bank", "money in my bank", "get my money", "when do i get paid out", "when do i get my money"] },
  { id: "contact", kind: "object", area: "crm", label: "contacts", words: ["contact", "contacts", "customer", "customers", "client", "clients", "person", "people", "customer list", "customer record", "client record"] },
  { id: "company", kind: "object", area: "crm", label: "companies", words: ["company", "companies", "organization", "organisation", "account record"] },
  { id: "campaign", kind: "object", area: "email", label: "email campaigns", words: ["campaign", "campaigns", "email blast", "mass email", "bulk email", "email marketing", "emails", "email", "email campaign", "text campaign", "sms campaign"] },
  // D-NEWSLETTER-TO-STUDIO-SITE (17 Nov 2026): a newsletter is its own job (Newsletter Studio), with its own troubles (the website half).
  { id: "newsletter", kind: "object", area: "newsletter", label: "your newsletter", words: ["newsletter", "newsletters", "newsletter issue", "newsletter issues", "newsletter studio"] },
  // The cold email SENDER (Settings > SPARK > Senders > Sending domain for Cold Emails) is not cold LEADS, not the
  // Email Sender Domain page (your everyday marketing email), not your website's domain and not a business mailbox.
  // Brandon, 17 Nov 2026: "where do I set up my cold sending domain for leads" was answered with the cold leads cleanup.
  { id: "coldsender", kind: "object", area: "leads", label: "your cold email sender", words: ["cold sending domain", "cold email sender", "cold sender", "cold email domain", "cold domain", "cold sending", "sending domain for cold emails", "sending domain for cold email", "sending domain", "cold email", "cold emails", "cold emailing", "cold outreach", "cold mailbox", "cold mailboxes", "sending mailbox", "sending mailboxes", "cold email mailbox", "cold email mailboxes", "warm up", "warmup", "warming up", "sends left today", "sends left", "daily cap on cold email", "cold email limit", "cold email cap", "how many cold emails"] },
  { id: "leadjourney", kind: "object", area: "leads", label: "your Lead Journey", words: ["lead journey", "journey emails", "email 1", "email 2a", "email 2b", "lead gen setup", "set up lead gen", "lead gen walkthrough"] },
  { id: "senderdomain", kind: "object", area: "email", label: "your Email Sender Domain", words: ["email sender domain", "sender domain", "sender domains", "email domain", "send from my own domain", "send from my domain", "email from my own domain", "email from my domain", "spf", "dkim", "dmarc", "platform default", "verify my domain", "verify my email domain"] },
  { id: "mailbox", kind: "object", area: "website", label: "your business mailboxes", words: ["mailbox", "mailboxes", "business mailbox", "business mailboxes", "business email address", "business email addresses", "email account", "email accounts", "webmail", "mail app", "inbox on my domain", "email address on my domain"] },
  { id: "domain", kind: "object", area: "website", label: "your website's domain", words: ["domain", "domains", "domain name", "domain names", "website domain", "custom domain", "my own domain", "web address", "dns", "dns record", "dns records", "nameserver", "nameservers", "ssl", "certificate"] },
  { id: "sender", kind: "object", area: "email", label: "your sender", words: ["sender", "senders", "from address", "from name", "sending address", "reply to", "reply-to", "add sender", "default sender"] },
  { id: "textmsg", kind: "object", area: "texting", label: "texting", words: ["text message", "text messages", "sms", "texting", "texts", "phone number", "business number", "10dlc", "carrier registration"] },
  // 26 Nov 2026: Website Studio's Off-canvas, Posts carousel, Product cards, Product line items, Custom field and Login widgets, and a Carousel's slides.
  { id: "pagewidget", kind: "object", area: "pagewidgets", label: "a widget on your page", words: ["off-canvas", "off canvas", "offcanvas", "side panel", "slide out panel", "slide-out panel", "posts carousel", "loop carousel", "carousel slide", "carousel slides", "slide of my carousel", "my carousel", "product cards", "product card widget", "product line items", "line items widget", "add from my shop", "custom field widget", "fill from my business details", "login widget", "login box", "sign in box", "use my customer app",
    // 26 Nov 2026 (ported from the older builder): Book now, OLIVER invoice, Pay button, Text path, Table of contents, Hotspot, Price list, Facebook page and embed, Sitemap, Author box, Post navigation.
    "book now button", "book now widget", "use my booking page", "oliver invoice widget", "invoice card", "pay button", "buy now button", "pick from my shop", "text path", "table of contents widget", "hotspot", "hotspot widget", "price list widget", "facebook page widget", "facebook embed", "sitemap widget", "author box", "post navigation"] },
  { id: "website", kind: "object", area: "website", label: "your website", words: ["website", "web site", "site", "web page", "webpage", "homepage", "home page", "my site", "webpage", "web pages", "website page", "website pages"] },
  { id: "landing", kind: "object", area: "website", label: "landing pages", words: ["landing page", "landing pages"] },
  { id: "header", kind: "object", area: "website", label: "headers and footers", words: ["header", "footer", "headers", "footers", "headers and footers", "menu bar"] },
  { id: "comments", kind: "object", area: "website", label: "comments", words: ["comment", "comments", "commenting"] },
  { id: "postquery", kind: "object", area: "postquery", label: "which posts a page shows", words: ["which posts", "which categories", "which tags", "wrong posts", "posts from another", "new category", "new categories", "leave out", "leave a category out", "leave it out", "include categories", "include a category", "include tags", "include a tag", "exclude a category", "exclude categories", "exclude a tag", "show posts from", "fill from", "posts query", "query section"] },
  { id: "filterbar", kind: "object", area: "filterbar", label: "your blog's filter bar", words: ["filter bar", "blog filter", "category filter", "categories filter", "topic filter", "filter tabs", "category tabs", "categories tabs", "topic tabs", "tabs by topic", "filter by topic", "filter by category", "more topics"] },
  // D-SCHEDULED-POSTS-WORDPRESS-ONLY (20 Nov 2026): a Website Studio website publishes itself when a scheduled post's time comes.
  { id: "scheduledposts", kind: "object", area: "scheduled", label: "scheduled posts", words: ["scheduled blog post", "scheduled blog posts", "scheduler for posts", "schedule my blog posts", "schedule my blog post", "schedule them to be published", "scheduled to be published", "blog post did not go live", "blog post didn't go live", "post did not go live", "post didn't go live", "did not publish at its time", "didn't publish at its time", "go live by itself", "goes live by itself", "publish by itself", "publishes by itself", "scheduled posts switch", "scheduled post could not be put on your website"] },
  { id: "blog", kind: "object", area: "website", label: "blog posts", words: ["blog", "blog post", "blog posts", "article", "articles"] },
  // A website post's categories and tags (D-ASK-IDA-POST-CATEGORY-MISROUTE, 17 Nov 2026). The words alone also
  // mean a contact's tags or a bank line's category, so a question keeps this object only when it is about
  // posts or the website (engine.ts understand, POST_TERM_CONTEXT).
  { id: "postterm", kind: "object", area: "posts", label: "a post's categories and tags", words: ["post category", "post categories", "post tag", "post tags", "category", "categories", "tag", "tags", "tagged", "recategorize", "re categorize"] },
  { id: "workflow", kind: "object", area: "workflows", label: "workflows", words: ["workflow", "workflows", "journey", "journeys", "automation", "automations", "sequence", "drip", "flow"] },
  { id: "report", kind: "object", area: "reports", label: "reports", words: ["report", "reports", "profit and loss", "p and l", "pnl", "p l", "balance sheet", "cash flow", "dashboard", "insights", "numbers", "reporting"] },
  { id: "tax1099", kind: "object", area: "bank", label: "1099s", words: ["1099", "w9", "tax form", "tax forms", "contractor tax", "tin", "taxpayer id", "ein"] },
  { id: "lead", kind: "object", area: "leads", label: "leads", words: ["lead", "leads", "lead run", "lead search", "find leads", "lead gen", "lead generation", "prospects", "prospecting", "lead inbox", "lead source", "lead sources", "saved search", "saved searches"] },
  { id: "booking", kind: "object", area: "portal", label: "booking and the customer portal", words: ["booking", "booking page", "online booking", "book online", "customer portal", "portal", "the portal", "book now button", "book now", "booking form", "booking link", "customer app", "crew app", "crew portal"] },
  { id: "review", kind: "object", area: "listings", label: "reviews", words: ["review", "reviews", "rating", "ratings", "reputation", "google review", "google reviews", "star rating"] },
  { id: "password", kind: "object", area: "signin", label: "signing in", words: ["password", "sign in", "signin", "log in", "login", "logging in", "signing in", "two factor", "2fa", "verification code", "locked out", "sign out", "signout", "log out", "logout", "signed out", "logged out", "sign-in", "still there", "password reset", "reset email", "reset link", "log off", "logoff", "logging off", "sign me out", "log me out", "locked out of my account", "two step", "two-step"] },
  { id: "notification", kind: "object", area: "account", label: "notifications", words: ["notification", "notifications", "alerts", "push", "phone alerts", "app notifications", "push notification", "push notifications", "notify me", "alert me"] },
  // A client's Consulting (17 Nov 2026, the approved client mockup): the work an agency does for them. Before
  // "project" (Ask IDA's chat projects), so "my consulting project" troubles are consulting's.
  { id: "consulting", kind: "object", area: "consulting", label: "your consulting work", words: ["consulting", "my agency", "service request", "service requests", "deliverable", "deliverables", "intake form", "questionnaire", "change request", "managed consulting"] },
  { id: "project", kind: "object", area: "ida", label: "projects", words: ["project", "projects", "chat folder", "folder for chats"] },
  { id: "ticket", kind: "object", area: "general", label: "a support ticket", words: ["support ticket", "ticket", "support", "help desk", "talk to someone", "talk to a person", "contact support", "customer service"] },
  // 16 Nov 2026: IDA Learning (one switch, on by default) and the warning before work goes automatic.
  { id: "idalearning", kind: "object", area: "learning", label: "IDA Learning", words: ["ida learning", "ida learn", "ida learns", "learning", "learn from my business", "learns from my business", "learn from my data", "train on my content", "training on my content", "ai training", "help improve ida", "opt out of learning"] },
  // 17 Nov 2026: IDA Ultra's Profit Analyst (Ledger & Reporting > Insights > Profit plan): what each kind of job really earns.
  { id: "profitplan", kind: "object", area: "profitplan", label: `your ${MANAGER_NAMES.stella.plan}`, words: ["profit plan", "profit analyst", "financial strategy", "finance manager", "most profitable kind of job", "most profitable kind of work", "most profitable job", "most profitable service", "kind of job", "kinds of job", "kind of work", "job type", "job types", "profit per hour", "profit per job", "lose money after", "losing money after", "lose money on", "after all the work", "really earn", "pay best for the work"] },
  // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): a consultant's own IDA in a client's business,
  // and the client owner approving what the consultant's IDA sent them.
  { id: "inclient", kind: "object", area: "inclient", label: "your IDA in a client's business", words: ["client's business", "clients business", "client business", "my client's crew", "my clients crew", "client's crew", "clients crew", "sent the owner for approval", "sent to the owner for approval"] },
  { id: "consultantwork", kind: "object", area: "consultantwork", label: "your consultant's request", words: ["my consultant asked", "consultant asked ida", "consultant's request", "consultants request", "my consultant needs my ok", "consultant needs my ok", "from my consultant", "what my consultant asked"] },
  // 18 Nov 2026: the Strategic Business Plan (Ask IDA > Strategic Business Plan), run by the IDA Business Manager.
  // 19 Nov 2026: FORGE Plan & Pricing on HESTIA (HESTIA > Settings > Plan & Pricing).
  // 19 Nov 2026 (IDA does the work by level): "IDA keeps saying doing the work is IDA Advanced".
  { id: "idalevel", kind: "object", area: "idalevel", label: "getting IDA to do the work", words: ["doing the work is ida advanced", "the work is ida advanced", "ida to do the work", "ida do the work", "ida level", "ida levels", "ida only answers"] },
  { id: "hestiaplan", kind: "object", area: "hestiaplan", label: "your HESTIA plan", words: ["hestia plan", "my hestia plan", "hestia pro", "hestia premium", "hestia standard", "upgrade hestia", "see hestia plans", "forge plan", "forge plans", "forge plan and pricing", "hestia staff users", "hestia extra staff users"] },
  { id: "businessplan", kind: "object", area: "businessplan", label: "your Strategic Business Plan", words: ["strategic business plan", "business plan", "my plan for next year", "plan for next year", "plan for 2027", "my plan for 2027", "ida business manager", "business manager", "actionable plan", "what do we do next year"] },
  { id: "automaticmode", kind: "object", area: "automatic", label: "turning on automatic", words: ["turn on automatic", "turning on automatic", "turn on anyway", "keep reviewing", "go automatic", "automatic mode", "ida ai can make mistakes"] },
  { id: "data", kind: "object", area: "account", label: "your data", words: ["my data", "all my data", "data export", "data", "information", "copy of my data", "everything i have"] },
  // What IDA did (Settings > IDA > What IDA did) is IDA's own log, not the books' Audit Log or Invoicing's Activity Log.
  { id: "idalog", kind: "object", area: "ida", label: "what IDA did", words: ["what ida did", "what did ida do", "what has ida done", "ida actions", "ida action", "log of ida", "ida log", "ida history", "what ida has done", "everything ida did"] },
  { id: "chat", kind: "object", area: "ida", label: "Ask IDA", words: ["ask ida", "this chat", "chat bubble", "ida basic", "ida advanced", "ida answer", "your answer", "the answer", "that answer", "by asking", "asking ida", "ask ida to"] },
  { id: "logo", kind: "object", area: "website", label: "your logo", words: ["logo", "logos"] },
  { id: "brandkit", kind: "object", area: "website", label: "your brand", words: ["brand colors", "brand colours", "brand kit", "fonts", "brand", "colors", "colours", "typography"] },
  { id: "app", kind: "object", area: "account", label: "the app", words: ["the app", "mobile app", "phone app", "install the app", "desktop app"] },
  // -- 16 Nov 2026 (D-HELP-COVERAGE-ALL-SCREENS): the things on the screens the first vocabulary left out --------------
  // 17 Nov 2026: more things with their own page that owners name in their own words.
  { id: "unsub", kind: "object", area: "email", label: "unsubscribes", words: ["unsubscribe", "unsubscribed", "unsubscribes", "resubscribe", "re subscribe", "opt out", "opted out", "opt in", "stop emailing", "do not email", "never emailed", "suppression list", "suppressed"] },
  { id: "conversation", kind: "object", area: "texting", label: "Conversations", words: ["conversation", "conversations", "reply to a text", "text back", "text someone back", "answer a text", "two way texting", "two-way texting", "message thread"] },
  { id: "vendor", kind: "object", area: "books", label: "vendors", words: ["vendor", "vendors", "supplier", "suppliers", "who i buy from", "payee", "payees"] },
  { id: "deal", kind: "object", area: "crm", label: "deals", words: ["deal", "deals", "pipeline", "pipelines", "sales pipeline", "opportunity", "opportunities", "deal stage", "deal stages", "sale i am working on"] },
  { id: "redirect", kind: "object", area: "website", label: "redirects", words: ["redirect", "redirects", "404", "404s", "page not found", "broken link", "broken links", "dead link", "dead links"] },
  { id: "backup", kind: "object", area: "website", label: "backups", words: ["backups", "website backup", "website backups", "restore point", "config backup"] },
  { id: "seo", kind: "object", area: "listings", label: "SEO", words: ["seo", "keyword", "keywords", "ranking", "rankings", "search performance", "site audit", "backlink", "backlinks", "search engine"] },
  { id: "analytics", kind: "object", area: "listings", label: "website analytics", words: ["analytics", "website analytics", "site traffic", "traffic", "visitors", "page views", "pageviews", "site speed", "bounce rate", "conversions"] },
  // 7 Dec 2026 (STELLA Payroll plans): running payroll in IDA is its own job with its own troubleshooting, not the books area
  // (Payroll runs imported from a payroll service stay "payroll").
  { id: "stellapayroll", kind: "object", area: "stellapayroll", label: "STELLA Payroll", words: ["stella payroll", "approve payroll", "approving payroll", "payroll checker", "form 8655", "next-day pay", "next-day deposits", "next-day deposit", "same-day pay", "same-day deposits", "payroll reserve", "payroll plan", "extra check", "final pay", "bank for payroll", "payroll bank", "payroll setup", "govconnectiowa", "myiowaui", "payroll review"] },
  // 7 Dec 2026 (STELLA Payroll paid time off, D13 + D17): answering a request (OLIVER > Team) is its own job, apart from the
  // rules, paid holidays and balances (STELLA > Payroll > Time off).
  { id: "timeoffrequest", kind: "object", area: "timeoffrequests", label: "time off requests", words: ["time off request", "time off requests", "approve time off", "approving time off", "approve a vacation request", "vacation request", "vacation requests", "day off request", "request for time off", "who's off", "whos off", "book anyway", "decline time off", "say no to time off"] },
  { id: "timeoff", kind: "object", area: "timeoff", label: "time off", words: ["time off", "paid time off", "pto", "vacation hours", "vacation balance", "vacation policy", "sick time", "sick leave", "sick days", "paid holiday", "paid holidays", "holiday pay", "time off balance", "time off balances", "time off rule", "time off rules", "accrue", "accrual", "carry over", "carries over"] },
  { id: "payroll", kind: "object", area: "books", label: "payroll", words: ["payroll", "payroll run", "payroll runs", "pay estimate", "pay period", "paycheck", "paychecks", "pay stub", "gusto", "adp", "paychex", "overtime"] },
  { id: "timezone", kind: "object", area: "account", label: "your time zone", words: ["time zone", "timezone", "time zones"] },
  { id: "tour", kind: "object", area: "general", label: "tours and tutorials", words: ["tour", "tours", "tutorial", "tutorials", "walkthrough", "walkthroughs", "self guided", "onboarding", "how to videos"] },
  { id: "list", kind: "object", area: "crm", label: "lists", words: ["list", "lists", "mailing list", "email list", "static list", "lists of contacts"] },
  { id: "segment", kind: "object", area: "crm", label: "segments", words: ["segment", "segments", "smart list", "dynamic list", "audience rule"] },
  // A website's newsletter sign-up (the Posts block's Subscribe bar), D-SUBSCRIBE-REDIRECT-API-HOST 17 Nov 2026.
  { id: "signupform", kind: "object", area: "signup", label: "website sign-up forms", words: ["website sign up form", "website signup form", "website sign up", "subscribe box", "subscribe bar", "subscribe form", "subscribe button", "newsletter sign up", "newsletter sign ups", "newsletter signup", "newsletter signups", "signed up for my newsletter", "sign ups", "signups"] },
  { id: "form", kind: "object", area: "forms", label: "forms", words: ["form", "forms", "web form", "lead form", "contact form", "sign up form", "signup form"] },
  { id: "qrcode", kind: "object", area: "forms", label: "QR codes", words: ["qr code", "qr codes", "qr", "scan code"] },
  { id: "survey", kind: "object", area: "forms", label: "surveys", words: ["survey", "surveys", "nps", "csat", "net promoter", "customer feedback", "how did we do", "nps survey", "nps surveys", "nps schedule", "nps schedules"] },
  { id: "referral", kind: "object", area: "forms", label: "referrals", words: ["referral", "referrals", "referral program", "refer a friend"] },
  { id: "anomaly", kind: "object", area: "reports", label: "anomaly alerts", words: ["anomaly", "anomaly alert", "anomaly alerts", "anomaly rule", "metric drops", "number drops", "unusual change"] },
  { id: "emailtemplate", kind: "object", area: "email", label: "email templates", words: ["email template", "email templates", "text template", "sms template", "sms templates", "message template", "message templates"] },
  { id: "task", kind: "object", area: "workflows", label: "tasks", words: ["task", "tasks", "journey task", "journey tasks"] },
  { id: "territory", kind: "object", area: "leads", label: "territories", words: ["territory", "territories", "sales territory", "service area for leads"] },
  { id: "signature", kind: "object", area: "email", label: "email signatures", words: ["signature", "signatures", "email signature", "sign off block"] },
  { id: "customfield", kind: "object", area: "crm", label: "custom fields", words: ["custom field", "custom fields", "own field", "my own field", "merge field", "merge fields", "merge tag", "merge tags"] },
  { id: "product", kind: "object", area: "catalog", label: "products and services you sell", words: ["product", "products", "service catalog", "catalog", "price", "prices", "price list", "a service", "my services", "services i sell"] },
  { id: "coupon", kind: "object", area: "catalog", label: "coupons", words: ["coupon", "coupons", "discount code", "promo code", "discount"] },
  { id: "shipping", kind: "object", area: "catalog", label: "shipping rates", words: ["shipping rate", "shipping rates", "shipping", "delivery fee"] },
  { id: "servicecategory", kind: "object", area: "catalog", label: "service categories", words: ["service category", "service categories", "category for my services"] },
  { id: "location", kind: "object", area: "account", label: "locations", words: ["location", "locations", "branch", "branches", "second location", "another location"] },
  { id: "address", kind: "object", area: "crm", label: "service addresses", words: ["service address", "service addresses", "job address", "customer address", "job site"] },
  { id: "lineitem", kind: "object", area: "payments", label: "lines and milestones", words: ["line item", "line items", "priced line", "another line", "milestone", "milestones", "payment milestones", "payments in stages", "split into payments"] },
  { id: "writeoff", kind: "object", area: "payments", label: "write-offs and voids", words: ["write off", "writeoff", "written off", "uncollectible", "bad debt", "void", "void an invoice"] },
  { id: "reschedule", kind: "object", area: "jobs", label: "reschedule requests", words: ["reschedule request", "reschedule requests", "reschedule queue", "time change request", "change a visit time", "move a job", "move a visit"] },
  { id: "calendar", kind: "object", area: "jobs", label: "calendar sync", words: ["google calendar", "outlook calendar", "apple calendar", "calendar sync", "calendar feed", "subscribe to a calendar", "my calendar", "calendar connection", "ical", "ics", "calendar link"] },
  { id: "bill", kind: "object", area: "books", label: "bills you owe", words: ["supplier bill", "vendor bill", "bills i owe", "bill i owe", "bill from my supplier", "a bill", "bills", "accounts payable", "pay a bill"] },
  { id: "asset", kind: "object", area: "books", label: "assets", words: ["fixed asset", "fixed assets", "asset", "assets", "depreciation", "depreciate", "equipment", "vehicle", "truck"] },
  { id: "budget", kind: "object", area: "books", label: "budgets", words: ["budget", "budgets", "spending plan", "plan what i will spend", "forecast spending"] },
  { id: "journal", kind: "object", area: "books", label: "journal entries", words: ["journal entry", "journal entries", "journal", "manual entry", "debits and credits"] },
  { id: "reconcile", kind: "object", area: "books", label: "reconciling", words: ["reconcile", "reconciling", "reconciliation", "reconciliations", "match my statement", "statement balance", "reconcile my bank", "balance my books"] },
  { id: "reminder", kind: "object", area: "books", label: "filing reminders", words: ["reminder", "reminders", "filing reminder", "tax filing", "license renewal", "renewal date"] },
  { id: "txtag", kind: "object", area: "books", label: "transaction tags", words: ["transaction tag", "transaction tags", "tag a transaction", "tag to a transaction", "tag on a transaction", "tags on transactions"] },
  { id: "coa", kind: "object", area: "books", label: "your chart of accounts", words: ["chart of accounts", "coa", "list of accounts"] },
  { id: "salestax", kind: "object", area: "books", label: "sales tax rates", words: ["sales tax", "tax rate", "tax rates"] },
  { id: "competitor", kind: "object", area: "listings", label: "competitors", words: ["competitor", "competitors", "competition", "rivals", "ai search", "ai prompt", "ai prompts"] },
  { id: "plugin", kind: "object", area: "website", label: "the plugin", words: ["plugin", "the plugin", "wordpress plugin"] },
  { id: "staging", kind: "object", area: "website", label: "earlier versions of your site", words: ["earlier version", "previous version", "older version", "publish history", "roll back", "go back to an earlier"] },
  { id: "trash", kind: "object", area: "website", label: "the trash", words: ["trash", "move to trash", "bulk actions"] },
  { id: "voice", kind: "object", area: "studio", label: "your voice profile", words: ["voice", "voice profile", "brand voice", "tone", "tone of voice", "how my writing sounds"] },
  { id: "design", kind: "object", area: "studio", label: "Canvas designs", words: ["design", "designs", "canvas", "canvas studio", "new canvas"] },
  { id: "picture", kind: "object", area: "studio", label: "pictures and videos", words: ["picture", "pictures", "photo", "photos", "image", "images", "video", "videos", "media studio", "media library"] },
  { id: "webhook", kind: "object", area: "api", label: "webhooks", words: ["webhook", "webhooks", "web hook", "callback url", "another system", "other system", "outside system"] },
  { id: "apiaccess", kind: "object", area: "api", label: "keys for other systems", words: ["api", "apis", "integration key", "integration keys", "developer key", "access token", "secret key"] },
  { id: "agent", kind: "object", area: "workflows", label: "agents", words: ["agent", "agents", "ida agent", "the agent"] },
  { id: "expense", kind: "object", area: "bank", label: "expenses", words: ["expense", "expenses", "receipt", "receipts", "mileage", "spending"] },

  // -- products (the rail's names too) ------------------------------------------------------
  { id: "arion", kind: "product", label: "Digital Presence (ARION)", words: ["arion", "digital presence"] },
  { id: "spark", kind: "product", label: "CRM & Marketing (SPARK)", words: ["spark", "crm and marketing", "crm", "the crm", "marketing"] },
  { id: "oliver", kind: "product", label: "Invoicing & Administration (OLIVER)", words: ["oliver", "invoicing and administration"] },
  { id: "stella", kind: "product", label: "Ledger & Reporting (STELLA)", words: ["stella", "ledger and reporting", "ledger", "bookkeeping", "books"] },
  { id: "argus", kind: "product", label: "Automations & Integrations (ARGUS)", words: ["argus"] },
  { id: "forge", kind: "product", label: "Custom Software (FORGE)", words: ["forge", "custom software", "custom reports"] },
] as Concept[]);

export const CONCEPT_BY_ID: ReadonlyMap<string, Concept> = new Map(CONCEPTS.map((c) => [c.id, c]));

export const ACTION_IDS: ReadonlySet<string> = new Set(CONCEPTS.filter((c) => c.kind === "action").map((c) => c.id));
export const OBJECT_IDS: ReadonlySet<string> = new Set(CONCEPTS.filter((c) => c.kind === "object").map((c) => c.id));
export const PRODUCT_IDS: ReadonlySet<string> = new Set(CONCEPTS.filter((c) => c.kind === "product").map((c) => c.id));

/** The social networks a channel answer reads the live state of. */
export const NETWORK_OBJECTS: ReadonlySet<string> = new Set(["linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet"]);

/** Actions that are the same job said two ways (a section about one answers the other). */
export const ACTION_FAMILY: Readonly<Record<string, string>> = Object.freeze({
  close: "end", cancel: "end", upgrade: "change", change: "change", invite: "invite", add: "add",
});

/** The family an action belongs to ("upgrade" is a change; "close" and "cancel" both end something). */
export function familyOf(action: string | null | undefined): string | null {
  return action ? ACTION_FAMILY[action] || action : null;
}

/**
 * The action as the How To names it, given the thing it is done to: deleting, cancelling
 * or ending the ACCOUNT is closing it; deleting or closing a PLAN is cancelling it;
 * removing a bank, a network or Stripe is disconnecting it; adding one is connecting it.
 */
export function canonicalAction(action: string | null | undefined, objects: readonly string[]): string | null {
  if (!action) return null;
  const has = (o: string) => objects.includes(o);
  if (has("account") && !has("bank") && !has("team") && !NETWORK_OBJECTS_LIST.some(has) && (action === "delete" || action === "cancel" || action === "close")) return "close";
  if (has("plan") && (action === "delete" || action === "close")) return "cancel";
  if ((has("bank") || has("stripe") || has("quickbooks") || has("google") || has("gbp") || has("calendar") || NETWORK_OBJECTS_LIST.some(has) || has("social")) && (action === "delete" || action === "turnoff" || action === "close")) return "disconnect";
  if ((has("bank") || has("stripe") || has("quickbooks") || has("gbp") || has("calendar") || NETWORK_OBJECTS_LIST.some(has)) && action === "add" && !has("post") ) return "connect";
  if (has("team") && action === "delete") return "change";
  return action;
}

const NETWORK_OBJECTS_LIST = ["linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet"];

/** When a question names several things, the one its area and answer follow: the most specific first. */
export const OBJECT_PRIORITY: readonly string[] = Object.freeze([
  "linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet", "fee", "gbp", "timeoffrequest", "timeoff", "stellapayroll", "bank", "stripe", "quickbooks", "tax1099", "hestiaplan", "businessplan", "profitplan", "inclient", "consultantwork", "idalevel",
  "pagewidget", "coldsender", "leadjourney", "senderdomain", "mailbox", "domain", "myprofile", "bizprofile", "custsub", "idabill",
  "idalog", "unsub", "conversation", "vendor", "deal", "redirect", "backup", "payroll", "timezone", "seo", "analytics", "tour",
  "webhook", "apiaccess", "qrcode", "survey", "referral", "anomaly", "customfield", "signature", "emailtemplate", "territory", "segment", "list", "signupform", "form", "task",
  "reschedule", "calendar", "writeoff", "lineitem", "coupon", "shipping", "servicecategory", "address", "location", "product",
  "reconcile", "journal", "txtag", "coa", "salestax", "bill", "asset", "budget", "reminder",
  "competitor", "plugin", "staging", "trash", "voice", "design", "picture", "agent",
  "team", "invoice", "proposal", "quote", "payout", "payment", "worker", "job", "booking", "postterm", "scheduledposts", "newsletter", "campaign", "sender", "textmsg", "lead", "workflow", "report",
  "comments", "postquery", "filterbar", "blog", "landing", "header", "brandkit", "website", "review", "logo", "password", "notification", "app", "idaperm", "businessgroup", "plan", "account", "social", "google",
  "expense", "company", "contact", "ticket", "consulting", "project", "chat", "idalearning", "automaticmode", "data",
]);
