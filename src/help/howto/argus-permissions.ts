import type { HelpTopic } from "./types";

// Words read 11 Nov 2026 from src/pages/ida/IdaSettingsPage.tsx and src/lib/idaSettings.ts
// (Settings > IDA, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html: "IDA = AI, platforms = agents"),
// src/lib/argusDo.ts (MODE_LABELS, LIMIT_WORDS, FIXED_NOTE, ruleProblem), matched to LUMEN's registry
// (src/services/argus/doer/registry.js): one list per agent, live lines with Always / Ask first / Never,
// Coming lines with no switch, and the four things IDA never does on her own.
// Its Tour and Self Guided are the page's stop in the Settings walkthrough (journeys/content/argusPages.ts
// ida_settings); the Self Guided never presses Always, Ask first, Never or Save.
// The id stays argus-permissions so every old Help link still opens it.
// 12 Nov 2026 (approved simple Settings > IDA menu): What IDA may do is its own menu row (no tabs).
// 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): the page lists LUMEN's three ask-each-time lines (Save your plan,
// Save your Social plan, Close a month's books: "Asks you each time", no switch) and Write and schedule posts is live
// (Ask first, "Approve the week, or each post"); the Coming example is replying to reviews now.
// 19 Nov 2026 (Brandon: "IDA only does the work when the business asks it to"): the new line Write a morning summary
// of yesterday with AI (Every product, Answers and drafts; Never by default; LUMEN ida.morning_summary), and on IDA
// Basic the page says the IDA Advanced upgrade sentence instead of the list (IdaSettingsPage offWords).
export const TOPIC: HelpTopic = {
  id: "argus-permissions",
  group: "argus",
  title: "What IDA may do",
  short: "What IDA may do",
  answer:
    "What IDA may do is the list of everything each agent can do for IDA, grouped by product and area: for each line, Always, Ask first or Never. It lives in {path}. A line marked Coming has no switch until IDA can do it, and IDA never does four things on her own: users and sign-in, deleting data, paying out of the bank, plans and billing.",
  learn: "To learn how to set what IDA may do:",
  path: ["Settings (the gear)", "IDA", "What IDA may do"],
  open: { label: "Open What IDA may do", route: "/app/services/argus_settings?view=ida&tab=do" },
  tour: ["settings.ida_settings"],
  selfGuided: ["settings.ida_settings"],
  asks: [
    "what ida may do",
    "what can ida do without asking",
    "ida settings",
    "ida permissions",
    "what argus may do",
    "what can argus do without asking",
    "stop ida from sending without asking",
    "let ida send campaigns on its own",
    "change ida permissions",
    "ida always allow",
    "can ida give refunds",
    "ida limit",
    "what did ida do",
    "asks you each time",
  ],
  minutes: 4,
  updated: "2026-11-19",
  sections: [
    {
      heading: "What it is",
      asks: ["what does always ask first and never mean", "what can ida do without asking by default", "who can change what ida may do", "does ida keep a record of who allowed it", "payment reminders up to 10 a day", "idas default permissions", "what is ida allowed to do on her own"],
      text: [
        "IDA is the AI you talk to. Each product is an agent she calls: ARION, SPARK, OLIVER, STELLA, FORGE and ARGUS. Before IDA does any work for you, she checks this list.",
        "Always means she goes ahead (within the limit). Ask first means she shows you a card and waits for Allow once, Always allow, Change something or No. Never means she does not do it and says so.",
        "The list starts with the defaults: looking at your data to answer, writing drafts, proposing changes to your website pages (nothing changes until you press Approve), sorting bank lines, and sending payment reminders up to 10 a day are Always; everything else that sends or charges is Ask first. When you press Always allow on one of IDA's cards, that line changes here.",
        "Only an admin can change these. Every action IDA takes is recorded with who allowed it and when, on What IDA did (Settings (the gear) → IDA → What IDA did).",
      ],
    },
    {
      heading: "Steps: change a line",
      asks: ["change what ida may do", "let ida do more on her own", "where is what ida may do", "set a limit for ida", "limit column", "most per invoice ida can send", "most people per send", "always needs a limit first", "the line says saved", "what does default mean on a line", "it wont let me save a line", "area what ida can do allowed and limit columns", "let ida send invoices without asking", "give ida permission to send campaigns", "let ida send reminders up to a number a day"],
      steps: [
        "Open Settings (the gear) → IDA → What IDA may do.",
        "Each heading is one agent, with how many things IDA can do there, how many are on Always, and how many are coming. Every product is first; press ARION, SPARK, OLIVER, STELLA, FORGE or ARGUS to open it. The table has Area, What IDA can do, Allowed, Limit and When a consultant's IDA works in your business.",
        "Each line says Default, or when it was set and by whom.",
        "In Allowed, press Always, Ask first or Never. The line saves straight away and says Saved. On a phone each line is a card with the same parts: what IDA can do, Area, Allowed, Limit and When a consultant's IDA works in your business.",
        "Sending invoices, proposals, payment reminders, inquiry replies and campaigns can be Always only with a limit in the Limit column: the most per invoice or per proposal (in dollars), the most per day, or the most people per send. If you press Always before the limit is set, the line says so and the box is ready: type the limit and press Save. Anything bigger than the limit still asks you.",
        "If a line can't be saved (you are not an admin, or the limit is missing), it says why and keeps what you had.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["why does a line say coming", "can ida issue a refund", "can ida delete my data", "can ida change my plan or billing", "why cant i pick always on a line", "publish website changes line", "change a posts categories and tags", "can ida switch on an agent job by herself", "can i stop ida looking at my data", "what does ida always ask first about", "can ida pay out of my bank", "can ida add users or change sign-in"],
      text: [
        "A line marked Coming is listed so you can see what is next, like replying to reviews or to comments on your posts. It has no switch until IDA can do it.",
        "Whatever is set, IDA always asks you first before anything to do with users and sign-in, deleting data, paying out of the bank, or plans and billing. Always can't be chosen for those.",
        "Looking at your data to answer is always on and can't change: that is how IDA answers your questions.",
        "Refunds are Coming: IDA doesn't refund anything. You can refund a payment yourself in OLIVER under Invoices.",
        "Publish website changes (ARION, Website) is how IDA puts a change on a website built in Website Studio: each change waits for your Approve in Ask IDA, after you see it and can preview the page. It can be Ask first (the default) or Never, never Always. It says Coming until it is switched on for your business. The How To Change your website by asking IDA has every step.",
        "Change a post's categories and tags (ARION, Website) is Ask first: IDA shows the post with its categories and tags before and after, and changes nothing until you press Allow once. Undo puts the old ones back. Your website shows the change the next time you publish.",
        "Switch on an agent's job is Ask first, so IDA never switches one on until you allow it. The jobs themselves are on Settings (the gear) → IDA → Agents.",
        // 17 Nov 2026 ("Your IDA, working in a client's business", Request 1): src/lib/idaSettings.ts and IdaPermissionsView.tsx.
        "Add crew members and contractors (OLIVER, Jobs and crew) is Ask first: IDA shows who would be added and waits for your Allow once, then adds them to your crew list with no invite. Invite crew to the crew app is Ask first and can never be Always, because an invite gives a new person a sign-in.",
        "The last column, When a consultant's IDA works in your business, says what happens when your consultant uses their own IDA in your business. The owner approves means it waits for your Approve in Ask IDA, Needs you, whatever the line is set to: adding crew, inviting crew and every send. Done, with the consultant's name on it means it is done and the record says who did it. A line you set to Never stays Never for them. The How To is Approve work your consultant asked IDA to do.",
        "Create proposal templates, Add customers and contacts, and Measure a property on the map are Coming.",
        "Write and schedule posts (ARION, Social) is Ask first by default: IDA writes the week's posts and waits for you to approve the week, or each post. You can change it to Always or Never here.",
      ],
    },
    // 19 Nov 2026 (Brandon: "IDA only does the work when the business asks it to"): LUMEN registry.js ida.morning_summary,
    // read by lib/argusDoSummaryRunner.js; Portal lib/idaSettings.ts.
    {
      heading: "Steps: switch on IDA's morning summary",
      asks: ["switch on idas morning summary", "turn on the morning summary with ai", "write a morning summary of yesterday with ai line", "why is idas morning summary never", "does ida run anything on her own at night", "stop ida writing the morning summary", "ida worth a look lines on home", "what does ida do without me asking"],
      steps: [
        "IDA only does work you ask for. Writing the morning summary's lines with AI is work too, so it is off until you switch it on.",
        "Open Settings (the gear) → IDA → What IDA may do. Every product is open first.",
        "Under Answers and drafts, find Write a morning summary of yesterday with AI. It says Never (Default).",
        "In Allowed, press Always. It says Saved. From the next morning, IDA writes up to two lines about yesterday's work on Home's IDA, this morning card, under Worth a look.",
        "Ask first and Never both mean no summary is written: nobody is there to ask at night. Home still shows what IDA did and what waits for you, with no AI.",
        "It works on IDA Advanced and IDA Ultra (Pro and Business plans). On IDA Basic the page says writing and doing the work is IDA Advanced.",
      ],
    },
    // 19 Nov 2026 (D-IDA-SETTINGS-REGISTRY-DRIFT): LUMEN's eachTime lines (registry.js), drawn by IdaPermissionsView
    // with EACH_TIME_WORDS and no switch.
    {
      heading: "Lines that say Asks you each time",
      asks: ["why does a line say asks you each time", "why can't i set save your plan to always", "can ida save my social plan without asking", "can ida close a month without asking me", "close a month's books asks you each time", "save your social plan line", "save your plan line", "why is there no switch on close a months books", "let ida close my books on her own", "where do i allow ida to save my plan"],
      text: [
        "Three lines say Asks you each time and have no switch: Save your plan (Every product, Agents), Save your Social plan (ARION, Social) and Close a month's books (STELLA, Books).",
        "Each one changes something that steers everything after it: your plan, the plan every social post follows, or a month's books, which closing locks. So IDA shows you a card every time and waits for your own press, and Always can't be set for them.",
        "In Ask IDA the card says what will change and waits: Save it, Change something or Not now for your Social plan; Allow once, Change something or No for your plan and for closing a month. There is no Always allow on these cards. Every save of the Social plan is a version you can go back to in its History, and Undo on a closed month reopens it.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): src/pages/ida/IdaSettingsPage.tsx IdaHistoryPage
    // (When, What IDA did, Allowed by) and src/lib/idaSettings.ts (the registry's lines and limits).
    {
      heading: "Steps: see everything IDA did and who allowed it (What IDA did)",
      open: { label: "Open What IDA did", route: "/app/services/argus_settings?view=ida&tab=log" },
      asks: ["what did ida do", "where is ida's history", "who allowed ida to send that", "where is what ida did", "see a log of ida actions", "ida activity log", "record of everything ida has done", "when what ida did and allowed by columns", "what does undone mean on what ida did", "nothing yet on what ida did", "last 50 things ida did", "take back something listed in what ida did", "find an older thing ida did", "search what ida did", "show only what failed on what ida did", "filter what ida did by date", "what ida did in november", "load older on what ida did"],
      steps: [
        "Open Settings (the gear) → IDA → What IDA did.",
        "The table has When, What IDA did and Allowed by: the newest 50 pieces of work IDA did for your business, each with the product it was in and what allowed it. On a phone each one is a card: what IDA did, then When and Allowed by.",
        "To reach an older one, press Load older under the table: it adds the next 50. Or narrow the list above it: type in Search (it looks in what IDA did and what allowed it), set What happened to Failed only to see just the work that did not work, or pick From day and To day (one day is the same day in both). Clear puts the whole list back. A Failed (N) chip at the top of the list shows how many did not work: press it to see only those. Search also finds a date, like Nov 6.",
        "Press any row to open it: what IDA tried (the action and the product), when, whether it worked, the exact error in plain words, and for work that did not work what to do next: Try again, or the setting to fix. A line like Tried: Send the reply to Page Check. SPARK could not be reached. says what IDA was doing when it failed.",
        "Work that was taken back says Undone, and work that could not be done says Not done.",
        "Empty? It says Nothing yet. When IDA does work for you, it shows here with what allowed it.",
        "To take one back while it still can be, open the chat it happened in and press Undo on its card. What each agent's job did is on that job's History tab.",
      ],
    },
    {
      heading: "Steps: stop IDA doing something, or make her always ask",
      asks: ["stop ida sending emails on her own", "make ida ask me first", "turn off always allow", "turn off ida doing stuff automatically", "stop ida from sending invoices by herself", "set a line to never", "set a line to ask first", "i pressed always allow by mistake", "take a permission away from ida", "make ida refuse to do something", "stop an agent job posting by itself", "ida should check with me every time"],
      steps: [
        "Open Settings (the gear) → IDA → What IDA may do and press the product (ARION, SPARK, OLIVER, STELLA, FORGE or ARGUS).",
        "Find the line, for example Send invoices, Send proposals, Send payment reminders, Schedule email campaigns or Answer new inquiries.",
        "In Allowed, press Ask first to have her show a card and wait each time, or Never to have her refuse and say so. It says Saved.",
        "This is also how to undo an Always allow you pressed on one of her cards: that line shows Always here, set by you on that day.",
        "An agent's job that posts or sends by itself is switched on its own page: Settings (the gear) → IDA → Agents, open the job, and set How it works to Ask me first or Off.",
      ],
    },
  ],
};
