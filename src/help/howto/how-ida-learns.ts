import type { HelpTopic } from "./types";

// How IDA learns (Brandon, 13 Nov 2026; PLAN_IDA_LAUNCH_2026-11-12 "Data terms
// at relaunch"): the plain-words statement of how IDA's models use a business's
// data, and the How To for the one row on Settings > IDA > How IDA works for you that turns
// it off ("Opt out: don't use my data to make IDA smarter. (We never sell it; we
// just help IDA get better at helping you.)", src/lib/modelLearning.ts).
// 13 Nov 2026 (Brandon: "yes, keep learning from their own data"): opting out
// takes a business out of the learning SHARED across businesses only; IDA keeps
// learning that business from its own data, for that business alone.
// Words match what the code does: LUMEN services/il/learningPopulation.js (who
// is learned from) and services/il/idOnly.js (IDs, never names, emails or phone
// numbers; addresses only as places). Its Tour and Self Guided are the How IDA
// works for you stop in the Settings walkthrough (journeys/content/argusPages.ts
// ida_about); the Self Guided never ticks the box. 14 Nov 2026: the row moved
// there from Settings > ARGUS settings (Brandon asked for it in Settings > IDA).
export const TOPIC: HelpTopic = {
  id: "how-ida-learns",
  group: "argus",
  title: "How IDA learns",
  short: "How IDA learns",
  answer:
    "IDA gets better at helping you by learning from what happens in your business, using the ID each customer already has, never their names, emails or phone numbers. Your data is never sold or shared. What IDA learns across businesses includes everyone unless they opt out, in {path}; IDA always keeps learning your own business, only for you.",
  learn: "To learn how IDA learns and how to opt out:",
  path: ["Settings (the gear)", "IDA", "How IDA works for you"],
  open: { label: "Open How IDA works for you", route: "/app/services/argus_settings?view=ida&tab=about" },
  tour: ["settings.ida_about"],
  selfGuided: ["settings.ida_about"],
  asks: [
    "how ida learns",
    "how does ida learn",
    "does ida use my data",
    "do you sell my data",
    "is my data shared",
    "opt out of ida learning",
    "don't use my data",
    "stop using my data to train",
    "data privacy",
    "who owns my data",
    "do you use my customers names",
  ],
  minutes: 2,
  updated: "2026-11-16",
  sections: [
    {
      heading: "How IDA learns",
      text: [
        "Your business owns its data. We never sell it, and we never share your business's real data with anyone, ever. Nothing of yours is ever shown to another business.",
        "IDA gets better at helping you by learning from what happens in your business: the inquiries that come in, the quotes and jobs that follow, and what your customers did next. It learns in two ways. It learns your own business from your own data, only for you: that is how it runs your business with you. And it learns from many businesses' activity together, so every business gets a smarter IDA.",
        "IDA's models learn from each person by the unique ID they already have in your data. They never learn from your customers' names, email addresses or phone numbers: those are taken out before anything is learned. An address is used only as a place (a city, a ZIP code or a point on the map), so IDA can learn where your work comes from.",
        "Dental, medical and other healthcare businesses' patient details are left out of IDA's learning.",
        "Everyone is in the learning across businesses unless they opt out. Opting out keeps your data out of what IDA learns across businesses. IDA still learns your own business from your own data, only for you, and works the same for you.",
        "This learning does not use the posts, articles, emails or website pages you write. Letting IDA's own AI learn from your writing is a separate yes, off until you give it: Account menu (top right) → Business settings → Help improve IDA (the How To Help improve IDA).",
      ],
    },
    {
      heading: "Steps: opt out",
      steps: [
        "Open Settings (the gear) → IDA → How IDA works for you.",
        "Under What IDA can see, find the box Opt out: don't use my data to make IDA smarter. (We never sell it; we just help IDA get better at helping you.)",
        "Tick the box. It saves the moment you tick it, and the line under it says who changed it and when.",
        "To be back in, untick it.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "The same box is on the step where you check your business's information when you sign up. It starts unticked.",
        "Only an owner or admin can change it. When your consultant changes it for you, the line says so.",
      ],
    },
  ],
};
