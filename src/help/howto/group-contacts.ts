import type { HelpTopic } from "./types";

// Business groups, phase 2 (approved mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html, tab 3 "SPARK:
// overlap and lists", built 11 Nov 2026, Gate B). Words read 11 Nov 2026 from:
//   src/components/businesses/GroupContactOverlap.tsx   Also a <business> customer; In <business>;
//                                                       Seen from <business>
//   src/pages/spark/SparkListsPage.tsx                  From another business
//   src/components/spark/CrossBusinessListModal.tsx     New list from the other business: Business,
//                                                       Tagged, the rule, the note, Copy N contacts
//                                                       to <business>, Cancel, Copies between your
//                                                       businesses
//   src/pages/businesses/AllBusinessesPage.tsx          IDA's card: Show me, Not now
// The Tour and Self Guided are the Settings walkthrough's Your businesses steps
// (journeys/content/accountPages.ts). The practice stops before Copy, which copies real people.
export const TOPIC: HelpTopic = {
  id: "group-contacts",
  group: "spark",
  title: "Customers of more than one of your businesses",
  short: "Shared customers",
  answer:
    "When two of your businesses are in one group, SPARK shows when the same person (same email or phone) is a customer of both: Also a <business> customer on their window, with only that fact. In {path}, From another business makes a list of people your other business knows who are not contacts here yet, and Copy brings them in as a deliberate, logged step where consent never copies.",
  learn: "To learn how to see shared customers and make a list from your other business:",
  path: ["CRM & Marketing", "CRM", "Lists"],
  open: { label: "Open Lists", route: "/app/services/spark_lists" },
  tour: ["settings.settings_group_also_customer", "settings.settings_group_spark_list", "settings.settings_all_businesses"],
  selfGuided: ["settings.settings_group_spark_list"],
  asks: [
    "customers of my other business",
    "same customer in both businesses",
    "also a customer of my other business",
    "copy contacts to my other business",
    "list from my other business",
    "share contacts between businesses",
    "patients of my other practice",
    "cross business list",
    "move contacts between businesses",
  ],
  minutes: 4,
  updated: "2026-11-11",
  sections: [
    {
      heading: "What is shared and what is not",
      text: [
        "Each business in your group keeps its own SPARK: its lists, tags, consent and unsubscribes, campaigns, sending domain and pipeline. Two things cross between businesses you own or run: the fact that a person is a customer of both, and a list you make on purpose.",
        "Someone who is only a team member (not an owner or admin) of a business sees none of this, and neither does anyone from outside the business.",
      ],
    },
    {
      heading: "See that a person is also a customer of your other business",
      steps: [
        "Open CRM & Marketing > CRM > Contacts and click a person.",
        "Under their name, Also a <business> customer means the same person (same email, or same phone however it is written) is a contact of that business too.",
        "On Overview, In <this business> shows their lists, email and texts here. Seen from <business> shows only the year they became a customer there. That business's notes, money and consent stay in that business.",
      ],
    },
    {
      heading: "Make a list from your other business",
      steps: [
        "Open CRM & Marketing > CRM > Lists in the business the people should come into.",
        "Press From another business.",
        "Under Business, pick the business they come from. Under Tagged, pick one of its tags, or Any tag for everyone.",
        "Read the list in words and how many people it has. Anyone who is already a contact here is left out, and two records of the same person count once.",
        "Read the note: copying people between two companies is a deliberate step, and for healthcare practices it may need patient permission. Check with your compliance contact.",
        "Press Copy N contacts to <business> to bring them in, or Cancel to stop. Nothing is copied until you press Copy.",
      ],
    },
    {
      heading: "What a copy does",
      steps: [
        "Each person becomes a new contact here with their name, email and phone numbers. Nothing else comes across: no notes, money, tags or lists.",
        "Consent never copies: everyone starts with marketing emails off here until they say yes here, and texts not asked, whatever they said to the other business.",
        "Anyone who unsubscribed from marketing in the other business is not copied at all. The window says how many were left out, for example 2 people who unsubscribed are not copied.",
        "The people go into a new list here, From <business>: <tag>, so you can find them.",
        "The copy is logged with who did it and when: on each person's Activity in both businesses, and under Copies between your businesses when you press From another business again.",
        "No journey starts on its own and nothing is sent. Sending to them is your next step, like any list.",
      ],
    },
    {
      heading: "IDA's suggestion on All businesses",
      steps: [
        "Open the business picker at the top and press All businesses.",
        "When this month's new contacts of one business were already customers of another, IDA's card says how many, and offers a list of the other business's customers who are not contacts yet (by the tag most of them share).",
        "Show me opens that list in SPARK > Lists, ready to look at. Not now hides the card for this month.",
      ],
    },
  ],
};
