import type { HelpTopic } from "./types";

// Words checked against src/pages/spark/SparkCallListPage.tsx (filters, Sort
// by, the columns, the empty list) and src/lib/callList.ts (the outcome
// buttons), 31 Oct 2026.
export const TOPIC: HelpTopic = {
  id: "call-list",
  group: "spark",
  title: "Work your Call list",
  short: "The Call list",
  answer:
    "The Call list is the people to call, hottest first: calls your workflows asked for and people you added yourself. It lives in {path}. Each row has the phone number, why now, the latest note, and the buttons for how the call went.",
  learn: "To learn how to work it:",
  path: ["CRM & Marketing", "Sales", "Call list"],
  open: { label: "Open the Call list", route: "/app/services/spark_call_list" },
  tour: ["spark.spark_call_list"],
  selfGuided: ["spark.spark_call_list"],
  asks: [
    "where is my call list",
    "how do I log a call outcome",
    "who should I call today",
    "what do the call buttons do",
    "they booked, what do I press",
    "how do I filter my call list",
  ],
  minutes: 4,
  updated: "2026-10-31",
  sections: [
    {
      heading: "What it is",
      text: [
        "The Call list is your calls for today and the days ahead. A workflow with a Create a call task step adds people when they are worth a call (for example, they opened or clicked your email), and you can add anyone yourself with Add to call list in the Lead Inbox or in a contact's window.",
        "The columns are Who, Phone and email, Score, Lifecycle status, Why now, Call, From and How did it go?.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Open CRM & Marketing → Sales → Call list. The hottest person is on top.",
        "Read Why now (for example, they opened your email yesterday) and the latest note.",
        "Click the phone number to call.",
        "Click the row any time to open the person's window and add a note or a tag while you talk.",
        "After the call, press how it went under How did it go?: Called, Left a message, Call later, Not interested or Booked.",
        "To narrow the list, pick a Workflow, Source or saved search, Score, Score at least, Lifecycle status, Due, Priority or Tag. Clear filters puts it back.",
        "To change the order, use Sort by: Score, Due date or Last engagement.",
      ],
    },
    {
      heading: "What the buttons do",
      text: [
        "Called and Not interested finish the call. Left a message keeps it on your list. Call later tries again in two days. Booked finishes it and moves their lifecycle status forward.",
        "Every button adds a tag of the same kind to the person, so the workflow that asked for the call knows what happened and can stop or carry on.",
      ],
    },
    {
      heading: "Add someone yourself",
      steps: [
        "Open CRM & Marketing → Sales → Lead Inbox, open the row's menu and click Add to call list; or tick several rows and click Add to call list in the bar.",
        "Or open CRM & Marketing → CRM → Contacts, click the person, then under Call list click Add to call list.",
        "They show on the Call list, due today.",
      ],
    },
  ],
};
