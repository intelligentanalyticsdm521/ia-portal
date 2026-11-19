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
      asks: ["what is shared between my two businesses in the crm", "do my businesses share one contact list", "does each business keep its own lists and tags", "do unsubscribes carry over to my other business", "can a team member see the other business's customers", "who can see that a person is a customer of both", "does my other company see my campaigns or pipeline"],
      text: [
        "Each business in your group keeps its own SPARK: its lists, tags, consent and unsubscribes, campaigns, sending domain and pipeline. Two things cross between businesses you own or run: the fact that a person is a customer of both, and a list you make on purpose.",
        "Someone who is only a team member (not an owner or admin) of a business sees none of this, and neither does anyone from outside the business.",
      ],
    },
    {
      heading: "See that a person is also a customer of your other business",
      open: { label: "Open Contacts", route: "/app/services/spark_contacts" },
      asks: ["is this person also a customer of my other company", "what does also a customer mean under a name", "seen from my other business on overview", "same email or phone in both businesses", "what can i see about them from the other business", "the year they became a customer there", "can i read the other business's notes on a person"],
      steps: [
        "Open CRM & Marketing > CRM > Contacts and click a person.",
        "Under their name, Also a <business> customer means the same person (same email, or same phone however it is written) is a contact of that business too.",
        "On Overview, In <this business> shows their lists, email and texts here. Seen from <business> shows only the year they became a customer there. That business's notes, money and consent stay in that business.",
      ],
    },
    {
      heading: "Make a list from your other business",
      asks: ["from another business button on lists", "bring my other company's customers into this one", "pick a tag from the other business", "any tag for everyone", "copy n contacts button", "are people already here left out", "do i need patient permission to copy people", "cancel before anything is copied", "new list from the other business"],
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
      asks: ["do tags come across when i copy contacts to my other business", "do notes or money copy over", "does consent copy between my businesses", "are copied people opted in to marketing emails", "are people who unsubscribed copied", "which list do copied people land in", "is a copy between businesses logged", "copies between your businesses", "does copying people send them anything", "what comes across when i copy a person"],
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
      open: { label: "Open All businesses", route: "/app/businesses" },
      asks: ["ida's card on all businesses", "show me button on ida's card", "not now on ida's suggestion", "new contacts were already customers of my other business", "ida offers a list of my other business's customers", "hide ida's suggestion for this month"],
      steps: [
        "Open the business picker at the top and press All businesses.",
        "When this month's new contacts of one business were already customers of another, IDA's card says how many, and offers a list of the other business's customers who are not contacts yet (by the tag most of them share).",
        "Show me opens that list in SPARK > Lists, ready to look at. Not now hides the card for this month.",
      ],
    },
  ],
};
