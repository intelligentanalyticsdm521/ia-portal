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
}

export function managerTopic(h: ManagerHowTo): HelpTopic {
  return {
    id: h.id,
    group: h.group,
    title: `Let IDA manage your ${h.area}`,
    short: `${h.name} (IDA Ultra)`,
    answer:
      `With IDA Ultra (every Business plan has it), IDA can manage your ${h.area} for you from a plan you build with it. The ${h.plan} lives on {path}, with four buttons across the top: Report, Strategy, Adjustments and Needs you. Its Report is the same run as your Strategic Business Plan, so the two never disagree. Every week on the day you pick, IDA reads your results, decides the week's work and brings one week card with Approve the week. Without IDA Ultra, IDA does the jobs you switch on.`,
    learn: `To learn how the ${h.name} works:`,
    path: h.path,
    open: { label: `Open the ${h.plan}`, route: h.route },
    tour: [`${h.journey}.${h.pageKey}`],
    selfGuided: [`${h.journey}.${h.pageKey}`],
    asks: h.asks,
    minutes: 4,
    updated: "2026-11-19",
    sections: [
      {
        heading: "What it is",
        text: [
          `The ${h.name} is IDA managing your ${h.area} for you. It comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade. Without it, IDA does the jobs you switch on, in the amounts you set, and the plan page says it comes with IDA Ultra.`,
          `You talk it through with IDA once. IDA says what it read first, then asks the questions a manager would ask you in a first meeting, one at a time: ${h.questions}. The answer buttons are examples from your own business; you never pick between IDA's tools, IDA proposes those from your answers and writes the plan's headings from them. Press Skip on a question you do not want to answer: IDA keeps the list of the questions she asked and the ones you skipped, so a skipped question is not asked again in that chat, in the same or other words. When you are happy, IDA asks "Save this as your ${h.plan}?" every time: nothing is posted and nothing is switched on when you save.`,
          ...h.week,
          "Once a month IDA judges the month against the plan's How we judge it and proposes changes as Was and Now cards on Adjustments. A change makes a new version only when you approve it.",
        ],
      },
      {
        heading: "Steps",
        steps: [
          `Open ${h.path.join(" → ")}.`,
          `Press Talk it through with IDA. Ask IDA opens with "${h.starter}". Answer IDA's questions, then press Save it on "Save this as your ${h.plan}?".`,
          `Switch the manager on in Settings (the gear) → IDA → Agents: it is first on ${h.agent}'s card. Choose Ask me first, and pick the day and time IDA plans your week. IDA never picks them for you, and nothing runs until you do.`,
          "Report (it opens first): read the run's findings. Each has one verdict, On track, Keep an eye on or Needs attention, the same one your Strategic Business Plan shows, and IDA's note under it when looking downstream changed it. The line at the top says Same run as your Strategic Business Plan with the day; Open the plan opens it and Run again runs all five. Below the findings is how the quarter is going against the strategy.",
          "Strategy: read your strategy for the quarter. Use Year and Quarter to see last quarter, this quarter or next quarter. Change it with IDA opens the plan chat.",
          "Adjustments: read each change IDA proposes, its Was, Now and Why, and where it came from (From: this page, or From: your Strategic Business Plan), then press Approve, Change something or Decline (add a note if you like).",
          "Needs you: read this week's card. Press Approve the week, or Approve, Change something or Skip on each line. Needs you is always this week: the Year and Quarter do not apply there.",
        ],
      },
      {
        heading: "Good to know",
        text: [
          "Ask me first is the default: everything waits for your yes. On Business you may set Automatic, but IDA never spends on ads, refunds, pays a bill or closes a month on its own, whatever is set.",
          "Each week card says how much of this month's IDA usage the week uses. You can tell IDA to ask you before a week would use more than a number you choose.",
          "Home shows one line per manager under IDA, this morning; it opens this list.",
          "A draft plan has Approve the plan, Change something and Not now. Not now leaves the draft as it is: it keeps waiting for your OK on the Strategy tab and on Needs you, and Decide now brings the buttons back. A draft is titled by its quarter: Next quarter's plan, or This quarter's plan for a first plan that starts this quarter.",
          ...(h.extra || []),
        ],
      },
    ],
  };
}
