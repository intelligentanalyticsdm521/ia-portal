import type { HelpTopic } from "./types";
import { BUSINESS_PLAN_NAMES, MANAGER_NAMES } from "../../lib/managerNames";
import { SBP_TABS } from "../../config/featureFlags";
import { PAGE_TOPIC } from "./strategic-business-plan-page";

// Gate B for the Strategic Business Plan (approved by Brandon 17 Nov 2026 with all 14 Recommended answers:
// walks/MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17; scope SCOPE_STRATEGIC_BUSINESS_PLAN_2026-11-17). The How To for
// Ask IDA > Strategic Business Plan (pages/ida/StrategicBusinessPlanPage.tsx; words in lib/businessPlan.ts BP_WORDS,
// read 18 Nov 2026 from the built page: The plan, How it's counted, History; Year; Approve the plan, Change something,
// Not now; Approve, Skip, with a reason, Change, Undo, Mark it done, Yes, it is done; Approve, Change something,
// Decline; Focus, Watch, Off; Run again). Its Tour and Self Guided are Ask IDA's walkthrough stop askida.plan
// (journeys/askIdaJourney.ts). It takes in the Profit plan's Your plan and How it's counted (moved here, question 5 A).
// 7 Dec 2026 (approved by Brandon, all six decisions A: walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07): the plan is ONE
// SCREEN of plan pills + seven tabs (pages/ida/PlanTabsPage.tsx; words in lib/planTabs.ts PT_WORDS). Every section below
// teaches that screen; the headings are kept so IDA Basic's answers still land on them.
// Behind VITE_IDA_MANAGERS and LUMEN's switch, like the managers: until they are on, the page is not in the list.
// 20 Nov 2026 (A-SBP-CONSULTANT-FLOW, approved by Brandon 20 Nov 2026: walks/MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20):
// the plan starts from the four strategies (lib/businessPlan.ts START_WORDS: Start the interview, Comes next, Write it
// from my data only, Versions of this plan) and the Digital Brand Strategy is built in the Ask IDA chat, one card at a
// time (components/ida/StrategyFlow.tsx; words in lib/strategyFlow.ts FLOW_WORDS; the 12 questions and the AI usage
// lines are LUMEN's services/il/strategyFlow). Its chat Tour is askida.strategy (journeys/askIdaJourney.ts).
const P = BUSINESS_PLAN_NAMES.plan;
const BM = BUSINESS_PLAN_NAMES.name;
const DB = MANAGER_NAMES.arion.plan;
// 8 Dec 2026 (mockup approved again, "Approved, build it"): the tabs are behind the Portal build setting VITE_SBP_TABS
// (config/featureFlags.ts SBP_TABS, off in .env.production until Brandon has walked both screens). While it is off,
// Help teaches the page as it was (help/howto/strategic-business-plan-page.ts); this text is the tabs'.
const TABS_TOPIC: HelpTopic = {
  id: "strategic-business-plan",
  group: "ida",
  title: `Read and approve your ${P}`,
  short: `${P} (IDA Ultra)`,
  answer:
    `Your ${P} is your ${BM}'s report on the whole business for the year. It lives in {path}, pinned first on the left list. It is one screen for every plan: the pills across the top pick Whole business, Digital Brand, Growth, Operations or Financial, and each plan has the same seven tabs: Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review. Needs you, Ask IDA and PDF sit at the top right. Each strategy's interview starts on its Strategy tab and runs in the Ask IDA panel beside the plan. She reads all four strategies (${MANAGER_NAMES.arion.plan}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}), gives each finding one verdict for the whole business, and turns it into one plan with ranked steps and updates to the platforms, each waiting for your yes. It is built from four strategies, and each one starts with a short interview inside the plan: press Start the interview on that strategy's Strategy tab, or type Let's do my 2027 business plan in Ask IDA. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade.`,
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
  updated: "2026-12-08",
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
        `Open Ask IDA at the top of the left rail, click ${P} at the top of the left list, pick a strategy's pill, open its Strategy tab and press Start the interview (Continue the interview, or Open the interview once it is written). The interview opens in the Ask IDA panel beside your plan. It is never a separate chat in your chat list.`,
        `Across the top are the four strategies: ${DB}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}. Each button says where it is: not started, step 2 of 5, or done. Press one to work on it. Under them are the five steps of the one you are in (Discover, Where you are, Your goal, Who does what, Track), with a check on the ones that are done, and one line that says where you are and whether anything is running, like You're on: Discover, question 4 of 12. Nothing is running.`,
        `Or type Let's do my 2027 business plan in any Ask IDA chat: your plan opens on the ${DB} interview. Let's do my Growth Strategy for 2027, Let's do my Operations Strategy for 2027 and Let's do my Financial Strategy for 2027 open the other three. Nothing is sent when a strategy opens: IDA asks, you answer, and your answers are saved as you go.`,
        `${MANAGER_NAMES.spark.plan} works the same way: 11 short questions (your revenue goal for the year and how much has to come from new customers, why customers pick you, which lead source you want more of, what happens after someone asks for a price, how you follow up, what you can spend in dollars and hours, what you will never do), your brief, where you stand, your revenue goal with the math, the plan one step at a time, your check-in day, and your plan. When one strategy is done, IDA offers the next.`,
        `${MANAGER_NAMES.oliver.plan} (8 questions, a margin goal in percent) and ${MANAGER_NAMES.stella.plan} (9 questions, books first, a profit goal in dollars) work the same way. A strategy whose interview is not open for your business says comes next on its button; a business on OLIVER Front Desk sees it on Operations.`,
        "An interview you began earlier in its own chat (2027 plan: Digital Brand) is here now, under your plan, with every answer and decision you made. That chat is no longer in your chat list.",
        "No plan words are written before your interview. Each interview is about 10 to 12 questions, one at a time: answer in your own words, or skip any. Then IDA shows where you are, a realistic goal, and the plan one step at a time. Your plan is written after that.",
        "If you would rather not answer anything, press the small link Write it from my data only. IDA writes a plan without asking you anything, and labels it Written from your data only, before your interview. You can still do the interview later; that plan is kept as its own version.",
        "Come back any time: Continue the interview, on that strategy's Strategy tab, opens where you left off, with every answer you gave. After a strategy is done you can still open it and change an answer.",
      ],
    },
    {
      heading: `Steps: build your ${DB} with IDA`,
      asks: ["where am i with my digital brand strategy", "build my digital brand strategy with ida", "the five steps discover where you are your goal who does what track", "what happens after the interview questions", "see my goal button", "accept this goal or adjust", "how many website quote requests do you want each quarter", "set my target for quote requests", "what does not realistic in one year mean", "which way does ida recommend", "who does what you ida and consultant", "approve change or skip a who does what card", "set my check-in day", "write my 2027 plan from my answers", "what does ida read for my digital brand strategy", "how much ai usage does the strategy interview use", "open the full report of every check", "compared with others on where you are", "what we cant control", "make it a focus or keep it on watch", "what is your brief", "open the full view from the chat card"],
      steps: [
        "Start: open your plan, pick the Digital Brand pill, open its Strategy tab and press Start the interview, or type Let's do my 2027 business plan in Ask IDA. The interview opens in the Ask IDA panel beside your plan. The line under the five steps says where you are, like You're on: Discover, question 2 of 12.",
        "The questions: 12, one at a time, as plain chat messages. Under each question one small line starts with Right now: and gives your real numbers for it; when IDA has none, the line says why IDA asks. Type your answer in the box and send it, like any reply. The buttons under the question are suggestions: tap one and its words go in the box for you to change. Skip is the last one.",
        "Your brief: after question 12 IDA writes your brief from your answers and shows it as a document card in the chat. Press Open: it opens in the pane on the right (the whole screen on a phone) with its parts as tabs (What you want, Your brand, Customers, Online today, Limits), a Download button, and All documents. Press Looks right to go on, or Write it again.",
        "Where you are: IDA says where you stand in one line with a few numbers. See all checks opens the report Where you are today in the pane: In short, What's working, Gaps, Compared with others (public sources only, never another IDA customer's data), every check, and What we can't control.",
        "Your goal: IDA proposes a realistic goal, like 3 quote requests a quarter, and asks Want to use that? Press the Use button, or type a different number in the box. Show me the math opens the numbers behind it: your data, the ways to get there, and what we can't promise.",
        "The plan, one step at a time: each step is one message. Where IDA can write the thing itself (a Google profile description, a review request, an answer page), the message shows the actual text. Press Use it, or Change it and say what to change in the box (IDA writes it again), or Skip. A step that is yours to do says so with I'll do it; a step IDA's products do says Yes, go ahead; a consultant's step has Ask IDA about this, or your agency's name when an agency runs your account. Nothing is posted, sent or switched on without your yes. Anything you said you will not do is left out.",
        "A strategy you keep on Watch stops at the goal. IDA offers Make it a Focus, which brings the plan steps, or Keep it on Watch.",
        "Your check-in: pick the day of the month IDA checks in with you. Beside it IDA puts You said next to Your data shows. When an answer and your data disagree she shows one change at a time: Yes, change it or Keep what I said. She never changes your plan without your yes.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card: 2027 Digital Brand plan. Your earlier plan is kept as its own version, and the new one waits for your approval. Open your ${P} shows it.`,
        "Documents, in the pane on the right, lists what this chat made: your brief, Where you are today and your plan. Press one to open it; Back and Next step through them.",
        `The full view is optional: Open the full view under IDA's message opens Digital Presence → Insights → ${DB}, which is your plan with Digital Brand picked. The five steps live in its tabs: Where you are under Where you stand, Your goal and Who does what under Strategy, Track under Monthly review.`,
        "What IDA reads: your own website visits and form leads, search clicks and keyword rankings, your Google profile and reviews, your site audit and mobile speed, your social results, and which AI answers name you. A source it could not read is named, never guessed.",
      ],
    },
    {
      heading: `Steps: build your ${MANAGER_NAMES.oliver.plan} with IDA`,
      asks: ["how do i start my operations strategy", "lets do my operations strategy for 2027", "build my operations strategy with ida", "2027 plan operations chat", "what does ida ask for my operations strategy", "how do i set my margin goal", "what is my margin goal", "of every 100 you bill how many dollars should be left", "use 40 percent margin goal", "what is the check in day for operations", "ida says my data shows something different from what i said"],
      steps: [
        `Start: open Ask IDA at the top of the left rail, click ${P}, pick the Operations pill, open its Strategy tab and press Start the interview. Or type Let's do my Operations Strategy for 2027 in any Ask IDA chat. The interview opens inside your plan.`,
        "The questions: 8, one at a time, as plain chat messages. The first is What's the one thing that would make next year run smoother? Type your answer and send it. The buttons under the question are example answers that fill the box for you to change; Skip is the last one. When your numbers point to an answer, IDA says what she would suggest and Use that keeps it.",
        "Your brief: after the last question press Write my brief. IDA shows it as a document card; Open shows it in the pane on the right with its parts as tabs and a Download button. Where you are: See all 14 checks opens the full report.",
        "Your margin goal: IDA asks, of every 100 dollars you bill, how many dollars should be left after crew pay and job costs. Press Use 40% or type another number like 45%. Show me the math opens the numbers behind it.",
        "The plan, one step at a time: each step is one message. Press Use it, Change it (say what to change in the box) or Skip. A step that is yours says I'll do it; a step IDA's products do says Yes, go ahead; a consultant's step has Ask IDA about this, or your agency's name when an agency runs your account. Nothing is posted, sent or switched on without your yes.",
        "Your check-in: pick the day of the month IDA checks in with you (Day 1, 5, 10 or 15). Beside it IDA puts You said (what you told her) next to Your data shows (what your numbers say). When an answer and your data disagree, she shows one change at a time with Yes, change it or Keep what I said. She never changes your plan without your yes, and your answer is kept either way.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card. Your earlier plan is kept as its own version, and the new one waits for your approval.`,
        "A business on OLIVER Front Desk sees The Operations interview for an OLIVER Front Desk business comes next. Its other pages work as before.",
        `Invoicing & Administration > Insights > Operations Strategy opens your plan with Operations picked: the same seven tabs. What was Report is Summary, Where you stand and Monthly review; Adjustments is Strategy > Changes; Needs you is the button at the top right.`,
      ],
    },
    {
      heading: `Steps: build your ${MANAGER_NAMES.stella.plan} with IDA`,
      asks: ["how do i do my financial strategy for 2027", "lets do my financial strategy for 2027", "build my financial strategy with ida", "2027 plan financial chat", "how do i set my profit goal", "what is my profit goal in dollars", "why wont ida write my financial plan", "i cant write your financial plan yet", "what does read my books again do", "open ledger transactions from the financial plan", "is everything in your books every invoice every bank account and card", "ida says my books are missing invoices"],
      steps: [
        `Start: open Ask IDA at the top of the left rail, click ${P}, pick the Financial pill, open its Strategy tab and press Start the interview. Or type Let's do my Financial Strategy for 2027 in any Ask IDA chat. The interview opens inside your plan.`,
        "The questions: 9, one at a time. Books first: Is everything in your books: every invoice, every bank account and card? The line under it shows the revenue in your books beside what you billed in OLIVER. Type your answer, tap an example to fill the box, or press Skip. Use that keeps IDA's suggestion when she has one from your numbers.",
        "Your brief, then where you are (See all checks opens the report), as in the other strategies.",
        "Your profit goal: a number of dollars for the year. Press the Use button or type your own; Show me the math opens the numbers behind it.",
        "The plan, one step at a time: Use it, Change it or Skip on each; I'll do it, Yes, go ahead or Ask IDA about this (your agency's name when an agency runs your account) where they apply. Nothing is posted, sent or switched on without your yes.",
        "Your check-in: pick the day of the month IDA checks in with you (Day 1, 5, 10 or 15). Beside it IDA puts You said (what you told her) next to Your data shows (what your numbers say). When an answer and your data disagree, she shows one change at a time with Yes, change it or Keep what I said. She never changes your plan without your yes, and your answer is kept either way.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card. Your earlier plan is kept as its own version, and the new one waits for your approval.`,
        "Books first: while invoices you billed in OLIVER are missing from your books, IDA says I can't write your Financial plan yet and names what is missing. Your answers, goal and steps are saved. Two buttons: Open Ledger > Transactions takes you to post the missing invoices, and Read my books again checks again.",
        "To clear it: open Ledger > Transactions, post the missing invoices, come back to the chat and press Read my books again. When the books match, IDA lets the plan be written and Write my 2027 plan appears.",
        "Ledger & Reporting > Insights > Financial Strategy opens your plan with Financial picked: the same seven tabs. What was Report is Summary, Where you stand and Monthly review; Adjustments is Strategy > Changes; Needs you is the button at the top right.",
      ],
    },
    {
      heading: "Answer, change or skip an interview question",
      asks: ["how do i skip a question", "skip an interview question", "why does ida ask about my logo", "why does ida ask me this question", "why ida asks on a card", "what ida already has on a card", "what is idas draft answer", "approve idas draft answer", "change my answer to a question", "type my own answer and save my answer", "not measured yet on a question card", "see all 12 questions and my answers", "will a skipped question be asked again", "ida has no draft for this one", "never mind button on a card", "what are the 12 questions ida asks", "what if i dont know the answer to a question", "write my brief button", "ida couldnt write my brief", "my brief is missing after the interview", "i'm having problems with my brief"],
      steps: [
        "Read IDA's question in the chat. The small line under it starts with Right now: and gives your real numbers for it; a number IDA does not have is left out, never guessed. When there are no numbers, the line says why IDA asks.",
        "Type your answer in the box at the bottom and send it, the way you reply in any chat. Your answer shows on the right and the next question comes by itself.",
        "Not sure what to put? The buttons under the question are short example answers. Tap one and its words go in the box; change them to fit your business, then send. A tap saves nothing by itself.",
        "When your own numbers point to an answer, IDA says From your numbers I would say, with its suggestion and Use that. Use that keeps it word for word.",
        "Press Skip, the last button, to leave a question out. A skipped question is never asked again this year.",
        "To change an answer, scroll up to it and press Change under it. That question is asked again; the plan follows your new answer.",
        "To ask IDA something instead of answering (why do you ask? what does that mean?), just type the question. A message that ends with a question mark is answered by IDA and saves nothing.",
        "Question 1 asks: What do you want more of from your digital presence (website, Google profile, social media)?",
        "Question 2 asks: What does your brand mean to you, and what do you want it to mean to your customers? Your answer sets the voice and look of your articles, posts and website. It is also added to your brand voice (Settings > Your business) on its own line, In the owner's words (2027 plan). Nothing you wrote there is changed.",
        "The rest are short, the way a consultant would ask: your best customer in one sentence and why they picked you, where your last five new customers came from, the one thing you want to be found for, who you lose jobs to and why, how you ask for a review, what a customer would ask an AI assistant right before hiring someone like you, the one social network you would keep, what you can put in each month in dollars and hours, what you will never do or say online, and what is changing in the next 12 months.",
        "Answers you gave before this chat existed are all here: the interview is kept with your business, not with one screen. An older question that is no longer asked keeps its answer on the strategy's page (Open the full view, Discover).",
        "Troubleshooting: if IDA says That's all 12. Your answers are saved. Press Write my brief, press Write my brief and IDA writes it from the answers you already gave. Only IDA's own words are shown as your brief. If it does not come back, try again in a minute: nothing you answered is lost. Go on without it moves to where you are and your goal. On the strategy's page (Open the full view) the same thing reads IDA couldn't write your brief just now. Your answers are saved., with the same Write my brief button.",
      ],
    },
    {
      heading: "Ask IDA or your agency to do it for you: consultant work",
      asks: ["how do i ask ida to do it for me", "ask ida about this button", "ask my agency about this button", "who does the ask about this button go to", "can someone do this for me", "consultant ida can do this for you", "what does consultant work cost", "consultant work billed by the hour in 15 minute steps", "what is the consultant hourly rate", "does asking cost anything", "ida sends a quote first", "asked on a consultant card", "how do i ask ia to do it for me", "ask ia about this button", "hire a consultant for my brand review", "when am i billed for consultant work", "have ia do my google profile and reviews"],
      steps: [
        "On the Who does what step, find the group Consultant: IDA can do this for you. If an agency runs your account, the group and the button name that agency instead: the name comes from the agency your business is linked to. Each card is a job a person can do for you, like a brand review of your logo, colors and voice, with the gap it closes.",
        "Press Ask IDA about this (or Ask, then your agency's name, about this) on the card you want. Your request goes to them and the card says Asked.",
        "A quote comes first. Consultant work is billed by the hour in 15-minute steps; each Consultant card says the hourly rate.",
        "Nothing is billed until you approve the proposal. Asking costs nothing.",
        `The work you asked for is listed on your ${P}, under ${DB}, from your interview, as Consultant work asked for.`,
      ],
    },
    {
      heading: `Read your ${P}`,
      asks: ["where is my strategic business plan", "open my business plan", "read my business plan", "what's my plan for 2027", "what is my plan for next year", "what is in my business plan", "where the business stands", "what each kind of job really earns", "the four strategies cards", "what ida found", "pick the plans year", "what do i earn for every hour of work", "which kinds of jobs make me money", "profit by kind of job", "back to the plan", "open the strategy from the plan", "where are the tabs of my strategic business plan", "the seven tabs of my plan", "plan pills whole business digital brand growth operations financial", "forecast tab of my plan", "budget tab of my plan", "monthly review tab"],
      steps: [
        `Open Ask IDA at the top of the left rail, then click ${P} at the top of the left list.`,
        `Or from Home: IDA, this morning > Your managers this week, the ${P} line (what waits for you, or that this year's plan is not written yet), then Open the business plan.`,
        `Or from a product: its Insights has a Strategy row (${MANAGER_NAMES.arion.plan}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan}, ${MANAGER_NAMES.stella.plan}). It opens this same screen with that plan picked.`,
        "The pills across the top pick the plan: Whole business, Digital Brand, Growth, Operations and Financial. Plans on Focus come first; a plan on Watch is dimmed. Beside the title is the plan's status (Approved, version 3; or Draft, waits for your approval), and under it the day it was written. Pick the plan's Year at the top right.",
        "Under the pills are the same seven tabs on every plan: Summary, Where you stand, Strategy, 90 days, Forecast, Budget and Monthly review. Each tab fits one screen; the small pills inside a tab switch its parts. On a phone the tab row slides sideways.",
        "Summary, on Whole business: Where we stand (one sentence that says how the business is doing and the one thing to focus on, then up to three short lines), the headline numbers (revenue and net profit in the books, money past due, new customers and website form leads, each with the number before), your goals and three priorities. The four strategies shows each strategy's card with Open; Going well / needs improving shows the top five each, and a row opens Where you stand at that finding.",
        "Where you stand, on Whole business: The business (where the business stands and its cards), One chart each (one chart from each product's Insights), What jobs earn (What each kind of job really earns; click a kind of job to open its money and hours under Financial) and Working / not (what IDA found, one verdict each).",
        "Where you stand, on a strategy: one area at a time. Each chart is borrowed from Insights, so the plan and the app show the same number; the line under it says where it is from and opens it. Working / not lists every finding with its verdict; Where you are opens the interview's checks. Financial also has Job earnings and Small accounts.",
        "Forecast: the measured line from Insights, No change (the last three months held flat) and, where the plan has a goal for that measure, With the plan. Budget: what your strategies plan to spend, and consultant work still to price. Monthly review: the month's forecast beside the actual, with your check-ins.",
      ],
    },
    {
      heading: "Open the plan: your plan as a document",
      asks: ["open the plan", "read my plan as a document", "download my business plan", "download pdf of my plan", "print my business plan", "plan sections summary where you stand month by month check-ins", "where are my three goals", "what are my three priorities", "binder", "your plan button", "give my plan to my banker", "change something in my plan", "pdf button on my plan", "save my plan as a pdf", "get a pdf of my business plan"],
      steps: [
        "Your plan reads like the document a consultant hands you: seven tabs in the document's order (Summary, Where you stand, Strategy, 90 days, Forecast, Budget, Monthly review), for the whole business and for each strategy. Press a plan's pill, then a tab.",
        "On a strategy, Open the plan in the line under its title goes back to Whole business.",
        "Summary holds where you stand, your goals for the year (up to three) and three priorities; See initiative opens the strategy that explains each.",
        "A strategy's Strategy tab has its goal, how to reach it, each initiative (what, why, who and what is expected; the line on its row says the time or AI usage it takes), the gaps it closes, what is working and what you told IDA. A strategy you have not done says This strategy is not written yet, with Start the interview and Work on it with IDA.",
        "90 days has the tasks for the month; the month buttons and Rest of the year pick the month. Monthly review has Check-ins: each goal's number at the start and the goal, and the changes you said yes or no to.",
        "Press PDF at the top right to get the plan you are on as a document: a cover with your agency's logo, then the same seven tabs. It opens your browser's print window; choose Save as PDF. Nothing is sent anywhere.",
        "While a draft waits, Approve the plan is at the top right, and Change something starts your words in the Ask IDA panel; finish the sentence and send it.",
      ],
    },
    {
      heading: "See what is waiting, running and done",
      asks: ["is anything running", "am i done with my plan", "what is waiting on me", "what's happening tab", "what happens after this step", "did ida start the work", "why has ida not started", "which strategy am i on", "how far am i in my business plan", "step 2 of 5", "is my plan finished", "90 days tab", "which plan tasks are waiting on me", "waiting on you scheduled live or done", "do it link on a plan task"],
      steps: [
        "Open your plan, pick a strategy's pill and press 90 days.",
        "Each task has its status from your plan's own records: Waiting on you (yours to do), Scheduled, Live (running in that product) or Done. Scheduled means no record proves more yet. A task is never marked Done by hand.",
        "Do it, under a task, opens the exact screen where it is done.",
        "A draft plan runs nothing: its tasks stay Scheduled until you approve your plan. After you approve it, a task goes Live only while that product's manager is switched on (Settings > IDA > Agents).",
        "Needs you, at the top right, lists everything waiting on you from every plan. On a strategy's Strategy tab, the line beside This strategy is not written yet says how far its interview is, like Step 2 of 5.",
      ],
    },
    {
      heading: "Approve the plan",
      asks: ["approve my strategic business plan", "approve the plan", "not now on my plan", "change something on my draft plan", "decide now button", "does approving the plan approve every step", "ok the plan ida wrote", "draft plan buttons under the year"],
      steps: [
        "While a plan is a draft, Approve the plan is at the top right of the plan screen, on every tab. It is also the first item in Needs you.",
        "Approve the plan approves its direction. Each step and each update still waits for its own yes.",
        "Change something, under the title, starts your words in the Ask IDA panel beside the plan; finish the sentence and send it.",
        "Not now leaves the plan as it is and waiting for your OK; Decide now brings the buttons back.",
      ],
    },
    {
      heading: "Approve, skip or change a step of your actionable plan",
      asks: ["approve a plan step", "skip a plan step", "undo a plan step", "mark a step done", "what is in my actionable plan", "mark a plan step done on my strategic business plan", "undo a step i approved", "mark it done button", "yes it is done or not yet", "skip with a reason", "not for us or not now ask me next month", "approved with that manager", "last months steps", "what a step is worth a year", "send a step to the manager who does it", "change a step of my business plan", "your actionable plan"],
      steps: [
        "Pick Whole business, then the Strategy tab. Your actionable plan shows one step at a time, ranked; the Step pills above it switch steps. Read the step: why, what it is worth a year, who does it and how we will know.",
        "Press Approve to send a step to the manager who does it. It says Approved: with that manager.",
        "Press Skip, with a reason, pick why (Not for us, Not now, ask me next month, The numbers look wrong or Something else), then press Skip it. Cancel keeps the step open. IDA keeps your reason.",
        "Press Change to ask IDA, in the panel beside the plan, what to change about the step.",
        "Press Undo on an approved or skipped step to bring its buttons back.",
        "When an approved step is done, press Mark it done. A step that changes a price, a discount or spend asks once more: press Yes, it is done, or Not yet.",
        "The Last month's steps pill lists what you decided last month. Steps waiting for you are also in Needs you.",
      ],
    },
    {
      heading: "Approve or decline an update to a platform",
      asks: ["approve an update", "decline an update", "what are updates to the platforms", "updates waiting for your yes", "was now and why on an update card", "decline with a note", "asks you once more when it happens", "from your strategic business plan in adjustments", "ida proposed a change in her chat where is it", "approve a change to one strategy", "a price or ad spend change asks again"],
      steps: [
        "Pick Whole business, then Strategy, then Changes: Updates to the platforms, waiting for your yes. Each card is one strategy's change: Was, Now and Why. The same change is on that strategy's own Strategy tab under Changes, and in Needs you.",
        "Press Approve and it lands in that strategy's Changes as a new version, marked From: your Strategic Business Plan.",
        "Press Change something to ask IDA about it in the panel beside the plan.",
        "Type a note if you like, then press Decline. The note is kept with the update.",
        "A card whose change touches a price, a discount or ad spend says Asks you once more when it happens: approving it still asks you once more at the moment the change happens.",
        "A change she proposes in her chat shows here as a card too, waiting for your yes.",
      ],
    },
    {
      heading: "Set your focus",
      asks: ["set my focus", "focus watch off", "what does watch mean", "why is off grayed out", "what does off mean under your focus", "what does focus include", "ida offers to switch a manager on", "why no comment on a small expense account", "5% of my spending rule", "report only with no weekly work", "does ida pick my focus for me"],
      steps: [
        "Pick Whole business, then Strategy, then Your focus. Pick Focus, Watch or Off for each strategy. IDA never picks it for you. The plan pills show each plan's focus, and Set to Focus on a Watch plan switches it from that plan.",
        "On a Business plan, when you pick Focus for a strategy whose manager is switched off, IDA offers to switch it on, because Focus includes that manager's weekly work. Press Switch the manager on (it starts on Ask me first) or Not now. Nothing is switched unless you press it, and your focus is saved either way. If the manager still needs the day and time it plans your week, the box says so and gives you Open the manager on Agents.",
        "IDA comments on an expense account only when it is 5% or more of your spending for the quarter. Smaller accounts get no verdict and no comment; their numbers are on Financial > Where you stand > Small accounts, under Detailed report.",
        "Focus: the full strategy, the manager's weekly work, and changes proposed.",
        "Watch: the report only. The numbers are read and the verdicts shown, with no weekly work and no changes proposed.",
        "Off is only offered for a product your business does not have.",
      ],
    },
    {
      heading: "How it's counted",
      asks: ["how is my plan counted", "set how long a sales call takes", "change how overhead is shared", "change the too few to judge number", "minutes for a sales email or a quote visit", "by hours of work or by money collected", "drive time when the crew did not tap", "estimate it or leave it out", "jobs with no service pick one", "how long things take you", "how are my hours counted", "minutes for a payment reminder or scheduling one job"],
      steps: [
        `Open ${P}, press More at the top right, then How it's counted. It opens as a side panel from any tab.`,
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
        "Pick Whole business, then Strategy, then History: your decisions with your reasons, and this plan's version. The status beside the plan's title opens it too.",
        "Versions of this plan lists every version that was written, each with its label: Written from your data only, before your interview, or Written from your interview. Click one to read its words. Writing a new version never deletes an earlier one.",
        "Not read this run, at the foot of Where you stand, names any source IDA could not read.",
        "Press More at the top right, then Run again, to have all five reports written again from one set of numbers. On a strategy, Run again runs all five is in the line under its title.",
      ],
    },
    {
      heading: "Talk it through with her",
      asks: ["talk through my business plan with ida", "ask ida why a finding has its verdict", "chat beside the report", "talk through my strategic business plan starter", "same run as your strategic business plan", "open the plan from a strategy page", "ask ida what a change would do"],
      text: [
        `Ask IDA, at the top right, opens her chat beside the plan (a sheet on a phone). The line under Ask IDA says what it is reading, like Reading: Digital Brand > 90 days, and the questions under it start from that plan and tab. The ${BM}'s starter is Talk through my ${P}. Ask why a finding has its verdict or what a change would do. When she proposes a change, it shows as a card in Strategy > Changes for your yes. Talk it through with IDA, on Monthly review, asks her to walk you through that month.`,
        `Each strategy says Same run as your plan under its title, with the day, Open the plan and Run again runs all five.`,
      ],
    },
    {
      heading: `Troubleshooting: I'm having problems with my ${P}`,
      asks: [`I'm having problems with my strategic business plan`, "my business plan is not showing", "my business plan says comes with ida ultra", "mark it done does not work", "ida has not written your plan yet", "im having problems answering a strategy card", "a strategy card will not save my answer", "your strategy could not be read just now", "where you are is not showing in my interview", "the interview stopped before the plan cards", "start the interview does nothing", "see ida ultra button", "a number on my business plan looks wrong"],
      steps: [
        `The page says it comes with IDA Ultra: the ${BM} comes with a Business plan, or the IDA Ultra upgrade. See IDA Ultra opens Account menu (top right) → Business settings → Plan & Pricing at its add-ons.`,
        `No plan is written yet: pick Whole business, then Strategy, and press Start the interview on the ${DB} row, or press Write it from my data only for a plan without the interview. Writing reads all four strategies first, so it can take a minute.`,
        "A strategy card will not take your answer: press Change, type your answer and press Save my answer. If IDA has no draft there is no Approve; type your answer, or press Skip. If the card says Your strategy could not be read just now, nothing was changed; open that strategy's Strategy tab and press Continue the interview.",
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

export const TOPIC: HelpTopic = SBP_TABS ? TABS_TOPIC : PAGE_TOPIC;
