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
const P = BUSINESS_PLAN_NAMES.plan;
const BM = BUSINESS_PLAN_NAMES.name;
export const TOPIC: HelpTopic = {
  id: "strategic-business-plan",
  group: "ida",
  title: `Read and approve your ${P}`,
  short: `${P} (IDA Ultra)`,
  answer:
    `Your ${P} is your ${BM}'s report on the whole business for the year. It lives in {path}, pinned first on the left list, with her chat beside it. She reads all four strategies (${MANAGER_NAMES.arion.plan}, ${MANAGER_NAMES.spark.plan}, ${MANAGER_NAMES.oliver.plan} and ${MANAGER_NAMES.stella.plan}), gives each finding one verdict for the whole business, and turns it into one plan with ranked steps and updates to the platforms, each waiting for your yes. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade.`,
  learn: `To learn how the ${P} works:`,
  path: ["Ask IDA"],
  open: { label: `Open the ${P}`, route: "/app/services/argus_chat?view=plan" },
  tour: ["askida.plan"],
  selfGuided: ["askida.plan"],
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
  ],
  minutes: 6,
  updated: "2026-11-18",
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
      asks: ["run my business plan again", "run again button", "see the history of my plan decisions", "what does not read mean on my plan", "ida could not read a source", "which version of the plan is this", "see my past decisions and reasons", "write all five reports again", "refresh my plan with new numbers"],
      steps: [
        "Press History at the top: your decisions with your reasons, and this plan's version.",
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
      asks: [`I'm having problems with my strategic business plan`, "my business plan is not showing", "my business plan says comes with ida ultra", "mark it done does not work", "run it now button", "ida has not written your plan yet", "see ida ultra button", "a number on my business plan looks wrong"],
      steps: [
        `The page says it comes with IDA Ultra: the ${BM} comes with a Business plan, or the IDA Ultra upgrade. See IDA Ultra opens Account menu (top right) → Business settings → Plan & Pricing at its add-ons.`,
        `The page says IDA has not written your plan yet: press Run it now. She reads all four strategies first, so it can take a minute.`,
        "Off is grayed out: Off is only offered for a product your business does not have.",
        "Mark it done on a price, discount or spend step needs your own second yes: press Yes, it is done.",
        "A number looks wrong: open How it's counted and check your minutes and the jobs with no service.",
        "Still not fixed? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
    {
      heading: "Good to know",
      asks: ["does ida use other businesses numbers in my plan", "is my plan shared with anyone else", "does ask ida know my business plan", "is my plan copied into a project", "only my businesss numbers"],
      text: [
        "Only your business's numbers. IDA never uses another business's prices, promotions or results to tell you anything, and never uses yours to tell anyone else.",
        `Ask IDA reads a short summary of your ${P} (your focus, each strategy's goal, your last decisions) as a source of its own on every answer. It is never copied into a Project.`,
      ],
    },
  ],
};
