import type { HelpTopic } from "./types";
import { BUSINESS_PLAN_NAMES, MANAGER_NAMES } from "../../lib/managerNames";

// Gate B for the Strategic Business Plan (approved by Brandon 17 Nov 2026 with all 14 Recommended answers:
// walks/MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17; scope SCOPE_STRATEGIC_BUSINESS_PLAN_2026-11-17). The How To for
// Ask IDA > Strategic Business Plan (pages/ida/StrategicBusinessPlanPage.tsx; words in lib/businessPlan.ts BP_WORDS,
// read 18 Nov 2026 from the built page: The plan, How it's counted, History; Year; Approve the plan, Change something,
// Not now; Approve, Skip, with a reason, Change, Undo, Mark it done, Yes, it is done; Approve, Change something,
// Decline; Focus, Watch, Off; Run again). Its Tour and Self Guided are Ask IDA's walkthrough stop askida.plan
// (journeys/askIdaJourney.ts). It takes in the Profit plan's Your plan and How it's counted (moved here, question 5 A).
// Behind VITE_IDA_MANAGERS and LUMEN's switch, like the managers: until they are on, the page is not in the list.
// 20 Nov 2026 (A-SBP-CONSULTANT-FLOW, approved by Brandon 20 Nov 2026: walks/MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20):
// the plan starts from the four strategies (lib/businessPlan.ts START_WORDS: Start the interview, Comes next, Write it
// from my data only, Versions of this plan) and the Digital Brand Strategy is built in the Ask IDA chat, one card at a
// time (components/ida/StrategyFlow.tsx; words in lib/strategyFlow.ts FLOW_WORDS; the 12 questions and the AI usage
// lines are LUMEN's services/il/strategyFlow). Its chat Tour is askida.strategy (journeys/askIdaJourney.ts).
const P = BUSINESS_PLAN_NAMES.plan;
const BM = BUSINESS_PLAN_NAMES.name;
const DB = MANAGER_NAMES.arion.plan;
// 20 Nov 2026 (A-SBP-GROWTH-FLOW): the Growth Strategy's interview is open too (11 questions, a revenue goal, You said
// beside Your data shows); once the Digital Brand plan is written the chat card offers Start the Growth interview.
const GR = MANAGER_NAMES.spark.plan;
export const TOPIC: HelpTopic = {
  id: "strategic-business-plan",
  group: "ida",
  title: `Read and approve your ${P}`,
  short: `${P} (IDA Ultra)`,
  answer:
    `Your ${P} is your ${BM}'s report on the whole business for the year. It lives in {path}, pinned first on the left list, with her chat beside it. She reads all four strategies (${MANAGER_NAMES.arion.plan}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}), gives each finding one verdict for the whole business, and turns it into one plan with ranked steps and updates to the platforms, each waiting for your yes. It is built from four strategies, and each one starts with a short interview in the chat: type Let's do my 2027 business plan in Ask IDA, or press Start the interview on the plan page. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade.`,
  learn: `To learn how the ${P} works:`,
  path: ["Ask IDA"],
  open: { label: `Open the ${P}`, route: "/app/services/argus_chat?view=plan" },
  tour: ["askida.plan", "askida.strategy"],
  selfGuided: ["askida.plan", "askida.strategy"],
  asks: [
    "strategic business plan",
    "what is my plan for next year",
    "what's my plan for 2027",
    "ida business manager",
    "business manager",
    "what do we do next year",
    "approve my business plan",
    "updates to the platforms",
    "what should I focus on",
    "why are my reports the same",
    "let's do my 2027 business plan",
    "start my business plan",
    "business plan interview",
  ],
  minutes: 9,
  updated: "2026-11-20",
  sections: [
    {
      heading: "What it is",
      asks: ["what is the strategic business plan", "what is the ida business manager", "do the reports ever disagree", "on track keep an eye on or needs attention", "what is a verdict", "how often is the plan written", "five reports from one run", "is watch a verdict", "who writes one plan for the whole business"],
      text: [
        `The ${P} is the fifth piece of IDA's series. Each product writes its own strategy and report: the ${MANAGER_NAMES.arion.plan} (run by the ${MANAGER_NAMES.arion.name}), the ${MANAGER_NAMES.spark.plan} (the ${MANAGER_NAMES.spark.name}), the ${MANAGER_NAMES.oliver.plan} (the ${MANAGER_NAMES.oliver.name}) and the ${MANAGER_NAMES.stella.plan} (the ${MANAGER_NAMES.stella.name}). Your ${BM} reads all four and writes one plan for the whole business.`,
        "The reports never disagree. Every finding gets one verdict (On track, Keep an eye on or Needs attention), set once she has read all four, and every page shows that same verdict. Watch and Focus are your own focus setting, never a verdict. A product page may say a number went up or down; that is a fact. Whether it is good for the business is the shared verdict, and when looking downstream changed it, her note sits under the finding.",
        "All five reports come from one run, once a month. Run again writes all five again from one set of numbers.",
      ],
    },
    {
      heading: "Steps: start your plan from the four strategies",
      asks: ["how do i start my 2027 business plan", "start my business plan for next year", "lets do my 2027 business plan", "start the interview button", "your 2027 plan is built from four strategies", "what does comes next mean beside a strategy", "write it from my data only", "written from your data only before your interview", "do i have to do the interview to get a plan", "continue the interview where i left off", "open the interview again", "why is no plan written yet", "which strategy do i start with"],
      steps: [
        `Open Ask IDA at the top of the left rail and type Let's do my 2027 business plan. IDA answers in the chat with one card, the first question of your ${DB} interview. The whole job can be done in that chat.`,
        `Or click ${P} at the top of Ask IDA's left list. The box Your 2027 plan is built from four strategies lists the four: ${DB}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}. Press Start the interview on the ${DB} row and the interview opens in the chat beside the page.`,
        `${DB} is first, then ${GR}. When your ${DB} plan is written, its card in the chat offers Start the Growth interview; the ${GR} row on the plan page has its own Start the interview, and you can type Let's do my Growth Strategy for 2027 any time.`,
        `${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan} say Comes next: their interviews are not open yet.`,
        "No plan words are written before your interview. Each interview is about 10 to 12 questions, one at a time: approve what IDA already knows, change it, or skip it. Then IDA shows where you are, a realistic goal with the math, and who does what. Your plan is written after that.",
        "If you would rather not answer anything, press the small link Write it from my data only. IDA writes a plan without asking you anything, and labels it Written from your data only, before your interview. You can still do the interview later; that plan is kept as its own version.",
        "Once you have started, the button says Continue and takes you back to the card you were on. After your plan is written it says Open the interview, so you can change an answer.",
        "The box calls no AI. The interview's cards are built from your own numbers.",
      ],
    },
    {
      heading: `Steps: build your ${DB} with IDA`,
      asks: ["where am i with my digital brand strategy", "build my digital brand strategy with ida", "the five steps discover where you are your goal who does what track", "what happens after the interview questions", "see my goal button", "accept this goal or adjust", "how many website quote requests do you want each quarter", "set my target for quote requests", "what does not realistic in one year mean", "which way does ida recommend", "who does what you ida and consultant", "approve change or skip a who does what card", "set my check-in day", "write my 2027 plan from my answers", "what does ida read for my digital brand strategy", "how much ai usage does the strategy interview use", "open the full report of every check", "compared with others on where you are", "what we cant control", "make it a focus or keep it on watch", "what is your brief", "open the full view from the chat card"],
      steps: [
        "Start: in Ask IDA type Let's do my 2027 business plan, or press Start the interview on the plan page. IDA shows one card in the chat with the five steps across its top: Discover, Where you are, Your goal, Who does what and Track.",
        "Discover: 12 questions, one at a time. Each card shows the question, Why IDA asks, What IDA already has (your real numbers, each with a Source link to its screen; a number IDA does not have says Not measured yet) and IDA's draft answer when your data answers it. Press Approve, Change or Skip. When the last card is answered, IDA writes Your brief from your answers.",
        "Where you are: the headline numbers, In one line, then What's working and Gaps, the top five of each. Each has its verdict (On track, Keep an eye on or Needs attention), the details and its Source. Compared with others uses public sources only: search ranking data and AI answers, never another IDA customer's data. What we can't control says what is outside your hands. Open the full report lists every check, its source, and what is Not measured yet. Then press See my goal.",
        "Your goal: website quote requests a quarter, with the math. Today's visits and leads are tagged Your data and your goal is tagged You said. IDA shows up to three ways to get there; a way that needs 3 times today's number or more says Not realistic in one year, and the realistic one says IDA recommends. Under it are the supporting numbers and What we can't promise. Press Accept this goal, or Adjust to change your goal only; the math redoes itself. If you gave no number, the card asks What's your goal: how many website quote requests each quarter? Type one and press Set my goal.",
        "Who does what: three groups. You (the few things only you can do), IDA, in your products (each names the product that does it, like ARION SEO) and Consultant: IA can do this for you. Each card says what it is, Closes: the gap it closes, Know it by: the number that shows it worked, and the time or AI usage it takes. On your cards and IDA's, press Approve, Change or Skip; Skip asks why, and the reason is optional. Approving an IDA card hands the work to that product's manager: nothing is posted, spent or switched on without your yes. Anything you said you will not do is left out of every card.",
        "A strategy you keep on Watch stops at the goal. The card offers Make it a Focus, which brings the Who does what cards, or Keep it on Watch.",
        "Track: pick the day of the month IDA checks in and press Set my check-in. Your goal, month by month starts with today's numbers; later months say not measured yet until they are measured.",
        `Press Write my 2027 plan from my answers. IDA reads all four strategies once more and writes a new version of your ${P}. Your earlier plan is kept as its own version, and the new one waits for your approval. Open your ${P} shows it, with a box titled ${DB}, from your interview.`,
        `The full view is optional: Open the full view on the chat card opens Digital Presence → Insights → ${DB}, where the same five steps are tabs beside Needs you.`,
        "What it costs in AI usage: nothing for each card, Where you are, Your goal or Who does what; they are built from your own data. One short pass writes Your brief when you finish the questions, and one words pass writes the plan. Each step says its AI usage at the bottom.",
        "What IDA reads: your own website visits and form leads, search clicks and keyword rankings, your Google profile and reviews, your site audit and mobile speed, your social results, and which AI answers name you. A source it could not read is named, never guessed.",
      ],
    },
    {
      heading: `Steps: build your ${GR} with IDA`,
      asks: ["build my growth strategy with ida", "start the growth interview", "lets do my growth strategy for 2027", "what are the growth interview questions", "the 11 growth questions", "whats your revenue goal for 2027", "set my revenue goal with ida", "how much has to come from new customers", "if you changed nothing what would 2027 bring in", "why do customers pick you over the others", "what is a good customer worth over a year", "out of 10 people who ask for a price how many hire you", "new revenue needed and new customers needed", "people who need to ask", "you said beside your data shows", "approve the change or keep what i said at my check-in", "does ida change my growth plan by itself", "where does my growth plan draft go after the interview", "what does ida read for my growth strategy", "i'm having problems with my growth strategy interview"],
      steps: [
        `Start: when your ${DB} plan is written, press Start the Growth interview on its card in the chat. Or type Let's do my Growth Strategy for 2027 in Ask IDA, or press Start the interview on the ${GR} row of the plan page. The card shows the same five steps: Discover, Where you are, Your goal, Who does what and Track.`,
        "Discover: 11 questions, one at a time. What's your revenue goal for 2027, and how much of it has to come from new customers? If you changed nothing, what would 2027 bring in? Why do customers pick you over the others? Which lead source sends you the customers you wish you had more of? Walk me through what happens after someone asks for a price, until they pay you. What's a good customer worth to you over a year? Out of 10 people who ask for a price, how many hire you? Think of your three favorite customers: what do they have in common? When a quote goes quiet, what do you do, and after how many days? What can you put into winning customers each month: dollars, and hours a week? What will you never do to win a customer?",
        "Each card shows Why IDA asks, What IDA already has (your paid invoices, deals, leads and quotes, each with a Source link; a number IDA does not have says Not measured yet) and For example answers you can tap to start. Where your own data answers a question, IDA drafts the answer and Approve keeps it. Your revenue goal is never drafted: it is yours to set. Press Approve, Change or Skip.",
        "Where you are: What's working and Gaps from your own numbers, such as new customers against the 90 days before, people who asked, how many of 10 hire you, quotes with no follow-up, open deals gone quiet and past customers to win back. Only your business's numbers are used. Then press See my goal.",
        "Your goal: your revenue goal for the year. The math says New revenue needed (your goal minus what you already expect), New customers needed (at what a customer is worth), People who need to ask (at how many of 10 hire you) and Budget a month beside what the goal would need. Each number is tagged Your data or You said, and your own data wins over what you said. A way that needs 3 times today's number or more says Not realistic in one year. Press Accept this goal, or Adjust: type your revenue goal in dollars and press Set my goal.",
        "Who does what: You, IDA, in your products (like SPARK CRM following up every quote that goes quiet) and Consultant: IA can do this for you. Approve, Change or Skip each card; anything you said you will never do is left out.",
        "Track: pick your check-in day and press Set my check-in. What you said, and what your data shows puts You said beside Your data shows. Your answers are where IDA starts; when your data disagrees (you said one source brings the most business and your data shows another does), a change card shows Was, Now and Why. Press Approve the change, or Keep what I said. IDA never changes your plan alone.",
        `Press Write my 2027 plan from my answers. Your ${P} keeps your ${DB} part and adds a box titled ${GR}, from your interview. IDA also saves a draft of your Growth plan for the quarter the year starts in; it waits for Approve the plan on CRM & Marketing → Insights → ${GR} → Your goal. Nothing is approved, sent or spent for you.`,
        "What it costs in AI usage: nothing for a card, Where you are, Your goal or Who does what. One short pass writes Your brief when you finish the questions (your customers' names are never part of it), and one words pass writes the plan.",
        "Troubleshooting: if the math says it cannot finish, it names the answer it still needs (what a customer is worth, or how many of 10 hire you). Open All 11 questions, press Change my answer on that question, and the math fills in. If a number says Not measured yet, IDA has no invoice, deal or lead to read for it yet.",
      ],
    },
    {
      heading: "Answer, change or skip an interview question",
      asks: ["how do i skip a question", "skip an interview question", "why does ida ask about my logo", "why does ida ask me this question", "why ida asks on a card", "what ida already has on a card", "what is idas draft answer", "approve idas draft answer", "change my answer to a question", "type my own answer and save my answer", "not measured yet on a question card", "see all 12 questions and my answers", "will a skipped question be asked again", "ida has no draft for this one", "never mind button on a card", "what are the 12 questions ida asks", "what if i dont know the answer to a question"],
      steps: [
        "Read the card: the question, then Why IDA asks, which says what your answer is used for. For the question about your logo, colors and the way you sound, IDA asks because a consultant reviews the brand first: what is working and where it drifts.",
        "Read What IDA already has: your real numbers for this question, each with a Source link that opens the screen it came from. A number IDA does not have says Not measured yet; nothing is guessed.",
        "Press Approve to keep IDA's draft answer word for word. Approve only shows when IDA has a draft. With no draft the card says so: type your answer, or skip it.",
        "Press Change to type your own answer, then press Save my answer. Never mind closes the box and keeps the card as it was.",
        "Press Skip to leave a question out. A skipped question is never asked again this year.",
        "All 12 questions, under the card, lists every question with your answer. Press Change my answer on any of them, any time; the plan follows.",
        "Not sure what to put? Under each question, For example shows a few short answers. Tap one and its words go in the answer box; change them to fit your business, then press Save my answer. A tap saves nothing by itself.",
        "Question 1 asks: What do you want more of from your digital presence (website, Google profile, social media)? When your numbers point to an answer, IDA suggests one as its draft (for a site with visits and few form leads: More quote requests from my website, with today's numbers) and Approve keeps it.",
        "Question 2 asks: What does your brand mean to you, and what do you want it to mean to your customers? Your answer sets the voice and look of your articles, posts and website. It is also added to your brand voice (Settings > Your business) on its own line, In the owner's words (2027 plan). Nothing you wrote there is changed.",
        "The rest are short, the way a consultant would ask: your best customer in one sentence and why they picked you, where your last five new customers came from, the one thing you want to be found for, who you lose jobs to and why, how you ask for a review, what a customer would ask an AI assistant right before hiring someone like you, the one social network you would keep, what you can put in each month in dollars and hours, what you will never do or say online, and what is changing in the next 12 months.",
        "IDA no longer asks whether your logo, colors and voice match: IDA checks that itself under Where you are (Brand consistency), and the Consultant card Brand review covers it. If you answered that question before, your answer is kept under All 12 questions.",
        "No AI is used for a card. When the last one is answered or skipped, one short pass writes Your brief.",
      ],
    },
    {
      heading: "Ask IA to do it for you: consultant work",
      asks: ["how do i ask ia to do it for me", "ask ia about this button", "can someone do this for me", "consultant ia can do this for you", "what does ia charge for consultant work", "consultant work billed by the hour in 15 minute steps", "what is ias hourly rate", "does asking ia cost anything", "ia sends a quote first", "asked ia on a card", "hire a consultant for my brand review", "when am i billed for consultant work", "have ia do my google profile and reviews"],
      steps: [
        "On the Who does what step, find the group Consultant: IA can do this for you. Each card is a job a person at IA can do for you, like a brand review of your logo, colors and voice, with the gap it closes.",
        "Press Ask IA about this on the card you want. Your request goes to IA and the card says Asked.",
        "IA sends a quote first. Consultant work is billed by the hour in 15-minute steps; each Consultant card says the hourly rate. If an agency runs your account, the group and the button name that agency instead of IA.",
        "Nothing is billed until you approve IA's proposal. Asking costs nothing.",
        `The work you asked for is listed on your ${P}, under ${DB}, from your interview, as Consultant work asked for.`,
      ],
    },
    {
      heading: `Read your ${P}`,
      asks: ["where is my strategic business plan", "open my business plan", "read my business plan", "what's my plan for 2027", "what is my plan for next year", "what is in my business plan", "where the business stands", "what each kind of job really earns", "the four strategies cards", "what ida found", "pick the plans year", "what do i earn for every hour of work", "which kinds of jobs make me money", "profit by kind of job", "back to the plan", "open the strategy from the plan"],
      steps: [
        `Open Ask IDA at the top of the left rail, then click ${P} at the top of the left list.`,
        `Or from Home: IDA, this morning > Your managers this week, the ${P} line (what waits for you, or that this year's plan is not written yet), then Open the plan.`,
        "Pick the plan's Year at the top. Your focus beside it lists the strategies on Focus; Change takes you to Your focus.",
        "Read Where the business stands: her summary of the year, then the cards (revenue, profit after everything, what you earn for every hour of all the work).",
        "Read What each kind of job really earns. Click a kind of job to open its money from revenue to profit, its hours by kind, its quotes won and what is missing; Back to the plan returns.",
        "Read The four strategies: each one's status (On track, Keep an eye on or Needs attention), its manager, your focus, its quarter and Open the strategy.",
        "Read What IDA found, one verdict each, with her downstream notes under the findings she changed.",
      ],
    },
    {
      heading: "Approve the plan",
      asks: ["approve my strategic business plan", "approve the plan", "not now on my plan", "change something on my draft plan", "decide now button", "does approving the plan approve every step", "ok the plan ida wrote", "draft plan buttons under the year"],
      steps: [
        "A draft plan has Approve the plan, Change something and Not now under the Year.",
        "Approve the plan approves its direction. Each step and each update still waits for its own yes.",
        "Change something asks her in the chat beside the report; say what to change.",
        "Not now leaves the plan as it is and waiting for your OK; Decide now brings the buttons back.",
      ],
    },
    {
      heading: "Approve, skip or change a step of your actionable plan",
      asks: ["approve a plan step", "skip a plan step", "undo a plan step", "mark a step done", "what is in my actionable plan", "mark a plan step done on my strategic business plan", "undo a step i approved", "mark it done button", "yes it is done or not yet", "skip with a reason", "not for us or not now ask me next month", "approved with that manager", "last months steps", "what a step is worth a year", "send a step to the manager who does it", "change a step of my business plan", "your actionable plan"],
      steps: [
        "Under Your actionable plan, read each step: why, what it is worth a year, who does it and how we will know.",
        "Press Approve to send a step to the manager who does it. It says Approved: with that manager.",
        "Press Skip, with a reason, pick why (Not for us, Not now, ask me next month, The numbers look wrong or Something else), then press Skip it. Cancel keeps the step open. IDA keeps your reason.",
        "Press Change to ask her in the chat beside the report what to change about the step.",
        "Press Undo on an approved or skipped step to bring its buttons back.",
        "When an approved step is done, press Mark it done. A step that changes a price, a discount or spend asks once more: press Yes, it is done, or Not yet.",
        "Last month's steps lists what you decided last month.",
      ],
    },
    {
      heading: "Approve or decline an update to a platform",
      asks: ["approve an update", "decline an update", "what are updates to the platforms", "updates waiting for your yes", "was now and why on an update card", "decline with a note", "asks you once more when it happens", "from your strategic business plan in adjustments", "ida proposed a change in her chat where is it", "approve a change to one strategy", "a price or ad spend change asks again"],
      steps: [
        "Under Updates to the platforms, waiting for your yes, each card is one strategy's change: Was, Now and Why.",
        "Press Approve and it lands in that strategy's Adjustments as a new version, marked From: your Strategic Business Plan.",
        "Press Change something to ask her in the chat beside the report.",
        "Type a note if you like, then press Decline. The note is kept with the update.",
        "A card whose change touches a price, a discount or ad spend says Asks you once more when it happens: approving it still asks you once more at the moment the change happens.",
        "A change she proposes in her chat shows here as a card too, waiting for your yes.",
      ],
    },
    {
      heading: "Set your focus",
      asks: ["set my focus", "focus watch off", "what does watch mean", "why is off grayed out", "what does off mean under your focus", "what does focus include", "ida offers to switch a manager on", "why no comment on a small expense account", "5% of my spending rule", "report only with no weekly work", "does ida pick my focus for me"],
      steps: [
        "Under Your focus, pick Focus, Watch or Off for each strategy. IDA never picks it for you.",
        "On a Business plan, when you pick Focus for a strategy whose manager is switched off, IDA offers to switch it on, because Focus includes that manager's weekly work. Press Switch the manager on (it starts on Ask me first) or Not now. Nothing is switched unless you press it, and your focus is saved either way. If the manager still needs the day and time it plans your week, the box says so and gives you Open the manager on Agents.",
        "IDA comments on an expense account only when it is 5% or more of your spending for the quarter. Smaller accounts get no verdict and no comment; their numbers are on your Financial Strategy's Report under Detailed report.",
        "Focus: the full strategy, the manager's weekly work, and changes proposed.",
        "Watch: the report only. The numbers are read and the verdicts shown, with no weekly work and no changes proposed.",
        "Off is only offered for a product your business does not have.",
      ],
    },
    {
      heading: "How it's counted",
      asks: ["how is my plan counted", "set how long a sales call takes", "change how overhead is shared", "change the too few to judge number", "minutes for a sales email or a quote visit", "by hours of work or by money collected", "drive time when the crew did not tap", "estimate it or leave it out", "jobs with no service pick one", "how long things take you", "how are my hours counted", "minutes for a payment reminder or scheduling one job"],
      steps: [
        `Open ${P} and press How it's counted at the top.`,
        "Read the summary: the minutes for each call, email or visit, how overhead is shared, the Too few to judge number, the period and whose numbers.",
        "Under How long things take you, type the minutes for A sales call, A sales email, A quote visit, A payment reminder and Scheduling one job. Each saves when you click out of its box.",
        "Under Sharing overhead, pick By hours of work (recommended) or By money collected. Under Drive time when the crew did not tap On my way, pick Estimate it (recommended) or Leave it out. Under Too few to judge, set the number of finished jobs.",
        "Under Jobs with no service, press pick one for each and pick a service for each job, one pick each.",
      ],
    },
    {
      heading: "History, Not read and Run again",
      asks: ["run my business plan again", "run again button", "see the history of my plan decisions", "what does not read mean on my plan", "ida could not read a source", "which version of the plan is this", "see my past decisions and reasons", "write all five reports again", "refresh my plan with new numbers", "versions of this plan", "is my earlier plan kept", "see the plan written before my interview", "which plan is the current one"],
      steps: [
        "Press History at the top: your decisions with your reasons, and this plan's version.",
        "Versions of this plan lists every version that was written, each with its label: Written from your data only, before your interview, or Written from your interview. Click one to read its words. Writing a new version never deletes an earlier one.",
        "Not read, at the bottom of the report, names any source IDA could not read this run.",
        "Press Run again to have all five reports written again from one set of numbers.",
      ],
    },
    {
      heading: "Talk it through with her",
      asks: ["talk through my business plan with ida", "ask ida why a finding has its verdict", "chat beside the report", "talk through my strategic business plan starter", "same run as your strategic business plan", "open the plan from a strategy page", "ask ida what a change would do"],
      text: [
        `Her chat sits beside the report: the same Ask IDA chat, with the ${BM}'s starter, Talk through my ${P}. Ask why a finding has its verdict or what a change would do. When she proposes a change, it shows as an update card on the report for your yes.`,
        `Each product's strategy page says Same run as your ${P}, with the day, and Open the plan.`,
      ],
    },
    {
      heading: `Troubleshooting: I'm having problems with my ${P}`,
      asks: [`I'm having problems with my strategic business plan`, "my business plan is not showing", "my business plan says comes with ida ultra", "mark it done does not work", "ida has not written your plan yet", "im having problems answering a strategy card", "a strategy card will not save my answer", "your strategy could not be read just now", "where you are is not showing in my interview", "the interview stopped before the plan cards", "start the interview does nothing", "see ida ultra button", "a number on my business plan looks wrong"],
      steps: [
        `The page says it comes with IDA Ultra: the ${BM} comes with a Business plan, or the IDA Ultra upgrade. See IDA Ultra opens Account menu (top right) → Business settings → Plan & Pricing at its add-ons.`,
        `No plan is written yet: press Start the interview on the ${DB} row, or press Write it from my data only for a plan without the interview. Writing reads all four strategies first, so it can take a minute.`,
        "A strategy card will not take your answer: press Change, type your answer and press Save my answer. If IDA has no draft there is no Approve; type your answer, or press Skip. If the card says Your strategy could not be read just now, nothing was changed; open the plan page and press Continue.",
        "Where you are, Your goal or Who does what is not showing: Where you are is built when all 12 questions are answered or skipped; the cards come once you press Accept this goal; a strategy on Watch stops at the goal until you press Make it a Focus.",
        "Off is grayed out: Off is only offered for a product your business does not have.",
        "Mark it done on a price, discount or spend step needs your own second yes: press Yes, it is done.",
        "A number looks wrong: open How it's counted and check your minutes and the jobs with no service.",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does ida use other businesses numbers in my plan", "is my plan shared with anyone else", "does ask ida know my business plan", "is my plan copied into a project", "only my businesss numbers", "does compared with others use another customers data"],
      text: [
        "Only your business's numbers. IDA never uses another business's prices, promotions or results to tell you anything, and never uses yours to tell anyone else. Compared with others, in a strategy's Where you are, uses public sources only: search ranking data and AI answers.",
        `Ask IDA reads a short summary of your ${P} (your focus, each strategy's goal, your last decisions) as a source of its own on every answer. It is never copied into a Project.`,
      ],
    },
  ],
};
