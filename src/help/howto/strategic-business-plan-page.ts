import type { HelpTopic } from "./types";
import { BUSINESS_PLAN_NAMES, MANAGER_NAMES } from "../../lib/managerNames";

// THE SWITCH'S OFF SIDE (8 Dec 2026): the How To of Ask IDA > Strategic Business Plan AS IT WAS before the plan became
// plan pills + seven tabs (git 490709c1^, word for word). help/howto/strategic-business-plan.ts teaches this one while
// the Portal build setting VITE_SBP_TABS is off (config/featureFlags.ts SBP_TABS; .env.production says off until
// Brandon has walked both screens), so Help never teaches a screen the switch has not shown. Its Tour and Self Guided
// are journeys/content/sbpPageTutorials.ts. Not a topic of its own: topics.ts lists strategic-business-plan once.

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
export const PAGE_TOPIC: HelpTopic = {
  id: "strategic-business-plan",
  group: "ida",
  title: `Read and approve your ${P}`,
  short: `${P} (IDA Ultra)`,
  answer:
    `Your ${P} is your ${BM}'s report on the whole business for the year. It lives in {path}, pinned first on the left list. It opens on a short summary: where the business stands, the headline numbers, and what is going well and what needs improving, the top five each. Open the plan opens the plan itself as a document; Work on it with IDA is where you build it; Open the full report holds everything else. She reads all four strategies (${MANAGER_NAMES.arion.plan}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}), gives each finding one verdict for the whole business, and turns it into one plan with ranked steps and updates to the platforms, each waiting for your yes. It is built from four strategies, and each one starts with a short interview inside the plan: press Work on it with IDA, or type Let's do my 2027 business plan in Ask IDA. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade.`,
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
  updated: "2026-11-22",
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
        `Open Ask IDA at the top of the left rail, click ${P} at the top of the left list, and press Work on it with IDA. The interview opens inside your plan. It is never a separate chat in your chat list.`,
        `Across the top are the four strategies: ${DB}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}. Each button says where it is: not started, step 2 of 5, or done. Press one to work on it. Under them are the five steps of the one you are in (Discover, Where you are, Your goal, Who does what, Track), with a check on the ones that are done, and one line that says where you are and whether anything is running, like You're on: Discover, question 4 of 12. Nothing is running.`,
        `Or type Let's do my 2027 business plan in any Ask IDA chat: your plan opens on the ${DB} interview. Let's do my Growth Strategy for 2027, Let's do my Operations Strategy for 2027 and Let's do my Financial Strategy for 2027 open the other three. Nothing is sent when a strategy opens: IDA asks, you answer, and your answers are saved as you go.`,
        `${MANAGER_NAMES.spark.plan} works the same way: 11 short questions (your revenue goal for the year and how much has to come from new customers, why customers pick you, which lead source you want more of, what happens after someone asks for a price, how you follow up, what you can spend in dollars and hours, what you will never do), your brief, where you stand, your revenue goal with the math, the plan one step at a time, your check-in day, and your plan. When one strategy is done, IDA offers the next.`,
        `${MANAGER_NAMES.oliver.plan} (8 questions, a margin goal in percent) and ${MANAGER_NAMES.stella.plan} (9 questions, books first, a profit goal in dollars) work the same way. A strategy whose interview is not open for your business says comes next on its button; a business on OLIVER Front Desk sees it on Operations.`,
        "An interview you began earlier in its own chat (2027 plan: Digital Brand) is here now, under your plan, with every answer and decision you made. That chat is no longer in your chat list.",
        "No plan words are written before your interview. Each interview is about 10 to 12 questions, one at a time: answer in your own words, or skip any. Then IDA shows where you are, a realistic goal, and the plan one step at a time. Your plan is written after that.",
        "If you would rather not answer anything, press the small link Write it from my data only. IDA writes a plan without asking you anything, and labels it Written from your data only, before your interview. You can still do the interview later; that plan is kept as its own version.",
        "Come back any time: Work on it with IDA opens where you left off, with every answer you gave. After a strategy is done you can still open it and change an answer.",
      ],
    },
    {
      heading: `Steps: build your ${DB} with IDA`,
      asks: ["where am i with my digital brand strategy", "build my digital brand strategy with ida", "the five steps discover where you are your goal who does what track", "what happens after the interview questions", "see my goal button", "accept this goal or adjust", "how many website quote requests do you want each quarter", "set my target for quote requests", "what does not realistic in one year mean", "which way does ida recommend", "who does what you ida and consultant", "approve change or skip a who does what card", "set my check-in day", "write my 2027 plan from my answers", "what does ida read for my digital brand strategy", "how much ai usage does the strategy interview use", "open the full report of every check", "compared with others on where you are", "what we cant control", "make it a focus or keep it on watch", "what is your brief", "open the full view from the chat card"],
      steps: [
        "Start: open your plan and press Work on it with IDA, or type Let's do my 2027 business plan in Ask IDA. The interview opens inside your plan. The line under the five steps says where you are, like You're on: Discover, question 2 of 12.",
        "The questions: 12, one at a time, as plain chat messages. Under each question one small line starts with Right now: and gives your real numbers for it; when IDA has none, the line says why IDA asks. Type your answer in the box and send it, like any reply. The buttons under the question are suggestions: tap one and its words go in the box for you to change. Skip is the last one.",
        "Your brief: after question 12 IDA writes your brief from your answers and shows it as a document card in the chat. Press Open: it opens in the pane on the right (the whole screen on a phone) with its parts as tabs (What you want, Your brand, Customers, Online today, Limits), a Download button, and All documents. Press Looks right to go on, or Write it again.",
        "Where you are: IDA says where you stand in one line with a few numbers. See all checks opens the report Where you are today in the pane: In short, What's working, Gaps, Compared with others (public sources only, never another IDA customer's data), every check, and What we can't control.",
        "Your goal: IDA proposes a realistic goal, like 3 quote requests a quarter, and asks Want to use that? Press the Use button, or type a different number in the box. Show me the math opens the numbers behind it: your data, the ways to get there, and what we can't promise.",
        "The plan, one step at a time: each step is one message. Where IDA can write the thing itself (a Google profile description, a review request, an answer page), the message shows the actual text. Press Use it, or Change it and say what to change in the box (IDA writes it again), or Skip. A step that is yours to do says so with I'll do it; a step IDA's products do says Yes, go ahead; a consultant's step has Ask IDA about this, or your agency's name when an agency runs your account. Nothing is posted, sent or switched on without your yes. Anything you said you will not do is left out.",
        "A strategy you keep on Watch stops at the goal. IDA offers Make it a Focus, which brings the plan steps, or Keep it on Watch.",
        "Your check-in: pick the day of the month IDA checks in with you. Beside it IDA puts You said next to Your data shows. When an answer and your data disagree she shows one change at a time: Yes, change it or Keep what I said. She never changes your plan without your yes.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card: 2027 Digital Brand plan. Your earlier plan is kept as its own version, and the new one waits for your approval. Open your ${P} shows it.`,
        "Documents, in the pane on the right, lists what this chat made: your brief, Where you are today and your plan. Press one to open it; Back and Next step through them.",
        `The full view is optional: Open the full view under IDA's message opens Digital Presence → Insights → ${DB}, where the same five steps (Discover, Where you are, Your goal, Who does what, Track) are tabs beside Needs you.`,
        "What IDA reads: your own website visits and form leads, search clicks and keyword rankings, your Google profile and reviews, your site audit and mobile speed, your social results, and which AI answers name you. A source it could not read is named, never guessed.",
      ],
    },
    {
      heading: `Steps: build your ${MANAGER_NAMES.oliver.plan} with IDA`,
      asks: ["how do i start my operations strategy", "lets do my operations strategy for 2027", "build my operations strategy with ida", "2027 plan operations chat", "what does ida ask for my operations strategy", "how do i set my margin goal", "what is my margin goal", "of every 100 you bill how many dollars should be left", "use 40 percent margin goal", "what is the check in day for operations", "ida says my data shows something different from what i said"],
      steps: [
        `Start: open Ask IDA at the top of the left rail, click ${P}, press Work on it with IDA, then Operations at the top. Or type Let's do my Operations Strategy for 2027 in any Ask IDA chat. The interview opens inside your plan.`,
        "The questions: 8, one at a time, as plain chat messages. The first is What's the one thing that would make next year run smoother? Type your answer and send it. The buttons under the question are example answers that fill the box for you to change; Skip is the last one. When your numbers point to an answer, IDA says what she would suggest and Use that keeps it.",
        "Your brief: after the last question press Write my brief. IDA shows it as a document card; Open shows it in the pane on the right with its parts as tabs and a Download button. Where you are: See all 14 checks opens the full report.",
        "Your margin goal: IDA asks, of every 100 dollars you bill, how many dollars should be left after crew pay and job costs. Press Use 40% or type another number like 45%. Show me the math opens the numbers behind it.",
        "The plan, one step at a time: each step is one message. Press Use it, Change it (say what to change in the box) or Skip. A step that is yours says I'll do it; a step IDA's products do says Yes, go ahead; a consultant's step has Ask IDA about this, or your agency's name when an agency runs your account. Nothing is posted, sent or switched on without your yes.",
        "Your check-in: pick the day of the month IDA checks in with you (Day 1, 5, 10 or 15). Beside it IDA puts You said (what you told her) next to Your data shows (what your numbers say). When an answer and your data disagree, she shows one change at a time with Yes, change it or Keep what I said. She never changes your plan without your yes, and your answer is kept either way.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card. Your earlier plan is kept as its own version, and the new one waits for your approval.`,
        "A business on OLIVER Front Desk sees The Operations interview for an OLIVER Front Desk business comes next. Its other pages work as before.",
        `The Operations Strategy page (Invoicing & Administration > Insights > Operations Strategy) is unchanged: Report, Strategy, Adjustments and Needs you.`,
      ],
    },
    {
      heading: `Steps: build your ${MANAGER_NAMES.stella.plan} with IDA`,
      asks: ["how do i do my financial strategy for 2027", "lets do my financial strategy for 2027", "build my financial strategy with ida", "2027 plan financial chat", "how do i set my profit goal", "what is my profit goal in dollars", "why wont ida write my financial plan", "i cant write your financial plan yet", "what does read my books again do", "open ledger transactions from the financial plan", "is everything in your books every invoice every bank account and card", "ida says my books are missing invoices"],
      steps: [
        `Start: open Ask IDA at the top of the left rail, click ${P}, press Work on it with IDA, then Financial at the top. Or type Let's do my Financial Strategy for 2027 in any Ask IDA chat. The interview opens inside your plan.`,
        "The questions: 9, one at a time. Books first: Is everything in your books: every invoice, every bank account and card? The line under it shows the revenue in your books beside what you billed in OLIVER. Type your answer, tap an example to fill the box, or press Skip. Use that keeps IDA's suggestion when she has one from your numbers.",
        "Your brief, then where you are (See all checks opens the report), as in the other strategies.",
        "Your profit goal: a number of dollars for the year. Press the Use button or type your own; Show me the math opens the numbers behind it.",
        "The plan, one step at a time: Use it, Change it or Skip on each; I'll do it, Yes, go ahead or Ask IDA about this (your agency's name when an agency runs your account) where they apply. Nothing is posted, sent or switched on without your yes.",
        "Your check-in: pick the day of the month IDA checks in with you (Day 1, 5, 10 or 15). Beside it IDA puts You said (what you told her) next to Your data shows (what your numbers say). When an answer and your data disagree, she shows one change at a time with Yes, change it or Keep what I said. She never changes your plan without your yes, and your answer is kept either way.",
        `Press Write my 2027 plan. IDA writes a new version of your ${P} from your answers and shows it as a document card. Your earlier plan is kept as its own version, and the new one waits for your approval.`,
        "Books first: while invoices you billed in OLIVER are missing from your books, IDA says I can't write your Financial plan yet and names what is missing. Your answers, goal and steps are saved. Two buttons: Open Ledger > Transactions takes you to post the missing invoices, and Read my books again checks again.",
        "To clear it: open Ledger > Transactions, post the missing invoices, come back to the chat and press Read my books again. When the books match, IDA lets the plan be written and Write my 2027 plan appears.",
        "The Financial Strategy page (Ledger & Reporting > Insights > Financial Strategy) is unchanged: Report, Strategy, Adjustments and Needs you.",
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
      asks: ["where is my strategic business plan", "open my business plan", "read my business plan", "what's my plan for 2027", "what is my plan for next year", "what is in my business plan", "where the business stands", "what each kind of job really earns", "the four strategies cards", "what ida found", "pick the plans year", "what do i earn for every hour of work", "which kinds of jobs make me money", "profit by kind of job", "back to the plan", "open the strategy from the plan"],
      steps: [
        `Open Ask IDA at the top of the left rail, then click ${P} at the top of the left list.`,
        `Or from Home: IDA, this morning > Your managers this week, the ${P} line (what waits for you, or that this year's plan is not written yet), then Open the business plan.`,
        "The page opens on a summary, with nothing to scroll through: the plan's name and its status (Draft, version 2, waits for your approval; or Approved), and two buttons, Open the plan and Work on it with IDA.",
        "Read Where we stand: one sentence that says how the business is doing and the one thing to focus on, then up to three short lines under it (what is wrong, the one focus, why).",
        "Read the headline numbers under it: revenue and net profit in the books, money past due, new customers and website form leads, each with the number before.",
        "Read Going well and Needs improving: the top five each, by money at stake. Each row has the number, its name, its product, its verdict and one line of change. Click a row to open the full report at that finding.",
        "Press Open the full report for everything else: every finding with her downstream notes, your actionable plan, the updates to the platforms, the four strategies and your focus, What each kind of job really earns (click a kind of job to open its money and hours; Back to the plan returns), How it's counted, History, her chat and Run again. Pick the plan's Year there. The link at the top left returns to the summary.",
      ],
    },
    {
      heading: "Open the plan: your plan as a document",
      asks: ["open the plan", "read my plan as a document", "download my business plan", "download pdf of my plan", "print my business plan", "plan sections summary where you stand month by month check-ins", "where are my three goals", "what are my three priorities", "binder", "your plan button", "give my plan to my banker", "change something in my plan"],
      steps: [
        "On the summary, press Open the plan. The plan opens as a document, the way a consultant would hand it to you, one section at a time.",
        "The sections are down the left (a row across the top on a phone): Summary, Where you stand, Digital Brand, Growth, Operations, Financial, Month by month and Check-ins. Press one to read it.",
        "Summary is one page: where you stand, your goals for the year (up to three), and three priorities, each with the section that explains it.",
        "Each strategy's section has its goal, how to reach it, what IDA does in your products, what is yours to do and the gaps it closes. A strategy you have not done says so, with Work on it with IDA.",
        "Month by month says what repeats every month (your check-in day) and what starts and is measured when. Check-ins shows each goal's number at the start and the goal, and the changes you said yes or no to.",
        "Under the Summary: Approve the plan (while it is a draft), Change something (it opens Work on it with IDA with your words started in the box; finish the sentence and send it) and Download PDF (a PDF of the whole plan, made on your device).",
        "Your plan | Work on it with IDA at the top right switches between the document and the interview; the link at the top left returns to the summary.",
      ],
    },
    {
      heading: "See what is waiting, running and done",
      asks: ["is anything running", "am i done with my plan", "what is waiting on me", "what's happening tab", "what happens after this step", "did ida start the work", "why has ida not started", "which strategy am i on", "how far am i in my business plan", "step 2 of 5", "is my plan finished"],
      steps: [
        "Open your plan and press Work on it with IDA.",
        "Read the top: each strategy's button says not started, step 2 of 5 or done; the five steps under it show a check on the ones that are done; the line under them says where you are and whether anything is running.",
        "On the right, press What's happening (on a phone, the What's happening button under that line). Each thing is Waiting on you, Running (in which product, and since when), Done, or Not started yet with the reason.",
        "A draft plan runs nothing: its steps say they start once you approve your plan. After you approve it, a step runs only while that product's manager is switched on (Settings > IDA > Agents); if it is off, the row says so.",
        "After this, at the bottom, says what comes next: the steps left, your check-in day, then the next strategy.",
      ],
    },
    {
      heading: "Approve the plan",
      asks: ["approve my strategic business plan", "approve the plan", "not now on my plan", "change something on my draft plan", "decide now button", "does approving the plan approve every step", "ok the plan ida wrote", "draft plan buttons under the year"],
      steps: [
        "A draft plan has Approve the plan and Change something under the Summary of the document (Open the plan). The full report has them too, with Not now, under the Year.",
        "Approve the plan approves its direction. Each step and each update still waits for its own yes.",
        "Change something on the document opens Work on it with IDA with your words started in the box; finish the sentence and send it. In the full report it asks her in the chat beside the report.",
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
        "Your actionable plan is in the full report (Open the full report). Press Change to ask her in the chat beside the report what to change about the step.",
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
        "The updates are in the full report (Open the full report). Press Change something to ask her in the chat beside the report.",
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
        "Press Open the full report, then History at the top: your decisions with your reasons, and this plan's version.",
        "Versions of this plan lists every version that was written, each with its label: Written from your data only, before your interview, or Written from your interview. Click one to read its words. Writing a new version never deletes an earlier one.",
        "Not read, at the bottom of the full report, names any source IDA could not read this run.",
        "Press Run again, at the bottom of the full report, to have all five reports written again from one set of numbers.",
      ],
    },
    {
      heading: "Talk it through with her",
      asks: ["talk through my business plan with ida", "ask ida why a finding has its verdict", "chat beside the report", "talk through my strategic business plan starter", "same run as your strategic business plan", "open the plan from a strategy page", "ask ida what a change would do"],
      text: [
        `Work on it with IDA is her chat inside your plan: type a question in its box any time. In the full report her chat also sits beside the report, with the ${BM}'s starter, Talk through my ${P}. Ask why a finding has its verdict or what a change would do. When she proposes a change, it shows as an update card on the report for your yes.`,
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
