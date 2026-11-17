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
  { id: "disconnect", kind: "action", words: ["disconnect", "unlink", "unhook", "unconnect", "revoke", "remove the connection", "remove connection", "log out of", "sign out of", "detach", "turn off the connection", "stop it posting", "stop posting to"] },
  { id: "reconnect", kind: "action", words: ["reconnect", "re connect", "connect again", "connect it again", "link again", "relink", "re link", "re authorize", "reauthorize", "expired", "needs to be reconnected"] },
  { id: "connect", kind: "action", words: ["connect", "link up", "hook up", "hook in", "integrate", "integration", "sync up", "authorize", "plug in", "tie in", "attach", "link my", "link the", "link a", "link it", "link to", "link our"] },
  { id: "close", kind: "action", words: ["close", "shut down", "shut it down", "terminate", "close out", "leave the platform", "quit", "stop using"] },
  { id: "cancel", kind: "action", words: ["cancel", "end my", "stop paying", "stop the subscription", "stop billing", "unsubscribe from", "get out of", "end the subscription", "end subscription", "end one product"] },
  { id: "delete", kind: "action", words: ["delete", "remove", "get rid of", "erase", "trash", "wipe", "take off", "take out", "deactivate", "archive"] },
  { id: "invite", kind: "action", words: ["invite", "give access", "give them access", "let my", "share access", "grant access", "add a login", "add user", "add a user"] },
  { id: "add", kind: "action", words: ["add", "create", "new", "make", "start", "set up", "setup", "build", "put in", "enter", "record", "+ add", "+ new"] },
  { id: "change", kind: "action", words: ["change", "edit", "update", "modify", "switch", "rename", "adjust", "move", "fix the", "correct", "set", "take away", "turn into", "convert"] },
  { id: "choose", kind: "action", words: ["choose", "pick", "select", "which page", "which account"] },
  { id: "buy", kind: "action", words: ["buy", "purchase", "sign up for", "subscribe to", "add a product", "get a product"] },
  { id: "upgrade", kind: "action", words: ["upgrade", "downgrade", "move up", "move down", "go up a plan", "go down a plan"] },
  { id: "export", kind: "action", words: ["export", "download", "get a copy", "save as csv", "csv", "excel", "back up", "backup"] },
  { id: "import", kind: "action", words: ["import", "upload", "bring in", "bring over", "bring it over", "bring my", "move my", "migrate", "transfer"] },
  { id: "send", kind: "action", words: ["send", "email it", "text it", "mail", "deliver", "resend", "send again"] },
  { id: "pay", kind: "action", words: ["pay", "payment", "charge", "collect", "take a card", "take card", "take payment", "take payments", "card payments", "accept payments", "accept card", "get paid", "deposit"] },
  { id: "refund", kind: "action", words: ["refund", "give money back", "money back", "reverse a charge", "chargeback", "dispute"] },
  { id: "schedule", kind: "action", words: ["schedule", "book", "plan for", "set a time", "calendar", "reschedule", "how do i post", "how to post", "can i post", "i want to post", "post something", "make a post", "write a post", "share on", "publish to"] },
  { id: "publish", kind: "action", words: ["publish", "go live", "make it live", "put it live", "launch", "push live", "unpublish"] },
  { id: "find", kind: "action", words: ["where is", "where are", "where do i find", "find", "locate", "can not find", "look at", "see my", "view", "open"] },
  { id: "turnon", kind: "action", words: ["turn on", "switch on", "enable", "activate", "start it"] },
  { id: "turnoff", kind: "action", words: ["turn off", "switch off", "disable", "pause", "stop it", "mute", "silence"] },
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
  { id: "gbp", kind: "object", area: "website", label: "Google Business Profile", words: ["google business", "google business profile", "google my business", "gbp", "google listing", "google maps listing", "business profile on google"] },
  { id: "google", kind: "object", area: "connections", label: "Google", words: ["google", "google analytics", "search console", "ga4", "gmail"] },
  { id: "bank", kind: "object", area: "bank", label: "your bank", words: ["the inbox", "ledger inbox", "bank", "bank account", "banks", "bank feed", "credit card account", "card account", "plaid", "checking account", "savings account", "bank and card accounts", "bank sync", "bank lines", "transactions coming in"] },
  { id: "stripe", kind: "object", area: "payments", label: "Stripe", words: ["stripe", "stripe account", "card processing", "merchant account", "payment processor"] },
  { id: "quickbooks", kind: "object", area: "connections", label: "QuickBooks", words: ["quickbooks", "quick books", "qbo", "intuit"] },
  { id: "account", kind: "object", area: "account", label: "your account", words: ["account", "my account", "the account", "whole account", "entire account", "ida account", "platform account", "profile"] },
  { id: "plan", kind: "object", area: "account", label: "your plan", words: ["plan", "plans", "subscription", "subscriptions", "tier", "pricing", "billing", "membership", "package", "my bill", "what i pay"] },
  { id: "team", kind: "object", area: "account", label: "your team", words: ["team member", "team members", "teammate", "teammates", "user", "users", "login for", "staff login", "office manager", "my assistant", "my partner", "accountant", "bookkeeper", "role", "roles", "permissions", "access", "their access", "someone access"] },
  { id: "idaperm", kind: "object", area: "ida", label: "what IDA may do", words: ["what ida may do", "ida may do", "what ida can do", "ida permissions", "allow ida", "let ida"] },
  { id: "businessgroup", kind: "object", area: "account", label: "your businesses", words: ["switch business", "switch businesses", "another business", "other business", "business group", "second business", "business picker", "my group", "your group", "to the group", "all businesses"] },
  { id: "worker", kind: "object", area: "jobs", label: "a worker", words: ["worker", "workers", "crew", "crew member", "crew members", "technician", "tech", "techs", "employee", "employees", "contractor", "contractors", "helper", "laborer", "field worker", "subcontractor"] },
  { id: "invoice", kind: "object", area: "payments", label: "invoices", words: ["invoice", "invoices", "bill a customer", "bill the customer", "bill my customer", "billing a customer", "receipt for a customer"] },
  { id: "quote", kind: "object", area: "payments", label: "quotes", words: ["quote", "quotes", "estimate", "estimates", "bid", "bids"] },
  { id: "proposal", kind: "object", area: "payments", label: "proposals", words: ["proposal", "proposals"] },
  { id: "job", kind: "object", area: "jobs", label: "jobs", words: ["job", "jobs", "work order", "work orders", "appointment", "appointments", "visit", "visits", "service call", "schedule board", "job board", "dispatch"] },
  { id: "payment", kind: "object", area: "payments", label: "payments", words: ["payment link", "card payment", "money coming in", "get paid"] },
  { id: "payout", kind: "object", area: "payments", label: "payouts", words: ["payout", "payouts", "deposit to my bank", "paid out", "money to my bank", "transfer to my bank"] },
  { id: "contact", kind: "object", area: "crm", label: "contacts", words: ["contact", "contacts", "customer", "customers", "client", "clients", "crm", "person", "people", "customer list"] },
  { id: "company", kind: "object", area: "crm", label: "companies", words: ["company", "companies", "organization", "organisation", "account record"] },
  { id: "campaign", kind: "object", area: "email", label: "email campaigns", words: ["campaign", "campaigns", "email blast", "mass email", "bulk email", "newsletter", "newsletters", "email marketing", "emails", "email"] },
  { id: "sender", kind: "object", area: "email", label: "your sender", words: ["sender", "senders", "from address", "sending address", "sender domain", "email domain", "dns", "spf", "dkim"] },
  { id: "textmsg", kind: "object", area: "texting", label: "texting", words: ["text message", "text messages", "sms", "texting", "texts", "phone number", "business number", "10dlc", "carrier registration"] },
  { id: "website", kind: "object", area: "website", label: "your website", words: ["website", "web site", "site", "web page", "webpage", "homepage", "home page", "domain", "my site"] },
  { id: "landing", kind: "object", area: "website", label: "landing pages", words: ["landing page", "landing pages"] },
  { id: "header", kind: "object", area: "website", label: "headers and footers", words: ["header", "footer", "headers", "footers", "headers and footers", "menu bar"] },
  { id: "comments", kind: "object", area: "website", label: "comments", words: ["comment", "comments", "commenting"] },
  { id: "postquery", kind: "object", area: "postquery", label: "which posts a page shows", words: ["which posts", "which categories", "which tags", "wrong posts", "posts from another", "new category", "new categories", "leave out", "leave a category out", "leave it out", "include categories", "include a category", "include tags", "include a tag", "exclude a category", "exclude categories", "exclude a tag", "show posts from", "fill from", "posts query", "query section"] },
  { id: "filterbar", kind: "object", area: "filterbar", label: "your blog's filter bar", words: ["filter bar", "blog filter", "category filter", "categories filter", "topic filter", "filter tabs", "category tabs", "categories tabs", "topic tabs", "tabs by topic", "filter by topic", "filter by category", "more topics"] },
  { id: "blog", kind: "object", area: "website", label: "blog posts", words: ["blog", "blog post", "blog posts", "article", "articles"] },
  { id: "workflow", kind: "object", area: "workflows", label: "workflows", words: ["workflow", "workflows", "journey", "journeys", "automation", "automations", "sequence", "drip", "flow"] },
  { id: "report", kind: "object", area: "reports", label: "reports", words: ["report", "reports", "profit and loss", "p and l", "pnl", "p l", "balance sheet", "cash flow", "dashboard", "insights", "numbers"] },
  { id: "tax1099", kind: "object", area: "bank", label: "1099s", words: ["1099", "w9", "tax form", "tax forms", "contractor tax", "tin", "taxpayer id", "ein"] },
  { id: "lead", kind: "object", area: "leads", label: "leads", words: ["lead", "leads", "lead run", "lead search", "find leads", "lead gen", "lead generation", "prospects", "prospecting", "lead inbox"] },
  { id: "booking", kind: "object", area: "jobs", label: "booking", words: ["booking", "booking page", "online booking", "book online", "customer portal"] },
  { id: "review", kind: "object", area: "website", label: "reviews", words: ["review", "reviews", "rating", "ratings", "reputation"] },
  { id: "password", kind: "object", area: "signin", label: "signing in", words: ["password", "sign in", "signin", "log in", "login", "logging in", "signing in", "two factor", "2fa", "verification code", "locked out"] },
  { id: "notification", kind: "object", area: "account", label: "notifications", words: ["notification", "notifications", "alerts", "push", "phone alerts", "app notifications"] },
  { id: "project", kind: "object", area: "ida", label: "projects", words: ["project", "projects", "chat folder", "folder for chats"] },
  { id: "ticket", kind: "object", area: "general", label: "a support ticket", words: ["support ticket", "ticket", "support", "help desk", "talk to someone", "talk to a person", "contact support", "customer service"] },
  { id: "data", kind: "object", area: "account", label: "your data", words: ["my data", "all my data", "data export", "data", "information", "copy of my data", "everything i have"] },
  { id: "chat", kind: "object", area: "ida", label: "Ask IDA", words: ["ask ida", "this chat", "chat bubble", "ida basic", "ida advanced", "ida answer", "your answer", "the answer", "that answer", "by asking", "asking ida", "ask ida to"] },
  { id: "logo", kind: "object", area: "website", label: "your logo", words: ["logo", "logos"] },
  { id: "brandkit", kind: "object", area: "website", label: "your brand", words: ["brand colors", "brand colours", "brand kit", "fonts", "brand", "colors", "colours", "typography"] },
  { id: "app", kind: "object", area: "account", label: "the app", words: ["the app", "mobile app", "phone app", "install the app", "desktop app"] },
  { id: "expense", kind: "object", area: "bank", label: "expenses", words: ["expense", "expenses", "receipt", "receipts", "mileage", "spending"] },

  // -- products (the rail's names too) ------------------------------------------------------
  { id: "arion", kind: "product", label: "Digital Presence (ARION)", words: ["arion", "digital presence"] },
  { id: "spark", kind: "product", label: "CRM & Marketing (SPARK)", words: ["spark", "crm and marketing"] },
  { id: "oliver", kind: "product", label: "Invoicing & Administration (OLIVER)", words: ["oliver", "invoicing and administration"] },
  { id: "stella", kind: "product", label: "Ledger & Reporting (STELLA)", words: ["stella", "ledger and reporting", "ledger", "bookkeeping", "books"] },
  { id: "argus", kind: "product", label: "Automations (ARGUS)", words: ["argus"] },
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
  if (has("account") && !has("bank") && !NETWORK_OBJECTS_LIST.some(has) && (action === "delete" || action === "cancel" || action === "close")) return "close";
  if (has("plan") && (action === "delete" || action === "close")) return "cancel";
  if ((has("bank") || has("stripe") || has("quickbooks") || has("google") || NETWORK_OBJECTS_LIST.some(has) || has("social")) && (action === "delete" || action === "turnoff" || action === "close")) return "disconnect";
  if ((has("bank") || NETWORK_OBJECTS_LIST.some(has)) && action === "add" && !has("post") ) return "connect";
  if (has("team") && action === "delete") return "change";
  return action;
}

const NETWORK_OBJECTS_LIST = ["linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet"];

/** When a question names several things, the one its area and answer follow: the most specific first. */
export const OBJECT_PRIORITY: readonly string[] = Object.freeze([
  "linkedin", "facebook", "instagram", "tiktok", "youtube", "xnet", "gbp", "bank", "stripe", "quickbooks", "tax1099",
  "team", "invoice", "proposal", "quote", "payout", "payment", "worker", "job", "booking", "campaign", "sender", "textmsg", "lead", "workflow", "report",
  "comments", "postquery", "filterbar", "blog", "landing", "header", "brandkit", "website", "review", "logo", "password", "notification", "app", "idaperm", "businessgroup", "plan", "account", "social", "google",
  "expense", "company", "contact", "ticket", "project", "chat", "data",
]);
