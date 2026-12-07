import type { HelpGroup, HelpTopic } from "./types";

// Gate B for IDA as your manager (approved by Brandon 16 Nov 2026: walks/MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16,
// all 18 Recommended answers). One How To per manager, "Let IDA manage your <area>", built from one shape so the
// four never drift apart. Words read 16 Nov 2026 from src/pages/insights/ManagerPlanPage.tsx (PLAN_TABS: Plan,
// Results, Adjustments, Needs you; Year and Quarter; Talk it through with IDA; Approve the week; Approve, Change
// something, Skip, Decline), src/lib/managers.ts (MANAGER_WORDS), src/pages/argus/ArgusAgentPage.tsx (a
// manager's page under Agents keeps only its banner), src/components/argus/do/ManagerMorningLines.tsx (Home),
// and LUMEN services/il/managers (what each week reads and decides). Behind VITE_IDA_MANAGERS and LUMEN's
// IDA_MANAGERS_ENABLED (both off): until they are on, the Tour stops say the page shows once it is switched on.
// 17 Nov 2026 (Brandon): the managers are IDA Ultra only (a Business plan, or the IDA Ultra upgrade); the names
// and plan titles come from src/lib/managerNames.ts through each manage-*.ts.
// 18 Nov 2026 (the Strategic Business Plan, approved 17 Nov 2026, question 6 A): the four buttons are Report, Strategy,
// Adjustments and Needs you, Report first; the Report is the same run as the Strategic Business Plan; an Adjustments card
// says where the change came from. Words read from the rebuilt ManagerPlanPage.tsx and lib/managers.ts.
// 19 Nov 2026 (A-GROWTH-PLAN-QUESTIONS, Brandon: "think like a consultant and ask them questions a marketing manager would
// ask them"): the plan chat asks each manager's discovery questions (LUMEN kinds.js QUESTIONS), not the plan's headings.
// 20 Nov 2026 (A-SBP-CONSULTANT-FLOW, approved 20 Nov 2026): a strategy that runs the five steps (`flow`, today the
// Digital Brand Strategy) has six buttons, Discover, Where you are, Your goal, Who does what, Track and Needs you
// (lib/strategyFlow.ts FLOW_TABS); everything the four old buttons held is in its new home. The other strategy pages
// keep Report, Strategy, Adjustments and Needs you.

export interface ManagerHowTo {
  id: string;
  group: HelpGroup;
  area: string;
  name: string;
  plan: string;
  agent: string;
  starter: string;
  path: string[];
  route: string;
  pageKey: string;
  journey: string;
  week: string[];
  /** What the plan chat asks, in the manager's own discovery questions (LUMEN services/il/managers/kinds.js QUESTIONS, 19 Nov 2026). */
  questions: string;
  asks: string[];
  extra?: string[];
  /** The strategy page runs the five steps of the consultant flow (lib/strategyFlow.ts FLOW_PIECES; 20 Nov 2026). */
  flow?: boolean;
}

export function managerTopic(h: ManagerHowTo): HelpTopic {
  return {
    id: h.id,
    group: h.group,
    title: `Let IDA manage your ${h.area}`,
    short: `${h.name} (IDA Ultra)`,
    answer:
      `With IDA Ultra (every Business plan has it), IDA can manage your ${h.area} for you from a plan you build with it. The ${h.plan} lives on {path}, ${h.flow ? "with six buttons across the top, the five steps of your strategy and Needs you: Discover, Where you are, Your goal, Who does what, Track and Needs you. They hold everything the four buttons Report, Strategy, Adjustments and Needs you held, which the other strategy pages still have. Where you are holds the Report, the same run as your Strategic Business Plan, so the two never disagree." : "with four buttons across the top: Report, Strategy, Adjustments and Needs you. Its Report is the same run as your Strategic Business Plan, so the two never disagree."} Every week on the day you pick, IDA reads your results, decides the week's work and brings one week card with Approve the week. Without IDA Ultra, IDA does the jobs you switch on.`,
    learn: `To learn how the ${h.name} works:`,
    path: h.path,
    open: { label: `Open the ${h.plan}`, route: h.route },
    tour: [`${h.journey}.${h.pageKey}`],
    selfGuided: [`${h.journey}.${h.pageKey}`],
    asks: h.asks,
    minutes: 4,
    updated: h.flow ? "2026-11-20" : "2026-11-19",
    sections: [
      {
        heading: "What it is",
        text: [
          `The ${h.name} is IDA managing your ${h.area} for you. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade. Without it, IDA does the jobs you switch on, in the amounts you set, and the plan page says it comes with IDA Ultra.`,
          `You talk it through with IDA once. IDA says what it read first, then asks the questions a manager would ask you in a first meeting, one at a time: ${h.questions}. The suggested replies are examples from your own business, never a list of tools; the plan's tools and headings come from what you say. Press Skip on a question you do not want to answer: IDA keeps the list of the questions she asked and the ones you skipped, so a skipped question is not asked again in that chat, in the same or other words. When you are happy, IDA asks "Save this as your ${h.plan}?" every time: nothing is posted and nothing is switched on when you save.`,
          ...h.week,
          `Once a month IDA judges the month against the plan's How we judge it and proposes changes as Was and Now cards on ${h.flow ? "Track" : "Adjustments"}. A change makes a new version only when you approve it.`,
          ...(h.flow ? [`The ${h.plan} is also the first of the four strategies your Strategic Business Plan is built from. Its interview runs in Ask IDA one card at a time: type Let's do my 2027 business plan. This page is the full view of the same five steps.`] : []),
        ],
      },
      {
        heading: "Steps",
        steps: [
          `Open ${h.path.join(" → ")}.`,
          `Press Talk it through with IDA. Ask IDA opens with "${h.starter}". Answer IDA's questions, then press Save it on "Save this as your ${h.plan}?".`,
          `Switch the manager on in Settings (the gear) → IDA → Agents: it is first on ${h.agent}'s card. Choose Ask me first, and pick the day and time IDA plans your week. IDA never picks them for you, and nothing runs until you do.`,
          ...(h.flow ? [
            "Discover (it opens first): the interview, 12 questions, one card at a time. Each card shows the question, Why IDA asks, What IDA already has and IDA's draft answer; press Approve, Change or Skip. Do it in the chat opens the same interview in Ask IDA.",
            "Where you are: What's working and Gaps, each with its verdict and its Source, Compared with others (public sources only) and Open the full report. Under it is what Report held: this quarter's run as a summary (the headline numbers, then On track and Needs attention, or keep an eye on, the top five each by money at stake, one verdict each, the same one your Strategic Business Plan shows). A row opens the full report at that finding; Open the full report holds every finding with IDA's note; the link at the top left returns to the summary. The line at the top says Same run as your Strategic Business Plan with the day; Open the plan opens it and Run again runs all five.",
            "Your goal: your goal with the math, Accept this goal or Adjust. Under it are the strategy's Goal and How we judge it. Use Year and Quarter to see last quarter, this quarter or next quarter.",
            "Who does what: the cards under You, IDA, in your products and Consultant, each with Approve, Change or Skip, or Ask IDA about this (your agency's name when an agency runs your account). Under them is the rest of your strategy for the quarter, its Version history and the link to the Playbook.",
            "Track: pick the day IDA checks in and press Set my check-in. Under it is what Adjustments held: each change IDA proposes, its Was, Now and Why, and where it came from (From: this page, or From: your Strategic Business Plan), with Approve, Change something or Decline (add a note if you like). Weeks of the quarter is here too.",
          ] : [
            "Report (it opens first): it opens on a summary so there is little to scroll. Across the top are this strategy's headline numbers, the same ones every quarter. Under them are two columns, On track and Needs attention, or keep an eye on, with the top five each by money at stake. Each row is short: the number, its name, its verdict (On track, Keep an eye on or Needs attention, the same one your Strategic Business Plan shows), one line of change, and IDA's note when looking downstream changed it. Click a row to open the full report at that finding. Open the full report holds everything else: every finding as a full card, the small accounts and What your jobs earn on the Financial Strategy, the Growth scorecard on the Growth Strategy, the weeks of the quarter, and what IDA could not read for this product. The link at the top left returns to the summary. The line at the top says Same run as your Strategic Business Plan with the day; Open the plan opens it and Run again runs all five. How the quarter is going against the strategy is in the full report.",
            "Strategy: read your strategy for the quarter. Use Year and Quarter to see last quarter, this quarter or next quarter. Growth Strategy has Talk it through with IDA at the top; the other strategy pages have Change it with IDA. Either one opens the plan chat.",
            "Adjustments: read each change IDA proposes, its Was, Now and Why, and where it came from (From: this page, or From: your Strategic Business Plan), then press Approve, Change something or Decline (add a note if you like).",
          ]),
          "Needs you: read this week's card. Press Approve the week, or Approve, Change something or Skip on each line. Needs you is always this week: the Year and Quarter do not apply there.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Ask me first is the default: everything waits for your yes. On Business you may set Automatic, but IDA never spends on ads, refunds, pays a bill or closes a month on its own, whatever is set.",
          "Each week card says how much of this month's IDA usage the week uses. You can tell IDA to ask you before a week would use more than a number you choose.",
          "Home shows one line per manager under IDA, this morning; it opens this list.",
          `${h.flow ? "On Who does what, each card has its own Approve, Change or Skip; a card you skip reads Skipped: Not now, with Undo to bring it back." : "A draft plan has Approve the plan, Change something and Not now. Not now leaves the draft as it is: it keeps waiting for your OK on the Strategy tab and on Needs you, and Decide now brings the buttons back. A draft is titled by its quarter: Next quarter's plan, or This quarter's plan for a first plan that starts this quarter."}`,
          ...(h.extra || []),
        ],
      },
    ],
  };
}
